import AxeBuilder from "@axe-core/playwright";
import { type Browser, expect, type Page, test } from "@playwright/test";

import { CASE_STUDY_SLUGS, settle } from "./support";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const WITH_DIAGRAMS = ["ledgerguard", "tallyfolio", "alwaysgeeky", "emplifi"] as const;
const DIAGRAM = "System context: a deterministic core and an isolated extraction worker";

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

const withoutJs = (browser: Browser) =>
  browser.newContext({ colorScheme: "dark", javaScriptEnabled: false });

const diagramCanvas = (page: Page) => page.getByRole("group", { name: `${DIAGRAM}: components` });

test.describe("portfolio index", () => {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`passes axe in the ${colorScheme} theme`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await page.goto("/portfolio");
      await settle(page);
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }

  test("lists every case study with its kind, outcome and link without JavaScript", async ({
    browser,
  }) => {
    const context = await withoutJs(browser);
    const page = await context.newPage();
    await page.goto("/portfolio");
    const rows = page.locator("#case-studies ol > li");
    await expect(rows).toHaveCount(CASE_STUDY_SLUGS.length);
    for (let index = 0; index < CASE_STUDY_SLUGS.length; index += 1) {
      const row = rows.nth(index);
      await expect(row).toBeVisible();
      await expect(row).toContainText(/Employment|Independent product|Open source/);
      await expect(row).toContainText("Outcome");
      await expect(row.getByRole("link")).toHaveAttribute("href", /^\/portfolio\/[a-z-]+$/);
    }
    await context.close();
  });
});

test.describe("architecture diagrams", () => {
  test("moves between components with arrows and opens details from the keyboard", async ({
    page,
  }) => {
    await page.goto("/portfolio/ledgerguard");
    await settle(page);
    const canvas = diagramCanvas(page);
    const nodes = canvas.getByRole("button");
    expect(await nodes.count()).toBeGreaterThan(4);
    await expect(canvas.locator('button[tabindex="0"]')).toHaveCount(1);

    const first = canvas.locator('button[tabindex="0"]');
    await first.scrollIntoViewIfNeeded();
    await first.focus();
    const start = await first.textContent();
    await page.keyboard.press("ArrowRight");
    const moved = page.locator(":focus");
    expect(await moved.textContent()).not.toBe(start);
    await expect(canvas.locator('button[tabindex="0"]')).toHaveCount(1);

    await page.keyboard.press("Enter");
    await expect(moved).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Close details" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Close details" })).toHaveCount(0);
    await expect(moved).toBeFocused();
    await expect(moved).toHaveAttribute("aria-expanded", "false");

    await page.keyboard.press(" ");
    await expect(moved).toHaveAttribute("aria-expanded", "true");
  });

  test("keeps a text version and static components without JavaScript", async ({ browser }) => {
    const context = await withoutJs(browser);
    const page = await context.newPage();
    for (const slug of WITH_DIAGRAMS) {
      await page.goto(`/portfolio/${slug}`);
      const figures = page.locator("[data-architecture-diagram]");
      expect(await figures.count(), slug).toBeGreaterThan(0);
      for (let index = 0; index < (await figures.count()); index += 1) {
        const figure = figures.nth(index);
        await expect(figure.locator("button")).toHaveCount(0);
        const text = figure.locator("details");
        await expect(text.locator("summary")).toContainText("Text version");
        await text.locator("summary").click();
        await expect(text.locator("dl dt").first()).toBeVisible();
      }
    }
    await context.close();
  });

  test("animates data flow only while on screen, and never under reduced motion", async ({
    browser,
  }) => {
    const moving = await browser.newContext({
      colorScheme: "dark",
      reducedMotion: "no-preference",
    });
    const page = await moving.newPage();
    await page.goto("/portfolio/ledgerguard");
    await settle(page);
    const island = page.locator("[data-architecture-diagram] [data-hydrated]").first();
    await expect(island).not.toHaveAttribute("data-flowing", "");
    await island.scrollIntoViewIfNeeded();
    await expect(island).toHaveAttribute("data-flowing", "");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(island).not.toHaveAttribute("data-flowing", "");
    await moving.close();

    const still = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce" });
    const quiet = await still.newPage();
    await quiet.goto("/portfolio/ledgerguard");
    await settle(quiet);
    const island2 = quiet.locator("[data-architecture-diagram] [data-hydrated]").first();
    await island2.scrollIntoViewIfNeeded();
    await quiet.waitForTimeout(400);
    await expect(island2).not.toHaveAttribute("data-flowing", "");
    expect(
      await island2.evaluate(
        (element) =>
          element.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length
      )
    ).toBe(0);
    await still.close();
  });
});

