import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { settle } from "./support";
import { AXE_TAGS } from "./qualityGates";

const PATH = "/portfolio/ci-kit";

// The section rail fades its current link in as the simulator scrolls into view; axe has to
// sample the colours it settles on, not a frame halfway through the transition.
const violations = async (page: Page) => {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === "running" &&
            animation.timeline instanceof DocumentTimeline &&
            animation.effect?.getTiming().iterations !== Infinity
        )
        .map((animation) => animation.finished.catch(() => undefined))
    )
  );
  return (await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze()).violations.map(
    (violation) => ({
      id: violation.id,
      targets: violation.nodes.map((node) => node.target.join(" ")),
    })
  );
};

const simulation = (page: Page) => page.locator("#simulation");
const island = (page: Page) => page.locator("[data-island]");
const graph = (page: Page) => page.locator("[data-playback]");
const status = (page: Page) => simulation(page).getByRole("status");
const file = (page: Page, path: string) => simulation(page).getByRole("checkbox", { name: path });
const control = (page: Page, name: string) =>
  simulation(page).getByRole("button", { name, exact: true });

/** Scrolls the simulator into view and waits for the interactive version to replace the static one. */
const openSimulator = async (page: Page) => {
  await page.goto(PATH);
  await settle(page);
  await simulation(page).scrollIntoViewIfNeeded();
  await expect(island(page)).toHaveAttribute("data-island", "interactive");
};

test.describe(PATH, () => {
  test("renders the case study and the default plan without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "dark", javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(PATH);
    await expect(page.locator("h1")).toHaveCount(1);
    for (const id of ["simulation", "advisories", "release", "roadmap"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(island(page)).toHaveAttribute("data-island", "static");
    await expect(simulation(page).getByText(/JavaScript is off/)).toBeVisible();
    await expect(file(page, "packages/utils/src/format-date.ts")).toBeChecked();
    await expect(file(page, "packages/utils/src/format-date.ts")).toBeDisabled();
    await expect(
      simulation(page).getByText("Impact plan: 4 of 8 jobs required, 4 skipped.")
    ).toBeVisible();
    await expect(simulation(page).getByRole("table")).toContainText("Full execution");
    await context.close();
  });

  test("loads the simulator only when it comes near the viewport", async ({ page }) => {
    const chunks: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") chunks.push(request.url());
    });
    await page.goto(PATH);
    await settle(page);
    await expect(island(page)).toHaveAttribute("data-island", "static");
    const before = chunks.length;
    await simulation(page).scrollIntoViewIfNeeded();
    await expect(island(page)).toHaveAttribute("data-island", "interactive");
    expect(chunks.length).toBeGreaterThan(before);
    await expect(graph(page)).toHaveAttribute("data-playback", "idle");
  });

  test("plans a change, plays it step by step, and falls back to a full run", async ({ page }) => {
    await openSimulator(page);
    await file(page, "docs/getting-started.md").check();
    await expect(status(page)).toHaveText(/Impact plan: 5 of 8 jobs required, 3 skipped\./);
    await expect(graph(page)).toHaveAttribute("data-playback", "playing");
    await control(page, "Pause").click();
    await expect(graph(page)).toHaveAttribute("data-playback", "paused");
    const through = Number(await graph(page).getAttribute("data-through"));
    await control(page, "Next").click();
    await expect(graph(page)).toHaveAttribute("data-through", String(through + 1));
    await expect(status(page)).toHaveText(/^Step \d of 3: /);
    await control(page, "Show result").click();
    await expect(graph(page)).toHaveAttribute("data-through", "2");
    await control(page, "Replay").click();
    await expect(graph(page)).toHaveAttribute("data-through", "2", { timeout: 6000 });

    await file(page, "scripts/seed-demo.sh").check();
    await expect(status(page)).toHaveText(/Full plan: all 8 jobs run\./);
    await expect(simulation(page).getByText("None: every job runs.")).toBeVisible();

    await simulation(page)
      .getByRole("combobox", { name: "Required job that skips by mistake" })
      .selectOption("web-test");
    await expect(
      simulation(page).getByText(/Web app tests was required and skipped/)
    ).toBeVisible();
  });

  test("works from the keyboard alone", async ({ page }) => {
    await openSimulator(page);
    const utils = file(page, "packages/utils/src/format-date.ts");
    await utils.focus();
    await page.keyboard.press("Space");
    await expect(utils).not.toBeChecked();
    await expect(status(page)).toHaveText(/Impact plan: 1 of 8 jobs required/);

    const first = simulation(page).getByRole("button", { name: /Shared utilities/ });
    await first.focus();
    await page.keyboard.press("ArrowRight");
    const ui = simulation(page).getByRole("button", { name: /Shared UI/ });
    await expect(ui).toBeFocused();
    await page.keyboard.press("Enter");
    const panel = simulation(page).getByRole("region", { name: "Shared UI" });
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(ui).toBeFocused();

    await control(page, "Default change").focus();
    await page.keyboard.press("Enter");
    await expect(utils).toBeChecked();
  });

  test("shows each result at once under reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce" });
    const page = await context.newPage();
    await openSimulator(page);
    // The UI change joins the utilities change at depth 0, so the web app is the one step left.
    await file(page, "packages/ui/src/button.tsx").check();
    await expect(graph(page)).toHaveAttribute("data-playback", "idle");
    await expect(graph(page)).toHaveAttribute("data-through", "1");
    await expect(page.locator("[data-propagating]")).toHaveCount(0);
    await context.close();
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`passes axe in the ${colorScheme} theme, static and interactive`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await page.goto(PATH);
      await settle(page);
      expect(await violations(page)).toEqual([]);
      await simulation(page).scrollIntoViewIfNeeded();
      await expect(island(page)).toHaveAttribute("data-island", "interactive");
      await file(page, "scripts/seed-demo.sh").check();
      await simulation(page)
        .getByRole("button", { name: /Shared UI/ })
        .click();
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }
});

test.describe("ci-kit links", () => {
  test("is linked from its open-source entry and listed on the portfolio index", async ({
    page,
  }) => {
    await page.goto("/open-source");
    await expect(
      page.locator("#p-ci-kit").getByRole("link", { name: "Read the ci-kit case study" })
    ).toHaveAttribute("href", PATH);
    await page.goto("/portfolio");
    await expect(page.locator(`#case-studies a[href="${PATH}"]`)).toHaveCount(1);
  });
});
