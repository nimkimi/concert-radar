// Sign letters come in narrow and wide sets, so a name can fill its rail.
// Archivo has the same range as a variable axis (62% to 125%). These are its
// advance widths in em at weight 900, measured at 62%, 100% and 125%.
type Widths = readonly [number, number, number];

const STOPS = [62, 100, 125] as const;
const DEFAULT: Widths = [0.51, 0.8, 0.97];
const WIDTHS: Record<string, Widths> = {
  " ": [0.23, 0.3, 0.41], // includes the word-spacing set on .letters
  "&": [0.57, 0.89, 1.06],
  ".": [0.22, 0.33, 0.38],
  ",": [0.22, 0.33, 0.38],
  "-": [0.24, 0.33, 0.42],
  "'": [0.21, 0.28, 0.32],
  "/": [0.28, 0.31, 0.31],
  "!": [0.27, 0.33, 0.39],
  I: [0.26, 0.37, 0.4],
  M: [0.7, 0.97, 1.18],
  W: [0.73, 1, 1.23],
  Æ: [0.74, 1.02, 1.25],
};
for (const c of "0123456789EFJLPSTZ") WIDTHS[c] = [0.46, 0.7, 0.85];
for (const c of "GOQØ") WIDTHS[c] = [0.55, 0.83, 1.01];

/** Splits a long name into two lines of about the same length. */
export function splitName(name: string): [string, string] | null {
  const words = name.split(" ");
  if (words.length < 2) return null;
  const splits = words.slice(1).map((_, i): [string, string] => [
    words.slice(0, i + 1).join(" "),
    words.slice(i + 1).join(" "),
  ]);
  const longest = (s: [string, string]) => Math.max(s[0].length, s[1].length);
  return splits.reduce((best, s) => (longest(s) < longest(best) ? s : best));
}

/**
 * Letter width (percent) that makes `text` fill a rail `rail` em long, and a
 * font-size factor below 1 when even the narrowest letters are too wide.
 */
export function fitLetters(text: string, rail: number): { stretch: number; scale: number } {
  const total = [0, 0, 0];
  // Decomposing drops accents: Ó is as wide as O.
  for (const c of text.toUpperCase().normalize("NFD").replace(/\p{M}/gu, "")) {
    (WIDTHS[c] ?? DEFAULT).forEach((w, i) => (total[i] += w));
  }
  const [narrow, normal, wide] = total;
  if (rail >= wide) return { stretch: 125, scale: 1 };
  if (rail <= narrow) return { stretch: 62, scale: Math.floor((rail / narrow) * 100) / 100 };
  const [i, from, to] = rail < normal ? [0, narrow, normal] : [1, normal, wide];
  const stretch = STOPS[i] + ((rail - from) / (to - from)) * (STOPS[i + 1] - STOPS[i]);
  return { stretch: Math.floor(stretch), scale: 1 };
}
