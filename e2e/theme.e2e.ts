import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { AUDIT_ROUTES, settle } from "./support";

/**
 * Light, dark and system themes (D-03). Every other suite pins the dark reference theme; this
 * one covers the system default, the switch, persistence, no flash before paint, the no-JS
 * fallback and accessibility in the light theme.
 */

const INK = { dark: "rgb(15, 15, 14)", light: "rgb(243, 243, 238)" } as const;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const themeOf = (page: Page) =>
  page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    preference: document.documentElement.dataset.themePreference,
    ground: getComputedStyle(document.body).backgroundColor,
    stored: window.localStorage.getItem("theme"),
  }));

const themeSwitch = (page: Page) => page.getByRole("group", { name: "Theme" });

test.describe("theme", () => {
  test("should follow the system scheme when nothing is stored", async ({ browser, baseURL }) => {
    for (const scheme of ["light", "dark"] as const) {
      const context = await browser.newContext({ baseURL, colorScheme: scheme });
      const page = await context.newPage();
      await page.goto("/");
      expect(await themeOf(page)).toEqual({
        theme: scheme,
        preference: "system",
        ground: INK[scheme],
        stored: null,
      });
      await expect(themeSwitch(page).getByRole("radio", { name: "System" })).toBeChecked();
      await context.close();
    }
  });

  test("should paint a stored theme before the body exists, with no flash", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ baseURL, colorScheme: "dark" });
    await context.addInitScript(() => {
      window.localStorage.setItem("theme", "light");
      const seen: string[] = [];
      (window as unknown as { __themes: string[] }).__themes = seen;
      const record = () => seen.push(document.documentElement.dataset.theme ?? "none");
      new MutationObserver(() => {
        if (document.body && seen.length === 0) record();
      }).observe(document, { childList: true, subtree: true });
      requestAnimationFrame(record);
    });
    const page = await context.newPage();
    await page.goto("/portfolio/ledgerguard");
    const seen = await page.evaluate(() => (window as unknown as { __themes: string[] }).__themes);
    expect(seen.length).toBeGreaterThan(0);
    expect(new Set(seen)).toEqual(new Set(["light"]));
    expect((await themeOf(page)).ground).toBe(INK.light);
    await context.close();
  });

  test("should persist a choice across reloads and forget it for system", async ({ page }) => {
    await page.goto("/");
    await themeSwitch(page).getByRole("radio", { name: "Light" }).click();
    expect(await themeOf(page)).toMatchObject({ theme: "light", stored: "light" });
    await expect.poll(async () => (await themeOf(page)).ground).toBe(INK.light);
    const meta = page.locator('meta[name="theme-color"]').first();
    await expect(meta).toHaveAttribute("content", "#f3f3ee");

    await page.reload();
    expect(await themeOf(page)).toMatchObject({ theme: "light", preference: "light" });
    await expect(themeSwitch(page).getByRole("radio", { name: "Light" })).toBeChecked();

    await themeSwitch(page).getByRole("radio", { name: "System" }).click();
    expect(await themeOf(page)).toMatchObject({ theme: "dark", stored: null });
  });

  test("should move between options with the arrow keys", async ({ page }) => {
    await page.goto("/");
    const system = themeSwitch(page).getByRole("radio", { name: "System" });
    await system.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(themeSwitch(page).getByRole("radio", { name: "Dark" })).toBeFocused();
    await expect(themeSwitch(page).getByRole("radio", { name: "Dark" })).toBeChecked();
    expect((await themeOf(page)).stored).toBe("dark");
    await page.keyboard.press("ArrowLeft");
    expect(await themeOf(page)).toMatchObject({ theme: "light", stored: "light" });
  });

  test("should follow a live system change only while on system", async ({ page }) => {
    await page.goto("/");
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(async () => (await themeOf(page)).theme).toBe("light");
    await expect.poll(async () => (await themeOf(page)).ground).toBe(INK.light);

    await themeSwitch(page).getByRole("radio", { name: "Dark" }).click();
    await page.emulateMedia({ colorScheme: "light" });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.emulateMedia({ colorScheme: "light" });
    expect((await themeOf(page)).theme).toBe("dark");
  });

  test("should follow the system without JavaScript and hide the switch", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      colorScheme: "light",
      javaScriptEnabled: false,
    });
    const page = await context.newPage();
    await page.goto("/");
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      INK.light
    );
    await expect(themeSwitch(page)).toBeHidden();
    await context.close();
  });

  test("should keep the switch inside the open menu on phones", async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL,
      colorScheme: "dark",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto("/");
    await expect(themeSwitch(page)).toBeHidden();
    await page.getByRole("button", { name: /open menu/i }).click();
    await expect(themeSwitch(page)).toBeVisible();
    await themeSwitch(page).getByRole("radio", { name: "Light" }).click();
    expect((await themeOf(page)).theme).toBe("light");
    const box = await themeSwitch(page).locator("label").first().boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
    await context.close();
  });
});

test.describe("light theme accessibility", () => {
  test.use({ colorScheme: "light" });

  for (const route of AUDIT_ROUTES) {
    test(`should pass axe on ${route.name} in the light theme`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(route.status ?? 200);
      expect((await themeOf(page)).theme).toBe("light");
      await settle(page);
      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(
        results.violations.map((violation) => ({
          id: violation.id,
          targets: violation.nodes.map((node) => node.target.join(" ")),
        }))
      ).toEqual([]);
    });
  }
});
