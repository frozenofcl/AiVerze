# Security rollout

1. Confirm that the owner UUID in `supabase/all.sql` is correct and that other admins have a server-managed `app_metadata.role` of `admin`. Review existing suspension flags before migration because the old values were user-editable. Take a database backup.
2. Apply `supabase/all.sql` as the database owner before deploying the application. It runs in one transaction. Keep the `private` schema outside the Data API exposed schemas. The first run imports existing bans. Later changes go through `set_user_suspension`. The JSON flags remain a compatibility copy for the account UI. Do not run historical setup scripts.
3. In Supabase Auth, enable leaked-password protection if available and configure the Turnstile provider for password sign-in, registration and recovery. Check allowed domains in Cloudflare. The application sends the challenge token to Supabase for those flows.
4. On Vercel configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDFLARE_TURNSTILE_SITE_KEY` and the server-only `CLOUDFLARE_TURNSTILE_SECRET_KEY` (optionally `TURNSTILE_ALLOWED_HOSTNAMES` as a comma-separated list to strictly pin Turnstile hostnames). Keep provider credentials server-only. Deploy the API and client together. Adjust CSP connect-src for custom Supabase domains. Purge old public audit files from caches.
5. Review the Supabase security advisor and test a real signed-in chat, tutor question, submission and moderator action. Verify the public profile response omits account and moderation data. The two public views use caller privileges. Only the underlying private views use owner rights to project public fields and aggregate counts. Do not grant writes on either view.
6. Check both scheduled workflows on the default branch. The Radar database job alone requires the service key. It only submits pending entries. Publishing uses a separate job with repository write permission.

## GitHub Actions: AI Radar configuration

In the repository's **Settings → Secrets and variables → Actions**, configure the following repository secrets:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL (e.g. `https://your-project.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Supabase project anon key for reading the public catalog |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase service role key for the isolated submission job |

The public project URL may instead be an Actions repository variable named `VITE_SUPABASE_URL` or `SUPABASE_URL`. A secret named `SUPABASE_URL` is also accepted. Never put the service role key in a public variable, Vite environment variable, or committed file. The local `.env` and Vercel environment settings do not automatically apply to GitHub Actions. After configuring the values, run **AI Radar & Ecosystem Sync** on the default branch from the Actions tab.

## Limits and tests

Chat uses a fresh Turnstile token per request and a shared database limit of 40 requests per account per calendar minute. All chat modes share the quota. Submissions require sign-in and allow five successful pending inserts per account per hour. Guest preferences and conversations stay on the device.

Run `npm test`, `npm run build` and `npm audit`. Run `tests/security.sql` only on a disposable empty database after setup. The test harness must supply Supabase roles, auth.users and auth.uid(), and have auth.jwt() read the test claims from the request.jwt.claims setting. The tests roll back their fixtures.
