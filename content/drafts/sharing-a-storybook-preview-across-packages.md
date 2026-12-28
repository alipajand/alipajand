---
title: "Sharing a Storybook preview across packages"
date: "2026-12-06"
excerpt: "Storybook reads your preview configuration twice: once by analyzing the source and once by running it. Two Storybook pull requests where shared or inherited configuration fell between those two readers, and how each fix stays inside one of them."
seoTitle: "Sharing a Storybook preview across packages — Ali Pajand"
seoDescription: "Why a definePreview re-exported from a shared package was dropped by Builder Vite, how the fix works, and what static analysis means for Storybook config."
tags:
  - Design systems
  - Open Source
  - Tooling
  - Testing
draft: true
sources:
  - title: "storybookjs/storybook#38048 — Builder Vite: Keep a definePreview re-exported from a shared module"
    url: "https://github.com/storybookjs/storybook/pull/38048"
  - title: "storybookjs/storybook#38034 — the issue the fix closes"
    url: "https://github.com/storybookjs/storybook/issues/38034"
  - title: "storybookjs/storybook#37842 — CSF: Let a project or addon set default tags for story.test() children"
    url: "https://github.com/storybookjs/storybook/pull/37842"
  - title: "storybookjs/storybook#37153 — related Builder Vite work the test helper was adapted from"
    url: "https://github.com/storybookjs/storybook/pull/37153"
contributions:
  - "storybookjs/storybook#38048"
  - "storybookjs/storybook#37842"
---

A design system that spans several apps wants one Storybook setup: the same globals, backgrounds, decorators and parameters everywhere. With CSF 4 the natural way to share that is a package that exports a `definePreview()` result, and an app whose `.storybook/preview.ts` is one line:

```typescript
export { default } from "@your-scope/shared/preview";
```

With Builder Vite, that line lost the configuration. In the reproduction for issue #38034, a static build of the re-exporting app had background globals of `{ grid: false }` and none of the configured background options. The shared package said the default was red.

