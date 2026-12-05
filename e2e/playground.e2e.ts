import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

import { ACCESSIBILITY_DISCLAIMER } from "../data/designSystem/accessibilityLab";
import { CONFIRM_COPY } from "../data/designSystem/compositions";
import { DIALOG_CLOSE_LABEL } from "../data/pageChrome";
import { PLAYGROUND_LABS } from "../data/playground";
import { loadIslands, settle } from "./support";

const INDEX = "/playground";
const LAB = "/playground/design-system";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const violations = async (page: Page, include?: string) => {
  const builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder.include(include);
  return (await builder.analyze()).violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));
};

const workbench = (page: Page) => page.locator("#component-workbench");
const frame = (page: Page) => page.locator("[data-preview-theme]");
const option = (page: Page, legend: string, name: string) =>
  workbench(page).getByRole("group", { name: legend, exact: true }).getByRole("radio", { name });

const openWorkbench = async (page: Page, path = LAB) => {
  await page.goto(path);
  await settle(page);
  await workbench(page).scrollIntoViewIfNeeded();
  await expect(frame(page)).toBeVisible();
};

const backgroundOf = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor);

test.describe(INDEX, () => {
  test("lists every lab without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(INDEX);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Playground");
    for (const lab of PLAYGROUND_LABS) {
      await expect(page.getByRole("link", { name: lab.title, exact: true })).toHaveAttribute(
        "href",
        lab.href
      );
    }
    await context.close();
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`has no axe violations in the ${colorScheme} theme`, async ({ browser }) => {
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await page.goto(INDEX);
      await settle(page);
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }
});

