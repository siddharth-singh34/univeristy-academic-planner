# University Academic Planner

An independent planner for comparing HKU Computer Science course plans, degree progress, projected GPA and workload. The first curriculum reference is the 2025–26 BEng(CompSc) intake. This project is independent of HKU.

## Local setup

Use Node.js 24 and npm. From the repository root, run:

```sh
npm ci
npm run dev
```

Before committing, run `npm run typecheck`, `npm test` and `npm run build`. This baseline serves a placeholder page. Its build requires no application credentials. The environment example reserves public client settings for a later integration.

See [the roadmap](docs/ROADMAP.md) and [progress](docs/PROGRESS.md) for feature and verification status. This project is developed by Siddharth Singh with AI-assisted development.
