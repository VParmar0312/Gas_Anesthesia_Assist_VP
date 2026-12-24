/** Packet 003. Only the editor owns the original input. This reader does no I/O.
 * The choice to keep a staff name sets a field, never a global exception to redaction. */
import {
  ACB,
  addBoardWords,
  boardAge,
  boardPatientNames,
  clearAge,
  measuresRead,
  isHeading,
  mixesPatients,
  namedCase,
  parseBoardLine,
  patientCueBefore,
  readBoard,
  type BoardLine,
  type UnreadLine,
} from "../../content/acgme/board";
import { ageOf, maskNames, tagsIn } from "../../content/acgme/maskNames";
import { ageBandFromMonths } from "../../content/acgme/migrate";
import {
  childFromBand,
  noteProcedure,
  ownAges,
  type ParsedPlan,
  parsePlanText,
  withoutKin,
} from "../../content/acgme/parsePlan";
import { planTextFrom, splitPreChart } from "../../content/acgme/preChart";
import {
  deidentify,
  type IdentifierType,
  NAME_WORD,
  oneSpelling,
  plainLetters,
} from "../../utils/deidentify";
import { isClinical } from "../../utils/clinicalWords";
import { readPeople } from "../../content/acgme/savedName";
import type { GasCase } from "../../content/caseWorkspace";
import { withNote } from "../../content/planRead";

export type CaptureKind = "board" | "note" | "detail";
type Options = { kind?: CaptureKind; dictation?: boolean };

