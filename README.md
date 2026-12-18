# Campus help desk

A small full-stack help desk for Riya's volunteers: report a problem, claim it so nobody doubles up, resolve it with a note, and filter the queue by status. Finished jobs are kept.

> Yesterday two volunteers went to fix the same printer. We have identical printers in different rooms. People leave the queue open all morning. At shift change, I need to see what is still waiting, who is working on what and how the last person fixed a problem. Please keep finished jobs around.

## Run it locally

Needs Node.js 22.13+ or 24 LTS. **This version needs one `npm install`** (the starter had none) because the same code now talks to a hosted database in production.

```sh
npm install
node server.mjs        # http://127.0.0.1:3030, data in ./desk.sqlite
npm test               # 10 tests: validation, races, migration, filters
```

- With no environment variables, data lives in a local `desk.sqlite` file.
- If you already have a starter `desk.sqlite`, it is upgraded in place on startup (new columns added, Mira's ticket becomes *in progress*). For a clean demo, stop Node and rename the file.

## How it works

| Piece | Where |
| --- | --- |
| Page (no build step) | `public/index.html` |
| Rules: validation, claim, resolve, counts | `lib/desk.js` |
| Database + schema + sample data | `lib/db.js` |
| Vercel functions (`/api/tickets`, `/api/claim`, `/api/resolve`) | `api/*.js` via `lib/vercel.js` |
| Local dev server (same rules) | `server.mjs` |

| Route | Purpose |
| --- | --- |
| `GET /api/tickets?status=all\|open\|in_progress\|resolved` | Tickets in that view **plus totals for the whole queue** |
| `POST /api/tickets` `{title, room}` | Report a problem |
| `POST /api/claim` `{id, volunteer}` | Claim an open ticket |
| `POST /api/resolve` `{id, resolution}` | Resolve an in-progress ticket |

### Design decisions

- **No duplicate claims, even from two tabs.** The claim is a single conditional statement:
  `UPDATE tickets SET owner=?, status='in_progress' WHERE id=? AND status='open' AND owner IS NULL`.
  The database applies it to exactly one of two simultaneous requests. The other sees `rowsAffected = 0`, gets a `409` and a message naming the owner who got there first. There is no read-then-write gap.
- **Same rule for resolve** (`WHERE status='in_progress'`), so a repeat resolve changes nothing and the original note stays.
- **Server-side validation.** Titles, rooms, names and notes are trimmed, zero-width characters are stripped, blank or spaces-only input is rejected, and lengths are capped. The browser only displays the server's message.
- **Unique IDs come from the database** (`AUTOINCREMENT`), so identical titles ("Printer offline" twice) never collide. Rooms disambiguate identical printers.
- **Nothing is deleted.** Resolved tickets stay with owner, note and timestamps.
- **Totals ignore the filter**: the API always returns counts for the entire table.
- **Sample data**: IDs 1-4 kept; #2 (Mira) is in progress, the rest open; the rooms are unknown so the page shows "Not recorded".
- The page writes with `textContent` only, so ticket text can never inject HTML.

### Assumptions and questions for Riya

- Any volunteer may resolve any in-progress ticket (not just the owner). *Should only the owner be allowed?*
- Names are free text, no sign-in (as the brief allows). *Do you want a fixed volunteer list to avoid typos?*
- There is no "release a claim" button. *What should happen when someone leaves mid-job?*
- Manual refresh only; no live updates (as the brief allows).

## Deploy (Vercel + Turso)

1. Create a Turso database; copy its URL and an auth token.
2. In Vercel, import the repo and set two **server-side** environment variables: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`. Never commit them (`.env*` is git-ignored; `.env.example` shows the names).
3. Deploy. The tables and sample tickets are created on the first request.

What changed from local: SQLite file -> hosted Turso (Vercel's filesystem is read-only and ephemeral), `server.mjs` -> serverless functions in `api/`, page moved to `public/`. The business rules are the same file in both.
