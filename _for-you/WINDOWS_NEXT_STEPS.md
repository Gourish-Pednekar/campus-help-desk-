# Windows submission checklist

The starter history and six implementation commits are already in this folder. Do not run `commit.sh` again.

## GitHub

Create a **private, empty** repository named `campus-help-desk` in your GitHub account. Leave README, license and .gitignore unchecked. This checkout already contains the original starter history.

From PowerShell in this folder, replace the account name if needed:

```powershell
git remote add origin https://github.com/Gourish-Pednekar/campus-help-desk.git
git push -u origin main
```

If `origin` already exists, inspect `git remote -v` before changing it. Sign in when Git asks. Keep the repository private.

## Database and deployment

1. Create a free Turso database named `campus-help-desk`. Copy its database URL and create an auth token in the Turso dashboard.
2. Import the private GitHub repository at https://vercel.com/new. Choose Other as the framework. Add `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` as server-side environment variables for Production and Preview. Deploy.
3. Ensure the production URL opens without a login. If protection is enabled, configure public access for the production domain in Vercel project settings. Keep the token private.
4. In a private browser and a second browser session, create a ticket, claim it from competing tabs, resolve it with a note, and check the filters. Redeploy from Vercel and verify the same ID, owner and note remain. Save before/after screenshots.

## Video and reply

Use `VIDEO_SCRIPT.md` as an outline. Narrate the demo and code in your own words, show the Git history and explain one agent suggestion you actually checked. The Windows test cleanup fix is a real example you can review. Hide tokens and environment values. Share the recording with viewer access and test its link in a private window.

Reply on Sagar's original thread with your full name, the production URL and the video URL. Check both links first. Aim to send before Dec 19 evening IST; the email gives no exact cutoff.
