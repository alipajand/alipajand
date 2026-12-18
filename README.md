# Ali Pajand

Senior Software Engineer · React, TypeScript, Next.js, Node.js, PostgreSQL · Frontend architecture

I’m a software engineer in Montreal with 9+ years building web applications. I’ve worked on shared React components and slow dashboards, mentored engineers, and shipped products where I owned the API, database and deployment.

[Resume and PDF](https://alipajand.com/resume) · [Portfolio](https://alipajand.com/portfolio) · [LinkedIn](https://www.linkedin.com/in/alipajand/)

## Selected work

<table>
  <thead>
    <tr>
      <th width="200" align="left">Case study</th>
      <th align="left">In short</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td nowrap><a href="https://alipajand.com/portfolio/alwaysgeeky">AlwaysGeeky Games</a></td>
      <td>Changing a shared React component API while four product surfaces depend on it.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://alipajand.com/portfolio/emplifi">Emplifi</a></td>
      <td>Finding why D3 charts lagged inside mobile webviews, and cutting the work done on each update.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://alipajand.com/portfolio/ledgerguard">LedgerGuard</a></td>
      <td>A contract ledger where extracted terms wait for human review before they count.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://alipajand.com/portfolio/tallyfolio">TallyFolio</a></td>
      <td>A personal finance app where PostgreSQL decides who can see each transaction.</td>
    </tr>
  </tbody>
</table>

## Open source

### Tools I maintain

<table>
  <thead>
    <tr>
      <th width="200" align="left">Project</th>
      <th align="left">What it does</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td nowrap><a href="https://github.com/alipajand/ci-kit">ci-kit</a></td>
      <td>Selects GitHub Actions jobs from the files a pull request changes. If it can’t determine the impact, it runs the full suite.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/alipajand/agent-readiness-kit">agent-readiness-kit</a></td>
      <td>Checks a repository’s setup, documentation and test commands and reports what’s missing.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/alipajand/agent-context-doctor">agent-context-doctor</a></td>
      <td>Finds stale commands, broken references and unsafe settings in repository instruction files.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/alipajand/agent-readiness-action">agent-readiness-action</a></td>
      <td>Runs both checks on pull requests and shows reviewers what changed from the base branch.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/alipajand/agent-pr-reviewer-lite">agent-pr-reviewer-lite</a></td>
      <td>Reads a diff and flags changes to authentication, billing, migrations and CI for human review.</td>
    </tr>
  </tbody>
</table>

### Contributions to other projects

Merged work first. Status refers to the work described; each project name links to all my pull requests there, open and closed.

<table>
  <thead>
    <tr>
      <th width="200" align="left">Project</th>
      <th align="left">What I worked on</th>
      <th width="110" align="left">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td nowrap><a href="https://github.com/tt-a1i/archify/pulls?q=is%3Apr+author%3Aalipajand">Archify</a></td>
      <td>
        <a href="https://github.com/tt-a1i/archify/pull/1825">Fixed missing dependencies between built TypeScript workspace packages</a> by mapping compiled outputs back to their source files, leaving ambiguous matches unresolved. Released in v3.4.0.
      </td>
      <td>Merged</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/career-ops-hq/career-ops/pulls?q=is%3Apr+author%3Aalipajand">career-ops</a></td>
      <td>Features and fixes across the web app, CV pipeline and updater.</td>
      <td>Merged and open</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/gitbot-hq/Library/pulls?q=is%3Apr+author%3Aalipajand">GitBot Library</a></td>
      <td>Agent Readiness Doctor, a bot that checks repository instructions against the code.</td>
      <td>Merged</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/vercel/next.js/pulls?q=is%3Apr+author%3Aalipajand">Next.js</a></td>
      <td>Caching behavior for deployment adapters.</td>
      <td>Open</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/storybookjs/storybook/pulls?q=is%3Apr+author%3Aalipajand">Storybook</a></td>
      <td>Keeping a <code>definePreview</code> re-exported from a shared module in the Vite builder.</td>
      <td>Open</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/vercel/ai/pulls?q=is%3Apr+author%3Aalipajand">Vercel AI SDK</a></td>
      <td>A reproduction of streaming payload growth in subagent responses.</td>
      <td>Open</td>
    </tr>
  </tbody>
</table>

<a href="https://github.com/tt-a1i/archify/pull/1825"><img src="https://raw.githubusercontent.com/tt-a1i/archify/fa547ae51d1e97f2ad7bdc6a72c72c51d1c4eabc/cards/pr-1825.png" width="380" alt="Archify contributor card for Ali Pajand, generated when pull request #1825 merged"></a>

The [open-source page](https://alipajand.com/open-source) tracks releases and lists [all my public pull requests and issues in other repositories](https://alipajand.com/open-source#contributions).

## About this repo

This repo is the source for [alipajand.com](https://alipajand.com): Next.js App Router, React, TypeScript, and Tailwind CSS, with Markdown-driven writing and case studies, deployed on Vercel.

```bash
pnpm install
pnpm dev
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Architecture, route and data notes are in [`docs/`](docs/).
