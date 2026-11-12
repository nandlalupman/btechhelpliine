const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
process.env.VERCEL = '1';
const app = require('../server/server');
const choices = require('../public/choice-list');
const colleges = ['a', 'b', 'c'].map(slug => ({ slug, name: 'College ' + slug, city: 'Jaipur', state: 'Rajasthan' }));
let server, base;
before(async () => { server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve)); base = 'http://127.0.0.1:' + server.address().port; });
after(async () => { await new Promise(resolve => server.close(resolve)); });

test('preference lists retain notes, reject unknown/duplicate entries and move without mutating the prior order', () => {
  const rows = choices.clean([{ slug: 'a', note: 'Important' }, { slug: 'a' }, { slug: 'missing' }, { slug: 'b' }, null], colleges);
  assert.deepEqual(rows, [{ slug: 'a', note: 'Important' }, { slug: 'b', note: '' }]);
  const moved = choices.move(rows, 'b', -1);
  assert.deepEqual(moved.map(x => x.slug), ['b', 'a']);
  assert.equal(moved[1].note, 'Important'); assert.equal(rows[0].slug, 'a');
  assert.deepEqual(choices.move(rows, 'a', -1), rows);
  assert.deepEqual(choices.move(rows, 'b', 3), rows);
});

test('CSV export follows preference order and escapes formulas, quotes and line breaks', () => {
  const csv = choices.csv([{ slug: 'b', note: '=HYPERLINK("https://example.invalid")\nsecond line' }, { slug: 'a', note: '\t+1+2' }], colleges);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.indexOf('College b') < csv.indexOf('College a'));
  assert.match(csv, /'\=HYPERLINK\(""https:\/\/example.invalid""\)/);
  assert.ok(csv.includes("'\t+1+2")); assert.ok(csv.includes('\nsecond line'));
});

function controller(storageFails = false) {
  const node = values => ({ listeners: {}, textContent: '', innerHTML: '', disabled: false, addEventListener(type, listener) { this.listeners[type] = listener; }, ...values });
  const fields = { search: node({ value: '' }), college: node({ value: 'c' }) };
  const nodes = new Map(['choice-rows', 'choice-status', 'choice-export', 'choice-print', 'choice-count', 'choice-search-status', 'choice-import'].map(id => [id, node()]));
  nodes.set('choice-add', node({ elements: fields })); nodes.set('catalogue-data', node({ textContent: JSON.stringify(colleges) }));
  const store = new Map([['btech:preference-list', JSON.stringify([{ slug: 'a', note: '<script>private</script>' }])], ['btech:saved', JSON.stringify(['b', 'a'])]]);
  const context = { window: { BtechChoices: choices }, localStorage: { getItem: key => store.get(key), setItem: (key, value) => { if (storageFails) throw new Error('Unavailable'); store.set(key, value); } }, document: { getElementById: id => nodes.get(id) } };
  vm.runInNewContext(fs.readFileSync('public/choice-controller.js', 'utf8'), context);
  return { nodes, fields, rows: () => JSON.parse(store.get('btech:preference-list')) };
}

test('student UI copies a shortlist without losing notes, adds colleges and keeps priority after reload', () => {
  const view = controller();
  assert.ok(view.nodes.get('choice-rows').innerHTML.includes('&lt;script&gt;private&lt;/script&gt;'));
  view.nodes.get('choice-import').listeners.click();
  assert.deepEqual(view.rows().map(x => x.slug), ['a', 'b']);
  view.nodes.get('choice-add').listeners.submit({ preventDefault() {} });
  assert.deepEqual(view.rows().map(x => x.slug), ['a', 'b', 'c']);
  const row = { dataset: { choice: 'c' } }, button = { dataset: { choiceAction: 'up' }, closest: () => row };
  view.nodes.get('choice-rows').listeners.click({ target: { closest: () => button } });
  assert.deepEqual(view.rows().map(x => x.slug), ['a', 'c', 'b']);
  assert.equal(view.rows()[0].note, '<script>private</script>');
  assert.equal(view.nodes.get('choice-export').disabled, false);
});

test('storage failures keep the list usable and explicitly warn that changes are not persisted', () => {
  const view = controller(true); view.nodes.get('choice-import').listeners.click();
  assert.match(view.nodes.get('choice-status').textContent, /Export before leaving/);
  assert.match(view.nodes.get('choice-count').textContent, /2 colleges/);
});

test('public preference tool has a canonical route, usable entry points and no private notes in server HTML', async () => {
  const redirect = await fetch(base + '/choice-list', { redirect: 'manual' }); assert.equal(redirect.status, 301);
  const page = await fetch(base + '/choice-list/'); assert.equal(page.status, 200); const html = await page.text();
  assert.match(html, /id="choice-add"/); assert.match(html, /choice-controller.js/); assert.match(html, /\/assets\/logos\/logo.png/);
  assert.ok(!html.includes('<script>private</script>'));
  assert.match(await (await fetch(base + '/sitemap.xml')).text(), /\/choice-list\//);
});

test('tool-page SEO titles contain plain text while their visible headings retain formatting', async () => {
  for (const path of ['/tools/', '/rank-explorer/', '/admission-help/']) {
    const html = await (await fetch(base + path)).text(), title = html.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(!title.includes('&lt;'), path); assert.match(html, /<h1>.*<br>/);
  }
});

test('homepage and footer link the supplied Instagram profile/post without automatic third-party embeds', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.ok(html.includes('href="https://www.instagram.com/btechhelpline/"'));
  assert.ok(html.includes('href="https://www.instagram.com/p/DbOlm01E4Lc/"'));
  assert.ok(!html.includes('instagram.com/embed.js')); assert.ok(!html.includes('obrf='));
});
