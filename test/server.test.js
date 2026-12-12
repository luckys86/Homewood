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

test('POST /api/calculate возвращает расчёт', async () => {
  const res = await fetch(`${base}/api/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ width: 800, height: 2000, depth: 500, columns: [{ shelves: 2 }] }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.parts.length > 0);
  assert.ok(data.cost.total > 0);
});

test('ошибка в параметрах даёт 400', async () => {
  const res = await fetch(`${base}/api/calculate`, { method: 'POST', body: '{"width": 10}' });
  assert.equal(res.status, 400);
  assert.ok((await res.json()).error);
});

test('статика и ядро для браузера', async () => {
  assert.equal((await fetch(`${base}/`)).status, 200);
  const core = await fetch(`${base}/core/index.js`);
  assert.equal(core.status, 200);
  assert.match(core.headers.get('content-type'), /javascript/);
  assert.equal((await fetch(`${base}/core/../../package.json`)).status, 404);
});
