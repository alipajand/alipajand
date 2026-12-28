import {
  NOW_IN_REVIEW_ID,
  NOW_MERGED_ID,
  NOW_PULLS,
  NOW_SECTION_COPY,
  type NowPull,
  type NowSection,
} from "data/now";
import {
  buildContributionViews,
  CONTRIBUTION_SNAPSHOT,
  type ContributionView,
} from "utils/contributions";

const IN_TEXT = new Intl.ListFormat("en-GB", { type: "conjunction", style: "long" });
const DAY = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

/** "December 26, 2026", or "December 7 – 12, 2026" when the pull requests merged on several days. */
const mergedOn = (dates: readonly string[]): string => {
  const days = [...dates].sort().map((date) => new Date(date));
  // Intl puts thin spaces around the dash.
  return DAY.formatRange(days[0], days[days.length - 1]).replace(/\s/g, " ");
};

interface PlacedPull {
  section: typeof NOW_IN_REVIEW_ID | typeof NOW_MERGED_ID;
  mergedAt: string;
  text: string;
}

const placePull = (entry: NowPull, views: readonly ContributionView[]): PlacedPull | null => {
  const name = `${entry.project} ${IN_TEXT.format(entry.numbers.map((number) => `#${number}`))}`;
  const pulls = entry.numbers.map((number) => {
    const pull = views.find(
      (view) => view.repository === entry.repository && view.number === number && view.kind === "pr"
    );
    if (!pull) throw new Error(`Now: ${entry.repository}#${number} is not in the snapshot`);
    return pull;
  });
  const merged = pulls.flatMap((pull) => (pull.mergedAt ? [pull.mergedAt] : []));
  if (merged.length === pulls.length) {
    const tags = new Set(pulls.map((pull) => pull.release?.tag));
    const [tag] = tags;
    const released = tags.size === 1 && tag ? ` and released in ${tag}` : "";
    return {
      section: NOW_MERGED_ID,
      mergedAt: [...merged].sort()[merged.length - 1],
      text: `${name}, merged ${mergedOn(merged)}${released}: ${entry.text}`,
    };
  }
  if (pulls.length > 1) {
    throw new Error(`Now: ${name} share one line but have not all merged; list them separately`);
  }
  if (pulls[0].status !== "open") return null;
  return { section: NOW_IN_REVIEW_ID, mergedAt: "", text: `${name}: ${entry.text}` };
};

/** The Now page with each pull request under the status GitHub gives it, newest merge first. */
export const buildNowSections = (
  views: readonly ContributionView[] = buildContributionViews(CONTRIBUTION_SNAPSHOT),
  entries: readonly NowPull[] = NOW_PULLS
): NowSection[] => {
  const placed = entries
    .map((entry) => placePull(entry, views))
    .filter((entry) => entry !== null)
    .sort((a, b) => b.mergedAt.localeCompare(a.mergedAt));
  return NOW_SECTION_COPY.map((section) => ({
    ...section,
    items: [
      ...section.items,
      ...placed.filter((entry) => entry.section === section.id).map((entry) => entry.text),
    ],
  })).filter((section) => section.items.length > 0);
};
