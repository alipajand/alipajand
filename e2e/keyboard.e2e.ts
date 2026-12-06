import {
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  expect,
  type Locator,
  type Page,
  test as base,
} from "@playwright/test";

import { record } from "./evidence";
import { loadIslands, MENU_MAX_WIDTH, settle } from "./support";

type BrowserName = "chromium" | "webkit";
const BROWSERS: readonly BrowserName[] = ["chromium", "webkit"];

const test = base.extend<
  { openPage: (name: BrowserName, options?: BrowserContextOptions) => Promise<Page> },
  { webkit: () => Promise<Browser> }
>({
  webkit: [
    async ({ playwright }, provide) => {
      let launched: Promise<Browser> | undefined;
      await provide(() => (launched ??= playwright.webkit.launch()));
      if (launched) await (await launched).close();
    },
    { scope: "worker" },
  ],
  openPage: async ({ browser, webkit, baseURL }, provide) => {
    const contexts: BrowserContext[] = [];
    await provide(async (name, options) => {
      const target = name === "webkit" ? await webkit() : browser;
      const context = await target.newContext({
        colorScheme: "dark",
        baseURL,
        locale: "en-US",
        timezoneId: "UTC",
        ...options,
      });
      contexts.push(context);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },
});

const KEY_HOLD = { delay: 50 };
const tabKey = (browserName: BrowserName, shift = false) =>
  `${shift ? "Shift+" : ""}${browserName === "webkit" ? "Alt+" : ""}Tab`;

const ROUTES = [
  "/",
  "/portfolio",
  "/portfolio/ledgerguard",
  "/portfolio/tallyfolio",
  "/portfolio/alwaysgeeky",
  "/portfolio/emplifi",
  "/portfolio/controltech",
  "/portfolio/ci-kit",
  "/portfolio/agent-tooling",
  "/portfolio/mapbylaw",
  "/writing",
  "/writing/agent-readiness-doctor",
  "/open-source",
  "/engineering-principles",
  "/engineering/quality",
  "/now",
  "/resume",
  "/playground",
  "/playground/design-system",
  "/playground/architecture",
  "/playground/performance",
  "/playground/ai",
  "/playground/visualization",
  "/this-page-does-not-exist",
];

/** Pages with enough controls that one Tab walk can take minutes. */
const LONG_WALKS = new Set([
  "/open-source",
  "/playground/design-system",
  "/playground/architecture",
  "/playground/performance",
  "/playground/ai",
  "/playground/visualization",
]);

const markTabbables = (page: Page) =>
  page.evaluate(() => {
    const selector = [
      "a[href]",
      "button:not([disabled])",
      "input:not([disabled]):not([type='hidden'])",
      "select:not([disabled])",
      "textarea:not([disabled])",
      "summary",
      "[tabindex]",
      "[contenteditable='true']",
    ].join(",");
    const elements = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
      (element) =>
        element.tabIndex >= 0 &&
        !element.closest("[inert]") &&
        element.getClientRects().length > 0 &&
        element.checkVisibility({ visibilityProperty: true }) &&
        (element.tagName !== "SUMMARY" || element.parentElement?.tagName === "DETAILS")
    );
    // A radio group is one tab stop: Tab lands on the checked radio (or the first one when none
    // is checked) and the arrow keys move within the group.
    const radioStop = (radio: HTMLInputElement) => {
      const group = elements.filter(
        (element): element is HTMLInputElement =>
          element instanceof HTMLInputElement &&
          element.type === "radio" &&
          element.name === radio.name &&
          element.form === radio.form
      );
      return group.find((element) => element.checked) ?? group[0];
    };
    const stops = elements.filter(
      (element) =>
        !(element instanceof HTMLInputElement && element.type === "radio" && element.name) ||
        radioStop(element) === element
    );
    elements.splice(0, elements.length, ...stops);
    elements.forEach((element, index) => element.setAttribute("data-kb", String(index)));
    return {
      count: elements.length,
      positive: elements
        .filter((element) => element.tabIndex > 0)
        .map((element) => element.outerHTML.slice(0, 100)),
    };
  });

const scrollRest = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const onScreen = () => {
      const active = document.activeElement;
      if (!active || active === document.body) return true;
      const box = active.getBoundingClientRect();
      return box.bottom > 0 && box.top < window.innerHeight;
    };
    const rest = async (frames: number) => {
      let still = 0;
      let last = `${window.scrollX},${window.scrollY}`;
      for (let i = 0; i < frames && (still < 3 || !onScreen()); i += 1) {
        await frame();
        const now = `${window.scrollX},${window.scrollY}`;
        still = now === last ? still + 1 : 0;
        last = now;
      }
    };
    await rest(60);
    if (onScreen()) return;
    (document.activeElement as HTMLElement).scrollIntoView({ block: "nearest", inline: "nearest" });
    await rest(300);
  });

