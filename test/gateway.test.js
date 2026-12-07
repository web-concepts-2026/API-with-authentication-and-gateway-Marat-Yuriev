import test from 'node:test';
import assert from 'node:assert';
import { buildApp } from '../app.js';
import { signToken } from '../jwt.js';

const config = {
  login: 'student',
  password: 'pass',
  secret: 'test-secret',
  apiUrl: 'https://api.example.com',
};

function authHeader() {
  const now = Math.floor(Date.now() / 1000);
  const token = signToken({ login: 'student', iat: now, exp: now + 60 }, config.secret);
  return { authorization: `Bearer ${token}` };
}

test('gateway передає параметри і повертає дані', async (t) => {
  const data = { data: [{ name: 'Phone' }], pagination: { page: 3, totalPages: 3 } };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const app = buildApp(config);

  const response = await app.inject({
    url: '/api/products?page=3&limit=5&search=phone',
    headers: authHeader(),
  });

  assert.strictEqual(response.statusCode, 200);
  assert.deepStrictEqual(response.json(), data);
  assert.strictEqual(
    String(fetchMock.mock.calls[0].arguments[0]),
    'https://api.example.com/api/products?page=3&limit=5&search=phone'
  );
});

test('без токена 401 і fetch не викликається', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  const app = buildApp(config);

  const response = await app.inject({ url: '/api/products' });

  assert.strictEqual(response.statusCode, 401);
  assert.strictEqual(fetchMock.mock.callCount(), 0);
});

test('помилка зовнішнього API дає 502', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('error', { status: 500 }));
  const app = buildApp(config);

  const response = await app.inject({ url: '/api/products', headers: authHeader() });

  assert.strictEqual(response.statusCode, 502);
});

test('недоступний зовнішній API дає 502', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('network error');
  });
  const app = buildApp(config);

  const response = await app.inject({ url: '/api/products', headers: authHeader() });

  assert.strictEqual(response.statusCode, 502);
});
