/**
 * `pnpm resume:pdf`: print /resume to public/ali-pajand-resume.pdf.
 *
 * Builds the site (skip with --no-build), serves it with `next start`, prints the page with
 * Playwright's Chromium in print media, then writes the document information and replaces the
 * committed file atomically. Fails if the résumé no longer fits on two pages. Needs Node 22.18+.
 */
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

import {
  RESUME_META_TITLE,
  RESUME_PATH,
  RESUME_PDF_PATH,
  RESUME_PDF_SUBJECT,
} from "../data/resume.ts";
import { CANONICAL_URL, KEYWORDS, SITE_NAME } from "../data/site.ts";
import { countPdfPages, setPdfInfo } from "./pdfInfo.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUTPUT = fileURLToPath(new URL(`../public${RESUME_PDF_PATH}`, import.meta.url));
const PORT = Number(process.env.RESUME_PDF_PORT ?? 3461);
const BASE = `http://127.0.0.1:${PORT}`;
const MAX_PAGES = 2;

const waitForServer = async (url: string, server: ChildProcess, timeoutMs = 60_000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error(`next start exited with ${server.exitCode}.`);
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${url} did not answer within ${timeoutMs / 1000}s.`);
};

if (!process.argv.includes("--no-build")) {
  const build = spawnSync("pnpm", ["build"], { cwd: ROOT, stdio: "inherit" });
  if (build.status !== 0) process.exit(build.status ?? 1);
}

// Its own process group, so stopping it also stops the server pnpm starts underneath.
const server = spawn("pnpm", ["exec", "next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
  cwd: ROOT,
  stdio: ["ignore", "ignore", "inherit"],
  detached: true,
});

try {
  await waitForServer(`${BASE}${RESUME_PATH}`, server);
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ colorScheme: "light" });
    const page = await context.newPage();
    await page.goto(`${BASE}${RESUME_PATH}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.emulateMedia({ media: "print" });
    const updated = await page.locator("[data-resume-updated] time").getAttribute("datetime");
    if (!updated) throw new Error("The page has no updated date.");

    const printed = await page.pdf({ format: "Letter", tagged: true, outline: true });
    const pages = countPdfPages(printed);
    if (pages > MAX_PAGES) {
      throw new Error(`The résumé prints to ${pages} pages; keep it to ${MAX_PAGES}.`);
    }

    const pdf = setPdfInfo(printed, {
      title: RESUME_META_TITLE,
      author: SITE_NAME,
      subject: RESUME_PDF_SUBJECT,
      keywords: KEYWORDS.join(", "),
      creator: `${CANONICAL_URL}${RESUME_PATH}`,
      date: updated,
    });
    const temporary = `${OUTPUT}.tmp`;
    await writeFile(temporary, pdf);
    await rename(temporary, OUTPUT);
    console.log(
      `Wrote public${RESUME_PDF_PATH}: ${pages} pages, ${pdf.length} bytes, dated ${updated}.`
    );
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  if (server.pid) process.kill(-server.pid);
}
