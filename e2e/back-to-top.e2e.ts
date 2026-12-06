import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

import { AXE_DISABLED_RULES, AXE_TAGS } from "./qualityGates";
import { settle } from "./support";

const ROUTES = [
  { name: "home", path: "/" },
  { name: "lab", path: "/playground/design-system" },
  { name: "case study", path: "/portfolio/ledgerguard" },
] as const;

const READING_ROUTES = [
  { name: "long post", path: "/writing/how-i-would-build-a-real-time-backgammon-platform" },
  { name: "lab", path: "/playground/design-system" },
  { name: "case study", path: "/portfolio/ledgerguard" },
] as const;

const GRACE_MS = 2500;

const backToTop = (page: Page) => page.getByRole("link", { name: "Back to top" });

/** Out of sight means transparent and untappable, not removed: it stays in the tab order. */
const shown = (page: Page) =>
  page
    .locator("a[href='#top']")
    .evaluate((link) => link.checkVisibility({ opacityProperty: true, visibilityProperty: true }));

const nextFrames = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );

const scrollToY = async (page: Page, y: number) => {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await nextFrames(page);
};

/**
 * Moves from wherever the page is at that moment. An island that loads above the viewport grows
 * the page and scroll anchoring pushes the position down, so a target worked out beforehand can
 * turn a step down into a scroll back up, which is exactly what brings the link up.
 */
const scrollBy = async (page: Page, dy: number) => {
  const y = await page.evaluate((top) => {
    window.scrollBy({ top, behavior: "instant" });
    return window.scrollY;
  }, dy);
  await nextFrames(page);
  return y;
};

/** Islands load as they come into view and grow the page, so keep going until it stops growing. */
const scrollToEnd = (page: Page) =>
  expect
    .poll(async () => {
      await scrollToY(page, await page.evaluate(() => document.documentElement.scrollHeight));
      await nextFrames(page);
      return page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY);
    })
    .toBeLessThanOrEqual(1);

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

/**
 * What the link is drawn over right now: lines of visible text and interactive elements, each
 * clipped by its scroll containers, so content scrolled out of a code block or table is ignored.
 * Empty while the link is out of sight.
 */
const coveredContent = (page: Page) =>
  page.locator("a[href='#top']").evaluate((link) => {
    if (!link.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return [];
    const dock = link.parentElement!;
    const target = link.getBoundingClientRect();
    const viewport = new DOMRect(0, 0, innerWidth, innerHeight);
    const intersect = (a: DOMRect, b: DOMRect) => {
      const left = Math.max(a.left, b.left);
      const top = Math.max(a.top, b.top);
      return new DOMRect(
        left,
        top,
        Math.max(0, Math.min(a.right, b.right) - left),
        Math.max(0, Math.min(a.bottom, b.bottom) - top)
      );
    };
    const clipOf = (element: Element) => {
      let clip = viewport;
      for (
        let node = element.parentElement;
        node && node !== document.body;
        node = node.parentElement
      ) {
        const { overflowX, overflowY } = getComputedStyle(node);
        if (overflowX !== "visible" || overflowY !== "visible") {
          clip = intersect(clip, node.getBoundingClientRect());
        }
      }
      return clip;
    };
    const covers = (rect: DOMRect, clip: DOMRect) => {
      const seen = intersect(rect, clip);
      const hit = intersect(seen, target);
      return hit.width > 0.5 && hit.height > 0.5;
    };
    const found: string[] = [];

    const text = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (text.nextNode()) {
      const node = text.currentNode;
      const parent = node.parentElement;
      if (!parent || !node.textContent?.trim() || dock.contains(parent)) continue;
      if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const clip = clipOf(parent);
      if ([...range.getClientRects()].some((rect) => covers(rect, clip))) {
        found.push(`text "${node.textContent.trim().slice(0, 40)}"`);
      }
    }

    const controls = document.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1']), [role='button'], [role='slider'], [role='tab']"
    );
    for (const control of controls) {
      if (dock.contains(control)) continue;
      if (!control.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (covers(control.getBoundingClientRect(), clipOf(control))) {
        found.push(
          `${control.tagName.toLowerCase()} "${control.textContent?.trim().slice(0, 40)}"`
        );
      }
    }
    return found;
  });

test.describe("back to top", () => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    for (const route of ROUTES) {
      test(`comes up when the reader heads back up and returns focus to the top on the ${route.name} at ${viewport.width}px`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(route.path);
        await settle(page);
        const link = backToTop(page);
        await expect.poll(() => shown(page)).toBe(false);

        await scrollToY(page, viewport.height * 2);
        await expect.poll(() => shown(page)).toBe(false);

        await scrollBy(page, -200);
        await expect.poll(() => shown(page)).toBe(true);
        await link.focus();
        const rect = await box(link);
        expect(rect.width).toBeGreaterThanOrEqual(43.5);
        expect(rect.height).toBeGreaterThanOrEqual(43.5);
        expect(rect.x + rect.width).toBeLessThanOrEqual(viewport.width);
        expect(rect.y + rect.height).toBeLessThanOrEqual(viewport.height);
        for (const pinned of await pinnedBoxes(page)) {
          expect(overlaps(rect, pinned), `overlaps ${pinned.label}`).toBe(false);
        }

        await page.keyboard.press("Enter");
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
        await expect(page.locator("#main-content")).toBeFocused();
        await expect.poll(() => shown(page)).toBe(false);
        expect(new URL(page.url()).hash).toBe("");
      });
    }
  }

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 720 },
  ]) {
    for (const route of READING_ROUTES) {
      test(`never sits over text or controls while the reader reads the ${route.name} at ${viewport.width}px`, async ({
        page,
      }) => {
        test.slow();
        await page.setViewportSize(viewport);
        await page.goto(route.path);
        await settle(page);

        const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        const step = Math.round(viewport.height * 0.4);
        for (let y = 0, last = -1; y < end && y > last; last = y, y = await scrollBy(page, step)) {
          expect(await coveredContent(page), `covered at scrollY ${y}`).toEqual([]);
        }

        await scrollToY(page, Math.round(end / 2));
        await scrollBy(page, -step);
        await expect.poll(() => shown(page)).toBe(true);
        await expect.poll(() => shown(page), { timeout: GRACE_MS * 3 }).toBe(false);
        expect(await coveredContent(page), "covered at rest part way down").toEqual([]);

        await scrollToEnd(page);
        await expect.poll(() => shown(page)).toBe(true);
        expect(await coveredContent(page), "covered at the end of the page").toEqual([]);
      });
    }
  }

  test("goes again as soon as the reader scrolls down", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/portfolio/ledgerguard");
    await settle(page);
    await scrollToY(page, 3000);
    await scrollBy(page, -120);
    await expect.poll(() => shown(page)).toBe(true);
    await scrollBy(page, 40);
    await expect.poll(() => shown(page)).toBe(false);
  });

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
    await scrollToEnd(page);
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
      await scrollBy(page, -200);
      await backToTop(page).focus();
      await expect.poll(() => shown(page)).toBe(true);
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
