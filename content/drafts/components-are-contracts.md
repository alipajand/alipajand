---
title: "Components are contracts, not just UI"
date: "2026-12-06"
excerpt: "A component shared by several product surfaces is an interface other engineers build on. What belongs in that contract, how I keep its documentation from drifting, and where reuse should stop."
seoTitle: "Components are contracts, not just UI — Ali Pajand"
seoDescription: "Designing React components shared across product surfaces: states in the API, accessibility as behaviour, typed docs, compiled examples and CI gates."
tags:
  - Design systems
  - React
  - TypeScript
  - Frontend Architecture
  - Accessibility
draft: true
sources:
  - title: "AlwaysGeeky Games case study: Shared Frontend Architecture"
    url: "https://alipajand.com/portfolio/alwaysgeeky"
  - title: "Emplifi case study: Enterprise Analytics & Performance"
    url: "https://alipajand.com/portfolio/emplifi"
  - title: "ControlTech case study: Startup Studio Frontend Delivery"
    url: "https://alipajand.com/portfolio/controltech"
  - title: "Design systems that stick"
    url: "https://alipajand.com/writing/design-systems-that-stick"
  - title: "How I structure a frontend that owns almost no truth"
    url: "https://alipajand.com/writing/how-i-structure-a-frontend-that-owns-almost-no-truth"
  - title: "Design system lab"
    url: "https://alipajand.com/playground/design-system"
  - title: "Frontend architecture lab: Seven APIs for one accordion"
    url: "https://alipajand.com/playground/architecture#component-patterns"
  - title: "WAI-ARIA Authoring Practices Guide"
    url: "https://www.w3.org/WAI/ARIA/apg/"
experiments:
  - label: "Component workbench"
    href: "/playground/design-system#workbench"
  - label: "Seven APIs for one accordion"
    href: "/playground/architecture#component-patterns"
  - label: "Validation errors"
    href: "/playground/design-system#a11y-validation"
---

A component used by one screen is UI. The same component used by four product surfaces is an interface. Other engineers now depend on what it accepts, which states it covers, how it behaves for a keyboard or a screen reader, and what it refuses to do. Anything left implicit gets filled in by each consumer, separately, and the four answers drift apart.

At AlwaysGeeky Games I owned the React and TypeScript component library under four surfaces: marketplace, authentication, product and account, all in Next.js and documented in Storybook. The problem statement in that case study is the one I keep returning to: the same empty state gets invented four times, accessibility is handled well in one surface and forgotten in the others, and nobody notices until the library and the products disagree.

The same shape showed up in different clothes elsewhere. At Emplifi the dashboard modules were assembled from shared, accessible components with usage documentation, so other engineers could use them without asking. At ControlTech, across several early-stage products, the reusable frontend patterns were what carried from one product to the next. This site has a small version of the same discipline that I can show in full, and I use it below because the code is public.

## What the contract contains

When I review a shared component, I read it as five commitments, not as a prop list:

1. **Inputs.** The props and the exact values each one accepts.
2. **States.** Which of loading, disabled, empty, error and recovery the component owns, and which it leaves to the caller.
3. **Behaviour nobody sees in a screenshot.** The keyboard model, where focus goes, what the accessible name is, what gets announced.
4. **Defaults.** What happens when the caller says nothing, which is most of the time.
5. **Refusals.** What the component will not do, and the explicit escape hatch when a product really is different.

The site's `Button` is a small example of all five. It defaults to `type="button"`, so it never submits a form by accident. A disabled or loading button stays in the tab order with `aria-disabled`, and clicks are ignored in code, so a keyboard or screen reader user can still find it and read its label. Loading adds `aria-busy` and appends a loading label to the accessible name. None of these is clever. Each is a decision that, without the component, every screen would make on its own and make differently.

The form fields go further. `label` is a required prop and becomes the control's accessible name, so the type system will not let anyone render an unnamed field. The hint is linked with `aria-describedby`; an error sets `aria-invalid` and is read after the hint. That ordering is part of the contract, not a styling detail.

## Defaults are the API most people use

Most call sites pass two or three props. That makes the defaults the most-used part of any shared component, and the part that deserves the most argument.

A default should be the choice that is safe when the caller has not thought about the question. `type="button"` is safe; `type="submit"` is a bug waiting for the first button placed inside a form. A focusable disabled state is safe; a native `disabled` that silently removes the control from the tab order is a choice the caller should make on purpose.

## States belong in the API

