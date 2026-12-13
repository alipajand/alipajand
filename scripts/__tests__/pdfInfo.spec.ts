/** @jest-environment node */

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { RESUME_META_TITLE, RESUME_PDF_PATH, RESUME_REVIEWED } from "data/resume";
import { CANONICAL_URL, SITE_NAME } from "data/site";
import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { resumeUpdated } from "utils/resume";

import { countPdfPages, pdfDate, pdfTextString, type PdfInfo, setPdfInfo } from "../pdfInfo";

/** A minimal one-page PDF with a classic xref table, laid out the way Chromium writes them. */
const samplePdf = (): Buffer => {
  const objects = [
    "<</Title (Old) /Producer (Skia/PDF m159) /CreationDate (D:20260101000000Z)>>",
    "<</Type /Catalog /Pages 3 0 R>>",
    "<</Type /Pages /Kids [4 0 R] /Count 1>>",
    "<</Type /Page /Parent 3 0 R /MediaBox [0 0 612 792]>>",
  ];
  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  body += `trailer\n<</Size ${objects.length + 1}\n/Root 2 0 R\n/Info 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
};

const INFO: PdfInfo = {
  title: "Resume — Ali",
  author: "Ali Pajand",
  subject: "Resume",
  keywords: "React, TypeScript",
  creator: "https://alipajand.com/resume",
  date: "2026-12-05",
};

const objectAt = (pdf: string, number: number): string => {
  const xref = Number(/startxref\s+(\d+)/.exec(pdf)![1]);
  const entries = pdf.slice(xref).split("\n").slice(2);
  const offset = Number(entries[number].slice(0, 10));
  return pdf.slice(offset, pdf.indexOf("endobj", offset));
};

describe("setPdfInfo", () => {
  it("should replace the information dictionary and keep every xref offset valid", () => {
    const pdf = setPdfInfo(samplePdf(), INFO).toString("latin1");
    expect(objectAt(pdf, 1)).toContain(`/Author ${pdfTextString("Ali Pajand")}`);
    expect(objectAt(pdf, 1)).toContain("/Producer (Skia/PDF m159)");
    expect(objectAt(pdf, 1)).toContain("/ModDate (D:20261205120000Z)");
    expect(objectAt(pdf, 1)).not.toContain("(Old)");
    expect(objectAt(pdf, 2)).toMatch(/^2 0 obj\n<<\/Type \/Catalog/);
    expect(objectAt(pdf, 4)).toMatch(/^4 0 obj\n<<\/Type \/Page /);
    expect(pdf.slice(Number(/startxref\s+(\d+)/.exec(pdf)![1]))).toMatch(/^xref\n0 5\n/);
  });

  it("should give the same bytes for the same input", () => {
    expect(setPdfInfo(samplePdf(), INFO).equals(setPdfInfo(samplePdf(), INFO))).toBe(true);
  });

  it("should refuse a PDF it cannot rewrite safely", () => {
    const updated = Buffer.concat([samplePdf(), Buffer.from("startxref\n10\n%%EOF\n")]);
    expect(() => setPdfInfo(updated, INFO)).toThrow(/incremental updates/);
    const stream = Buffer.from(
      samplePdf()
        .toString("latin1")
        .replace(/startxref\n\d+/, "startxref\n9")
    );
    expect(() => setPdfInfo(stream, INFO)).toThrow(/cross-reference stream/);
  });

  it("should encode text as UTF-16 and dates at noon UTC", () => {
    expect(pdfTextString("é")).toBe("<FEFF00E9>");
    expect(pdfDate("2026-12-05")).toBe("(D:20261205120000Z)");
    expect(() => pdfDate("December 5")).toThrow();
  });

  it("should count pages, not the page tree", () => {
    expect(countPdfPages(samplePdf())).toBe(1);
  });
});

describe(`public${RESUME_PDF_PATH}`, () => {
  const pdf = readFileSync(join(process.cwd(), "public", RESUME_PDF_PATH));
  const text = pdf.toString("latin1");

  it("should fit on two pages", () => {
    expect(countPdfPages(pdf)).toBeGreaterThanOrEqual(1);
    expect(countPdfPages(pdf)).toBeLessThanOrEqual(2);
  });

  it("should be tagged and in English, so readers and parsers get the reading order", () => {
    expect(text).toMatch(/\/MarkInfo\s*<<[^>]*\/Marked true/);
    expect(text).toContain("/StructTreeRoot");
    expect(text).toMatch(/\/Catalog[\s\S]*?\/Lang\s*\(en(?:-[A-Z]{2})?\)/);
  });

  it("should carry the resume's title and author (run pnpm resume:pdf if this fails)", () => {
    expect(text).toContain(`/Title ${pdfTextString(RESUME_META_TITLE)}`);
    expect(text).toContain(`/Author ${pdfTextString(SITE_NAME)}`);
  });

  // A review of the resume needs a new print. The weekly snapshot refresh moves the page's
  // date without one, so the printed date may trail the page but never pass it.
  it("should be printed since the last review, and not after the page's date (run pnpm resume:pdf if this fails)", () => {
    const printed = /\/ModDate \(D:(\d{4})(\d{2})(\d{2})/.exec(text);
    expect(printed).not.toBeNull();
    const date = printed!.slice(1, 4).join("-");
    expect(date >= RESUME_REVIEWED).toBe(true);
    expect(date <= resumeUpdated(CONTRIBUTION_SNAPSHOT)).toBe(true);
  });

  it("should link only to public addresses, never to the server it was printed from", () => {
    const uris = [...text.matchAll(/\/URI\s*\(([^)]*)\)/g)].map((match) => match[1]);
    expect(uris.length).toBeGreaterThan(0);
    for (const uri of uris) {
      expect(uri).toMatch(/^https:\/\//);
      expect(uri).not.toMatch(/localhost|127\.0\.0\.1/);
    }
    expect(uris).toContain(`${CANONICAL_URL}/portfolio/ledgerguard`);
  });

  it("should embed real fonts rather than glyph procedures", () => {
    expect(text).not.toMatch(/\/Subtype\s*\/Type3/);
  });

  const hasPdfToText = (() => {
    try {
      execFileSync("pdftotext", ["-v"], { stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  })();

  (hasPdfToText ? it : it.skip)("should hold the resume as selectable text", () => {
    const extracted = execFileSync("pdftotext", [join("public", RESUME_PDF_PATH), "-"], {
      encoding: "utf8",
    });
    expect(extracted).toContain(SITE_NAME.toUpperCase());
    expect(extracted).toContain("Senior Software Engineer");
    expect(extracted).toContain("EXPERIENCE");
  });
});
