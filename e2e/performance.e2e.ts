import { readFile } from "fs/promises";

import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";

import { ANIMATION_COPY } from "../data/performanceLab/layout";
import {
  COVER_TEXT,
  LAYOUT_SECTION,
  LIST_SECTION,
  METHOD_SECTION,
  REACT_SECTION,
  RESULTS_SECTION,
  RUN_LABELS,
  SEARCH_SECTION,
  STOP_REASONS,
  STRATEGIES_SECTION,
  STREAMING_SECTION,
} from "../data/performanceLab/lab";
import { LIST_COPY } from "../data/performanceLab/lists";
import { VITALS_COPY } from "../data/performanceLab/method";
import { RENDER_ACTION_LABELS, RENDER_COPY } from "../data/performanceLab/rendering";
import { RESULTS_COPY } from "../data/performanceLab/results";
import { SEARCH_COPY } from "../data/performanceLab/search";
import { STREAMING_COPY, STREAMING_INPUTS } from "../data/performanceLab/streaming";
import { loadIslands, settle } from "./support";

const LAB = "/playground/performance";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SECTIONS = [
  METHOD_SECTION,
  LIST_SECTION,
  REACT_SECTION,
  LAYOUT_SECTION,
  SEARCH_SECTION,
  STREAMING_SECTION,
  STRATEGIES_SECTION,
  RESULTS_SECTION,
];

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

const openExperiment = async (page: Page, id: string) => {
  const experiment = page.locator(`#${id}`);
  await experiment.scrollIntoViewIfNeeded();
  await expect(experiment.locator("[data-island]")).toHaveAttribute("data-island", "interactive");
  return experiment;
};

