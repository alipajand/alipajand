---
title: "Designing accessible data visualizations"
date: "2026-12-06"
excerpt: "A chart is inaccessible mostly when its data exists only in the drawing. The rules I build charts to: one source for the drawing, the summary and the table, an explorer shaped like the data, and no series told apart by colour alone."
seoTitle: "Designing accessible data visualizations — Ali Pajand"
seoDescription: "Accessible React and d3 charts: generated summaries, data tables, keyboard explorers per chart shape, a greyscale palette with dashes and markers, and reduced motion."
tags:
  - Accessibility
  - React
  - Frontend Architecture
  - Design systems
draft: true
sources:
  - title: "Data visualization lab"
    url: "https://alipajand.com/playground/visualization"
  - title: "Data visualization lab: how the charts are built"
    url: "https://alipajand.com/playground/visualization#how-the-charts-are-built"
  - title: "Design system lab: contrast checker"
    url: "https://alipajand.com/playground/design-system#a11y-contrast"
  - title: "Emplifi case study: Enterprise Analytics & Performance"
    url: "https://alipajand.com/portfolio/emplifi"
  - title: "WAI-ARIA Authoring Practices Guide"
    url: "https://www.w3.org/WAI/ARIA/apg/"
experiments:
  - label: "How the charts are built"
    href: "/playground/visualization#how-the-charts-are-built"
  - label: "Financial time series"
    href: "/playground/visualization#financial-time-series"
  - label: "Heatmap"
    href: "/playground/visualization#heatmap"
  - label: "Scatter of 250,000 points on a canvas"
    href: "/playground/visualization#canvas-scatter"
---

Most inaccessible charts fail for the same reason: the data exists only in the drawing. The numbers went into an SVG path and nowhere else, so a screen reader gets an unlabelled graphic, a keyboard user gets nothing to focus, and a colour-blind reader gets four lines in four shades they cannot tell apart.

An `aria-label` on the SVG names the picture without giving anyone the data. The fix is architectural: the drawing becomes one of several views of the same data, all generated from one source.

I built the visualization lab on this site to work through that properly: fourteen kinds of chart in React and d3, from a cash-flow series to a canvas of 250,000 points. These are the rules every one of them follows, and why.

## One source for the drawing, the summary and the table

Each chart sits in the same frame: a title, a summary, the legend, the drawing, a short description of the data, and the data as a table.

The summary is not hand-written alt text. It is generated from the same data the chart draws, so the two cannot disagree. For the cash-flow chart it states the range, total income, total expenses and the net, then how many months lost money and which was the weakest. When you change the range, the summary changes with the drawing.

The drawing itself is exposed as one image, named by the chart's title and described by that summary:

```tsx
// From features/playground/visualization/viz/figure.tsx
<svg
  className={styles.svg}
  viewBox={`0 0 ${width} ${height}`}
  role="img"
  aria-labelledby={`${id}-title`}
  aria-describedby={`${id}-summary`}
  focusable="false"
>
  {children}
</svg>
```

Nothing inside the SVG is focusable, and the axes are hidden from assistive technology. Exploring happens in a separate control layered over the plot.

Every chart also has its data as a real table in the page's HTML, behind a disclosure, with buttons to copy it or download it as CSV. For a lot of readers, sighted ones included, the table is the most useful view on the page.

Each chart also states five things about its data: source, units, range, aggregation and limitations. A chart that does not say its figures are simulated, or that expenses are the sum of four categories, is inaccessible in a different way: nobody can tell what it means.

## An explorer shaped like the data

A single "focus each point" pattern works badly for most charts. So each chart gets the keyboard control that fits its shape:

