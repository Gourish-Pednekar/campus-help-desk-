# CMUL8 · Campus help desk

**Forward Deployed Engineer (FDE) · Entry-level take-home**

You are working directly with Riya, who runs a campus help desk. Turn her message into a small working app. Explain your choices to Riya and to the engineer who will maintain it.

> Yesterday two volunteers went to fix the same printer. We have identical printers in different rooms. People leave the queue open all morning. At shift change, I need to see what is still waiting, who is working on what and how the last person fixed a problem. Please keep finished jobs around.

Allow **2 hours for the build**, **20 minutes for one review change** and **15 minutes for a narrated screen recording**. Waiting for feedback is outside the time budget. Submit partial work if needed. Explain what you would finish next.

## 1. Make a private copy

1. Select **Use this template → Create a new repository**. Choose your account and **Private**. Keep the default branch as the starting point.
2. Clone your copy with Git. Create a branch named `build/help-desk`.
3. Before using a coding agent, write a short `PLAN.md` in your own words. Identify two clues in Riya’s message. For each, write a question you would ask and the assumption you will use. Sketch how one action travels from the browser to storage and back. Commit the plan.
4. Use a coding agent for at least one implementation or debugging step. You are responsible for the result. Keep one example you can explain in the recording.

Keep your solution private. Do not fork this public template or open a pull request here.

## 2. Run the starter

Use Node.js 22.13+ or 24 LTS with built-in SQLite. No package installation is needed.

```sh
node server.mjs
```

Open http://127.0.0.1:3030. You should see four sample tickets. A SQLite experimental warning is normal on some Node versions. Refresh after HTML edits. Restart Node after server edits.

- `index.html` renders the queue. `server.mjs` serves the page and creates `desk.sqlite` locally.
- `GET /tickets` returns tickets with an ID, title and owner. A null owner means unclaimed. Ticket #2 already belongs to Mira.
- `POST /claim` reads JSON but deliberately returns 501 until you implement it. Choose the other routes and fields.
- If you change the schema, document how to start from a fresh copy. For a clean local demo, stop Node and rename the database to an unused backup name.

## 3. Build the volunteer workflow

| Capability | What Riya should be able to do |
| --- | --- |
| Report a problem | Enter a title and room. Reject empty or whitespace-only input. Give each report its own ID, even when titles match. |
| Claim work | Enter a volunteer name and claim an open ticket. Show the owner. The first successful claim must stand, even from two open tabs. |
| Resolve a ticket | Move an in-progress ticket to resolved with a required resolution note. Keep the owner and note visible. Prevent repeat claims and repeat resolution. |
| Manage the queue | Filter by Open, In progress or Resolved. Provide an All view and show accurate totals for each status across the whole queue. |

Treat the unowned sample rows as open and Mira’s row as in progress. Use a placeholder for missing sample rooms. Keep the same ticket IDs.

Build the page, server routes and SQLite writes. Validate writes on the server. Show useful errors and keep saved changes after a restart. Manual refresh is fine. Use fictional data. Skip sign-in, deployment, live updates and elaborate styling.

## 4. Submit for review

- Make small commits as you work. Separate the plan and at least two meaningful implementation changes. Push your branch. Open a **pull request (PR)** from that branch into **your own main branch**. Leave it open.
- Fill in the PR template. Include setup instructions, a normal case and a failure case you actually checked. Describe any incomplete work.
- Invite **AbhiK24** as a collaborator on your private repository. Send the PR link through the channel where you received this assignment. Do this before recording.
- The reviewer will leave one request on the PR. Reply in your own words with the intended outcome. Ask a question if needed. Push a separate commit to the same branch. Reply with the commit link and what you verified. Preserve the earlier commits. If the behavior already works, show evidence and add a regression check or a documented reproduction.

## 5. Record a 15-minute walkthrough

Record your screen with narration after the review. A webcam and video editing are optional. Use your running app, actual code and Git history. Explain the reasoning behind what you show.

| Time | Audience and evidence |
| --- | --- |
| 0–2 min | Tell Riya what problem you understood. Which clues changed your plan? What did you assume? |
| 2–5 min | Demo the workflow from a new report to resolution. Show the filters and one failure. Explain what the volunteer sees. |
| 5–8 min | Walk an engineer through one click, HTTP request, server check, database write and response. Explain how two similar tickets stay distinct and what happens if two tabs claim one ticket. |
| 8–10 min | Show one instruction you gave the agent, the code it suggested and how you checked it. Explain one decision you made yourself. |
| 10–13 min | Show your branch, commits and PR. Explain the feedback, show the actual change in the diff and demonstrate the result. Where else would the same lesson apply? |
| 13–15 min | Switch back to Riya. Explain what is ready, one limitation and what you would do next. |

Send the **PR link and restricted-access video link** privately to the reviewer through the original channel. Give the reviewer viewing access, and keep the video out of Git. Hide credentials, notifications and personal information. We assess clarity, technical understanding and evidence. Accent and production quality carry no marks.
