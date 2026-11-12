const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
process.env.VERCEL = '1';
const app = require('../server/server');
let server, base;
before(async () => { server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve)); base = 'http://127.0.0.1:' + server.address().port; });
after(async () => { await new Promise(resolve => server.close(resolve)); });
test('Saathi provides guide-based answers, callback handoff and bilingual help without a database', async () => {
  for (const [message, language, expected] of [['call me', 'en', /preferred time/], ['फीस कैसे देखें', 'hi', /ट्यूशन/], ['scholarships', 'en', /scholarship/i], ['hello', 'en', /published guides/]]) {
    const r = await fetch(base + '/api/tools/saathi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message, language }) });
    assert.equal(r.status, 200); const data = (await r.json()).data; assert.match(data.answer, expected); if (message === 'call me') assert.equal(data.action, 'callback');
  }
  for (const message of ['', 'x'.repeat(501), { bad: true }]) assert.equal((await fetch(base + '/api/tools/saathi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) })).status, 400);
});
test('widget is present on public/student pages and excluded from team and print workflows', async () => {
  for (const path of ['/', '/colleges/', '/tools/', '/choice-list/', '/dashboard', '/login']) {
    const html = await (await fetch(base + path)).text(); assert.equal((html.match(/id="saathi-widget"/g) || []).length, 1, path); assert.match(html, /role="dialog" aria-modal="false"/); assert.match(html, /name="contactConsent" type="checkbox" required/);
  }
  assert.ok(!(await (await fetch(base + '/inbox/')).text()).includes('id="saathi-widget"'));
  assert.match(await (await fetch(base + '/saathi.css')).text(), /@media print\{\.saathi-widget\{display:none!important/);
});

function client() {
  class Node {
    constructor() { this.children = []; this.listeners = {}; this.attrs = {}; this.hidden = false; this.disabled = false; this.dataset = {}; this._text = ''; this.classList = { toggle() {} }; }
    set textContent(value) { this._text = value; this.children = []; } get textContent() { return this._text; }
    append(...items) { items.forEach(item => { item.parent = this; this.children.push(item); }); }
    replaceChildren(...items) { this.children = []; this.append(...items); }
    addEventListener(type, listener) { this.listeners[type] = listener; }
    setAttribute(key, value) { this.attrs[key] = value; } focus() { this.focused = true; }
    get firstElementChild() { return this.children[0]; } remove() { this.parent.children.shift(); }
  }
  const ids = ['saathi-widget','saathi-launcher','saathi-panel','saathi-chat','saathi-callback-view','saathi-question','saathi-callback','saathi-status','saathi-log','saathi-language','saathi-intro','saathi-close','saathi-callback-menu','saathi-back','saathi-submit-callback','saathi-callback-result'];
  const nodes = new Map(ids.map(id => [id, new Node()])); nodes.get('saathi-panel').hidden = true;
  const menu = new Node(); menu.dataset.saathiPrompt = 'Explore colleges'; menu.dataset.en = 'Find colleges'; menu.dataset.hi = 'कॉलेज खोजें';
  const root = nodes.get('saathi-widget'); root.querySelector = () => menu; root.querySelectorAll = () => [menu];
  const question = new Node(); question.value = 'hello'; const send = new Node();
  nodes.get('saathi-question').elements = { question }; nodes.get('saathi-question').querySelector = () => send; nodes.get('saathi-question').reportValidity = () => true;
  const values = { name:'Test student', mobile:'9000000098', email:'saathi@example.invalid', state:'Rajasthan', branch:'CSE', preferredContactTime:'Evening, 5–8 pm IST', topic:'College options', message:'Please explain my options.' };
  const form = nodes.get('saathi-callback'); form.elements = Object.fromEntries(Object.entries(values).map(([key, value]) => { const n = new Node(); n.value = value; return [key, n]; })); form.elements.contactConsent = { checked: true }; form.reportValidity = () => form.elements.contactConsent.checked; form.reset = () => { form.resetCount = (form.resetCount || 0) + 1; };
  const store = new Map(), pending = [];
  const context = { window: {}, URL, AbortSignal, location: { origin: 'https://www.btechhelpline.com' }, localStorage: { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) }, document: { getElementById: id => nodes.get(id), createElement: () => new Node() }, FormData: class { constructor() { this.values = Object.entries(values); } [Symbol.iterator]() { return this.values[Symbol.iterator](); } }, fetch: (url, options) => new Promise(resolve => pending.push({ url, options, resolve })) };
  vm.runInNewContext(fs.readFileSync('public/saathi.js', 'utf8'), context);
  return { nodes, form, menu, pending, store, resolve(index, data, success = true) { pending[index].resolve({ ok: success, json: async () => success ? { success: true, data } : { success: false, error: data } }); } };
}
test('widget opens, changes menu language and closes with Escape while restoring launcher focus', () => {
  const c = client(); c.nodes.get('saathi-launcher').listeners.click(); assert.equal(c.nodes.get('saathi-panel').hidden, false);
  c.nodes.get('saathi-language').listeners.click(); assert.equal(c.menu.textContent, 'कॉलेज खोजें');
  c.nodes.get('saathi-widget').listeners.keydown({ key: 'Escape', preventDefault() {} }); assert.equal(c.nodes.get('saathi-panel').hidden, true); assert.equal(c.nodes.get('saathi-launcher').focused, true);
});
test('callback submission blocks duplicate clicks and saves only the private reference in browser storage', async () => {
  const c = client(), event = { preventDefault() {} };
  const first = c.form.listeners.submit(event); c.form.listeners.submit(event); assert.equal(c.pending.length, 1);
  const payload = JSON.parse(c.pending[0].options.body); assert.equal(payload.requestType, 'callback'); assert.equal(payload.preferredContactTime, 'Evening, 5–8 pm IST'); assert.equal(payload.partnerConsent, false);
  const id = 'a'.repeat(24), accessKey = 'b'.repeat(64); c.resolve(0, { leadId: id, accessKey }); await first;
  const reference = JSON.parse(c.store.get('btech:message-references'))[0]; assert.equal(reference.accessKey, accessKey); assert.ok(!JSON.stringify(reference).includes(payload.mobile));
  assert.equal(c.nodes.get('saathi-callback-result').children[0].textContent, 'Callback request saved.'); assert.equal(c.form.resetCount, 1); assert.equal(c.nodes.get('saathi-submit-callback').disabled, false);
});
test('callback consent and server failures never produce a false saved confirmation', async () => {
  const c = client(); c.form.elements.contactConsent.checked = false; await c.form.listeners.submit({ preventDefault() {} }); assert.equal(c.pending.length, 0);
  c.form.elements.contactConsent.checked = true; const task = c.form.listeners.submit({ preventDefault() {} }); c.resolve(0, 'Storage temporarily unavailable', false); await task;
  assert.match(c.nodes.get('saathi-callback-result').textContent, /Storage temporarily unavailable/); assert.equal(c.form.resetCount, undefined); assert.equal(c.store.has('btech:message-references'), false);
});
