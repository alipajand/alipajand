---
title: "When a developer tool can't decide, it should do more work, not less"
date: "2026-12-06"
excerpt: "Every CI tool meets input it can't handle: a config that doesn't parse, a manifest it can't read, a plan from another release. What it does next decides whether anyone can lean on it. How I pick the safe direction, and pay for it."
seoTitle: "When a developer tool can't decide, it should do more work, not less — Ali Pajand"
seoDescription: "How I design developer tools and CI checks that fail closed: pick the safe direction, list every unknown, keep diagnostics off the verdict path."
tags:
  - DX
  - Tooling
  - Security
  - Testing
draft: true
sources:
  - title: "ci-kit README at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/README.md"
  - title: "ci-kit trust model at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/TRUST_MODEL.md"
  - title: "ci-kit ecosystem adapters at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/ECOSYSTEMS.md"
  - title: "agent-readiness-action"
    url: "https://github.com/alipajand/agent-readiness-action"
  - title: "agent-pr-reviewer-lite"
    url: "https://github.com/alipajand/agent-pr-reviewer-lite"
  - title: "ci-kit case study"
    url: "https://alipajand.com/portfolio/ci-kit"
  - title: "Agent tooling case study"
    url: "https://alipajand.com/portfolio/agent-tooling"
---

Every developer tool I've shipped eventually meets input it can't handle. A config file that doesn't parse. A manifest it can't read. A plan written by a different release of itself. A scanner that didn't start. The interesting design question isn't how to avoid those cases. It's what the tool does next.

My rule is that a tool which can't decide should fail toward the outcome that costs time, not coverage. In [ci-kit](/portfolio/ci-kit) that means running more jobs. In the [agent tools](/portfolio/agent-tooling) it means reporting more, or reporting nothing at all rather than a number nobody should trust.

## First decide which direction is "closed"

"Fail closed" sounds like one behaviour. It isn't. It depends on what the tool guards.

- **A gate** fails closed by failing. CI result, ci-kit's one required check, fails when there's no usable plan unless every job succeeded.
- **A planner** fails closed by selecting more. A broken config, a failed plan or an unreadable manifest plans every job.
- **A job guard** fails closed by running. ci-kit's workflow template guards each planned job like this:

```yaml
if: ${{ !cancelled() && (needs.changes.result != 'success' || needs.changes.outputs.<job> != 'false') }}
```

The README calls this fail-open, and in the narrow sense it is: a failed or skipped plan runs the job. But running is the safe direction for a job, so the guard is doing the right thing. The words matter less than asking, for each component, which mistake would be invisible.

- **A report** fails closed by saying it didn't run. The Agent Readiness skill and plugins were tested with execution denied, and the rule there is that if the scanner can't run, the command must report that no audit ran and give no scores.
- **A triage tool** fails closed by flagging the thing that could hide other findings. In agent-pr-reviewer-lite, any change to the reviewer's own config is reported at high severity, and `ignore` can't hide it.

The asymmetry is the same each time. A tool that does too much costs minutes. A tool that does too little looks exactly like a tool that worked.

## List every unknown, and give each one an answer

The fail-closed rule is easy to state and easy to miss in one branch of the code. What helped me was writing down each kind of "can't decide" and the answer for it. For ci-kit at 1.7.0, the list includes:

- **A config error.** Unknown keys are errors, and any configuration error fails the plan. CI result then requires every job.
- **A config from a newer release.** A key that an older ci-kit doesn't know, such as `mergeQueue` or `workspaceDependencies`, is rejected, so the plan fails and every job runs. Forward compatibility costs runs, not coverage.
- **A file no component owns.** The plan is `full`.
- **A manifest an adapter can't read.** The plan is `full` for the changes that reach it, with a reason naming the manifest.
- **A dependency chain longer than 1,000 edges.** The plan is `full`.
- **A plan and a judge from different releases,** with plan evidence on. The plan is unusable and every job is required. In the trust model's words, a partial upgrade or rollback costs runs, never coverage.
- **The protected verifier,** for anything it can't read or decide. The check fails.

