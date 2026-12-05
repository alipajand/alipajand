# Pajand Hairline

The visual system behind the redesigned pages of alipajand.com. Everything sits on near-black ink inside a hairline frame. A single light bone band carries the diagrams. Display type is wide Archivo in uppercase. Ambient motion follows the reader's scroll, never a timer. Dark is the reference theme; a light theme inverts the same roles for visitors who ask for it.

Source of truth for tokens: `app/globals.css`, mirrored for JavaScript in `utils/theme/palette.ts` and `utils/motion/tokens.ts` (Jest fails if they drift) and summarised in `tokens.json`. The page kit lives in `docs/design/kit` (base.css, diagrams.css, case.src.html). The built pages live in `docs/design/pages`. Content always comes from the site's own data (`data/*.ts`, `content/posts`), so a page is a layout over real text, never a mock.

## Content fundamentals

- Write like a senior engineer explaining a decision to another engineer: specific nouns, short sentences, no adjectives doing the work of evidence.
- Keep the site's text word for word. A redesign changes layout, never claims, dates, links or numbers.
- No invented metrics, customers, team sizes or outcomes. Lines carrying 80% or 90% figures are left off these pages.
- Labels are bracketed mono indexes, `[ 05 ]`, and they only number things that really are a sequence: case sections, flow steps, article headings.
- Headlines are uppercase display type. Body copy stays sentence case.

## Visual foundations

### Colour

Colour tokens are roles, not hues. `ink` is the ground and `line` is the text. `rule` draws every hairline. `bone` is the one light surface: the band behind a flow diagram or the stack ticker, always full-bleed. Text on bone is `ink`, with `mute-ink` for labels. `mute` is the only secondary text colour on ink.

The lit state is an inversion, not a colour. An active rail chip, a hovered link row or the layer the reader has reached turns `line` with `ink` text. There is no accent hue and no semantic colour.

Five supporting tokens cover what the eight roles could not: `placeholder` (form hints), `code` (code block text on `ink-2`), `band-dim` (dimmed rows on the bone band), `media` (letterbox behind loading screenshots) and `backdrop` (dialogs).

| Token | Dark (reference) | Light | Pairing checked | Dark | Light |
| --- | --- | --- | --- | --- | --- |
| `ink` | #0f0f0e | #f3f3ee | `line` on `ink` | 16.2:1 | 16.6:1 |
| `ink-2` | #1b1b19 | #e6e6e0 | `line` on `ink-2` | 14.6:1 | 14.7:1 |
| `line` | #ecece6 | #141413 | `mute` on `ink` | 7.6:1 | 7.4:1 |
| `bone` | #d8d8d3 | #262624 | `mute` on `ink-2` | 6.8:1 | 6.6:1 |
| `bone-2` | #c9c9c3 | #3b3b38 | `ink` on `bone` | 13.4:1 | 13.6:1 |
| `mute` | #a3a39c | #4f4f4a | `ink` on `bone-2` | 11.5:1 | 10.1:1 |
| `mute-ink` | #4b4b46 | #a9a9a2 | `mute-ink` on `bone` | 6.1:1 | 6.4:1 |
| `rule` | #5b5b56 | #8e8e88 | `mute-ink` on `line` | 7.4:1 | 7.8:1 |
| `placeholder` | #6f6f69 | #74746d | `code` on `ink-2` | 11.0:1 | 11.3:1 |
| `code` | #cfcfc8 | #2b2b28 | `band-dim` on `bone` | 4.6:1 | 4.7:1 |
| `band-dim` | #5d5d58 | #8f8f89 | `placeholder` on `ink` (3:1 target) | 3.8:1 | 4.2:1 |
| `media` | #151515 | #dcdcd6 | `rule` on `ink` (decorative) | 2.8:1 | 3.0:1 |

`utils/theme/__tests__/palette.spec.ts` recomputes every pairing and fails below 4.5:1 for text or 3:1 for non-text.

### Themes