The AlwaysGeeky decision was to treat component APIs as the contract and Storybook as the place that contract is written down, rather than as documentation produced after the components ship. The reasoning in the case study is simple: if a component's states and escape hatches are not explicit, each surface fills the gaps differently.

In practice that means a list or table component accepts what to show when it is empty, and a panel for failures knows whether it is replacing content after an action. On this site, `DataTable` takes an `empty` slot, and `ErrorState` has an `announce` option that uses `role="alert"` only for errors that replace content after something the user did. Those are small APIs. They exist because the alternative is every product screen writing its own empty table.

I wrote about the same idea from the data side in [How I structure a frontend that owns almost no truth](/writing/how-i-structure-a-frontend-that-owns-almost-no-truth): a prop that says a figure is partial makes the honest rendering the shortest one.

[Ali: one AlwaysGeeky component whose API gained a state because a surface needed it. Which component, which state, and what were the surfaces doing before it existed?]

## Keeping the documentation honest

Documentation that can drift from the code eventually does. At AlwaysGeeky the answer was Storybook conventions plus CI gates. On this site I went one step further, because the docs and the components live in the same repository and the same type system.

Each component's description is typed against its real props. A prop's control is derived from its type:

```typescript
// From data/designSystem/types.ts
export type ControlFor<V> = [V] extends [boolean]
  ? BooleanControl
  : [V] extends [number]
    ? NumberControl
    : [V] extends [string]
      ? string extends V
        ? TextControl
        : SelectControl<V> | TextControl
      : string extends V
        ? TextControl
        : never;
```

A union of string literals can only be offered as a select of those literals, so documenting a `variant` the component does not accept is a compile error, not a stale page.

The usage code the workbench shows is generated, and a Jest test compiles it with the TypeScript compiler against the real components: every component in its starting state, each control moved on its own, and every option together. If a prop is renamed or an option removed, the test fails before the docs can describe an API that no longer exists.

That test proves the examples type-check. It does not prove behaviour. Behaviour is covered elsewhere: every page runs through axe in Playwright in both themes, and a keyboard walk checks that focus is visible and lands where it should. The lab is explicit that those checks catch a subset of problems and do not prove WCAG conformance, and it lists what has not been checked yet: only some components have forced-colours rules so far. A contract should say where it stops.

## Gates instead of reviewer memory

Review attention was the scarcest resource on the AlwaysGeeky team, so the design-system baseline went behind CI gates rather than depending on reviewers to remember it. The same lint, type and test commands ran in the editor through MCP tooling, so assisted changes met the checks before review. Review time then went to design decisions instead of lint-level drift.

The trade-off is real and the case study says so: gates add friction on individual screens, and a gate that fires too often gets routed around. A gate is part of the contract only if engineers trust it.

## Choosing the shape of the API

The [component API experiment](/playground/architecture#component-patterns) builds one accordion seven ways: monolithic, composition, compound, controlled, uncontrolled, headless and hook. The markup and keyboard behaviour are the same; what changes is who owns the open state and how much markup the caller decides.

My rule from that comparison: start with the simplest shape that covers the real call sites. A monolithic component is fine until the third boolean prop. Compound components and hooks earn their weight when a library has many consumers who arrange the parts differently. And controlled versus uncontrolled is not a choice to make for the caller; good primitives accept both, the way native inputs take `value` and `defaultValue`.

## Where reuse stops

A shared library should own behaviour that is stable and accessible: focus, keyboard models, field wiring, table semantics. It should not own domain rules. A combobox is shared; the selector that decides which scenarios a user may pick belongs to the product that owns those rules. [Design systems that stick](/writing/design-systems-that-stick) covers the contribution criteria I use: reused across product areas, a stable contract, and accessible behaviour that can be defined clearly.

The design-system lab has a "Not built yet" list for the same reason. A command palette is on it because no page needs one yet. A shared component with no consumer is a guess about a contract, and guesses are expensive to deprecate.

## What it costs

Codifying a pattern is slower than writing the screen in front of you, and every shared component adds maintenance weight. Across four surfaces, every API change multiplies.

[Ali: how did breaking changes to the library reach the four surfaces at AlwaysGeeky? Versioned package, coordinated pull requests, codemods? And was there a change you would ship differently now?]

## The questions I ask of a shared component

1. Which states does it own, and is each one visible in its props?
2. What does it do when the caller passes nothing but the required props?
3. Can it be rendered without an accessible name?
4. Is the documentation checked against the code, or only near it?
5. Which part of this is a domain rule pretending to be reusable?

If a surface keeps bypassing a component, the bypass is usually describing a missing clause in the contract. I would rather read it that way than ask for more compliance.
