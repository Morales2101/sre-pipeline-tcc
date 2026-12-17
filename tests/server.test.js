'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../src/server');

let server;
let baseUrl;

test.before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

test('GET /health responde 200 com status ok', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
});

test('GET / entrega o front-end com cabeçalhos de segurança', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(res.headers.get('content-security-policy'));
  assert.match(await res.text(), /Lista de Tarefas/);
});

test('GET /tasks.js entrega as regras compartilhadas', async () => {
  const res = await fetch(`${baseUrl}/tasks.js`);
  assert.equal(res.status, 200);
});

test('arquivo inexistente retorna 404', async () => {
  const res = await fetch(`${baseUrl}/nao-existe.html`);
  assert.equal(res.status, 404);
});

test('path traversal é bloqueado', async () => {
  const res = await fetch(`${baseUrl}/..%2F..%2Fpackage.json`);
  assert.notEqual(res.status, 200);
});

test('POST não é permitido', async () => {
  const res = await fetch(`${baseUrl}/`, { method: 'POST' });
  assert.equal(res.status, 405);
});
