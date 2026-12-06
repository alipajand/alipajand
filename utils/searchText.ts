export const normalizeSearchText = (value: string): string =>
  value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

export const searchWords = (query: string): string[] =>
  normalizeSearchText(query).split(/\s+/).filter(Boolean);

export const matchesAllWords = (text: string, query: string): boolean => {
  const words = searchWords(query);
  if (words.length === 0) return true;
  const haystack = normalizeSearchText(text);
  return words.every((word) => haystack.includes(word));
};