test.describe(LAB, () => {
  test("reads completely without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(LAB);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design system");
    for (const id of ["workbench", "components", "foundations", "accessibility", "compositions"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    const islands = page.locator("[data-island]");
    expect(await islands.count()).toBeGreaterThan(1);
    for (const island of await islands.all()) {
      await expect(island).toHaveAttribute("data-island", "static");
    }
    await expect(page.getByText(/JavaScript is off/).first()).toBeVisible();
    await expect(page.getByText(ACCESSIBILITY_DISCLAIMER[1])).toBeVisible();
    await expect(page.locator("#components table").first()).toBeVisible();
    await context.close();
  });

  test("loads the examples chunk only when an example comes near the viewport", async ({
    page,
  }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto(LAB);
    await settle(page);
    const example = page.locator("#accessibility [data-island]").first();
    await expect(example).toHaveAttribute("data-island", "static");
    const before = scripts.length;
    await example.scrollIntoViewIfNeeded();
    await expect(example).toHaveAttribute("data-island", "interactive");
    expect(scripts.length).toBeGreaterThan(before);
  });

  test("changes component, props and conditions from the keyboard alone", async ({ page }) => {
    await openWorkbench(page);
    const picker = workbench(page).getByRole("combobox", { name: "Component" });
    await picker.focus();
    await picker.selectOption("switch");
    await expect(frame(page)).toHaveAttribute("aria-label", "Preview: Switch");
    await expect(page).toHaveURL(/component=switch/);

    await option(page, "Theme", "Page").focus();
    await page.keyboard.press("ArrowRight");
    await expect(option(page, "Theme", "Light")).toBeFocused();
    await expect(frame(page)).toHaveAttribute("data-preview-theme", "light");

    await option(page, "Direction", "LTR").focus();
    await page.keyboard.press("ArrowRight");
    await expect(frame(page)).toHaveAttribute("dir", "rtl");

    const code = workbench(page).getByRole("region", { name: "Generated usage code" });
    await code.focus();
    await expect(code).toBeFocused();
    await expect(code).toContainText("<Switch");

    await workbench(page).getByRole("button", { name: "Reset workbench" }).focus();
    await page.keyboard.press("Enter");
    await expect(frame(page)).toHaveAttribute("aria-label", "Preview: Button");
    await expect(frame(page)).toHaveAttribute("data-preview-theme", "page");
    await expect(frame(page)).toHaveAttribute("dir", "ltr");
  });

  test("re-themes the preview, flips its direction and constrains its width", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      colorScheme: "dark",
      viewport: { width: 1280, height: 900 },
    });
    const page = await context.newPage();
    await openWorkbench(page);
    const pageBackground = await backgroundOf(frame(page));

    await option(page, "Theme", "Light").click();
    await expect(frame(page)).toHaveAttribute("data-preview-theme", "light");
    await expect.poll(() => backgroundOf(frame(page))).not.toBe(pageBackground);
    await option(page, "Theme", "Dark").click();
    await expect.poll(() => backgroundOf(frame(page))).toBe(pageBackground);

    await option(page, "Direction", "RTL").click();
    await expect(frame(page)).toHaveAttribute("dir", "rtl");

    await option(page, "Width", "375").click();
    await expect
      .poll(() => frame(page).evaluate((element) => element.getBoundingClientRect().width))
      .toBe(375);
    await option(page, "Width", "Custom").click();
    await expect(workbench(page).getByRole("slider", { name: "Custom width" })).toBeVisible();
    await context.close();
  });

  test("toggles a previewed switch from a click on its track", async ({ page }) => {
    await openWorkbench(page, `${LAB}?component=switch`);
    const control = frame(page).getByRole("switch");
    const before = await control.isChecked();
    const track = await frame(page).locator("[class*='track']").boundingBox();
    expect(track).not.toBeNull();
    await page.mouse.click(track!.x + track!.width / 2, track!.y + track!.height / 2);
    await expect(control).toBeChecked({ checked: !before });
  });

  test("traps focus in the confirmation dialog and restores it on close", async ({ page }) => {
    await page.goto(LAB);
    await settle(page);
    const example = page.locator("#composition-confirm");
    await example.scrollIntoViewIfNeeded();
    const opener = example.getByRole("button", { name: CONFIRM_COPY.delete("web-app") });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: CONFIRM_COPY.title });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: CONFIRM_COPY.cancel })).toBeFocused();

    // The page behind a modal dialog is inert, so Tab moves between the dialog's controls and the
    // browser's own UI (the body, from the page's side) and never reaches the page.
    const visited = new Set<string>();
    for (let press = 0; press < 8; press += 1) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => {
        const active = document.activeElement;
        if (!active || active === document.body) return "browser";
        return active.closest("dialog[open]") ? (active.textContent ?? "") : "page";
      });
      expect(focus, `focus after press ${press + 1}`).not.toBe("page");
      visited.add(focus);
    }
    for (const name of [DIALOG_CLOSE_LABEL, CONFIRM_COPY.cancel, CONFIRM_COPY.confirm]) {
      expect(visited, name).toContain(name);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();

    await opener.click();
    await dialog.getByRole("button", { name: CONFIRM_COPY.confirm }).click();
    await expect(example.getByRole("heading", { name: CONFIRM_COPY.heading })).toBeFocused();
    await expect(example.getByText(CONFIRM_COPY.deleted("web-app"))).toBeVisible();
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`has no axe violations with every example loaded in the ${colorScheme} theme`, async ({
      browser,
    }) => {
      test.setTimeout(90_000);
      const context = await browser.newContext({ colorScheme });
      const page = await context.newPage();
      await page.goto(LAB);
      await settle(page);
      await loadIslands(page);
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }

  test("has no axe violations in the right-to-left preview of each theme", async ({ browser }) => {
    // Without transitions, axe reads the settled colours rather than a mid-transition frame.
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await openWorkbench(page);
    await option(page, "Direction", "RTL").click();
    for (const theme of ["Light", "Dark"]) {
      await option(page, "Theme", theme).click();
      await expect(frame(page)).toHaveAttribute("dir", "rtl");
      expect(await violations(page, "#component-workbench"), theme).toEqual([]);
    }
    await context.close();
  });

  test("stops transitions under reduced motion, on the page and in the preview", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(LAB);
    await settle(page);
    const motion = page.locator("#a11y-motion");
    await motion.scrollIntoViewIfNeeded();
    await expect(motion.locator("[data-island]")).toHaveAttribute("data-island", "interactive");
    await expect(motion.getByText(/reduced motion is on/i).first()).toBeVisible();
    const durations = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main *"))
        .map((element) => getComputedStyle(element).transitionDuration)
        .filter((duration) => duration.split(",").some((part) => parseFloat(part) > 0))
    );
    expect(durations).toEqual([]);
    await context.close();

    const normal = await browser.newPage();
    await openWorkbench(normal, `${LAB}?component=switch`);
    await option(normal, "Motion", "Reduce").click();
    await expect(frame(normal)).toHaveAttribute("data-motion", "reduce");
    const inside = await frame(normal).evaluate((element) =>
      Array.from(element.querySelectorAll("*")).map(
        (child) => getComputedStyle(child).transitionDuration
      )
    );
    expect(inside.every((duration) => parseFloat(duration) === 0)).toBe(true);
    await normal.close();
  });
});
