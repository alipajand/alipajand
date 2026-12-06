---
title: "Skipping CI jobs turns the required check into a security boundary"
date: "2026-12-06"
excerpt: "GitHub counts a skipped required job as passing. Once CI picks its jobs from the change, the decision about what to skip is the thing that needs verifying, and the pull request controls most of its inputs."
seoTitle: "Skipping CI jobs turns the required check into a security boundary — Ali Pajand"
seoDescription: "Why selective CI execution is a verification and security problem, and how ci-kit plans jobs, fails closed and judges every skip against the plan."
tags:
  - Security
  - DX
  - Tooling
  - Open Source
draft: true
sources:
  - title: "ci-kit repository"
    url: "https://github.com/alipajand/ci-kit"
  - title: "ci-kit README at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/README.md"
  - title: "ci-kit trust model at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/TRUST_MODEL.md"
  - title: "GHSA-22rh-jppg-7h4h — a pull request's own package manifests could make the plan skip a workspace's jobs"
    url: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-22rh-jppg-7h4h"
  - title: "ci-kit case study"
    url: "https://alipajand.com/portfolio/ci-kit"
---

In a repository with several apps and shared packages, running every CI job on every pull request spends most of its job-minutes testing code the change could not have touched. A documentation fix waits on the database checks. A change to one app runs the other apps' suites. The obvious fix is to skip what the change doesn't affect.

The cost problem is easy to see. The problem that replaces it is not: once CI skips jobs, the required check can pass without anyone knowing whether the change was verified. That is what I built [ci-kit](/portfolio/ci-kit) around, and it is why I now treat job selection as a security decision rather than a speed setting.

## A skipped job reads as a passing job

GitHub counts a skipped required job as passing. That rule is reasonable on its own. It becomes a problem the moment jobs skip by design, because a job can skip for reasons nobody intended:

- a wrong `if:` condition, or one that reads a misnamed output
- a path filter that no longer matches how the code depends on itself
- a pull request that edits the rules that decide which of its jobs run

Each of those looks exactly like a job that genuinely wasn't needed. Here is a simplified illustration of the first one:

```yaml
# Simplified illustration: the plan's output is named api-test,
# but the guard reads api_test, which is always empty.
api-test:
  needs: changes
  if: ${{ needs.changes.outputs.api_test == 'true' }}
```

The job never runs, GitHub records it as skipped, and the branch rule that requires it is satisfied. Nothing fails, so nothing gets looked at.

[Ali: have you seen a skipped required job pass in a real repository before ci-kit? If so, one or two sentences on what it was, without naming the employer if that isn't public.]

## The pull request is choosing its own checks

The second half of the problem is who controls the inputs. On a pull request run, the author controls the checkout: the source, the manifests, the CI config file and, unless review or a required workflow covers it, the workflow file itself. Selective CI means the pull request takes part in deciding which of its own checks run.

That is not hypothetical. The first advisory I published against ci-kit, [GHSA-22rh-jppg-7h4h](/portfolio/ci-kit#advisories), was exactly this shape. The plan read the workspace graph only from the pull request's checkout, so a changed manifest could leave a source change owned by a workspace no job selects. CI result then passed without the tests that should have run. A maintainer still had to merge the pull request, but the check they relied on said something it hadn't verified.

The general version of this lesson, asking which side of the trust boundary each input is read from, is in [Building CI tools for pull requests you don't trust](/writing/ci-tools-for-untrusted-pull-requests). Selective CI makes it sharper, because the input being manipulated is the list of checks itself.

## Three decisions that make skipping safe enough

### Fail closed: whatever the planner can't decide, it runs

The two ways a plan can be wrong are not symmetric. A plan that skips too much is invisible, because the skipped jobs read as passing. A plan that runs too much only costs job-minutes.

So a broken config, a failed plan, an unreadable manifest or a file no component owns plans every job. The alternative I rejected was treating an unknown file as affecting nothing. It is cheaper on average, and it turns every gap in the component map into a silently skipped job.

### One judge, and it is the only required check

Requiring each job separately can't work when jobs skip by design, since a skipped check passes. ci-kit makes one check required, CI result, and that check knows the plan. It passes a skipped job only when the plan didn't need it, and it requires every job when there is no usable plan.

The branch rule then requires CI result alone. The per-job required checks come off, because they were never able to tell an allowed skip from a mistaken one.

### Read the policy from the side the pull request can't edit

With `config-source: base`, a pull request is planned and judged by its base branch's config, not its own copy. Since the GHSA-22rh fix, the plan also reads the workspace graph at the base commit, so a pull request's own manifests can only add to a change's impact, never remove from it.

## What the judge can't fix

CI result runs inside the pull request's own workflow, so it is only as trusted as that workflow file. A pull request that rewrites the result step can make it say anything. No step inside that workflow can prevent that.

The ci-kit docs say so and name what has to sit outside it: code-owner review of the policy files, a required workflow, or the protected verifier, which runs from the default branch after CI and judges the run through the API. In 1.7.0 the verifier is implemented and not independently trusted until it is set up with its own GitHub App as documented. ci-kit's own repository doesn't require it yet.

I keep the limits next to the guarantees. A passing CI result proves that every job the plan required ran and succeeded, and that without a usable plan every job was required. It doesn't prove that the code or its tests are correct, that the workflow file was trusted, or who wrote a saved verdict. The [considerations](/portfolio/ci-kit#considerations) and [advisories](/portfolio/ci-kit#advisories) sections of the case study list them.

## How I test the rule

Three layers, all in the ci-kit repository:

- Property tests with fast-check hold the fail-closed rule over generated configs and changes, and print a seed to replay any failure.
- An adversarial suite tries to make CI result or the verifier pass a run that skipped a required job.
- ci-kit plans its own CI, and CI result is the required check on its main branch.

The [testing section](/portfolio/ci-kit#testing) of the case study has the details.

## How to reproduce the skipped-job problem

The case study has an interactive simulation of the planner over a small synthetic repository. It is not ci-kit's code, and its repository and minutes are invented, but it applies the same judging rule.

1. Open the [planner simulation](/portfolio/ci-kit#simulation).
2. Keep the default change, or pick any files.
3. Under "Required verification", choose a required job in "Required job that skips by mistake".
4. Compare the two gates. "With each job as its own required check" passes, because the job skipped and nothing failed. "With CI result as the one required check" fails and names the job.

## What I'd tell another engineer

- Before you skip a job, decide what proves the skip was allowed. If the answer is "nothing", you have traded verification for speed without saying so.
- Make exactly one check required, and make it know the plan.
- Treat every unknown as "run more". Count the cost in minutes, not in coverage.
- Read the rules that select jobs from the branch the pull request can't edit.
- Write down what the required check doesn't prove, next to what it does.

The speed win from selective CI is real, but I haven't measured it on real repositories yet, so I don't claim a number for it. The verification problem doesn't need measuring. It exists the moment a job can skip.
