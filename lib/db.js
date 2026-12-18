// Database layer. One code path for both environments:
//   local   -> a SQLite file (file:desk.sqlite) when TURSO_DATABASE_URL is unset
//   Vercel  -> hosted Turso (libSQL) via TURSO_DATABASE_URL + TURSO_AUTH_TOKEN
import { createClient } from '@libsql/client';

const ready = new Map(); // url -> Promise<client> (schema is ensured once per process)

function config() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    if (process.env.VERCEL) throw new Error('TURSO_DATABASE_URL is not set on the server');
    return { url: 'file:desk.sqlite' };
  }
  return { url, authToken: process.env.TURSO_AUTH_TOKEN };
}

const CREATE = `
  CREATE TABLE IF NOT EXISTS tickets (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    room        TEXT,
    owner       TEXT,
    status      TEXT NOT NULL DEFAULT 'open'
                CHECK (status IN ('open', 'in_progress', 'resolved')),
    resolution  TEXT,
    created_at  TEXT,
    claimed_at  TEXT,
    resolved_at TEXT
  )`;

// Columns the starter table (id, title, owner) did not have. Added in place so an
// existing desk.sqlite keeps its rows instead of needing a manual reset.
const ADDED_COLUMNS = {
  room: 'TEXT',
  status: "TEXT NOT NULL DEFAULT 'open'",
  resolution: 'TEXT',
  created_at: 'TEXT',
  claimed_at: 'TEXT',
  resolved_at: 'TEXT',
};

async function init(db) {
  await db.execute(CREATE);
  const info = await db.execute('PRAGMA table_info(tickets)');
  const have = new Set(info.rows.map((r) => r.name));
  const migratingStatus = !have.has('status');
  for (const [name, ddl] of Object.entries(ADDED_COLUMNS)) {
    if (!have.has(name)) await db.execute(`ALTER TABLE tickets ADD COLUMN ${name} ${ddl}`);
  }
  // Starter rows with an owner (Mira's #2) are in progress; the rest stay open.
  if (migratingStatus) await db.execute("UPDATE tickets SET status = 'in_progress' WHERE owner IS NOT NULL");

  // Starter sample data, same IDs as the brief. Rooms are unknown, so NULL (UI shows a placeholder).
  const now = new Date().toISOString();
  const seed = (id, title, owner, status) => ({
    sql: 'INSERT OR IGNORE INTO tickets (id, title, room, owner, status, created_at) VALUES (?, ?, NULL, ?, ?, ?)',
    args: [id, title, owner, status, now],
  });
  await db.batch(
    [
      seed(1, 'Printer offline', null, 'open'),
      seed(2, 'Projector flickers', 'Mira', 'in_progress'),
      seed(3, 'Printer offline', null, 'open'),
      seed(4, 'Wi-Fi drops in Room 6', null, 'open'),
    ],
    'write',
  );
  return db;
}

export function getDb() {
  const cfg = config();
  if (!ready.has(cfg.url)) {
    const promise = init(createClient(cfg)).catch((error) => {
      ready.delete(cfg.url); // let the next request retry instead of caching a failure
      throw error;
    });
    ready.set(cfg.url, promise);
  }
  return ready.get(cfg.url);
}