const slot =
  /^\s*(?:(?:OR|Rm|Room|Suite)\s*#?\s*\d+|(?:[01]?\d|2[0-3]):?[0-5]\d\b)/i;
const titled = new RegExp(
  "^(?:(?:[Aa]ttending:?\\s+)?Dr\\.?|[Aa]ttending:?)\\s+(" +
    NAME_WORD +
    "(?:\\s+" +
    NAME_WORD +
    ")?)$",
);

/** S-383: "1st case lap chole, 2nd case EGD" numbers its cases, so it holds more than one. */
const numberedCases =
  /\b(?:1st|first)\s+case\b.*\b(?:2nd|second)\s+case\b|\bcase\s*#?1\b.*\bcase\s*#?2\b/is;

const cut = (line: string) =>
  line
    .split(/;|(?:,|\band\b)?\s*\bthen\b/i)
    .filter((p) => /\w/.test(p));
/** B03: one typed line that holds two patients ("…; TURP 71M", "…, then TURP 71M"), cut only where every part names
 * its own case and one age, so no fact can land on the other patient. Otherwise the line stays whole. */
function splitPatients(line: string): string[] {
  if (!mixesPatients(line)) return [line];
  const parts = cut(line);
  return parts.every((p) => ageOf(p) && !mixesPatients(p) && namedCase(p))
    ? parts
    : [line];
}

type Part = { line: string; index: number; said: string };
/** Each line of the text without its names, a line of two patients in its parts, with the same words as typed. */
function partsOf(clean: string, raw: string): Part[] {
  const lines = raw.split(/\r?\n/);
  return clean.split("\n").flatMap((line, index) => {
    const parts = splitPatients(line);
    if (parts.length === 1) return [{ line, index, said: lines[index] ?? line }];
    // S-760: whose each number is, is read as typed here too. Where the typed line falls apart otherwise, nothing says what
    // stood for a name, so the part has no weight.
    const typed = cut(lines[index] ?? "");
    return parts.map((part, i) => ({
      line: part,
      index,
      said: typed.length === parts.length ? typed[i] : part.includes("[NAME]") ? part.replace(/\d[\d.]* ?(?:kg|kilo|lb|pound)\w*/gi, " ") : part,
    }));
  });
}

/** B03: more than one patient in the text: two ages, two ASA classes, or lines that name different cases. */
function patientsIn(parts: Part[], clean: string, raw: string, staff: string[]) {
  const written = parts.filter((p) => p.line.trim() && !isHeading(p.line));
  const named = written.map((p) => namedCase(p.line));
  // The typed text has to agree: there "Temp 99 F" is a temperature, which the tag [AGE>89] has lost.
  const mixed = mixesPatients(clean) && mixesPatients(withoutKin(raw));
  // One line with every fact, and another case word on its own line, is one patient's case: nothing there shows a second
  // patient ("Total thyroidectomy 45F GETA asa 2", then "neck dissection").
  const own = written.map((p) => !!ageOf(p.line) || /\basa\s*[1-6iv]/i.test(p.line));
  const facts = written.filter(
    (p, i) => own[i] || parseBoardLine(p.line, staff)?.anesthesia.length,
  ).length;
  const several =
    mixed ||
    numberedCases.test(clean) ||
    (new Set(named.filter(Boolean)).size > 1 && facts !== 1);
  return { written, named, mixed, own, several };
}
/** The same for Paste a plan, whose text the resident may have changed. */
export const holdsSeveral = (clean: string, raw: string, staff: string[]) => patientsIn(partsOf(clean, raw), clean, raw, staff).several;

export function readCapture(
  text: string,
  staff: string[],
  options: Options = {},
) {
  const raw = oneSpelling(text.trim());
  const lines = raw.split(/\r?\n/);
  const clean = maskNames(raw, staff);
  const removed = tagsIn(clean);
  const rows: BoardLine[] = [];
  // S-034: the de-identified line each row came from, by index, so a staff choice can be tied to one row.
  const rowLines: number[] = [];
  // B01: lines that look like a case and gave no row, named to the resident by line number and time only.
  const unread: UnreadLine[] = [];
  const cleanLines = clean.split("\n");
  const parts = partsOf(clean, raw);
  // S-479, S-670: who the attending is, is read on the text as typed: the mask has made "Dr. Okafor" and a patient's cell alike [NAME].
  const said = readPeople(raw, staff);
  const attendingOn = (index: number) => {
    const from = lines.slice(0, index).reduce((n, l) => n + l.length + 1, 0);
    return said.people.find((p) => p.is === "attending" && p.start >= from && p.start < from + lines[index].length);
  };
  let slots = 0;
  let columns = "";
  for (const { line, index, said: asTyped } of parts) {
    if (isHeading(line)) columns = line;
    const whole = parts.filter((p) => p.index === index).length === 1;
    // S-690: whose each number is, is read on the words as typed.
    const read = readBoard(line, staff, columns, asTyped);
    const [row] = read.lines;
    if (!row) {
      for (const u of read.unread) unread.push({ ...u, line: index + 1 });
      if (read.unread.length && slot.test(line)) slots++;
      continue;
    }
    rowLines.push(index);
    if (row.ageBand && !ageOf(asTyped)) delete row.ageBand;
    if (slot.test(line) || (row.ageBand && row.anesthesia.length)) slots++;
    if (ownAges(line, asTyped).includes("[AGE>89]") && !mixesPatients(line))
      row.ageBand = ageBandFromMonths(90 * 12);
    if (whole) {
      const theirs = attendingOn(index);
      if (theirs) row.attending = staff[theirs.i];
      else if (row.attending && staff.includes(row.attending)) row.attending = "";
    }
    // A finding includes its original text, so it must never leave the reader.
    removed.push(...row.findings.map((f) => f.type));
    rows.push({ ...row, findings: [] });
  }
  const { written, named, mixed, own, several } = patientsIn(parts, clean, raw, staff);
  // The board reading is offered only where every line is one patient's own case.
  const separate =
    several &&
    written.length > 1 &&
    (own.every(Boolean) || !own.some(Boolean)) &&
    written.every(
      (p, i) => named[i] && !mixesPatients(p.line) && (!mixed || ageOf(p.line)),
    );
  const kind: CaptureKind =
    options.kind ??
    (options.dictation
      ? "note"
      : slots >= 2 || separate
        ? "board"
        : raw.length < 40 && lines.length === 1 && !several
          ? "detail"
          : "note");
  const chart = options.dictation ? splitPreChart(clean) : undefined;
  const note = chart ? planTextFrom(chart) : clean;
  // B11: the note rules read "adductor canal block" but not "ACB"; the words kept stay as typed.
  const typed = chart ? planTextFrom(splitPreChart(raw)) : raw;
  const parsed = parsePlanText(note.replace(ACB, "adductor canal block"), staff, typed);
  parsed.clean = deidentify(note, staff).clean;
  parsed.asked = said.asked || !!said.attending;
  parsed.plan.attending = said.attending && staff[said.attending.i].trim();
  if (!said.attending) delete parsed.planEvidence.attending;
  else parsed.planEvidence.attending ??= parsed.plan.attending;
  removed.push(...parsed.findings.map((f) => f.type));
  parsed.findings = [];
  // Preserve the existing note parser's spoken ages and pediatric setup matching.
  // Use the board reader only for its additional compact forms, e.g. 45M.
  // S-546: the words that make weeks a pregnancy's may have gone with a name, so the text as typed has to agree.
  const compact = ageOf(parsed.clean) && boardAge(plainLetters(raw)) && clearAge(parsed.clean, raw);
  if (!parsed.fields.ageBand && compact) {
    parsed.fields.ageBand = ageBandFromMonths(compact.months);
    parsed.evidence.ageBand = parsed.fields.ageBand;
    const procedure = noteProcedure(
      parsed.clean,
      childFromBand(parsed.fields.ageBand),
    );
    if (procedure) {
      parsed.plan.procedure = procedure;
      parsed.planEvidence.procedure = procedure.text;
    }
    parsed.missing = parsed.missing.filter((x) => x !== "Patient age band");
  }
  if (several) {
    // Which patient a fact belongs to is not known, so none is kept and the log sheet asks.
    parsed.fields = {};
    parsed.evidence = {};
    parsed.plan = { attending: parsed.plan.attending };
    parsed.planEvidence = { attending: parsed.planEvidence.attending };
    parsed.missing = ["Anesthesia type", "Patient age band", "ASA class"];
  }
  // S-379: the few words of one case, read by both readers, whichever button saves them.
  else if (!options.dictation && (raw.length < 40 || kind === "detail"))
    addBoardWords(parsed);
  if (kind === "detail" && rows[0] && parsed.fields.ageBand)
    rows[0].ageBand = parsed.fields.ageBand;
  // Of two patients, neither's.
  parsed.read = several ? "" : measuresRead(parsed.clean, typed, parsed.fields.ageBand);
  return {
    kind,
    rows,
    rowLines,
    unread,
    several,
    lineCount: cleanLines.length,
    parsed,
    removed,
    chart,
  };
}

/**
 * S-760: `r.parsed` for the case that the text is added to: its age and weight are read with what the case says. Asked for the
 * case as it is when it is saved; the text as typed is only read here.
 */
export function readOnto(c: GasCase, r: ReturnType<typeof readCapture>, text: string): ParsedPlan {
  const raw = oneSpelling(text.trim());
  return { ...r.parsed, joint: withNote(c, r.parsed.clean, r.chart ? planTextFrom(splitPreChart(raw)) : raw, r.several) };
}

/** S-460: what the review strip counts. A note counts the tags it shows: `removed` also holds what the board reader found
 * on the same lines, which the note may still have. */
export function removedShown(r: ReturnType<typeof readCapture>, board: boolean): IdentifierType[] {
  const tags = tagsIn(r.parsed.clean);
  return board || !tags.length ? r.removed : tags;
}

/** Called only by the local review strip. No restoration of ID, date or other spans.
 * Never put the candidate in the parsed text, a URL, history or the builder request.
 * S-034a: a titled name is offered only where the board reader also reads it as staff: never after a patient cue
 * ("pt Dr. Example"), never when it is the name the board reader removes as the patient's on that line ("Dr. Example
 * 45M lap chole", "Example, Sam ..."), and a clinical word after the surname is the case, not the name.
 * S-034c: the rule holds per line. Where the board reader reads a case from the name's line, the name is offered only
 * if it is that line's attending for the board reader too ("pt Attending Dr. Example lap chole" has none: no offer).
 * Where the line holds no case for the board reader ("with Dr. Example" alone), the name is offered only when no patient
 * cue comes before it, also through a staff word ("pt Attending Dr. Example").
 * S-034d: patientCueBefore (shared with the board reader) looks through every staff word and a linking verb between
 * the cue and the title ("pt Att: Dr. Example", "Patient is Dr. Example"), so both readers give no attending there. */
export function attendingCandidates(typed: string, staff: string[]): string[] {
  const raw = oneSpelling(typed);
  const choices = new Set<string>();
  for (const f of deidentify(raw, staff).findings) {
    if (f.type !== "NAME") continue;
    const match = titled.exec(plainLetters(f.text));
    if (!match || patientCueBefore(raw.slice(0, f.start))) continue;
    const words = f.text.slice(-match[1].length).split(/\s+/);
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
    } else if (patientCueBefore(raw.slice(from, f.start))) continue;
    choices.add(name);
  }
  return [...choices];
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
