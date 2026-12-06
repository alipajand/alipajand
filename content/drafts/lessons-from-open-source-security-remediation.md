---
title: "What three security advisories against my own CI tool taught me"
date: "2026-12-06"
excerpt: "In late November 2026 I published three high-severity advisories against ci-kit, each with a fix and regression tests. What I'd repeat: precise impact statements, fixing the class rather than the instance, and deleting a feature instead of patching it."
seoTitle: "What three security advisories against my own CI tool taught me — Ali Pajand"
seoDescription: "Lessons from publishing and fixing three security advisories in ci-kit: scoping impact, fixing the class, removing a feature, naming the tests."
tags:
  - Security
  - Open Source
  - Tooling
  - Testing
draft: true
sources:
  - title: "GHSA-22rh-jppg-7h4h — a pull request's own package manifests could make the plan skip a workspace's jobs"
    url: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-22rh-jppg-7h4h"
  - title: "GHSA-6w26-j475-gv7x — remerge mode accepted an earlier passing run that didn't verify the merge candidate"
    url: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-6w26-j475-gv7x"
  - title: "GHSA-65r6-pc6f-g83v — the protected verifier ignored ecosystem adapter components"
    url: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-65r6-pc6f-g83v"
  - title: "ci-kit case study"
    url: "https://alipajand.com/portfolio/ci-kit"
  - title: "ci-kit ROADMAP at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/ROADMAP.md"
  - title: "Building CI tools for pull requests you don't trust"
    url: "https://alipajand.com/writing/ci-tools-for-untrusted-pull-requests"
---

[ci-kit](/portfolio/ci-kit) is change-aware CI for GitHub Actions. It decides which jobs a pull request needs, and one required check, CI result, fails unless every job the plan needed succeeded. Its whole value is that a passing check means the change was verified.

Between November 28 and November 30, 2026, I published three high-severity security advisories against my own releases of it. Each one described a way that passing check could mean less than it said. Each was fixed in a patch release with regression tests.

[Ali: how was each issue found: your own review, a failing test, an outside report? If anyone reported one, credit them here the way the advisory does.]

