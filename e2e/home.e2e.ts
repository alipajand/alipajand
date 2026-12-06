import { expect, type Page, test } from "@playwright/test";

import { HOME_SECTIONS } from "../data/homepage";
import { horizontalOverflow, settle } from "./support";

const ROLE = "Senior Software Engineer";
const sectionIndex = (page: Page) =>
  page.getByRole("navigation", { name: "Sections on this page" });
const strata = (page: Page) => page.locator("#hero figure");
const roleWords = (page: Page) => page.locator('h1 [style*="--word"]');

test.describe("home", () => {
  test.use({ colorScheme: "dark", viewport: { width: 1440, height: 900 } });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("should state the role, link the work and the resume, and render every section", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(ROLE);
      await expect(roleWords(page).first()).toBeVisible();
      await expect(page.getByRole("link", { name: "View engineering work" })).toHaveAttribute(
        "href",
        "/portfolio"
      );
      await expect(page.getByRole("link", { name: "Resume and PDF" })).toHaveAttribute(
        "href",
        "/resume"
      );
      for (const section of HOME_SECTIONS) {
        await expect(page.locator(`#${section.id}`)).toHaveCount(1);
      }
      await expect(strata(page).locator("[data-layer]")).toHaveCount(6);
      await expect(strata(page).getByText("[01] Interface")).toBeVisible();
      await expect(page.locator("#lets-talk")).toHaveCount(0);
    });
  });

  test("should reveal the role on the editorial motion tokens", async ({ page }) => {
    await page.goto("/");
    const timing = await roleWords(page)
      .first()
      .evaluate((word) => {
        const style = getComputedStyle(word);
        return { name: style.animationName, duration: style.animationDuration };
      });
    expect(timing.name).not.toBe("none");
    const ms = parseFloat(timing.duration) * (timing.duration.endsWith("ms") ? 1 : 1000);
    expect(ms).toBeGreaterThanOrEqual(500);
    expect(ms).toBeLessThanOrEqual(700);
  });

  test.describe("with reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("should show the final hero and a still, fully descended strata", async ({ page }) => {
      await page.goto("/");
      await settle(page);
      for (const word of await roleWords(page).all()) {
        expect(await word.evaluate((node) => getComputedStyle(node).animationName)).toBe("none");
      }
      await expect(strata(page)).toHaveAttribute("data-drawn", "");
      await expect(strata(page).locator("[data-layer]").last()).toHaveAttribute("data-active");
      await expect(strata(page).locator("[data-active]")).toHaveCount(1);
    });

    test("should still move the lit layer with keyboard focus, without a glide", async ({
      page,
    }) => {
      await page.goto("/");
      await settle(page);
      const layers = strata(page).locator("[data-layer]");
      await layers.nth(1).getByRole("link").first().focus();
      await expect(layers.nth(1)).toHaveAttribute("data-active");
      await expect(strata(page).locator("[data-active]")).toHaveCount(1);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
  });

  test("should mark the section in view as current in the section index", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await page.locator("#open-source-work").evaluate((section) => section.scrollIntoView());
    await expect(sectionIndex(page).getByRole("link", { name: /Open source/ })).toHaveAttribute(
      "aria-current",
      "true"
    );
    await expect(sectionIndex(page).locator('[aria-current="true"]')).toHaveCount(1);
    await page.locator("#contact").evaluate((section) => section.scrollIntoView());
    await expect(sectionIndex(page).getByRole("link", { name: /Contact/ })).toHaveAttribute(
      "aria-current",
      "true"
    );
  });

  test("should light the strata layer the probe reaches as the page scrolls", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await expect(strata(page).locator("[data-layer]").first()).toHaveAttribute("data-active");
    await page.mouse.wheel(0, 420);
    await expect
      .poll(() =>
        strata(page)
          .locator("[data-layer]")
          .evaluateAll((layers) => layers.findIndex((layer) => layer.hasAttribute("data-active")))
      )
      .toBeGreaterThan(0);
    await expect(strata(page).locator("[data-active]")).toHaveCount(1);
  });

  test("should send the probe to a layer the pointer rests on and open its case studies", async ({
    page,
  }) => {
    await page.goto("/");
    await settle(page);
    const layers = strata(page).locator("[data-layer]");
    const api = layers.nth(2);
    const shownWidth = () =>
      api.getByRole("list").evaluate((list) => list.getBoundingClientRect().width);
    expect(await shownWidth()).toBeLessThanOrEqual(1);

    await api.hover({ position: { x: 400, y: 30 } });
    await expect(api).toHaveAttribute("data-active");
    await expect(strata(page).locator("[data-active]")).toHaveCount(1);
    await expect(strata(page).locator("[data-readout]")).toHaveText(/03 \/ 06 · API/);
    expect(await shownWidth()).toBeGreaterThan(24);

    await api.getByRole("link", { name: "LedgerGuard" }).click();
    await expect(page).toHaveURL(/\/portfolio\/ledgerguard$/);
  });

  test("should light the layer whose case studies hold keyboard focus", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    const layers = strata(page).locator("[data-layer]");
    const ciKit = layers.nth(5).getByRole("link", { name: "ci-kit" });
    await ciKit.focus();
    await expect(ciKit).toBeVisible();
    await expect(layers.nth(5)).toHaveAttribute("data-active");
    expect(await ciKit.evaluate((link) => getComputedStyle(link).outlineStyle)).not.toBe("none");

    await page.keyboard.press("Shift+Tab");
    await expect(layers.nth(4)).toHaveAttribute("data-active");
    await expect(strata(page).locator("[data-active]")).toHaveCount(1);
  });

  test("should list every layer's case studies on a phone and pin a tapped layer", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      colorScheme: "dark",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto("/");
    await settle(page);
    const layers = strata(page).locator("[data-layer]");
    for (const link of await strata(page).getByRole("link").all()) {
      await expect(link).toBeVisible();
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    }
    await strata(page).scrollIntoViewIfNeeded();
    await settle(page);
    const litIndex = () =>
      layers.evaluateAll((all) => all.findIndex((layer) => layer.hasAttribute("data-active")));
    const lit = await litIndex();
    const other = lit === 3 ? 1 : 3;
    await layers.nth(other).locator("[class*='name']").tap();
    await expect.poll(litIndex).toBe(other);

    await page.evaluate(() =>
      document.body.dispatchEvent(
        new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" })
      )
    );
    await expect.poll(litIndex).toBe(lit);
    await context.close();
  });

  test("should give the section index visible keyboard focus", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    const first = sectionIndex(page).getByRole("link").first();
    await first.focus();
    await expect(first).toBeFocused();
    const outline = await first.evaluate((link) => getComputedStyle(link).outlineStyle);
    expect(outline).not.toBe("none");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#case-studies$/);
  });

  for (const width of [320, 375, 390, 768, 1280, 1440]) {
    test(`should not overflow horizontally at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await settle(page);
      expect(await horizontalOverflow(page)).toBe(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    });
  }
});
