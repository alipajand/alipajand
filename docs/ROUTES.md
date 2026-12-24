# Routes

All routes use the Next.js 16 App Router. Pages are Server Components; interactive parts are small
client islands inside them. The rendering column is what `pnpm build` reports: ○ static, ● static
from `generateStaticParams`, ƒ rendered per request.

## Page routes

| Route                            | File                                         | Rendering | Description                                                                          |
| -------------------------------- | -------------------------------------------- | --------- | ------------------------------------------------------------------------------------ |
| `/`                              | `app/page.tsx`                               | ○         | Homepage: hero, selected work, experience, open source, principles, writing, contact |
| `/portfolio`                     | `app/portfolio/page.tsx`                     | ○         | Index of case studies                                                                |
| `/portfolio/[slug]`              | `app/portfolio/[slug]/page.tsx`              | ●         | One case study per dedicated project in `data/projects.ts`                           |
| `/portfolio/[slug]/presentation` | `app/portfolio/[slug]/presentation/page.tsx` | ●         | The same case study in steps, for walking an interviewer through it (`noindex`)      |
| `/open-source`                   | `app/open-source/page.tsx`                   | ○         | Open-source tools and upstream contributions from the committed GitHub snapshot      |
| `/writing`                       | `app/writing/page.tsx`                       | ○         | Writing index of published posts                                                     |
| `/writing/[slug]`                | `app/writing/[slug]/page.tsx`                | ●         | One article per published post; a scheduled one is a 404 unless it is a preview      |
| `/now`                           | `app/now/page.tsx`                           | ○         | Current focus, dated by `NOW_UPDATED` in `data/now.ts`                               |
| `/resume`                        | `app/resume/page.tsx`                        | ○         | Resume, built from site data by `utils/resume.ts`; prints as the two-page PDF        |
| `/resume/fr`                     | `app/resume/fr/page.tsx`                     | ○         | French summary of the resume (`data/resumeFr.ts`), `lang="fr-CA"` on its main        |
| `/engineering-principles`        | `app/engineering-principles/page.tsx`        | ○         | Engineering principles                                                               |
| `/engineering/quality`           | `app/engineering/quality/page.tsx`           | ○         | Tests, budgets, accessibility checks and CI, from `data/qualitySnapshot.json`        |
| `/playground`                    | `app/playground/page.tsx`                    | ○         | Index of the labs listed in `PLAYGROUND_LABS` (`data/playground.ts`)                 |
| `/playground/design-system`      | `app/playground/design-system/page.tsx`      | ○         | Design-system lab: workbench, component reference, foundations, a11y, compositions   |
| `/playground/architecture`       | `app/playground/architecture/page.tsx`       | ○         | Architecture lab: state, requests, caching, routing, component APIs, resilient UI    |
| `/playground/performance`        | `app/playground/performance/page.tsx`        | ○         | Performance lab: measured experiments beside models, budgets, exportable results     |
| `/playground/ai`                 | `app/playground/ai/page.tsx`                 | ○         | AI lab: scripted extraction, review, streaming, tool calls, evaluation, boundaries   |
| `/playground/visualization`      | `app/playground/visualization/page.tsx`      | ○         | Visualization lab: thirteen charts with keyboard exploration, tables and CSV         |
| `*` (not found)                  | `app/not-found.tsx`                          | ○         | 404 page (`noindex`)                                                                 |

A post is a draft, scheduled until 00:00 America/Toronto on its `date`, or published
(`utils/publication.ts`). Only published posts appear on `/`, `/writing`, "More writing", the
sitemap, RSS, `llms.txt`, `llms-full.txt` and the search index. Every non-draft slug is generated
so it exists under `dynamicParams = false`; before its date the article and OG image answer 404, or a `noindex`
preview without structured data when the post sets `preview: true`. All of this is evaluated when
a route renders. Every one of these routes is static with hourly ISR (`revalidate = 3600`), so a
scheduled post goes live without a deploy. A deployment publishes it at once.

What hourly ISR does and does not promise:

- **First request is stale.** A cached render older than an hour is still served to the first
  request after that hour; that request starts a re-render in the background, and later requests
  get the new page. A route nobody visits keeps its old render, so "within an hour" holds only for
  routes with traffic.
- **Routes revalidate independently.** `/`, `/writing`, each article, its OG image, the sitemap,
  RSS, `llms.txt`, `llms-full.txt` and the search index each keep their own cache and their own
  hour. Each one re-renders on its own next request.
- **No simultaneous publication.** For a while after midnight in Toronto a post can be listed on one
  surface and absent from another, or its article can still answer 404. Only a deployment flips
  every route at once.

Case studies list related posts, so they also re-render hourly and pick up a newly published
post on their own.

A presentation view reads the same `Project` record as its case study. It is `noindex`, its
canonical URL is the case study, and it is left out of the sitemap and `llms.txt`. Without
JavaScript every step stays on one scrolling page; printing it prints every step.

There is no scheduled job that warms these routes. Publication runs on visitor traffic or a
deploy.

## API routes

| Route                  | Method | File                               | Description                            |
| ---------------------- | ------ | ---------------------------------- | -------------------------------------- |
| `/api/contact`         | POST   | `app/api/contact/route.ts`         | Contact form handler (Resend)          |
| `/api/webhooks/resend` | POST   | `app/api/webhooks/resend/route.ts` | Forwards inbound mail (Resend webhook) |

## Generated files and feeds

| Path                                 | File                                       | Purpose                                         |
| ------------------------------------ | ------------------------------------------ | ----------------------------------------------- |
| `/sitemap.xml`                       | `app/sitemap.ts`                           | XML sitemap                                     |
| `/robots.txt`                        | `app/robots.ts`                            | Crawler rules                                   |
| `/feed.xml`                          | `app/feed.xml/route.ts`                    | RSS feed of posts (`force-static`)              |
| `/llms.txt`                          | `app/llms.txt/route.ts`                    | Site summary for language models                |
| `/llms-full.txt`                     | `app/llms-full.txt/route.ts`               | Full text of case studies and posts             |
| `/search-index.json`                 | `app/search-index.json/route.ts`           | Site search entries, fetched on first use       |
| `/opengraph-image`                   | `app/opengraph-image.tsx`                  | Default Open Graph image                        |
| `/portfolio/opengraph-image`         | `app/portfolio/opengraph-image.tsx`        | Portfolio index Open Graph image                |
| `/portfolio/[slug]/opengraph-image`  | `app/portfolio/[slug]/opengraph-image.tsx` | Per-case-study Open Graph image                 |
| `/writing/[slug]/opengraph-image`    | `app/writing/[slug]/opengraph-image.tsx`   | Per-article Open Graph image                    |
| `/icon`, `/apple-icon`               | `app/icon.tsx`, `app/apple-icon.tsx`       | Favicon and Apple touch icon                    |
| `/images/profile-{1x1,4x3,16x9}.png` | `app/images/profile-*.png/route.ts`        | Profile images referenced by the Person JSON-LD |
| `/images/icon-512.png`               | `app/images/icon-512.png/route.ts`         | 512px icon referenced by `public/manifest.json` |

## Redirects

`next.config.ts` redirects `/blog` to `/writing` and `/blog/:slug` to `/writing/:slug`
permanently.

## Slug stability

Post slugs are the filenames in `content/posts/` without `.md`, and case-study slugs are the `slug`
fields in `data/projects.ts`. Do not rename either without adding a redirect: external links and
search rankings depend on them.