for (const slug of CASE_STUDY_SLUGS) {
  const path = `/portfolio/${slug}/presentation`;

  test.describe(path, () => {
    for (const colorScheme of ["light", "dark"] as const) {
      test(`passes axe in the ${colorScheme} theme`, async ({ browser }) => {
        const context = await browser.newContext({ colorScheme });
        const page = await context.newPage();
        await page.goto(path);
        await settle(page);
        expect(await violations(page)).toEqual([]);
        await context.close();
      });
    }

    test("is linked from the case study, kept out of search and canonical to it", async ({
      page,
    }) => {
      await page.goto(`/portfolio/${slug}`);
      await expect(page.getByRole("link", { name: "Presentation view" })).toHaveAttribute(
        "href",
        path
      );
      await page.goto(path);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`/portfolio/${slug}$`)
      );
    });
  });
}

test.describe("presentation mode", () => {
  const path = "/portfolio/ledgerguard/presentation";
  const steps = (page: Page) => page.locator("[data-step]");
  const visibleStep = (page: Page) => page.locator("[data-step]:not([data-off]) h2");

  test("steps with arrows, Page Up/Down, Home and End, and announces each step", async ({
    page,
  }) => {
    await page.goto(path);
    await settle(page);
    const total = await steps(page).count();
    expect(total).toBe(5);
    await expect(page.locator("[data-step]:not([data-off])")).toHaveCount(1);
    await expect(visibleStep(page)).toHaveText(/Problem$/);

    await page.keyboard.press("ArrowRight");
    await expect(visibleStep(page)).toHaveText(/Architecture$/);
    await expect(visibleStep(page)).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: "Step 2 of 5" })).toHaveCount(1);
    await expect(page).toHaveURL(/#step-architecture$/);

    await page.keyboard.press("PageDown");
    await expect(visibleStep(page)).toHaveText(/Decisions$/);
    await page.keyboard.press("PageUp");
    await expect(visibleStep(page)).toHaveText(/Architecture$/);
    await page.keyboard.press("End");
    await expect(visibleStep(page)).toHaveText(/Outcome$/);
    await expect(page.getByRole("button", { name: "Next step" })).toBeDisabled();
    await page.keyboard.press("Home");
    await expect(visibleStep(page)).toHaveText(/Problem$/);
    await expect(page.getByRole("button", { name: "Previous step" })).toBeDisabled();

    const nav = page.getByRole("navigation", { name: "Steps" });
    await nav.getByRole("link", { name: /Implementation/ }).click();
    await expect(visibleStep(page)).toHaveText(/Implementation$/);
    await expect(nav.locator('[aria-current="step"]')).toContainText("Implementation");
  });

  test("opens on the step named in the address", async ({ page }) => {
    await page.goto(`${path}#step-decisions`);
    await settle(page);
    await expect(visibleStep(page)).toHaveText(/Decisions$/);
  });

  test("leaves arrow keys to the diagram while a component has focus", async ({ page }) => {
    await page.goto(`${path}#step-architecture`);
    await settle(page);
    const node = page.locator("[data-step]:not([data-off]) button[tabindex='0']").first();
    await node.focus();
    await page.keyboard.press("ArrowRight");
    await expect(visibleStep(page)).toHaveText(/Architecture$/);
  });

  test("shows every step on one scrolling page without JavaScript", async ({ browser }) => {
    const context = await withoutJs(browser);
    const page = await context.newPage();
    await page.goto(path);
    await expect(page.locator("[data-step]:not([data-off])")).toHaveCount(5);
    await expect(page.getByRole("button", { name: "Next step" })).toHaveCount(0);
    await page.getByRole("navigation", { name: "Steps" }).getByRole("link").last().click();
    await expect(page.locator("#step-outcome")).toBeInViewport();
    await context.close();
  });

  test("prints every step", async ({ page }) => {
    await page.goto(path);
    await settle(page);
    await page.emulateMedia({ media: "print" });
    const shown = await steps(page).evaluateAll(
      (sections) =>
        sections.filter((section) => getComputedStyle(section).display !== "none").length
    );
    expect(shown).toBe(5);
    await expect(page.getByRole("navigation", { name: "Steps" })).toBeHidden();
  });

  test("keeps motion at rest under reduced motion", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "dark", reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(`${path}#step-architecture`);
    await settle(page);
    await page.waitForTimeout(400);
    expect(
      await page.evaluate(
        () => document.getAnimations().filter((a) => a.playState === "running").length
      )
    ).toBe(0);
    await context.close();
  });
});
