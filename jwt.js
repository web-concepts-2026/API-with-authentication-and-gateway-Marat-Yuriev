import crypto from 'node:crypto';

function encode(object) {
  return Buffer.from(JSON.stringify(object)).toString('base64url');
}

function createSignature(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

export function signToken(payload, secret) {
  const header = encode({ alg: 'HS256', typ: 'JWT' });
  const body = encode(payload);
  const signature = createSignature(`${header}.${body}`, secret);

  return `${header}.${body}.${signature}`;
}

export function verifyToken(token, secret, nowInSeconds) {
  if (typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [header, body, signature] = parts;

  const expected = createSignature(`${header}.${body}`, secret);

  if (signature !== expected) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString());

    if (typeof payload.exp !== 'number') return null;
    if (nowInSeconds >= payload.exp) return null;

    return payload;
  } catch {
    return null;
  }
}