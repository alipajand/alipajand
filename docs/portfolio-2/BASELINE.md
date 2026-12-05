# Portfolio 2.0 baseline

Measured by the Prompt 00 audit on 2026-12-05, branch `ali/portfolio-2-implementation-b8e051`
at `eac4b01` (identical to `main`, and the commit GitHub records as the current Production
deployment). Later phases compare against these numbers. Plan: [ROADMAP.md](ROADMAP.md).

## Environment

| Item       | Value                                                |
| ---------- | ---------------------------------------------------- |
| Machine    | macOS (darwin), local worktree                       |
| Node.js    | 24.22.1 locally; `.nvmrc` and CI use 22              |
| pnpm       | 12.3.4 (`packageManager`)                            |
| Next.js    | 16.4.6, Turbopack build                              |
| React      | 19.3.1                                               |
| TypeScript | 6.0.3                                                |
| Playwright | 1.65.1                                               |
| Install    | `pnpm install --frozen-lockfile`, lockfile unchanged |

## Command results

| Command                                                                   | Result                                                   | Time  | Notes                                                                                                     |
| ------------------------------------------------------------------------- | -------------------------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                                                               | Pass, no warnings                                        | 38 s  |                                                                                                           |
| `pnpm typecheck`                                                          | Pass                                                     | 24 s  |                                                                                                           |
| `pnpm test`                                                               | Pass: 86 suites, 906 tests, 1 snapshot                   | 49 s  | Coverage thresholds in `jest.config.ts` are not enforced because the script does not pass `--coverage`    |
| `pnpm format:check`                                                       | Pass                                                     | 38 s  |                                                                                                           |
| `pnpm build`                                                              | Pass: 71 static pages generated                          | 62 s  | Route table below                                                                                         |
| `pnpm build:e2e`                                                          | Pass                                                     | 31 s  | Fixed clock `2026-10-28T16:00:00Z`                                                                        |
| `pnpm exec playwright test --grep-invert @visual --update-snapshots=none` | 1105 passed, 166 failed, 3 skipped (12.2 min, 6 workers) | 738 s | All 166 failures are WebKit launches: `Executable doesn't exist at …/webkit-2388`. Zero Chromium failures |
| `pnpm exec playwright test --grep @visual --update-snapshots=none`        | 26 passed, 20 failed                                     | 63 s  | Darwin baselines are stale, see below. CI's Linux comparison passed on `eac4b01`                          |

No baseline file changed: `e2e/__screenshots__` hashes were identical before and after the run.

### Playwright browsers

`~/Library/Caches/ms-playwright` on 2026-12-05:

| Browser                 | Installed        | Required by 1.65.1 | Usable                           |
| ----------------------- | ---------------- | ------------------ | -------------------------------- |
| Chromium                | 1228, 1243, 1255 | 1255               | Yes                              |
| Chromium headless shell | 1228, 1243, 1255 | 1255               | Yes                              |
| Firefox                 | 1543             | 1572               | No (no suite uses Firefox today) |
| WebKit                  | 2359             | 2388               | No                               |

`playwright.config.ts` defines a single Desktop Chrome project. WebKit is launched directly
inside `e2e/a11y.e2e.ts`, `e2e/keyboard.e2e.ts`, `e2e/contrast-pixels.e2e.ts`,
`e2e/history.e2e.ts`, `e2e/scene-contrast.e2e.ts`, `e2e/scroll-regions.e2e.ts` and one test in
`e2e/pages.e2e.ts`. CI runs in the `mcr.microsoft.com/playwright:v1.65.1-noble` container, which
ships WebKit, so CI does exercise those WebKit checks even though the job is named "Chromium".
Locally they fail until `pnpm exec playwright install webkit` is run (decision D-09).

### Visual baselines

92 files: 46 darwin and 46 Linux, one pair per `@visual` test. On this machine 20 darwin
comparisons fail. The failures are consistent page-height differences (most often 47 px shorter,
a few 72–112 px taller at 320–390 px widths), i.e. the darwin files predate recent content
changes: for example `portfolio-1440x900-darwin.png` was last recorded 2026-10-31 and its Linux
pair 2026-11-06. CI compares Linux files only and passed on `eac4b01` (E2E run on 2026-12-05).

Failing darwin comparisons: controltech (1440, 390); now, engineering-principles, not-found (1440,
390 each); portfolio (1440, 1280, 390, 375, 320, no-JS); writing index (1440, 390);
agent-readiness-doctor, why-i-automate-code-review-with-mcp, agent-instructions-are-code,
how-i-would-build-a-real-time-backgammon-platform (390).

Consequence for later phases: a local darwin visual run is not a reliable gate today. Treat Linux
CI as the visual gate and the darwin files as advisory until they are re-recorded (D-08).

## Build route table