- **A series** (cash flow, stacked area, histogram bins, waterfall steps) is explored with an ARIA slider over the plot. Its value text reads every series at that step. Screen readers announce `aria-valuetext` on each step without a live region, and arrow keys pass through browse mode because a slider is a widget.
- **A matrix** (the heatmap) is an ARIA grid with one tab stop: arrows move between cells, Home and End go to the ends of a row, Ctrl+Home and Ctrl+End to the corners. Each cell reads its value with its day and hour headers. The heatmap is drawn as an HTML table, not SVG, which makes this nearly free.
- **A hierarchy** (the treemap of this site's source, the page tree) is a tree view following the WAI-ARIA tree pattern, and the tree drives the drawing: its open branches are the drawing's.
- **A set of nodes** (the Sankey of open-source contributions, the dependency graph) is a listbox, and the selected node's connections are listed as text.
- **A canvas** of 250,000 points has no elements to focus at all. Arrows pan, plus and minus zoom, 0 resets and Enter reads the point nearest the centre, found with a quadtree. Clusters are named in a readout and summarized in a table, and without JavaScript the server renders a density grid instead.

The brush on the zoomable time series is two sliders whose values are dates, so a range can be set exactly from the keyboard. The brush on the scatter plot is two sliders in kilobytes, and the selection is a table you can copy. A drag gesture is a convenience, never the only way.

## No series told apart by colour alone

The site's chart palette is greyscale, by decision rather than by accident. That forces the question most palettes let you skip: if colour were gone, could you still tell the series apart?

Each of the four categorical greys reaches 3:1 against the page background in both themes, and each series also has its own dash pattern and marker:

```typescript
// From utils/theme/palette.ts
export const CHART_SERIES_STYLES: readonly ChartSeriesStyle[] = [
  { token: "--chart-cat-1", dash: "none", marker: "circle" },
  { token: "--chart-cat-2", dash: "6 3", marker: "square" },
  { token: "--chart-cat-3", dash: "2 3", marker: "triangle" },
  { token: "--chart-cat-4", dash: "8 3 2 3", marker: "diamond" },
];
```

Past four series, the rule is to label lines directly or split into small multiples rather than invent a fifth grey. Areas and bars use the same idea with texture: stacked layers are solid, diagonal, grid and dots, and are labelled at the right edge. In the waterfall, increases are solid, decreases hatched and totals outlined, and every bar carries its signed amount. Candles are hollow when the price rose and filled when it fell, as on paper charts.

A Jest test keeps the JavaScript palette equal to the stylesheet's tokens and recomputes every contrast pairing, failing below 4.5:1 for text and 3:1 for non-text. The contrast numbers on the site are computed from the token values, not eyeballed.

## Honest defaults are part of accessibility

A chart that misleads a sighted reader is not accessible to anyone. The lab exposes the defaults that usually mislead:

- Partial weeks and months at the edge of a range show the mean per recorded day, so they do not read as a drop.
- Days with no record stay empty instead of becoming zero.
- On a log scale, values at or below zero have no logarithm; they are counted and left out, and the chart says so.
- The cash-flow chart fits its vertical scale to the months in view, always from zero.
- Histogram bin counts come from a named rule you can switch between, because the wrong bins can hide a second peak.
- Heatmap shades use equal-width thresholds printed in the legend, and an empty cell says "No data" and is hatched rather than shaded as zero.

## Motion, announcements and forced colours

Changes are announced through one live region once they settle, never on every frame of an animation or drag. With reduced motion, or with motion paused on the site, transitions go straight to the end state and the dependency graph's replay is not offered. In forced colours the charts are drawn with the system's colours, and every control keeps a target of at least 24 by 24 pixels.

## Structure that makes this cheap

None of this works if the chart code is a tangle of DOM manipulation. The lab is layered so that d3 does arithmetic and React owns every element:

- **Models** are plain TypeScript: data generation, d3 scales, layouts and statistics. No React and no DOM, so each is tested on its own.
- **Views** draw a model's output and hold no state, so the server renders every chart's default state and the page reads without JavaScript.
- **Labs** hold state, handle pointer and keyboard, and run transitions. Each is its own chunk, loaded when its chart comes near the viewport.

A test checks the layering itself: d3 may be imported only from the models, and React and the DOM stay out of them. No other page of the site loads d3.

## Where this came from

My earlier chart work was at Emplifi, building data-heavy React and TypeScript dashboards with D3.js on top of shared, accessible components, where the constraint that mattered was rendering cost in embedded mobile webviews. The case study records the component work and the performance work, not a chart-level accessibility pattern.

[Ali: at Emplifi, did the D3 charts themselves have text summaries, table alternatives or keyboard access? If yes, describe the pattern in a sentence or two. If not, say what you would change, or delete this paragraph.]

## How it is verified

Unit tests cover the models: binning, least-squares fits, layouts and the waterfall's closing balance, which must equal the opening balance plus every step. The end-to-end suite checks that the lab reads completely without JavaScript, that a chart's code loads only when it nears the viewport, that the heatmap, the page tree and the point cloud can be explored from the keyboard, that axe finds no violations with every chart loaded in both themes, that nothing animates under reduced motion, and that the charts draw in system colours when colours are forced.

Automated checks are a floor. They catch missing names, broken ARIA and contrast; they cannot tell whether a summary is useful or whether a value text is pleasant to hear forty times. That takes listening to it with a screen reader, and I do not claim that as an audit.

## How to reproduce

Open [/playground/visualization](/playground/visualization) with JavaScript turned off to see the server-rendered charts, summaries and tables. Turn it back on and explore a chart with only the keyboard.

To run the palette and layering checks, then the end-to-end suite for the lab:

```bash
pnpm test utils/theme/__tests__/palette.spec.ts features/playground/visualization
pnpm build:e2e
pnpm test:e2e e2e/visualization.e2e.ts
```

## What I would tell another engineer

1. Generate the summary and the table from the same data as the drawing.
2. Make the drawing one named image and put exploration in a real control.
3. Pick the control from the data's shape: slider, grid, tree or listbox.
4. Assume colour is gone, then check that every series still differs.
5. Print the defaults that could mislead, and let people change them.
