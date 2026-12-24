import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { CURATED_CONTRIBUTIONS } from "../data/contributions";
import snapshot from "../data/contributionsSnapshot.json";
import { contributionKey } from "../utils/contributionSnapshot";
import { settle } from "./support";
import { AXE_TAGS } from "./qualityGates";

const TOTAL = snapshot.contributions.length;
const MERGED = snapshot.contributions.filter((item) => item.status === "merged").length;
// New items arrive with the weekly refresh before their summary is written; only those with
// one get a disclosure.
const CURATED_KEYS = new Set(CURATED_CONTRIBUTIONS.map(contributionKey));
const WITH_SUMMARY = snapshot.contributions.filter((item) =>
  CURATED_KEYS.has(contributionKey(item))
).length;
const CAREER_OPS = snapshot.contributions.filter(
  (item) => item.repository === "career-ops-hq/career-ops"
).length;

const timeline = (page: Page) => page.locator("#contributions");
const entries = (page: Page) => timeline(page).locator("[data-contribution]");
const visibleEntries = (page: Page) => timeline(page).locator("[data-contribution]:visible");
const filters = (page: Page) => page.getByRole("search", { name: "Filter contributions" });
const count = (page: Page) => timeline(page).getByRole("status");

test.describe("open-source contributions", () => {
  test.use({ colorScheme: "dark", viewport: { width: 1440, height: 900 } });

  test("should list every snapshot item with its status and GitHub link", async ({ page }) => {
    await page.goto("/open-source");
    await expect(entries(page)).toHaveCount(TOTAL);
    await expect(count(page)).toHaveText(`${TOTAL} contributions`);
    for (const item of snapshot.contributions) {
      const link = timeline(page).locator(`a[href="${item.url}"]`);
      await expect(link).toHaveCount(1);
      const box = await link.boundingBox();
      expect(box?.width, item.url).toBeGreaterThanOrEqual(24);
      expect(box?.height, item.url).toBeGreaterThanOrEqual(24);
    }
    await expect(timeline(page).locator("time[datetime]").first()).toBeVisible();
    await expect(timeline(page).getByText(/^Status from GitHub as of /)).toBeVisible();
  });

  test("should filter by repository, status and search, and keep the filters in the URL", async ({
    page,
  }) => {
    await page.goto("/open-source");
    await settle(page);

    await filters(page).getByLabel("Repository").selectOption("career-ops-hq/career-ops");
    await expect(visibleEntries(page)).toHaveCount(CAREER_OPS);
    await expect(count(page)).toHaveText(`${CAREER_OPS} of ${TOTAL} contributions`);
    await expect(page).toHaveURL(/\?repo=career-ops-hq%2Fcareer-ops$/);

    await filters(page).getByLabel("Repository").selectOption("");
    await filters(page).getByRole("radio", { name: "Merged" }).check();
    await expect(visibleEntries(page)).toHaveCount(MERGED);
    for (const status of await visibleEntries(page).evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).dataset.status)
    )) {
      expect(status).toBe("merged");
    }

    await filters(page).getByLabel("Search").fill("kimi");
    await expect(page).toHaveURL(/status=merged&q=kimi/);
    const shown = visibleEntries(page);
    await expect(shown).toHaveCount(1);
    await expect(shown).toHaveAttribute("id", "c-career-ops-8041");

    await page.reload();
    await settle(page);
    await expect(filters(page).getByLabel("Search")).toHaveValue("kimi");
    await expect(filters(page).getByRole("radio", { name: "Merged" })).toBeChecked();
    await expect(visibleEntries(page)).toHaveCount(1);

    await filters(page).getByRole("button", { name: "Clear filters" }).click();
    await expect(visibleEntries(page)).toHaveCount(TOTAL);
    await expect(page).toHaveURL(/\/open-source$/);
  });

  test("should offer a way out of an empty result", async ({ page }) => {
    await page.goto("/open-source");
    await settle(page);
    await filters(page).getByLabel("Search").fill("no contribution says this");
    await expect(visibleEntries(page)).toHaveCount(0);
    await expect(count(page)).toHaveText(`0 of ${TOTAL} contributions`);
    await expect(timeline(page).locator("[data-month]:visible")).toHaveCount(0);
    await page
      .getByText("No contributions match these filters.")
      .locator("xpath=..")
      .getByRole("button", { name: "Clear filters" })
      .click();
    await expect(visibleEntries(page)).toHaveCount(TOTAL);
  });

  test("should work from the keyboard", async ({ page }) => {
    await page.goto("/open-source");
    await settle(page);
    const search = filters(page).getByLabel("Search");
    await search.focus();
    await page.keyboard.type("storybook");
    await expect(visibleEntries(page)).toHaveCount(
      snapshot.contributions.filter((item) => item.repository === "storybookjs/storybook").length
    );
    await page.keyboard.press("Tab");
    await expect(filters(page).getByLabel("Repository")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(filters(page).getByLabel("Contribution type")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(filters(page).getByRole("radio", { name: "All" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(filters(page).getByRole("radio", { name: "Open" })).toBeChecked();
    await expect(page).toHaveURL(/status=open/);
    await expect(visibleEntries(page)).toHaveCount(
      snapshot.contributions.filter(
        (item) => item.repository === "storybookjs/storybook" && item.status === "open"
      ).length
    );
    // Statuses move with each weekly refresh, so open the summary under "All".
    await page.keyboard.press("ArrowLeft");
    await expect(filters(page).getByRole("radio", { name: "All" })).toBeChecked();
    await expect(page).not.toHaveURL(/status=/);

    const first = visibleEntries(page)
      .filter({ has: page.locator("details") })
      .first();
    const summary = first.locator("summary");
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(first.locator("details")).toHaveAttribute("open", "");
    await expect(first.getByText("Problem", { exact: true })).toBeVisible();
  });

  test("should open each technical summary as a native disclosure", async ({ page }) => {
    await page.goto("/open-source");
    const details = timeline(page).locator("details");
    await expect(details).toHaveCount(WITH_SUMMARY);
    const disclosure = timeline(page).locator("#c-next-js-102902 details");
    await expect(disclosure.getByText("Verification", { exact: true })).toBeHidden();
    await disclosure.locator("summary").click();
    await expect(disclosure.getByText("Verification", { exact: true })).toBeVisible();
  });

  test("should jump from a card to its repository in the timeline, and come back", async ({
    page,
  }) => {
    await page.goto("/open-source");
    await settle(page);
    const card = page.locator("#p-career-ops");
    await expect(
      card.getByRole("list", { name: "My career-ops pull requests and issues" }).getByRole("link")
    ).toHaveCount(3);
    const viewAll = card.getByRole("link", {
      name: `View all ${CAREER_OPS} career-ops pull requests and issues`,
    });

    await viewAll.click();
    await expect(page).toHaveURL(/\?repo=career-ops-hq%2Fcareer-ops#contributions$/);
    await expect(count(page)).toHaveText(`${CAREER_OPS} of ${TOTAL} contributions`);
    await expect(timeline(page)).toBeFocused();
    await expect(page.locator("#contributions-title")).toBeInViewport();

    await page.goBack();
    await expect(page).toHaveURL(/\/open-source$/);
    await expect(count(page)).toHaveText(`${TOTAL} contributions`);
    await expect(viewAll).toBeInViewport();
  });

  test("opens the upstream pull request on GitHub in a new tab and keeps the card in view", async ({
    page,
    context,
  }) => {
    const url = "https://github.com/tt-a1i/archify/pull/1825";
    await context.route(url, (route) => route.fulfill({ contentType: "text/html", body: "PR" }));
    await page.goto("/open-source");
    await settle(page);
    const link = page
      .locator("#upstream")
      .getByRole("list", { name: "My Archify pull requests and issues" })
      .getByRole("link", { name: /#1825/ });
    const popup = page.waitForEvent("popup");
    await link.click();
    const tab = await popup;
    await expect(tab).toHaveURL(url);
    expect(await tab.evaluate(() => window.opener === null && document.referrer === "")).toBe(true);
    await tab.close();
    await expect(page).toHaveURL(/\/open-source$/);
    await expect(link).toBeInViewport();
  });

  test("should read in full without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: "dark", javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/open-source");
    await expect(entries(page)).toHaveCount(TOTAL);
    await expect(timeline(page).locator("[data-contribution]:visible")).toHaveCount(TOTAL);
    await expect(filters(page)).toBeHidden();
    await timeline(page).locator("#c-career-ops-8038 summary").click();
    await expect(
      timeline(page).locator("#c-career-ops-8038").getByText("Problem", { exact: true })
    ).toBeVisible();
    await expect(page.locator("#activity")).toHaveCount(0);
    await context.close();
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`should pass axe in the ${colorScheme} theme, filtered and with summaries open`, async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({ baseURL, colorScheme });
      const page = await context.newPage();
      await page.goto("/open-source?status=open");
      await settle(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      await page
        .locator("details")
        .evaluateAll((nodes) => nodes.forEach((node) => node.setAttribute("open", "")));
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(
        results.violations.map(({ id, nodes }) => ({
          id,
          targets: nodes.map((node) => node.target),
        }))
      ).toEqual([]);
      await context.close();
    });
  }
});
