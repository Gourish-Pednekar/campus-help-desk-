// Business rules + request routing. Framework-free so the local server, the Vercel
// functions and the tests all run exactly the same code.
import { getDb } from './db.js';

const STATUSES = ['open', 'in_progress', 'resolved'];
const LIMITS = { title: 120, room: 60, volunteer: 60, resolution: 500 };

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

// Trim, drop zero-width characters (which look blank but are not "whitespace"), enforce a length cap.
function clean(value, field, label, { multiline = false } = {}) {
  if (typeof value !== 'string') throw new HttpError(400, `${label} is required.`, { field });
  let text = value.replace(/[\u200B-\u200D\u2060\uFEFF]/g, '').trim();
  if (!multiline) text = text.replace(/\s+/g, ' ');
  if (!text) throw new HttpError(400, `${label} is required. Blank or spaces-only entries are not accepted.`, { field });
  if (text.length > LIMITS[field]) {
    throw new HttpError(400, `${label} must be ${LIMITS[field]} characters or fewer.`, { field });
  }
  return text;
}

function ticketId(value) {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(400, 'A valid ticket ID is required.', { field: 'id' });
  return id;
}

const toTicket = (r) => ({
  id: Number(r.id),
  title: r.title,
  room: r.room ?? null,
  owner: r.owner ?? null,
  status: r.status,
  resolution: r.resolution ?? null,
  createdAt: r.created_at ?? null,
  claimedAt: r.claimed_at ?? null,
  resolvedAt: r.resolved_at ?? null,
});

async function getTicket(db, id) {
  const { rows } = await db.execute({ sql: 'SELECT * FROM tickets WHERE id = ?', args: [id] });
  return rows[0] ? toTicket(rows[0]) : null;
}

// Totals always cover the WHOLE queue, whichever filter is active.
async function counts(db) {
  const { rows } = await db.execute('SELECT status, COUNT(*) AS n FROM tickets GROUP BY status');
  const out = { open: 0, in_progress: 0, resolved: 0 };
  for (const r of rows) out[r.status] = Number(r.n);
  return { all: out.open + out.in_progress + out.resolved, ...out };
}

async function listTickets({ query }) {
  const db = await getDb();
  const filter = query.status || 'all';
  if (filter !== 'all' && !STATUSES.includes(filter)) {
    throw new HttpError(400, `Unknown filter "${String(filter).slice(0, 30)}". Use all, open, in_progress or resolved.`);
  }
  const result =
    filter === 'all'
      ? await db.execute('SELECT * FROM tickets ORDER BY id')
      : await db.execute({ sql: 'SELECT * FROM tickets WHERE status = ? ORDER BY id', args: [filter] });
  return { status: 200, body: { filter, tickets: result.rows.map(toTicket), counts: await counts(db) } };
}

async function createTicket({ body }) {
  const title = clean(body.title, 'title', 'Title');
  const room = clean(body.room, 'room', 'Room');
  const db = await getDb();
  // The database assigns the ID, so identical titles can never collide.
  const result = await db.execute({
    sql: "INSERT INTO tickets (title, room, status, created_at) VALUES (?, ?, 'open', ?)",
    args: [title, room, new Date().toISOString()],
  });
  const ticket = await getTicket(db, Number(result.lastInsertRowid));
  return { status: 201, body: { ticket, message: `Ticket #${ticket.id} reported.` } };
}

async function claimTicket({ body }) {
  const id = ticketId(body.id);
  const volunteer = clean(body.volunteer, 'volunteer', 'Volunteer name');
  const db = await getDb();

  // One atomic statement is the whole race-condition defence: the WHERE clause only
  // matches while the ticket is still open, so of two simultaneous claims exactly one
  // changes a row. The loser gets rowsAffected = 0 and the first owner is untouched.
  const result = await db.execute({
    sql: `UPDATE tickets SET owner = ?, status = 'in_progress', claimed_at = ?
          WHERE id = ? AND status = 'open' AND owner IS NULL`,
    args: [volunteer, new Date().toISOString(), id],
  });
  const ticket = await getTicket(db, id);
  if (!ticket) throw new HttpError(404, `Ticket #${id} does not exist.`);

  if (result.rowsAffected === 1) {
    return { status: 200, body: { ticket, message: `Ticket #${id} is now yours, ${volunteer}.` } };
  }
  let message;
  if (ticket.status === 'resolved') {
    message = `Ticket #${id} was already resolved${ticket.owner ? ` by ${ticket.owner}` : ''}, so it cannot be claimed.`;
  } else if (ticket.owner && ticket.owner.toLowerCase() === volunteer.toLowerCase()) {
    message = `You have already claimed ticket #${id}.`;
  } else {
    message = `Ticket #${id} was claimed by ${ticket.owner} a moment before you, so your claim was not applied. ${ticket.owner} stays the owner. Please pick another open ticket.`;
  }
  throw new HttpError(409, message, { ticket });
}

async function resolveTicket({ body }) {
  const id = ticketId(body.id);
  const resolution = clean(body.resolution, 'resolution', 'Resolution note', { multiline: true });
  const db = await getDb();

  // Same pattern: only an in-progress ticket matches, so a second resolve changes nothing.
  const result = await db.execute({
    sql: `UPDATE tickets SET status = 'resolved', resolution = ?, resolved_at = ?
          WHERE id = ? AND status = 'in_progress'`,
    args: [resolution, new Date().toISOString(), id],
  });
  const ticket = await getTicket(db, id);
  if (!ticket) throw new HttpError(404, `Ticket #${id} does not exist.`);

  if (result.rowsAffected === 1) {
    return { status: 200, body: { ticket, message: `Ticket #${id} resolved.` } };
  }
  const message =
    ticket.status === 'open'
      ? `Ticket #${id} has not been claimed yet. Claim it before resolving it.`
      : `Ticket #${id} is already resolved, so the original note was kept.`;
  throw new HttpError(409, message, { ticket });
}

const ROUTES = {
  tickets: { GET: listTickets, POST: createTicket },
  claim: { POST: claimTicket },
  resolve: { POST: resolveTicket },
};

// route: 'tickets' | 'claim' | 'resolve'. Always resolves to { status, body }.
export async function dispatch(method, route, { query = {}, body } = {}) {
  try {
    const handlers = ROUTES[route];
    if (!handlers) throw new HttpError(404, 'Unknown route.');
    const handler = handlers[method];
    if (!handler) {
      throw new HttpError(405, `Method ${method} is not allowed here.`, { allow: Object.keys(handlers).join(', ') });
    }
    let parsed = body;
    if (typeof parsed === 'string') {
      try { parsed = JSON.parse(parsed); } catch { throw new HttpError(400, 'Invalid request body.'); }
    }
    if (method === 'POST' && (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))) {
      throw new HttpError(400, 'Request body must be a JSON object.');
    }
    return await handler({ query, body: parsed ?? {} });
  } catch (error) {
    if (error instanceof HttpError) return { status: error.status, body: { error: error.message, ...error.extra } };
    console.error(error);
    return { status: 500, body: { error: 'Something went wrong on the server. Please try again.' } };
  }
}
