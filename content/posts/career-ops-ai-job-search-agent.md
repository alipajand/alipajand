---
title: "career-ops: an AI job search agent that leaves Submit to you"
date: "2026-11-29"
updated: "2026-11-30"
excerpt: "What career-ops is, why its human-in-the-loop design matters, how to use it in a real search, and the work I do on it as a member of the career-ops-hq organization."
seoTitle: "career-ops: an open-source AI job search agent — Ali Pajand"
seoDescription: "An introduction to career-ops, the open-source AI job search agent: what it does, what it refuses to do, how to use it day to day, and my contributions as an organization member."
tags:
  - AI
  - Open Source
  - Product engineering
---

Most AI tools in hiring point one way: they help companies filter candidates. [career-ops](https://github.com/career-ops-hq/career-ops)
points the other way. It is an open-source job search agent that runs on your machine, scores each role against your CV
before you spend an evening on it, and drafts the materials for the ones worth applying to. It is designed never to
submit an application: you press Submit.

I am a member of the [career-ops-hq](https://github.com/career-ops-hq) organization and contribute to the project
through reviewed pull requests. This post covers what the tool does, why its design is worth studying, how I would use
it in a real search, and what I have worked on.

<figure>
  <video controls muted loop playsinline preload="none" width="800" height="520" poster="/writing/career-ops-demo-poster.webp" aria-label="career-ops demo: the terminal dashboard lists scored job listings, grouped by status, then opens the full evaluation report for one role">
    <source src="/writing/career-ops-demo.mp4" type="video/mp4" />
    <a href="https://github.com/career-ops-hq/career-ops/blob/main/docs/demo.gif">Watch the career-ops demo on GitHub</a>
  </video>
  <figcaption>The career-ops creator's own search in the terminal dashboard, with the UI in Spanish: listings scored out of 5 and grouped by status, then a full evaluation report for one role. The 15-second clip is converted from the project's <a href="https://github.com/career-ops-hq/career-ops/blob/main/docs/demo.gif">demo GIF</a>, copyright 2026 Santiago Fernández de Valderrama, under the <a href="/writing/career-ops-demo-LICENSE.txt">MIT license</a>, and plays only when you start it.</figcaption>
</figure>

## What career-ops is

career-ops is a set of modes, scripts, and instructions that your AI coding CLI runs. It works in Claude Code, Codex,
OpenCode, Gemini and Antigravity, Qwen, Grok, Pi, Cursor, and others, because every CLI routes through the same
skill file and the same mode definitions. There is no hosted service. Your CV, reports, and tracker are files in a
folder you own, and the CV goes only to the model provider you chose.

The everyday loop is short: paste a job URL or a job description. career-ops then:

- checks that a linked posting is still live before you write a word;
- scores the role against your CV in a structured evaluation: role summary, requirement-by-requirement match, level
  strategy, compensation research, personalization, interview stories, and a posting-legitimacy check;
- writes the evaluation to a Markdown report;
- tailors an ATS-readable CV, a PDF by default, from your real experience;
- adds a row to your application tracker.

Around that loop sit modes you ask for by name: `scan` to check configured company boards for new postings, `pipeline`
to work through the inbox, `apply` to fill an application form with you field by field, `tracker` to see where every
application stands, and `followup` for applications that are due a nudge. The terminal dashboard in the clip above
browses the whole pipeline, and an experimental web UI reads the same files.

## What it refuses to do

The most interesting part of career-ops is its list of things it will not do:

- **It is built not to submit an application.** The apply flow drafts every field and is instructed to stop before Submit.
- **It will not send email.** There is no mail transport in the codebase. Outreach is drafted, not sent.
- **It will not phone home.** No telemetry and no project backend.
- **It will not push you toward weak fits.** Below 4.0 out of 5 it tells you not to apply. You can override it, and
  it says so.
- **It must not invent experience.** The tailored CV may rephrase your history, but PDF generation can block numbers,
  employers, education, certifications, awards, and tool names such as Kubernetes or Python 3.11 that none of your
  sources contain, unless you explicitly skip the check. Some findings, such as a reworded job title, only raise a
  warning, and lowercase skills wording is not checked, so read the skills section yourself.

Some of these limits live in code: the script that prepares an application never sends anything, and there is no mail
transport to send with. Others are instructions to the agent. In the live `apply` mode, the agent drives the browser
and stopping before Submit is part of the mode's prompt, so the project's own disclaimer reminds you that models can
behave unpredictably and that you should review what it fills. Either way, it is the boundary I argue for in AI product
work generally: [the model can evaluate and draft, and a person decides](/writing/how-i-use-ai-in-my-frontend-engineering-workflow).
A job application is a high-stakes, irreversible action with your name on it. An agent that applies on your behalf
optimizes for volume. One that stops at Submit optimizes for fit.

## Why it is useful

**It filters before you write.** The expensive part of a search is the cover letter and the tailored CV for a role
that was never a fit, or that closed last month. A liveness check and a structured score move that judgment to the
start.

**The reasoning is readable.** The evaluation is a report you can read, disagree with, and edit. A score of 4.2
comes with the requirements it matched, the gaps it found, and how it weighted each one, so you can see when it is
wrong.

**Your data stays yours.** Everything lives in plain files on your machine. You can back them up, read them in any
editor, and stop using the tool without an export step.

**It is not tied to one vendor.** Any supported CLI runs the same modes, and the project documents how to run on
free and local models when cost matters.

**It adapts by conversation.** Archetypes, scoring weights, target companies, and even the mode files are edited by
asking your CLI, because it reads the same files it uses.

## How to use it in a real search

Start with the project's quick start:

```bash
npx @santifer/career-ops init
cd career-ops
claude   # or codex, opencode, qwen, agy, grok
```

On first launch it asks for your CV, the roles you want, and the ones you refuse, all in chat. Treat the first few
evaluations as a new recruiter's first week: when a score is wrong, tell it why. The output improves when your profile
says what you will not do, not just what you can do.

A realistic working week looks like this:

1. **Collect.** Run `scan` across the company boards you care about, add postings you find elsewhere, and save the
   maybes without evaluating them yet.
2. **Triage.** Work through the inbox with `pipeline`. Read the report for anything above your bar and skim the
   reasons for anything below it. Those reasons are where you correct the profile.
3. **Apply to fewer roles, better.** For the roles that pass, read the tailored CV line by line before you send it.
   The fact check catches invented numbers; it cannot judge every rewording. Use `apply` to fill the form with you,
   then submit it yourself.
4. **Track and follow up.** The tracker shows where everything stands, and `followup` tells you which applications are
   due a nudge, with a draft you can edit.

Two practical notes. If you pay for a Claude subscription, check that `ANTHROPIC_API_KEY` is not set in your shell,
because an API key takes precedence over your login and bills per token. And keep the generated reports: after a run
of rejections, they are the evidence for which skill gap or which kind of role keeps coming up.

## My role as a member

The project was created by [Santiago Fernández de Valderrama](https://santifer.io) and is maintained in the open with
a large contributor base. As a member of career-ops-hq, I contribute the way an outside engineer should in a codebase
they do not own: narrow pull requests, tests that prove what stays unchanged, and descriptions that state what I
checked and what I could not.

Merged so far:

- [**#7611**](https://github.com/career-ops-hq/career-ops/pull/7611) adds optional `department` and `team` fields to
  a job, read from the dedicated fields six job-board providers already return: Ashby, Lever, Greenhouse, Workable,
  SmartRecruiters, and Recruitee. Nothing is inferred from titles or descriptions, a missing value leaves the key
  absent, and the tests compare every existing field with and without the new ones.
- [**#7610**](https://github.com/career-ops-hq/career-ops/pull/7610) adds a browser regression suite for a reported
  reload when opening a running worker during an evaluation. I could not reproduce the report on current `main`
  across dev and production builds and several browsers, so the pull request pins the expected behavior, records what
  I tested, and changes no product code.
- [**#7922**](https://github.com/career-ops-hq/career-ops/pull/7922) documents headless worker commands for two more
  agent CLIs, with each one's write restrictions next to the permission rule they depend on.
- [**#8041**](https://github.com/career-ops-hq/career-ops/pull/8041) adds Kimi Code CLI support to the web UI. It
  replaces an approved pull request that closed when my fork was recreated, fixes a Windows-only test assertion, and
  keeps the original contributor's commits and authorship.
- [**#8037**](https://github.com/career-ops-hq/career-ops/pull/8037) lets you add a job by pasting its description.
  The text is archived locally and cited from the pipeline, so an evaluation reads the saved copy and never fetches
  it. It builds on [an earlier community pull request](https://github.com/career-ops-hq/career-ops/pull/3770), whose
  commit keeps its original author.

In review as of November 30, 2026:

- [**#8038**](https://github.com/career-ops-hq/career-ops/pull/8038) reads a PDF, DOCX, Markdown, or text file into
  that same Paste text box. The upload route only reads and answers: the text reaches the archive, tracker, or an
  evaluation only after you have seen it. It treats every upload as hostile, and carries the same contributor's file
  reader as its own commit.

I am also working on other open issues in the project.

## What the work reinforces

Three ideas from my own work show up here in a different domain.

**Read data from the source's own fields.** A department guessed from a job title looks right until it is wrong, and
then nobody can tell. Leaving a field absent is more honest than filling it with an inference.

**Async states deserve tests, even when the bug does not reproduce.** An evaluation runs for minutes in a background
worker. Navigation while it streams is exactly where interfaces lose work, so the expected behavior should be pinned
whether or not today's build is broken.

**Human review belongs in the product.** career-ops enforces the no-submit rule in code where it can, and where the
rule depends on a model following instructions, it says so and asks you to review the result. Being clear about which
is which is part of what makes the boundary trustworthy.

If you are in a search, career-ops is worth an evening to set up. If you build AI products, its list of what it
refuses to do is worth reading on its own. More of my open-source work, including a
[Storybook pull request](https://github.com/storybookjs/storybook/pull/37842) in review, is on the
[open source page](/open-source).
