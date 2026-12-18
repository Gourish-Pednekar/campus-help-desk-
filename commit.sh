#!/usr/bin/env bash
# Records the work as six focused commits. Run once from the repo root, after `npm test` passes.
set -euo pipefail
git rm -q -f index.html 2>/dev/null || rm -f index.html   # the page now lives in public/

git add package.json package-lock.json .gitignore .env.example lib/db.js
git commit -q -m "Add libSQL database layer with in-place migration and starter sample data"

git add lib/desk.js
git commit -q -m "Add ticket rules: server-side validation, atomic claim/resolve, whole-queue counts"

git add server.mjs api lib/vercel.js vercel.json
git commit -q -m "Expose JSON routes for the local server and Vercel functions"

git add public
git commit -q -m "Build the help desk page: report, claim, resolve, filters with totals"

git add tests run-tests.mjs
git commit -q -m "Test validation, simultaneous claims, resolve rules, counts and migration"

git add README.md
git commit -q -m "Document setup, design decisions, assumptions and deployment"

git log --oneline | head -8
