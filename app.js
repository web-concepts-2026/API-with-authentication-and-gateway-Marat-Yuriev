import path from 'node:path';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { signToken, verifyToken } from './jwt.js';

const TOKEN_LIFETIME = 15 * 60;

function nowInSeconds() {
  return Math.floor(Date.now() / 1000);
}

export function buildApp(config) {
  const app = Fastify();

  app.register(fastifyStatic, {
    root: path.join(import.meta.dirname, 'public'),
  });

  app.post('/auth', async (request, reply) => {
    const { login, password } = request.body || {};

    if (login !== config.login || password !== config.password) {
      return reply.code(401).send({ error: 'Wrong login or password' });
    }

    const iat = nowInSeconds();
    const payload = { login, iat, exp: iat + TOKEN_LIFETIME };

    return { token: signToken(payload, config.secret) };
  });

  app.register(async (api) => {
    api.addHook('onRequest', async (request, reply) => {
      const header = request.headers.authorization || '';
      const [scheme, token] = header.split(' ');

      if (scheme !== 'Bearer' || !verifyToken(token, config.secret, nowInSeconds())) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }
    });

    api.get('/products', async (request, reply) => {
      const url = new URL('/api/products', config.apiUrl);

      for (const name of ['page', 'limit', 'search']) {
        if (request.query[name]) url.searchParams.set(name, request.query[name]);
      }

      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(5000) });

        if (!response.ok) {
          return reply.code(502).send({ error: 'External API returned an error' });
        }

        return await response.json();
      } catch {
        return reply.code(502).send({ error: 'External API is unavailable' });
      }
    });
  }, { prefix: '/api' });

  return app;
}
