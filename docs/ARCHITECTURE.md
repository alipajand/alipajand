# Architecture

## Overview

This is a Next.js 16 App Router site written in TypeScript with Tailwind CSS v4 and CSS modules.
All content is TypeScript data in `data/` or Markdown in `content/posts/`. There is no database.
The server-side surface is two API routes: the contact form and the Resend inbound-mail webhook.

## Directory structure

```
app/                     App Router tree: pages, API routes, metadata routes, feeds
  layout.tsx             Root layout: fonts, pre-paint theme script, site shell, structured data
  page.tsx               Homepage
  portfolio/             /portfolio and /portfolio/[slug], each with its own Open Graph image
  open-source/           /open-source
  writing/               /writing, /writing/[slug] and its Open Graph image
  now/                   /now
  engineering-principles/
  playground/            /playground and one folder per lab
  api/contact/           POST: sends the contact message through Resend
  api/webhooks/resend/   POST: verifies and forwards inbound mail
  feed.xml/ llms.txt/ llms-full.txt/ images/   generated text and image routes

features/                Page-level sections, one folder per route
  home/ portfolio/ open-source/ writing/ now/ engineering-principles/ not-found/ playground/

components/              Shared UI
  hairline/              The site's component kit: shell, navigation, footer, bands, diagrams,
                         screenshot frame, motion toggle, tickers, theme switch, and the shared
                         primitives (Button, Badge, Dialog, Disclosure, Reveal, RouteTransition)
  lab/                   The playground's lab shell: header, section navigation, Experiment frame,
                         LazyIsland for code that loads only when a visitor gets near it, the
                         shared announcer, and playback hooks that drive a virtual clock
  Contact/               Contact section and form (react-hook-form)
  Analytics/             Vercel Web Analytics loader and the click listener for tracked links
  *JsonLd/, StructuredData/, HomeStructuredData/   JSON-LD script tags
  RouteChangeFocus/, SkipLink/, NotFoundMainFocus/ Focus management

data/                    Typed copy and content: the source of truth for site text
content/posts/           Markdown posts with YAML frontmatter

utils/                   Pure helpers and hooks
  posts.ts               Post loader: js-yaml frontmatter, marked, highlight.js, sanitize-html
  metadata.ts            Per-route Next.js Metadata builders
  projects.ts            Case-study ordering and the public-claim filter
  llms.ts, feed.ts       Builders for /llms.txt, /llms-full.txt and /feed.xml
  motion/                Shared scroll scheduler, useMotion lifecycle, reduced-motion and pause,
                         motion tokens, tween and chart interpolation helpers
  theme/                 Light/dark/system store, the pre-paint script, the JS palette and the
                         documented token scales
  designSystem/          Control generation and usage-code generation for the design-system lab

e2e/                     Playwright specs (run against a production build)
public/                  Static assets: case-study screenshots, post images
docs/                    This documentation, the decision register and the design kit
```

## Key data flow

```
data/*.ts            ──► features/ and components/ ──► app/**/page.tsx
content/posts/*.md   ──► utils/posts.ts ──► app/writing/**, feed, sitemap, llms
site data + posts    ──► utils/searchIndex.ts ──► /search-index.json ──► search palette
data/projects.ts     ──► utils/projects.ts (toPublicProject) ──► case studies, llms
app/api/contact      ──► Resend API (server only)
Resend webhook       ──► app/api/webhooks/resend ──► Resend API (forward inbound mail)
browser              ──► /_vercel/insights (Vercel Web Analytics; Vercel deployments only)
```

### Analytics

`components/Analytics` is rendered by the root layout only on Vercel (`VERCEL=1`), so local runs
and CI request nothing. It records page views, and `utils/analytics.ts` names the four custom
events: `Contact form sent`, `Contact form failed` (with a `reason`: `rate-limited`, `rejected`,
`server` or `network`), `Resume PDF downloaded` and `Call booking opened`. The two link events
are counted from a click or middle click on the link anywhere on the page, and from a search
result that opens the file. Events sent before Vercel's script has loaded wait in its queue.
No form content is sent, no cookie is set, and nothing is stored in the browser. Web Analytics
also has to be enabled for the project in Vercel.

## Rendering strategy

- Pages are React Server Components. `"use client"` is limited to interactive or animated islands:
  the contact form, navigation menu, screenshot dialog, writing filters and contents, and the
  canvas and scroll-linked motion built on `utils/motion/useMotion`.
- Motion islands share one scroll listener and one animation-frame loop
  (`utils/motion/scrollScheduler.ts`). They pause off screen and in hidden tabs, respect
  `prefers-reduced-motion`, and stop idle animation when the visitor pauses motion.
