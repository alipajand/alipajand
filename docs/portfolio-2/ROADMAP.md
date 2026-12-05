# Portfolio 2.0 roadmap

The implementation plan for Prompts 01–17 of the Portfolio 2.0 program, written by the Prompt 00
audit on 2026-12-05 at `eac4b01` (the commit production serves). Raw measurements are in
[BASELINE.md](BASELINE.md). Owner decisions are recorded in the repository's single decision
register, [docs/decisions/open.md](../decisions/open.md), not here.

## Where this lives, and why

The repository keeps one planning surface: `docs/decisions/open.md` lists the owner decisions that
block work, and dated audits were deliberately removed in `96baadf`. This program spans 17
sequential phases run by separate agents, so they need a stable written plan that no existing
document holds. `docs/portfolio-2/` holds that plan and its baseline only. Owner decisions go to
the existing register. Delete this folder when Prompt 17 closes the program, as was done with
`docs/audits/`; the code, tests and `docs/ROUTES.md` / `docs/ARCHITECTURE.md` stay the lasting
record.

## Rules every phase inherits

- Read `AGENTS.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, this file and `docs/decisions/open.md`
  before changing anything. If an owner decision a phase depends on is still open, use the
  recommended default recorded there and say so in the phase report.
- Existing canonical URLs never change: `/`, `/portfolio`, the seven `/portfolio/<slug>` case
  studies, `/open-source`, `/writing`, every `/writing/<slug>`, `/now`, `/engineering-principles`,
  `/feed.xml`, `/llms.txt`, `/llms-full.txt`, `/sitemap.xml`, `/robots.txt`, the `/blog` redirects.
- Text lives in `data/*.ts` or `content/posts/`. No copy in JSX.
- Server Components by default. A client island only where interaction requires it, lazy-loaded
  when it is heavier than the page around it.
- Evidence labels on every number: measured (with method), reported (historical, with source),
  simulated or synthetic (with model and caption), or illustrative (conceptual diagram).
- No new dependency without an owner decision. Prefer zero.
- Never commit, push or deploy. Never write visual baselines without owner review (see decision
  D-08 in the register).
- No private repository content. Authenticated GitHub search returns the owner's private
  repositories (`ledgerguard-hq/ledgerguard`, `balisa-hq/balisa`); nothing from them may reach the
  site, data files, docs or build artifacts.

## 1. Existing capabilities

The site is further along than the spec assumes. Each later phase must extend these, not rebuild
them.

| Area                   | What exists                                                                                                                                                                                                                                                                                                                                                             | Files                                                                                                                                                                | Spec phases it already covers                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Design system          | "Pajand Hairline": 9 colour tokens, one dark theme on purpose, Archivo display/text and Geist Mono labels (self-hosted woff2), spacing `--space-1..5`, stroke and radius tokens, one easing `--ease-hairline`, breakpoints 420/760/960, no shadows, no radius except chips                                                                                              | `app/globals.css`, `docs/design/system/project/` (tokens.json, 12 component guides), `docs/design/kit/`                                                              | 01 (partially), 06 (token source)             |
| Component kit          | 22 hairline components: SiteShell, SiteNavigation, SiteFooter, Frame, DisplayWord, Ticker, Band, BandChevrons, SectionHead, LinkRows, LitList, Tags, NextLinks, ProfileLinks, FactsPanel, ChapterRail, CaseSection, DecisionCard, ScreenshotFrame (with dialog), ReviewSample, MotionToggle, Icons; diagram components Diagram, FlowBand, LayersDiagram, CompareDiagram | `components/hairline/`                                                                                                                                               | 01, 03, 06 catalog                            |
| Motion                 | One shared scroll listener and rAF loop, `useMotion` lifecycle (pauses off screen and in hidden tabs, static fallback on failure), visitor pause toggle persisted in localStorage, `prefers-reduced-motion` global kill switch, canvas helper, eased pointer                                                                                                            | `utils/motion/*`, `components/hairline/MotionToggle`                                                                                                                 | 01 motion constraints (largely met), 15       |
| Motion tests           | Frame counting, idle-after-pause, no infinite animation once paused, reduced-motion parity                                                                                                                                                                                                                                                                              | `e2e/motion.e2e.ts`, `e2e/vitals.e2e.ts`                                                                                                                             | 01 verification, 16                           |
| Case study model       | Typed `Project` with context, problem, role, built, engineering areas, decisions (why / trade-off / result), UX decisions, outcome, improvements, figures, review sample, diagrams per section; public-claim filter that throws on withheld figures                                                                                                                     | `data/projects.ts`, `data/projectsPublication.ts`, `utils/projects.ts`, `utils/caseStudySections.ts`, `features/portfolio/`                                          | 03 (most of the content model)                |
| Diagrams               | YAML/TS diagram specs (flow, layers, compare) rendered as real lists and figures, used by case studies and Markdown posts                                                                                                                                                                                                                                               | `utils/diagramBlocks.ts`, `components/hairline/*Diagram*`, `data/diagrams.ts`                                                                                        | 03 (static diagrams), 13                      |
| Human-in-the-loop demo | Interactive LedgerGuard review sample: suggested vs confirmed terms with source clauses (synthetic vendors)                                                                                                                                                                                                                                                             | `components/hairline/ReviewSample`, `data/projects.ts`                                                                                                               | 10.2 (reuse, do not duplicate)                |
| Open source            | 15 curated entries (own tools, ci-kit, GitBot, career-ops, Storybook, Next.js, Vercel AI SDK) with dated status text, install commands, related writing; route diagram; GitHub contribution calendar with live fetch (`GITHUB_TOKEN`, 6 h cache, 5 s timeout) and a committed fallback snapshot                                                                         | `data/openSourcePage.ts`, `data/openSourceTools.ts`, `data/openSourceActivity.ts`, `utils/githubContributions.ts`, `utils/contributions.ts`, `features/open-source/` | 05 (curated layer, fallback, calendar)        |
| Writing                | 17 Markdown posts with frontmatter validation, scheduled publication with hourly ISR, sanitised HTML, highlight.js, diagram blocks, TOC, filters, RSS, OG images per post                                                                                                                                                                                               | `content/posts/`, `utils/posts.ts`, `utils/publication.ts`, `features/writing/`, `app/feed.xml`                                                                      | 13 (most of the infrastructure)               |
| Résumé content         | Experience (6 entries), education (2), homepage experience section                                                                                                                                                                                                                                                                                                      | `data/experience.ts`, `features/home/HomeExperience.tsx`                                                                                                             | 12 (content only; no `/resume` route, no PDF) |
| SEO                    | Per-route metadata builders, OG images per route, sitemap, robots, Person / WebSite / ProfilePage-style structured data, Article, BreadcrumbList, CollectionPage, case-study JSON-LD, `llms.txt`, `llms-full.txt`, manifest                                                                                                                                             | `utils/metadata.ts`, `components/*JsonLd*`, `app/sitemap.ts`, `utils/llms.ts`                                                                                        | 16 SEO (largely met)                          |
| Accessibility          | Skip link, route-change focus, 404 focus, axe on every audited route (WCAG 2.0/2.1/2.2 A+AA tags, empty exception list), keyboard, touch-target, contrast-pixel, reflow and scroll-region suites                                                                                                                                                                        | `components/SkipLink`, `components/RouteChangeFocus`, `e2e/a11y.e2e.ts`, `e2e/keyboard.e2e.ts`, `e2e/touch-targets.e2e.ts`, `e2e/contrast-pixels.e2e.ts`             | 16 a11y (largely met)                         |
| Performance gates      | Lab LCP < 2500 ms, CLS < 0.1, INP < 200 ms per route family in Playwright                                                                                                                                                                                                                                                                                               | `e2e/vitals.e2e.ts`                                                                                                                                                  | 16 targets (lab only)                         |
| Visual regression      | 92 committed baselines (46 darwin, 46 linux) across home, portfolio, case studies, writing, remaining pages; CI refuses to write baselines; Linux baselines rendered only by the `update-visual-baselines` workflow dispatch; an inventory test requires a darwin and a linux file for every `@visual` test                                                             | `e2e/visual.e2e.ts`, `e2e/__screenshots__/`, `scripts/__tests__/visualBaselines.spec.ts`, `.github/workflows/e2e.yml`                                                | 01, 02, 15 verification                       |
| Security               | Headers in `next.config.ts` (frame-ancestors, base-uri, form-action, object-src; XFO, nosniff, referrer, permissions), JSON-LD escaping, sanitised Markdown, contact API size and field limits, Svix-verified webhook                                                                                                                                                   | `next.config.ts`, `utils/jsonLd.ts`, `utils/sanitizePostHtml.ts`, `app/api/*`                                                                                        | 16 security (partial: no `script-src` CSP)    |
| CI                     | Lint, typecheck, Jest, build on Node 22; Playwright Chromium in a pinned container, two shards; agent-readiness audit                                                                                                                                                                                                                                                   | `.github/workflows/`                                                                                                                                                 | 11 data sources, 16 regression protection     |

## 2. Missing capabilities

| Capability                                                                                                                                    | Needed by              | Notes                                                                                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motion duration tokens and a documented motion scale                                                                                          | 01                     | Only `--ease-hairline` exists; durations are hard-coded per module                                                                                                                                  |
| Light theme, high-contrast                                                                                                                    | 01, 06                 | Owner decision D-03: the hairline system is dark-only by design                                                                                                                                     |
| Generic UI primitives (button, disclosure, tabs / segmented control, dialog, form controls)                                                   | 06–10, 14              | Labs need controls; today only the contact form and the screenshot dialog have them                                                                                                                 |
| Evidence label component (measured / reported / simulated / illustrative)                                                                     | 03, 04, 07, 08, 10, 11 | Content model has no field for claim provenance                                                                                                                                                     |
| Interactive directed-graph renderer (SVG, keyboard, text alternative)                                                                         | 03, 04, 08, 09, 15     | Existing diagrams are linear (flow, layers, compare)                                                                                                                                                |
| Lab shell (play / pause / step / reset, reduced-motion path, lazy loading)                                                                    | 04, 06–10              | No `next/dynamic` or lazy island exists in the codebase yet                                                                                                                                         |
| Case-study classification (employment / independent / open source), alternatives considered, testing strategy, evidence and source references | 03                     | Fields partly expressible today through `engineeringAreas`                                                                                                                                          |
| ci-kit case study and planner simulation                                                                                                      | 04                     | ci-kit is on `/open-source` only                                                                                                                                                                    |
| Typed upstream-contribution model and verified PR status refresh                                                                              | 05                     | Status lives in prose ("In review as of …")                                                                                                                                                         |
| `/resume`, print stylesheet, PDF                                                                                                              | 12                     | No route, no PDF, no print CSS                                                                                                                                                                      |
| Reading time, article search, related projects                                                                                                | 13                     | TOC and tags exist                                                                                                                                                                                  |
| Command palette and search index                                                                                                              | 14                     | None                                                                                                                                                                                                |
| Quality report pipeline (build-time JSON)                                                                                                     | 11                     | Reports are not persisted anywhere                                                                                                                                                                  |
| Firefox coverage and a WebKit project                                                                                                         | 16                     | CI's Playwright container runs the WebKit checks that seven suites launch directly, but there is no WebKit or Firefox project; locally WebKit and Firefox are not installed at the pinned revisions |

## 3. Routes

Existing canonical routes are listed in [ROUTES.md](../ROUTES.md) and do not change. Proposed new
routes, each needing owner approval of the public URL (decision D-04):

| Route                                     | Status                         | Phase | Rendering                              | Index?                                                                                              |
| ----------------------------------------- | ------------------------------ | ----- | -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `/portfolio/ci-kit`                       | New slug in `data/projects.ts` | 04    | ● static, simulator lazy client island | Yes                                                                                                 |
| `/portfolio/<slug>/presentation`          | New, optional                  | 03    | ● static                               | `noindex`, canonical to the case study                                                              |
| `/resume`                                 | New                            | 12    | ○ static, works without JS, print CSS  | Yes                                                                                                 |
| `/resume.pdf` or `/ali-pajand-resume.pdf` | New static file                | 12    | static asset                           | n/a                                                                                                 |
| `/playground`                             | New index                      | 06    | ○ static                               | Yes                                                                                                 |
| `/playground/design-system`               | New                            | 06    | ○ static shell, client controls        | Yes                                                                                                 |
| `/playground/architecture`                | New                            | 09    | ○ static shell, lazy labs              | Yes                                                                                                 |
| `/playground/performance`                 | New                            | 07    | ○ static shell, lazy labs              | Yes                                                                                                 |
| `/playground/visualization`               | New                            | 08    | ○ static shell, lazy charts            | Yes                                                                                                 |
| `/playground/ai`                          | New                            | 10    | ○ static shell, lazy labs              | Yes                                                                                                 |
| `/engineering/quality`                    | New                            | 11    | ○ static from build-time JSON          | Yes                                                                                                 |
| `/engineering`                            | Not proposed                   | —     | —                                      | Recommendation: do not add; `/engineering-principles` stays canonical and links to the quality page |
| `/contact`                                | Not proposed                   | —     | —                                      | The spec lists it as "keep", but it does not exist; contact is `/#contact`. Do not add              |

Every new route must be added to `app/sitemap.ts` (unless `noindex`), `data/breadcrumbs.ts`,
`utils/metadata.ts`, `docs/ROUTES.md`, `e2e/support.ts` (`AUDIT_ROUTES`), and, if listed for
language models, `utils/llms.ts`.

## 4. Component architecture

Layering stays as `docs/ARCHITECTURE.md` describes (`app/` → `features/` → `components/` →
`utils/`, content in `data/`). Additions:

```
components/hairline/          existing kit; new primitives join it (one kit, not two)
  Button/ Disclosure/ Tabs/ SegmentedControl/ Dialog/ Field/     (01, extracted or new)
  EvidenceLabel/              measured | reported | simulated | illustrative, with source (03)
  Graph/                      SVG directed graph: nodes, edges, states, keyboard, text table (03)
components/lab/               shared lab infrastructure (first built in 04, generalised in 06)
  LabShell/  LabControls/ (play, pause, step, reset)  LabCaption/  LazyLab (next/dynamic wrapper)
features/playground/<lab>/    one folder per lab; engines are pure TS in utils/ or the feature
utils/graph/                  pure graph maths: topological order, transitive closure, layering
utils/motion/tokens.ts        duration and easing tokens mirrored from CSS custom properties
data/playground*.ts           lab copy and synthetic fixtures (seeded, labelled)
data/contributions.ts         typed upstream contribution records (05)
data/resume.ts                résumé-only copy; experience stays in data/experience.ts (12)
data/quality.json             build-generated, schema-checked quality snapshot (11)
```

Rules: a lab's engine is a pure function tested in Jest; React renders it; D3 (if approved) only
computes scales and layouts, React owns the DOM; no global state library; URL state only where a
lab needs shareable state.

## 5. Design and animation architecture

- Tokens stay in `app/globals.css` (`@theme static` plus `:root`) and are mirrored in
  `docs/design/system/project/tokens.json`. Phase 01 adds motion duration tokens from the spec
  (instant 80–120 ms, micro 120–180, component 180–280, layout 280–450, editorial 450–700,
  visualization 700–1200), a reduced-motion value of 0–100 ms, and chart palette tokens built
  from the existing greys plus at most one owner-approved accent (decision D-03).
- CSS transitions for simple feedback. Scroll-linked and canvas motion keep `useMotion` and the
  shared scheduler. Orchestrated sequences (graph propagation, chart transitions) use a small
  in-house timeline over `requestAnimationFrame` that respects `useMotion`'s pause and hidden-tab
  rules. Route transitions: the native View Transitions API as progressive enhancement only.
  No GSAP or Motion unless decision D-05 approves one.
- Already enforced and must stay enforced: global reduced-motion kill switch, visitor pause,
  no infinite animation after pause, off-screen and hidden-tab suspension, static rendering if
  motion setup throws.
- Light theme: not planned unless D-03 says otherwise. If approved, it is one token swap at
  `:root` with `color-scheme`, verified by the existing contrast-pixel suite in both themes.

## 6. Dependency graph between phases

```
00 ──► 01 (tokens, motion tokens, primitives)
        ├──► 05 (open-source data model)      independent of 03/04 content
        ├──► 03 (case-study model, EvidenceLabel, Graph)
        │      └──► 04 (ci-kit case study: Graph + LabShell v1)
        │             └──► 06 (generalise LabShell; design-system playground)
        │                    ├──► 09 architecture lab
        │                    ├──► 07 performance lab
        │                    ├──► 10 AI lab (reuses ReviewSample)
        │                    └──► 08 visualization lab (needs D-06)
        ├──► 12 (résumé; needs D-01, D-07)
        └──► 02 homepage (after 03, 04, 05, 12 so it links to finished work;
                          playground preview added after 06)
13 writing (after 04/07/09 for embeds) ──► 14 palette (indexes everything)
11 quality dashboard (after routes stabilise) ──► 15 visual refinement ──► 16 hardening ──► 17 review
```

## 7. Technical risks

| Risk                                                                                     | Impact                                                                                      | Mitigation                                                                                                                  |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Linux visual baselines can only be rendered by a CI workflow dispatch on a pushed branch | Any visual change fails `e2e` CI and the baseline inventory test until the owner re-records | Batch visual phases; each phase lists which baselines it invalidates; owner runs `update-visual-baselines` per batch (D-08) |
| 20 of 46 darwin baselines are stale (Linux CI passes)                                    | Local visual runs fail for reasons unrelated to a phase's change                            | Treat Linux CI as the visual gate; darwin advisory until re-recorded (D-08)                                                 |
| Sequential agents in one worktree editing shared files                                   | Lost or conflicting changes                                                                 | File ownership table in section 11; each phase touches shared files only in its own slice                                   |
| Authenticated GitHub queries include private repositories                                | Leak of private repo names or PR titles                                                     | Filter by `repository.visibility == PUBLIC` and an allowlist of repos; test the filter                                      |
| `/open-source` is `force-dynamic` and fetches GitHub per render                          | Runtime dependency on GitHub; 288.8 KB HTML                                                 | Phase 05 moves to build-time snapshot plus ISR, keeps the fallback                                                          |
| Dark-only identity vs spec's light/dark                                                  | Rework across every component                                                               | D-03 before Phase 01                                                                                                        |
| Lab engines leaking into content routes                                                  | Regresses shared JS (179.4 KB gzip floor)                                                   | `next/dynamic` per lab; route budget check (section 8)                                                                      |
| Synthetic data read as real (CI savings, financial charts, AI accuracy)                  | Credibility                                                                                 | EvidenceLabel required by tests on every lab figure                                                                         |
| Stale dated claims ("In review as of …")                                                 | Factually wrong status (already happened: career-ops #8038)                                 | Phase 05 typed status with verified timestamp                                                                               |
| ci-kit README on `main` describes unreleased 1.7.0                                       | Portfolio could claim unreleased features                                                   | Source ci-kit claims from the latest tag, not `main`                                                                        |
| No `script-src` CSP                                                                      | Weaker XSS defence                                                                          | Phase 16 evaluates hash-based CSP; nonce-based CSP would force dynamic rendering                                            |
| WebKit / Firefox not installed at the pinned revisions                                   | Cross-browser claims untested locally                                                       | Report as blocked, never as passing; D-09                                                                                   |
| Scope: 5 labs × 6 sub-experiments                                                        | Unfinished labs                                                                             | Descoping in section 12                                                                                                     |

## 8. Performance budgets

Measured on `pnpm build` at `eac4b01` (method in [BASELINE.md](BASELINE.md)). Gzip size of the JS
a route's HTML references:

| Route class                                                                                                            | Baseline                                  | Budget                                                                          |
| ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------- |
| Framework floor (404 page)                                                                                             | 179.4 KB                                  | Informational; any rise is a shared-chunk regression                            |
| Content routes (`/`, `/portfolio`, case studies, `/writing`, posts, `/open-source`, `/now`, `/engineering-principles`) | 182.4–198.0 KB (home is the largest)      | Each ≤ its baseline + 10 KB; home ≤ 208 KB                                      |
| `/resume`                                                                                                              | n/a                                       | ≤ 190 KB; zero route-specific client JS beyond the shell                        |
| `/portfolio/ci-kit`                                                                                                    | n/a                                       | Initial ≤ 205 KB; simulator chunk loaded on interaction or visibility ≤ 60 KB   |
| `/playground/*`                                                                                                        | n/a                                       | Initial ≤ 230 KB; each lab chunk ≤ 80 KB, loaded on demand; nothing auto-starts |
| CSS (gzip, per route)                                                                                                  | 20.8–22.8 KB                              | ≤ 30 KB on content routes                                                       |
| HTML (raw)                                                                                                             | `/open-source` 288.8 KB, others 27–133 KB | `/open-source` ≤ 200 KB after Phase 05; others ≤ 150 KB                         |
| Lab vitals (existing `e2e/vitals.e2e.ts`)                                                                              | passing per family                        | LCP < 2500 ms, CLS < 0.1, INP < 200 ms, extended to new route families          |

Phase 16 turns these into an automated check in the existing CI (decision D-10).

## 9. Accessibility acceptance criteria

Applies to every new or changed route and component:

1. `e2e/a11y.e2e.ts` passes with an empty `KNOWN_FINDINGS` list on the new route (WCAG 2.2 A/AA
   tags). No new disabled rules.
2. Keyboard: every control reachable in a logical order, visible 2px focus, Escape closes
   overlays, focus returns to the trigger, no keyboard trap (extend `e2e/keyboard.e2e.ts`).
3. Every diagram, graph and chart has a text alternative: a list or table with the same
   information, reachable without hover or animation.
4. Status changes in labs announced through one polite live region per lab; no chatty
   per-frame announcements.
5. Reduced motion and visitor pause: identical information and controls, animations replaced
   by instant state changes (extend `e2e/motion.e2e.ts`).
6. Touch targets ≥ 24×24 CSS px (existing `e2e/touch-targets.e2e.ts`), reflow at 320 px with no
   horizontal page scroll (existing `e2e/responsive.e2e.ts`).
7. Contrast: text and meaningful graphics meet AA in every theme shipped; colour is never the
   only carrier of state (required/skipped, suggested/confirmed, series).
8. Recruitment content (role, résumé, work links, contact) renders and works without JS.
9. Automated results are never presented as WCAG conformance.

## 10. Test strategy

| Layer             | Tool                                    | What                                                                                                                                                             |
| ----------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pure logic        | Jest (node env)                         | Graph maths, planner simulation, cost model, streaming model, extraction state machine, search ranking, report parsing, data validation, evidence-label coverage |
| Components        | Jest + Testing Library                  | Controls, disclosures, dialogs, live-region text, server/client boundary contracts                                                                               |
| Data integrity    | Jest                                    | Every public figure has an evidence label; no withheld claim (`toPublicProject`); every contribution has a verified timestamp; every link internal resolves      |
| Browser behaviour | Playwright Chromium (CI)                | Keyboard, focus restoration, reduced motion, no-JS, lazy-loading (lab chunk not requested before interaction)                                                    |
| Accessibility     | `@axe-core/playwright` (existing suite) | Extend `AUDIT_ROUTES`                                                                                                                                            |
| Vitals            | existing `e2e/vitals.e2e.ts`            | Extend to new route families                                                                                                                                     |
| Visual            | existing `@visual` suite                | New baselines only after owner review (D-08)                                                                                                                     |
| Cross-browser     | Playwright WebKit/Firefox               | Only where installed; otherwise reported as blocked                                                                                                              |

Each phase runs, at minimum, the validation set CLAUDE.md prescribes for its change type, and
for route changes also `pnpm build:e2e` plus the Chromium Playwright suite with
`--update-snapshots=none`.

## 11. Ordered backlog with file ownership

Each item is one independently reviewable change. "Owns" means the phase may create or rewrite;
"touches" means a narrow, additive edit to a shared file. Shared files not listed for a phase are
off limits for it.

Shared files and the phases allowed to touch them:

| Shared file                                                                              | Phases                                                               |
| ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `app/globals.css`, `docs/design/system/project/tokens.json`                              | 01 owns; 15 touches; others read only                                |
| `components/hairline/SiteNavigation/*`, `data/nav.ts`, `components/hairline/SiteShell/*` | 01, 12 (résumé link), 14 owns nav refinement, 15                     |
| `data/site.ts` (tagline, hero proof row, Person schema)                                  | 02 owns; 12 touches job title only per D-01                          |
| `data/projects.ts`, `utils/caseStudySections.ts`, `utils/projects.ts`                    | 03 owns the model; 04 adds the ci-kit entry; 02 reads                |
| `data/openSourcePage.ts`, `data/openSourceTools.ts`, `utils/githubContributions.ts`      | 05 owns; 04 reads the ci-kit entry                                   |
| `utils/diagramBlocks.ts`                                                                 | 03 owns; 13 touches (new block types)                                |
| `app/sitemap.ts`, `data/breadcrumbs.ts`, `utils/metadata.ts`, `utils/llms.ts`            | Additive edits by each phase that adds a route; 16 owns final review |
| `e2e/support.ts` (`AUDIT_ROUTES`)                                                        | Additive per new route                                               |
| `e2e/__screenshots__/`                                                                   | No phase writes; owner re-records (D-08)                             |
| `next.config.ts`                                                                         | 16 only (headers); others need an owner decision                     |
| `package.json`, `pnpm-lock.yaml`                                                         | Only the phase whose dependency decision is approved                 |
| `docs/ROUTES.md`, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`                           | Additive per phase                                                   |
| `.github/workflows/*`                                                                    | 11 and 16 only, with owner approval (AGENTS.md)                      |

Backlog, in recommended execution order:

| #   | Phase | Work item                                                                                                                                                                             | Owns / touches                                                                     |
| --- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 1   | 01    | Motion duration tokens, `utils/motion/tokens.ts`, documentation in the design system README; no visual change                                                                         | owns `app/globals.css`, `utils/motion/`, `docs/design/system/project/`             |
| 2   | 01    | Primitives: Button/link-button, Disclosure, Tabs/SegmentedControl, Dialog (extract from ScreenshotFrame), Field; tests                                                                | owns new `components/hairline/<Primitive>/`                                        |
| 3   | 01    | Chart palette and focus/elevation tokens; theme work only if D-03 approves                                                                                                            | `app/globals.css`                                                                  |
| 4   | 05    | Fix stale status first (career-ops #8038 merged 2026-12-01; #8465, #8478 merged; #8468 open), owner-verified                                                                          | touches `data/openSourcePage.ts`                                                   |
| 5   | 05    | Typed `Contribution` model and records; public-only allowlist; build-time refresh script with validation and explicit freshness; static fallback                                      | owns `data/contributions.ts`, `utils/contributions*.ts`, new `scripts/` entry      |
| 6   | 05    | `/open-source` UI: filters (repo, type, status), search, expandable summaries, timeline; move off `force-dynamic`                                                                     | owns `features/open-source/`, `app/open-source/page.tsx`                           |
| 7   | 03    | Content-model extension: classification, alternatives, testing, evidence entries with labels, source references; EvidenceLabel component; qualify the Emplifi ~80% figure as reported | owns `data/projects.ts` model, `utils/caseStudySections.ts`, `features/portfolio/` |
| 8   | 03    | `Graph` component + `utils/graph/` (keyboard, text table, reduced motion) and project diagrams with "illustrative" captions                                                           | owns `components/hairline/Graph/`, `utils/graph/`                                  |
| 9   | 03    | Optional presentation mode per case study (D-04)                                                                                                                                      | `app/portfolio/[slug]/presentation/`                                               |
| 10  | 04    | ci-kit case study content sourced from the v1.6.0 tag, its advisories and docs                                                                                                        | touches `data/projects.ts` (new entry), owns `data/ciKit*.ts`                      |
| 11  | 04    | Planner simulation engine (pure TS, seeded fixture monorepo) + tests                                                                                                                  | owns `features/ci-kit/` or `features/portfolio/ci-kit/`, `utils/ciPlanner*.ts`     |
| 12  | 04    | Lazy simulator UI on Graph + LabShell v1; comparison with labelled estimates                                                                                                          | owns `components/lab/` (v1)                                                        |
| 13  | 12    | `/resume` page, print stylesheet, recruiter summary, PDF per D-07; nav link                                                                                                           | owns `app/resume/`, `features/resume/`, `data/resume.ts`; touches `data/nav.ts`    |
| 14  | 02    | Homepage: hero per D-01, selected work incl. ci-kit, experience, open source, principles, writing, contact; remove the duplicated contact block                                       | owns `features/home/`, `data/homepage.ts`; touches `data/site.ts`                  |
| 15  | 06    | `/playground` index + design-system playground over the real kit; generalise LabShell                                                                                                 | owns `app/playground/`, `features/playground/design-system/`, `components/lab/`    |
| 16  | 09    | Architecture lab: async lifecycle, state ownership, caching, resilient UI                                                                                                             | owns `features/playground/architecture/`                                           |
| 17  | 07    | Performance lab: virtualization, search responsiveness (worker), streaming complexity model, layout thrash                                                                            | owns `features/playground/performance/`                                            |
| 18  | 10    | AI lab: extraction pipeline, human review (reusing ReviewSample), streaming, tools, evaluation, injection boundaries                                                                  | owns `features/playground/ai/`                                                     |
| 19  | 08    | Visualization lab per D-06                                                                                                                                                            | owns `features/playground/visualization/`; `package.json` only if approved         |
| 20  | 13    | Writing: reading time, related items, embeds from labs, search; drafts per D-11                                                                                                       | owns `features/writing/`, `utils/posts.ts`                                         |
| 21  | 11    | Quality snapshot generator + `/engineering/quality`                                                                                                                                   | owns `app/engineering/quality/`, `scripts/quality*`, `data/quality.json`           |
| 22  | 14    | Command palette (lazy), build-time search index, breadcrumbs and prev/next                                                                                                            | owns `components/hairline/CommandPalette/`, `utils/search*.ts`                     |
| 23  | 15    | Visual refinement and one signature interaction                                                                                                                                       | touches styles across features                                                     |
| 24  | 16    | Budgets in CI, CSP evaluation, structured-data audit, browser matrix                                                                                                                  | owns `next.config.ts` headers, budget test                                         |
| 25  | 17    | Independent review                                                                                                                                                                    | read only                                                                          |

## 12. Merge, split, descope recommendations

- **Run 02 after 03, 04, 05 and 12.** The homepage previews selected work, open source, résumé
  and playground. Building it first means building it twice. Its playground preview lands after
  06, as a small follow-up inside Phase 14 or 15.
- **Split 01** into tokens/motion (no visual change, no baseline churn) and primitives. Theme
  work only after D-03.
- **Build shared lab infrastructure inside 03/04, not as a separate phase.** The Graph component
  is born in 03 (architecture diagrams) and LabShell in 04 (ci-kit simulator), then generalised
  in 06. This follows "reusable infrastructure before laboratories" without an abstract
  infrastructure phase.
- **Merge 07.6 (rendering strategy) into 09.4 (routing and rendering).** Same subject, one place.
- **Merge 12's interview-preparation view into 03's presentation mode** (one presentation system).
- **Descope 07** to four experiments: list virtualization, search responsiveness with a worker,
  streaming complexity (pure model, cites vercel/ai #25862 as an open reproduction PR, not a
  fix), layout thrash vs transform. React rendering moves to 09.1, which already visualises
  re-renders.
- **Descope 08** to five or six charts that showcase distinct techniques: time series with brush,
  grouped/stacked bar with keyed transitions, heatmap, hierarchy (treemap or tree), dependency
  graph (reuse Graph), large Canvas scatter. Drop Sankey, candlestick and waterfall unless the
  owner wants them: they add dependency cost and invite synthetic-financial confusion.
- **Descope 10** to extraction pipeline + human review (reusing ReviewSample), streaming, tool
  approval. Evaluation and prompt-injection boundaries as short explanatory sections with a
  small deterministic example each.
- **Move 11 late.** A quality page is most honest once the routes it reports on exist; until
  then, history charts would be empty.
- **Keep 15 before 16**, as specified, so hardening measures the final visuals. Keep 15 small: one
  signature interaction, no new animation system.
- **Source decisions for 04 and 05:** ci-kit claims come from the latest tag (D-16); contribution
  data is refreshed by a local script into a committed, validated snapshot (D-13, D-14).

## 13. Discrepancies and stale content found

Recorded for the owning phase. None was changed by this audit.

| Item                                           | Where                                               | Finding                                                                                                                                                                            | Phase                                               |
| ---------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| career-ops #8038                               | `data/openSourcePage.ts`                            | Site says "In review as of November 30"; GitHub shows it merged 2026-12-01                                                                                                         | 05                                                  |
| career-ops #8465, #8478 (merged), #8468 (open) | `data/openSourcePage.ts`                            | Not listed; owner decides which to feature                                                                                                                                         | 05                                                  |
| ci-kit "Six GitHub Actions"                    | `data/openSourcePage.ts` (v1.6.0 entry)             | The v1.6.0 README says "five JavaScript actions" (plan, result, merge-conflict, lint, verify); the sixth, `policy`, is on `main` for an untagged 1.7.0                             | 04 / 05                                             |
| ci-kit 1.7.0                                   | upstream README on `main`                           | Says "The latest release is 1.7.0" and `package.json` is 1.7.0, but no `v1.7.0` tag or release exists; latest release is v1.6.0 (2026-12-01)                                       | 04                                                  |
| Emplifi "about 80%"                            | `data/site.ts` `HERO_PROOF_ROW`, `data/projects.ts` | Historical, self-reported profiling result with no public report; must carry a "reported" qualification under the new evidence rules (the design kit already omits it)             | 03 / 02                                             |
| `/now`                                         | `data/now.ts`                                       | `NOW_UPDATED = "2026-05-08"`, seven months old; content predates ci-kit and upstream work                                                                                          | Owner content (D-12)                                |
| Contribution snapshot                          | `data/openSourceActivity.ts`                        | Fallback taken 2026-10-27                                                                                                                                                          | 05                                                  |
| Upstream projects in JSON-LD                   | `app/open-source/page.tsx`                          | Next.js, Storybook, AI SDK, career-ops are emitted as `SoftwareSourceCode` items with `programmingLanguage: TypeScript, runtimePlatform: Node.js`, reading as the owner's software | 05 / 16                                             |
| Duplicated contact blocks                      | `features/home/HomePageContent.tsx`                 | `<Contact />` immediately followed by `<PortfolioContact id="lets-talk" />`                                                                                                        | 02                                                  |
| ARCHITECTURE.md                                | `docs/ARCHITECTURE.md`                              | Says the root layout includes analytics; `app/layout.tsx` has none                                                                                                                 | any phase touching docs                             |
| Jest coverage thresholds                       | `jest.config.ts`                                    | Thresholds are configured but `pnpm test` does not run with `--coverage`, so they are never enforced                                                                               | 11 / 16 (report, do not change CI without approval) |
| Node version                                   | `.nvmrc` 22, CI 22; local shell 24.22.1             | Baselines ran on Node 24                                                                                                                                                           | informational                                       |
| Production                                     | alipajand.com                                       | Serves `eac4b01` (GitHub deployment record); direct fetches return a Vercel security checkpoint (HTTP 429), so page-level comparison was not possible                              | 16                                                  |

## 14. Owner decisions (decided 2026-12-05)

The audit raised D-01 to D-16. Ali answered them on 2026-12-05, so they are recorded here rather
than in `docs/decisions/open.md`, which only holds undecided items. Every phase follows these;
where they differ from the recommendations above, these win.

| ID   | Decision                                                                                                                                                                                                                                                                                                                                                                     |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01 | Keep the title "Senior Software Engineer \| React, TypeScript, Next.js, Node.js, PostgreSQL \| Frontend Architecture". "Frontend architecture · Design systems · Developer experience" may be the supporting line. Do not use "Senior Product Engineer" as the title.                                                                                                        |
| D-02 | **Full catalog.** Build every experiment and chart type Prompts 07, 08 and 10 list, each to production quality. The phase order in section 12 still applies; the rendering-strategy topic may live in the architecture lab and be linked from the performance lab instead of being built twice.                                                                              |
| D-03 | **Add a light theme.** Semantic tokens for light and dark, defaulting to the system preference, with an accessible switch that persists the choice and does not flash on load. Every page, chart and baseline must work in both. Dark remains the reference look.                                                                                                            |
| D-04 | New routes approved: `/portfolio/ci-kit`, `/resume` (+ PDF), `/playground` and its five labs, `/engineering/quality`, and `noindex` `/portfolio/<slug>/presentation`. No existing URL changes. No `/engineering` or `/contact` index.                                                                                                                                        |
| D-05 | The `motion` library is approved but optional: CSS and `utils/motion` first, `motion` only where layout/shared transitions need it, never on routes that don't use it.                                                                                                                                                                                                       |
| D-06 | Modular `d3-*` packages are approved (scale, shape, array, hierarchy, sankey, brush, zoom, etc. as needed), loaded only by the routes that use them, with chunk sizes measured.                                                                                                                                                                                              |
| D-07 | As recommended: `/resume` renders from `data/`; the PDF is generated from the page by a local Playwright script and committed; Ali reviews it in the PR. A French recruiter summary may be prepared but is not shown publicly.                                                                                                                                               |
| D-08 | Agents may re-record **darwin** baselines only for pages they intentionally changed, after reviewing the diff, and say so in the commit. Phase 01 first re-records the 20 stale darwin files in their own commit after confirming the diffs are only content already merged on `main`. The orchestrator dispatches `update-visual-baselines` on the pushed branch for Linux. |
| D-09 | WebKit and Firefox for Playwright 1.65.1 are installed locally. No new CI browser project until Phase 16 proposes one.                                                                                                                                                                                                                                                       |
| D-10 | Additive CI steps only (bundle budgets, quality snapshot); never weaken or rename required checks.                                                                                                                                                                                                                                                                           |
| D-11 | Article drafts are committed under `docs/portfolio-2/drafts/` (outside `content/posts/`), so they never reach the site, sitemap, RSS or `llms.txt` until Ali moves an approved one into `content/posts/`.                                                                                                                                                                    |
| D-12 | An agent drafts a `/now` refresh using only facts already published on the site or GitHub, for Ali's review in the PR.                                                                                                                                                                                                                                                       |
| D-13 | No `zod`; typed guard functions plus Jest tests.                                                                                                                                                                                                                                                                                                                             |
| D-14 | As recommended: a local script writes a committed, dated snapshot from public repositories only (allowlist plus visibility check); `/open-source` renders from it. Update career-ops #8038 to merged; add #8465 and #8478 (merged) and #8468 (open, labelled open).                                                                                                          |
| D-15 | As recommended: keep Emplifi "about 80%" only on the case study, labelled as reported; remove it from the homepage proof row.                                                                                                                                                                                                                                                |
| D-16 | As recommended: labelled educational ci-kit simulation; claims from the latest tag (v1.6.0); fix the site's "Six GitHub Actions" to match the five released in v1.6.0.                                                                                                                                                                                                       |

Git: each phase commits on `ali/portfolio-2-implementation-b8e051` and pushes; one draft PR to
`main` collects the program. No merge or deploy without Ali.
