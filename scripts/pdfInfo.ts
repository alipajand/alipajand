/**
 * Rewrites the document information dictionary of a PDF with a single classic cross-reference
 * table, which is what Chromium's print-to-PDF writes. Anything else (an xref stream, an
 * incremental update) is refused rather than half-handled.
 */

export interface PdfInfo {
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  /** YYYY-MM-DD; used for both creation and modification, so unchanged content gives identical bytes. */
  date: string;
}

const latin1 = (bytes: Uint8Array): string => Buffer.from(bytes).toString("latin1");

const fromLatin1 = (text: string): Buffer => Buffer.from(text, "latin1");

/** A PDF text string: UTF-16BE with a byte-order mark, written as hex so no escaping is needed. */
export const pdfTextString = (value: string): string => {
  let hex = "FEFF";
  for (let index = 0; index < value.length; index += 1) {
    hex += value.charCodeAt(index).toString(16).toUpperCase().padStart(4, "0");
  }
  return `<${hex}>`;
};

export const pdfDate = (date: string): string => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Expected YYYY-MM-DD, got "${date}".`);
  return `(D:${date.replaceAll("-", "")}120000Z)`;
};

const infoDictionary = (info: PdfInfo, producer: string | null): string =>
  [
    "<<",
    `/Title ${pdfTextString(info.title)}`,
    `/Author ${pdfTextString(info.author)}`,
    `/Subject ${pdfTextString(info.subject)}`,
    `/Keywords ${pdfTextString(info.keywords)}`,
    `/Creator ${pdfTextString(info.creator)}`,
    producer ? `/Producer ${producer}` : null,
    `/CreationDate ${pdfDate(info.date)}`,
    `/ModDate ${pdfDate(info.date)}`,
    ">>",
  ]
    .filter((line) => line !== null)
    .join("\n");

export const countPdfPages = (bytes: Uint8Array): number =>
  latin1(bytes).match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0;

export const setPdfInfo = (bytes: Uint8Array, info: PdfInfo): Buffer => {
  const text = latin1(bytes);
  if (text.indexOf("startxref") !== text.lastIndexOf("startxref")) {
    throw new Error("PDF has incremental updates; expected a single cross-reference table.");
  }
  const startMatch = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(text);
  if (!startMatch) throw new Error("PDF has no startxref.");
  const xrefOffset = Number(startMatch[1]);
  if (!text.startsWith("xref", xrefOffset)) {
    throw new Error("PDF uses a cross-reference stream; expected a classic table.");
  }

  const trailer = /trailer\s*<<([\s\S]*?)>>\s*startxref/.exec(text.slice(xrefOffset));
  const infoRef = trailer && /\/Info\s+(\d+)\s+(\d+)\s+R/.exec(trailer[1]);
  if (!infoRef) throw new Error("PDF trailer has no /Info entry.");
  const infoNumber = Number(infoRef[1]);

  const table = /^xref\s+(\d+)\s+(\d+)\s+/.exec(text.slice(xrefOffset));
  if (!table || Number(table[1]) !== 0) throw new Error("Expected one xref section from object 0.");
  const count = Number(table[2]);
  const entriesStart = xrefOffset + table[0].length;
  const entries = text.slice(entriesStart, entriesStart + count * 20);
  if (!/^(\d{10} \d{5} [nf][ \r]\n)*$/.test(entries)) {
    throw new Error("Unexpected cross-reference entry format.");
  }
  if (text.slice(entriesStart + count * 20).search(/^\s*trailer/) !== 0) {
    throw new Error("Expected a single xref subsection.");
  }

  const offsetOf = (number: number) => Number(entries.slice(number * 20, number * 20 + 10));
  const objectStart = offsetOf(infoNumber);
  const header = `${infoNumber} ${infoRef[2]} obj`;
  if (!text.startsWith(header, objectStart)) throw new Error("xref offset of /Info is wrong.");
  const bodyStart = objectStart + header.length;
  const bodyEnd = text.indexOf("endobj", bodyStart);
  const oldBody = text.slice(bodyStart, bodyEnd);
  const producer = /\/Producer\s*(\([^)]*\)|<[^>]*>)/.exec(oldBody)?.[1] ?? null;
  const newBody = `\n${infoDictionary(info, producer)}\n`;
  const delta = newBody.length - oldBody.length;

  const shifted = Array.from({ length: count }, (_, number) => {
    const entry = entries.slice(number * 20, number * 20 + 20);
    if (entry[17] !== "n") return entry;
    const offset = offsetOf(number);
    const moved = offset > objectStart ? offset + delta : offset;
    return `${String(moved).padStart(10, "0")}${entry.slice(10)}`;
  }).join("");

  const output =
    text.slice(0, bodyStart) +
    newBody +
    text.slice(bodyEnd, entriesStart) +
    shifted +
    text.slice(entriesStart + count * 20, startMatch.index) +
    `startxref\n${xrefOffset + delta}\n%%EOF\n`;
  return fromLatin1(output);
};
