# Approved technical architecture

React, TypeScript and Vite render a static app on Cloudflare Workers Static Assets. Keep the evaluator in a shared TypeScript module. Postgres stores source releases and private data. Supabase Auth and row-level security enforce owner access. Transactional functions perform multi-row writes. A small Edge Function performs account deletion. Singapore is the proposed region, subject to latency measurement.

## Relational model

- Academic reference data uses universities, programmes, programme_cohorts, academic_sources, catalogue_releases, courses, course_revisions, academic_terms, academic_dates, course_offerings, grading_scales, grade_values, curriculum_releases, requirements, course_rules and rule_sources.
- Private data uses profiles, academic_records, record_courses, course_attempts, credit_decisions, plans, plan_items, plan_meetings, calendar_events, tasks and mutation_receipts.
- Use UUIDs, exact decimal credits and grade points, and owner-scoped composite foreign keys. Published academic releases pin the cohort, catalogue, grading scale and evaluator version. Plans pin a release, keep actual attempts separate and validate enrolment claims only where sourced.
- Use versioned edits and owner-scoped idempotency keys. Apply explicit grants, RLS and restricted transactional functions. Validate anonymous, cross-owner and expired or deleted account access. Encrypt off-repository backups and rehearse isolated restores with deletion reconciliation.

| Relation | Principal columns and invariants |
| --- | --- |
| universities, programmes, programme_cohorts | University code and time zone. Programme belongs to a university. Cohort belongs to a programme and records curriculum year and entry route. |
| academic_sources | Publisher, URL, document revision, citation location, retrieved date, review state and reuse status. |
| catalogue_releases, courses, course_revisions | University and release identifier. Course code is unique per university. Revisions carry credit value, title, source, release and review state. |
| academic_terms, academic_dates, course_offerings | Terms carry university, academic year, term and date bounds. Dates also carry event and audience scope. Offerings reference term, course revision and evidence, independently of catalogue membership. |
| grading_scales, grade_values | Scale and revision, unique grade symbol per scale, nullable exact points, pass state and GPA inclusion. |
| curriculum_releases, requirements, course_rules, rule_sources | Pin cohort, catalogue, scale and evaluator version. Requirements have a stable key, parent, type and validated condition. Course rules cover prerequisites, corequisites, substitutions and exclusions. Link each rule to evidence. |
| profiles, academic_records | Profile references Auth user and stores time zone and theme. An academic record identifies its owner and confirmed programme cohort. |
| record_courses, course_attempts | A record course references a course revision or validated manual details. Each attempt carries term, applicable credits, grading mode and actual result. Repeat attempts remain separate. |
| credit_decisions | Record, applicable course or requirement, kind, credit value, confirmation status and evidence note. |
| plans, plan_items, plan_meetings | Plan carries owner, academic record, name, pinned curriculum release and version. Items carry course, future term and optional projected grade. Meetings hold tentative scheduled times. |
| calendar_events, tasks | Owner, academic record, optional course link, event type and recurrence or task due time and completion state. Store all-day events as dates and timed events with timestamps and a time zone. |
| mutation_receipts | Unique owner and request ID, payload fingerprint, result reference and expiry. A reused ID with a different payload is a conflict. |

Index owner-scoped reads by plan, term and due time. Direct browser reads use the publishable key under RLS. Mutations derive ownership from the authenticated principal. Multi-row operations are atomic and retain a receipt for retries. Refresh after sign-in, window focus and a successful save. Reject stale versions and preserve the pending draft for review.

## Data and integrations

Manual entry covers unknown course facts. Create a small sourced catalogue within verified reuse rights. Google sign-in is the public accounts target subject to OAuth launch readiness. GitHub sign-in may support a closed pilot. Keep Moodle, SIS and Google Calendar access separately consented and gated on documented permission. Confirm exchange mappings individually. Use client-side document parsing with user review when file imports are approved.

GPA is credit weighted under the applicable HKU exclusions, retaining failed letter-graded attempts. Calculate projections from entered grade assumptions. The later scheduler prioritises low remaining slack, preserves pinned work, respects capacity and explains unscheduled effort. Test local AI first on synthetic data when approved. Keep the evaluator and scheduling independent of it.

Target a zero-cost pilot. Measure database and egress use, manage the free-tier pause risk, and verify backup recovery. Recheck domain requirements and quota limits before public launch.

## Verification and recovery

Keep the demo on synthetic bundled data and use a separate staging environment for account flows. Restrict OAuth callbacks, keep privileged keys server-side, apply a restrictive content security policy and exclude student records and credentials from telemetry. Require recent authentication for deletion, cascade owned rows and verify old tokens cannot restore access.

Start with weekly encrypted logical backups and a 14-day proposed retention window, plus a backup before risky migrations. Rehearse recovery of records and identity links in an isolated environment. Reapply retained deletions before restored data becomes accessible. The seven-day pilot data-loss target depends on a successful drill.
