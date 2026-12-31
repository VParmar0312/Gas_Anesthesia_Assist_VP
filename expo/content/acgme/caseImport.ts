/**
 * D-34: import a case list the resident already keeps (a spreadsheet, another app's export) by pasting it as CSV or
 * tab-separated text. Every row is shown before anything is written; nothing is stored until the resident taps
 * "Add N". PDF and file picking need native modules (rows D-10a, D-34a).
 *
 * Privacy (ADR-002): the pasted text is class P0 and is never stored. Columns whose header names an identifier (name,
 * MRN, DOB, account, phone, address and similar) are dropped whole, without reading their values. Every other text
 * cell goes through the on-device de-identifier, and an exact age becomes the ACGME band. A site the de-identifier takes
 * out is left empty and owed, never filled from the last case (S-566), and so is a site or attending cell with a patient's
 * number, age, date or phone number in it (S-592, listCells.ts). The screen holds the text in memory while the list is open,
 * to read it again for its dates (S-568) or against a log that has changed (S-574), and lets it go with the list.
 */
import { deidentify, type IdentifierType, oneSpelling } from "../../utils/deidentify";
import {
  AcgmeCase,
  AgeBand,
  ageBands,
  AnesthesiaType,
  anesthesiaTypes,
  asGiven,
  caseTags,
  complications,
  FINISH,
  LATER,
  LIST_NOTE,
  notedFields,
  uniqueCaseId,
  UNSURE,
  ProcedureCategory,
  procedureCategories,
} from "./caseModel";
import { ageBandFromMonths, NO_DAY } from "./migrate";
import { yearOn } from "./graduation";
import { localDate } from "../serviceDay";
import type { Residency } from "./pace";
import { isSample, withoutSamples } from "../sample";
import { type Pair, sameName } from "./spelling";
import { csvColumns } from "./exportCases";
import { notKept, type Removed } from "./listCells";
import { type DateOrder, type DateQuestion, type DatesRead, isListDate, listDays, statedOrder } from "./listDays";
import { clearAge, parseBoardLine } from "./board";
import { MAX_AGE_YEARS } from "./parseCaseText";
import { maskNames } from "./maskNames";
import { painEntries } from "../logQuestions";

const identifierHeader =
  /\b(name|patient|pt|mrn|medical record|record( number| no)?|acct|account|fin|csn|encounter|dob|birth|ssn|social|phone|tel|email|address|street|zip|postcode|insurance|member|policy|room|bed)\b/i;

/**
 * S-369 (D-07): a patient's number under a place's or a chart's name ("Hospital number", "Hospital No", "Site ID"), and
 * identifiers written as one word ("casemrn", "patientname"). "Hospital" alone is still the site.
 */
