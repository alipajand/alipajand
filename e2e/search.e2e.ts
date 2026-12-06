import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { SEARCH_INDEX_PATH } from "../data/search";

import { AXE_DISABLED_RULES, AXE_TAGS } from "./qualityGates";
import { horizontalOverflow, isConsoleProblem, settle } from "./support";

const searchButton = (page: Page) =>
  page.locator("header").getByRole("button", { name: /^Search/ });
const palette = (page: Page) => page.getByRole("dialog", { name: "Search the site" });
const combobox = (page: Page) => palette(page).getByRole("combobox");
const listbox = (page: Page) => palette(page).getByRole("listbox");

const openFromButton = async (page: Page) => {
  await searchButton(page).click();
  await expect(combobox(page)).toBeFocused();
  await expect(listbox(page)).toBeVisible();
};

const activeOption = (page: Page) =>
  page.evaluate(() => {
    const input = document.querySelector("[role='combobox']");
    const id = input?.getAttribute("aria-activedescendant");
    const option = id ? document.getElementById(id) : null;
    return option
      ? {
          selected: option.getAttribute("aria-selected"),
          text: option.firstElementChild?.textContent,
        }
      : null;
  });

test.describe("search palette", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("downloads nothing until the reader reaches for it", async ({ page }) => {
    const requested: string[] = [];
    page.on("request", (request) => requested.push(new URL(request.url()).pathname));
    await page.goto("/portfolio");
    await settle(page);
    expect(requested).not.toContain(SEARCH_INDEX_PATH);

    await searchButton(page).hover();
    await expect.poll(() => requested).toContain(SEARCH_INDEX_PATH);
  });

  test("opens from the button, follows the combobox pattern and closes back to the button", async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("console", (message) => {
      if (isConsoleProblem(message)) problems.push(message.text());
    });
    await page.goto("/portfolio");
    await settle(page);
    await expect(searchButton(page)).toHaveAttribute("aria-haspopup", "dialog");
    await openFromButton(page);

    const input = combobox(page);
    await expect(input).toHaveAttribute("aria-expanded", "true");
    await expect(input).toHaveAttribute("aria-autocomplete", "list");
    const controls = await input.getAttribute("aria-controls");
    expect(await listbox(page).getAttribute("id")).toBe(controls);
    await expect(listbox(page).getByRole("group", { name: "Pages" })).toBeVisible();
    expect(await activeOption(page)).toMatchObject({ selected: "true", text: "Home" });

    await page.keyboard.press("ArrowUp");
    const last = await listbox(page)
      .getByRole("option")
      .last()
      .locator("span")
      .first()
      .textContent();
    expect(await activeOption(page)).toMatchObject({ selected: "true", text: last });
    await page.keyboard.press("ArrowDown");
    expect(await activeOption(page)).toMatchObject({ text: "Home" });

    const stops: string[] = [];
    for (let index = 0; index < 4; index += 1) {
      await page.keyboard.press("Tab");
      stops.push(
        await page.evaluate(() => {
          const active = document.activeElement;
          if (!active || active === document.body) return "browser";
          return active.closest("dialog[open]") ? "dialog" : `outside: ${active.tagName}`;
        })
      );
    }
    expect(stops.filter((stop) => stop.startsWith("outside"))).toEqual([]);
    expect(stops).toContain("dialog");

    await page.keyboard.press("Escape");
    await expect(palette(page)).toBeHidden();
    await expect(searchButton(page)).toBeFocused();
    expect(problems).toEqual([]);
  });

  test("opens with the platform shortcut, but not while typing in a field", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await page.locator("#contact-name").focus();
    await page.keyboard.press("ControlOrMeta+K");
    await expect(palette(page)).toBeHidden();

    await page.locator("#main-content").focus();
    await page.keyboard.press("ControlOrMeta+K");
    await expect(combobox(page)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+K");
    await expect(palette(page)).toBeHidden();
  });

  test("ranks, highlights and opens a result from the keyboard, then lists it as recent", async ({
    page,
  }) => {
    await page.goto("/writing");
    await settle(page);
    await openFromButton(page);
    await page.keyboard.type("ledgerguard");
    const group = listbox(page).getByRole("group").first();
    await expect(group).toHaveAccessibleName("Case studies");
    const first = group.getByRole("option").first();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await expect(first.locator("mark").first()).toHaveText(/ledgerguard/i);
    await expect(palette(page).getByRole("status")).toHaveText(/\d+ results?/);

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/portfolio\/ledgerguard$/);
    await expect(palette(page)).toBeHidden();

    await searchButton(page).click();
    const recent = listbox(page).getByRole("group", { name: "Recent" });
    await expect(recent.getByRole("option").first()).toContainText("LedgerGuard");
  });

  test("opens a result and closes from the pointer", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await openFromButton(page);
    await palette(page).getByRole("button", { name: "Close" }).click();
    await expect(palette(page)).toBeHidden();

    await openFromButton(page);
    await page.keyboard.type("principles");
    await listbox(page)
      .getByRole("option", { name: /Engineering Principles/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/engineering-principles$/);
  });

  test("says when nothing matches", async ({ page }) => {
    await page.goto("/");
    await settle(page);
    await openFromButton(page);
    await page.keyboard.type("qqzzxv");
    await expect(listbox(page)).toHaveCount(0);
    await expect(combobox(page)).toHaveAttribute("aria-expanded", "false");
    await expect(combobox(page)).not.toHaveAttribute("aria-activedescendant");
    await expect(palette(page).getByRole("status")).toContainText("Nothing matches “qqzzxv”");
  });

  for (const colorScheme of ["dark", "light"] as const) {
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 1440, height: 900 },
    ]) {
      test(`has no axe violations open with results in the ${colorScheme} theme at ${viewport.width}px`, async ({
        browser,
        baseURL,
      }) => {
        const context = await browser.newContext({ baseURL, colorScheme, viewport });
        const page = await context.newPage();
        await page.goto("/portfolio");
        await settle(page);
        await openFromButton(page);
        await page.keyboard.type("design");
        await expect(listbox(page).getByRole("option").first()).toBeVisible();
        await palette(page).evaluate((dialog) =>
          Promise.all(dialog.getAnimations().map((animation) => animation.finished))
        );
        const box = (await palette(page).boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
        expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
        const results = await new AxeBuilder({ page })
          .withTags(AXE_TAGS)
          .disableRules(AXE_DISABLED_RULES)
          .analyze();
        expect(results.violations.map((violation) => violation.id)).toEqual([]);
        await context.close();
      });
    }
  }

  test("leaves the header search out without JavaScript", async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL,
      javaScriptEnabled: false,
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.goto("/portfolio");
    await expect(searchButton(page)).toBeHidden();
    const primary = page.getByRole("navigation", { name: "Primary" }).first();
    await expect(primary.getByRole("link", { name: "Writing" })).toBeVisible();
    await context.close();
  });
});

test.describe("search palette on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("opens from the header next to the menu button and fits the screen", async ({ page }) => {
    await page.goto("/writing");
    await settle(page);
    const button = searchButton(page);
    const menu = page.getByRole("button", { name: "Open menu" });
    await expect(button).toBeVisible();
    await expect(menu).toBeVisible();
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    await button.tap();
    await expect(combobox(page)).toBeFocused();
    await page.keyboard.type("tallyfolio");
    await listbox(page).getByRole("option").first().tap();
    await expect(page).toHaveURL(/\/portfolio\/tallyfolio$/);
  });
});