| Advisory                                                                                           | Published  | Affected                        | Fixed in | Class            |
| -------------------------------------------------------------------------------------------------- | ---------- | ------------------------------- | -------- | ---------------- |
| [GHSA-22rh-jppg-7h4h](https://github.com/alipajand/ci-kit/security/advisories/GHSA-22rh-jppg-7h4h) | 2026-11-28 | 1.0.0 to 1.3.0                  | 1.3.1    | CWE-807          |
| [GHSA-6w26-j475-gv7x](https://github.com/alipajand/ci-kit/security/advisories/GHSA-6w26-j475-gv7x) | 2026-11-29 | 1.0.0 to 1.3.1                  | 1.3.2    | CWE-345, CWE-807 |
| [GHSA-65r6-pc6f-g83v](https://github.com/alipajand/ci-kit/security/advisories/GHSA-65r6-pc6f-g83v) | 2026-11-30 | the protected verifier in 1.4.0 | 1.4.1    | CWE-693          |

These are the lessons I'd keep, in the order I'd apply them next time.

## 1. Publish the advisory, even for a small project

ci-kit has one maintainer and was first released on November 20, 2026. Shipping the fixes as ordinary patch releases, described as bug fixes in the changelog, would have been less work.

But anyone who pins ci-kit needs two facts to decide whether to act: which versions are affected, and which version fixes it. An advisory states both in a form people and tools can read. A hypothetical one-line changelog entry about renamed workspaces wouldn't tell a user that their required check may have passed without running their tests.

[Ali: did you request CVE IDs for these, and did you notify any known users directly? Add a sentence if so; leave it out if not.]

## 2. State the impact precisely, including what limited it

The sentence that needs the most care in an advisory is the impact. Too vague and nobody can assess their exposure. Too dramatic and the advisory stops being useful.

For GHSA-22rh-jppg-7h4h, the impact reads: the plan read the workspace graph only from the pull request's checkout, so a changed manifest could leave a source change owned by a workspace no job selects, and CI result then passed without the tests that should have run. Then one more sentence: a maintainer still had to merge the pull request.

That last sentence matters. It doesn't shrink the problem, since the check the maintainer relied on was wrong. It tells a reader what still stood between the flaw and their main branch, so they can judge their own setup.

## 3. Fix the class, not the instance

A narrow fix for GHSA-22rh would have handled a renamed package. The class is broader: the plan trusted a graph that the pull request wrote.

So the fix changed where the graph comes from. On a pull request, the plan also reads the workspace graph at the base commit, and owners and dependents from both graphs count. A pull request's own manifests can only add to a change's impact, never remove from it. A base the plan can't read fails the plan, so every job runs.

Then the same rule went everywhere a graph is read. The ecosystem adapters and the protected verifier are held to it too. The regression tests cover more than the original shape: a renamed or removed workspace, a dropped dependency edge, and a manifest added inside a workspace.

## 4. Sometimes the right fix is deleting the feature

GHSA-6w26-j475-gv7x was about `remerge` mode, an optimization. When a pull request's head re-merged an earlier head that had passed, the plan skipped every job.

I could have tightened the conditions under which an earlier run counts. I removed the mode instead, because the earlier run couldn't establish what it had verified. It may have run under a different workflow, config or base, and the merge candidate itself never ran. Any tightened version would still be an optimization that can't prove what it verified.

Since 1.3.2 the plan never produces `remerge`, and CI result rejects a `remerge` plan and requires every job. The cost is real and I said so: repositories that relied on it run their planned jobs on every re-merge again.

The decision rule I took from this: if a feature's safety depends on facts the tool can't check, patching it only moves the gap.

## 5. A new safety layer is the least tested part of the system

GHSA-65r6-pc6f-g83v was in the protected verifier as released in 1.4.0. The verifier exists to judge a run from the default branch, outside the pull request's control. With ecosystem components configured, it treated a job selected only through a component edge as optional, so it could pass a run that skipped that job.

The fix fails closed: when the base's config sets components, the verifier requires every job. The proper fix, reconstructing the component graph inside the verifier, is implemented. In a trial against GitHub's real API it matched the planner's graph and selected the same jobs in 16 of 16 cases. It is still off, and the roadmap lists turning it on as planned work.

Until then the verifier is stricter than it needs to be. That is the right side to err on, and the case study says so rather than implying the reconstruction is live.

## 6. Name the tests in the advisory

Each advisory says how the fix is verified, by file:

- GHSA-22rh: `test/workspace-graph.test.mjs`.
- GHSA-6w26: `test/plan.test.mjs`, `test/merge-queue.test.mjs` and `test/compat.test.mjs`, which plan a re-merge and a re-queued merge group from their own changes.
- GHSA-65r6: an adversarial test in `test/adversarial/protected-verifier.test.mjs`, and tests in `test/verify.test.mjs`.

Naming them does two things. A user can read the test and decide whether it covers their case. And a future change that deletes or weakens one of those tests is visibly touching a security fix.

Beyond the per-advisory tests, ci-kit has an adversarial suite that tries to make CI result or the verifier pass a run that skipped a required job, and property tests that hold the fail-closed rule over generated configs and changes.

## 7. Supply-chain fixes look different

Not every remediation fits an advisory. In my agent tools, an early version of the GitHub Action ran `npx --yes agent-readiness-kit`, and that npm name belonged to an unrelated author. The fix was to stop resolving anything by name at run time and bundle reviewed code instead. I wrote that up in [Building CI tools for pull requests you don't trust](/writing/ci-tools-for-untrusted-pull-requests), and ci-kit follows the same rule: its actions are pinned to a release commit SHA, and its npm package is prepared but not yet published.

## 8. Write down what is still open

Fixing three advisories doesn't make a tool trustworthy. Saying what it doesn't do yet helps more. At 1.7.0:

- The protected verifier is not independently trusted until it is set up with its own GitHub App as documented, and ci-kit's own repository doesn't require it.
- CI result runs inside the pull request's own workflow, so it is only as trusted as that workflow file. The docs name what has to sit outside it.
- The bus factor is one. A second maintainer is on the list of next improvements.

The [advisories section of the case study](/portfolio/ci-kit#advisories) lists all three with their impact, fix and verification, next to a short table of what a passing CI result proves and what it doesn't.

## What I'd tell another maintainer

- Publish an advisory when a check could pass without doing its job, even if you found the flaw yourself.
- Write the impact so a user can assess their own exposure, including what limited it.
- Fix the class, then apply the fix everywhere the same input is read.
- When a feature can't prove its own safety, remove it, and state the cost.
- Make new safety layers fail closed until they have earned more.
- Name the regression tests in the advisory.

[Ali: anything about the time between finding each issue and publishing the advisory, or how you sequenced the three fixes over three days, would be worth a short paragraph here. Leave it out if you'd rather not publish the timeline.]
