/** Packet 003. Only the editor owns the original input. This reader does no I/O.
 * The choice to keep a staff name sets a field, never a global exception to redaction. */
import {
  ACB,
  addBoardWords,
  boardAge,
  boardPatientNames,
  clearAge,
  isHeading,
  mixesPatients,
  namesAfterAge,
  namedCase,
  parseBoardLine,
  patientCueBefore,
  readBoard,
  sexedAges,
  type BoardLine,
  type UnreadLine,
} from "../../content/acgme/board";
import { mayBeName } from "../../content/acgme/laterNames";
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
  const lines = raw.split("\n");
  for (const line of lines) {
    // B01: a line that is only a name and an age is no case, so its name comes from the name rule itself. A setup's own
    // name taken for a person's ("acoustic neuroma 45M") is kept.
    const names =
      parseBoardLine(line, staff)?.findings ??
      boardPatientNames(line, staff)
        .filter(
          (text) =>
            findProcedure(text)?.text.toLowerCase() !==
            text.trim().toLowerCase(),
        )
        .map((text) => ({ text, type: "NAME" as const }));
    for (const f of names) {
      const word = f.text.trim();
      if (!word) continue;
      // Whole words only: the surname Cho is not part of "Chole", nor Tran of "Transplant".
      const inWord = (at: number) =>
        /^\p{L}{2}$/u.test(line.slice(at - 1, at + 1)) ||
        /^\p{L}{2}$/u.test(line.slice(at + word.length - 1, at + word.length + 1));
      for (
        let at = line.indexOf(word);
        at >= 0;
        at = line.indexOf(word, at + word.length)
      )
        if (f.type !== "NAME" || !inWord(at)) spans.push({
          ...f,
          start: offset + at,
          end: offset + at + word.length,
        });
    }
    // S-338: by position, and one capitalised word alone on a line of a longer note is a name too.
    for (const f of namesAfterAge(line, staff, lines.length > 1))
      spans.push({ ...f, start: offset + f.start, end: offset + f.end });
    const age = ageOf(line);
    const ages = sexedAges(line);
    if (age) ages.push({ ...age, index: line.indexOf(age.text) });
    for (const a of ages)
      if (
        a.months >= 90 * 12 &&
        !temperature.test(line.slice(0, a.index))
      )
        spans.push({
          start: offset + a.index,
          end: offset + a.index + a.text.length,
          text: a.text,
          type: "AGE>89",
        });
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
  return deidentify(partCase(masked), staff).clean;
}

/** S-338: the de-identifier takes two words in capitals right before an age for a name. Where the name before them is
 * already gone and Gas knows each word, they are the case, so a bar parts them from the age: "[NAME] MIS TLIF | 45F". */
const partCase = (text: string) =>
  text.replace(
    /(\[NAME\][\s,;]+)([A-Z][A-Z&-]+(?:\s+[A-Z][A-Z&-]+)+),?\s+(?=\d{1,3}\s?(?:[MF]|yo|y\/o|y\.o\.|years?[- ]old|-year-old)\b)/gi,
    (all, name: string, words: string) =>
      words === words.toUpperCase() &&
      words.split(/\s+/).every((w) => !mayBeName(w))
        ? `${name}${words} | `
        : all,
  );

/** S-383: "1st case lap chole, 2nd case EGD" numbers its cases, so it holds more than one. */
const numberedCases =
  /\b(?:1st|first)\s+case\b.*\b(?:2nd|second)\s+case\b|\bcase\s*#?1\b.*\bcase\s*#?2\b/is;

/** B03: one typed line that holds two patients ("…; TURP 71M", "…, then TURP 71M"), cut only where every part names
 * its own case and one age, so no fact can land on the other patient. Otherwise the line stays whole. */
function splitPatients(line: string): string[] {
  if (!mixesPatients(line)) return [line];
  const parts = line
    .split(/;|(?:,|\band\b)?\s*\bthen\b/i)
    .filter((p) => /\w/.test(p));
  return parts.every((p) => ageOf(p) && !mixesPatients(p) && namedCase(p))
    ? parts
    : [line];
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
  // B01: lines that look like a case and gave no row, named to the resident by line number and time only.
  const unread: UnreadLine[] = [];
  const cleanLines = clean.split("\n");
  const parts = cleanLines.flatMap((line, index) =>
    splitPatients(line).map((part) => ({ line: part, index })),
  );
  let slots = 0;
  for (const { line, index } of parts) {
    const read = readBoard(line, staff);
    const [row] = read.lines;
    if (!row) {
      for (const u of read.unread) unread.push({ ...u, line: index + 1 });
      if (read.unread.length && slot.test(line)) slots++;
      continue;
    }
    rowLines.push(index);
    if (row.ageBand && !ageOf(line)) delete row.ageBand;
    if (slot.test(line) || (row.ageBand && row.anesthesia.length)) slots++;
    if (line.includes("[AGE>89]") && !mixesPatients(line))
      row.ageBand = ageBandFromMonths(90 * 12);
    // A finding includes its original text, so it must never leave the reader.
    removed.push(...row.findings.map((f) => f.type));
    rows.push({ ...row, findings: [] });
  }
  // B03: more than one patient in the text: two ages, two ASA classes, or lines that name different cases.
  const written = parts.filter((p) => p.line.trim() && !isHeading(p.line));
  const named = written.map((p) => namedCase(p.line));
  // The typed text has to agree: there "Temp 99 F" is a temperature, which the tag [AGE>89] has lost.
  const mixed = mixesPatients(clean) && mixesPatients(raw);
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
  const parsed = parsePlanText(note.replace(ACB, "adductor canal block"), staff);
  parsed.clean = deidentify(note, staff).clean;
  removed.push(...parsed.findings.map((f) => f.type));
  parsed.findings = [];
  // Preserve the existing note parser's spoken ages and pediatric setup matching.
  // Use the board reader only for its additional compact forms, e.g. 45M.
  const compact = ageOf(parsed.clean) && clearAge(parsed.clean, raw);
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
