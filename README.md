# Ali Pajand

Senior Software Engineer · React, TypeScript, Next.js, Node.js, PostgreSQL · Frontend architecture

I’m a software engineer in Montreal with 9+ years building web applications. I’ve worked on shared React components and slow dashboards, mentored engineers, and shipped products where I owned the API, database and deployment.

[Resume and PDF](https://alipajand.com/resume) · [Portfolio](https://alipajand.com/portfolio) · [LinkedIn](https://www.linkedin.com/in/alipajand/)

## Selected work

- **AlwaysGeeky Games.** I maintained the React and TypeScript library behind four product surfaces. When a component API changed, I wrote the proposal and worked with the engineers migrating their screens. [Case study](https://alipajand.com/portfolio/alwaysgeeky)
- **Emplifi.** I profiled chart updates inside mobile webviews and reduced the work React and D3 did on each update. I also deployed a React app through S3 and CloudFront and mentored engineers through Emplifi’s formal program. [Case study](https://alipajand.com/portfolio/emplifi)
- **LedgerGuard.** I built the review screen, API and database behind a contract ledger. I started with Lambda, API Gateway and RDS, then moved to Fastify and Supabase PostgreSQL. A Python worker uses AWS Textract for scanned contract pages. [Case study](https://alipajand.com/portfolio/ledgerguard)
- **TallyFolio.** I built a personal finance app around manual entry and CSV imports. PostgreSQL enforces access per user, and transactions enter the totals only after review. [Case study](https://alipajand.com/portfolio/tallyfolio)
- **MigMig.** I built a personal interview practice app with Next.js, local SQLite storage and a Python FastAPI speech service. It reuses generated audio when I replay a question with the same voice and speed.

## Open source

### Tools I maintain

| Project                                                                       | What it does                                                                                                                 |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| [ci-kit](https://github.com/alipajand/ci-kit)                                 | Selects GitHub Actions jobs from the files a pull request changes. If it can’t determine the impact, it runs the full suite. |
| [agent-readiness-kit](https://github.com/alipajand/agent-readiness-kit)       | Checks a repository’s setup, documentation and test commands and reports what’s missing.                                     |
| [agent-context-doctor](https://github.com/alipajand/agent-context-doctor)     | Finds stale commands, broken references and unsafe settings in repository instruction files.                                 |
| [agent-readiness-action](https://github.com/alipajand/agent-readiness-action) | Runs both checks on pull requests and shows reviewers what changed from the base branch.                                     |
| [agent-pr-reviewer-lite](https://github.com/alipajand/agent-pr-reviewer-lite) | Reads a diff and flags changes to authentication, billing, migrations and CI for human review.                               |

### Contributions to other projects

- **Next.js.** I opened a fix for deployment adapters that miss cache notifications when Cache Components is disabled. [Pull request](https://github.com/vercel/next.js/pull/102902)
- **Storybook.** I worked on keeping a shared preview configuration when a project re-exports it, and on default tags for generated test stories. [Shared previews](https://github.com/storybookjs/storybook/pull/38048) · [Test tags](https://github.com/storybookjs/storybook/pull/37842)
- **Vercel AI SDK.** I reproduced a streaming issue where an update re-sends earlier data, and added a test that measures how the payload grows. [Reproduction](https://github.com/vercel/ai/pull/25862)
- **career-ops.** I added a warning for stale web installations and opened a change that lets someone read the job description beside their CV without losing their draft. [Updater fix](https://github.com/career-ops-hq/career-ops/pull/8574) · [CV editor](https://github.com/career-ops-hq/career-ops/pull/8672)
- **GitBot Library.** I contributed Agent Readiness Doctor, which checks a repository’s instructions against its code and proposes edits for review. [Merged contribution](https://github.com/gitbot-hq/Library/pull/99)

The [open-source page](https://alipajand.com/open-source) tracks releases, pull requests and issues, including my design-reference requests for [LedgerGuard](https://github.com/VoltAgent/awesome-design-md/issues/485) and [this portfolio](https://github.com/VoltAgent/awesome-design-md/issues/486).

## About this repo

This repo is the source for [alipajand.com](https://alipajand.com): Next.js App Router, React, TypeScript, and Tailwind CSS, with Markdown-driven writing and case studies, deployed on Vercel.

```bash
pnpm install
pnpm dev
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Architecture, route and data notes are in [`docs/`](docs/).
