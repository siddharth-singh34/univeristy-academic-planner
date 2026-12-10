# Approved roadmap

Implement one approved row at a time. For each row, read the relevant specs, preserve existing behaviour, run the named checks, review security and privacy, update progress, and verify the push and deployment when listed.

| ID | Depends on | Codex task | Acceptance and deployment |
| --- | --- | --- | --- |
| 1.1 | Owner approval and folder confirmation | Inspect and connect the existing repository. Establish the local React/TypeScript/Vite scaffold, CI, Git ignore rules, environment example and project docs. | Fresh install, typecheck, build, diff review and remote CI. No deployment. |
| 2.1 | 1.1 | Define the academic schemas, synthetic fixtures and sourced 2025–26 BEng rules, courses, grading and dates. | Cross-check official sources and validate provenance and rights. Local/CI. |
| 2.2 | 2.1 | Build shared degree, prerequisite and GPA evaluation with evidence. | Test repeat attempts, exclusions, partial records and exclusive allocation. Local/CI. |
| 3.1 | 1.1, 2.1 | Build responsive navigation, themes and synthetic sample onboarding. | Test routing, keyboard, theme and mobile reflow. Synthetic preview. |
| 3.2 | 2.2, 3.1 | Build manual records, semester planning and side-by-side what-if comparisons. | Test partial records, duplication, hypothetical isolation and mobile rows. Preview. |
| 3.3 | 3.2 | Add upcoming work, weekly agenda, timetable and verified academic dates. | Test recurrence, conflicts, date boundaries and missing coverage. Preview. |
| 4.1 | 3.3 | Add Supabase Auth, private schema, RLS and safe cross-device saves. | Test two-user isolation, retries, stale edits and OAuth. Synthetic staging. |
| 4.2 | 4.1 | Add JSON export, deletion, privacy notices and recovery. | Test export, cascades, old sessions and isolated restore. Staging. |
| 4.3 | 4.2 | Verify and freeze the release candidate. | Check responsive flows, degraded dependencies and quota assumptions. Staging. |
| 5.1 | 4.3, Stage 6 approval | Audit correctness, security, privacy, access, performance and recovery. | Verify evidence and resolve launch blockers in approved fixes. Staging. |
| 5.2 | 5.1, launch approval | Deploy the verified revision and run live checks. | Verify live URL, revision, data controls and device flows. Production. |
| 6.1 | 5.2 | Add weighted assessments, targets, exam marks and GPA trends. | Test hand calculations and missing or impossible targets. Preview. |
| 6.2 | 5.2 | Extend coursework, linked materials, reminders and calendar views. | Test reminders, task progress and mobile edits. Preview. |
| 6.3 | 6.2 | Add study tracking, confidence and spaced repetition. | Test revision dates and derived study totals. Preview. |
| 6.4 | 6.3 | Build deterministic adaptive scheduling. | Test capacity, pinned blocks and replanning. Pilot. |
| 6.5 | 6.1, 6.3, 6.4 | Build academic and study analytics. | Reconcile aggregates and test accessible alternatives. Preview. |
| 7.1 | 4.2, 5.2 | Add reviewed PDF, CSV and iCalendar import plus calendar export. | Test malformed data, deduplication and time zones. Staging. |
| 7.2 | 2.2, 5.2 | Add Graduation GPA, adviser exports and independently verified programme rules. | Check microcredentials and versioned saved plans. Release one curriculum at a time. |
| 7.3 | 7.2 | Add exchange scenarios, partner references and transfer decisions. | Verify pending and approved treatments and data rights. Preview. |
| 7.4 | 6.2 | Add group coursework and sharing roles. | Test sharing, removal and access boundaries. Closed pilot. |
| 8.1 | 7.1, separate OAuth approval | Add one-way Google Calendar publishing. | Test consent, disconnect, retries and quotas. Test OAuth environment. |
| 8.2 | Documented permission | Evaluate Moodle and Portal separately. | Record permissions, feasibility and fallback. Authorised pilot only. |
| 8.3 | 6.4, 7.2, separate approval | Evaluate optional local AI on synthetic records. | Verify citations, accuracy, consent and device support. Local first. |

The Phase 3 preview was verified with synthetic data on a temporary Cloudflare deployment. Phase 4 hosted checks use a separate Supabase project and the [staging runbook](OPERATIONS.md). The progress tracker records local, CI and hosted evidence separately.

Use Medium reasoning for routine implementation, High for academic correctness and release testing, and Extra High for complex architecture or security work.
