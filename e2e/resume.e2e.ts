import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

import { settle } from "./support";
import { AXE_TAGS } from "./qualityGates";

const SECTIONS = [
  "At a glance",
  "Summary",
  "Primary specialization",
  "Technical competencies",
  "Experience",
  "Selected engineering achievements",
  "Independent projects",
  "Open source",
  "Education",
  "Interview walkthroughs",
  "Contact",
];

const PRINTED_SECTIONS = SECTIONS.filter(
  (title) => !["At a glance", "Interview walkthroughs", "Contact"].includes(title)
);

const colourOf = (page: Page, selector: string, property: "color" | "backgroundColor") =>
  page
    .locator(selector)
    .first()
    .evaluate((element, key) => getComputedStyle(element)[key], property);

test("reads in full without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ colorScheme: "dark", javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto("/resume");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ali Pajand");
  for (const title of SECTIONS) {
    await expect(page.getByRole("region", { name: title })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: /Download PDF \(PDF, \d+ KB\)/ })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /LedgerGuard presentation/ }).first()
  ).toHaveAttribute("href", "/portfolio/ledgerguard/presentation");
  await context.close();
});

for (const colorScheme of ["dark", "light"] as const) {
  test(`has no axe violations in the ${colorScheme} theme`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme });
    const page = await context.newPage();
    await page.goto("/resume");
    await settle(page);
    const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
    await context.close();
  });
}

test("reaches the download and the strongest case studies early by keyboard", async ({ page }) => {
  await page.goto("/resume");
  await settle(page);
  await page.locator("#main-content").focus();
  const reached: string[] = [];
  for (let step = 0; step < 12; step += 1) {
    await page.keyboard.press("Tab");
    reached.push(
      await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        return active?.getAttribute("href") ?? active?.tagName ?? "";
      })
    );
  }
  expect(reached).toContain("/portfolio/ledgerguard");
  expect(reached).toContain("/ali-pajand-resume.pdf");
  expect(reached.indexOf("/portfolio/ledgerguard")).toBeLessThan(
    reached.indexOf("/ali-pajand-resume.pdf")
  );
  await expect(page.locator(":focus-visible")).toHaveCount(1);
});

test("prints black on white without the site chrome, whatever the theme", async ({
  browser,
}, testInfo) => {
  const context = await browser.newContext({
    colorScheme: "dark",
    viewport: { width: 816, height: 1056 },
  });
  const page = await context.newPage();
  await page.goto("/resume");
  await settle(page);
  await page.emulateMedia({ media: "print" });

  await expect(page.locator("[data-site-chrome]")).toHaveCount(2);
  for (const chrome of await page.locator("[data-site-chrome]").all()) {
    await expect(chrome).toBeHidden();
  }
  expect(await colourOf(page, "body", "backgroundColor")).toBe("rgb(255, 255, 255)");
  expect(await colourOf(page, "h1", "color")).toBe("rgb(0, 0, 0)");
  await expect(page.locator("[data-resume-pdf]")).toBeHidden();
  await expect(page.getByRole("region", { name: "Interview walkthroughs" })).toBeHidden();
  for (const title of PRINTED_SECTIONS) {
    await expect(page.getByRole("region", { name: title })).toBeVisible();
  }
  await expect(page.getByText("alipajand.com/portfolio/ledgerguard").first()).toBeVisible();
  await testInfo.attach("print-preview", {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });
  await context.close();
});

test("fits on two pages in Letter and A4", async ({ page }) => {
  await page.goto("/resume");
  await settle(page);
  for (const format of ["Letter", "A4"]) {
    const pdf = (await page.pdf({ format })).toString("latin1");
    const pages = pdf.match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;
    expect(pages, format).toBeLessThanOrEqual(2);
  }
});

test("links printed addresses to the public site, not the server that printed them", async ({
  page,
}) => {
  await page.goto("/resume");
  await settle(page);
  await expect(page.getByRole("link", { name: /^alipajand\.com\/portfolio\// })).toHaveCount(0);
  const pdf = (await page.pdf({ format: "Letter" })).toString("latin1");
  const uris = [...pdf.matchAll(/\/URI\s*\(([^)]*)\)/g)].map((match) => match[1]);
  expect(uris).toContain("https://alipajand.com/portfolio/ledgerguard");
  expect(uris.filter((uri) => !/^(https:\/\/|mailto:)/.test(uri))).toEqual([]);
});

test("serves the PDF the page links to", async ({ page, request }) => {
  await page.goto("/resume");
  const href = await page.locator("[data-resume-pdf]").getAttribute("href");
  expect(href).toBe("/ali-pajand-resume.pdf");
  const response = await request.get(href!);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("is linked from the header, the homepage hero and the footer", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Resume" })
  ).toHaveAttribute("href", "/resume");
  await expect(page.getByRole("link", { name: "Resume and PDF" })).toHaveAttribute(
    "href",
    "/resume"
  );
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Resume" })).toHaveAttribute(
    "href",
    "/resume"
  );
});
