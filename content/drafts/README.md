# Drafts and editorial backlog

Unpublished work in progress. Nothing in this folder is read by the site: not the post loader, the
sitemap, the feed, `llms.txt` or any listing (`app/__tests__/drafts.spec.ts`).

Article drafts use the normal post frontmatter with `draft: true`. Facts I still have to supply
are marked inline as `[Ali: …]`; the post loader refuses a post in `content/posts/` that still
has one. To publish a draft: answer or remove every placeholder, check each claim against its
sources, move the file to `content/posts/`, set the real `date`, and remove `draft: true`.

## Backlog

Ordered by how ready the evidence is. "Open questions" counts the `[Ali: …]` placeholders.

| #   | Area                    | Draft                                                                                                               | Evidence                                                | Open questions |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------- |
| 01  | Performance engineering | [When streaming becomes quadratic](when-streaming-becomes-quadratic.md)                                             | vercel/ai#25862, performance lab                        | 2              |
| 02  | Developer experience    | [Skipping CI jobs turns the required check into a security boundary](selective-ci-is-a-security-problem.md)         | ci-kit case study, GHSA-22rh-jppg-7h4h                  | 1              |
| 03  | Framework internals     | [The cost of breaking a callback contract](the-cost-of-breaking-a-callback-contract.md)                             | vercel/next.js#102902                                   | 3              |
| 04  | Design systems          | [Components are contracts, not just UI](components-are-contracts.md)                                                | AlwaysGeeky and Emplifi case studies, design-system lab | 2              |
| 05  | AI product engineering  | [AI can suggest. The domain must decide.](ai-can-suggest-the-domain-decides.md)                                     | LedgerGuard and TallyFolio case studies, AI lab         | 2              |
| 06  | Developer experience    | [One dependency graph for CI across nine ecosystems](dependency-aware-ci-across-ecosystems.md)                      | ci-kit case study and public docs at v1.7.0             | 1              |
| 07  | Build tooling           | [Sharing a Storybook preview across packages](sharing-a-storybook-preview-across-packages.md)                       | storybookjs/storybook#38048 and #37842                  | 3              |
| 08  | Performance engineering | [Measuring frontend performance without misleading benchmarks](measuring-frontend-performance-honestly.md)          | performance lab method, Emplifi case study              | 2              |
| 09  | Testing                 | [Testing async interfaces and race conditions](testing-async-interfaces-and-race-conditions.md)                     | architecture lab models and tests, career-ops#7610      | 1              |
| 10  | Accessibility           | [Designing accessible data visualizations](accessible-data-visualizations.md)                                       | visualization lab, chart palette                        | 1              |
| 11  | Developer experience    | [When a developer tool can't decide, it should do more work, not less](developer-tools-that-fail-closed.md)         | ci-kit and agent-tooling case studies                   | 1              |
| 12  | Security                | [What three security advisories against my own CI tool taught me](lessons-from-open-source-security-remediation.md) | the three published ci-kit advisories                   | 3              |

## Before publishing

- Upstream pull requests: re-check status in `data/contributionsSnapshot.json` after
  `pnpm data:open-source`; never describe an open pull request as merged.
- Security (02, 06, 11, 12): only advisories that are already public, and no detail beyond their
  published impact and fix. Confirm wording against the live GitHub advisories.
- Overlap: 01 and 08 both discuss the streaming experiment; 02, 06 and 11 share ci-kit material.
  Publish them apart or trim the shared parts.
- Code marked "simplified illustration" paraphrases a pull request description, not upstream
  source; check it against the merged code before publishing.

## Other drafts

- `resume-summary.fr.md`: French version of the recruiter summary, not yet proofread. Not an
  article.
