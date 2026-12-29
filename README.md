# Ali Pajand

Senior Software Engineer · React, TypeScript, Next.js, Node.js, PostgreSQL · Frontend architecture

I’m a software engineer in Montreal with 9+ years building web applications. I’ve worked on shared React components and slow dashboards, mentored engineers, and shipped products where I owned the API, database and deployment. I’ve also contributed to Storybook’s Vite builder, Archify’s TypeScript dependency analysis and next-intl’s navigation types.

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
      <td>Runs the readiness and instruction checks on pull requests, shows reviewers what changed from the base branch and, optionally, which files need a human review.</td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/alipajand/agent-pr-reviewer-lite">agent-pr-reviewer-lite</a></td>
      <td>Reads a diff and flags changes to authentication, billing, migrations and CI for human review.</td>
    </tr>
  </tbody>
</table>

### Contributions to other projects

Merged work. Each project name opens my pull requests there on GitHub.

<table>
  <thead>
    <tr>
      <th width="200" align="left">Project</th>
      <th align="left">What I worked on</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td nowrap><a href="https://github.com/storybookjs/storybook/pulls?q=is%3Apr+author%3Aalipajand">Storybook</a></td>
      <td>
        Fixed a bug in Storybook’s Vite builder that dropped decorators, parameters and global settings when projects re-exported a shared preview configuration.<br>
        <sub>Merged: <a href="https://github.com/storybookjs/storybook/pull/38048">#38048</a> · Released in <a href="https://github.com/storybookjs/storybook/releases/tag/v11.1.2">v11.1.2</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/tt-a1i/archify/pulls?q=is%3Apr+author%3Aalipajand">Archify</a></td>
      <td>
        Restored missing dependencies between built TypeScript workspace packages in its architecture graphs. Made workflow diagram errors name the label blocking a route, and suggest a new group position when the whole diagram is known to compile with it.<br>
        <sub>Merged: <a href="https://github.com/tt-a1i/archify/pull/1825">#1825</a>, <a href="https://github.com/tt-a1i/archify/pull/2165">#2165</a> · Released in <a href="https://github.com/tt-a1i/archify/releases/tag/v3.4.0">v3.4.0</a> and <a href="https://github.com/tt-a1i/archify/releases/tag/v3.5.0">v3.5.0</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/amannn/next-intl/pulls?q=is%3Apr+author%3Aalipajand">next-intl</a></td>
      <td>
        Fixed navigation types that rejected valid links once a union held more than 25 localized pathnames, by grouping pathnames that share the same params.<br>
        <sub>Merged: <a href="https://github.com/amannn/next-intl/pull/2620">#2620</a> · Released in <a href="https://github.com/amannn/next-intl/releases/tag/next-intl%404.17.5">4.17.5</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/career-ops-hq/career-ops/pulls?q=is%3Apr+author%3Aalipajand">career-ops</a></td>
      <td>
        Features and fixes across the web app, CV pipeline and updater.<br>
        <sub>Merged: <a href="https://github.com/career-ops-hq/career-ops/pulls?q=is%3Apr+author%3Aalipajand+is%3Amerged">17 pull requests</a> · Open: <a href="https://github.com/career-ops-hq/career-ops/pulls?q=is%3Apr+author%3Aalipajand+is%3Aopen">4 pull requests</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/gitbot-hq/Library/pulls?q=is%3Apr+author%3Aalipajand">GitBot Library</a></td>
      <td>
        Agent Readiness Doctor, a bot that checks repository instructions against the code.<br>
        <sub>Merged: <a href="https://github.com/gitbot-hq/Library/pull/99">#99</a></sub>
      </td>
    </tr>
  </tbody>
</table>

Open pull requests in other projects:

<table>
  <thead>
    <tr>
      <th width="200" align="left">Project</th>
      <th align="left">What I proposed</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td nowrap><a href="https://github.com/vercel/next.js/pulls?q=is%3Apr+author%3Aalipajand">Next.js</a></td>
      <td>
        Caching behavior for deployment adapters.<br>
        <sub>Open: <a href="https://github.com/vercel/next.js/pull/102902">#102902</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/supabase/supabase/pulls?q=is%3Apr+author%3Aalipajand">Supabase</a></td>
      <td>
        Corrects the SSL enforcement guide, which puts the CA certificate in a directory libpq doesn’t read, so <code>verify-full</code> connections fail.<br>
        <sub>Open: <a href="https://github.com/supabase/supabase/pull/55817">#55817</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/vercel/ai/pulls?q=is%3Apr+author%3Aalipajand">Vercel AI SDK</a></td>
      <td>
        A reproduction of streaming payload growth in subagent responses.<br>
        <sub>Open: <a href="https://github.com/vercel/ai/pull/25862">#25862</a></sub>
      </td>
    </tr>
    <tr>
      <td nowrap><a href="https://github.com/meshery/meshery/pulls?q=is%3Apr+author%3Aalipajand">Meshery</a></td>
      <td>
        Replaces Makefile targets that don’t exist in the agent instructions with the lint and test commands the repository already runs.<br>
        <sub>Open: <a href="https://github.com/meshery/meshery/pull/26118">#26118</a></sub>
      </td>
    </tr>
  </tbody>
</table>

The [open-source page](https://alipajand.com/open-source) tracks releases and lists [all my public pull requests and issues in other repositories](https://alipajand.com/open-source#contributions).

## About this repo

This repo is the source for [alipajand.com](https://alipajand.com): Next.js App Router, React, TypeScript, and Tailwind CSS, with Markdown-driven writing and case studies, deployed on Vercel.

```bash
pnpm install
pnpm dev
```

Checks: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Architecture, route and data notes are in [`docs/`](docs/).
