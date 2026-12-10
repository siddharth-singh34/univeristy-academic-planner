# Development progress

Stages 1–4 are approved. MVP progress is 6 of 9 verified. Release progress is 0 of 2 verified. Phase 2 is complete (2.1 and 2.2 verified). Phase 3 is complete. Phase 4 is approved and underway.

| Unit | Status | Verification / remaining work |
| --- | --- | --- |
| 1.1 | Completed and verified | Node 24 clean install, type check and production build passed locally and in [GitHub CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/47516930489). Scaffold commit `d0b3df8ecace788f43fed467631b237c22f1bfc4` on `main` is attributed to `siddharth-singh34`. |
| 2.1 | Completed and verified | Source review, seven data checks, type check and production build passed. [GitHub CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/47518295998) verified commit 92b61c4 on feat/hku-curriculum-sources. Deployment is not part of this subphase. Limited catalogue coverage and case-specific rules are recorded in [academic source notes](ACADEMIC_SOURCES.md). |
| 2.2 | Completed and verified | Clean install, type check, 19 tests and production build passed locally and in [GitHub CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48664360203). Commit 8d7e4292326ef9c42b81ac69917c90112029f875 on feat/hku-academic-calculations is attributed to siddharth-singh34. Local and CI only. See [academic calculations](ACADEMIC_CALCULATIONS.md) for rule coverage. |
| 3.1 | Completed and verified | Responsive shell, themes and sample onboarding. Keyboard and 320 px checks passed on commit 4dfc5a6. [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48665390892). |
| 3.2 | Completed and verified | Manual course records, scenario duplication, isolated projections and comparison rows. Browser checks passed on 2a9087b. [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48666048655). |
| 3.3 | Completed and verified | HKU calendar, weekly agenda and overlap checks. Commit 08eda54 passed [CI](https://github.com/siddharth-singh34/univeristy-academic-planner/actions/runs/48666642812) and Chromium smoke on a temporary Cloudflare preview. Connected account branch build failed and production served the existing baseline. |
| 4.1 | Implemented, awaiting verification | Auth and owner-scoped save flow implemented. Local two-user isolation, atomicity, retry and stale-write tests passed. Hosted OAuth requires a separate Supabase staging project. |
| 4.2 | Implemented, awaiting verification | JSON export and account deletion implemented. Local request validation, cascade, stale token and synthetic recovery tests passed. Hosted deletion and restore remain pending staging. |
| 4.3 | Implemented, awaiting verification | Local release candidate passed lint, type check, build, 25 Node tests, seven browser tests, Deno Edge Function type check and production dependency audit. Synthetic preview and private staging are separate checks. |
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

Statuses are Not started, In progress, Implemented, awaiting verification, Completed and verified, Blocked, and Deferred. Track implementation, test evidence, GitHub and deployment evidence separately, with blockers and remaining work. Subphase 1.1 does not deploy an application.
