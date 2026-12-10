# University Academic Planner

An independent planner for comparing HKU Computer Science course plans, degree progress, projected GPA and workload. The initial rules follow the 2025–26 BEng(CompSc) cohort.

## Local setup

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Try a fictional sample or create a session-only academic record. The sample, calculations, calendar and export run without service credentials. For private accounts, use a separate Supabase staging project and follow [the operations guide](docs/OPERATIONS.md). Keep real credentials and academic records out of Git.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The database tests run the migrations against embedded PostgreSQL and simulate authenticated roles. They cover tenant isolation and recovery without a hosted account. Browser tests cover the built app.

See [the roadmap](docs/ROADMAP.md), [progress](docs/PROGRESS.md) and [academic calculations](docs/ACADEMIC_CALCULATIONS.md). This project is developed by Siddharth Singh with AI-assisted development.
