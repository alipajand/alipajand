import { createRandom } from "utils/random";

export interface PerfRecord {
  id: number;
  title: string;
  vendor: string;
  status: RecordStatus;
  amountCents: number;
  /** Lower-cased title and vendor, built once so searches don't allocate per keystroke. */
  text: string;
}

export type RecordStatus = "open" | "matched" | "flagged" | "exported";

export const MAX_RECORDS = 100_000;
export const DATASET_SEED = 2026;

const STATUSES: readonly RecordStatus[] = ["open", "matched", "flagged", "exported"];

const VERBS = [
  "reconcile",
  "export",
  "review",
  "approve",
  "match",
  "import",
  "flag",
  "archive",
  "split",
  "refund",
];

const NOUNS = [
  "invoice",
  "ledger",
  "payment",
  "statement",
  "receipt",
  "transfer",
  "payout",
  "deposit",
  "adjustment",
  "expense",
  "batch",
  "account",
];

const QUALIFIERS = [
  "quarterly",
  "monthly",
  "pending",
  "recurring",
  "foreign",
  "duplicate",
  "manual",
  "partial",
  "overdue",
  "scheduled",
];

const VENDORS = [
  "Northwind",
  "Lakeshore",
  "Maple Freight",
  "Harbour Labs",
  "Pine Supply",
  "Granite Office",
  "Bluebird Media",
  "Cedar Logistics",
  "Summit Power",
  "Riverbank Foods",
  "Atlas Print",
  "Juniper Health",
];

const pick = <T>(random: () => number, list: readonly T[]): T =>
  list[Math.floor(random() * list.length)];

/** Synthetic bookkeeping rows: the same seed and count always give the same rows. */
export const createRecords = (count: number, seed = DATASET_SEED): PerfRecord[] => {
  const random = createRandom(seed);
  const size = Math.min(Math.max(0, Math.floor(count)), MAX_RECORDS);
  return Array.from({ length: size }, (_, index) => {
    const title = `${pick(random, VERBS)} ${pick(random, QUALIFIERS)} ${pick(random, NOUNS)}`;
    const vendor = pick(random, VENDORS);
    return {
      id: index + 1,
      title: title[0].toUpperCase() + title.slice(1),
      vendor,
      status: pick(random, STATUSES),
      amountCents: Math.round(500 + random() * 2_000_000),
      text: `${title} ${vendor}`.toLowerCase(),
    };
  });
};

export const formatAmount = (cents: number): string =>
  `$${(cents / 100).toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
