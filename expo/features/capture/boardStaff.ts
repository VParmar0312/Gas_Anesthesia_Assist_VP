/** S-034: on a board, a titled staff name ("Dr. Example") that is not in the staff list can be kept as the attending
 * of one row, and only that row. Each choice names its row by index and by the row's de-identified label, so a choice
 * made for one row is never applied to another: not after the row is deselected, not after the text is edited, not when
 * two rows hold the same name. Where the row a name came from cannot be known for certain, no choice is offered.
 * Called only by the local review strip; a candidate never goes into a label, the parsed text, a URL or a build request. */
import { parseBoardLine, type BoardLine } from "../../content/acgme/board";
import { attendingCandidates } from "./readCapture";

/** A staff choice for one board row. `label` is the row's de-identified label when the choice was made. */
export type RowStaffChoice = { row: number; name: string; label: string };

type Read = { rows: BoardLine[]; rowLines: number[]; lineCount: number };

/** Names that may be kept as the attending of each row, aligned with `read.rows`. Empty for every row when a row cannot
 * be tied to exactly one line of the original input (the safe default). */
export function rowStaffCandidates(
  raw: string,
  staff: string[],
  read: Read,
): string[][] {
  const none = read.rows.map(() => []);
  const lines = raw.trim().split("\n");
  if (
    lines.length !== read.lineCount ||
    read.rowLines.length !== read.rows.length ||
    new Set(read.rowLines).size !== read.rowLines.length
  )
    return none;
  return read.rows.map((row, i) => {
    const line = lines[read.rowLines[i]];
    if (row.attending || line === undefined) return [];
    // Both readers must agree the name is staff on this line: the note reader's titled name, and the board reader's
    // attending (it reads "Dr. Example 45M" as the patient, which the note reader alone would offer).
    const board = parseBoardLine(line, staff);
    if (!board?.attending) return [];
    return attendingCandidates(line, staff).filter(
      (n) => n === board.attending,
    );
  });
}

/** Tap on "Keep as attending" for one row: chooses `name` for that row, or clears it if it was already chosen. Never
 * changes another row's choice. */
export function toggleRowStaff(
  choices: RowStaffChoice[],
  row: number,
  name: string,
  label: string,
): RowStaffChoice[] {
  const was = choices.find((c) => c.row === row);
  const rest = choices.filter((c) => c.row !== row);
  return was?.name === name ? rest : [...rest, { row, name, label }];
}

/** A deselected row loses its choice; choosing again is needed after it is selected again. */
export function dropRowStaff(
  choices: RowStaffChoice[],
  row: number,
): RowStaffChoice[] {
  return choices.filter((c) => c.row !== row);
}

/** The chosen name for a row, if the choice still holds for the row as it reads now. */
export function rowStaffFor(
  choices: RowStaffChoice[],
  row: number,
  rows: BoardLine[],
  candidates: string[][],
  skip: number[] = [],
): string | undefined {
  const mine = choices.filter((c) => c.row === row);
  const line = rows[row];
  if (mine.length !== 1 || !line || skip.includes(row) || line.attending)
    return undefined;
  const [c] = mine;
  return c.label === line.label && (candidates[row] ?? []).includes(c.name)
    ? c.name
    : undefined;
}

/** The selected rows, in order, each with its own staff choice where that choice still holds. */
export function applyRowStaff(
  rows: BoardLine[],
  skip: number[],
  choices: RowStaffChoice[],
  candidates: string[][],
): BoardLine[] {
  return rows.flatMap((row, i) => {
    if (skip.includes(i)) return [];
    const name = rowStaffFor(choices, i, rows, candidates, skip);
    return [name ? { ...row, attending: name } : row];
  });
}
