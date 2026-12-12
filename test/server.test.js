import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../src/server.js';

let server;
let base;

before(async () => {
  server = createServer();
  await new Promise((r) => server.listen(0, r));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('GET /api/types', async () => {
  const res = await fetch(`${base}/api/types`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).length, 5);
});

test('POST /api/validate', async () => {
  const post = (body) => fetch(`${base}/api/validate`, { method: 'POST', body: JSON.stringify(body) }).then((r) => r.json());
  const ok = await post({ type: 'tv', answers: { leftWall: false, backWallWidth: 2000, rightWall: false, roomHeight: 2600, leftWallLength: 5 } });
  assert.equal(ok.ok, true);
  assert.equal(ok.answers.leftWallLength, undefined);
  const bad = await post({ type: 'tv', answers: {} });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.backWallWidth);
  assert.equal((await fetch(`${base}/api/validate`, { method: 'POST', body: '{' })).status, 400);
});

test('статика и ядро для браузера', async () => {
  assert.equal((await fetch(`${base}/`)).status, 200);
  const core = await fetch(`${base}/core/index.js`);
  assert.equal(core.status, 200);
  assert.match(core.headers.get('content-type'), /javascript/);
  assert.equal((await fetch(`${base}/core/../../package.json`)).status, 404);
});
