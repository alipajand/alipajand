import {
  expect,
  type ConsoleMessage,
  type Page,
  type PageAssertionsToHaveScreenshotOptions,
  test,
} from "@playwright/test";

// Next preloads the CSS of routes a visitor may open next (prefetched links, the not-found
// boundary) and Chrome warns when it goes unused; a route's own stylesheets are linked instead.
const UNUSED_ROUTE_CSS_PRELOAD =
  /^The resource \S+\/_next\/static\/chunks\/[\w-]+\.css was preloaded using link preload but not used within a few seconds from the window's load event\./;

// Keep the Topics opt-out for browsers that recognize it.
export const isConsoleProblem = (message: ConsoleMessage) =>
  (message.type() === "error" || message.type() === "warning") &&
  message.text() !==
    "Error with Permissions-Policy header: Unrecognized feature: 'browsing-topics'." &&
  !UNUSED_ROUTE_CSS_PRELOAD.test(message.text());

export const visualBaseline = (name: string) =>
  ({ tag: "@visual", annotation: { type: "baseline", description: `${name}.png` } }) as const;

/**
 * Loads and decodes every image before a capture. A full-page capture lays out content below the
 * fold, which starts lazy images mid-capture (with or without JavaScript), and the optimizer can
 * take seconds to answer its first request on a cold server; either way the first screenshot
 * shows an empty frame where the second shows the picture.
 */
export const decodeImages = async (page: Page): Promise<void> => {
  await page.evaluate(() =>
    Promise.all(
      Array.from(document.images, async (image) => {
        image.loading = "eager";
        if (!image.complete) {
          await new Promise((resolve) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
          });
        }
        if (image.naturalWidth > 0) await image.decode().catch(() => undefined);
      })
    ).then(() => undefined)
  );
};

export const expectBaseline = async (
  page: Page,
  options: PageAssertionsToHaveScreenshotOptions = {}
): Promise<void> => {
  const baselines = test.info().annotations.filter((annotation) => annotation.type === "baseline");
  if (baselines.length !== 1 || !baselines[0].description) {
    throw new Error("Declare exactly one baseline with visualBaseline(name)");
  }
  await decodeImages(page);
  await expect(page).toHaveScreenshot(baselines[0].description, options);
};

export const PAGES = [
  { name: "home", path: "/" },
  { name: "portfolio", path: "/portfolio" },
] as const;

export const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1280, height: 800 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 375, height: 812 },
  { width: 320, height: 720 },
] as const;

/**
 * Waits until no finite animation or transition is running. Contrast checks sample computed
 * colours, so a link caught halfway through its hover or current-state fade reads as a failure.
 * A state change can start a transition a frame or two after the action that caused it, so this
 * keeps looking every other frame until nothing is running.
 *
 * It reads play states rather than awaiting `finished`: WebKit can start a transition inside a
 * closed <details> and never settle its promise, though the play state turns to finished.
 */
export const finishTransitions = async (page: Page): Promise<void> => {
  await page.evaluate(async () => {
    const frames = () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
    const running = () =>
      document
        .getAnimations()
        .some(
          (animation) =>
            animation.playState === "running" &&
            animation.timeline instanceof DocumentTimeline &&
            animation.effect?.getTiming().iterations !== Infinity
        );
    const deadline = performance.now() + 10_000;
    do await frames();
    while (running() && performance.now() < deadline);
  });
};

/**
 * Network idle can come before React has hydrated a large page on a busy machine. The first
 * frame after hydration then changes the page under a check: a chapter rail or a contents list
 * marks its current entry and a scroll scene picks its step, each starting a transition. The
 * header's scroll progress is written in that same frame, so its value marks a hydrated page.
 */
export const settle = async (page: Page): Promise<void> => {
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(
    () => !document.getElementById("top") || document.querySelector("#top [style*='--p']") !== null
  );
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      )
  );
};

/**
 * `next start` hands the browser the `stale-while-revalidate` meant for a CDN. After a reload,
 * Chromium answers the router's link prefetches from that stale cache and holds each background
 * revalidation open for about 30 seconds, so the page never reaches network idle. Clearing the
 * cache is not enough, because prefetches still in flight refill it, so the cache stays off for
 * the rest of the page's life.
 */
