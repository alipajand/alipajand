import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { BOUNDARIES_COPY, DEFENSE_LABELS } from "../data/aiLab/boundaries";
import {
  AI_LEDE,
  BOUNDARIES_SECTION,
  COMMON,
  EVALUATION_SECTION,
  EXTRACTION_SECTION,
  PROVENANCE_ITEMS,
  PROVENANCE_SECTION,
  REVIEW_SECTION,
  STREAMING_SECTION,
  TOOLS_SECTION,
} from "../data/aiLab/lab";
import { RUN_STATUS_LABELS } from "../data/aiLab/pipeline";
import { REVIEW_COPY } from "../data/aiLab/review";
import { STREAM_COPY, STREAM_STATUS_LABELS } from "../data/aiLab/streaming";
import { TOOLS_COPY } from "../data/aiLab/tools";
import { loadIslands, settle } from "./support";

const LAB = "/playground/ai";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const SECTIONS = [
  EXTRACTION_SECTION,
  REVIEW_SECTION,
  STREAMING_SECTION,
  TOOLS_SECTION,
  EVALUATION_SECTION,
  BOUNDARIES_SECTION,
  PROVENANCE_SECTION,
];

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

const press = async (page: Page, locator: ReturnType<Page["locator"]>) => {
  await locator.focus();
  await page.keyboard.press("Enter");
};

test.describe(LAB, () => {
  test("reads completely without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(LAB);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("AI engineering");
    await expect(page.getByText(AI_LEDE[1])).toBeVisible();
    for (const section of SECTIONS) await expect(page.locator(`#${section.id}`)).toBeVisible();
    const islands = page.locator("[data-island]");
    await expect(islands).toHaveCount(7);
    for (const island of await islands.all()) {
      await expect(island).toHaveAttribute("data-island", "static");
    }
    await expect(page.getByText(/JavaScript is off/).first()).toBeVisible();
    await expect(page.getByText(RUN_STATUS_LABELS["awaiting-review"])).toBeVisible();
    await expect(page.getByText(/does not state a notice period/).first()).toBeVisible();
    for (const item of PROVENANCE_ITEMS) {
      await expect(page.getByRole("link", { name: item.link.label })).toHaveAttribute(
        "href",
        item.link.href
      );
    }
    await context.close();
  });

  test("loads an experiment's code only when it comes near the viewport, and runs nothing", async ({
    page,
  }) => {
    const scripts: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "script") scripts.push(request.url());
    });
    await page.goto(LAB);
    await settle(page);
    const boundaries = page.locator("#untrusted-content [data-island]");
    await expect(boundaries).toHaveAttribute("data-island", "static");
    const before = scripts.length;
    await boundaries.scrollIntoViewIfNeeded();
    await expect(boundaries).toHaveAttribute("data-island", "interactive");
    expect(scripts.length).toBeGreaterThan(before);

    await loadIslands(page);
    const stream = page.locator("#streamed-answer");
    await expect(stream.getByText(STREAM_STATUS_LABELS.done, { exact: true })).toBeVisible();
    await expect(stream.getByRole("button", { name: COMMON.cancel })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
  });

  test("reviews, corrects and saves the extraction from the keyboard", async ({ page }) => {
    await page.goto(LAB);
    await settle(page);
    const review = await openExperiment(page, "contract-review");
    const confirms = review.getByRole("button", { name: REVIEW_COPY.confirm });
    await press(page, confirms.nth(0));
    await press(page, confirms.nth(1));

    const term = review.getByRole("textbox", { name: REVIEW_COPY.correctLabel("Contract term") });
    await term.focus();
    await page.keyboard.type("24 months");
    await page.keyboard.press("Enter");
    await expect(review.getByText("Corrected: 24 months")).toBeVisible();

    await press(page, review.getByRole("button", { name: REVIEW_COPY.notStated }));
    await expect(review.getByText(REVIEW_COPY.reviewed(4, 4))).toBeVisible();
    await press(page, review.getByRole("button", { name: REVIEW_COPY.commit }));
    await expect(
      review.getByText("Corrected by you; the extractor suggested 12", { exact: true })
    ).toBeVisible();
    await expect(page.getByRole("status")).toHaveText(REVIEW_COPY.announceSaved);
  });

  test("waits for approval before a tool writes, and moves focus once decided", async ({
    page,
  }) => {
    await page.goto(LAB);
    await settle(page);
    const tools = await openExperiment(page, "tool-execution");
    await tools.getByLabel(TOOLS_COPY.scenario).selectOption("approval");
    await press(page, tools.getByRole("button", { name: TOOLS_COPY.run }));
    const approve = tools.getByRole("button", { name: TOOLS_COPY.approve });
    await expect(approve).toBeVisible();
    await expect(tools.getByText(TOOLS_COPY.outboxEmpty)).toBeVisible();
    await press(page, approve);
    await expect(page.locator("#tool-calls")).toBeFocused();
    await expect(tools.getByText(/^To finance-lead about halden/)).toBeVisible();
  });

  test("cancels a streamed answer and resumes a dropped one", async ({ page }) => {
    await page.goto(LAB);
    await settle(page);
    const stream = await openExperiment(page, "streamed-answer");
    const status = (label: string) => stream.getByText(label, { exact: true });

    await press(page, stream.getByRole("button", { name: STREAM_COPY.askAgain }));
    await expect(status(STREAM_STATUS_LABELS.streaming)).toBeVisible();
    await press(page, stream.getByRole("button", { name: COMMON.cancel }));
    await expect(status(STREAM_STATUS_LABELS.cancelled)).toBeVisible();
    await expect(stream.getByText(STREAM_COPY.stopped)).toBeVisible();

    await stream.getByLabel(STREAM_COPY.fault).selectOption("drop");
    await press(page, stream.getByRole("button", { name: STREAM_COPY.ask }));
    await expect(status(STREAM_STATUS_LABELS.error)).toBeVisible();
    await press(page, stream.getByRole("button", { name: COMMON.retry }));
    await expect(status(STREAM_STATUS_LABELS.done)).toBeVisible();
    await expect(stream.locator("p[aria-busy]")).toHaveText(/ before relying on one\.$/);
  });

  for (const colorScheme of ["dark", "light"] as const) {
    test(`has no axe violations with every experiment loaded in the ${colorScheme} theme`, async ({
      browser,
    }) => {
      test.setTimeout(120_000);
      const context = await browser.newContext({ colorScheme, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(LAB);
      await settle(page);
      await loadIslands(page);
      const boundaries = page.locator("#untrusted-content");
      await boundaries.getByRole("checkbox", { name: DEFENSE_LABELS.authorization }).uncheck();
      await expect(boundaries.getByText(BOUNDARIES_COPY.happened)).toBeVisible();
      expect(await violations(page)).toEqual([]);
      await context.close();
    });
  }

  test("runs no transitions and streams whole sentences under reduced motion", async ({
    browser,
  }) => {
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

    const stream = await openExperiment(page, "streamed-answer");
    await stream.getByRole("button", { name: STREAM_COPY.askAgain }).click();
    const answer = stream.locator("p[aria-busy]");
    const seen = new Set<string>();
    await expect
      .poll(
        async () => {
          const text = (await answer.textContent()) ?? "";
          seen.add(text);
          return (await answer.getAttribute("aria-busy")) === "false";
        },
        { intervals: [100], timeout: 20_000 }
      )
      .toBe(true);
    const partial = [...seen].filter((text) => text && text !== STREAM_COPY.waiting);
    for (const text of partial) expect(text.trim()).toMatch(/[.!?]$/);
    await context.close();
  });
});
