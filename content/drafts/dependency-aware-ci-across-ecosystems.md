---
title: "One dependency graph for CI across nine ecosystems"
date: "2026-12-06"
excerpt: "Path filters can't see that a Docker image builds a Go module or that a client is generated from an OpenAPI file. How ci-kit maps a change to components, follows dependents across ecosystems, and runs everything when the graph is unknown."
seoTitle: "One dependency graph for CI across nine ecosystems — Ali Pajand"
seoDescription: "How ci-kit plans CI jobs from one dependency graph across Node.js, Python, Go, Rust, JVM, .NET, Ruby, Docker and Terraform manifests, and fails closed."
tags:
  - DX
  - Tooling
  - Open Source
  - Testing
draft: true
sources:
  - title: "ci-kit ecosystem adapters at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/ECOSYSTEMS.md"
  - title: "ci-kit CLI reference at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/CLI.md"
  - title: "ci-kit README at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/README.md"
  - title: "GHSA-22rh-jppg-7h4h — a pull request's own package manifests could make the plan skip a workspace's jobs"
    url: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-22rh-jppg-7h4h"
  - title: "ci-kit component-graph trial at v1.7.0"
    url: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/evidence/graph-trial/README.md"
  - title: "ci-kit case study"
    url: "https://alipajand.com/portfolio/ci-kit"
---

Path filters are the usual way to make CI skip work, and each one is a rule somebody has to keep in step with how the code actually depends on itself. In a repository with one language that is tedious. In a repository where a Docker image builds a Go module, a Terraform module deploys that image, and a TypeScript client is generated from the service's OpenAPI file, path filters stop describing the system at all.

[ci-kit](/portfolio/ci-kit) plans jobs from a dependency graph instead. This is how that graph is built, how a change travels through it, and where I chose to run everything rather than guess.

## Ownership: every file has one owner, or none

Each changed file maps to the workspace or component that owns it, by longest directory match. If `packages/` and `packages/ui/` are both components, `packages/ui/src/button.tsx` belongs to `packages/ui/`.

A component at the repository root owns no files. It only takes part through its dependencies. That keeps a root manifest from quietly claiming every file in the repository.

A file that no component owns, and that no job path or `noImpact` glob covers, plans `full`: every job runs. That is the first fail-closed rule. A new script at the repository root shouldn't silently select nothing.

## Propagation: follow dependents, not dependencies

A change affects its owner and everything that depends on the owner, transitively. The direction matters. If the web app depends on the shared UI, a change to the shared UI reaches the web app, not the other way round.

The planner simulation on the case study shows this on a small synthetic monorepo. A change to `packages/utils/src/format-date.ts` reaches the shared UI one dependency away and the web app two dependencies away. The plan requires the utilities, UI and web app tests plus the always-run lint job, and skips the database, API, infrastructure and docs jobs.

The closure follows each name once, so a cycle ends. In ci-kit it is also bounded: a chain of dependents longer than 1,000 edges plans `full`.

## Adapters read manifests and run nothing

ci-kit's ecosystem adapters read Node.js, Python, Go, Rust, JVM (Maven and Gradle), .NET, Ruby, Docker and Terraform/OpenTofu manifests. Each finds the components, the dependencies between them, and their conventional commands. A job then selects components by name.

The adapters run no package manager, no build tool and no repository code, and make no network request. That was a deliberate constraint: the planner reads files a pull request author controls, so executing anything from them would turn planning into code execution.

The cost of not running the build tool is that some manifests can't be fully understood. A manifest that doesn't parse, a value the adapter can't read, or a member pattern the real tool would match differently is treated as unknown, never guessed. The plan is `full` for changes that reach it, with a reason that names the manifest. A pull request that breaks a manifest therefore runs every job.

## One graph across ecosystems

From 1.6.0 the plan follows one graph across every adapter and the `workspaces` key. Its nodes are the names jobs select by, whatever ecosystem each comes from, and each edge has a kind and a provenance.

| Kind        | Where it comes from                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------- |
| `build`     | A manifest, or with `crossEcosystemEdges`, a Docker image whose build reads another ecosystem's component |
| `runtime`   | A declared edge: the dependent runs against the other, as a Terraform module deploys an image             |
| `generated` | A declared edge: the dependent is generated from the other, as a client from an OpenAPI file              |
| `declared`  | A declared edge that names no other kind                                                                  |