const focusState = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    if (!active || active === document.body || active === document.documentElement) return null;
    const box = active.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const rects = Array.from(active.getClientRects());
    const points: [number, number][] = [];
    for (const rect of rects.length > 0 ? rects : [box])
      for (const fx of [0.1, 0.5, 0.9])
        for (const fy of [0.2, 0.5, 0.8])
          points.push([rect.left + rect.width * fx, rect.top + rect.height * fy]);
    const visible = points.some(([x, y]) => {
      if (x < 0 || y < 0 || x >= vw || y >= vh) return false;
      const hit = document.elementFromPoint(x, y);
      return hit != null && (active === hit || active.contains(hit));
    });
    return {
      index: active.getAttribute("data-kb"),
      describe: `${active.tagName.toLowerCase()} "${(active.textContent || active.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40)}"`,
      visible,
      box: { x: box.left, y: box.top, width: box.width, height: box.height },
    };
  });

const finishTransitions = (page: Page) =>
  page.evaluate(() =>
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

const showsFocus = async (page: Page) => {
  await page.evaluate(() =>
    (document.activeElement as HTMLElement).scrollIntoView({ block: "center", inline: "nearest" })
  );
  await scrollRest(page);
  const box = await page.evaluate(() => {
    const rect = document.activeElement!.getBoundingClientRect();
    return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
  });
  const viewport = page.viewportSize()!;
  const x = Math.max(0, box.x - 6);
  const y = Math.max(0, box.y - 6);
  const clip = {
    x,
    y,
    width: Math.min(viewport.width, box.x + box.width + 6) - x,
    height: Math.min(viewport.height, box.y + box.height + 6) - y,
  };
  if (clip.width < 1 || clip.height < 1) return false;
  await finishTransitions(page);
  const focused = await page.screenshot({ clip, animations: "disabled" });
  const restore = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement;
    active.blur();
    return active.getAttribute("data-kb");
  });
  await finishTransitions(page);
  const unfocused = await page.screenshot({ clip, animations: "disabled" });
  await page.evaluate((index) => {
    document.querySelector<HTMLElement>(`[data-kb="${index}"]`)?.focus({ preventScroll: true });
  }, restore);
  return !focused.equals(unfocused);
};

const viewportFor = (width: number) => ({ width, height: width === 1024 ? 768 : 900 });

interface WalkResult {
  positive: string[];
  missed: string[];
  hidden: string[];
  noIndicator: string[];
  unmarked: string[];
}

const CLEAN_WALK: WalkResult = {
  positive: [],
  missed: [],
  hidden: [],
  noIndicator: [],
  unmarked: [],
};

const walk = async (
  page: Page,
  browserName: BrowserName,
  path: string,
  width: number,
  checkIndicator = width === 1024
): Promise<WalkResult> => {
  await page.goto(path);
  await settle(page);
  await loadIslands(page);
  const { count, positive } = await markTabbables(page);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const reached = new Set<string>();
  const hidden: string[] = [];
  const noIndicator: string[] = [];
  const unmarked: string[] = [];
  for (let step = 0; step < count * 2 + 10; step += 1) {
    await page.keyboard.press(tabKey(browserName), KEY_HOLD);
    await scrollRest(page);
    const state = await focusState(page);
    if (!state) continue;
    if (state.index === null) {
      unmarked.push(state.describe);
      continue;
    }
    if (reached.has(state.index)) break;
    reached.add(state.index);
    if (!state.visible) hidden.push(state.describe);
    else if (checkIndicator && !(await showsFocus(page))) {
      noIndicator.push(state.describe);
    }
  }
  const missed = await page.evaluate(
    (seen) =>
      Array.from(document.querySelectorAll<HTMLElement>("[data-kb]"))
        .filter((element) => !seen.includes(element.getAttribute("data-kb")!))
        .map((element) => element.outerHTML.slice(0, 120)),
    [...reached]
  );
  const result = { positive, missed, hidden, noIndicator, unmarked };
  record(`keyboard__${browserName}__${width}__${path.replace(/\//g, "_")}`, {
    count,
    reached: reached.size,
    ...result,
  });
  return result;
};