const numberedHeader =
  /\b(hospital|site|facility|location|unit|chart|visit|admission|accession|health card|nhs)\s*(#|(no|num|nr|number|id|identifier|code)\b)|mrn|\b(patient|pt|first|last|full|sur|maiden|middle)name|\bpatient(id|no|number)\b|\bdateofbirth\b|\b(initials|surname|next of kin|guardian)\b/;

export type ImportColumn =
  | "date"
  | "age"
  /** S-606: "months" beside an age of 8. */
  | "age unit"
  | "procedure"
  | "anesthesia"
  | "asa"
  | "category"
  | "attending"
  | "site"
  | "year"
  /** S-299: a column of Gas's own CSV export, read as it was written (readGasExport). */
  | "gas"
  | "dropped"
  | "ignored";

/** S-565: a header with the attending's name. A surgeon, a resident or a nurse anesthetist is somebody else. */
const attendingHeader = /attending|\bstaff\b|\bstaffed by\b|\bsupervis(?:or|ing|ed)\b|faculty|ana?esthesiologist|\bconsultant ana?esthetist\b/;
const somebodyElse = /\bnurs|resident|fellow|trainee|student|assistant|\bcrna\b/;
/**
 * Said of the attending in place of the name: "Anesthesiologist notes", "Supervised" (yes or no), "Relief anesthesiologist". An
 * attending is kept as the list writes it, so a column that can hold any text never is one (D-07).
 */
const notTheName =
  /\b(?:notes?|comments?|remarks?|feedback|eval\w*|assess\w*|discuss\w*|instruct\w*|impressions?|plan|review\w*|approv\w*|attest\w*|teaching(?! (?:attending|staff|faculty|ana?esth\w*))|rating|score|text|messages?|memo|summary|history|findings?|statement|narrative|reason|diagnos\w*|indications?|concerns?|recommend\w*|opinion|details?|descri\w*|sign(?:ature|ed|[ -]?off)|present|presence|relie\w*|second|supervised(?! by))\b/;
const bracket = /\(.*?\)/g;
/**
 * The words a header may have beside the attending's own name. With any other ("Anesthesiologist preferences", "ICU attending",
 * "Attending 2") the column can hold a note or somebody else's name, so it is not read (D-07). "Or" is a word only between two
 * of its names: "Main OR Staff" are the people of the room.
 */
const nameWords =
  /\b(?:attendings?|staff(?:ed)?|faculty|supervis(?:ors?|ing|ed)|sup|ana?esth(?:esia|esiology|esiologists?|etists?)?|anes|consultants?|providers?|physicians?|doctors?|dr|md|do|board certified|names?|my|the|main|primary|lead|teaching|responsible|assigned|case|by|on|in charge|of record|(?<=\b(?:attending|staff|faculty|supervisor|ana?esthesiologist) )or(?= (?:attending|staff|faculty|supervisor|supervising|ana?esthesiologist)\b)|peri-?operative(?= ana?esthesia staff)|at (?:start|induction)|start(?= attending)|1st|first|1)\b|[^a-z0-9]|(?<=['’])s\b/g;
const onlyTheName = (p: string) => !p.replace(nameWords, "");
/** "Attending (MD)" and "Attending (or CRNA)", not "Attending (pearls)" or "Staff (OR)". */
const plainBrackets = (x: string) => (x.match(bracket) ?? []).every((b) => onlyTheName(b.replace(/\b(?:(?:or|and) (?=\w)|(?:crna|resident|last|first|s)\b)/g, "")));
/** A header that may be of the attending's name, whether or not Gas reads it: the last case's does not stand in for it. */
const mayBeAttending = /attending|\bstaff|supervis|faculty|ana?esthesiologist|\bana?esthetist\b|ana?esth\w* (?:provider|physician|md)|\bmda\b|preceptor|teaching physician/;
const mayName = (h: string) => mayBeAttending.test(h) && !somebodyElse.test(h) && !/surg/.test(h) && !notTheName.test(h);
/** What a header tells about the case, the anesthetic or the attending in place of naming it: "Anesthesia start", "Case logged". */
const aboutIt =
  /#(?!\s*\d)|\bcase\s*#|\b(?:start|stop|end|finish|times?|minutes|mins|hours|hrs|duration|length|units|days?|course|ids?|npi|no|num|numbers?|codes?|cpt|count|status|role|level|class|priority|urgency|difficulty|logged|entered|submitted|completed?|provider|team|resident|student|crna|nurse|ana?esthetist)\b/;
/** A day that is not the day of the case. */
const anotherDay =
  /\b(?:added|logged|entered|entry|created|modified|updated|submitted|exported|filed|printed|report(?:ed)?|admission|admit(?:ted)?|discharged?|book(?:ed|ing)|ordered|referral|consent(?:ed)?|follow[ -]?up|due|signed|approv(?:al|ed)|stop|end)\b/;
const otherTechnique = /\b(?:airway|intubation|surgical|blood|line|access)\b/;
/** Where on the body, not where the case was. */
const bodySite = /\b(?:surg\w*|operati\w*|procedure) sites?\b|\bsites? of (?!service|care)|\b(?:block|injection|incision|line|iv|access|puncture|needle|side)\b|\b(?:body|anatom\w*|injury|pain|tumou?r) (?:site|location)/;

/** S-606: the column that says what an age counts: "Age Units", "Unit of age". */
const ageUnit = /\bage\W*(?:in |of )?(?:units?|uom)\b|\bunits? (?:of|for) (?:\w+ )?age\b/;

const time = /\b(?:start|stop|end|times?|minutes|hours)\b/;
/**
 * Whether one part of a header names the field and is not `other`: "Procedure (CPT)", "Attending/CRNA" and
 * "Technique/Airway" do. "Procedure code", "Surgery/Procedure time" and "Case (#)" do not.
 */
function namesIt(x: string, field: RegExp, other: (part: string) => boolean): boolean {
  if (x.match(bracket)?.some((b) => time.test(b) || /#(?!\s*\d)|\b(?:ids?|npi|no|num|numbers?)\b/.test(b))) return false;
  const parts = x.replace(bracket, " ").split(/[/&,+;|]|\band\b/);
  if (parts.some((p) => time.test(p) && /ana?esth|proced|surg|operat|case/.test(p))) return false;
  return parts.some((p) => field.test(p) && !other(p));
}
/** "Attending provider" and "Supervising anaesthetist" are the attending; "Anesthesia provider" can be anyone. */
const notAttending = (p: string) =>
  !onlyTheName(p) || somebodyElse.test(p) || aboutIt.test(p.replace(/\b(?:at )?start\b/g, "").replace(/\bprovider\b|(?<=\b(?:attending|supervising|consultant) )ana?esthetist\b/g, ""));
/** "Procedures completed" are operations; "Case completed" is a yes or a no. */
const notOperation = (p: string) => aboutIt.test(/case/.test(p) ? p : p.replace(/\bcompleted\b/, ""));
const technique = /anesth|anaesth|technique|type/;
const place = /site|hospital|location|facility/;
const operation = /procedure|surgery|operation|case/;

/** S-369: "CaseMRN" and "PatientName" read as two words, as "case_mrn" does. */
const words = (h: string) => h.trim().replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase().replace(/_/g, " ");

/**
 * What each header becomes. Identifier headers are checked first, so "Patient age" is dropped, not read. S-299: an
 * underscore reads as a space, so "case_mrn" is dropped as "Case MRN" is; "Procedure name" is still the procedure.
 */
export function classifyHeader(h: string): ImportColumn {
  const x = words(h);
  const named = x.replace(/\b(procedure|surgery|operation|attending|staff|faculty|supervisor|anesthesiologist|site|hospital|facility) (?:name|of record)\b/, "$1");
  if (identifierHeader.test(named) || numberedHeader.test(x)) return "dropped";
  const unless = (not: boolean, as: ImportColumn) => (not ? "ignored" : as);
  if (ageUnit.test(x)) return "age unit";
  // "Age at date of surgery" is no date.
  if (/\bage\b|age band/.test(x)) return "age";
  if (/\b(date|dos)\b/.test(x)) return unless(anotherDay.test(x), "date");
  if (/\basa\b/.test(x)) return "asa";
  if (attendingHeader.test(x)) return unless(/surg/.test(x) || notTheName.test(x) || !plainBrackets(x) || !namesIt(x, attendingHeader, notAttending), "attending");
  // "Case type" is the kind of case ("Cardiac"), not the technique.
  if (/\b(case|procedure|surgery|operation) type\b|\btype of (case|procedure|surgery|operation)\b/.test(x)) return "category";
  // S-594: "Procedure (Type)" is the operation.
  // S-688: "Anesthesia location" is where it was given.
  const where = (p: string) => /\blocations?\b/.test(p) && !/techni|type/.test(p);
  if (technique.test(x.replace(/\(\s*types?\s*\)/g, ""))) return unless(!namesIt(x, technique, (p) => aboutIt.test(p) || otherTechnique.test(p) || where(p)), "anesthesia");
  if (/category/.test(x)) return "category";
  // S-306: a case label is not a procedure ("Case ID", "Case No.", "Case #"); "Case notes" still is one, as before.
  if (/acgme/.test(x)) return unless(aboutIt.test(x), "category");
  if (place.test(x)) return unless(bodySite.test(x) || !namesIt(x, place, (p) => aboutIt.test(p)), "site");
  // ACGME's own name for the year in program.
  if (/\bcase year\b/.test(x)) return "year";
  if (operation.test(x)) return unless(!namesIt(x, operation, notOperation), "procedure");
  if (/(year|pgy|ca-?\d)/.test(x)) return "year";
  return "ignored";
}

/** One column for the attending and the surgeon: whose name it gives, Gas cannot tell. */
const withSurgeon = /(?:attending|ana?esthesiologist).*(?:[/&,+]|\band\b).*surg|surg.*(?:[/&,+]|\band\b).*(?:attending|ana?esthesiologist)/;

/** Another day, operation or technique than the case's own (S-639: "last" and "history" are earlier ones). */
const anotherTime = "cancel|\\bprior\\b|previous|\\bpast\\b|\\bprev\\b|\\blast\\b|\\bnext\\b|\\bold\\b|\\bearlier\\b|\\bformer|\\bupcoming\\b|\\bfuture\\b|\\bhistor|\\bhx\\b";
/** That or one of the case's own, as planned or in part: read only when the list has no other column of the kind. */
const another = `${anotherTime}|prior|schedul|plan|request|order|propos|tentativ|estimat|expect|original|initial|second|additional|backup|pre-?op|post-?op`;
const own = (rest: string) => new RegExp(`^(?!.*(?:${another}|${rest}))`);
/** S-606: the age of another person, of a pregnancy or a bone, or at a diagnosis. */
const anotherAge = "matern|mother|patern|father|\\bparent|gest|fetal|bone|diagnos|onset|donor";
/** Not the place of somebody else, or of something on the body. */
const plainSite = own("referr|outside|home|transfer|discharge|recovery|hospital service|marked|verified|lesion|fracture|cancer|graft|donor|wound|catheter|epidural|insertion|cvc|pain|pharmacy|specimen");
/** Tells about the hospital in place of naming it: "Hospital city", "Site rotation" (a "Rotation site" names it). */
const aboutPlace =
  /\b(?:city|state|dep(?:t|artment)|setting|description|type|role|level|group|network|system|affiliation)\b|\b(?:site|hospital|facility|institution) (?:clinic(?:al)?|program|residency|rotation|training|practice|service|care|treatment|procedures?|surgery|surgical|operati(?:on|ve)|log|entry|room)\b/;
/** Which of several columns of one kind is read: one that the first of these fits, and so on. */
const plainest: Partial<Record<ImportColumn, { test: (h: string) => boolean }[]>> = {
  age: [new RegExp(`^(?!.*(?:${anotherAge}))`)],
  date: [
    /^(?!.*(?:deliver|birth)).*\bactual\b/,
    /^(?!.*(?:schedul|plan|request|order|propos|tentativ|estimat|expect|cancel|prior|previous|\bprev\b|\blast\b|\bnext\b|original|initial)).*(?:^date\W*(?:time)?$|^date\W*\([^)]*\)$|\bdos\b|\b(?:service|surgery|procedure|operation|case) date\b|\bdate of (?:service|surgery|procedure|operation|case)\b)/,
    own("review|upload|bill|clinic|appointment|injur|deliver|birth"),
  ],
  // The anesthesiologist, not the surgeon; "Staff" can be anyone in the room.
  attending: [/^(?!.*\bstaff\b).*ana?esth|ana?esthesiologist|ana?esth.*attending|attending.*ana?esth/, /attending/, /^(?!.*\bstaff\b)/],
  anesthesia: [own("comment|note|event|complication|problem|consent|discuss|prefer|department|service|location|risk|\\b(?:block|regional|tube|position|rotation|pain|closure|monitoring)\\b"), /^(?!.*(?:comment|note|event|complication|plan))/],
  procedure: [own("note|comment|complication|summary|rating|score|complexity|setting|year|performed by|side|lateral|special|department|service|cent(?:er|re)|airway|\\bline|learning|emergency")],
  // S-689: the hospital's name before a location, which can be the room.
  site: [{ test: (h) => plainSite.test(h) && itsOwn.site.test(apart(h)) && !mayBeRoom.test(h) && !aboutPlace.test(h) }, plainSite],
};
/** The column that is read of several of one kind: the plainest, or else the first. */
export const readColumn = (columns: CaseList["columns"], as: ImportColumn): number => {
  for (const fits of [...(plainest[as] ?? []), /^/]) {
    const at = columns.findIndex((c) => c.as === as && fits.test(words(c.header)));
    if (at >= 0) return at;
  }
  return -1;
};

/** S-683: the words that a header of the case's own place or of the patient's own age may have. */
const caseWords = "the|my|of|at|in|on|by|and|or|for|to|when|where|case|procedures?|surg(?:ery|ical)|operat(?:ion|ive|ing)|room|ana?esthe(?:sia|tic|tizing)|encounter|day|date|dos|time|names?|actual|main|primary|current|required|optional|if|known|free|text|acgme|epic|s|\\d+";
const siteWords =
  "sites?|hospitals?|locations?|loc|facility|facilities|(?<!hospital )service|home|clinical|rotation|training|teaching|participating|affiliated?|practice|work|assigned|performed|performing|done|campus|cent(?:er|re)|clinic|medical|health|system|department|dept|city|state|code|abbrev(?:iation)?|abbr|short|full|description|type|role|level|scheduled|planned|requested|institution(?:al|s)?|affiliation|program|residency|accredited|visited|used|worked|which|what|select(?:ed|ion)?|choose|one|dropdown|place|setting|care|treat(?:ment|ing)|procedural|geographic|physical|host|our|log|entry|asc|surgicenter|group|network|branch|va|university|childrens?";
const ageWords =
  "ages?|band|group|range|bracket|category|class|units?|uom|pts?|patients?|adult|pa?ediatric|peds|sex|gender|male|female|[mfywd]|yo|old|y(?:ea)?rs?|m(?:o|th|nth|onth)s?|w(?:ee)?ks?|days|service|visit|type|measure|period|qualifier|approx(?:imate)?|rounded|exact|calculated|calc|computed|est(?:imated)?|decimal|completed|full|whole|numeric|value|number|display|grp|cat|bucket|bin|chronologic(?:al)?|subject|person|client|asa|admission|treatment|seen|o";
const onlyWords = (own: string) => new RegExp(`^(?:\\W|\\b(?:${caseWords}|${own})\\b)*$`);
/** "sitename" and "ORLocation" as two words. */
const apart = (x: string) => x.replace(/(?<=\b(?:or|case|site|hospital|location|facility))(?=(?:site|hospital|location|facility|name)\b)/g, " ");
/**
 * S-605, S-683: whether a column that names a field is of the case itself; one that is not is never read, also when the list has
 * no other. Places, times and people have no end of names ("Holding location", "Baby age"), so a place or an age with a word
 * Gas does not know is another's. An operation has as many headers of its own, so there only another time says so.
 * That place may still be the site, and a location the room: beside "Mercy hospital" an "OR location" is not read either.
 */
const thisTime = new RegExp(`^(?!.*(?:${anotherTime}))`);
const itsOwn = { age: onlyWords(ageWords), site: onlyWords(siteWords), procedure: thisTime, anesthesia: thisTime };
const anotherPlace = new RegExp(`${anotherTime}|pre-?\\s?op|post-?\\s?op|\\bpacu\\b|\\bicu\\b|\\bholding\\b|\\brecovery\\b|\\bdischarge|\\btransfer|\\breferr`);
const mayBeRoom = /^(?!.*(?:site|hospital|facilit|institution)).*location/;
const isRoom = (h: string) => mayBeRoom.test(h) && itsOwn.site.test(apart(h));
/** The columns with those that are not the case's own ignored, and the fields that are owed for it on every row. */
function ownColumns(columns: CaseList["columns"]): { columns: CaseList["columns"]; owed: Set<ImportColumn> } {
  const own = columns.map((c) => ({ ...c }));
  const owed = new Set<ImportColumn>();
  for (const as of ["age", "site", "procedure", "anesthesia"] as const) {
    let unknown = false;
    const isOwn = (h: string) => itsOwn[as].test(apart(h)) && !(unknown && mayBeRoom.test(h));
    for (let at = readColumn(own, as); at >= 0 && !isOwn(words(own[at].header)); at = readColumn(own, as)) {
      own[at].as = "ignored";
      owed.add(as);
      unknown ||= as === "site" && !anotherPlace.test(words(own[at].header));
    }
  }
  // S-688: a header of the case's own place that Gas does not read, for it can name the patient or a room.
  const unreadPlace = (c: CaseList["columns"][number], h = words(c.header)) =>
    (c.as === "dropped" || (c.as === "ignored" && !aboutIt.test(h) && !/\btype\b/.test(h))) && place.test(h) && !bodySite.test(h) && itsOwn.site.test(apart(h));
  if (own.some((c) => unreadPlace(c))) owed.add("site");
  for (const as of [...owed]) if (readColumn(own, as) >= 0) owed.delete(as);
  return { columns: own, owed };
}

type ListRow = {
  /** The cells as written, not trimmed. */
  cells: string[];
  /** The line of the text the row starts on, from 1. */
  line: number;
  /** A quote stood inside a cell instead of around it, so where the cells end is a guess. */
  loose: boolean;
  /** A quote was never closed. */
  open: boolean;
  /** Some cells after the first start with a space outside quotes and some do not. */
  uneven: boolean;
};

/** One row's cells. A quote opens or closes wherever it stands, a doubled one inside quotes is a quote. */
function readRow(text: string, tab: boolean) {
  const cells: string[] = [];
  let cur = "";
  let open = false;
  let openedAt = 0;
  let loose = false;
  let spaced = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (!open && cells.length && !cur && /\s/.test(ch) && text[i - 1] === ",") spaced++;
    if (open && ch === '"' && text[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (!tab && ch === '"') {
      if (open ? !/^\s*(,|$)/.test(text.slice(i + 1)) : cur.trim()) loose = true;
      open = !open;
      if (open) openedAt = i;
    } else if (!open && ch === (tab ? "\t" : ",")) {
      cells.push(cur);
      cur = "";
    } else cur += ch;
  }
  cells.push(cur);
  return { cells, loose, open, openedAt, uneven: !tab && spaced > 0 && spaced < cells.length - 1 };
}

const GAS_ID = /^G-[2-9A-HJ-NP-Z]{5}$/;
const isGasHeader = (head: string[]) => ["case_id", "date", "kind", "age_band"].every((h) => head.includes(h));
const isDate = (cell: string | undefined) => isListDate(cell ?? "");

/** A whole quoted cell: its closing quote stands before a comma, a line end or the end of the text. */
const quotedCell = /"[^"]*(?:""[^"]*)*"(?=[^\S\n]*(?:,|\n|$))/y;

/** Two cells or more, one of them a date: what is left of a row of its own, not a line of a note. */
const datedLine = (l: string) =>
  l.includes(",") && l.replace(/"/g, "").replace(/([a-z]\.? \d{1,2}(?:st|nd|rd|th)?), ?(?=\d{4}\b)/gi, "$1 ").split(",").some(isDate);

const isRead = (as: ImportColumn) => as !== "dropped" && as !== "ignored";

/**
 * CSV (quoted fields, doubled quotes) or tab-separated text as rows. S-299: a quoted cell may hold line breaks (a private
 * note in Gas's own export does), but only when its quotes are well formed, the row it makes is as wide as the header, and
 * no line inside it looks like a row of its own; otherwise a stray quote ends with its line, so it never hides the rows
 * after it. In any list but Gas's own, a line inside the quotes with a date among its cells is a row, and so are the first
 * and last lines when both are as wide as the header without the quotes. In one with a column not read, a cell Gas reads
 * may not hide both a line break and a comma (it could hold a neighbour's name).
 */
function listRows(input: string): ListRow[] {
  const text = input.replace(/\r\n/g, "\n");
  const tab = /\S.*/.exec(text)?.[0].includes("\t") ?? false;
  const lineEnd = (from: number) => {
    const at = text.indexOf("\n", from);
    return at < 0 ? text.length : at;
  };
  const rows: ListRow[] = [];
  let gas = false;
  /** For a list with a column not read, which cells are read; empty for any other and for Gas's own. */
  let read: boolean[] = [];
  let refused = 0;
  for (let start = 0, line = 1; start < text.length; ) {
    let end = lineEnd(start);
    let row = readRow(text.slice(start, end), tab);
    const alone = { end, row };
    while (row.open && !row.loose) {
      const quote = start + row.openedAt;
      quotedCell.lastIndex = quote;
      if (!quotedCell.test(text)) break;
      const close = quotedCell.lastIndex - 1;
      const to = lineEnd(close);
      const whole = readRow(text.slice(start, to), tab);
      const width = (rows[0] ?? whole).cells.length;
      const dated = row.cells.findIndex(isDate);
      const isRow = ({ cells }: { cells: string[] }) =>
        gas
          ? cells.length >= width && cells.some((c) => GAS_ID.test(c.trim()))
          : cells.length === width || (cells.length > 1 && isDate(cells[dated]));
      const inside = (text.slice(end + 1, close) + text.slice(close + 1, to)).split("\n").map((l) => readRow(l, tab));
      const opening = readRow(text.slice(start, quote) + text.slice(quote + 1, end), tab);
      const wide = [opening, ...inside.slice(-1)].every((r) => r.cells.length >= width);
      if (
        inside.some(isRow) ||
        (!gas && (wide || text.slice(quote + 1, close).split("\n").some(datedLine))) ||
        (!whole.open && whole.cells.length !== width) ||
        whole.cells.some((c, i) => read[i] && c.includes("\n") && c.includes(","))
      ) {
        refused = Math.max(refused, to);
        break;
      }
      end = to;
      row = whole;
    }
    // Lines joined to a row that still does not close are given back, each to be read or named by itself.
    if (end > alone.end && (row.open || row.loose)) {
      refused = Math.max(refused, end);
      ({ end, row } = alone);
    }
    const { cells, loose, uneven } = row;
    if (!rows.length) {
      const head = cells.map((c) => c.trim());
      gas = isGasHeader(head);
      const reads = head.map((h) => isRead(classifyHeader(h)));
      if (!gas && reads.includes(false)) read = reads;
    }
    if (cells.some((c) => c.trim())) rows.push({ cells, line, loose, open: row.open || start < refused, uneven });
    line += text.slice(start, end).split("\n").length;
    start = end + 1;
  }
  return rows;
}

export const splitRows = (text: string): string[][] => listRows(text).map((r) => r.cells.map((c) => c.trim()));

/**
 * S-299: the rows whose cells can be trusted to stand under their own headers. A row with more cells than the header is
 * never one. In a list with a column Gas does not read (a name, an MRN), a comma or a quote out of place could put part
 * of that cell under a header Gas does read, and so could a cell left out, wherever the column stands. There a row must
 * also close its quotes, have every cell, and have a space after all of its commas or after none ("Testname, Jane" without
 * quotes, in a row with no other space after a comma, is a name split in two). A row with a quote inside a cell is kept
 * only when the one column not read is the only place a comma was hidden.
 * Not detectable: a name split at a comma that looks like the row's other commas, in a row that also lacks one cell.
 */
function trustedRows(rows: ListRow[], columns: { as: ImportColumn }[]): boolean[] {
  const read = columns.map((c) => isRead(c.as));
  const unread = read.filter((r) => !r).length;
  let before = true;
  return rows.map(({ cells, loose, open, uneven }) => {
    const last = before;
    const ok = () => {
      if (cells.length > columns.length) return false;
      if (!unread) return true;
      if (open || uneven || cells.length < columns.length) return false;
      return !loose || (unread === 1 && last && !cells.some((c, i) => read[i] && c.includes(",")));
    };
    return (before = ok());
  });
}

/**
 * A case in the log that a row is or may be, by label; `could` has every one it could be, that one included. `line`: the row
 * that the case was taken for first (similarCases).
 */
export type InLog = { is: string; could: readonly string[]; line?: number };

export type ImportRow = {
  /** The case Gas would add; never stored until "Add N". */
  draft: AcgmeCase;
  /** What was taken out of its cells, by kind. */
  findings: Removed[];
  /**
   * Why the row will not be added, if it will not. S-299: "in log" is a case whose Gas ID is already in the log, "in
   * trash" one the resident deleted, which Restore puts back; "not read" is a row whose cells do not line up with the
   * header (trustedRows): its draft holds none of them. S-390: "duplicate" matches one case already in the log or,
   * with `sameAs`, says what the earlier row on that line says; the resident can add either one anyway. S-568: the date of
   * a "two days" row can be either of `days`.
   */
  skip?: "in log" | "in trash" | "duplicate" | "no date" | "two days" | "not read";
  days?: string[];
  /** S-353: the site and attending the list did not give, left empty; the draft has the last case's there, a guess. */
  blank?: { site?: ""; attending?: "" };
  /** S-566: what the list gave and Gas did not keep. The draft owes it; the last case's never stands in for it. */
  lost?: ("site" | "attending")[];
  sameAs?: number;
  /** S-516: the case in the log that this row is taken for. */
  logged?: InLog;
  /** The line of the text the row starts on, from 1. */
  line: number;
};

/**
 * S-353 (D-119): the case with only what the list gave. One said to be on ACGME is not confirmed again once it has every
 * field, so a guessed site or attending would count as if the resident had given it.
 */
export const asListed = (r: ImportRow): AcgmeCase => ({ ...r.draft, ...r.blank });

type AgeUnit = "y" | "m" | "w" | "d";
const UNIT = /^\W*(?:(y(?:(?:ea)?rs?|\W?o)?)|(m(?:o|th|nth|onth)?s?)|(w(?:(?:ee)?ks?)?)|(d(?:a?ys?)?))\b\W*(?:old\b\W*)?$/i;
/** "Months", "mo.", "Year(s)", "yrs old". */
function unitOf(cell: string): AgeUnit | undefined {
  const at = UNIT.exec(cell.replace(/\(s\)/i, "s"))?.slice(1).findIndex(Boolean) ?? -1;
  return (["y", "m", "w", "d"] as const)[at];
}
type AgePart = { n: number; unit?: AgeUnit };
const SEX_ONLY = /^(?:[mf]|(?:fe)?male)$/i;
/** "8", "8 F", "8 mo", "72yoF", "2 months 29 days"; undefined for a cell with anything else in it. One "m" alone is a sex. */
function ageParts(text: string): AgePart[] | undefined {
  const PART = /(\d{1,3})(?!\d)\s*([a-z][a-z/.]*(?:\(s\))?)?/gi;
  const all = [...text.matchAll(PART)];
  if (!all.length || text.replace(PART, "").replace(/\b(?:and|old|of age|[mf]|(?:fe)?male)\b|[\s,.]/gi, "")) return undefined;
  const [[, only, sex = ""]] = all;
  if (all.length === 1 && (!sex || SEX_ONLY.test(sex))) return [{ n: Number(only) }];
  const parts = all.map(([, n, word = ""]) => ({ n: Number(n), unit: unitOf(word) ?? unitOf(word.replace(/[mf]$/i, "")) }));
  return parts.every((p) => p.unit) ? parts : undefined;
}
/** None where it can be one of two: 13 weeks may be 3 months or not (89 to 92 days are), and 0 years is any age under 1. */
function bandOf(parts: readonly AgePart[]): AgeBand | undefined {
  const sum = (u: AgeUnit) => parts.reduce((all, p) => all + (p.unit === u ? p.n : 0), 0);
  if (sum("y") > MAX_AGE_YEARS) return undefined;
  const months = sum("y") * 12 + sum("m");
  const days = sum("w") * 7 + sum("d");
  const least = ageBandFromMonths(months + days / 30.66);
  return least === ageBandFromMonths(months + (parts.every((p) => p.unit === "y") ? 11 : days / 29.6)) ? least : undefined;
}

/**
 * S-565: a bare number is in years, or in the unit its header names; "Age (weeks)" is left to ask. The day of surgery is no unit.
 * S-606: `unit` is the cell of the list's column of units. The age is then read only with a unit, its own ("8 mo") or that one,
 * and only when these and the header's agree.
 */
function ageFrom(text: string, header = "", unit?: string): AgeBand | undefined {
  if ((ageBands as readonly string[]).includes(text)) return text as AgeBand;
  const named = [...new Set(header.toLowerCase().match(/\b(?:y(?:ea)?rs?|m(?:o|th|nth|onth)s?|w(?:ee)?ks?|days?(?! of))\b|(?<=\()[ymwd](?=\))/g)?.map((u) => u[0] as AgeUnit))];
  const parts = ageParts(text);
  const [first] = parts ?? [];
  if (unit !== undefined) {
    const beside = unitOf(unit);
    const said = [...(beside ? [beside] : []), ...(named.length === 1 ? named : [])];
    if (!parts || (unit.trim() && !beside)) return undefined;
    if (first.unit) return said.every((u) => parts.some((p) => p.unit === u)) ? bandOf(parts) : undefined;
    return beside && said.every((u) => u === beside) ? bandOf([{ n: first.n, unit: beside }]) : undefined;
  }
  // 39 weeks can be how far a pregnancy is.
  if (first?.unit) return parts!.some((p) => p.unit === "w" && p.n >= 12) ? undefined : bandOf(parts!);
  if (/^\d{1,3}$/.test(text)) {
    const [of = "y"] = named;
    return named.length > 1 || of === "w" || of === "d" ? undefined : bandOf([{ n: first.n, unit: of }]);
  }
  const a = clearAge(text);
  return a ? ageBandFromMonths(a.months) : undefined;
}

/** "Age (years)" and "Age (months)" are one age in two columns; "Age" and "Maternal age" are not. */
const ageOf = (h: string) => words(h).replace(/\b(?:in|y(?:ea)?rs?|m(?:o|th|nth|onth)s?|w(?:ee)?ks?|days?)\b|\([ymwd]\)|\W/g, "");
/** S-606: the band that a row's cells of the case's own age give; none when they give two. `at`: the column with `unit` beside it. */
function rowAge(columns: CaseList["columns"], cells: string[], at: number, unit?: string): AgeBand | undefined {
  const own = columns.flatMap((c, i) => (c.as === "age" && ageOf(c.header) === ageOf(columns[at].header) ? [{ i, header: c.header, text: (cells[i] ?? "").trim() }] : []));
  // "5" years and "2" months: two months left over change no band. "0" and "8" are 8 months, "5" and "60" one age twice.
  const years = own.some((c) => /^0*[1-9]\d*$/.test(c.text) && /\by/.test(words(c.header)));
  const said = own.filter((c) => !(years && /^(?:\d|1[01])$/.test(c.text) && /\bm/.test(words(c.header))));
  const bands = new Set(said.flatMap((c) => ageFrom(c.text, c.header, c.i === at ? unit : undefined) ?? []));
  return bands.size === 1 ? [...bands][0] : undefined;
}

/** A header that a column of units can have without the word age: "Units", "Y/M", "Mo/Yr", "Measure", or none. */
const mayBeUnit = /^\W*(?:measure|period)?\W*$|\bunits?\b|\buom\b|\b(?:y|yrs?|years?)\W+(?:m|mos?|months?)\b|\b(?:m|mos?|months?)\W+(?:y|yrs?|years?)\b/;
/** S-638: apart from the age, a header with any other word is of another thing: "LOS units", "Units of blood". */
const onlyUnit = (h: string) => !h.replace(/\b(?:units?|uom|of|measure|period|time|or|y|yrs?|years?|m|mos?|months?|w|wks?|weeks?|d|days?)\b|\W/g, "");
/** S-638: a header that is as often of a shift or a metric; apart from the age also of a ward, or of anything when it is blank. */
const weakUnit = (h: string, apart: boolean) => (apart ? /^\W*(?:measure|period|unit)?\W*$/ : /^\W*(?:measure|period)\W*$/).test(h);
/** How long something took, which has units of its own: "LOS", "Hospital stay", "Case duration". */
const howLong = /\blos\b|\bstay\b|\bduration\b|\blength\b/;
/** Said of a number that months, weeks or days can be the units of, whatever else the column was taken for. */
const counted = new RegExp(`${howLong.source}|\\btime\\b|\\bdays\\b`);
const ofSomeAge = new RegExp(`\\bage\\b|${anotherAge}`);
/** A clock, a day or a code of four figures or more is no number of months or days. */
const noCount = (x: string) => /^\d{1,2}:\d\d|^\d{4,}$/.test(x) || isDate(x);
/**
 * S-606: the columns with that of the ages' units named, by its header or by the units in it, and where it is. -1 when the ages
 * have a unit that Gas cannot tell: its column is dropped unread, or what is in it can be a ward or a shift. `body`: the rows
 * whose cells stand under their own headers.
 * S-638: the units need not stand beside the age. Those right after a length of stay are its own, unless the age is next.
 * `unsure`: the list has other numbers that they can be of.
 */
function ageUnits(columns: CaseList["columns"], body: ListRow[]): { columns: CaseList["columns"]; unitAt?: number; unsure?: boolean } {
  const cells = (at: number) => body.map((r) => (r.cells[at] ?? "").trim()).filter(Boolean);
  const onlyUnits = (at: number) => cells(at).length > 0 && cells(at).every(unitOf);
  // One word not known beside "months" and "years" makes no other column of it; under no header "M" is a sex.
  const hasUnits = (at: number) => cells(at).some((x) => x.length > 1 && unitOf(x)) || (/\w/.test(columns[at].header) && onlyUnits(at));
  const all = columns.map((c, i) => {
    // "Age type" with "Months" in it is no age, and "Age (unit)" with "8 mo" is.
    if (c.as === "age" && hasUnits(i)) return { ...c, as: "age unit" as const };
    return c.as === "age unit" && !hasUnits(i) && cells(i).some((x) => /\d/.test(x)) ? { ...c, as: "age" as const } : c;
  });
  const named = all.findIndex((c) => c.as === "age unit");
  if (named >= 0) return { columns: all, unitAt: named };
  const age = readColumn(all, "age");
  const near = [age + 1, age - 1];
  const weak = (at: number) => weakUnit(words(all[at].header), !near.includes(at));
  // "Months", "yrs": a word that is of no shift ("Days") and no ward ("M", "W").
  const written = (at: number) => cells(at).some((x) => x.length > 1 && /[ymw]/.test(unitOf(x) ?? ""));
  const isUnits = (at: number) => all[at].as !== "dropped" && mayBeUnit.test(words(all[at].header)) && hasUnits(at) && (!weak(at) || written(at) || onlyUnits(at));
  // S-683: a "Unit" with nothing but "Days" can be a ward or a shift.
  const shift = (at: number) => (/\bunit\b/.test(words(all[at].header)) ? /^d(?:ays?)?$/i : /^day$/i);
  const sure = (at: number) => (weak(at) ? written(at) && onlyUnits(at) : cells(at).some((x) => !shift(at).test(x) && unitOf(x)));
  const numbers = (at: number) => {
    const c = all[at];
    if (!c || at === age || c.as === "date" || (c.as === "age" && ageOf(c.header) === ageOf(all[age].header))) return false;
    const h = words(c.header);
    if (c.as === "dropped") return counted.test(h) || ofSomeAge.test(h);
    const named = c.as === "age" || counted.test(h);
    // One of a kind that has another column to read is not read either: "Surgery interval" beside "Procedure". "G39" is a pregnancy.
    return (named || c.as === "ignored" || readColumn(all, c.as) !== at) && cells(at).some((x) => (named || /^\W*(?:e?ga?\W*)?\d/i.test(x)) && !noCount(x));
  };
  /** Whether the units at `i` are those of a stay: not when the age is next. */
  const ofStay = (i: number) => {
    const at = i - 1;
    return i !== age - 1 && at !== age && !!all[at] && all[at].as !== "dropped" && howLong.test(words(all[at].header)) && numbers(at);
  };
  const order = [...near, ...all.flatMap((c, i) => (near.includes(i) || !onlyUnit(words(c.header)) ? [] : [i]))];
  const found = age < 0 ? [] : order.filter((i) => all[i] && isUnits(i) && !ofStay(i));
  const at = found.find(sure);
  if (at !== undefined)
    return {
      columns: all.map((c, i) => (i === at ? { ...c, as: "age unit" } : c)),
      unitAt: at,
      unsure: at === age - 1 ? numbers(at - 1) : at !== age + 1 && all.some((_, i) => numbers(i)),
    };
  const unread = found.length > 0 || all.some((c) => c.as === "dropped" && ageUnit.test(words(c.header)));
  return { columns: all, unitAt: unread ? -1 : undefined };
}

/** S-454: the one class a cell gives; "3-4", "2 or 3" and "3?" leave it open, so the row asks for it. */
function asaFrom(text: string) {
  const [asa, ...more] = new Set(text.match(/(?<!\d|\d\.)[1-6](?!\d)/g));
  if (!asa || more.length || /[?~]|\b(?:maybe|poss\w*|prob\w*|likely|not|prior|was)\b/i.test(text)) return undefined;
  return Number(asa) as 1 | 2 | 3 | 4 | 5 | 6;
}

function anesthesiaFrom(text: string): AnesthesiaType[] {
  // S-306: a combined spinal-epidural is one technique; its words are taken out before Spinal and Epidural are looked for.
  const rest = text.toLowerCase().replace(/combined spinal[\s/-]*epidural/g, "\n");
  const exact = anesthesiaTypes.filter((a) =>
    a === "Combined spinal-epidural"
      ? rest.includes("\n")
      : rest.includes(a.toLowerCase()),
  );
  return exact.length
    ? exact
    : (parseBoardLine(`x ${text}`, [])?.anesthesia ?? []);
}

/**
 * S-826: `read`, asked once for each text. A list of 500 rows has the same operations and techniques many times over, and reading
 * them was most of its time. Made anew for each reading of a list, so no text outlives it (D-07).
 */
function once<T>(read: (text: string, staff: string[]) => T): (text: string, staff?: string[]) => T {
  const known = new Map<string, T>();
  return (text, staff = []) => {
    const key = JSON.stringify([text, ...staff]);
    if (!known.has(key)) known.set(key, read(text, staff));
    return known.get(key)!;
  };
}

/** What the de-identifier leaves in the place of what it took out. */
const MARK = /\[(?:NAME|ID|DATE|PLACE|AGE>89|CONTACT)\]/;
/** The text without the marks, and without the comma or dash that stood beside one. */
const unmarked = (s: string) =>
  MARK.test(s)
    ? s.replace(new RegExp(MARK, "g"), " ").replace(/\s{2,}/g, " ").replace(/^[\s,;:|/–-]+|[\s,;:|/–-]+$/g, "")
    : s.trim();

/**
 * S-566, S-592: a site or attending cell as it was written, or "" and what stands in it that Gas may not keep (listCells.ts). A
 * site that a case in the log has already is one the resident typed (D-07). No part of any other cell is kept.
 */
const cellReader = (existing: readonly AcgmeCase[], pairs: readonly Pair[]) => {
  const own = [...new Set([...withoutSamples([...existing]).map((c) => c.site), ...pairs.flatMap((p) => (p.field === "site" ? [p.gas, p.acgme] : []))])];
  const read = new Map<string, { kept: string; findings: Removed[] }>();
  return (field: "site" | "attending", cell: string): { kept: string; findings: Removed[] } => {
    const key = `${field} ${cell}`;
    const before = read.get(key);
    if (before) return before;
    const findings = !cell || MARK.test(cell) ? [] : notKept(field, cell, field === "site" && own.some((s) => sameName([], "site", s, cell)));
    const now = { kept: findings.length ? "" : noMark(cell), findings };
    read.set(key, now);
    return now;
  };
};
/** S-566: a site or a name with a mark in it is nobody's. */
const noMark = (cell: string) => (MARK.test(cell) ? "" : cell);
/**
 * An operation as the list wrote it, `masked` by either reader, less what was taken out: "TKA for [NAME]" leaves "TKA". It is
 * read again until nothing more is found, for adding a case cleans it once more and would leave a mark in it.
 */
function labelFrom(masked: string, staff: string[]): string {
  const less = (s: string) => unmarked(s.replace(/\s+(?:for|of|on|pt|patient)\s+(?=\[NAME\]\s*$)/i, " ")).slice(0, 120);
  for (let label = less(masked); ; ) {
    const { clean, findings } = deidentify(label, staff);
    if (!findings.length) return label;
    label = less(clean);
  }
}
/** S-458: an operation read for names as a typed line is ("62F Jane Example TKA"), and what was taken out of it. */
function operationFrom(cell: string, staff: string[]): { procedure: string; findings: Removed[] } {
  const masked = maskNames(oneSpelling(cell), staff);
  const findings = [...masked.matchAll(new RegExp(MARK, "g"))].map(([mark]) => ({ type: mark.slice(1, -1) as IdentifierType }));
  return { procedure: labelFrom(masked, staff), findings };
}
const lostOf = (gave: { site: string; attending: string }, kept: { site: string; attending: string }) =>
  (["site", "attending"] as const).filter((k) => gave[k] && !kept[k]);

/**
 * Same date, kind, age band, techniques and operation: maybe the same case (D-34: duplicates skipped). S-584: Gas reads the
 * category off the operation, and a later version may read it another way, so it is compared only where there is none.
 */
const shape = (c: AcgmeCase) =>
  c.kind === "pain"
    ? `${c.date}|pain|${c.pain}|${c.ageBand}`
    : `${c.date}|${c.ageBand}|${c.procedure ? "" : (c.category ?? "")}|${[...c.anesthesia].sort().join("+")}|${c.procedure ?? ""}`.toLowerCase();

/** One person, however the list and the log spell them: "Dr. A. Okafor", "Okafor, Ada MD" and "Okafor". */
function sameStaff(a: string, b: string): boolean {
  const [short, long] = [a, b]
    .map((s) => (s.toLowerCase().match(/[\p{L}\d'’-]+/gu) ?? []).filter((w) => !/^(?:dr|md|do|phd|attending)$/.test(w)))
    .sort((x, y) => x.length - y.length);
  const isWord = (w: string, v: string) =>
    w === v || (Math.min(w.length, v.length) === 1 && w[0] === v[0]);
  return short.every((w) => long.some((v) => isWord(w, v)));
}

/** S-390: what a row wrote. A cell left empty is unknown, so it never tells two patients apart. */
type Given = { draft: AcgmeCase; asa: boolean; category: boolean; attending: string; site: string; repeats?: boolean };

const categoryOf = (c: AcgmeCase) => (c.kind === "procedure" ? c.category : undefined);
/** The row can be this logged case of the same shape: no ASA class, category or attending that says it is another patient. */
function canBe({ draft, asa, category, attending }: Given, logged: AcgmeCase, pairs: readonly Pair[]): boolean {
  if (category && categoryOf(draft) !== categoryOf(logged)) return false;
  if (asa && draft.kind === "procedure" && logged.kind === "procedure" && (draft.asa !== logged.asa || draft.emergency !== logged.emergency))
    return false;
  // S-360: the logged case can have taken ACGME's spelling since, so the row is held against both words of a pair: "Dr. Mike
  // Jones" is "Jones, Michael" once that and "Mike Jones" are one.
  const isLogged = (name: string) => sameName([], "attending", name, logged.attending);
  return (
    sameStaff(attending, logged.attending) ||
    pairs.some((p) => p.field === "attending" && ((isLogged(p.acgme) && sameStaff(attending, p.gas)) || (isLogged(p.gas) && sameStaff(attending, p.acgme))))
  );
}

/**
 * S-390: the rows that are cases already in the log, each logged case standing for one row only: three epidurals on one
 * day are three rows, and one in the log holds back one of them. Rows that say more are paired first and repeats of an
 * earlier row last, and a pair is moved when that lets another row pair too, so a list read twice adds nothing the
 * second time. A site is no proof (two lists can name one place in two ways), but of alike cases a row takes the one at
 * its own site first.
 */
function rowsInLog(rows: (Given | undefined)[], log: AcgmeCase[], pairs: readonly Pair[]): Map<number, InLog> {
  const byShape = new Map<string, number[]>();
  log.forEach((c, i) => {
    const same = byShape.get(shape(c));
    if (same) same.push(i);
    else byShape.set(shape(c), [i]);
  });
  const here = (r: Given, c: number) => !!r.site && sameName(pairs, "site", r.site, log[c].site);
  // Many rows of one day say the same, wherever they were: each is compared once.
  const compared = new Map<string, number[]>();
  const could = rows.map((r) => {
    if (!r) return [];
    const { draft: d } = r;
    const like = shape(d);
    const key = JSON.stringify([like, d.kind === "procedure" && r.asa && [d.asa, d.emergency], categoryOf(d), r.category, r.attending]);
    let alike = compared.get(key);
    if (!alike) {
      const all = (byShape.get(like) ?? []).filter((c) => canBe(r, log[c], pairs));
      alike = [...all.filter((c) => categoryOf(d) === categoryOf(log[c])), ...all.filter((c) => categoryOf(d) !== categoryOf(log[c]))];
      compared.set(key, alike);
    }
    // The nearest first: at its own site, then of its category.
    const atSite = new Set(alike.filter((c) => here(r, c)));
    return atSite.size ? [...atSite, ...alike.filter((c) => !atSite.has(c))] : alike;
  });
  const taken = new Map<number, number>();
  const pair = (row: number, tried: Set<number>): boolean => {
    const free = could[row].find((c) => !taken.has(c));
    if (free !== undefined) return !!taken.set(free, row);
    return could[row].some((c) => {
      if (tried.has(c)) return false;
      tried.add(c);
      if (!pair(taken.get(c)!, tried)) return false;
      taken.set(c, row);
      return true;
    });
  };
  const says = (r: Given, i: number) =>
    (r.repeats ? 0 : 1) * 3 + Number(r.asa) + Number(!!r.attending) + (could[i].length && here(r, could[i][0]) ? 0.5 : 0);
  rows
    .flatMap((r, i) => (r ? [{ i, n: says(r, i) }] : []))
    .sort((a, b) => b.n - a.n)
    .forEach(({ i }) => pair(i, new Set()));
  return new Map([...taken].map(([c, row]) => [row, { is: log[c].caseId, could: could[row].map((x) => log[x].caseId) }]));
}

/**
 * S-516: of the rows that are cases in the log, those that can be no other case there: every case one could be is a row of
 * its own too. One of two alike cannot be marked, for the list does not say which. Ask it of the rows chosen, not of the
 * whole list: with one of two alike chosen, the case Gas took for it may be the other's. S-567: `others`, the cases that a
 * row not chosen could be; one of these is certain only when the resident `said` that the row is it.
 */
export function certain<T extends { logged: InLog; said?: boolean }>(rows: readonly T[], others: ReadonlySet<string> = new Set()): T[] {
  for (let sure = rows.filter((r) => r.said || !others.has(r.logged.is)); ; ) {
    const is = new Set(sure.map((r) => r.logged.is));
    const next = sure.filter((r) => r.logged.could.every((l) => is.has(l)));
    if (next.length === sure.length) return sure;
    sure = next;
  }
}

/** What can be compared of two cases, each fact "" while it is not known. */
function factsOf(c: AcgmeCase) {
  const g = asGiven(c);
  const p = g.kind === "procedure" ? g : undefined;
  const who = [p?.asa ? `${p.asa}${p.emergency ? "E" : ""}` : "", g.attending, g.site];
  const what = [g.ageBand, g.kind === "pain" ? g.pain : (g.category ?? ""), p ? [...p.anesthesia].sort().join("+") : ""];
  return { label: c.caseId, kind: g.kind, op: unmarked(g.procedure ?? "").toLowerCase(), all: [...who, ...what].map((x) => x.trim().toLowerCase()) };
}
type Facts = ReturnType<typeof factsOf>;
/** S-627, S-629: one operation as two versions of Gas read it, the age in it the same: a name went, or words of the case stay. */
function readOtherwise(a: string, b: string): boolean {
  if (!/\d/.test(a) || a.replace(/\D/g, "") !== b.replace(/\D/g, "")) return false;
  const [short, long] = [a, b].map((x) => x.split(/[\s|]+/).filter(Boolean)).sort((x, y) => x.length - y.length);
  let at = 0;
  for (const w of long) if (w === short[at]) at++;
  return at === short.length;
}

/**
 * In how many facts two cases of one day differ; undefined when they are not alike. Any detail of a case may have been
 * corrected in Gas (S-567), so of the same operation they are alike whatever else differs. S-569: with no operation on one of
 * them (Gas's own list leaves it out unless asked), when two facts differ at most and one of ASA class, attending and site
 * is the same or none of these is known.
 */
function farFrom(a: Facts, b: Facts): number | undefined {
  if (a.kind !== b.kind) return undefined;
  if (a.op && b.op && a.op !== b.op && !readOtherwise(a.op, b.op)) return undefined;
  // S-826: asked of every row with every case of its day, so it makes no list of its own. The first three facts are who and where.
  let off = 0;
  let known = false;
  let same = false;
  for (let i = 0; i < a.all.length; i++) {
    if (!a.all[i] || !b.all[i]) continue;
    const is = a.all[i] === b.all[i];
    if (!is) off++;
    if (i > 2) continue;
    known = true;
    same ||= is;
  }
  return (a.op && b.op) || (off <= 2 && (!known || same)) ? off : undefined;
}

/** For each row that is or may become a case, every logged case it is like, the nearest first. The sample is nobody's case. */
export function likeCases(rows: readonly ImportRow[], log: readonly AcgmeCase[]): Map<ImportRow, { label: string; off: number }[]> {
  const days = new Set(rows.map((r) => r.draft.date));
  const byDay = new Map<string, Facts[]>();
  for (const c of log) {
    if (!days.has(c.date) || isSample(c)) continue;
    const that = byDay.get(c.date);
    if (that) that.push(factsOf(c));
    else byDay.set(c.date, [factsOf(c)]);
  }
  const like = new Map<ImportRow, { label: string; off: number }[]>();
  const compared = new Map<string, { label: string; off: number }[]>();
  for (const r of rows) {
    const that = r.skip && r.skip !== "duplicate" ? undefined : byDay.get(r.draft.date);
    if (!that) continue;
    const mine = factsOf(asListed(r));
    // Many rows of one day say the same: each is compared once.
    const key = JSON.stringify([r.draft.date, mine.kind, mine.op, mine.all]);
    let all = compared.get(key);
    if (!all) {
      // By how far each is, and of those as far in the order of the log.
      const byFar: { label: string; off: number }[][] = [];
      for (const c of that) {
        const off = farFrom(mine, c);
        if (off !== undefined) (byFar[off] ??= []).push({ label: c.label, off });
      }
      all = byFar.flat();
      compared.set(key, all);
    }
    if (all.length) like.set(r, all);
  }
  return like;
}

/**
 * S-434: for each row to add, a logged case that it may be too (likeCases): the one that differs least, each case on one row
 * first. `could` holds every case it is like: the word of a row left out goes on the one named only when the others have rows
 * of their own. The row is still added unless the resident leaves it out. A case that another row is taken for is named when
 * there is no other (S-567: that row may be the one that is new); one whose row the resident said is `another` patient is
 * free again.
 */
export function similarCases(
  rows: readonly ImportRow[],
  log: readonly AcgmeCase[],
  another: readonly ImportRow[] = [],
  like = likeCases(rows, log),
): Map<ImportRow, InLog> {
  const taken = new Map(rows.flatMap((r) => (r.logged && !another.includes(r) ? [[r.logged.is, r.line]] : [])));
  const named = new Set<string>();
  const similar = new Map<ImportRow, InLog>();
  for (const r of rows) {
    const all = r.skip ? undefined : like.get(r);
    if (!all) continue;
    const free = all.filter((c) => !taken.has(c.label));
    const near = free.length ? free : all;
    const nearest = near.filter((c) => c.off === near[0].off).map((c) => c.label);
    const is = nearest.find((l) => !named.has(l)) ?? nearest[0];
    similar.set(r, { is, could: all.map((c) => c.label), line: taken.get(is) });
    named.add(is);
  }
  return similar;
}

/**
 * S-588: for each case turned from an older record (fromCaseRecord), by that record's id, the label of a logged case that it
 * may be too: a copy read back from a list does not say which record it came from. A record with no day is compared with
 * every case of its month that has the same operation, for its copy may have been given its day since. Of cases as near, a
 * copy still as the list gave it comes first: the record's own day, and no site or attending, which no older record has. `not`: by that record's id, the cases the resident said are another patient's; the next is then named.
 */
export function similarOlder(
  older: readonly AcgmeCase[],
  log: readonly AcgmeCase[],
  not: (id: string) => readonly string[] = () => [],
): Map<string, string> {
  const free = log.filter((c) => !c.legacyId);
  const byMonth = free.map((c) => (c.procedure ? { ...c, date: `${c.date.slice(0, 7)}-01` } : c));
  const rows = older.map((draft, i): ImportRow => ({ draft, findings: [], line: i + 1 }));
  const noDay = (r: ImportRow) => !!r.draft.reconcile?.includes(NO_DAY);
  const stored = new Map(free.map((c) => [c.caseId, c]));
  const since = (r: ImportRow, label: string) => {
    const c = stored.get(label)!;
    return Number(c.date !== r.draft.date) + Number(!!c.site.trim()) + Number(!!c.attending.trim());
  };
  const like = new Map(
    [...likeCases(rows.filter((r) => !noDay(r)), free), ...likeCases(rows.filter(noDay), byMonth)].flatMap(([r, all]) => {
      const left = all.filter((c) => !not(r.draft.legacyId!).includes(c.label));
      return left.length ? [[r, left.sort((a, b) => a.off - b.off || since(r, a.label) - since(r, b.label))] as const] : [];
    }),
  );
  const nearestFirst = rows.filter((r) => like.has(r)).sort((a, b) => like.get(a)![0].off - like.get(b)![0].off);
  return new Map([...similarCases(nearestFirst, free, [], like)].map(([r, c]) => [r.draft.legacyId!, c.is]));
}

/**
 * S-574: the rows about to be added that must be asked about first. `now` are the same rows read against the present log:
 * one that is skipped there and was not, or that is like a case logged or changed `since` the list was read.
 */
export function asksAgain(adding: readonly ImportRow[], was: readonly ImportRow[], now: readonly ImportRow[], log: readonly AcgmeCase[], since: (label: string) => boolean, like = likeCases(now, log)): ImportRow[] {
  return adding.filter((r) => {
    const again = now[was.indexOf(r)];
    return (!!again.skip && again.skip !== r.skip) || !!again.logged?.could.some(since) || !!like.get(again)?.some((c) => since(c.label));
  });
}

/** `today`: a row dated after it says so (LATER); without it none does. */
type Defaults = { yearInProgram: 1 | 2 | 3 | 4; site: string; attending: string; today?: string };
export type CaseList = {
  columns: { header: string; as: ImportColumn }[];
  rows: ImportRow[];
  /** S-568: asked once for the whole list, while a row to add has a date that can be two days. It stays after the answer. */
  question?: DateQuestion;
  /** S-594: why the dates were read day first or year first. */
  because?: DatesRead;
};
const thisYear = (today = localDate()) => Number(today.slice(0, 4));
const datesOf = (body: ListRow[], trusted: boolean[], column: number) => body.map((r, i) => (trusted[i] ? (r.cells[column] ?? "") : ""));
/** The question, unless every row it is about is a case of Gas's own that is here already. */
const questionFor = ({ asked, question }: ReturnType<typeof listDays>, rows: readonly ImportRow[]) =>
  rows.some((r, i) => asked[i] && r.skip !== "in log" && r.skip !== "in trash") ? question : undefined;
/** What a row with no one day is skipped for. */
const undated = (days: string[]) => (days.length ? { skip: "two days" as const, days } : { skip: "no date" as const });

/** A row not read: nothing written in it is kept, not even for the screen, because Gas cannot tell which cell is which. */
const notRead = (line: number, { today: _, ...defaults }: Defaults): ImportRow => ({
  draft: {
    kind: "procedure",
    caseId: "",
    date: "",
    ageBand: "12 to <65 years",
    ...defaults,
    asa: 2,
    emergency: false,
    anesthesia: [],
    lifeThreatening: "None",
    difficultAirway: "None",
    airwayTechniques: [],
    vascularAccess: [],
    monitoring: [],
  },
  findings: [],
  skip: "not read",
  line,
});

/** `trashed`: the labels of the cases in the Trash, which no added case may take (Delete and Restore go by label). */
export function readCaseList(
  text: string,
  existing: AcgmeCase[],
  lastCase: Defaults,
  random?: () => number,
  trashed: readonly string[] = [],
  /** S-239: a row with no year of its own takes the year its date falls in. */
  residency?: Residency,
  /** The remembered ACGME spellings. */
  pairs: readonly Pair[] = [],
  /** S-568: the resident's answer to the question about the dates. */
  order?: DateOrder,
): CaseList {
  const [top, ...listed] = listRows(text);
  if (!top) return { columns: [], rows: [] };
  // S-370: every row ends in a comma the header lacks: that empty last cell is no column, in all of them or in none.
  const wide = top.cells.length + 1;
  const comma = listed.length > 0 && listed.every((r) => r.cells.length === wide && !r.cells[wide - 1].trim() && !r.loose && !r.open);
  const body = comma ? listed.map((r) => ({ ...r, cells: r.cells.slice(0, -1) })) : listed;
  const head = top.cells.map((h) => h.trim());
  const cellOf = cellReader(existing, pairs);
  // S-622: what an older version kept of a patient in the last case is not handed on.
  const defaults: Defaults = { ...lastCase, site: cellOf("site", lastCase.site).kept, attending: cellOf("attending", lastCase.attending).kept };
  if (isGasHeader(head))
    return readGasExport(head, body, existing, defaults, random, trashed, residency, pairs, order);
  const { columns: own, owed } = ownColumns(head.map((h) => ({ header: h, as: classifyHeader(h) })));
  const aligned = trustedRows(body, own);
  const { columns, unitAt, unsure } = ageUnits(own, body.filter((_, i) => aligned[i]));
  const ids = new Set([...existing.map((c) => c.caseId), ...trashed]);
  const columnOf = new Map(columns.map((c) => [c.as, readColumn(columns, c.as)]));
  /** The columns with somebody's name for the attending, read or not. */
  const staffed = columns.flatMap((c, i) => (c.as === "attending" || withSurgeon.test(words(c.header)) || mayName(words(c.header)) ? [i] : []));
  const trusted = trustedRows(body, columns);
  const dateAt = columnOf.get("date") ?? -1;
  const dates = listDays(datesOf(body, trusted, dateAt), thisYear(defaults.today), order, statedOrder(head[dateAt] ?? ""));
  const operationOf = once(operationFrom);
  const categoryIn = once((text) => parseBoardLine(text, [])?.category);
  const techniquesOf = once(anesthesiaFrom);
  const given: (Given | undefined)[] = [];
  const rows = body.map(({ cells, line }, at): ImportRow => {
    if (!trusted[at]) return notRead(line, defaults);
    const get = (as: ImportColumn) => (cells[columnOf.get(as) ?? -1] ?? "").trim();
    const { kept: site, findings: inSite } = cellOf("site", get("site"));
    const { kept: attending, findings: inAttending } = cellOf("attending", get("attending"));
    const findings: Removed[] = [...inSite, ...inAttending];
    const staff = [defaults.attending, attending].filter((x) => x);
    const [date = "", ...orDays] = dates.days[at];
    const { procedure, findings: inProcedure } = operationOf(get("procedure"), staff);
    findings.push(...inProcedure);
    const categoryText = get("category");
    const named = (procedureCategories as readonly string[]).find((c) => c.toLowerCase() === categoryText.toLowerCase());
    const category = named ?? categoryIn(`x ${procedure} ${categoryText}`);
    const asa = asaFrom(get("asa"));
    const year = Number(
      /(?<!\d)[1-4](?!\d)/.exec(get("year"))?.[0] ?? yearOn(residency, date) ?? defaults.yearInProgram,
    ) as 1 | 2 | 3 | 4;
    const caseId = uniqueCaseId(ids, random);
    ids.add(caseId);
    const ageIn = (unit?: string) => rowAge(columns, cells, columnOf.get("age") ?? -1, unit);
    const inUnit = ageIn(unitAt === undefined ? undefined : (cells[unitAt] ?? ""));
    const ageBand = unsure && ageIn() !== inUnit ? undefined : inUnit;
    const missing = [
      ageBand ? "" : "age band",
      asa ? "" : "ASA",
    ].filter(Boolean);
    // The last case's attending never stands in for a name the list has, in the column that is read or in another.
    const someone = staffed.some((i) => columns[i].as === "dropped" || !!cells[i]?.trim());
    // S-689: with the hospital left empty, the list still says where the case was, and Gas cannot tell what it says.
    const inRoom = columns.some((c, i) => c.as === "site" && i !== columnOf.get("site") && isRoom(words(c.header)) && !!cells[i]?.trim());
    const lost = lostOf({ site: get("site"), attending: get("attending") }, { site, attending });
    const draft: AcgmeCase = {
      caseId,
      date,
      yearInProgram: year,
      ageBand: ageBand ?? "12 to <65 years",
      site: site || (lost.includes("site") || owed.has("site") || inRoom ? "" : defaults.site),
      attending: attending || (someone ? "" : defaults.attending),
      kind: "procedure",
      asa: asa ?? 2,
      emergency: /[1-6]\s*E\b/i.test(get("asa")),
      anesthesia: [...techniquesOf(get("anesthesia"))],
      category: category as ProcedureCategory | undefined,
      lifeThreatening: "None",
      difficultAirway: "None",
      airwayTechniques: [],
      vascularAccess: [],
      monitoring: [],
      procedure: procedure || undefined,
      reconcile: [
        // S-376: asGiven reads this note, so it names the age band and the ASA class only when the list gave neither.
        `Imported from your case list: ${missing.length ? `confirm ${missing.join(", ")} and the rest` : "check the rest of the form"}`,
        ...(defaults.today && date > defaults.today ? [LATER] : []),
      ],
    };
    if (!date || orDays.length) return { draft: { ...draft, date: "" }, findings, line, ...undated(dates.days[at]) };
    given[at] = { draft, asa: !!asa, category: !!named, attending, site };
    const blank = { ...(site ? {} : { site: "" as const }), ...(attending ? {} : { attending: "" as const }) };
    return { draft, findings, line, blank, lost };
  });
  // S-390: cells are compared as written ("31" and "27" are one age band), in memory only. A dropped column is not looked
  // at, even here, and a note is no sign of another patient.
  const compared = columns.map((c) => c.as !== "dropped" && !(c.as === "ignored" && /note|comment|remark/i.test(c.header)));
  const seen = new Map<string, number>();
  rows.forEach((row, at) => {
    const g = given[at];
    if (!g) return;
    const key = JSON.stringify(
      compared.map((yes, i) => (yes ? (body[at].cells[i] ?? "").trim().toLowerCase() : "")),
    );
    const sameAs = seen.get(key);
    if (sameAs) {
      Object.assign(row, { skip: "duplicate", sameAs });
      g.repeats = true;
    } else seen.set(key, row.line);
  });
  // The welcome sample is nobody's case, so no row is it.
  for (const [at, logged] of rowsInLog(given, withoutSamples(existing), pairs)) {
    Object.assign(rows[at], { skip: "duplicate", logged });
    delete rows[at].sameAs;
  }
  // S-567: a detail corrected in Gas can make the row's own case look like another one, and another one like it.
  const like = likeCases(rows.filter((r) => r.logged), existing);
  for (const [r, all] of like) r.logged = { is: r.logged!.is, could: [...new Set([...r.logged!.could, ...all.map((c) => c.label)])] };
  return { columns, rows, question: questionFor(dates, rows), because: dates.because };
}

/** What an added case still needs: the CSV holds no filing record, so a filed case must not be filed a second time. */
const GAS_IMPORTED = "Imported from a Gas export: check that it is not already on ACGME";
const GAS_UNCONFIRMED = "Still to confirm when it was exported: check the date, age band, ASA and the rest";

/**
 * S-587: an older Gas wrote ASA 2 and the adult age band where a list had given neither, and only the note of that import says
 * so. The note, with what was answered since, for asGiven to read; it is never kept.
 */
const listNote = (notes: string[]): string[] => {
  const at = notes.findIndex((n) => LIST_NOTE.test(n));
  return at < 0 ? [] : [[notes[at], ...notes.slice(at + 1).filter((n) => n.endsWith(" answered"))].join("; ")];
};

/**
 * S-299: Gas's own CSV export, known by its header and read by Gas's column names, the case ID first. A case whose ID is
 * already in the log is skipped whatever its other cells say, and one whose ID stands earlier in the file is a
 * "duplicate" (added anyway, it takes a new ID); any other keeps its ID, so the same file read twice adds nothing. A
 * case in the Trash is skipped too. Text cells go through the de-identifier as in any other list. `to_confirm` is never kept (D-07): it goes into every export, and the de-identifier misses a bare name
 * and reads Gas's own "Site, Attending" as one; Gas's own note stands in for it.
 */
function readGasExport(
  head: string[],
  body: ListRow[],
  existing: AcgmeCase[],
  defaults: Defaults,
  random: (() => number) | undefined,
  trashed: readonly string[],
  residency: Residency | undefined,
  pairs: readonly Pair[],
  order: DateOrder | undefined,
): CaseList {
  const names = new Set(csvColumns(true));
  const columns = head.map((header) => {
    const as: ImportColumn = names.has(header)
      ? "gas"
      : classifyHeader(header) === "dropped"
        ? "dropped"
        : "ignored";
    return { header, as };
  });
  const ids = new Set(existing.map((c) => c.caseId));
  const bin = new Set(trashed.filter((id) => !ids.has(id)));
  /** The line each label of this file was first on. */
  const lines = new Map<string, number>();
  // `to_confirm` is never kept, so it is a column not read when a row's cells do not line up.
  const trusted = trustedRows(
    body,
    columns.map((c) => (c.header === "to_confirm" ? { as: "dropped" } : c)),
  );
  // A spreadsheet that saved the file again may have written its dates its own way.
  const dates = listDays(datesOf(body, trusted, head.indexOf("date")), thisYear(defaults.today), order);
  const cellOf = cellReader(existing, pairs);
  const rows = body.map(({ cells, line }, at): ImportRow => {
    if (!trusted[at]) return notRead(line, defaults);
    // csvCell puts a ' before a cell a spreadsheet would run as a formula; it is not part of the value.
    const get = (name: string) =>
      (cells[head.indexOf(name)] ?? "").trim().replace(/^'(?=[=+@-])/, "");
    const list = (name: string) => get(name).split("; ").filter(Boolean);
    const known = <T extends string>(all: readonly T[], name: string) =>
      all.filter((v) => list(name).includes(v));
    const { kept: site, findings: inSite } = cellOf("site", get("site"));
    const { kept: attending, findings: inAttending } = cellOf("attending", get("attending"));
    const findings: Removed[] = [...inSite, ...inAttending];
    const clean = (name: string) => {
      const r = deidentify(get(name), [attending]);
      findings.push(...r.findings);
      return r.clean;
    };
    const label = get("case_id");
    const sameAs = lines.get(label);
    const here = bin.has(label) ? "in trash" : sameAs ? "duplicate" : ids.has(label) ? "in log" : undefined;
    const caseId =
      !sameAs && (here || GAS_ID.test(label)) ? label : uniqueCaseId(new Set([...ids, ...bin]), random);
    if (!here && GAS_ID.test(label)) lines.set(label, line);
    ids.add(caseId);
    const year = Number(get("year_in_program"));
    const kind = get("kind") === "pain" ? "pain" : "procedure";
    const given = asGiven({
      kind,
      asa: Number(/^[1-6]$/.exec(get("asa"))?.[0]),
      ageBand: ageFrom(get("age_band")),
      reconcile: listNote(list("to_confirm")),
    } as AcgmeCase);
    const blank = [
      given.kind === "pain" || given.asa ? "" : "ASA class",
      given.ageBand ? "" : "Patient age band",
    ].filter(Boolean);
    // S-377: which of the two may never have been answered; only these two names are read, never the cell's own text.
    const noted = notedFields(list("to_confirm"), UNSURE);
    const unsure = ["ASA class", "Patient age band"].filter((f) => noted.includes(f));
    const procedure = labelFrom(clean("private_label"), [attending]);
    const note = clean("private_note").slice(0, 1000);
    const tags = known(caseTags, "tags");
    const problems = known(complications, "complications");
    const days = dates.days[at];
    const date = days.length === 1 ? days[0] : "";
    const later = (defaults.today && date > defaults.today) || list("to_confirm").includes(LATER);
    const header = {
      caseId,
      date,
      yearInProgram: ([1, 2, 3, 4].includes(year) ? year : (yearOn(residency, date) ?? defaults.yearInProgram)) as 1 | 2 | 3 | 4,
      ageBand: ageFrom(get("age_band")) ?? ("12 to <65 years" as const),
      // S-370: a blank one is still owed; filled from the last case it read as if it had been written.
      site,
      attending,
      ...(procedure ? { procedure } : {}),
      ...(note ? { note } : {}),
      ...(tags.length ? { tags } : {}),
      ...(problems.length ? { complications: problems } : {}),
      // S-376: a blank ASA class or age band is still owed, so the copy keeps the note that says so.
      reconcile: [GAS_IMPORTED, ...(get("to_confirm") ? [GAS_UNCONFIRMED] : []), ...(blank.length ? [FINISH + blank.join(", ")] : []), ...(unsure.length ? [UNSURE + unsure.join(", ")] : []), ...(later ? [LATER] : [])],
    };
    const draft: AcgmeCase =
      kind === "pain"
        ? { ...header, kind: "pain", pain: known(painEntries, "pain_entry")[0] ?? "Pain procedure" }
        : {
            ...header,
            kind: "procedure",
            asa: Number(/^[1-6]$/.exec(get("asa"))?.[0] ?? 2) as 1 | 2 | 3 | 4 | 5 | 6,
            emergency: get("emergency") === "E",
            anesthesia: known(anesthesiaTypes, "anesthesia"),
            category: known(procedureCategories, "category")[0],
            lifeThreatening: known(["Trauma", "Non-trauma"] as const, "life_threatening")[0] ?? "None",
            difficultAirway: known(["Anticipated", "Unanticipated"] as const, "difficult_airway")[0] ?? "None",
            airwayTechniques: [],
            vascularAccess: [],
            monitoring: [],
          };
    return {
      draft,
      findings,
      ...(!date && (!here || sameAs) ? undated(days) : { skip: here }),
      lost: lostOf({ site: get("site"), attending: get("attending") }, draft),
      ...(sameAs ? { sameAs } : {}),
      ...(here === "in log" ? { logged: { is: label, could: [label] } } : {}),
      line,
    };
  });
  return { columns, rows, question: questionFor(dates, rows), because: dates.because };
}
