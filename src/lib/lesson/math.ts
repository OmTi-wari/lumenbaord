import type { LessonLine } from "./schema";

/** Removes differences in spacing and notation. It does not solve or rearrange anything. */
export function normalizeMath(text: string): string {
  return text
    .replace(/\\left|\\right|\\,|\\;/g, "")
    .replace(/\\(cdot|times)/g, "*")
    .replace(/[×·]/g, "*")
    .replace(/[−–]/g, "-")
    .replace(/[\s{}]/g, "")
    .replace(/X/g, "x");
}

/** Finds a known line written either way round. */
export function matchLine(text: string, lines: LessonLine[]): LessonLine | null {
  const [first, second, extra] = normalizeMath(text).split("=");
  if (!first || !second || extra !== undefined) return null;
  return (
    lines.find(
      ({ left, right }) =>
        (left.includes(first) && right.includes(second)) ||
        (left.includes(second) && right.includes(first)),
    ) ?? null
  );
}

const LOOKALIKES: Record<string, string> = {
  b: "6",
  l: "1",
  I: "1",
  "|": "1",
  o: "0",
  O: "0",
  s: "5",
  S: "5",
  z: "2",
  Z: "2",
  q: "9",
  g: "9",
};

export interface UnclearSymbol {
  index: number;
  symbol: string;
  digit: string;
}

/** The first letter that could be a badly written digit. Commands such as \frac are skipped. */
export function findUnclear(text: string): UnclearSymbol | null {
  const plain = text.replace(/\\[a-zA-Z]+/g, (command) => " ".repeat(command.length));
  for (const [index, symbol] of [...plain].entries()) {
    const digit = LOOKALIKES[symbol];
    if (digit) return { index, symbol, digit };
  }
  return null;
}

export const replaceUnclear = (text: string, { index, digit }: UnclearSymbol) =>
  text.slice(0, index) + digit + text.slice(index + 1);
