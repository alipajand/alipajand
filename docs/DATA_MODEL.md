# Data model

All site content is static TypeScript or Markdown. There is no database. Types live next to their
data; there is no separate `types/` directory.

## Content files

| File                                                  | Holds                                                                                  | Used by                                   |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------- |
| `data/site.ts`                                        | Name, canonical URL, tagline, meta descriptions, keywords, schema ids                  | Layout, metadata, JSON-LD, footer, llms   |
| `data/homepage.ts`                                    | Hero copy, section order, selected-work entries, strata layers, open-source lines      | `features/home`, `utils/homepage.ts`      |
| `data/about.ts`, `data/hiringFit.ts`                  | "How I work" and capability areas                                                      | `/resume`, llms                           |
| `data/selectedWork.ts`                                | Link from the homepage's selected work to the portfolio                                | `features/home`                           |
| `data/projects.ts`                                    | `Project` records: case-study sections, figures, decisions, links; portfolio page copy | Portfolio routes, llms, JSON-LD           |
| `data/projectsPublication.ts`                         | Claims withheld from public surfaces, and per-project public overrides                 | `utils/projects.ts` (`toPublicProject`)   |
| `data/projectsDisplay.ts`, `data/projectsUi.ts`       | Case-study display names and UI labels                                                 | `features/portfolio`                      |
| `data/portfolioIndex.ts`, `data/portfolioFit.ts`      | Portfolio index copy                                                                   | `features/portfolio`                      |
| `data/openSourcePage.ts`                              | Open-source page copy, maintained and upstream projects                                | `features/open-source`, `features/home`   |
| `data/contributionSources.ts`                         | Allowlisted public repositories: upstream ones I contribute to, and ones I maintain    | Snapshot validator, refresh script        |
| `data/contributionsSnapshot.json`                     | GitHub facts (status, dates, latest releases), written by `pnpm data:open-source`      | `utils/contributions.ts`                  |
| `data/contributions.ts`                               | Hand-written problem, summary and verification per contribution; never status          | `features/open-source`, llms              |
| `data/writing.ts`                                     | Writing labels and index copy                                                          | Writing routes, home writing section      |
| `data/diagrams.ts`                                    | Labels for the MCP workflow diagram and the architecture diagrams                      | `features/writing`, `components/hairline` |
| `data/projectArchitecture.ts`                         | Architecture diagram specs (components, connections, boundaries, steps) per case study | `data/projects.ts`                        |
| `data/now.ts`                                         | `/now` sections and the hand-set `NOW_UPDATED` date                                    | `/now`, sitemap                           |
| `data/engineeringPrinciples.ts`                       | Principles and their evidence links                                                    | `/engineering-principles`                 |
| `data/qualitySnapshot.json`                           | Tests, page weight, vitals, CI and dependencies, written by `pnpm data:quality`        | `utils/quality.ts`                        |
| `data/quality.ts`                                     | `/engineering/quality` copy; every figure on it comes from the snapshot                | `features/quality`, sitemap, llms         |
| `data/contact.ts`, `data/contactForm.ts`              | Contact section copy, form labels and error messages                                   | `components/Contact`                      |
| `data/links.ts`                                       | Public profile links (GitHub, LinkedIn, booking)                                       | Navigation, footer, contact, JSON-LD      |
| `data/nav.ts`, `data/footer.ts`, `data/pageChrome.ts` | Site shell labels                                                                      | `components/hairline`                     |
| `data/breadcrumbs.ts`                                 | Breadcrumb trails per route                                                            | Breadcrumb components and BreadcrumbList  |
| `data/notFound.ts`                                    | 404 copy                                                                               | `app/not-found.tsx`, `features/not-found` |
| `data/profileImage.ts`                                | Profile image variants                                                                 | `/images/profile-*.png`, Person JSON-LD   |

## Writing posts

Posts are Markdown files in `content/posts/`. `utils/posts.ts` reads them at build time, parses the
frontmatter with js-yaml, renders Markdown with marked and highlight.js, and sanitises the HTML
(`utils/sanitizePostHtml.ts`). A fenced ` ```diagram ` block becomes a diagram figure
(`utils/diagramBlocks.ts`).

### Frontmatter schema

```yaml
---
title: string # Post title (required)
date: string # Quoted "YYYY-MM-DD"; published from 00:00 America/Toronto that day (required)
updated: string # Optional quoted "YYYY-MM-DD", not before date; drives dateModified and lastmod
excerpt: string # One-line summary for listings, cards and the feed (required)
seoTitle: string # Optional page/OG/Twitter title override
seoDescription: string # Optional page/OG/Twitter description override
featured: boolean # Optional; pins the post on the homepage and writing index
tags: string[] # Topic tags (optional)
preview: boolean # Optional; serve a scheduled post at its URL, noindex and unlisted
draft: boolean # Optional; never served or listed
sources: # Optional; listed under "Sources" and as Article citation
  - title: string
    url: string # https only
