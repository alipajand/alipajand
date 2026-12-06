import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { PATTERN_LABELS } from "../data/architectureLab/components";
import {
  ASYNC_SECTION,
  CACHE_SECTION,
  COMPONENTS_SECTION,
  RESILIENCE_SECTION,
  ROUTING_SECTION,
  STATE_SECTION,
} from "../data/architectureLab/lab";
import { LIFECYCLE_EVENT_LABELS } from "../data/architectureLab/requests";
import { CONFLICT_COPY } from "../data/architectureLab/resilience";
import { loadIslands, settle } from "./support";

const LAB = "/playground/architecture";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SECTIONS = [
  STATE_SECTION,
  ASYNC_SECTION,
  CACHE_SECTION,
  ROUTING_SECTION,
  COMPONENTS_SECTION,
  RESILIENCE_SECTION,
];

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

test.describe(LAB, () => {
  test("reads completely without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(LAB);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Frontend architecture");
    for (const section of SECTIONS) await expect(page.locator(`#${section.id}`)).toBeVisible();
    const islands = page.locator("[data-island]");
    await expect(islands).toHaveCount(12);
    for (const island of await islands.all()) {
      await expect(island).toHaveAttribute("data-island", "static");
    }
    await expect(page.getByText(/JavaScript is off/).first()).toBeVisible();
    await expect(page.getByText("Results don't match the input").first()).toBeVisible();
    await expect(page.getByText(CONFLICT_COPY.result.conflict)).toBeVisible();
    await context.close();
  });

  test("loads an experiment's code only when it comes near the viewport", async ({ page }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto(LAB);
    await settle(page);
    const conflict = page.locator("#stale-tab [data-island]");
    await expect(conflict).toHaveAttribute("data-island", "static");
    const before = scripts.length;
    await conflict.scrollIntoViewIfNeeded();
    await expect(conflict).toHaveAttribute("data-island", "interactive");
    expect(scripts.length).toBeGreaterThan(before);
  });

  test("drives the request lifecycle and the accordion APIs from the keyboard", async ({
    page,
  }) => {
    await page.goto(LAB);
    await settle(page);
    const lifecycle = page.locator("#request-lifecycle");
    await lifecycle.scrollIntoViewIfNeeded();
    await expect(lifecycle.locator("[data-island]")).toHaveAttribute("data-island", "interactive");
    const start = lifecycle.getByRole("button", { name: LIFECYCLE_EVENT_LABELS.start });
    const resolve = lifecycle.getByRole("button", { name: LIFECYCLE_EVENT_LABELS.resolve });
    await expect(resolve).toHaveAttribute("aria-disabled", "true");
    await start.focus();
    await page.keyboard.press("Enter");
    await expect(resolve).not.toHaveAttribute("aria-disabled");
    await resolve.focus();
    await page.keyboard.press("Space");
    await expect(lifecycle.getByText("Showing the result of request 1.")).toBeVisible();

    const patterns = page.locator("#component-patterns");
    await patterns.scrollIntoViewIfNeeded();
    await expect(patterns.locator("[data-island]")).toHaveAttribute("data-island", "interactive");
    await patterns.getByRole("tab", { name: PATTERN_LABELS.monolithic }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const compound = patterns.getByRole("tab", { name: PATTERN_LABELS.compound });
    await expect(compound).toBeFocused();
    await expect(compound).toHaveAttribute("aria-selected", "true");
    const panel = patterns.getByRole("tabpanel");
    const triggers = panel.getByRole("button");
    await triggers.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(triggers.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(triggers.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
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

  test("runs no transitions under reduced motion", async ({ browser }) => {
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
    await context.close();
  });
});
