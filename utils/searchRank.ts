import { SEARCH_GROUPS, type SearchGroup } from "data/search";
import { matchesAllWords, normalizeSearchText, searchWords } from "utils/searchText";

export type SearchEntryGroup = Exclude<SearchGroup, "recent">;

export interface SearchEntry {
  group: SearchEntryGroup;
  title: string;
  href: string;
  /** Shown under the title: a summary, a status, or where the entry lives. */
  detail?: string;
  /** Matched but not shown: tags, technologies, other names for the same thing. */
  keywords?: string;
}

export interface SearchResultGroup {
  group: SearchGroup;
  entries: SearchEntry[];
}

/** Ties between equally good matches go to the broader destination. */
const GROUP_WEIGHT: Record<SearchEntryGroup, number> = {
  pages: 4,
  "case-studies": 3,
  writing: 2,
  "open-source": 2,
  playground: 1,
  experience: 1,
  contributions: 0,
  components: 0,
  sections: 0,
};

const isWordCharacter = (character: string | undefined): boolean =>
  character !== undefined && /[\p{L}\p{N}]/u.test(character);

/** start when the word begins a word in the field, inside when it only appears within one. */
const wordScore = (field: string, word: string, start: number, inside: number): number => {
  let index = field.indexOf(word);
  if (index === -1) return 0;
  while (index !== -1) {
    if (!isWordCharacter(field[index - 1])) return start;
    index = field.indexOf(word, index + 1);
  }
  return inside;
};

export const scoreEntry = (entry: SearchEntry, query: string): number => {
  const words = searchWords(query);
  const phrase = words.join(" ");
  const title = normalizeSearchText(entry.title);
  const keywords = normalizeSearchText(entry.keywords ?? "");
  const detail = normalizeSearchText(entry.detail ?? "");

  let score = GROUP_WEIGHT[entry.group];
  if (title === phrase) score += 100;
  else if (title.startsWith(phrase)) score += 40;
  else score += wordScore(title, phrase, 20, 0);

  for (const word of words) {
    score += Math.max(
      wordScore(title, word, 12, 6),
      wordScore(keywords, word, 5, 3),
      wordScore(detail, word, 2, 1)
    );
  }
  return score;
};

export const entryMatches = (entry: SearchEntry, query: string): boolean =>
  matchesAllWords(`${entry.title} ${entry.keywords ?? ""} ${entry.detail ?? ""}`, query);

/**
 * Entries matching every word of the query, best first, grouped. Groups are ordered by their best
 * entry so the strongest match always leads, and each group shows at most `perGroup` entries.
 */
export const searchEntries = (
  entries: readonly SearchEntry[],
  query: string,
  perGroup: number
): SearchResultGroup[] => {
  const ranked = entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entryMatches(entry, query))
    .map((item) => ({ ...item, score: scoreEntry(item.entry, query) }))
    .sort((a, b) => b.score - a.score || a.index - b.index);

  const groups = new Map<SearchGroup, SearchEntry[]>();
  for (const { entry } of ranked) {
    const list = groups.get(entry.group) ?? [];
    if (list.length < perGroup) list.push(entry);
    groups.set(entry.group, list);
  }
  return [...groups].map(([group, list]) => ({ group, entries: list }));
};

export interface HighlightSegment {
  text: string;
  match: boolean;
}

/** Splits text into matched and unmatched runs for every query word, ignoring case and accents. */
export const highlightSegments = (text: string, query: string): HighlightSegment[] => {
  const words = searchWords(query);
  if (words.length === 0) return [{ text, match: false }];

  let normalized = "";
  const origin: number[] = [];
  for (let index = 0; index < text.length;) {
    const character = String.fromCodePoint(text.codePointAt(index) ?? 0);
    for (const unit of normalizeSearchText(character)) {
      normalized += unit;
      for (let k = 0; k < unit.length; k += 1) origin.push(index);
    }
    index += character.length;
  }
  origin.push(text.length);

  const marked = new Array<boolean>(text.length).fill(false);
  for (const word of words) {
    for (let at = normalized.indexOf(word); at !== -1; at = normalized.indexOf(word, at + 1)) {
      const from = origin[at];
      const to = origin[at + word.length] ?? text.length;
      for (let index = from; index < Math.max(to, from + 1); index += 1) marked[index] = true;
    }
  }

  const segments: HighlightSegment[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const last = segments.at(-1);
    if (last && last.match === marked[index]) last.text += text[index];
    else segments.push({ text: text[index], match: marked[index] });
  }
  return segments;
};

const ENTRY_GROUPS = new Set<string>(SEARCH_GROUPS.filter((group) => group !== "recent"));

const isEntry = (value: unknown): value is SearchEntry => {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.group === "string" &&
    ENTRY_GROUPS.has(entry.group) &&
    typeof entry.title === "string" &&
    typeof entry.href === "string" &&
    entry.href.startsWith("/") &&
    !entry.href.startsWith("//") &&
    (entry.detail === undefined || typeof entry.detail === "string") &&
    (entry.keywords === undefined || typeof entry.keywords === "string")
  );
};

/** The index as fetched: anything that is not a well-formed same-site entry is dropped. */
export const toSearchEntries = (value: unknown): SearchEntry[] =>
  Array.isArray(value) ? value.filter(isEntry) : [];