- Themes: an inline script in `<head>` (`utils/theme/themeConfig.ts`) sets `data-theme` before the
  body is parsed, so the first paint uses the stored or system theme. Colour tokens are CSS
  `light-dark()` pairs; the client store (`utils/theme/theme.ts`) only handles switching.
- Search: the header holds a small client trigger (`components/hairline/CommandPalette/SearchTrigger`)
  that listens for Cmd+K or Ctrl+K. The palette component and `/search-index.json` load the first
  time a visitor hovers, focuses or opens search, so no page pays for them up front. The index is
  built from the same data as the pages (`utils/searchIndex.ts`) and ranked in the browser
  (`utils/searchRank.ts`); there is no search service.
- Route transitions: `components/hairline/RouteTransition` wraps page content in React's
  `<ViewTransition>`, so App Router navigations cross-fade where the View Transitions API exists.
  Keyframes and the reduced-motion switch are in `app/globals.css`.
- Architecture diagrams (`components/hairline/ArchitectureDiagram`) are drawn from a data spec
  laid out by `utils/architectureDiagram.ts`: SVG edges, HTML component boxes and a text version
  that is always in the page, all rendered on the server. The figure is a client component so the
  spec crosses to the browser once, as props, rather than as a second rendered copy. After
  hydration it adds roving keyboard focus, a details panel, a step-through mode and the flow
  animation, which runs only on screen, in a visible tab and without reduced motion.
- The ci-kit case study's planner simulation (`features/ci-kit`) is server-rendered in full for its
  default change, with disabled controls, so the page reads the same without JavaScript. A small
  client island (`CiPlannerIsland`, on `components/lab/LazyIsland`) imports the interactive
  simulator only when the section comes within 400px of the viewport, or on focus or pointer
  entry, so other case studies ship none of its code. The planning rules are pure functions in `utils/ciPlanner.ts`, over the synthetic
  repository in `data/ciKitSimulation.ts`; the graph reuses the architecture diagram's drawing
  (`ArchitectureDrawing`) with an `impact` edge kind.
- The playground labs (`/playground/*`) use the same pattern. A lab page is server-rendered:
  explanations, reference tables and each experiment's frame are in the HTML. Interactive parts
  are `LazyIsland`s; the design-system lab's examples share one chunk, so the first one near the
  viewport loads it for all. Component docs live in `data/designSystem/components.ts`, typed
  against each component's props; the workbench generates controls and usage code from them
  (`utils/designSystem`), and Jest compiles the generated code against the real components.
- The architecture lab (`features/playground/architecture`) keeps every simulation in pure
  modules under `model/`: a seeded server on the shared virtual clock (`utils/scheduler.ts`) and a
  deterministic model per experiment (request races, optimistic updates, the query cache, App
  Router navigation, rendering timelines, double submit, stale tabs, the offline outbox, undoable
  deletes). The server renders each experiment's default state from the same model, and each
  experiment is its own lazy chunk (`LabIsland`). Jest replays the races against every guard,
  including the naive variant that shows the bug, and checks the inbox's measured render counts
  against `model/renders.ts`. The component-pattern excerpts are the demo files themselves, read
  and highlighted at build time.
- The performance lab (`features/playground/performance`) pairs browser measurements with pure
  models under `model/`: trial statistics (nearest-rank percentiles, warm-ups excluded, a time
  budget), frame analysis, list windowing, predicted React render counts, forced layouts, a
  typing simulation per search strategy and the streaming byte model. One run at a time holds a
  page-level lock (`measure/runs.ts`) that stops on unmount or when the tab is hidden, so two
  experiments never compete for the main thread. Each experiment is a lazy chunk; nothing runs on
  load. Jest checks every model, and checks the rendered boards' commit counts against
  `model/renders.ts`. Search can run in a Web Worker (`search/search.worker.ts`).
- The AI lab (`features/playground/ai`) runs no model. Each experiment plays a scripted fixture
  (`data/aiLab`) through a pure model under `model/` on the shared virtual clock: the extraction
  pipeline with per-stage retries and run tokens, an append-only review log that derives every
  decision and calculation from reviewed values, a stream session that drops parts from abandoned
  requests and resumes after the last applied part, a prefix-tolerant JSON parser for structured
  output, tool calls behind validation and approval, field-level evaluation, and the untrusted
  content layers. Streamed text is announced by sentence through the lab's announcer and grows a
  sentence at a time with reduced motion. Jest replays cancel, retry and late-result races
  against each model.