- Three choices: Light, Dark and System. System is the default and follows `prefers-color-scheme`.
- Every colour token is `light-dark(light, dark)`. `color-scheme` on `:root` picks the side: `light dark` by default, pinned by `data-theme` once a theme is chosen. Browsers without `light-dark()` get the dark palette.
- An inline script in `<head>` (`THEME_SCRIPT` in `utils/theme/themeConfig.ts`) reads the stored choice and sets `data-theme` and `data-theme-preference` before the body is parsed, so there is no flash of the wrong theme. Without JavaScript, `color-scheme: light dark` follows the system.
- The switch (`ThemeSwitch`) sits at the end of the header; on phones it appears inside the open menu, and without JavaScript it is hidden. The choice is stored in `localStorage` under `theme`; System removes the key. Other tabs and back/forward restores pick it up.
- Canvas scenes read `canvasPalette(theme)` from `useMotion`'s context, which re-runs their setup when the theme changes.
- Transitions are suspended for the two frames that switch the theme (`data-theme-switching`), so hover colours don't smear across the change.
- Open Graph images stay dark: they are social cards, not page chrome.

### Charts

Grey only, by owner decision. `--chart-cat-1..4` each reach 3:1 against the ground in both themes, and each series pairs its colour with its own dash pattern and marker (`chartSeriesStyle(i)` in `utils/theme/palette.ts`), so colour never carries a series alone. Past four series, label lines directly or use small multiples. `--chart-seq-1..7` is a ramp from the ground to the text colour for ordered values. Grid lines use `rule`, axis labels `mute`.

### Type

- **Display** (`--font-display`, Archivo at font-stretch 118–125%, weight 800, uppercase): the page word, section heads, card titles. Tight leading, .82 to 1.
- **Text** (`--font-sans`, Archivo at normal width): lead paragraphs, article prose, list items, captions.
- **Labels** (`--font-mono`, Geist Mono, 12px, letter-spacing .08em, uppercase): indexes, breadcrumbs, terms, dates.

Each size is a custom property in `:root`: `--text-display`, `--text-page-head`, `--text-section`, `--text-card`, `--text-lead`, `--text-article`, `--text-body`, `--text-caption`, `--text-label` and `--text-code`, with `--leading-*` and `--tracking-*` beside them.

**Code** is Geist Mono at `--text-code` (14px) and `--leading-code` (1.6) in `code` on `ink-2`.

Display sizes are fluid, in container units (`cqi`) of the shell or `clamp()`. The token values are the 1440px desktop sizes. Titles never leave the page. `kit/fit.js` runs on every page and shrinks any title whose longest word would overflow its box: the display word, section heads, card titles and flow steps.

### Layout

- `.frame` holds the 16px safe-area gutter, and `.shell` is the bordered column inside it (`container-type: inline-size`).
- Pages are stacks of full-width rows separated by 1px `rule` lines. Inside a row, cells split with vertical hairlines, typically 4/8 or 5/7 columns. Everything collapses to one column below 760px.
- A bone band breaks out of the shell to both screen edges, with negative margins equal to the gutter. It stays inside the sticky container so a chapter rail keeps working over it.
- No radius except chips, and no shadows. Separation always comes from hairlines.
- Spacing steps: `--space-1..5` (6, 12, 16, 24, 34px). Breakpoints: narrow 420, menu 520, stack 760, split 960, nav 1180px.
- Elevation is a surface step (`--surface-0` = `ink`, `--surface-1` = `ink-2`) and a hairline, never a shadow. Stacking: `--z-raised`, `--z-sticky`, `--z-skip`, `--z-overlay`. Dialogs use the native top layer.
- Focus: a `--focus-width` (2px) outline in `--color-focus` (`line`) at `--focus-offset` (3px).

### Imagery

Screenshots sit in a hairline window with a mono title bar (three ring dots, the product host, the caption lead). Each opens full size in a dialog. On case studies the hero screenshot starts tilted back and flattens as the page scrolls. Images are always optional support. Every page reads complete without them.

## Motion

Ambient motion is tied to scroll position or velocity:

- Tickers speed up with scroll velocity and reverse when scrolling up.
- The display word's two halves start apart, close as the page scrolls, and the spark between them rotates.
- The nav carries a 2px progress line, and the chapter rail and article contents carry their own.
- Diagrams light one layer or one flow step at a time as they cross the screen. Passed steps keep a check.
- The chevron row under a band fills in as it scrolls into view.

Interface motion (route changes, dialogs, disclosures, feedback) runs on fixed tokens. They live in `app/globals.css` and are mirrored in `utils/motion/tokens.ts`:

