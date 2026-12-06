export type FieldType = "money" | "currency" | "months" | "days";

export type FieldId = "annualCommitment" | "currency" | "termMonths" | "noticeDays";

export interface FieldSchema {
  id: FieldId;
  type: FieldType;
  required: boolean;
}

const CONTRACT_SCHEMA: readonly FieldSchema[] = [
  { id: "annualCommitment", type: "money", required: true },
  { id: "currency", type: "currency", required: true },
  { id: "termMonths", type: "months", required: true },
  { id: "noticeDays", type: "days", required: false },
];

export const FIELD_IDS: readonly FieldId[] = CONTRACT_SCHEMA.map((field) => field.id);

export const schemaFor = (id: FieldId): FieldSchema =>
  CONTRACT_SCHEMA.find((field) => field.id === id)!;

export const CURRENCIES = ["CAD", "USD", "EUR", "GBP"] as const;

export type ValidationCode =
  | "required"
  | "not-a-number"
  | "too-many-decimals"
  | "not-positive"
  | "not-whole"
  | "out-of-range"
  | "unknown-currency";

/** Money is held in integer cents so no calculation ever sees a binary fraction. */
export type FieldValue = number | string;

export type ParseResult =
  { ok: true; value: FieldValue; canonical: string } | { ok: false; code: ValidationCode };

const RANGES: Record<"months" | "days", { min: number; max: number }> = {
  months: { min: 1, max: 120 },
  days: { min: 0, max: 365 },
};

const parseMoney = (input: string): ParseResult => {
  const cleaned = input.replace(/[A-Za-z$€£\s,]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return { ok: false, code: "not-a-number" };
  const [whole, fraction = ""] = cleaned.split(".");
  if (fraction.length > 2) return { ok: false, code: "too-many-decimals" };
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  if (cents <= 0) return { ok: false, code: "not-positive" };
  if (!Number.isSafeInteger(cents)) return { ok: false, code: "out-of-range" };
  return { ok: true, value: cents, canonical: formatCents(cents) };
};

const parseWhole = (input: string, type: "months" | "days"): ParseResult => {
  const cleaned = input.trim().replace(/\s*(months?|days?)$/i, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return { ok: false, code: "not-a-number" };
  const value = Number(cleaned);
  if (!Number.isInteger(value)) return { ok: false, code: "not-whole" };
  const { min, max } = RANGES[type];
  if (value < min || value > max) return { ok: false, code: "out-of-range" };
  return { ok: true, value, canonical: String(value) };
};

const parseCurrency = (input: string): ParseResult => {
  const code = input.trim().toUpperCase();
  return (CURRENCIES as readonly string[]).includes(code)
    ? { ok: true, value: code, canonical: code }
    : { ok: false, code: "unknown-currency" };
};

/**
 * The schema every value passes before it can be shown as a suggestion or saved as a
 * correction. The same parser checks the extractor's output and the reviewer's input, so a
 * person can't confirm a value the pipeline would have rejected.
 */
export const parseField = (schema: FieldSchema, input: string | null): ParseResult => {
  if (input === null || input.trim() === "") return { ok: false, code: "required" };
  switch (schema.type) {
    case "money":
      return parseMoney(input);
    case "currency":
      return parseCurrency(input);
    case "months":
    case "days":
      return parseWhole(input, schema.type);
  }
};

export const formatCents = (cents: number): string => {
  const whole = Math.floor(cents / 100).toLocaleString("en-CA");
  const fraction = String(cents % 100).padStart(2, "0");
  return fraction === "00" ? whole : `${whole}.${fraction}`;
};

export interface Installments {
  count: number;
  regular: number;
  final: number;
}

/**
 * Splits an annual amount into monthly payments in whole cents. Every payment but the last is
 * the amount divided down to the cent; the last one carries the remainder, so the payments
 * always add up to the confirmed total.
 */
export const installments = (totalCents: number, months: number): Installments => {
  const regular = Math.floor(totalCents / months);
  return { count: months, regular, final: totalCents - regular * (months - 1) };
};

/** Annual amount times the term in years, rounded half up to the cent. */
export const termTotal = (annualCents: number, months: number): number =>
  Math.floor((annualCents * months + 6) / 12);
