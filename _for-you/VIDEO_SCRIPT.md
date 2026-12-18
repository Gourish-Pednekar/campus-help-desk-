# 15-minute walkthrough: what to say and show

Say it in your own words; these are prompts, not a script to read. Have open: live URL (private window), VS Code with the repo, GitHub commit list (or `git log --oneline`), Vercel dashboard (env values hidden).

## 00-02  Riya's problem
Her message has **two clues**:
1. *"identical printers in different rooms"* -> titles can be identical (the starter already has two "Printer offline"), so ticket **ID** is what identifies a job and **room** is what tells printers apart.
2. *"see what is still waiting, who is working on what and how the last person fixed a problem... keep finished jobs"* -> I need **status + owner + a resolution note**, stored permanently. Never delete.

Questions I'd ask Riya: may anyone resolve a ticket or only the owner? What if a volunteer leaves mid-job (release a claim)? Fixed volunteer list or free-text names? How many volunteers/tickets per day?
Assumptions I made: free-text names, anyone can resolve, no sign-in, manual refresh, sample rooms unknown -> "Not recorded".

## 02-05  Live demo (live URL)
Report a ticket -> show a **blank/spaces-only** report rejected with its message -> claim it (name auto-filled) -> resolve with empty note (rejected) then a real note -> click All / Open / In progress / Resolved and point out the **totals do not change** with the filter. Then the failed action: two tabs claim the same ticket; show the second tab's message ("claimed by Asha a moment before you... Asha stays the owner").

## 05-08  Trace a click
Click "Claim" in `public/index.html` -> `post('/api/claim', {id, volunteer})` -> `api/claim.js` -> `lib/vercel.js` -> `dispatch` in `lib/desk.js` -> `claimTicket`: validate id + trim/clean the name -> **one** `UPDATE ... WHERE id=? AND status='open' AND owner IS NULL` -> `rowsAffected` 1 = success, 0 = someone was first -> read the row back -> JSON `200` or `409` + message -> page shows the message and calls `load()` so the screen matches the DB.
**Duplicate claims:** the check and the write are the same statement, so the database lets only one of two simultaneous requests change the row. A "SELECT then UPDATE" would let both pass. Show the test "8 simultaneous claims -> exactly one winner" in `tests/desk.test.js` and run `npm test`.

## 08-10  Git + coding agent
Show the 6 commits. Pick **one real agent suggestion you verified.** Candidates from this build (use whichever you actually checked, and say how):
- *Claim first drafted as read-then-write* (SELECT owner; if null, UPDATE). Check: reasoned that two requests can both read `NULL`; proved it with the parallel-claims test; **changed** it to the single conditional UPDATE.
- *Validation:* plain `.trim()` still accepted zero-width characters that look blank; **added** stripping of them, with a test.
- *Starter schema:* existing `desk.sqlite` had no status/room columns; instead of telling people to delete it, **kept** the suggestion to migrate in place, and tested it from an old-schema file.
Say what you kept and what you changed. Be honest about what you reviewed.

## 10-13  Deploy + persistence
Vercel's filesystem is read-only/ephemeral, so the SQLite file can't work there -> **Turso** (hosted libSQL). Same code: `lib/db.js` picks `file:desk.sqlite` locally or `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` in production (env vars on the server only, never in Git or browser code; they are hidden on screen). `server.mjs` became serverless functions in `api/`, the page moved to `public/`. Show your **before/after screenshots** (or redeploy live): same ticket ID, owner and note after redeploy.

## 13-15  Issue, next steps, summary
One issue to tell: pick a real one you hit. From this build: the starter's schema had no room/status, so I added an in-place migration; also `node --test tests/` fails on Node 22 (needs a file pattern), and Vercel needs a hosted DB. How your approach changed.
Next steps: owner-only resolve (if Riya wants), release/reassign a claim, volunteer list or sign-in, search by room, shift-change summary view, live refresh, rate limiting.
Close: "Riya, you can now see what's waiting, who has what, and how each job was fixed, and two volunteers can't take the same printer."