for (const browserName of BROWSERS) {
  test.describe(`keyboard in ${browserName}`, () => {
    for (const width of [320, 768, 1024]) {
      for (const path of ROUTES) {
        test(`Tab reaches every control on ${path} at ${width}px`, async ({ openPage }) => {
          // A full walk of a long page takes about a minute alone and can pass two in a parallel run.
          test.setTimeout(LONG_WALKS.has(path) ? 240_000 : 120_000);
          const page = await openPage(browserName, { viewport: viewportFor(width) });
          expect(await walk(page, browserName, path, width)).toEqual(CLEAN_WALK);
        });
      }

      test(`Tab reaches every control on every article at ${width}px`, async ({
        openPage,
        request,
      }) => {
        test.setTimeout(300_000);
        const sitemap = await (await request.get("/sitemap.xml")).text();
        const articles = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
          .map((match) => new URL(match[1]).pathname)
          .filter((path) => path.startsWith("/writing/"));
        expect(articles.length).toBeGreaterThan(0);
        const page = await openPage(browserName, { viewport: viewportFor(width) });
        const failures: Record<string, WalkResult> = {};
        for (const path of articles) {
          const result = await walk(page, browserName, path, width, false);
          if (JSON.stringify(result) !== JSON.stringify(CLEAN_WALK)) failures[path] = result;
        }
        expect(failures).toEqual({});
      });
    }

    for (const width of [320, 768, 1024]) {
      for (const reducedMotion of ["no-preference", "reduce"] as const) {
        test(`Tab and Shift+Tab bring a barely visible rail link fully into view at ${width}px with ${reducedMotion} motion`, async ({
          openPage,
        }) => {
          test.setTimeout(120_000);
          const page = await openPage(browserName, { viewport: viewportFor(width), reducedMotion });
          const failures: string[] = [];
          for (const path of ROUTES.filter((route) => route.startsWith("/portfolio/"))) {
            await page.goto(path);
            await settle(page);
            const list = page.locator("nav:has(a[href='#context']) ol");
            await list.scrollIntoViewIfNeeded();
            const links = list.locator("a");
            const count = await links.count();
            for (let index = 0; index < count - 1; index += 1) {
              for (const shift of [false, true]) {
                const from = links.nth(shift ? index + 1 : index);
                const to = links.nth(shift ? index : index + 1);
                await from.focus();
                await to.evaluate(
                  (link, edge) => {
                    const list = link.closest("ol")!;
                    const port = list.getBoundingClientRect().left + list.clientLeft;
                    const box = link.getBoundingClientRect();
                    list.scrollLeft =
                      edge === "start"
                        ? Math.ceil(box.left - port + list.scrollLeft - list.clientWidth)
                        : Math.floor(box.right - port + list.scrollLeft);
                  },
                  shift ? "end" : "start"
                );
                await page.keyboard.press(tabKey(browserName, shift), KEY_HOLD);
                const clipped = await to.evaluate((link) => {
                  if (link !== document.activeElement) return "not focused";
                  const list = link.closest("ol")!;
                  const left = list.getBoundingClientRect().left + list.clientLeft;
                  const right = left + list.clientWidth;
                  const box = link.getBoundingClientRect();
                  const atStart = list.scrollLeft <= 0;
                  const atEnd = list.scrollLeft >= list.scrollWidth - list.clientWidth;
                  const fitsLeft = box.left >= left || (atStart && left - box.left < 1);
                  const fitsRight = box.right <= right || (atEnd && box.right - right < 1);
                  return fitsLeft && fitsRight
                    ? null
                    : `[${box.left}, ${box.right}] outside [${left}, ${right}]`;
                });
                if (clipped)
                  failures.push(
                    `${path} ${shift ? "Shift+Tab" : "Tab"} to ${index + (shift ? 0 : 1)}: ${clipped}`
                  );
              }
            }
          }
          expect(failures).toEqual([]);
        });
      }
    }

    test("the skip link is the first stop and moves focus to the main content", async ({
      openPage,
    }) => {
      const page = await openPage(browserName, { viewport: { width: 390, height: 844 } });
      await page.goto("/portfolio");
      await settle(page);
      await page.keyboard.press(tabKey(browserName), KEY_HOLD);
      const skip = page.getByRole("link", { name: /skip to/i });
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await page.keyboard.press("Enter", KEY_HOLD);
      await expect(page.locator("#main-content")).toBeFocused();
    });

    test("a route change moves focus to the new page's main content", async ({ openPage }) => {
      const page = await openPage(browserName, { viewport: { width: 1024, height: 768 } });
      await page.goto("/");
      await settle(page);
      const link = page.locator("header nav").getByRole("link", { name: "Writing", exact: true });
      await link.focus();
      await page.keyboard.press("Enter", KEY_HOLD);
      await expect(page).toHaveURL(/\/writing$/);
      await expect(page.locator("#main-content")).toBeFocused();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      await page.keyboard.press(tabKey(browserName), KEY_HOLD);
      const next = await page.evaluate(
        () =>
          !!document.activeElement &&
          document.getElementById("main-content")!.contains(document.activeElement)
      );
      expect(next, "Tab after a route change stays in the new main content").toBe(true);
    });

    test("the 404 page focuses its main content and keeps the site navigation", async ({
      openPage,
    }) => {
      const page = await openPage(browserName, { viewport: { width: 390, height: 844 } });
      const response = await page.goto("/this-page-does-not-exist");
      expect(response?.status()).toBe(404);
      await settle(page);
      await expect(page.locator("#main-content")).toBeFocused();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await page.keyboard.press(tabKey(browserName), KEY_HOLD);
      const inMain = await page.evaluate(() =>
        document.getElementById("main-content")!.contains(document.activeElement)
      );
      expect(inMain, "Tab from the focused 404 content stays in it").toBe(true);
    });

    for (const width of [320, MENU_MAX_WIDTH]) {
      test(`the site menu takes focus, closes on Escape and returns focus at ${width}px`, async ({
        openPage,
      }) => {
        const page = await openPage(browserName, { viewport: { width, height: 900 } });
        await page.goto("/portfolio");
        await settle(page);
        const open = page.getByRole("button", { name: "Open menu" });
        await open.focus();
        await page.keyboard.press("Enter", KEY_HOLD);
        const panel = page.locator("#site-menu");
        await expect(panel).toBeVisible();
        const close = page.getByRole("button", { name: "Close menu" });
        await expect(close).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press(tabKey(browserName), KEY_HOLD);
        await expect(panel.getByRole("link").first()).toBeFocused();
        await page.keyboard.press("Escape", KEY_HOLD);
        await expect(panel).toBeHidden();
        await expect(open).toBeFocused();

        await page.keyboard.press("Enter", KEY_HOLD);
        await expect(panel).toBeVisible();
        await panel.getByRole("link", { name: "Writing" }).focus();
        await page.keyboard.press("Enter", KEY_HOLD);
        await expect(page).toHaveURL(/\/writing$/);
        await expect(panel).toBeHidden();
        await expect(page.locator("#main-content")).toBeFocused();
      });
    }

    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      test(`the screenshot dialog traps focus, pans by key and restores the page at ${viewport.width}px`, async ({
        openPage,
      }) => {
        const page = await openPage(browserName, { viewport });
        await page.goto("/portfolio/ledgerguard");
        await settle(page);
        const opener = page.locator("#main-content button[aria-haspopup='dialog']").nth(1);
        await opener.focus();
        await finishTransitions(page);
        const scrollY = await page.evaluate(() => window.scrollY);
        await page.keyboard.press("Enter", KEY_HOLD);
        const dialog = page.locator("dialog[open]");
        await expect(dialog).toBeVisible();
        const close = dialog.getByRole("button");
        const pane: Locator = dialog.locator("div:has(> img)");
        await expect(close).toBeFocused();

        const stops: string[] = [];
        for (const shift of [false, false, false, true, true]) {
          await page.keyboard.press(tabKey(browserName, shift), KEY_HOLD);
          stops.push(
            await page.evaluate(() => {
              const active = document.activeElement;
              if (!active || active === document.body) return "body";
              if (!active.closest("dialog[open]")) return `outside: ${active.tagName}`;
              return active.tagName === "BUTTON" ? "close" : "image";
            })
          );
        }
        expect(stops.filter((stop) => stop.startsWith("outside"))).toEqual([]);
        expect(stops).toContain("image");

        await pane.focus();
        await expect(pane).toBeFocused();
        const wide = await pane.evaluate((element) => element.scrollWidth > element.clientWidth);
        if (wide) {
          for (let index = 0; index < 3; index += 1)
            await page.keyboard.press("ArrowRight", KEY_HOLD);
          await expect
            .poll(() => pane.evaluate((element) => element.scrollLeft))
            .toBeGreaterThan(0);
        }

        await page.keyboard.press("Escape", KEY_HOLD);
        await expect(dialog).toHaveCount(0);
        await expect(opener).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);

        await page.keyboard.press("Enter", KEY_HOLD);
        await expect(dialog).toBeVisible();
        const box = (await dialog.boundingBox())!;
        const outside =
          box.y > 4
            ? { x: box.x + box.width / 2, y: box.y / 2 }
            : { x: box.x / 2, y: box.y + box.height / 2 };
        await page.mouse.click(outside.x, outside.y);
        await expect(dialog).toHaveCount(0);
        await expect(opener).toBeFocused();
        expect(await page.evaluate(() => window.scrollY)).toBe(scrollY);
      });
    }
  });
}
