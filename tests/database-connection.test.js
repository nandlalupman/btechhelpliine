const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const fs = require('fs');

test('concurrent cold requests share one connection; failures and disconnects can retry', async () => {
  const attempts = [];
  const mongoose = { connection: { readyState: 0 }, connect: () => new Promise((resolve, reject) => attempts.push({ resolve, reject })) };
  const context = { require: () => mongoose, module: { exports: {} }, process: { env: { VERCEL: '1', MONGODB_URI: 'mongodb://example.invalid/test' } }, console: { error() {} } };
  vm.runInNewContext(fs.readFileSync('server/config/db.js', 'utf8'), context);
  const connect = context.module.exports;
  const first = connect(), second = connect();
  assert.equal(attempts.length, 1);
  attempts[0].reject(new Error('temporary outage'));
  await assert.rejects(first, /temporary outage/);
  await assert.rejects(second, /temporary outage/);
  const retry = connect();
  assert.equal(attempts.length, 2);
  mongoose.connection.readyState = 1; attempts[1].resolve(mongoose);
  assert.equal(await retry, mongoose);
  assert.equal(await connect(), mongoose);
  assert.equal(attempts.length, 2);
  mongoose.connection.readyState = 0;
  const reconnect = connect();
  assert.equal(attempts.length, 3);
  mongoose.connection.readyState = 1; attempts[2].resolve(mongoose);
  assert.equal(await reconnect, mongoose);
});

test('static assets skip database startup while data requests still connect', async () => {
  let connections = 0, syncs = 0, served = 0;
  const context = { module: { exports: {} }, process: { env: { MONGODB_URI: 'mongodb://example.invalid/test' } }, console, require: name => {
    if (name.includes('server.js')) return () => { served++; };
    if (name.includes('config/db')) return async () => { connections++; };
    return { ensureApprovedColleges: async () => { syncs++; } };
  } };
  vm.runInNewContext(fs.readFileSync('api/index.js', 'utf8'), context);
  for (const url of ['/brand.css', '/assets/logos/btechhelpline.jpg?v=2', '/assets/colleges/arya-college-logo.png', '/login', '/register', '/messages/']) await context.module.exports({ method: 'GET', url }, {});
  assert.equal(connections, 0);
  assert.equal(syncs, 0);
  await context.module.exports({ method: 'GET', url: '/api/discovery' }, {});
  assert.equal(connections, 1);
  assert.equal(served, 7);
});
