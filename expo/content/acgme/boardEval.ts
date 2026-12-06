/**
 * D-32b: measures the board name rule (parseBoardLine) on tests/fixtures/board-golden.json.
 * Recall: identifier words that do not survive into the card label. Keep rate: procedure words that do.
 */
import { parseBoardLine } from "./board";

export type BoardGoldenLine = { line: string; ids: string[]; keep: string[] };

export type BoardLineResult = {
  line: string;
  label: string;
  leaked: string[];
  lost: string[];
};

export type BoardEval = {
  lines: BoardLineResult[];
  ids: { removed: number; total: number };
  keep: { kept: number; total: number };
  /** Lines with an identifier that also lost a procedure word, or lines with no identifier that lost one. */
  overRemoved: number;
};

const has = (label: string, word: string) =>
  new RegExp(
    `(^|[^A-Za-z0-9])${word.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}($|[^A-Za-z0-9])`,
    "i",
  ).test(label);

export function evaluateBoard(
  lines: BoardGoldenLine[],
  attendings: string[],
): BoardEval {
  const results = lines.map((g) => {
    const label = parseBoardLine(g.line, attendings)?.label ?? "";
    // An identifier is leaked if it appears in the label with the same case (names in procedure words are rare).
    const leaked = g.ids.filter((w) => label.includes(w));
    const lost = g.keep.filter((w) => !has(label, w));
    return { line: g.line, label, leaked, lost };
  });
  const idTotal = lines.reduce((n, g) => n + g.ids.length, 0);
  const keepTotal = lines.reduce((n, g) => n + g.keep.length, 0);
  return {
    lines: results,
    ids: {
      removed: idTotal - results.reduce((n, r) => n + r.leaked.length, 0),
      total: idTotal,
    },
    keep: {
      kept: keepTotal - results.reduce((n, r) => n + r.lost.length, 0),
      total: keepTotal,
    },
    overRemoved: results.filter((r) => r.lost.length).length,
  };
}

export function formatBoardReport(e: BoardEval): string {
  const out = [
    `Board name rule: identifiers removed ${e.ids.removed}/${e.ids.total}; procedure words kept ${e.keep.kept}/${e.keep.total}; lines that lost a procedure word ${e.overRemoved}/${e.lines.length}`,
  ];
  for (const r of e.lines)
    if (r.leaked.length || r.lost.length)
      out.push(
        `  ${r.leaked.length ? `LEAK ${r.leaked.join(", ")}` : ""}${r.leaked.length && r.lost.length ? "; " : ""}${r.lost.length ? `LOST ${r.lost.join(", ")}` : ""}  ← "${r.line}" → "${r.label}"`,
      );
  return out.join("\n");
}
