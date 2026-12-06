"use client";

import { useEffect, useState } from "react";

import { formatMs } from "data/performanceLab/lab";
import { RATING_LABELS, VITALS_COPY } from "data/performanceLab/method";
import { supportsEntryType } from "features/playground/performance/measure/environment";
import { type VitalRow, VitalsView } from "features/playground/performance/method/VitalsView";
import {
  cumulativeLayoutShift,
  type InteractionEvent,
  interactionToNextPaint,
  type LayoutShift,
  rate,
  type ResourceSample,
  resourceTotals,
} from "features/playground/performance/model/vitals";

interface Observed {
  lcp: number | null;
  shifts: LayoutShift[];
  events: InteractionEvent[];
  longTasks: number[];
  ttfb: number | null;
  resources: ResourceSample[];
}

type ShiftEntry = PerformanceEntry & { value: number; hadRecentInput: boolean };
type EventEntry = PerformanceEntry & { interactionId?: number };

const observe = (
  type: string,
  onEntries: (entries: PerformanceEntry[]) => void,
  options: PerformanceObserverInit = {}
): (() => void) => {
  if (!supportsEntryType(type)) return () => {};
  const observer = new PerformanceObserver((list) => onEntries(list.getEntries()));
  try {
    observer.observe({ type, buffered: true, ...options });
  } catch {
    return () => {};
  }
  return () => observer.disconnect();
};

const toSample = (entry: PerformanceResourceTiming): ResourceSample => ({
  name: entry.name,
  initiatorType: entry.initiatorType,
  transferSize: entry.transferSize ?? 0,
  encodedBodySize: entry.encodedBodySize ?? 0,
  decodedBodySize: entry.decodedBodySize ?? 0,
});

const unsupported = (type: string) => VITALS_COPY.unsupported(type);

const vitalRows = (observed: Observed): VitalRow[] => {
  const row = (id: VitalRow["id"], value: string, rating: string | null, detail = "") => ({
    id,
    value,
    rating,
    detail,
  });
  const lcp = supportsEntryType("largest-contentful-paint")
    ? observed.lcp === null
      ? row("lcp", VITALS_COPY.waiting, null)
      : row("lcp", formatMs(observed.lcp), RATING_LABELS[rate("lcp", observed.lcp)])
    : row("lcp", "–", null, unsupported("largest-contentful-paint"));
  const clsValue = cumulativeLayoutShift(observed.shifts);
  const cls = supportsEntryType("layout-shift")
    ? row("cls", clsValue.toFixed(3), RATING_LABELS[rate("cls", clsValue)])
    : row("cls", "–", null, unsupported("layout-shift"));
  const inpValue = interactionToNextPaint(observed.events);
  const inp = supportsEntryType("event")
    ? inpValue
      ? row(
          "inp",
          formatMs(inpValue.value),
          RATING_LABELS[rate("inp", inpValue.value)],
          VITALS_COPY.interactions(inpValue.interactions)
        )
      : row("inp", "–", null, VITALS_COPY.noInteraction)
    : row("inp", "–", null, unsupported("event"));
  const ttfb =
    observed.ttfb === null
      ? row("ttfb", "–", null, unsupported("navigation"))
      : row("ttfb", formatMs(observed.ttfb), null);
  const total = observed.longTasks.reduce((sum, duration) => sum + duration, 0);
  const longTasks = supportsEntryType("longtask")
    ? row("longTasks", VITALS_COPY.tasks(observed.longTasks.length, total), null)
    : row("longTasks", "–", null, unsupported("longtask"));
  return [lcp, cls, inp, ttfb, longTasks];
};

const VitalsLab = () => {
  const [observed, setObserved] = useState<Observed>({
    lcp: null,
    shifts: [],
    events: [],
    longTasks: [],
    ttfb: null,
    resources: [],
  });

  useEffect(() => {
    const update = (change: (current: Observed) => Observed) => setObserved(change);
    const navigation = performance.getEntriesByType?.("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    if (navigation) update((current) => ({ ...current, ttfb: navigation.responseStart }));

    const stops = [
      observe("largest-contentful-paint", (entries) => {
        const last = entries[entries.length - 1];
        if (last) update((current) => ({ ...current, lcp: last.startTime }));
      }),
      observe("layout-shift", (entries) =>
        update((current) => ({
          ...current,
          shifts: [
            ...current.shifts,
            ...(entries as ShiftEntry[]).map((entry) => ({
              startTime: entry.startTime,
              value: entry.value,
              hadRecentInput: entry.hadRecentInput,
            })),
          ],
        }))
      ),
      observe(
        "event",
        (entries) =>
          update((current) => ({
            ...current,
            events: [
              ...current.events,
              ...(entries as EventEntry[]).map((entry) => ({
                interactionId: entry.interactionId ?? 0,
                duration: entry.duration,
              })),
            ],
          })),
        { durationThreshold: 16 } as PerformanceObserverInit
      ),
      observe("longtask", (entries) =>
        update((current) => ({
          ...current,
          longTasks: [...current.longTasks, ...entries.map((entry) => entry.duration)],
        }))
      ),
      observe("resource", (entries) =>
        update((current) => ({
          ...current,
          resources: [
            ...current.resources,
            ...(entries as PerformanceResourceTiming[]).map(toSample),
          ],
        }))
      ),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);

  const totals = resourceTotals(observed.resources);
  return (
    <VitalsView
      vitals={vitalRows(observed)}
      resources={totals}
      withheld={totals.reduce((sum, row) => sum + row.withheld, 0)}
    />
  );
};

export default VitalsLab;
