// Advance widths of the uppercase display face (Archivo, font-stretch 125%) in em.
const ADVANCE: Record<string, number> = {
  A: 0.933,
  B: 0.914,
  C: 0.942,
  D: 0.933,
  E: 0.863,
  F: 0.799,
  G: 1.012,
  H: 0.989,
  I: 0.373,
  J: 0.734,
  K: 0.951,
  L: 0.754,
  M: 1.148,
  N: 0.988,
  O: 1.013,
  P: 0.861,
  Q: 1.013,
  R: 0.933,
  S: 0.867,
  T: 0.848,
  U: 0.968,
  V: 0.904,
  W: 1.213,
  X: 0.94,
  Y: 0.918,
  Z: 0.857,
  "&": 1.001,
  ",": 0.35,
  ".": 0.35,
  ":": 0.344,
  "-": 0.416,
  "/": 0.308,
  "'": 0.278,
  "’": 0.305,
  "(": 0.371,
  ")": 0.371,
  "?": 0.715,
  "!": 0.358,
};

const DIGIT = 0.803;
const UNKNOWN = 1.2;
const SAFETY = 1.03;

const wordWidth = (word: string) =>
  [...word.toUpperCase()].reduce(
    (sum, char) => sum + (ADVANCE[char] ?? (/\d/.test(char) ? DIGIT : UNKNOWN)),
    0
  );

export const longestWordEm = (title: string) => {
  const widest = Math.max(0, ...title.split(/\s+/).map(wordWidth));
  return Math.ceil(widest * SAFETY * 100) / 100;
};