Each line is boring. That is the point. The list is what lets a reviewer, or a property test, check that no branch quietly turns an unknown into "skip".

## Make the expensive answer easy to understand

Failing closed has a real cost: a change to a file no component owns runs the whole suite. If the tool doesn't explain itself, people work around it, and the workaround is usually an override that fails open.

So the explanations are part of the design, not polish:

- Every plan prints a mode and a reason, so a reviewer can see why a job ran without reading the planner.
- CI result's job summary says why the run is in the state the judge found and what to do about it, one item per finding.
- `ci-kit explain <path>` plans a single path, so a maintainer can check the component map before relying on it.
- The release notes list each change that can make a plan run more.

## Keep diagnostics off the verdict path

One rule I'd apply to any tool with a verdict: the code that explains the verdict must not be able to change it. In ci-kit, the diagnostics in CI result's summary are worked out after the verdict, from the same inputs. An error in them leaves the verdict, the log and the exit code as they were, and adds a note.

If explanation code can touch the verdict, a bug in a helpful feature becomes a bug in the gate. The more output a tool produces around its decision, the more surface there is for that.

## Don't let configuration reopen the door

A fail-closed default is only as strong as its options. One of ci-kit's constraints is that no option may let a required job be missing and still pass. Options can make the plan stricter, such as `exactPlan`, which requires a usable plan and a skipped result for each job it deselects. None can make it looser than the plan.

The same goes for compatibility. In 1.x, anything that changes an outcome is opt-in until 2.0. The exception was a security fix: removing the `remerge` mode after its advisory changed outcomes for every repository that used it. Even then, the old key is still accepted and the plan ignores it with a warning, so no configuration breaks, and a `remerge` plan from an older plan action makes CI result require every job.

## Deterministic output is part of failing closed

A check you can gate on has to give the same answer for the same input. The agent tools are built on that constraint: the same input must give the same findings, or nobody can gate on them. ci-kit runs no language model in normal CI operation for the same reason. I wrote about why I keep a model out of the routing step in [Which agent-written changes does a human need to read?](/writing/deterministic-review-triage-for-agent-prs).

A nondeterministic gate fails in the worst direction. A flaky failure gets rerun, and a flaky pass gets merged.

## Say what the check doesn't prove

The last part of failing closed is refusing to let a guarantee read as bigger than it is. ci-kit's run evidence is a good example: `ci-kit verify-evidence` says a saved verdict is intact and matches what you check it against. It doesn't say who wrote it. Only an attestation over the file says that. The protected verifier is implemented in 1.7.0 and not independently trusted until it is set up with its own GitHub App.

Both limits are written next to the feature, in the README, the trust model and the [case study](/portfolio/ci-kit#considerations). A user who over-trusts a check has effectively turned it into a fail-open one.

## How I test it

- Property tests with fast-check hold the fail-closed rule over generated configs and changes, and print a seed to replay any failure.
- A property test holds that adding a dependency edge of any kind never removes a selected job.
- An adversarial suite tries to make CI result or the verifier pass a run that skipped a required job.
- CI runs the tests on Node.js 22 and 24 on Linux, and the CLI tests on macOS and Windows.

Writing a test as "make this pass when it shouldn't" finds different bugs from "check this passes when it should".

## What I'd tell another engineer

- For each component, decide which mistake would be invisible, and fail toward the visible one.
- Write the list of unknowns down, with an answer for each.
- Pay for the expensive answer with explanations, so nobody needs an override.
- Keep everything that explains the verdict off the path that decides it.
- Make options able to tighten the default, never loosen it.
- Put each guarantee's limits next to the guarantee.

[Ali: is there a moment where failing closed cost you or a user real time, such as a full run you didn't expect, and was it worth it? One concrete example here would carry the article.]