- The visualization lab (`features/playground/visualization`) splits every chart into a pure
  model under `model/` (data generation, d3 scales, layouts and statistics), a stateless view
  that the server renders as the default state, and a client lab, one lazy chunk per chart, that
  holds state, handles input and runs transitions. d3 submodules are imported only by the models,
  and a Jest test keeps it that way, so no other route ships d3. Transitions interpolate frames in
  data units and jump to the end with reduced motion. The treemap, the dependency graph and the
  page tree are read from the repository at build time (`source/`); the Sankey uses the committed
  contribution snapshot; everything else is seeded synthetic data labelled as simulated. The
  250,000-point scatter draws to a canvas and falls back to a server-rendered density grid.
- The homepage composes existing data rather than restating it: selected work comes from
  `data/projects.ts` plus the per-row framing in `data/homepage.ts`, open-source status from the
  contribution snapshot, principles from `data/engineeringPrinciples.ts`. `HOME_SECTIONS` sets the
  section order and the numbered section index (`ChapterRail`), so a new section is one id, one
  label and one entry in `HomePageContent`. The hero's strata figure is server-rendered HTML (the
  layers and links to the case studies behind each), so it doubles as a case-study index. The
  canvas behind it only draws the lines and the probe: the probe follows the scroll and lights the
  layer it reaches, and hovering, tapping or tabbing into a layer sends it there on the shared
  frame loop (instantly under reduced motion). Wide screens show the lit layer's links; screens
  up to 960px list every layer's links and size the bands to them.
- Case studies and articles are generated at build time with `generateStaticParams`. Post HTML is
  sanitised against an allowlist during the build (`utils/sanitizePostHtml.ts`).
- Every page and feed is static. `/open-source` shows GitHub status from a committed snapshot
  (`data/contributionsSnapshot.json`), refreshed with `pnpm data:open-source`; nothing calls
  GitHub at build or request time. The refresh records a release on a merged pull request only when
  that project's release notes name it. Featured work, the page's opening sentence, `/now` and both
  resumes read status and releases from the snapshot, and the build fails if a featured pull request
  is not merged. The refresh also reports lines of `README.md` that no longer match. `/engineering/quality` works the same way: it renders
  `data/qualitySnapshot.json`, which `pnpm data:quality` (`scripts/collect-quality.ts`) collects
  from a clean commit by running Jest with coverage, a production build, the Playwright inventory
  and the lab vitals spec, and by reading the workflow files, the GitHub Actions runs for that
  commit and `pnpm audit`. `utils/qualitySnapshot.ts` rejects a snapshot with the wrong shape,
  counts that do not add up, or anything that looks like a local path or a secret. The page
  measurement is shared with CI: `scripts/routeAssets.ts` measures each prerendered page's
  scripts and stylesheets, and `pnpm budget:css` and `pnpm budget:js` (`scripts/jsBudget.ts`)
  fail the build when a page is over its budget. One function
  (`utils/publication.ts`) decides which posts are published each time a route renders. The routes
  that list or serve posts re-render hourly (ISR), each one independently, so a scheduled post
  reaches each surface separately: no surface sees it before the first request an hour or more
  after its date, and only a deployment publishes it everywhere at once. See
  [ROUTES.md](ROUTES.md).

## Environment variables

| Variable                | Purpose                                                                     | Required                       |
| ----------------------- | --------------------------------------------------------------------------- | ------------------------------ |
| `RESEND_API_KEY`        | Resend key for the contact form and inbound forwarding                      | Yes, or both routes answer 503 |
| `RESEND_WEBHOOK_SECRET` | Verifies Resend webhook signatures                                          | For inbound forwarding         |
| `CONTACT_EMAIL`         | Inbox for contact messages and forwarded mail (has a built-in default)      | No                             |
| `RESEND_FROM`           | Sender address on a verified domain; falls back to `onboarding@resend.dev`  | No                             |
| `GITHUB_TOKEN`          | Local only: read by `pnpm data:open-source` (falls back to `gh auth token`) | No; the site never reads it    |

`.env.example` documents each one. Never commit real values. All of them are read on the server
only; none is prefixed with `NEXT_PUBLIC_`.

## Security considerations

- Response headers are set in `next.config.ts` (`securityHeaders`). HSTS comes from the hosting
  edge.
- `POST /api/contact` accepts only `application/json` bodies with a size cap and enforces the field
  limits in `utils/contactFields.ts`. It is rate limited at the edge; the rule is project
  configuration in Vercel, not code in this repository.
- The Resend webhook verifies the Svix signature before reading the event.
- JSON-LD is serialised with `utils/jsonLd.ts`, which escapes characters that could close the
  script element.
- No authentication or authorisation is required for this site.