export const reloadWithoutStaleCache = async (page: Page): Promise<void> => {
  if (page.context().browser()?.browserType().name() === "chromium") {
    const session = await page.context().newCDPSession(page);
    await session.send("Network.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
  }
  await page.reload();
};

/**
 * Brings each lazily loaded island into view and waits for its interactive version, then
 * returns to the top, so a walk over the page sees the controls a visitor would.
 */
export const loadIslands = async (page: Page): Promise<void> => {
  for (const island of await page.locator("[data-island]").all()) {
    await island.scrollIntoViewIfNeeded();
    await expect(island).toHaveAttribute("data-island", /^(interactive|failed)$/);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await settle(page);
};

export const scrollThrough = async (page: Page): Promise<void> => {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = await page.evaluate(() => window.innerHeight * 0.8);
  for (let y = 0; y < height; y += step) {
    await page.mouse.wheel(0, step);
    await page.waitForTimeout(60);
  }
  await page.evaluate(async () => {
    const rest = async () => {
      let last = Number.NaN;
      while (last !== window.scrollY) {
        last = window.scrollY;
        await new Promise((resolve) => setTimeout(resolve, 150));
      }
    };
    for (let attempt = 0; attempt < 10; attempt += 1) {
      await rest();
      if (window.scrollY === 0) return;
      window.scrollTo(0, 0);
    }
  });
  await page.waitForFunction(() => {
    const progress = document.querySelector<HTMLElement>('header [style*="--p"]');
    return (
      window.scrollY === 0 && (!progress || Number(progress.style.getPropertyValue("--p")) === 0)
    );
  });
  await page.waitForTimeout(200);
};

export interface AuditRoute {
  name: string;
  path: string;
  status?: number;
  family:
    | "home"
    | "portfolio"
    | "case-study"
    | "presentation"
    | "writing"
    | "article"
    | "open-source"
    | "engineering-principles"
    | "engineering-quality"
    | "now"
    | "resume"
    | "playground"
    | "not-found";
}

export const CASE_STUDY_SLUGS = [
  "ledgerguard",
  "tallyfolio",
  "alwaysgeeky",
  "emplifi",
  "controltech",
  "ci-kit",
  "agent-tooling",
  "mapbylaw",
] as const;

export const AUDIT_ARTICLE_SLUGS = [
  "agent-readiness-doctor",
  "agent-instructions-are-code",
  "why-i-automate-code-review-with-mcp",
  "mapbylaw-ai-recommendations",
] as const;

export const AUDIT_ROUTES: readonly AuditRoute[] = [
  { name: "home", path: "/", family: "home" },
  { name: "portfolio", path: "/portfolio", family: "portfolio" },
  ...CASE_STUDY_SLUGS.map((slug) => ({
    name: `case-${slug}`,
    path: `/portfolio/${slug}`,
    family: "case-study" as const,
  })),
  ...CASE_STUDY_SLUGS.map((slug) => ({
    name: `presentation-${slug}`,
    path: `/portfolio/${slug}/presentation`,
    family: "presentation" as const,
  })),
  { name: "writing", path: "/writing", family: "writing" },
  ...AUDIT_ARTICLE_SLUGS.map((slug) => ({
    name: `post-${slug}`,
    path: `/writing/${slug}`,
    family: "article" as const,
  })),
  { name: "open-source", path: "/open-source", family: "open-source" },
  {
    name: "engineering-principles",
    path: "/engineering-principles",
    family: "engineering-principles",
  },
  { name: "engineering-quality", path: "/engineering/quality", family: "engineering-quality" },
  { name: "now", path: "/now", family: "now" },
  { name: "resume", path: "/resume", family: "resume" },
  { name: "playground", path: "/playground", family: "playground" },
  { name: "playground-design-system", path: "/playground/design-system", family: "playground" },
  { name: "playground-architecture", path: "/playground/architecture", family: "playground" },
  { name: "playground-performance", path: "/playground/performance", family: "playground" },
  { name: "playground-ai", path: "/playground/ai", family: "playground" },
  {
    name: "playground-visualization",
    path: "/playground/visualization",
    family: "playground",
  },
  { name: "not-found", path: "/this-page-does-not-exist", status: 404, family: "not-found" },
];

export const FAMILY_ROUTES: readonly AuditRoute[] = AUDIT_ROUTES.filter(
  (route, index) => AUDIT_ROUTES.findIndex((other) => other.family === route.family) === index
);

export interface AuditViewport {
  width: number;
  height: number;
  kind: "mobile" | "tablet" | "desktop";
}

export const AUDIT_VIEWPORTS: readonly AuditViewport[] = [
  { width: 320, height: 568, kind: "mobile" },
  { width: 375, height: 812, kind: "mobile" },
  { width: 390, height: 844, kind: "mobile" },
  { width: 430, height: 932, kind: "mobile" },
  { width: 568, height: 320, kind: "mobile" },
  { width: 844, height: 390, kind: "mobile" },
  { width: 768, height: 1024, kind: "tablet" },
  { width: 820, height: 1180, kind: "tablet" },
  { width: 1024, height: 768, kind: "tablet" },
  { width: 1180, height: 820, kind: "tablet" },
  { width: 1280, height: 800, kind: "desktop" },
  { width: 1440, height: 900, kind: "desktop" },
  { width: 1920, height: 1080, kind: "desktop" },
];

/** The widest viewport where the header folds its links into the menu button. */
export const MENU_MAX_WIDTH = 760;

export const horizontalOverflow = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