I opened [storybookjs/storybook#38048](https://github.com/storybookjs/storybook/pull/38048) to fix it. It touches the same property of Storybook as an earlier pull request of mine, so this post covers both.

[Ali: what led you to #38034? A shared preview in your own setup, or the issue tracker?]

## Two readers of one file

Storybook reads `.storybook/preview` in two different ways.

**Statically.** Before anything runs, tooling analyzes the source of the preview file to decide things: which code-generation path to use, which tags to put in `index.json`.

**At runtime.** The generated code imports the preview module and composes its annotations with those from presets and addons.

Most of the time both readers agree, because the preview file contains its configuration directly. Shared configuration breaks that. When the file only re-exports something from another package, the static reader sees an export statement, and only the runtime reader sees the configuration.

## What went wrong in Builder Vite

Builder Vite uses static analysis of the app's preview file to choose the CSF 4 code-generation path. That analysis recognizes a direct `definePreview` import. It does not recognize `export { default } from 'shared/preview'`, or importing the shared result and re-exporting it.

So a re-exporting app falls into the legacy generated path. That path treats whatever the preview module exports as ordinary annotations and passes it to `composeConfigs`. But a `definePreview()` result is not ordinary annotations. It is a `Preview` wrapper, and the real `initialGlobals`, `parameters` and `decorators` are nested under `composed`. Composing the wrapper as if it were annotations finds none of them, and they are dropped.

## The fix stays on the runtime side

The legacy path has already imported the app's preview module by the time it composes anything. So the pull request checks what it actually loaded:

```typescript
// Simplified illustration of the legacy path after the change, not the exact source
const preview = previewModule.default;
return preview?._tag === "Preview" ? preview.composed : composeConfigs(configs);
```

If the default export is a `Preview` wrapper, the generated code returns its composed annotations. Otherwise it keeps the existing `composeConfigs` behavior. The direct CSF 4 path is unchanged.

Just as important is what the change does not do. It adds no extra runtime module import, no evaluation of source, and no change to the static analysis. Other code that calls `isCsfFactoryPreview` keeps its current meaning.

The other place to fix this is the static analysis: teach it to follow re-exports across packages. That would put the CSF 4 path in reach for shared previews, but it means the analyzer has to resolve another package's module, and every consumer of that analysis inherits the new behavior. Checking the value the legacy path already holds is narrower, and it fixes both re-export forms without changing what anyone else's analysis returns.

[Ali: confirm this is why you did not extend the static analysis, or replace it with your actual reasoning.]

## Tests that run the generated code

A code generator is easy to test badly, by snapshotting the string it produces. A snapshot shows the code changed; it cannot show the code works.

The new tests in `codegen-project-annotations.test.ts` run the real generator and then execute the module it produces, through a test-only Vite virtual-module helper. The fixtures cover a direct `definePreview`, the two re-export forms, a legacy CSF 3 preview, and composition with presets and addons.

On unchanged `next`, the two re-export cases fail and the direct CSF 4 and CSF 3 cases pass. On the branch, all four pass. That before-and-after split is what shows the tests detect this bug and do not depend on anything else changing.

The helper was adapted from #37153, another Builder Vite pull request by Kasper Peulen, and the pull request credits it. Whichever merges second may need to reconcile the two helpers.

The validation the pull request reports:

- related suites (builder-vite, builder-webpack5, addon-vitest, csf, csf-tools, preview-api): 101 files, 2,489 tests passed, 4 skipped;
- Builder Vite type check, lint and formatting passed;
- the reproduction's static build: `{ grid: false }` before the fix, `{ value: 'red' }` with all three background options after;
- the reproduction's dev server rendered the red background, and edits to the shared package reached the project annotations without a page reload.

Browser-mode `storybook-ui` tests were not run, because Playwright's Chromium was not installed locally. During manual dev testing the backgrounds decorator occasionally missed a repaint. The same thing happened with the reporter's workaround, which uses a direct `definePreview`, outside the code this change touches, so the pull request records it and does not claim to fix it.

The pull request merged on December 28, 2026 and shipped in Storybook v11.1.2 the same day.

## The same split, from the other side

A few days earlier I had opened [storybookjs/storybook#37842](https://github.com/storybookjs/storybook/pull/37842), which runs into the two readers from the opposite direction.

A `story.test()` child inherits all of its story's tags. So a project that wants `!snapshot` on every test cannot get it from project-level tags: the project's tags come before the inherited story tags, and the inherited `snapshot` wins. The only option was tagging every test.

The pull request adds a `testTags` annotation, set in `definePreview` or `definePreviewAddon`, that gives every `story.test()` child default tags. They are inserted after the inherited story tags and before the built-in `test-fn` and `!autodocs`, and a test's own tags still win. That order means `testTags` cannot remove `test-fn`, which the renderer and addons use to tell a test from a story.

The limit is the static reader again. `StoryIndexGenerator` parses only `tags` from `preview.ts`, so `testTags` change the tags a test has at runtime but not the tags in `index.json`. Making them static would mean changing `IndexInput`, which is part of the public indexer contract. Addon `testTags` could never be static anyway, because the indexer never loads addons, the same gap addon `tags` already have.

I did not want to change a public contract without maintainer agreement, so the pull request documents the difference and leaves static-index support as an open question. It was closed without merging on December 14, 2026: an addon-level solution covered the need, and the maintainers want to settle the API in #37790 first.

## What I would tell a team sharing Storybook config

1. **Know which reader consumes each setting.** If a value is read statically, it has to be visible in the file the analyzer reads. If it is read at runtime, sharing it through a package is fine.
2. **Test the shared form, not only the direct one.** A re-export is a different program to a static analyzer, even when it is identical at runtime.
3. **Check both the dev server and a static build.** They use different paths, and a configuration can survive one and not the other.
4. **Execute generated code in tests** instead of snapshotting its text.
5. **Write down where runtime and index disagree**, so tools that read `index.json` are not surprised.

At [AlwaysGeeky Games](/portfolio/alwaysgeeky) I owned a shared React and TypeScript component library across four product surfaces, with its conventions documented in Storybook. [Ali: did that setup share one preview configuration across packages, and did either of these problems come up? If not, cut this paragraph.]

## How to reproduce

The manual steps from #38048:

1. Set up a Storybook 11 project with a shared package exporting `definePreview({ initialGlobals: { backgrounds: { value: 'red' } }, parameters: { backgrounds: { options: { red: { name: 'Red', value: 'red' } } } } })`.
2. In the app's `.storybook/preview.ts`, use `export { default } from '@your-scope/shared/preview'`, or import the default and re-export it.
3. Start the Vite-based dev server and confirm the background defaults to red and the configured backgrounds are selectable.
4. Run `storybook build`, serve the output, and confirm the same annotations are there.
5. Replace the re-export with a direct `definePreview` call and confirm nothing changes.
6. Check a conventional CSF 3 preview still composes its project and preset annotations.

For `testTags`, #37842 starts from a sandbox:

```bash
yarn task sandbox --template react-vite/default-ts --start-from auto
```

Then add `testTags: ['!some-tag']` to `definePreview(...)` in the sandbox's `.storybook/preview.ts`, and follow the test cases in the pull request description.
