import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

import { AXE_DISABLED_RULES, AXE_TAGS } from "./qualityGates";
import { settle } from "./support";

const ROUTES = [
  { name: "home", path: "/" },
  { name: "lab", path: "/playground/design-system" },
  { name: "case study", path: "/portfolio/ledgerguard" },
] as const;

const backToTop = (page: Page) => page.getByRole("link", { name: "Back to top" });

/** Out of sight means transparent and untappable, not removed: it stays in the tab order. */
const shown = (page: Page) =>
  page
    .locator("a[href='#top']")
    .evaluate((link) => link.checkVisibility({ opacityProperty: true, visibilityProperty: true }));

const scrollToY = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
};

const scrollToEnd = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight).then((end) => scrollToY(page, end));

const box = async (locator: Locator) => {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error("Expected a rendered box");
  return rect;
};

const overlaps = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
) =>
  Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0.5 &&
  Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0.5;

/** Boxes of other fixed or sticky UI in view: the header, chapter rails, lab controls, toasts. */
const pinnedBoxes = (page: Page) =>
  page.evaluate(() => {
    const link = [...document.querySelectorAll("a")].find(
      (anchor) => anchor.textContent?.trim() === "Back to top"
    );
    const dock = link?.parentElement;
    return [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((element) => {
        if (element === dock || dock?.contains(element) || element.contains(dock ?? null))
          return false;
        const { position, visibility, display } = getComputedStyle(element);
        if (position !== "fixed" && position !== "sticky") return false;
        if (visibility === "hidden" || display === "none") return false;
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight;
      })
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          label: `${element.tagName.toLowerCase()}.${element.className}`,
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
        };
      });
  });

test.describe("back to top", () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    for (const route of ROUTES) {
      test(`appears after a screen of scrolling and returns focus to the top on the ${route.name} at ${viewport.width}px`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(route.path);
        await settle(page);
        const link = backToTop(page);
        await expect.poll(() => shown(page)).toBe(false);

        await scrollToY(page, viewport.height / 2);
        await expect.poll(() => shown(page)).toBe(false);

        await scrollToY(page, viewport.height * 2);
        await expect.poll(() => shown(page)).toBe(true);
        await link.evaluate((element) =>
          Promise.all(element.getAnimations().map((animation) => animation.finished))
        );
        const rect = await box(link);
        expect(rect.width).toBeGreaterThanOrEqual(43.5);
        expect(rect.height).toBeGreaterThanOrEqual(43.5);
        expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width);
        expect(rect.y + rect.height).toBeLessThanOrEqual(viewport.height);
        for (const pinned of await pinnedBoxes(page)) {
          expect(overlaps(rect, pinned), `overlaps ${pinned.label}`).toBe(false);
        }

        await link.focus();
        await page.keyboard.press("Enter");
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(page.locator("#main-content")).toBeFocused();
        await expect.poll(() => shown(page)).toBe(false);
        expect(new URL(page.url()).hash).toBe("");
      });
    }
  }

  test("shows wherever it takes keyboard focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/now");
    await settle(page);
    await expect.poll(() => shown(page)).toBe(false);
    await backToTop(page).focus();
    await expect.poll(() => shown(page)).toBe(true);
    await expect(backToTop(page)).toBeInViewport();
  });

  test("rests below the footer at the end of the page", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/portfolio/ledgerguard");
    await settle(page);
    await scrollToEnd(page);
    const link = backToTop(page);
    await expect.poll(() => shown(page)).toBe(true);
    const footer = await box(page.locator("footer").last());
    expect((await box(link)).y).toBeGreaterThanOrEqual(footer.y + footer.height);
  });

  test("shows its name on wide screens and only the arrow on phones", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/portfolio");
    await settle(page);
    await scrollToEnd(page);
    await expect(backToTop(page)).toHaveText("Back to top");
    expect((await box(backToTop(page))).width).toBeGreaterThan(44);

    await page.setViewportSize({ width: 390, height: 844 });
    await scrollToEnd(page);
    const rect = await box(backToTop(page));
    expect(rect.width).toBeLessThanOrEqual(46);
    await expect(backToTop(page)).toHaveAccessibleName("Back to top");
  });

  test("jumps without animation when the reader prefers reduced motion", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/");
    await settle(page);
    await scrollToEnd(page);
    await backToTop(page).click();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await expect(page.locator("#main-content")).toBeFocused();
    await context.close();
  });

  test("steps aside while a fixed toast is on screen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/playground/design-system");
    await settle(page);
    await scrollToY(page, 844 * 2);
    await expect.poll(() => shown(page)).toBe(true);

    // Every toast in the site today is inline; a fixed region shares the same corner.
    await page.evaluate(() => {
      const region = document.createElement("section");
      region.dataset.toastRegion = "fixed";
      region.innerHTML = "<ul><li>Saved</li></ul>";
      document.body.append(region);
    });
    await expect.poll(() => shown(page)).toBe(false);

    await page.evaluate(() => document.querySelector("[data-toast-region='fixed'] li")?.remove());
    await expect.poll(() => shown(page)).toBe(true);
  });

  test("is left out of print", async ({ page }) => {
    await page.goto("/portfolio/ledgerguard");
    await settle(page);
    await scrollToEnd(page);
    await page.emulateMedia({ media: "print" });
    await expect.poll(() => shown(page)).toBe(false);
  });

  test("is a plain link to the top of the page without JavaScript", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    await page.goto("/writing");
    const link = backToTop(page);
    await expect(link).not.toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => shown(page)).toBe(true);
    const footer = (await page.locator("footer").last().boundingBox())!;
    expect((await link.boundingBox())!.y).toBeGreaterThanOrEqual(footer.y + footer.height);
    await expect(link).toHaveAttribute("href", "#top");
    await link.click();
    await expect(page.locator("#top")).toBeInViewport({ ratio: 1 });
    await context.close();
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`has no axe violations while shown in the ${colorScheme} theme`, async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({
        baseURL,
        colorScheme,
        viewport: { width: 1440, height: 900 },
      });
      const page = await context.newPage();
      await page.goto("/portfolio/ledgerguard");
      await settle(page);
      await scrollToY(page, 2400);
      await expect.poll(() => shown(page)).toBe(true);
      await backToTop(page).focus();
      const results = await new AxeBuilder({ page })
        .include("a[href='#top']")
        .withTags(AXE_TAGS)
        .disableRules(AXE_DISABLED_RULES)
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
      await context.close();
    });
  }
});
