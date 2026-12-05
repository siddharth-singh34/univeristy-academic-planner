# Approved technical architecture

React, TypeScript and Vite render a static app on Cloudflare Workers Static Assets. Keep the evaluator in a shared TypeScript module. Postgres stores source releases and private data. Supabase Auth and row-level security enforce owner access. Transactional functions perform multi-row writes. A small Edge Function performs account deletion. Singapore is the proposed region, subject to latency measurement.

## Relational model

- Academic reference data uses universities, programmes, programme_cohorts, academic_sources, catalogue_releases, courses, course_revisions, academic_terms, academic_dates, course_offerings, grading_scales, grade_values, curriculum_releases, requirements, course_rules and rule_sources.
- Private data uses profiles, academic_records, record_courses, course_attempts, credit_decisions, plans, plan_items, plan_meetings, calendar_events, tasks and mutation_receipts.
- Use UUIDs, exact decimal credits and grade points, and owner-scoped composite foreign keys. Published academic releases pin the cohort, catalogue, grading scale and evaluator version. Plans pin a release, keep actual attempts separate and validate enrolment claims only where sourced.
- Use versioned edits and owner-scoped idempotency keys. Apply explicit grants, RLS and restricted transactional functions. Validate anonymous, cross-owner and expired or deleted account access. Encrypt off-repository backups and rehearse isolated restores with deletion reconciliation.

## Data and integrations

Manual entry covers unknown course facts. Create a small sourced catalogue within verified reuse rights. Google sign-in is the public accounts target subject to OAuth launch readiness. GitHub sign-in may support a closed pilot. Keep Moodle, SIS and Google Calendar access separately consented and gated on documented permission. Confirm exchange mappings individually. Use client-side document parsing with user review when file imports are approved.

GPA is credit weighted under the applicable HKU exclusions, retaining failed letter-graded attempts. Calculate projections from entered grade assumptions. The later scheduler prioritises low remaining slack, preserves pinned work, respects capacity and explains unscheduled effort. Test local AI first on synthetic data when approved. Keep the evaluator and scheduling independent of it.

Target a zero-cost pilot. Measure database and egress use, manage the free-tier pause risk, and verify backup recovery. Recheck domain requirements and quota limits before public launch.
