import test from 'node:test';
import assert from 'node:assert';
import { signToken, verifyToken } from '../jwt.js';

const secret = 'test-secret';
const payload = { login: 'student', iat: 1000, exp: 1900 };

test('правильний токен повертає payload', () => {
  const token = signToken(payload, secret);
  assert.deepStrictEqual(verifyToken(token, secret, 1500), payload);
});

test('прострочений токен не проходить', () => {
  const token = signToken(payload, secret);
  assert.strictEqual(verifyToken(token, secret, 1900), null);
});

test('інший секрет не проходить', () => {
  const token = signToken(payload, secret);
  assert.strictEqual(verifyToken(token, 'other-secret', 1500), null);
});

test('змінений payload не проходить', () => {
  const [header, , signature] = signToken(payload, secret).split('.');
  const fake = Buffer.from(JSON.stringify({ ...payload, login: 'admin' })).toString('base64url');
  assert.strictEqual(verifyToken(`${header}.${fake}.${signature}`, secret, 1500), null);
});

test('зіпсований токен не проходить', () => {
  assert.strictEqual(verifyToken('abc', secret, 1500), null);
  assert.strictEqual(verifyToken('a.b.c', secret, 1500), null);
  assert.strictEqual(verifyToken(undefined, secret, 1500), null);
});
