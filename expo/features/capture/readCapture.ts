/** Packet 003. Only the editor owns the original input. This reader does no I/O.
 * The choice to keep a staff name sets a field, never a global exception to redaction. */
import {
  boardAge,
  boardPatientNames,
  parseBoard,
  parseBoardLine,
  patientCueBefore,
  type BoardLine,
} from "../../content/acgme/board";
import { ageBandFromMonths } from "../../content/acgme/migrate";
import {
  childFromBand,
  findProcedure,
  parsePlanText,
} from "../../content/acgme/parsePlan";
import { planTextFrom, splitPreChart } from "../../content/acgme/preChart";
import {
  deidentify,
  findIdentifiers,
  type Finding,
  type IdentifierType,
  NAME_WORD,
} from "../../utils/deidentify";
import { isClinical } from "../../utils/clinicalWords";

export type CaptureKind = "board" | "note" | "detail";
type Options = { kind?: CaptureKind; dictation?: boolean };

const slot =
  /^\s*(?:(?:OR|Rm|Room|Suite)\s*#?\s*\d+|(?:[01]?\d|2[0-3]):?[0-5]\d\b)/i;
const temperature =
  /\b(?:t|tmax|tcurrent|temp|temperature|febrile|fever|afebrile|to|of|at)\s*:?\s*$/i;
const titled = new RegExp(
  "^(?:(?:[Aa]ttending:?\\s+)?Dr\\.?|[Aa]ttending:?)\\s+(" +
    NAME_WORD +
    "(?:\\s+" +
    NAME_WORD +
    ")?)$",
);

function ageOf(line: string) {
  const age = boardAge(line);
  if (!age || temperature.test(line.slice(0, line.indexOf(age.text))))
    return null;
  return age;
}

// Board findings can be relative to a line with room and time already stripped.
// As in firstDetailBuildText, mask those spans before the note reader splits a name.
function maskInput(raw: string, staff: string[]) {
  const spans = findIdentifiers(raw, staff);
  let offset = 0;
  for (const line of raw.split("\n")) {
    const board = parseBoardLine(line, staff);
    for (const f of board?.findings ?? []) {
      const word = f.text.trim();
      if (!word) continue;
      for (
        let at = line.indexOf(word);
        at >= 0;
        at = line.indexOf(word, at + word.length)
      )
        spans.push({
          ...f,
          start: offset + at,
          end: offset + at + word.length,
        });
    }
    const age = ageOf(line);
    if (age && age.months >= 90 * 12) {
      const start = offset + line.indexOf(age.text);
      spans.push({
        start,
        end: start + age.text.length,
        text: age.text,
        type: "AGE>89",
      });
    }
    offset += line.length + 1;
  }
  // Use the union. Masking a fragment first can otherwise expose the rest of a
  // longer finding from the other reader. Neither wording nor offsets are kept.
  const merged: Finding[] = [];
  for (const f of spans.sort((a, b) => a.start - b.start)) {
    const prev = merged.at(-1);
    if (!prev || prev.end <= f.start) merged.push(f);
    else prev.end = Math.max(prev.end, f.end);
  }
  let masked = raw;
  for (const f of merged.reverse())
    masked =
      masked.slice(0, f.start) + "[" + f.type + "]" + masked.slice(f.end);
  return deidentify(masked, staff).clean;
}

export function readCapture(
  text: string,
  staff: string[],
  options: Options = {},
) {
  const raw = text.trim();
  const lines = raw.split(/\r?\n/);
  const clean = maskInput(raw, staff);
  const removed = Array.from(
    clean.matchAll(/\[(NAME|ID|DATE|PLACE|AGE>89|CONTACT)\]/g),
    (m) => m[1] as IdentifierType,
  );
  const rows: BoardLine[] = [];
  // S-034: the de-identified line each row came from, by index, so a staff choice can be tied to one row.
  const rowLines: number[] = [];
  const cleanLines = clean.split("\n");
  let slots = 0;
  for (const [index, line] of cleanLines.entries()) {
    const [row] = parseBoard(line, staff);
    if (!row) continue;
    rowLines.push(index);
    if (row.ageBand && !ageOf(line)) delete row.ageBand;
    if (slot.test(line) || (row.ageBand && row.anesthesia.length)) slots++;
    if (line.includes("[AGE>89]")) row.ageBand = ageBandFromMonths(90 * 12);
    // A finding includes its original text, so it must never leave the reader.
    removed.push(...row.findings.map((f) => f.type));
    rows.push({ ...row, findings: [] });
  }
  const kind: CaptureKind =
    options.kind ??
    (options.dictation
      ? "note"
      : slots >= 2
        ? "board"
        : raw.length < 40 && lines.length === 1
          ? "detail"
          : "note");
  const chart = options.dictation ? splitPreChart(clean) : undefined;
  const note = chart ? planTextFrom(chart) : clean;
  const parsed = parsePlanText(note, staff);
  removed.push(...parsed.findings.map((f) => f.type));
  parsed.findings = [];
  // Preserve the existing note parser's spoken ages and pediatric setup matching.
  // Use the board reader only for its additional compact forms, e.g. 45M.
  const compact = ageOf(parsed.clean);
  if (!parsed.fields.ageBand && compact) {
    parsed.fields.ageBand = ageBandFromMonths(compact.months);
    parsed.evidence.ageBand = parsed.fields.ageBand;
    const procedure = findProcedure(
      parsed.clean,
      childFromBand(parsed.fields.ageBand),
    );
    if (procedure) {
      parsed.plan.procedure = procedure;
      parsed.planEvidence.procedure = procedure.text;
    }
    parsed.missing = parsed.missing.filter((x) => x !== "Patient age band");
  }
  if (kind === "detail" && rows[0] && parsed.fields.ageBand)
    rows[0].ageBand = parsed.fields.ageBand;
  return {
    kind,
    rows,
    rowLines,
    lineCount: cleanLines.length,
    parsed,
    removed,
    chart,
  };
}

/** Called only by the local review strip. No restoration of ID, date or other spans.
 * Never put the candidate in the parsed text, a URL, history or the builder request.
 * S-034a: a titled name is offered only where the board reader also reads it as staff: never after a patient cue
 * ("pt Dr. Example"), never when it is the name the board reader removes as the patient's on that line ("Dr. Example
 * 45M lap chole", "Example, Sam ..."), and a clinical word after the surname is the case, not the name.
 * S-034c: the rule holds per line. Where the board reader reads a case from the name's line, the name is offered only
 * if it is that line's attending for the board reader too ("pt Attending Dr. Example lap chole" has none: no offer).
 * Where the line holds no case for the board reader ("with Dr. Example" alone), the name is offered only when no patient
 * cue comes before it, also through a staff word ("pt Attending Dr. Example"). */
export function attendingCandidates(raw: string, staff: string[]): string[] {
  const choices = new Set<string>();
  for (const f of deidentify(raw, staff).findings) {
    if (f.type !== "NAME") continue;
    const match = titled.exec(f.text);
    if (!match || patientCueBefore(raw.slice(0, f.start))) continue;
    const words = match[1].split(/\s+/);
    while (words.length && isClinical(words[words.length - 1])) words.pop();
    const name = words.join(" ");
    if (!name || name.length > 60) continue;
    const from = raw.lastIndexOf("\n", f.start - 1) + 1;
    const to = raw.indexOf("\n", f.start);
    const line = raw.slice(from, to < 0 ? undefined : to).replace(/\r$/, "");
    if (boardPatientNames(line, staff).some((p) => sharesName(p, name)))
      continue;
    const board = parseBoardLine(line, staff);
    if (board) {
      if (board.attending !== name) continue;
    } else if (patientCueBefore(staffCueOff(raw.slice(from, f.start))))
      continue;
    choices.add(name);
  }
  return [...choices];
}

/** S-034c: for a line with no case, the text before a titled name without the staff words that may sit between a
 * patient cue and the title ("pt Attending Dr. Example", "patient: Att: Dr Example"), so the patient cue is still seen. */
const STAFF_WORD_END =
  /\b(?:attending|att|anesthesia|anesthesiologist|staff)\s*[:=-]?\s*$/i;
function staffCueOff(before: string): string {
  let rest = before;
  for (let m = STAFF_WORD_END.exec(rest); m; m = STAFF_WORD_END.exec(rest))
    rest = rest.slice(0, m.index);
  return rest;
}

/** True when any word of `name` is a word of the patient name `patient` (the safe side: no offer). */
function sharesName(patient: string, name: string): boolean {
  const words = new Set(
    patient
      .toLowerCase()
      .split(/[^\p{L}'’&-]+/u)
      .filter(Boolean),
  );
  return name
    .toLowerCase()
    .split(/\s+/)
    .some((w) => words.has(w));
}