| Token | Value | Range | Use |
| --- | --- | --- | --- |
| `--duration-instant` | 100ms | 80–120 | Press feedback, focus, toggles |
| `--duration-micro` | 150ms | 120–180 | Hover colour, chips, link feedback, route fade-out |
| `--duration-component` | 250ms | 180–280 | Disclosures, dialogs, nav indicator, route fade-in |
| `--duration-layout` | 400ms | 280–450 | Size changes, drawers, route movement |
| `--duration-editorial` | 600ms | 450–700 | Case-study headings, image reveals, section entrances |
| `--duration-viz` | 900ms | 700–1200 | Sequenced chart transitions |

Easings: `--ease-hairline` (scroll-linked lit states), `--ease-standard` (general), `--ease-enter` (arrivals) and `--ease-exit` (departures). `--motion-shift` (12px) is the distance a rising element travels; `--stagger-step` (60ms) separates siblings, capped at eight. There are no springs: nothing on the site hands over velocity from a gesture.

Primitives:

- **Route transitions**: `RouteTransition` wraps page content in React's `<ViewTransition>`. The old page fades out over `micro` and the new one fades and rises over `layout`. Browsers without the View Transitions API swap pages instantly. No motion library is used.
- **Reveals**: `Reveal` with `kind` `enter` (once on load), `rise`, `heading` or `image` (scroll-driven CSS, `animation-timeline: view()`), and `index` for stagger. CSS only, server-rendered, and visible without JavaScript or scroll-driven animation support.
- **Dialogs and drawers**: `Dialog` enters with `@starting-style` and leaves faster on `exit`.
- **Disclosure**: `<details>` content opens with `interpolate-size` where supported and snaps open elsewhere.
- **Feedback**: buttons scale to .98 on press over `instant`.
- **JavaScript tweens**: `tween()` in `utils/motion/tween.ts` runs on the shared frame loop (no second `requestAnimationFrame` loop) and pauses in hidden tabs. `utils/motion/interpolate.ts` has `cubicBezier`, `interpolateArray` (series of different lengths) and `keyedTransition` (enter/update/exit by key) for charts.

With `prefers-reduced-motion: reduce`, every animation and transition stops (including `::backdrop`, `::details-content` and view-transition pseudo-elements), tweens jump to their end state, tickers become static wrapped lists, flow steps show as done, and nothing depends on scrolling to be read.

Do:

- Use a token for every duration and easing. Pick the range by what moves, not by taste.
- Animate `opacity`, `transform`, `translate`, `clip-path`; keep content in place before motion starts.
- Pause anything continuous offscreen and in hidden tabs (`useMotion` does this).

Don't:

- Hide content until JavaScript runs, hijack scrolling, add a splash or loading screen, or block navigation on an animation.
- Loop motion on a timer. Ambient motion follows scroll; a loading indicator is the only loop.
- Add a motion library for something CSS or `<ViewTransition>` already does.

## Iconography

There are three line symbols, all drawn at the stroke tokens, plus the chevron used in bands (see the Icons asset group):

- `spark`: the four-point star between the halves of the display word and between ticker items.
- `ring`: an orbit mark used in tickers.
- `chev`: a triple chevron that slides 8px right on hover inside every link row and card.

No emoji and no pictorial icons. Icons are inline SVG with `aria-hidden="true"`, drawn with `currentColor` so they follow the theme, at the hairline or progress stroke. The control or link around an icon carries the accessible name.

## Components

| Component | Group | Use |
| --- | --- | --- |
| Nav | Chrome | Boxed site header with the open-to-roles status and the progress line |
| DisplayWord | Chrome | The one uppercase page word, split around a spark |
| Ticker | Chrome | Velocity-reactive marquee of short items |
| NextLinks | Chrome | Three boxed cards to other pages, plus the footer |
| FactsPanel | Case study | Role, timeframe and stack chips, with live links |
| ChapterRail | Case study | Sticky numbered section bar with progress |
| CaseSection | Case study | Sticky numbered title beside the section body |
| DecisionCard | Case study | Decision with Why, Trade-off and Result |
| ScreenshotFrame | Case study | Hairline window around a product screenshot |
| LayersDiagram | Diagrams | Stacked system layers, lit one at a time |
| CompareDiagram | Diagrams | A dim column of failure modes beside a lit column |
| FlowBand | Diagrams | Numbered steps on the bone band, lit in order |

Shared primitives, for new work and later phases:

| Primitive | Use |
| --- | --- |
| `Button`, `LinkButton` | Actions and button-styled links. `outline`, `solid` or `quiet`; `sm` (24px) or `md` (44px). Defaults to `type="button"`. `disabled` and `loading` stay focusable via `aria-disabled`; loading adds `aria-busy` and a spoken label. External `LinkButton`s open in a new tab with `noopener`. |
| `Badge`, `EvidenceBadge` | Non-interactive labels. `EvidenceBadge kind` is `measured`, `reported`, `simulated` or `illustrative`, each with its own mark shape, the label in text and the meaning for screen readers (`data/evidence.ts`). |
| `SegmentedControl` | One of a few options on native radios in a fieldset: Tab enters once, arrows move. Used by `ThemeSwitch`. |
| `Disclosure` | Native `<details>`; `group` makes an exclusive accordion. Works without JavaScript. |
| `Dialog` | Native `<dialog>.showModal()`: modal or drawer, title bar with close, Escape and backdrop close, scroll lock, focus return. `ScreenshotFrame` uses it. |
| `VisuallyHidden` | Text for screen readers only, as a span or a div. |
| `TextField`, `TextArea`, `Select` | Labelled controls on a shared `Field`: label, then control, hint and error, wired with `aria-describedby`; an error sets `aria-invalid`. `sm` (32px) or `md` (44px). `Select` is native. |
| `Checkbox`, `Switch`, `RadioGroup` | Native inputs. The label is part of the target and descriptions sit outside it, so the name stays short. `Switch` is a checkbox with `role="switch"`; `RadioGroup` is a fieldset with a legend. |
| `Slider` | Native range input with its value shown beside the label and a `unit` read through `aria-valuetext`. |
| `Tabs` | Roving tabindex; `activation` `automatic` (arrows select) or `manual` (Enter or Space selects). Arrows follow the text direction. |
| `Tooltip` | Supplementary text on hover and focus, Escape to hide, hoverable, always linked as the description. Never the only copy of essential information. |
| `Popover` | Native `popover` attribute: opens without script, light-dismisses, returns focus; placed with CSS anchor positioning where supported. |
| `ToastRegion`, `useToasts` | A labelled polite region that is always in the page. Timers pause on hover and focus; toasts with an action stay until used or dismissed. |
| `LiveRegion`, `useAnnouncer` | One polite status message at a time; repeating a message announces it again. |
| `Progress`, `Skeleton` | Native `<progress>` (indeterminate without a value); placeholder shapes hidden from assistive technology with one spoken label. |
| `EmptyState`, `ErrorState` | A titled panel with a next step. `ErrorState announce` uses `role="alert"` for errors that replace content after an action. |
| `DataTable`, `Pagination` | A captioned `<table>` with sortable header buttons, `aria-sort` and the order in the caption, scrolling inside a focusable region; page navigation as buttons or as links that work without JavaScript. |
| `Reveal`, `RouteTransition` | See Motion. |

The diagram specs match `utils/diagramBlocks.ts`, so the same YAML blocks that render in articles render here.

## Building a page

1. Write `<name>.src.html` in `docs/design/kit` with the placeholders `@@HEAD@@`, `@@BASE_CSS@@`, `@@CHROME@@`, `@@NAV:<current>@@`, `@@FOOT@@` and `@@BASE_JS@@`.
2. Read content from the site's data in `build.mjs` and pass it in as JSON.
3. Link with `@@L:/site/path@@` or `link("/site/path")`. `urls.json` maps site paths to published pages; anything unmapped points at alipajand.com.
4. Run `node docs/design/kit/build.mjs` and check the page at 1440px and 375px, with no horizontal scroll and no console errors.

## Accessibility

- Text pairs reach WCAG AA in both themes; the table under Colour lists them and Jest checks them. axe runs on every audited route in both themes (`e2e/a11y.e2e.ts` dark, `e2e/theme.e2e.ts` light).
- `rule` is decorative. Links and buttons get their affordance from text, chevrons and the inverted hover, never from a border alone.
- Focus is a 2px `line` outline everywhere, inverted to `ink` on light cards.
- Diagrams are real lists and figures with captions. Display words carry an `aria-label` with the real name. Tickers are `aria-hidden`, and their content is also listed in the page.

## Not synced

- There is no `bundle.js`. The components are CSS (`components/bundle.css`, generated from the kit), and the previews are static renditions of the kit's markup.
- The fonts are Google-hosted (Archivo, Geist Mono), so no font files are copied here.
- There is no logo. The name is set in plain type.