Declared edges cover what no manifest says. This example from the ci-kit docs makes a generated client depend on the API spec:

```json
{
  "workspaces": ["apps/*", "packages/*"],
  "workspaceInputs": { "api": ["api/**"] },
  "workspaceDependencies": { "client": [{ "on": "api", "kind": "generated" }] },
  "jobs": {
    "test-api": { "workspaces": ["api"] },
    "test-client": { "workspaces": ["client"] },
    "test-web": { "workspaces": ["web"] }
  }
}
```

A change to `api/openapi.yaml` then affects the API, the client generated from it, and the web app that uses the client, and all three test jobs run.

Derived edges are opt-in. With `crossEcosystemEdges`, a Docker image depends on every other ecosystem's component in a directory its build reads. It is off by default so that existing plans don't change on upgrade.

A declared edge that names nothing in the base's graph, a typo for example, doesn't get dropped. It makes the dependent uncertain: every change affects it, and the reason says why. A pull request can't clear that uncertainty, and with it a job, by declaring the missing component in its own manifests.

## Two graphs, because the pull request writes one of them

Up to 1.3.0, the plan read the workspace graph only from the pull request's checkout. That was the bug behind [GHSA-22rh-jppg-7h4h](/portfolio/ci-kit#advisories): a changed manifest could leave a source change owned by a workspace no job selects.

Now, on a pull request, the plan reads every graph twice, at the base commit and in the checkout, and counts owners and dependents from both. The pull request's own manifests can only add to a change's impact. A component that only the pull request declares adds impact but places no file. If the clone doesn't hold the base commit, the plan fails and every job runs.

The trade-off is plain: the plan needs the base commit in the clone and reads manifests twice. I'd make it again.

## How it is verified

- A property test holds that adding an edge of any kind never removes a selected job.
- A golden graph for a repository across four ecosystems (a Go library and service, the Docker image built from them, a Terraform module that runs the image, and Node packages, one generated from the service's OpenAPI file) is read from a fixture both in the checkout and at a commit, and pull requests are planned against it.
- Property tests with fast-check hold the fail-closed rule over generated configs and changes.
- In a trial against GitHub's real API, the protected verifier's reconstruction of the component graph matched the planner's graph and selected the same jobs in 16 of 16 cases. The reconstruction stays off until its activation is decided, so with components configured the verifier requires every job.

## Explaining a plan before trusting it

A dependency-aware plan is only useful if a maintainer can check it. Every plan prints a mode and a reason. `ci-kit explain <path>`, added in 1.7.0, plans a single path as if a pull request changed only it, and reports the components that own it, the chain of edges to each dependent with each edge's kind and source, and the jobs it selects. The documented synopsis:

```bash
ci-kit explain <path> [--ref <rev>] [--branch <name>] [--label <name>]... [--root <dir>] [--config <path>] [--json]
```

It is a simulation at one commit. A real pull request also reads the base's graph, may be planned with the base's config, and can change other files, so it can select more jobs than the explanation shows. The run's own plan and CI result decide what a pull request must run.

## How to reproduce

On the site:

1. Open the [planner simulation](/portfolio/ci-kit#simulation). The default change is `packages/utils/src/format-date.ts`.
2. Step through the propagation and watch it reach the shared UI, then the web app.
3. Add `scripts/seed-demo.sh`. No component owns it, so the plan switches to full and every job runs.

In a repository with ci-kit configured, run the CLI from a pinned release commit, as the README describes, with `explain <path>` and a path you want to check.

## What I'd tell another engineer

- Let the manifests define the graph. Declare only the edges no manifest states, and give each one a kind so a reader knows why it exists.
- Follow dependents, transitively, and bound the walk.
- Treat anything the planner can't read as unknown, and make unknown mean "run more".
- Read the graph from the base as well as the change. The change is written by the person whose jobs it selects.
- Make every plan explain itself.
- Don't claim a saving you haven't measured. The simulation's minutes are invented, and measuring job-minutes before and after adoption on real repositories is still on my list.

[Ali: if you have adopted ci-kit on a polyglot repository other than ci-kit itself, a short note on what the graph looked like would make this section concrete.]
