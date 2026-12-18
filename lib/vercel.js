// Adapts dispatch() to a Vercel Node function.
import { dispatch } from './desk.js';

export function makeHandler(route) {
  return async function handler(req, res) {
    const query = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams);
    const out = await dispatch(req.method, route, { query, body: req.body });
    res.setHeader('Cache-Control', 'no-store');
    if (out.status === 405) res.setHeader('Allow', out.body.allow);
    res.status(out.status).json(out.body);
  };
}
