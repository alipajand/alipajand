import { createSampler, roundTo } from "features/playground/visualization/model/random";

export const EXPENSE_CATEGORIES = ["payroll", "rent", "software", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const CASH_SERIES = ["income", "expenses"] as const;
export type CashSeries = (typeof CASH_SERIES)[number];

export interface CashFlowMonth {
  /** First day of the month, `YYYY-MM`. */
  month: string;
  income: number;
  expenses: Record<ExpenseCategory, number>;
}

export interface CashFlowRow {
  month: string;
  income: number;
  expenses: number;
  net: number;
}

export interface CashFlowTotals {
  income: number;
  expenses: number;
  net: number;
  negativeMonths: number;
}

const monthKey = (year: number, monthIndex: number): string => {
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
};

/** Month keys from `first` for `count` months, so the dataset never depends on today's date. */
export const monthRange = (first: string, count: number): string[] => {
  const [year, month] = first.split("-").map(Number);
  return Array.from({ length: count }, (_, index) => monthKey(year, month - 1 + index));
};

/**
 * Two years of invented monthly figures for a fictional studio, in Canadian dollars rounded to
 * ten. Income is seasonal with a slow summer; payroll steps up once when a hire starts; rent
 * rises at a lease renewal; "other" carries the lumpy one-off costs.
 */
export const createCashFlow = (seed: number, first: string, count: number): CashFlowMonth[] => {
  const sample = createSampler(seed);
  return monthRange(first, count).map((month, index) => {
    const calendarMonth = Number(month.slice(5)) - 1;
    const season = 1 + 0.18 * Math.cos(((calendarMonth - 1) / 12) * 2 * Math.PI);
    const trend = 1 + index * 0.012;
    const income = roundTo(Math.max(0, 15_500 * season * trend + sample.normal() * 2_100), 10);
    const payroll = roundTo((index < 9 ? 7_200 : 9_800) + sample.normal() * 260, 10);
    const rent = index < 13 ? 2_400 : 2_550;
    const software = roundTo(640 + index * 14 + sample.uniform() * 120, 10);
    const other = roundTo(380 + sample.uniform() ** 3 * 3_600, 10);
    return { month, income, expenses: { payroll, rent, software, other } };
  });
};

export const totalExpenses = (month: CashFlowMonth): number =>
  EXPENSE_CATEGORIES.reduce((sum, category) => sum + month.expenses[category], 0);

export const cashFlowRows = (months: readonly CashFlowMonth[]): CashFlowRow[] =>
  months.map((month) => {
    const expenses = totalExpenses(month);
    return { month: month.month, income: month.income, expenses, net: month.income - expenses };
  });

/** The last `count` months; a count past the data's length returns all of it. */
export const lastMonths = <T>(rows: readonly T[], count: number): T[] =>
  rows.slice(Math.max(0, rows.length - Math.max(0, count)));

export const cashFlowTotals = (rows: readonly CashFlowRow[]): CashFlowTotals =>
  rows.reduce<CashFlowTotals>(
    (totals, row) => ({
      income: totals.income + row.income,
      expenses: totals.expenses + row.expenses,
      net: totals.net + row.net,
      negativeMonths: totals.negativeMonths + (row.net < 0 ? 1 : 0),
    }),
    { income: 0, expenses: 0, net: 0, negativeMonths: 0 }
  );

export interface Extreme {
  month: string;
  value: number;
}

export const extremeBy = <T extends { month: string }>(
  rows: readonly T[],
  value: (row: T) => number,
  pick: "min" | "max"
): Extreme | null =>
  rows.reduce<Extreme | null>((best, row) => {
    const current = value(row);
    if (!best) return { month: row.month, value: current };
    const better = pick === "min" ? current < best.value : current > best.value;
    return better ? { month: row.month, value: current } : best;
  }, null);

export interface WaterfallStep {
  key: string;
  kind: "total" | "increase" | "decrease";
  /** Signed change for a step, the balance for a total. */
  value: number;
  start: number;
  end: number;
}

/**
 * A cash bridge: the opening balance, then income and each expense category as signed steps,
 * then the closing balance. Every step starts where the previous one ended, so the running
 * balance can cross zero and the bars still meet.
 */
export const waterfallSteps = (
  opening: number,
  months: readonly CashFlowMonth[]
): WaterfallStep[] => {
  const income = months.reduce((sum, month) => sum + month.income, 0);
  const steps: WaterfallStep[] = [
    { key: "opening", kind: "total", value: opening, start: 0, end: opening },
  ];
  let balance = opening;
  const push = (key: string, change: number) => {
    steps.push({
      key,
      kind: change >= 0 ? "increase" : "decrease",
      value: change,
      start: balance,
      end: balance + change,
    });
    balance += change;
  };
  push("income", income);
  for (const category of EXPENSE_CATEGORIES) {
    push(category, -months.reduce((sum, month) => sum + month.expenses[category], 0));
  }
  steps.push({ key: "closing", kind: "total", value: balance, start: 0, end: balance });
  return steps;
};

/** The balance at the start of each month, from a starting balance and every month before it. */
export const openingBalances = (start: number, months: readonly CashFlowMonth[]): number[] => {
  let balance = start;
  return months.map((month) => {
    const opening = balance;
    balance += month.income - totalExpenses(month);
    return opening;
  });
};

export interface Quarter {
  key: string;
  months: string[];
}

/** Calendar quarters that the data covers completely, oldest first. */
export const completeQuarters = (months: readonly CashFlowMonth[]): Quarter[] => {
  const byQuarter = new Map<string, string[]>();
  for (const { month } of months) {
    const year = month.slice(0, 4);
    const quarter = Math.floor((Number(month.slice(5)) - 1) / 3) + 1;
    const key = `${year}-Q${quarter}`;
    byQuarter.set(key, [...(byQuarter.get(key) ?? []), month]);
  }
  return [...byQuarter.entries()]
    .filter(([, list]) => list.length === 3)
    .map(([key, list]) => ({ key, months: list }));
};

export interface WaterfallFrame {
  low: number;
  high: number;
  steps: WaterfallStep[];
}

/** The steps with a value domain that always includes zero, for drawing and animating. */
export const waterfallFrame = (steps: readonly WaterfallStep[]): WaterfallFrame => {
  const values = steps.flatMap((step) => [step.start, step.end]);
  return {
    low: Math.min(0, ...values),
    high: Math.max(0, ...values),
    steps: [...steps],
  };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Steps keep their keys from quarter to quarter, so each bar moves rather than being redrawn. */
export const interpolateWaterfall = (from: WaterfallFrame, to: WaterfallFrame) => (t: number) => ({
  low: mix(from.low, to.low, t),
  high: mix(from.high, to.high, t),
  steps: to.steps.map((step) => {
    const before = from.steps.find((other) => other.key === step.key) ?? step;
    return {
      ...step,
      value: mix(before.value, step.value, t),
      start: mix(before.start, step.start, t),
      end: mix(before.end, step.end, t),
    };
  }),
});
