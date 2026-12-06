export type CsvValue = string | number | null | undefined;

/** RFC 4180 quoting: wrap in quotes when the value has a comma, quote or line break. */
export const csvCell = (value: CsvValue): string => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** A header row and one line per row, joined with CRLF as RFC 4180 specifies. */
export const toCsv = (header: readonly string[], rows: readonly (readonly CsvValue[])[]): string =>
  [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
