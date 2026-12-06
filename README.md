# Ali Pajand

Senior Software Engineer · React, TypeScript, Next.js, Node.js, PostgreSQL · Frontend architecture

I’m based in Montreal. I’ve spent 9+ years building web applications. Most of my work has been on shared React components, accessible interfaces and performance on the devices people actually use.

[Résumé and PDF](https://alipajand.com/resume) · [Portfolio](https://alipajand.com/portfolio) · [LinkedIn](https://www.linkedin.com/in/alipajand/)

## Selected work

- **AlwaysGeeky Games.** I maintained the React and TypeScript library behind four product surfaces. When a component API changed, I wrote the proposal and worked with the engineers migrating their screens. [Case study](https://alipajand.com/portfolio/alwaysgeeky)
- **Emplifi.** I profiled chart updates inside mobile webviews and reduced the work React and D3 did on each update. I also deployed a React app through S3 and CloudFront and mentored engineers through Emplifi’s formal program. [Case study](https://alipajand.com/portfolio/emplifi)
- **LedgerGuard.** I built the review screen, API and database behind a contract ledger. I started with Lambda, API Gateway and RDS, then moved to Fastify and Supabase PostgreSQL. A Python worker uses AWS Textract for scanned contract pages. [Case study](https://alipajand.com/portfolio/ledgerguard)
- **TallyFolio.** I built a personal finance app around manual entry and CSV imports. PostgreSQL enforces access per user, and transactions enter the totals only after review. [Case study](https://alipajand.com/portfolio/tallyfolio)
- **MigMig.** I built a personal interview practice app with Next.js, local SQLite storage and a Python FastAPI speech service. It reuses generated audio when I replay a question with the same voice and speed.

## Open source

I maintain ci-kit, which selects GitHub Actions jobs for each change and runs the full suite when it cannot determine the impact. My upstream work includes a Next.js cache callback, a shared Storybook preview and a reproduction of growing streaming payloads. [ci-kit](https://github.com/alipajand/ci-kit) · [Projects and pull requests](https://alipajand.com/open-source)

## About this repo

This repo is the source for [alipajand.com](https://alipajand.com): Next.js App Router, React, TypeScript, and Tailwind CSS, with Markdown-driven writing and case studies, deployed on Vercel.

```bash
pnpm install
pnpm dev
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Architecture, route and data notes are in [`docs/`](docs/).
