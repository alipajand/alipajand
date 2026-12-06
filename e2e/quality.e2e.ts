import { expect, test, type APIRequestContext } from "@playwright/test";

import { stubVercelScripts } from "./evidence";
import { horizontalOverflow, isConsoleProblem, settle } from "./support";

const PATH = "/engineering/quality";

const scriptSources = async (request: APIRequestContext, path: string): Promise<Set<string>> => {
  const html = await (await request.get(path)).text();
  return new Set(
    [...html.matchAll(/<script[^>]+src="(\/_next\/static\/[^"]+\.js)"/g)].map((match) => match[1])
  );
};

test.beforeEach(async ({ page }) => {
  await stubVercelScripts(page);
});

test("renders without console errors and ships no scripts beyond the site shell", async ({
  page,
  request,
}) => {
  const shell = await scriptSources(request, "/this-page-does-not-exist");
  const own = await scriptSources(request, PATH);
  expect(shell.size).toBeGreaterThan(0);
  expect([...own].filter((src) => !shell.has(src))).toEqual([]);

  const problems: string[] = [];
  page.on("console", (message) => {
    if (isConsoleProblem(message)) problems.push(message.text());
  });
  await page.goto(PATH);
  await settle(page);
  expect(problems).toEqual([]);
});

test("reads in full without JavaScript, collapsed details included", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(PATH);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("table").first()).toBeVisible();

  const disclosures = page.locator("main details");
  for (let index = 0; index < (await disclosures.count()); index += 1) {
    const details = disclosures.nth(index);
    await details.locator("summary").click();
    await expect(details.getByRole("table")).toBeVisible();
  }
  await context.close();
});

test("gives every table a caption, column headers and row headers", async ({ page }) => {
  await page.goto(PATH);
  const tables = await page.evaluate(() =>
    Array.from(document.querySelectorAll("main table"), (table) => ({
      id: table.id,
      caption: table.querySelector("caption")?.textContent?.trim() ?? "",
      columns: table.querySelectorAll('thead th[scope="col"]').length,
      rowsWithoutHeader: Array.from(table.querySelectorAll("tbody tr")).filter(
        (row) => !row.querySelector('th[scope="row"]')
      ).length,
    }))
  );
  expect(tables.length).toBeGreaterThan(3);
  for (const table of tables) {
    expect(table.caption, table.id).not.toBe("");
    expect(table.columns, table.id).toBeGreaterThan(1);
    expect(table.rowsWithoutHeader, table.id).toBe(0);
  }
});

test("lets the keyboard scroll wide tables and open the details on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PATH);
  await settle(page);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);

  const region = page.getByRole("region", { name: /Page weight by kind of page/ });
  await region.focus();
  await expect(region).toBeFocused();
  const before = await region.evaluate((element) => element.scrollLeft);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => region.evaluate((element) => element.scrollLeft)).toBeGreaterThan(before);

  const summary = page.locator("main details summary").first();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("main details").first()).toHaveAttribute("open", "");
});

test("jumps to each section from the index", async ({ page }) => {
  await page.goto(PATH);
  const index = page.getByRole("navigation", { name: "Sections on this page" });
  const links = index.getByRole("link");
  for (let position = 0; position < (await links.count()); position += 1) {
    const href = (await links.nth(position).getAttribute("href")) ?? "";
    await expect(page.locator(href), href).toHaveCount(1);
  }
});
