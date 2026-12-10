# Development progress

Stages 1–4 are approved. MVP progress is 6 of 9 verified. Release progress is 0 of 2 verified. Phase 2 is complete (2.1 and 2.2 verified). Phase 3 is complete. Phase 4 implementation is on feat/planner-mvp and awaits hosted Supabase staging verification. Phase 5 remains untouched.

| Unit | Status | Verification / remaining work |
| --- | --- | --- |
| 1.1 | Completed and verified | Node 24 clean install, type check and production build passed locally and in [GitHub CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/47516930489). Scaffold commit `d0b3df8ecace788f43fed467631b237c22f1bfc4` on `main` is attributed to `siddharth-singh34`. |
| 2.1 | Completed and verified | Source review, seven data checks, type check and production build passed. [GitHub CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/47518295998) verified commit 92b61c4 on feat/hku-curriculum-sources. Deployment is not part of this subphase. Limited catalogue coverage and case-specific rules are recorded in [academic source notes](ACADEMIC_SOURCES.md). |
| 2.2 | Completed and verified | Clean install, type check, 19 tests and production build passed locally and in [GitHub CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48664360203). Commit 8d7e4292326ef9c42b81ac69917c90112029f875 on feat/hku-academic-calculations is attributed to siddharth-singh34. Local and CI only. See [academic calculations](ACADEMIC_CALCULATIONS.md) for rule coverage. |
| 3.1 | Completed and verified | Responsive shell, themes and sample onboarding. Keyboard and 320 px checks passed on commit 4dfc5a6. [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48665390892). |
| 3.2 | Completed and verified | Manual course records, scenario duplication, isolated projections and comparison rows. Browser checks passed on 2a9087b. [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48666048655). |
| 3.3 | Completed and verified | HKU calendar, weekly agenda and overlap checks. Commit 08eda54 passed [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48666642812) and Chromium smoke on a temporary Cloudflare preview. Connected account branch build failed and production served the existing baseline. |
| 4.1 | Implemented, awaiting verification | Commit 3f5d161 passed [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48667606570) and embedded Postgres isolation, atomicity, retry and stale-write checks. Hosted OAuth, callback configuration and live sync await a separate Supabase staging project. |
| 4.2 | Implemented, awaiting verification | Commit 2127f33 passed [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48668005973). Export, cascade deletion, stale-session denial and isolated synthetic recovery passed. End-to-end hosted deletion and a hosted restore drill await staging. |
| 4.3 | Implemented, awaiting verification | Candidate 95c9c98 passed [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48668550461), 25 Node tests, seven browser tests and Deno type check. No production dependency vulnerabilities were reported. The temporary Cloudflare preview served the exact 88.16 kB gzip entry chunk and required response headers. Mobile comparison, calendar and account-unavailable states passed a live smoke check. Private staging and the connected Cloudflare branch build remain pending. |
| 5.1 | Not started | See the roadmap for dependencies and acceptance checks. |
| 5.2 | Not started | See the roadmap for dependencies and acceptance checks. |
| 6.1 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 6.2 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 6.3 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 6.4 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 6.5 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 7.1 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 7.2 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 7.3 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 7.4 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 8.1 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 8.2 | Deferred | See the roadmap for dependencies and acceptance checks. |
| 8.3 | Deferred | See the roadmap for dependencies and acceptance checks. |

## Phase 4 verification on 11 December 2026

- Clean install, lint, TypeScript, 26 Node tests, seven Chromium browser tests, production build, Wrangler asset dry run and Deno type-check passed. The production dependency audit reported zero vulnerabilities.
- The original migration failed under a non-superuser migrator with PostgreSQL error 42501, `must be able to SET ROLE "planner_writer"`. Both migrations now pass with a managed-style role, including owner isolation, atomicity, retry and conflict handling, cascade deletion, stale-session checks and recovery. The restore check also verifies that a deleted identity with no saved rows is removed. The writer has no Auth schema access or lasting membership or schema creation grant from ownership transfer.
- The Workers build test verifies branch-specific staging configuration, production and other branch exclusion, and rejection of a non-publishable client key. GitHub CI now checks Wrangler can package the built assets.
- The temporary Cloudflare candidate matched the current signed-out JavaScript and CSS by SHA-256. HTTP 200, mobile Chromium smoke, CSP, nosniff and referrer-policy checks passed. The connected Workers run for `eb0d2e0` failed. Cloudflare sign-in is required to read its private error.
- No hosted Supabase staging project is provisioned. Connected branch preview, hosted OAuth, two-user data isolation, cross-device sync, account deletion, stale-session rejection and backup recovery remain open. The [operations runbook](OPERATIONS.md) lists the owner setup and acceptance steps. Phase 4, Phase 5 and MVP verification totals are unchanged.

Statuses are Not started, In progress, Implemented, awaiting verification, Completed and verified, Blocked, and Deferred. Track implementation, test evidence, GitHub and deployment evidence separately, with blockers and remaining work. Subphase 1.1 does not deploy an application.
