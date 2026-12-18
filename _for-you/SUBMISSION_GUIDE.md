# Submission guide (do these in order)

**Deadline:** Sagar's email was sent Thu Dec 17, 7:04 PM and says "2 days from now", so aim to send by **Sat Dec 19, ~7 PM IST at the latest**. No time zone is stated, so finish earlier.

The app is built and tested. What only you can do: create your accounts/repo, deploy, record the video in your own voice, and send the email.

## 0. You need
Node 22.13+ (`node -v`), Git, accounts on GitHub, Vercel and Turso (all have free tiers), and Loom or Google Drive for the video.

## 1. Private repo from the template
Browser: open https://github.com/AbhiK24/cmul8-fde-assignment -> **Use this template -> Create a new repository -> Private**.
Or CLI:
```sh
gh repo create campus-help-desk --private --template AbhiK24/cmul8-fde-assignment --clone
cd campus-help-desk
```
(Browser route: `git clone https://github.com/<you>/campus-help-desk.git && cd campus-help-desk`.)

## 2. Drop in my files and commit
Unzip **into** the repo folder, overwriting `server.mjs` and `README.md`:
```sh
unzip -o ~/Downloads/campus-help-desk.zip -d .
npm install
npm test                       # expect: 10 passing
node server.mjs                # try it at http://127.0.0.1:3030, then Ctrl+C
git config user.name "Your Name" && git config user.email "you@example.com"   # if not set
./commit.sh                    # creates 6 meaningful commits
git push origin main
```
Check that `git status` shows no `.env` or `.sqlite` files tracked.

## 3. Create the Turso database
```sh
curl -sSfL https://get.tur.so/install.sh | bash     # (macOS: brew install tursodatabase/tap/turso)
turso auth signup                                   # or: turso auth login
turso db create campus-help-desk
turso db show campus-help-desk --url                # -> libsql://...   (TURSO_DATABASE_URL)
turso db tokens create campus-help-desk             # -> long token     (TURSO_AUTH_TOKEN)
```
Dashboard alternative: https://turso.tech -> create database -> copy URL + create token. No tables to create; the app does it on first request.

## 4. Deploy on Vercel
Easiest: https://vercel.com/new -> import your GitHub repo -> Framework Preset **Other** (leave build settings empty) -> add environment variables `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (Production + Preview) -> Deploy.

CLI alternative:
```sh
npm i -g vercel && vercel login
vercel link
vercel env add TURSO_DATABASE_URL production
vercel env add TURSO_AUTH_TOKEN production
vercel --prod
```
Env var changes only take effect on the **next** deploy.

**Make it public:** Vercel project -> Settings -> Deployment Protection -> turn **Vercel Authentication off** (or at least make sure the production domain `https://<project>.vercel.app` opens without login). Use that short production URL, not the per-deployment one.

## 5. Verify exactly what the brief asks (rehearse before recording)
1. Open the live URL in a **private window**: no login prompt, four tickets visible.
2. Report a ticket ("Printer offline" / "Room 5"). Open the URL in a second browser or phone; it shows there after Refresh.
3. Open the ticket page in two tabs, enter different names, click Claim in both. First wins; the second tab shows the "claimed by X a moment before you" message.
4. Resolve it with a note. Screenshot the card: **ID, owner, note**.
5. Redeploy: `vercel --prod --force` (or Vercel dashboard -> Deployments -> ... -> Redeploy). Reload and screenshot again: same ID, owner, note. This is your before/after evidence.
6. Test the filters; confirm the totals stay the same on every filter.
7. Optional cleanup: if your demo tickets look messy, `turso db shell campus-help-desk "DELETE FROM tickets WHERE id > 4; UPDATE tickets SET status='open', owner=NULL, resolution=NULL WHERE id IN (1,3,4);"` then reload. Do this *before* recording the final take, not after the redeploy proof.

## 6. Record the video (about 15 min)
Use `VIDEO_SCRIPT.md`. Loom: record screen + mic, set link access to anyone with the link. Drive: upload -> Share -> **Anyone with the link: Viewer**. Open the link in a private window to confirm it plays. **Never show the Turso token** (Vercel env var page: don't reveal values; don't run `turso db tokens create` on camera).

## 7. Reply to Sagar's email
Reply on the same thread (the one with "Assignment PDF" in it), with only these two links:

> Subject: Re: (keep the thread subject)
>
> Hi Sagar,
>
> Please find my CMUL8 FDE assignment submission below.
>
> Full name: Gourish Pednekar
> Live application: https://<your-project>.vercel.app
> 15-minute walkthrough: <your Loom / Drive link>
>
> Both links are open without sign-in. Thank you for the opportunity.
>
> Regards,
> Gourish

Last check: open both links in a private window, then send. Keep the app and database alive while they evaluate (don't delete the Vercel project or Turso database).
