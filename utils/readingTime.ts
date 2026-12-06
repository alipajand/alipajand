const WORDS_PER_MINUTE = 230;

const FENCED_BLOCK_RE = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const HTML_TAG_RE = /<[^>]+>/g;
const LINK_TARGET_RE = /\]\([^)]*\)/g;
const WORD_RE = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu;

/**
 * Words a reader reads in the prose. Fenced blocks (code and diagram specs) are left out: code is
 * read at a different pace, and a diagram spec renders as a figure, not as its YAML.
 */
export const countWords = (markdown: string): number =>
  (
    markdown
      .replace(FENCED_BLOCK_RE, " ")
      .replace(HTML_TAG_RE, " ")
      .replace(LINK_TARGET_RE, "]")
      .match(WORD_RE) ?? []
  ).length;

export const readingMinutes = (words: number): number =>
  Math.max(1, Math.round(words / WORDS_PER_MINUTE));
