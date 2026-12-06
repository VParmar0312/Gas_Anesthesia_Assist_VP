/** D-32b: prints the board name-rule report on tests/fixtures/board-golden.json. */
import fs from "node:fs";
import path from "node:path";
import {
  BoardGoldenLine,
  evaluateBoard,
  formatBoardReport,
} from "../content/acgme/boardEval";

const golden: { attendings: string[]; lines: BoardGoldenLine[] } = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "..", "tests", "fixtures", "board-golden.json"),
    "utf8",
  ),
);
console.log(formatBoardReport(evaluateBoard(golden.lines, golden.attendings)));
