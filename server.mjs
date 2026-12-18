// Local development server: node server.mjs  ->  http://127.0.0.1:3030
// Serves the page and maps /api/* to the same dispatch() the Vercel functions use.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dispatch } from './lib/desk.js';

const page = new URL('./public/index.html', import.meta.url);
const PORT = Number(process.env.PORT) || 3030;

function send(res, status, data, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let raw = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 8192) throw new Error('Body too large');
  }
  return raw ? JSON.parse(raw) : {};
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(readFileSync(page));
    }
    const match = url.pathname.match(/^\/api\/(\w+)$/);
    if (!match) return send(res, 404, { error: 'Unknown route.' });
    let body;
    if (req.method === 'POST') {
      try { body = await readBody(req); } catch { return send(res, 400, { error: 'Invalid request body.' }); }
    }
    const out = await dispatch(req.method, match[1], { query: Object.fromEntries(url.searchParams), body });
    send(res, out.status, out.body, out.status === 405 ? { Allow: out.body.allow } : {});
  } catch (error) {
    console.error(error);
    send(res, 500, { error: 'Something went wrong on the server. Please try again.' });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Open http://127.0.0.1:${PORT}`));
