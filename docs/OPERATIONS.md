# Preview, private staging and recovery

Phase 3 runs without an account. Use a Cloudflare branch preview or a temporary Cloudflare preview for the synthetic demo. Phase 4 private accounts require a separate Supabase project. Keep production branches, OAuth clients and database projects separate.

## Staging setup

1. Apply the migrations in order in a dedicated staging project. Confirm both user role grants and the deletion trigger before creating accounts.
2. Enable the staging Google OAuth client, or use GitHub for an approved closed pilot. Register the exact frontend origin and callback in Supabase and the provider. The app uses PKCE and identity-only OAuth scopes.
3. Configure the preview build with its Supabase project URL and publishable key. Set the account provider to Google or GitHub. The preview can run without these variables. Keep production and staging build variables separate.
4. Deploy the deletion Edge Function against the same project and set its allowed frontend origins. Supabase service credentials belong only in the Edge Function environment. The function checks the signed identity with Supabase Auth and the session's creation time before requesting an account deletion.
5. Verify sign-in, two synthetic users, account switching, retries and stale edits across two browser sessions, export, deletion, old-session denial and recovery. Empty or unavailable services should show their actual state.

The database separates records, course attempts, plans, plan items, calendar entries and tasks by owner. Browser users can read their own rows. The versioned write function derives the owner from the session and serializes each owner's writes. It rejects stale versions and replays a matching request ID while the receipt is retained. Successful saves prune receipts older than two days. Private academic records are held in memory by the browser and saved explicitly. Browser storage for the sign-in session is managed by Supabase.

## Backups and recovery

Keep academic data out of GitHub and routine logs. Back up the database with the [Supabase CLI backup and restore procedure](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore). Include the auth identity mapping and application schemas. Keep encrypted weekly copies off-repository on approved storage and expire them after 14 days. Keep the encryption key separate and protect any auth and provider configuration.

Capture the restricted planner account deletion ledger separately from the point-in-time backup. Restore into a network-isolated project with OAuth and public access disabled. Compare backup and ledger dates. Delete any restored auth identities in the retained ledger before enabling access, letting the ownership foreign keys remove their planner data. Verify that the two synthetic users still see only their own rows and that a deleted identity and its sessions cannot be revived. Record the backup date, recovery duration and verification. Expire ledger entries after the last backup containing the account has expired.

The automated local drill checks a synthetic database snapshot, owner linkage and deletion reconciliation. Hosted backup recovery and OAuth remain pending until the staging project is available.

## Verified synthetic candidate

The temporary [Cloudflare preview](https://univeristy-academic-planner.shining-fight.workers.dev) was checked against commit 95c9c98. The deployed JavaScript matched the local build by SHA-256. The signed-out flow, mobile sample comparison, calendar, and CSP and nosniff headers passed. Preview URLs can expire. The connected Workers Builds check reported failure without a diagnostic in GitHub. Its private Dashboard log and staging OAuth still need separate verification. The production branch was not changed.
