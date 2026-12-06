import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { HEATMAP_COPY } from "../data/visualizationLab/distribution";
import {
  COMPOSITION_SECTION,
  DISTRIBUTION_SECTION,
  METHOD_SECTION,
  SCALE_SECTION,
  STRUCTURE_SECTION,
  TIME_SECTION,
  VISUALIZATION_TITLE,
} from "../data/visualizationLab/lab";
import { CLOUD_COPY } from "../data/visualizationLab/scale";
import { GRAPH_COPY, TREE_COPY } from "../data/visualizationLab/structure";
import { loadIslands, settle } from "./support";

const LAB = "/playground/visualization";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SECTIONS = [
  TIME_SECTION,
  COMPOSITION_SECTION,
  DISTRIBUTION_SECTION,
  STRUCTURE_SECTION,
  SCALE_SECTION,
  METHOD_SECTION,
];
const EXPERIMENTS = 13;

const violations = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.join(" ")),
  }));

const openExperiment = async (page: Page, id: string) => {
  const experiment = page.locator(`#${id}`);
  await experiment.scrollIntoViewIfNeeded();
  await expect(experiment.locator("[data-island]")).toHaveAttribute("data-island", "interactive");
  return experiment;
};

test.describe(LAB, () => {
  test("reads completely without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(LAB);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(VISUALIZATION_TITLE);
    for (const section of SECTIONS) await expect(page.locator(`#${section.id}`)).toBeVisible();
    const islands = page.locator("[data-island]");
    await expect(islands).toHaveCount(EXPERIMENTS);
    for (const island of await islands.all()) {
      await expect(island).toHaveAttribute("data-island", "static");
    }
    await expect(page.getByText(/JavaScript is off/).first()).toBeVisible();
    await expect(page.locator("main svg[role='img']")).toHaveCount(EXPERIMENTS - 1);
    await expect(page.getByRole("table", { name: HEATMAP_COPY.grid })).toBeVisible();
    await expect(page.locator("main details table")).toHaveCount(EXPERIMENTS);
    await context.close();
  });

  test("loads a chart's code only when it comes near the viewport", async ({ page }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto(LAB);
    await settle(page);
    const cloud = page.locator("#canvas-scatter [data-island]");
    await expect(cloud).toHaveAttribute("data-island", "static");
    const before = scripts.length;
    await cloud.scrollIntoViewIfNeeded();
    await expect(cloud).toHaveAttribute("data-island", "interactive");
    expect(scripts.length).toBeGreaterThan(before);
    await expect(page.locator("#canvas-scatter canvas")).toBeVisible();
  });

  test("explores the heatmap, the page tree and the point cloud from the keyboard", async ({
    page,
  }) => {
    await page.goto(LAB);
    await settle(page);

    const heatmap = await openExperiment(page, "heatmap");
    const grid = heatmap.getByRole("grid", { name: HEATMAP_COPY.grid });
    await grid.locator("[tabindex='0']").focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(":focus")).toHaveAttribute("data-cell", "1-1");
    await expect(grid.locator("[tabindex='0']")).toHaveCount(1);

    const routes = await openExperiment(page, "route-tree");
    const tree = routes.getByRole("tree", { name: TREE_COPY.tree });
    await tree.locator("[tabindex='0']").focus();
    const first = await page.locator(":focus").textContent();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(":focus")).not.toHaveText(first ?? "");
    await expect(page.locator(":focus")).toHaveAttribute("role", "treeitem");

    const cloud = await openExperiment(page, "canvas-scatter");
    const viewer = cloud.getByRole("application", { name: CLOUD_COPY.viewer });
    await viewer.focus();
    await page.keyboard.press("+");
    await page.keyboard.press("+");
    await expect(cloud.getByText(/in view at 2\.0×/)).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toHaveText(/^Nearest point: /);
    await page.keyboard.press("0");
    await expect(cloud.getByText(/in view at 1\.0×/)).toBeVisible();
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`has no axe violations with every chart loaded in the ${colorScheme} theme`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      const context = await browser.newContext({ colorScheme, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(LAB);
      await settle(page);
      await loadIslands(page);
      await expect(page.locator("[data-island='failed']")).toHaveCount(0);
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }

  test("runs no transitions and offers no replay under reduced motion", async ({ browser }) => {
    test.setTimeout(90_000);
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(LAB);
    await settle(page);
    await loadIslands(page);
    const durations = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main *"))
        .map((element) => getComputedStyle(element).transitionDuration)
        .filter((duration) => duration.split(",").some((part) => parseFloat(part) > 0))
    );
    expect(durations).toEqual([]);
    const graph = await openExperiment(page, "dependency-graph");
    await expect(graph.getByRole("button", { name: GRAPH_COPY.replay })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await context.close();
  });

  test("draws the charts in system colours when colours are forced", async ({ browser }) => {
    const context = await browser.newContext({ forcedColors: "active" });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(LAB);
    await settle(page);
    await openExperiment(page, "histogram");
    const [mark, text] = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "CanvasText";
      document.body.append(probe);
      const expected = getComputedStyle(probe).color;
      probe.remove();
      const bar = document.querySelector("#histogram svg rect[class]");
      return [bar ? getComputedStyle(bar).fill : "", expected];
    });
    expect(mark).toBe(text);
    await openExperiment(page, "canvas-scatter");
    expect(errors).toEqual([]);
    await context.close();
  });
});
