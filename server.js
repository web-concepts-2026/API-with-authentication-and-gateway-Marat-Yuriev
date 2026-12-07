import { buildApp } from './app.js';

const { LOGIN, PASSWORD, JWT_SECRET, API_URL } = process.env;

const app = buildApp({
  login: LOGIN,
  password: PASSWORD,
  secret: JWT_SECRET,
  apiUrl: API_URL,
});

await app.listen({ port: 3000 });
console.log('Server: http://localhost:3000');