contributions: string[] # Optional; "owner/repo#123", resolved against the contribution snapshot
experiments: # Optional; links into a playground lab, e.g. /playground/performance#streaming-payloads
  - label: string
    href: string
---
```

The slug is the filename without `.md`. Slugs must be stable: renaming a file breaks existing
URLs. `toPostSummary` rejects a malformed `date` or `updated`, a non-boolean flag, a draft that is
also a preview, a non-https source, a malformed contribution reference and an experiment outside
the registered labs, so a typo fails the build. Publication states are in `utils/publication.ts`
and [ROUTES.md](ROUTES.md#page-routes).

Reading time is computed from the prose at 230 words a minute; fenced code and diagram blocks are
not counted. Related links on a post are derived, not listed: case studies whose `relatedWriting`
names the post, its `contributions` and `experiments`, and up to three published posts that share
the most tags. Math is written with inline `<sup>`/`<sub>`, which the sanitiser keeps.

### Drafts

Unpublished articles live in `content/drafts/` with the same frontmatter and `draft: true`.
Nothing reads that folder: not the post loader, the sitemap, the feed, `llms.txt` or any listing
(`app/__tests__/drafts.spec.ts` checks this, including that no site code references the path).
A question only the author can answer is written inline as `[Ali: …]`; the loader refuses a post
in `content/posts/` that still contains one unless it is a draft. To publish, resolve every
placeholder, move the file to `content/posts/`, set the real `date` and remove `draft: true`.
`content/drafts/README.md` is the editorial backlog.

## Key TypeScript types

```ts
// utils/posts.ts
interface Post {
  slug: string;
  title: string;
  date: string;
  updated?: string;
  excerpt: string;
  seoTitle?: string;
  seoDescription?: string;
  featured?: boolean;
  tags?: string[];
  draft?: true;
  preview?: true;
  sources?: { title: string; url: string }[];
  contributions?: string[];
  experiments?: { label: string; href: string }[];
  wordCount: number;
  readingMinutes: number;
  contentHtml: string;
  headings: PostHeading[];
  diagrams: DiagramSpec[];
}

// data/projects.ts
interface Project {
  id: string;
  slug: string;
  hasDedicatedCaseStudy: boolean;
  name: string;
  caseStudyTitle: string;
  caseStudyMetaTitle: string;
  caseStudyMetaDescription: string;
  employerContext: string;
  cardProblem: string;
  role: string;
  timeframe?: string;
  capabilityTags: string[];
  classification: "employment" | "independent-product" | "open-source";
  indexOutcome: string;
  caseStudy: ProjectCaseStudy;
  liveLinks: ProjectLink[];
  relatedLinks: ProjectLink[];
}
```

A case study's `outcome` items are plain strings or `QualifiedOutcome` objects. A figure (a
percentage, multiplier, time or size) must be a `QualifiedOutcome` whose `evidence` says how it is
known (`measured`, `reported`, `simulated` or `illustrative`) and whose `source` says where it
comes from. `indexOutcome`, the line on `/portfolio`, carries no figures. Optional case-study
fields add constraints, architecture diagrams, alternatives per decision, security and
accessibility considerations, testing strategy, lessons, code evidence, sources, related posts and
related open-source contributions. `utils/projects.ts` checks these rules when it loads and
throws on a violation, so a bad record fails the build.

An open-source case study can also carry `advisories` (published GitHub security advisories
against its own releases: id, severity, affected and fixed versions, the class of issue, impact,
fix and how the fix was verified, never a reproduction), `releaseEvidence` (a claim and the public
record that shows it), a `roadmap` that keeps a release's contents apart from planned work, and a
`simulation` rendered with the case study. The model checks that advisory ids, dates and links
name a published GitHub advisory, and that every release claim and the roadmap link a source.

Public surfaces read projects through `utils/projects.ts`. Its `toPublicProject` applies the
overrides in `data/projectsPublication.ts` and throws if a withheld figure is still present.