test.describe(LAB, () => {
  test("reads completely without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(LAB);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Performance");
    for (const section of SECTIONS) await expect(page.locator(`#${section.id}`)).toBeVisible();
    const islands = page.locator("[data-island]");
    await expect(islands).toHaveCount(9);
    for (const island of await islands.all()) {
      await expect(island).toHaveAttribute("data-island", "static");
    }
    await expect(page.getByText(/JavaScript is off/).first()).toBeVisible();
    await expect(page.getByText("10,000 records")).toBeVisible();
    await expect(page.getByText("400.5×")).toBeVisible();
    await expect(page.getByRole("link", { name: STRATEGIES_SECTION.link.label })).toHaveAttribute(
      "href",
      "/playground/architecture#rendering-strategies"
    );
    await context.close();
  });

  test("loads an experiment's code only when it comes near the viewport, and runs nothing", async ({
    page,
  }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto(LAB);
    await settle(page);
    const streaming = page.locator("#streaming-payloads [data-island]");
    await expect(streaming).toHaveAttribute("data-island", "static");
    const before = scripts.length;
    await streaming.scrollIntoViewIfNeeded();
    await expect(streaming).toHaveAttribute("data-island", "interactive");
    expect(scripts.length).toBeGreaterThan(before);

    await loadIslands(page);
    await page.locator("#session-results").scrollIntoViewIfNeeded();
    await expect(page.locator("#session-results").getByText(RESULTS_COPY.empty)).toBeVisible();
  });

  test("runs the list, render, search and streaming experiments from the keyboard", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.goto(LAB);
    await settle(page);

    const lists = await openExperiment(page, "list-virtualization");
    await lists.getByRole("button", { name: LIST_COPY.run }).focus();
    await page.keyboard.press("Enter");
    await expect(lists.getByText(/^Window, 1,000 rows, in milliseconds\./)).toBeVisible();
    await expect(
      lists.getByText(/^Elements inside the list: (\d+) measured · \1 expected$/)
    ).toBeVisible();

    const renders = await openExperiment(page, "render-cost");
    await renders.getByRole("button", { name: RENDER_ACTION_LABELS.item }).focus();
    await page.keyboard.press("Enter");
    await expect(renders.getByText(`${RENDER_COPY.measured}: ${RENDER_COPY.match}`)).toBeVisible();

    const search = await openExperiment(page, "search-strategies");
    await search.getByRole("searchbox", { name: SEARCH_COPY.input }).focus();
    await page.keyboard.type("overdue");
    await expect(search.getByText(/ matching “overdue”$/)).toBeVisible();

    const streaming = await openExperiment(page, "streaming-payloads");
    await streaming.getByRole("slider", { name: STREAMING_INPUTS.chunks.label }).focus();
    await page.keyboard.press("End");
    await streaming.getByRole("slider", { name: STREAMING_INPUTS.bytesPerChunk.label }).focus();
    await page.keyboard.press("End");
    await expect(streaming.getByRole("button", { name: STREAMING_COPY.run })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await page.keyboard.press("Home");
    const run = streaming.getByRole("button", { name: STREAMING_COPY.run });
    await expect(run).not.toHaveAttribute("aria-disabled");
    await run.focus();
    await page.keyboard.press("Enter");
    await expect(streaming.getByText(/^Serialized on this device, 2000 × 1 B$/)).toBeVisible();
  });

  test("stops a run on request and exports what finished", async ({ page }) => {
    await page.goto(LAB);
    await settle(page);
    const animation = await openExperiment(page, "animated-properties");
    await animation.getByRole("button", { name: ANIMATION_COPY.run }).click();
    await animation.getByRole("button", { name: RUN_LABELS.stop }).click();
    await expect(animation.getByText(STOP_REASONS.cancelled)).toBeVisible();

    const results = await openExperiment(page, "session-results");
    await expect(results.getByRole("row")).toHaveCount(2);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      results.getByRole("button", { name: RESULTS_COPY.downloadCsv }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(RESULTS_COPY.fileName("csv"));
    const csv = await readFile(await download.path(), "utf8");
    expect(csv.split("\r\n")[0]).toMatch(/^experiment,label,metric,unit,samples,/);
    expect(csv).toContain(STOP_REASONS.cancelled);
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`has no axe violations with every experiment loaded in the ${colorScheme} theme`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      const context = await browser.newContext({ colorScheme, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(LAB);
      await settle(page);
      await loadIslands(page);
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }

  test("runs no transitions and covers moving tests under reduced motion", async ({ browser }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(LAB);
    await settle(page);
    await loadIslands(page);
    const durations = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main *"))
        .map((element) => getComputedStyle(element).transitionDuration)
        .filter((duration) => duration.split(",").some((part) => parseFloat(part) > 0))
    );
    expect(durations).toEqual([]);

    const animation = await openExperiment(page, "animated-properties");
    await animation.getByRole("button", { name: ANIMATION_COPY.run }).click();
    await expect(animation.getByText(COVER_TEXT)).toBeVisible();
    await expect(animation.getByText(COVER_TEXT)).toBeHidden({ timeout: 10_000 });
    await expect(
      animation.getByRole("figure", { name: ANIMATION_COPY.frameCaption })
    ).toBeVisible();
    await context.close();
  });

  for (const name of ["webkit", "firefox"] as const) {
    test(`says which measurements ${name} does not report`, async ({ playwright, baseURL }) => {
      test.setTimeout(90_000);
      let browser: Browser | undefined;
      try {
        browser = await playwright[name].launch();
        const page = await browser.newPage({ baseURL, colorScheme: "dark" });
        await page.goto(LAB);
        const missing = await page.evaluate(() =>
          ["layout-shift", "longtask", "largest-contentful-paint", "event"].filter(
            (type) => !PerformanceObserver.supportedEntryTypes.includes(type)
          )
        );
        expect(missing.length).toBeGreaterThan(0);
        const vitals = await openExperiment(page, "page-vitals");
        for (const type of missing) {
          await expect(vitals.getByText(VITALS_COPY.unsupported(type))).toBeVisible();
        }
        const device = await openExperiment(page, "this-device");
        for (const type of missing) {
          await expect(
            device.getByRole("row", { name: new RegExp(`"${type}" .*Not supported`) })
          ).toBeVisible();
        }
      } finally {
        await browser?.close();
      }
    });
  }
});
