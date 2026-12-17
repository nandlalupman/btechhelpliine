const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const vm = require('vm');
function setup(response, next = '/dashboard#my-experience') {
  const nodes = new Map(), store = new Map(), redirects = [];
  const node = id => { if (!nodes.has(id)) nodes.set(id, { value: '', hidden: true, classList: { toggle() {} }, handlers: {}, addEventListener(e, fn) { this.handlers[e] = fn; }, setAttribute() {}, reportValidity() { return true; } }); return nodes.get(id); };
  node('email').value = 'Student@Example.com'; node('password').value = 'Secret123'; node('password').type = 'password';
  const requests = [];
  const context = { URLSearchParams, AbortSignal, TypeError, API_URL: 'https://example.com', location: { search: '?next=' + encodeURIComponent(next), replace: v => redirects.push(v), assign: v => redirects.push(v) }, document: { getElementById: node }, localStorage: { setItem: (k,v) => store.set(k,v) }, sessionStorage: { setItem: (k,v) => store.set(k,v) }, window: { BtechSession: { safeNext: v => v?.startsWith('/') && !v.startsWith('//') ? v : '', destination: () => '/dashboard', read: () => '', clear() { store.clear(); } } }, fetch: async (url, options) => { requests.push({ url, body: JSON.parse(options.body) }); return { ok: response.status === 200, status: response.status, json: async () => response.body }; } };
  vm.runInNewContext(fs.readFileSync('public/login-simple.js','utf8'), context);
  return { node, store, requests, redirects, submit: () => node('login-form').handlers.submit({ preventDefault() {} }) };
}
test('simple login saves authenticated session and returns to the requested review section', async () => {
  const app = setup({ status: 200, body: { success: true, token: 'signed-token', user: { role: 'student', name: 'Student', email: 'student@example.com' } } });
  await app.submit();
  assert.equal(app.requests[0].body.email,'student@example.com');
  assert.equal(app.store.get('token'),'signed-token');
  assert.deepEqual(app.redirects,['/dashboard#my-experience']);
  app.node('toggle-password').handlers.click(); assert.equal(app.node('password').type,'text');
});
test('unverified login keeps verification and intended destination without storing a session', async () => {
  const app = setup({ status: 403, body: { success: false, unverified: true, email: 'student@example.com' } });
  await app.submit();
  assert.equal(app.store.get('token'),undefined);
  assert.equal(app.store.get('verification-email'),'student@example.com');
  assert.match(app.redirects[0],/^\/verify-email\/\?next=/);
});
test('failed login stays on the form and enables retry', async () => {
  const app = setup({ status: 401, body: { success: false, error: 'Invalid email or password' } });
  await app.submit();
  assert.equal(app.node('login-status').textContent,'Invalid email or password');
  assert.equal(app.node('login-submit').disabled,false);
  assert.deepEqual(app.redirects,[]);
  assert.equal(app.store.size,0);
});