From `pnpm build` (○ static, ● SSG, ƒ dynamic). Next.js 16 with Turbopack no longer prints First
Load JS, so sizes are measured separately below.

| Route                                                                                                        | Rendering           | Revalidate    |
| ------------------------------------------------------------------------------------------------------------ | ------------------- | ------------- |
| `/`                                                                                                          | ○                   | 1 h           |
| `/portfolio`                                                                                                 | ○                   |               |
| `/portfolio/[slug]` (7: ledgerguard, alwaysgeeky, emplifi, agent-tooling, tallyfolio, controltech, mapbylaw) | ●                   |               |
| `/open-source`                                                                                               | ƒ (`force-dynamic`) |               |
| `/writing`                                                                                                   | ○                   | 1 h           |
| `/writing/[slug]` (17)                                                                                       | ●                   | 1 h           |
| `/now`, `/engineering-principles`                                                                            | ○                   |               |
| `/feed.xml`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`                                                   | ○                   | 1 h           |
| `/robots.txt`, `/icon`, `/apple-icon`, `/opengraph-image`, `/portfolio/opengraph-image`, `/images/*.png`     | ○                   |               |
| `/portfolio/[slug]/opengraph-image`, `/writing/[slug]/opengraph-image`                                       | ●                   | 1 h for posts |
| `/api/contact`, `/api/webhooks/resend`                                                                       | ƒ                   |               |

`.next/static/chunks`: 23 files, 908 KB on disk.

## Route JavaScript and CSS

Method: `pnpm build`, then `pnpm start -p 3999`, fetch each route's HTML, collect every
`/_next/static/**.js` referenced by `src` or `href` (scripts and preloads), read each file from
`.next/static`, and sum raw and gzip (level 9) sizes. CSS is summed the same way. This
approximates first-load JS transfer; it does not include lazily loaded chunks.

| Route                                                           | Chunks | JS raw KB | JS gzip KB | CSS gzip KB | HTML KB |
| --------------------------------------------------------------- | ------ | --------- | ---------- | ----------- | ------- |
| `/`                                                             | 11     | 631.4     | 198.0      | 21.4        | 112.4   |
| `/portfolio`                                                    | 10     | 594.3     | 185.1      | 21.4        | 86.2    |
| `/portfolio/ledgerguard`                                        | 11     | 612.2     | 191.2      | 21.4        | 132.6   |
| `/portfolio/alwaysgeeky`                                        | 11     | 612.2     | 191.2      | 21.4        | 95.1    |
| `/portfolio/emplifi`                                            | 11     | 612.2     | 191.2      | 21.4        | 79.3    |
| `/portfolio/agent-tooling`                                      | 11     | 612.2     | 191.2      | 21.4        | 85.6    |
| `/portfolio/tallyfolio`                                         | 11     | 612.2     | 191.2      | 21.4        | 110.3   |
| `/portfolio/controltech`                                        | 11     | 612.2     | 191.2      | 21.4        | 74.6    |
| `/portfolio/mapbylaw`                                           | 11     | 612.2     | 191.2      | 21.4        | 89.3    |
| `/open-source`                                                  | 10     | 595.9     | 185.5      | 21.4        | 288.8   |
| `/writing`                                                      | 10     | 590.9     | 183.9      | 21.4        | 97.5    |
| `/writing/agent-readiness-doctor`                               | 10     | 593.6     | 184.2      | 22.8        | 56.3    |
| `/writing/how-i-structure-a-frontend-that-owns-almost-no-truth` | 10     | 593.6     | 184.2      | 22.8        | 107.0   |
| `/now`                                                          | 10     | 586.9     | 182.4      | 21.4        | 52.7    |
| `/engineering-principles`                                       | 10     | 587.2     | 182.6      | 21.4        | 92.3    |
| 404 (`/does-not-exist`)                                         | 9      | 579.4     | 179.4      | 20.8        | 27.1    |

Reading: the shared framework floor is about 179 KB gzip; route-specific client code adds 3–19 KB.
`/open-source` HTML is the outlier at 288.8 KB.

Script used (kept here so later phases can reproduce it; run with Node 22+ against a running
`pnpm start`):

```js
// node routejs.mjs <repoRoot> <baseUrl> <route...>
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
const [root, base, ...routes] = process.argv.slice(2);
const sum = (html, re) => {
  const paths = new Set([...html.matchAll(re)].map((match) => match[1]));
  let raw = 0;
  let gz = 0;
  for (const src of paths) {
    const file = join(root, ".next", src.replace(/^\/_next\//, "").split("?")[0]);
    if (!existsSync(file)) continue;
    const buf = readFileSync(file);
    raw += buf.length;
    gz += gzipSync(buf, { level: 9 }).length;
  }
  return { count: paths.size, rawKB: raw / 1024, gzipKB: gz / 1024 };
};
for (const route of routes) {
  const html = await (await fetch(base + route)).text();
  const js = sum(html, /(?:src|href)="(\/_next\/static\/[^"]+?\.js)"/g);
  const css = sum(html, /href="(\/_next\/static\/[^"]+?\.css)"/g);
  console.log(route, js.count, js.rawKB.toFixed(1), js.gzipKB.toFixed(1), css.gzipKB.toFixed(1));
}
```

## Existing quality gates (lab)

- `e2e/vitals.e2e.ts`: LCP < 2500 ms, CLS < 0.1, INP < 200 ms per route family at 390×844 and
  1440×900, in Chromium against the production build. Passed in this run.
- `e2e/a11y.e2e.ts`: axe with `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`, no disabled rules,
  no known findings. Chromium passed; WebKit blocked locally.
- `e2e/motion.e2e.ts`: motion pauses, idles and respects reduced motion. Passed.

## Production

- `curl -sI https://alipajand.com` returned HTTP 429 with `x-vercel-mitigated: challenge` (Vercel
  security checkpoint), so no page-level comparison was possible from this machine. The challenge
  was not bypassed.
- GitHub's deployment records show Production at `eac4b01` (2026-12-05T15:35Z), the same commit
  as this baseline.
- Vercel API access for team `pajand` was not authorised for this session; deployment details
  were not read from Vercel.

## GitHub facts checked (read-only, 2026-12-05)

| Fact                                                              | Value                                                                                                                              | Matches site data?                          |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| ci-kit latest release                                             | v1.6.0, 2026-12-01; 11 releases since v1.0.0 on 2026-11-21                                                                         | Yes (`data/openSourcePage.ts`)              |
| ci-kit `main`                                                     | README and `package.json` say 1.7.0; no v1.7.0 tag or release                                                                      | Site correctly says 1.6.0                   |
| ci-kit actions at v1.6.0                                          | Five: plan, result, merge-conflict, lint, verify ("five JavaScript actions and a CLI")                                             | No: site says "Six GitHub Actions"          |
| ci-kit advisories                                                 | Three published, all high: GHSA-22rh-jppg-7h4h (2026-11-28), GHSA-6w26-j475-gv7x (2026-11-29), GHSA-65r6-pc6f-g83v (2026-11-30)    | Yes ("three high-severity advisories")      |
| ci-kit ecosystems                                                 | Node.js, Python, Go, Rust, JVM (Maven, Gradle), .NET, Ruby, Docker, Terraform/OpenTofu                                             | Yes                                         |
| ci-kit distribution                                               | npm `@alipajand/ci-kit` not published (404); Marketplace not listed; GitHub actions, CLI from GitHub and release tarball available | Yes                                         |
| ci-kit release artifacts (v1.6.0)                                 | `.tgz`, `SHA256SUMS`, CycloneDX SBOM, two Sigstore bundles                                                                         | Yes                                         |
| ci-kit verifier                                                   | README: not independently trusted until set up per `VERIFIER_SETUP.md`; ci-kit's own repo does not require it                      | Yes                                         |
| ci-kit stars                                                      | 1                                                                                                                                  | Not displayed (keep it that way)            |
| vercel/next.js #102902                                            | Open (2026-12-05)                                                                                                                  | Yes ("in review")                           |
| vercel/ai #25862                                                  | Open (2026-12-05); reproduction and tests only                                                                                     | Yes                                         |
| storybookjs/storybook #37842, #38048                              | Both open                                                                                                                          | Yes                                         |
| career-ops #7610, #7611, #7922, #8037, #8041                      | Merged                                                                                                                             | Yes                                         |
| career-ops #7959                                                  | Closed (replaced by #8041)                                                                                                         | Yes                                         |
| career-ops #8038                                                  | Merged 2026-12-01                                                                                                                  | No: site says "In review as of November 30" |
| career-ops #8465, #8478                                           | Merged 2026-12-05                                                                                                                  | Not listed                                  |
| career-ops #8468                                                  | Open                                                                                                                               | Not listed                                  |
| career-ops-hq public membership                                   | `alipajand` is a public member                                                                                                     | Yes                                         |
| agent-readiness-action                                            | Tags v1.2.0 and integrations-v0.1.2                                                                                                | Yes                                         |
| agent-context-doctor, agent-pr-reviewer-lite, agent-readiness-kit | v1.0.0, 2026-09-24                                                                                                                 | Yes ("September 2026")                      |
| `@alipajand/agent-readiness-mcp` on npm                           | 0.1.2                                                                                                                              | Yes                                         |

`gh search prs --author alipajand` with the owner's credentials also returns private repositories
(two private organisations). They are excluded from every document and must be excluded by any
refresh script (decision D-14).
