# Preview, private staging and recovery

Phase 3 runs without an account. Use a Cloudflare branch preview or a temporary Cloudflare preview for the synthetic demo. Phase 4 requires a separate Supabase staging project and OAuth client. Use synthetic academic data throughout staging and recovery.

## Connected Cloudflare preview

1. Sign in to Cloudflare and open the [failed Workers build](https://dash.cloudflare.com/678a2a10f10cd9cf41ed0982466c77b0/workers/services/view/univeristy-academic-planner/production/builds/51ccd4c2-160e-497a-93d9-2b3bc9247968). The GitHub check identifies the run but gives no error text. Record the first failed step and its error lines with any credential values redacted.
2. On the `univeristy-academic-planner` Worker, open **Settings → Build**. Confirm the connected repository is `siddharth-singh34/univeristy-academic-planner`, root is the repository root, production branch is `main`, and Preview builds include `feat/planner-mvp`. The commands are `npm run build`, `npx wrangler deploy` for production, and `npx wrangler preview` for branch previews. The branch check uses the repository's Node 24 config and pinned Wrangler. If the dashboard shows the legacy preview setup, follow the [one-time switch to Worker Previews](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/). Use the [Workers Builds settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) for changes justified by the log.
3. Retry a **preview** build from the feature branch and record the commit, build ID and stable preview origin shown by Cloudflare. Verify HTTP 200, the built JavaScript and CSS, the mobile sample flow, `Content-Security-Policy`, `X-Content-Type-Options` and `Referrer-Policy`. Use the stable branch URL for OAuth so a new build keeps the same callback destination.

## Supabase staging setup

1. In the [Supabase dashboard](https://supabase.com/dashboard/projects), create `university-academic-planner-staging` on the Free plan in Singapore if available. Use a unique database password stored in your password manager. Record the staging project ref and confirm it differs from any production project. If all free slots are occupied, record the blocker before provisioning.
2. Run the commands below from this checkout with the [Supabase CLI](https://supabase.com/docs/reference/cli/introduction). The project ref is the hostname prefix in the staging project URL. Complete CLI sign-in and any database-password prompt locally. Review the link output and dry run before applying migrations. Both planner migrations should be listed on a fresh staging project.

   ```powershell
   $plannerStagingRef = '<staging-project-ref>'
   npx.cmd supabase login
   npx.cmd supabase link --project-ref $plannerStagingRef
   npx.cmd supabase db push --linked --dry-run
   npx.cmd supabase db push --linked
   npx.cmd supabase migration list --linked
   ```

3. In the staging SQL Editor, confirm the writer owns `public.save_planner(integer,uuid,jsonb)`, has neither login nor RLS bypass nor `CREATE` on `public`, and has no usage on `auth`. Check that only authenticated client roles can execute the public planner RPCs, all planner tables have RLS, and `planner_account_deletion` is enabled on `auth.users`. The writer reads the request owner through a private function. The temporary schema and role grants needed to transfer ownership are removed within the migration. [Managed Supabase role grants](https://supabase.com/kb/troubleshooting/cant-revoke-a-role-membership-granted-by-supabase_admin-d08922).
4. In Supabase **Authentication → URL Configuration**, set **Site URL** to the stable staging preview origin and add its exact root URL, `https://<preview-host>/`, to **Redirect URLs**. Add a local origin only if needed for the pilot and use its exact root URL. The app uses PKCE and the exact root of its current origin as the frontend redirect.
5. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), use a dedicated staging project or client. Set the audience to testing, add the two designated test identities, and use the identity scopes `openid`, email and profile. Create a web application client. Set **Authorized JavaScript origins** to the stable preview origin and **Authorized redirect URIs** to the staging Supabase callback, `https://<staging-project-ref>.supabase.co/auth/v1/callback`. In the staging Supabase Google provider settings, enable the provider and enter that staging client ID and client secret. Use GitHub only for an approved closed pilot. [Supabase Google OAuth setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).
6. Deploy the deletion Edge Function against the same project. Set the origin with no trailing slash. Supabase supplies the server-side keys to the function. Complete any authentication prompt in the provider's own interface.

   ```powershell
   $plannerStagingOrigin = 'https://<preview-host>'
   npx.cmd supabase secrets set "PLANNER_ALLOWED_ORIGINS=$plannerStagingOrigin" --project-ref $plannerStagingRef
   npx.cmd supabase functions deploy delete-planner-account --project-ref $plannerStagingRef
   ```

7. In Cloudflare **Settings → Build → Build variables and secrets**, set `PLANNER_STAGING_BRANCH` to `feat/planner-mvp`, `PLANNER_STAGING_SUPABASE_URL` to the staging project URL, `PLANNER_STAGING_SUPABASE_PUBLISHABLE_KEY` to its `sb_publishable_…` key, and `PLANNER_STAGING_SUPABASE_PROVIDER` to `google`. Retry the feature-branch preview. The build embeds these public settings only on the designated non-`main` branch. The demo stays available when staging settings are absent. Keep OAuth secrets, database passwords, and Supabase secret or service-role keys out of Cloudflare build variables, Git and test logs.

## Hosted acceptance checks

| Check | Evidence to capture |
| --- | --- |
| OAuth | Complete sign-in with test user A at the stable preview URL, confirm the callback returns to the same origin and the private account loads, then sign out and repeat with test user B. Record provider, preview origin and outcome. Exclude callback codes and tokens. |
| Ownership and sync | Use one browser context for A and another for B. Save distinct synthetic courses, plans and events and confirm each context sees only its own data. Sign in as A on a second device or independent profile, confirm the saved data appears after load, then save a newer revision. Verify a save from the old revision reports a conflict, preserves the draft and can reload the saved copy. |
| Export and account deletion | Export A's synthetic workspace and confirm it contains no authentication material. Try deletion with a session older than ten minutes, then sign in again and delete only the synthetic account. Confirm cascade removal of A's data, a restricted deletion ledger entry, and that B remains intact. |
| Stale sessions | Before deletion, keep another A session active. After deletion, confirm the old session cannot read A's records or re-create them with a save. Check the old identity fails Auth validation and the deletion endpoint refuses it. Record outcomes only. A data query that returns no rows satisfies the read isolation check. |
| Recovery | Complete the isolated restore drill below. Record source and restore project labels, backup time, elapsed time, ledger reconciliation and the outcome for both synthetic users. |

Private data stays in memory while the app is open and is saved explicitly. Supabase manages browser session storage. The save function derives the owner from the authenticated request, serializes its writes, rejects stale versions, and replays matching request IDs while receipts are retained. Successful saves prune receipts older than two days.

## Backups and recovery

Keep academic data out of GitHub and routine logs. Use the [Supabase CLI backup procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) to export roles, schema and data including auth identity mapping and planner rows. Keep encrypted weekly copies off-repository in approved storage, expire them after 14 days, and keep the encryption key separate. The hosted drill uses only synthetic staging records.

1. With synthetic A and B present, take the backup and record its timestamp. Delete A through the planner and export the restricted deletion ledger separately. Ensure the exported ledger includes every deletion through the final reconciliation cutoff. The ledger includes deleted identities even if they never saved a planner. Keep it encrypted and expire entries only when all backups that could contain the identity have expired.
2. Restore into a disposable, isolated Supabase target. Keep public access, sign-in, and any connected frontend disabled during restore. Use the vendor logical restore procedure and keep the source staging project and production database untouched. If there is no spare hosted free slot, rehearse with a local Supabase stack and leave hosted recovery pending.
3. Before exposing the target, read the retained ledger and delete every matching restored `auth.users` identity. The planner's ownership foreign keys remove the associated rows. Verify A and A's sessions are absent and that the surviving synthetic B record is intact and isolated before restoring access. Keep OAuth, function settings and any recovery credentials specific to that target.
4. Perform the post-restore validation with fresh authentication for B and confirm A's previous session cannot access data. Record the recovery duration and outcomes without credentials or personal data.

## Verification evidence

- On 11 December 2026, the connected Workers check for `eb0d2e0` still reported failure. The linked log required Cloudflare sign-in. The failing step and exact error remain unknown. A signed-in dashboard recheck and a connected branch deployment are pending.
- The existing [temporary Cloudflare preview](https://univeristy-academic-planner.shining-fight.workers.dev) answered HTTP 200. The JavaScript and CSS matched the current synthetic build by SHA-256. Mobile Chromium loaded the overview, sample comparison, calendar and account-unavailable state. All three configured response headers matched `public/_headers`.
- Both migrations pass on embedded PostgreSQL with a non-superuser migrator and no `auth` schema access for the planner writer. Owner isolation, save conflicts, retries, deletion and a synthetic restore passed locally. The Supabase dashboard required sign-in and no hosted staging project was provisioned. OAuth, hosted sync and isolation, hosted deletion and old-session denial, and hosted recovery remain pending.
