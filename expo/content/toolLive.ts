/**
 * U4.6 (S-090): the calculator's result as the resident types. Pure functions over content/tools.ts, which stays as it
 * is: no formula, constant, unit or clinical string lives here.
 * - A tool with no confirm step is live: its result follows the inputs, with no Calculate tap. A tool with a confirm
 *   tick (lidocaine) keeps its tick and its Calculate, and calculateTool still refuses it unconfirmed.
 * - The line a result puts in a case's notes: the tool's name, the inputs as typed, the result and its source names.
 *   It carries no identifier (D-07) and goes through the notes' de-identifier when added (content/caseNow.ts).
 */
import {
  calculateTool,
  toolDefinitions,
  withInitialChoices,
  type ResultRow,
  type ToolDefinition,
  type ToolField,
} from "./tools";
import { citeList, citeNames } from "./citeLabel";
import { typedNumber } from "../utils/calculations";
import { AX1, typeScale } from "../constants/theme";

export type ToolRow = ResultRow;

/** No confirm step: the result follows the inputs. */
export const isLive = (tool: Pick<ToolDefinition, "confirm">) => !tool.confirm;

/** The unit a field shows, from the inputs where it follows them (the drug's dose unit, the conversion's from-unit). */
export function fieldUnit(
  tool: Pick<ToolDefinition, "id">,
  f: ToolField,
  values: Record<string, string>,
): string {
  return (
    f.unitFrom?.(values) ??
    (f.id === "amount" || tool.id === "units"
      ? (values.direction?.split(" → ")[0] ?? f.unit)
      : f.unit)
  );
}

/**
 * Every required field has a value and every choice an answer (a choice's `initial` counts as one), but for those the
 * other inputs make unnecessary (S-406).
 */
export function inputsComplete(
  tool: ToolDefinition,
  values: Record<string, string>,
): boolean {
  const v = withInitialChoices(tool, values);
  return (
    tool.fields.every((f) => f.optional || f.notNeeded?.(v) || (v[f.id] ?? "").trim() !== "") &&
    (tool.choices ?? []).every((c) => c.notNeeded?.(v) || (v[c.id] ?? "") !== "")
  );
}

/**
 * A live tool's result for these inputs, or why there is none. `complete` says whether every input is filled, so the
 * screen shows the message as an error only then (partial input is not an error).
 */
export function liveOutcome(
  tool: ToolDefinition,
  values: Record<string, string>,
): { results: ToolRow[] | null; error: string; complete: boolean } {
  const complete = inputsComplete(tool, values);
  try {
    return { results: calculateTool(tool, values, false), error: "", complete };
  } catch (e) {
    return { results: null, error: (e as Error).message, complete };
  }
}

/** The result as the inputs stand, or null (a confirm tool is never confirmed here, so it is always null). */
export function liveResults(
  tool: ToolDefinition,
  values: Record<string, string>,
): ToolRow[] | null {
  return liveOutcome(tool, values).results;
}

/** D-86: the one source line under a result. An arithmetic tool with no source says so. */
export function toolSourceLine(tool: Pick<ToolDefinition, "sources">): string {
  return tool.sources.length
    ? `Source: ${citeNames(tool.sources)}`
    : "Source: arithmetic (formula on this page)";
}

/**
 * The line "Add result to notes" adds: "<title> (Gas tool): <inputs>; <results>; Source: <names>". Inputs in screen
 * order (choices, then fields), each as typed with its unit.
 */
export function toolNoteLine(
  tool: ToolDefinition,
  values: Record<string, string>,
  results: ToolRow[],
  /** S-676: how the sources are named. Up to S-676 Gas wrote them as citeList does, and such lines stand in saved notes. */
  named = citeNames,
): string {
  const v = withInitialChoices(tool, values);
  const inputs = [
    ...(tool.choices ?? [])
      .filter((c) => v[c.id])
      .map((c) => `${c.label}: ${v[c.id]}`),
    ...tool.fields
      .filter((f) => (v[f.id] ?? "").trim())
      .map((f) =>
        // S-211: the unit the field's label shows (shownFieldUnit), so a number is never written without its unit.
        withRealUnit(`${f.label} ${typedNumber(v[f.id])}`, shownFieldUnit(tool, f, values)),
      ),
  ];
  const parts = [
    inputs.join(", "),
    results.map((r) => `${r.label} ${r.value}`).join("; "),
    tool.sources.length
      ? `Source: ${named(tool.sources)}`
      : "Source: arithmetic",
  ].filter(Boolean);
  return `${tool.title} (Gas tool): ${parts.join("; ")}`;
}

/**
 * S-212: the [start, end) span of each line in `text` that is a toolNoteLine exactly as Gas writes it: one of Gas's own
 * tools, its choices among that choice's fixed values, its fields plain numbers (numberInput's form) with the unit the
 * label shows, and the result calculateTool gives for those inputs, byte for byte. Such a line holds only Gas's own
 * words (titles, labels, choice values, results, source names) and the digits typed, so a word in it the de-identifier
 * reads as a name is Gas's own text. A line with anything else typed in it (a name in place of a value, a changed
 * result) is not counted.
 */
export function gasToolLines(
  text: string,
  tools: readonly ToolDefinition[] = toolDefinitions,
): [number, number][] {
  const spans: [number, number][] = [];
  for (let start = 0; start < text.length; ) {
    for (const tool of tools) {
      const prefix = `${tool.title} (Gas tool): `;
      if (!text.startsWith(prefix, start)) continue;
      const line = rebuiltToolLines(tool, text, start + prefix.length).find(
        (l) => text.startsWith(l, start) && (start + l.length === text.length || text[start + l.length] === "\n"),
      );
      if (line) {
        spans.push([start, start + line.length]);
        break;
      }
    }
    const next = text.indexOf("\n", start);
    if (next < 0) break;
    start = next + 1;
  }
  return spans;
}

/** The note line Gas writes for the inputs read from `text` at `at`, and the one it wrote before S-676; none when they give no result. */
function rebuiltToolLines(tool: ToolDefinition, text: string, at: number): string[] {
  const values: Record<string, string> = {};
  const sep = (i: number) => text.startsWith(", ", i) || text.startsWith("; ", i);
  let p = at;
  for (const c of tool.choices ?? []) {
    const head = `${c.label}: `;
    if (!text.startsWith(head, p)) continue;
    const value = [...c.values]
      .sort((a, b) => b.length - a.length)
      .find((x) => x && text.startsWith(x, p + head.length) && sep(p + head.length + x.length));
    if (value === undefined) break;
    values[c.id] = value;
    p += head.length + value.length + 2;
  }
  for (const f of tool.fields) {
    const head = `${f.label} `;
    if (!text.startsWith(head, p)) continue;
    const m = /^\d+(?:\.\d+)?/.exec(text.slice(p + head.length, p + head.length + 40));
    if (!m) break;
    const typed = { ...values, [f.id]: m[0] };
    const item = withRealUnit(`${head}${m[0]}`, shownFieldUnit(tool, f, typed));
    if (!text.startsWith(item, p) || !sep(p + item.length)) break;
    values[f.id] = m[0];
    p += item.length + 2;
  }
  try {
    const results = calculateTool(tool, values, true);
    return [citeNames, citeList].map((named) => toolNoteLine(tool, values, results, named));
  } catch {
    return [];
  }
}

/** A value longer than this is a sentence (a prophylaxis plan, a dose line): never pinned, shown in full inline. */
export const LONG_RESULT = 40;

/**
 * U4.6 fix (typography): the most significant digits of any number in a value, as calculateTool wrote it ("24.2215
 * kg/m²" 6, "0.0266667 mcg/kg/min" 6, "4 of 4" 1, "2400 mL" 2: an integer's trailing zeros are not counted). Display
 * only; the value is never changed.
 */
export function significantDigits(value: string): number {
  let most = 0;
  for (const m of value.matchAll(/\d[\d,]*(?:\.\d+)?/g)) {
    const [whole, frac = ""] = m[0].replace(/,/g, "").split(".");
    const digits = frac
      ? `${whole}${frac}`.replace(/^0+/, "")
      : whole.replace(/^0+/, "").replace(/0+$/, "");
    most = Math.max(most, digits.length);
  }
  return most;
}

/**
 * U4.6 fix (typography): the most significant digits a value may have and still be the hero at title1. Until display
 * rounding is decided (a question for the owner), a longer value ("24.2215 kg/m²") is a body-size pinned row instead,
 * so six-digit noise is never the focal element.
 */
export const HERO_MAX_DIGITS = 4;

/**
 * U4.6 review (safety): the tools whose FIRST result row is the tool's answer, and so may be the hero. Every other tool
 * has no hero: its first row is one step of several (local-max's "By weight" comes before the lower of the two that is
 * the maximum; opioid-convert's "Oral morphine equivalent" comes before the converted dose), a list of findings
 * (teg-liver) or one of several equal answers (body, qtc, hemodynamics). A dose ceiling is never a hero (lidocaine,
 * local-max). Being listed is not enough: the value must also have the plain number shape (heroShape).
 */
export const HERO_TOOLS: readonly string[] = [
  "percent",
  "units",
  "infusion",
  "drip",
  "dose-volume",
  "dilution",
  "blood",
  "fluid",
  "shunt",
  "dead-space",
  "cerebral-perfusion",
  "coronary-perfusion",
  "ebv",
  "corrected-sodium",
  "corrected-calcium",
  "mac-age",
  "stop-bang",
  "rcri",
  "apfel",
  "dasi",
  "ariscat",
  "periscope",
  "aldrete",
  "pads",
  "fire-risk",
  "gastric-antrum",
  "mtp-tally",
  "crcl",
];

/**
 * U4.6 review (safety): the hero's shape. One number (or a score out of its maximum, "4 of 4"), then at most a unit of
 * one or two words with no digit ("mL/h", "% atm"), then at most one parenthetical ("221 ms (at or below 450)"). A
 * range ("5.38 to 5.4 mg/dL"), a ratio ("1 : 1 (at or above 1 : 2)"), words first ("about 80% (high)", "Table 7.12-3
 * lists: FFP 2 units") or a sentence is a labelled plain row, never a hero.
 */
export function heroShape(value: string): boolean {
  return /^-?\d[\d,]*(?:\.\d+)?%?(?: of \d+(?:\.\d+)?)?(?: [^\s\d()]+){0,2}(?: \([^()]*\))?$/.test(
    value,
  );
}

/**
 * U4.6 fix (hierarchy): the result row that is the tool's answer, for a tool whose first row is a step on the way to it.
 * The tray pins this row first, as the labelled body-size lead, so the step is never the first thing read. The rows'
 * order in content/tools.ts and every value stay as they are; only where the page pins them changes.
 * - local-max 2: "Lower of the two (…)", the maximum, after "By weight (mg/kg × kg)" and "Absolute cap".
 * - opioid-convert 3: "<new opioid> after <n>% reduction", the converted dose, after the oral and IV morphine
 *   equivalents and the calculated equianalgesic dose (Barash 9e: give less than the calculated dose when rotating).
 * - block-plan 0 (S-400): the total comes first; listed so that at accessibility sizes each agent's own share is drawn
 *   smaller than the total (trayRowShare).
 * - airway-assessment 1 (S-429): how often intubation is difficult at that score, after the score itself.
 * No tool listed here is a HERO_TOOLS tool. A tool not listed has its answer first (row 0).
 */
export const ANSWER_ROW: Readonly<Record<string, number>> = {
  "local-max": 2,
  "opioid-convert": 3,
  "block-plan": 0,
  "airway-assessment": 1,
};

/** Tools whose rows are findings side by side: a short one alone in the tray would look like the whole answer, so when
 * one of them is too long to pin, none is, and the tray says where they are. */
const FINDINGS = ["teg-liver", "block-by-surgery"];

/** S-408: what the tray says when the result is all sentences, which are never pinned, so it is never left empty. */
export const RESULT_BELOW = "The result is below, under the inputs.";

/**
 * U4.6 review: which result rows the page pins and which it shows under the inputs. The answer row (ANSWER_ROW, else
 * the first) is the hero only when it is the first row, the tool is on HERO_TOOLS, its value has the plain number shape
 * (heroShape) and at most HERO_MAX_DIGITS significant digits. Otherwise a short answer row is the `lead`: pinned first
 * as a labelled plain row in the hero's place. The tray pins the lead and at most one other short row, the first after
 * the answer; at accessibility text sizes (fontScale >= AX1, the threshold roleStyle uses) the lead and every other
 * short row (U4.6 fix 7: the tray scrolls within its cap with a visible edge, so no row leaves it). A listed answer row
 * that is long pins nothing, so a step is never pinned in its place. Every other row is shown inline in its original
 * order. Given the hero's measured room (`heroRoom`, pt) and the font scale it is drawn at (`heroScale`), a value whose
 * number and unit do not fit one line (heroFits) is the lead, not the hero.
 * S-429: a row with `short` words is a part of the answer: the tray pins those words before any other short row, and the
 * whole row stays inline.
 */
export function splitResult(
  given: ToolRow[],
  toolId: string,
  fontScale = 1,
  heroRoom = 0,
  heroScale = fontScale,
): { hero: ToolRow | null; lead: ToolRow | null; pinned: ToolRow[]; inline: ToolRow[] } {
  const rows = given.map((r) => (r.short ? { ...r, value: r.short } : r));
  if (FINDINGS.includes(toolId) && rows.some((r) => r.value.length > LONG_RESULT))
    return { hero: null, lead: null, pinned: [], inline: rows };
  const at = ANSWER_ROW[toolId] ?? 0;
  const answer =
    rows[at] && rows[at].value.length <= LONG_RESULT ? rows[at] : null;
  const hero =
    answer &&
    at === 0 &&
    HERO_TOOLS.includes(toolId) &&
    heroShape(answer.value) &&
    significantDigits(answer.value) <= HERO_MAX_DIGITS &&
    // U4.6 fix 7 (never a number without its unit in view): a hero whose number and unit do not fit one line at
    // title1 (heroFits) is not drawn at title1; it is the labelled body-size lead instead.
    (heroRoom <= 0 || heroFits(answer.value, heroRoom, heroScale))
      ? answer
      : null;
  // The answer row when it is short but not the hero: pinned first, as a plain row with its label.
  const lead = answer && !hero ? answer : null;
  // The other short rows (none when a listed answer row is long): below AX1 only the first after the answer (any
  // short row when the first row is long); at AX1 and up every one, the rows after the answer first, so no short row
  // leaves the tray at accessibility sizes (U4.6 fix 7; the tray scrolls with a visible edge).
  const after = (answer ? rows.slice(at + 1) : rows).filter(
    (r) => r.value.length <= LONG_RESULT,
  );
  const others =
    at > 0 && !answer
      ? []
      : [
          ...after,
          ...rows.filter(
            (r) =>
              r !== answer &&
              !after.includes(r) &&
              r.value.length <= LONG_RESULT,
          ),
        ].sort((a, b) => Number(!!b.short) - Number(!!a.short));
  const pinned = [
    ...(lead ? [lead] : []),
    ...(fontScale >= AX1
      ? others.filter((r) => r !== hero)
      : others.filter((r) => r !== hero).slice(0, 1)),
  ];
  const inline = given.filter((r) => r !== hero && !pinned.includes(r));
  return { hero, lead, pinned, inline };
}

/**
 * S-422: the result as VoiceOver hears it: the rows the tray pins at the default size, each with its label ("Factors
 * present: 4 of 4. PONV risk: about 80% (high)"). With nothing pinned, a single row is spoken in full; several are not
 * read out, only where they are.
 */
export function spokenResult(rows: ToolRow[], toolId: string): string {
  if (!rows.length) return "";
  const { hero, pinned } = splitResult(rows, toolId);
  const heard = hero ? [hero, ...pinned] : pinned.length ? pinned : rows.length === 1 ? rows : [];
  return heard.length ? heard.map((r) => `${r.label}: ${r.value}`).join(". ") : RESULT_BELOW;
}

/** S-422: how long the inputs must rest before a result is spoken. */
export const SPEAK_PAUSE_MS = 1000;

/**
 * S-422: says a result once the inputs have rested. Call `inputs` on every change with the result as it stands ("" for
 * none): each call starts the pause again, so a key never speaks. The same result is not said twice, unless it was
 * gone for a whole pause in between (cleared, or a new Calculate).
 */
export function resultSpeaker(say: (text: string) => void, pause = SPEAK_PAUSE_MS) {
  let said = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => clearTimeout(timer);
  return {
    stop,
    inputs(result: string) {
      stop();
      if (result === said) return;
      timer = setTimeout(() => {
        said = result;
        if (result) say(result);
      }, pause);
    },
  };
}

/**
 * U4.6 fix 7: the hero's pieces as the page draws them, at a font scale: words glued to the number and the unit at
 * title3, the number at title1 (raw Text, no Dynamic Type cap, so each is its size times the font scale).
 */
export function heroPieces(value: string, fontScale = 1): FitPiece[] {
  const [before, number, unit] = heroParts(value);
  const glued = before && !/\s$/.test(before) ? before : "";
  return [
    { text: glued, size: typeScale.title3.size * fontScale },
    { text: number, size: typeScale.title1.size * fontScale },
    { text: unit, size: typeScale.title3.size * fontScale },
  ];
}

/**
 * U4.6 fix 7 (review: never a clinical number without its unit in view): whether a hero's number and unit fit one line
 * in `room` pt at this font scale (fitsOneLine, shrunk to FIT_MIN_SCALE as iOS does). When they do not, the value is
 * not drawn at title1, where the unit would wrap onto a line of its own (out of the tray's view at AX5 on an SE); it
 * is the labelled body-size lead row instead.
 */
export const heroFits = (value: string, room: number, fontScale = 1): boolean =>
  fitsOneLine(heroPieces(value, fontScale), room);

/**
 * U4.6 fix (copy): an out-of-range message names its unit ("Confirmed measured weight: enter 30–250 kg."). Display
 * only: the message calculateTool (utils/calculations.ts numberInput) builds is unchanged, and any other message is
 * returned as it is.
 */
export function messageWithUnit(
  tool: Pick<ToolDefinition, "id" | "fields" | "choices">,
  values: Record<string, string>,
  message: string,
): string {
  for (const f of tool.fields) {
    const range = new RegExp(`^${literal(f.label)}: enter -?[\\d.]+–-?[\\d.]+$`);
    const body = message.replace(/\.$/, "");
    if (body !== message && range.test(body))
      return `${withRealUnit(body, shownFieldUnit(tool, f, values))}.`;
  }
  return message;
}
const literal = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * U4.6 review: a field's shown unit that is not a unit: a placeholder ("see direction", "see concentration unit",
 * "selected input unit") or the direction's input word ("Dose", "dose unit"). Text after a number skips these.
 */
export const notAUnit = (unit: string): boolean =>
  /^(see|selected|dose)\b/i.test(unit.trim());

/** Text ending in a number, then its unit if it is one: "%" and "°" right after the number, any other after a space. */
export function withRealUnit(text: string, unit: string | undefined): string {
  const u = (unit ?? "").trim();
  if (!u || notAUnit(u)) return text;
  return `${text}${u === "%" || u === "°" ? "" : " "}${u}`;
}

/**
 * U4.6: the hero value's number in full weight, the words and unit around it lighter ("about 80% (high)", "24.2 kg/m²").
 * U4.6 fix (accessibility): the word right after the number (its unit: " kg/m²", " mL/h", " ms") is a fourth part that
 * stays on the number's line; the rest may wrap ("221 ms (at or below 450)": "", "221", " ms", " (at or below 450)").
 * Display only: the string is the one calculateTool returned.
 */
export function heroParts(value: string): [string, string, string, string] {
  const m = /^(\D*?)(-?\d[\d.,]*(?:\s*[–-]\s*\d[\d.,]*)?%?)(\s*\S*)([\s\S]*)$/.exec(
    value,
  );
  return m ? [m[1], m[2], m[3], m[4]] : ["", value, "", ""];
}

/**
 * U4.6 fix (iOS fit): the smallest share of its size iOS may shrink a one-line value to (adjustsFontSizeToFit with
 * minimumFontScale). A value that still does not fit at this share is cut with an ellipsis, so the end of a clinical
 * value ("2 units", a threshold, "/min") would be lost; such a value must wrap instead.
 */
export const FIT_MIN_SCALE = 0.6;

/**
 * The share of the line a one-line value may fill by the estimate below. The estimate is deliberately wide, and this
 * margin covers the rest of its error, so a value the estimate lets onto one line is never cut.
 */
export const FIT_ROOM_SHARE = 0.85;

/** One run of text at one size (pt), as the screen draws it: the hero's number at title1 and its unit at title3. */
export type FitPiece = { text: string; size: number };

/**
 * Width of a character in ems, set wider than San Francisco's semibold and bold glyphs (digits about 0.6 em), so the
 * estimate errs towards wrapping. Wrapping only costs a line; a cut loses part of a value.
 */
function emWidth(ch: string): number {
  if (/[mwMW%@]/.test(ch)) return 0.95;
  if (/[0-9]/.test(ch)) return 0.64;
  if (/[A-Z]/.test(ch)) return 0.76;
  if (/[iljtfrI.,:;'!|°\s]/.test(ch)) return 0.36;
  if (/[()[\]/\-²³]/.test(ch)) return 0.45;
  if (ch === "–") return 0.6;
  if (ch === "—") return 1;
  if (/[a-z]/.test(ch)) return 0.62;
  return 0.8;
}

/** The estimated drawn width (pt) of text at a font size (pt). */
export const textWidthEstimate = (text: string, size: number): number =>
  [...text].reduce((w, ch) => w + emWidth(ch) * size, 0);

/**
 * U4.6 fix (iOS fit): whether these pieces, drawn on one line and shrunk to `scale` of their size, fit in `room` pt
 * (with the FIT_ROOM_SHARE margin). The page puts a value on one line (iOS: numberOfLines 1 and shrink to
 * FIT_MIN_SCALE; web: no wrap at full size) only when this holds; otherwise the value wraps and is shown whole.
 * An unmeasured room (0) never fits.
 */
export function fitsOneLine(
  pieces: FitPiece[],
  room: number,
  scale = FIT_MIN_SCALE,
): boolean {
  const width = pieces.reduce((w, p) => w + textWidthEstimate(p.text, p.size), 0);
  return room > 0 && width * scale <= room * FIT_ROOM_SHARE;
}

/** U4.6 review: the pinned tray's share of the space above the keyboard (the whole window when it is down). */
export const TRAY_SHARE = 0.4;

/** The tray's height cap: 40% of the window less the keyboard, so the field being typed in stays in view. */
export const trayMaxHeight = (windowHeight: number, keyboardHeight = 0): number =>
  Math.round(TRAY_SHARE * Math.max(0, windowHeight - keyboardHeight));

/**
 * U4.6 fix 7 (typography): the largest text scale (maxFontSizeMultiplier) at which the longest single word of these
 * options fits inside a choice chip on a row `rowWidth` pt wide, so a label wraps only between words, never inside one
 * ("Chloroprocai / ne"). The chip's inner width is the row less its 16 pt padding and 2 pt border each side; the width
 * estimate errs wide (textWidthEstimate), so the cap errs small. Never below 1 (the default size is never shrunk).
 * Undefined before the row is measured.
 */
export const CHIP_INSET = 2 * 16 + 2 * 2;
export function optionLabelCap(
  options: readonly string[],
  rowWidth: number,
  fontSize: number = typeScale.callout.size,
): number | undefined {
  return wordFitCap(options, rowWidth, fontSize, CHIP_INSET);
}

/**
 * U4.6 fix 8 (typography): the largest text scale at which the longest single word of these texts fits `width` pt less
 * `inset` at `fontSize` pt, so a label wraps only between words, never inside one ("Concentrati / on"). The same rule as
 * optionLabelCap, for a field's or a choice's own label (inset 0: the label has the field's whole width). The estimate
 * errs wide, so the cap errs small. Never below 1; undefined before the width is measured.
 */
export function wordFitCap(
  texts: readonly string[],
  width: number,
  fontSize: number,
  inset = 0,
): number | undefined {
  if (width <= 0) return undefined;
  const widest = Math.max(
    0,
    ...texts.flatMap((o) => o.split(/\s+/)).map((w) => textWidthEstimate(w, fontSize)),
  );
  if (!widest) return undefined;
  return Math.max(1, Math.floor(((width - inset) / widest) * 100) / 100);
}

/**
 * S-623: the cap of a title at accessibility sizes, where titles grow without limit (GAS2-U16-1 (a)): what keeps its
 * longest word whole, but never less than the first of those sizes. "Esophagogastroduodenoscopy" was drawn at the default
 * size above text three times as large; a word too long even so breaks.
 */
export function titleFitCap(title: string, width: number, fontSize: number): number | undefined {
  const cap = wordFitCap([title], width, fontSize);
  return cap && Math.max(AX1, cap);
}

/**
 * C1.3 (S-131): the advance of a character in ems in the system face at weight 700, for a screen title's word. Measured
 * in Chromium on macOS (canvas measureText, 20 of the character in a row), the largest of 30, 36, 44, 52 and 61 px (the
 * sizes a title is drawn at from AX1), rounded up to a thousandth. Not measured on a phone: the same run at 17 px gave
 * the point 0.322, the slash 0.309, the en dash 0.602, the percent sign 1.010 and a digit 0.659, which are spike S6's
 * phone widths for this face and weight (utils/highlight.ts MARK_EM, DIGIT_EM), so the two draw the same glyphs. A
 * character not listed takes the wide estimate (emWidth).
 */
export const TITLE_EM: Readonly<Record<string, number>> = {
  "0": 0.669, "1": 0.494, "2": 0.617, "3": 0.644, "4": 0.661, "5": 0.639, "6": 0.666, "7": 0.586,
  "8": 0.663, "9": 0.666, "!": 0.33, "\"": 0.476, "#": 0.652, "$": 0.661, "%": 0.904, "&": 0.715,
  "'": 0.291, "(": 0.396, ")": 0.396, "*": 0.477, "+": 0.661, ",": 0.254, "-": 0.455, ".": 0.254,
  "/": 0.316, ":": 0.254, ";": 0.254, "<": 0.661, "=": 0.661, ">": 0.661, "?": 0.547, "@": 0.901,
  "A": 0.706, "B": 0.653, "C": 0.726, "D": 0.714, "E": 0.587, "F": 0.562, "G": 0.741, "H": 0.743,
  "I": 0.278, "J": 0.572, "K": 0.667, "L": 0.557, "M": 0.875, "N": 0.728, "O": 0.766, "P": 0.631,
  "Q": 0.766, "R": 0.654, "S": 0.645, "T": 0.615, "U": 0.721, "V": 0.692, "W": 0.979, "X": 0.699,
  "Y": 0.679, "Z": 0.645, "[": 0.396, "\\": 0.316, "]": 0.396, "^": 0.675, "_": 0.576,
  "`": 0.514, "a": 0.561, "b": 0.61, "c": 0.559, "d": 0.609, "e": 0.569, "f": 0.37, "g": 0.607,
  "h": 0.598, "i": 0.254, "j": 0.254, "k": 0.552, "l": 0.256, "m": 0.877, "n": 0.59, "o": 0.586,
  "p": 0.607, "q": 0.606, "r": 0.377, "s": 0.528, "t": 0.369, "u": 0.59, "v": 0.549, "w": 0.804,
  "x": 0.542, "y": 0.56, "z": 0.519, "{": 0.396, "|": 0.255, "}": 0.396, "~": 0.661, "–": 0.59,
  "—": 0.866, "₂": 0.351, "°": 0.477, "é": 0.569, "’": 0.24, "·": 0.254, "μ": 0.641,
};

/**
 * The share of the page a screen title's longest word may fill by TITLE_EM. The table sums advances at the loosest
 * of the measured sizes, so the drawn word is a little narrower (2.5% for "Electrolytes" at 57 px); the margin is for
 * what was not measured on a phone.
 */
export const TITLE_ROOM_SHARE = 0.95;

/**
 * C1.3 (S-131): a screen title's cap at accessibility sizes: the scale at which its longest word fills no more than
 * TITLE_ROOM_SHARE of `width` at `fontSize`, by the measured glyph table, never under the first accessibility size (as
 * titleFitCap). The wide estimate of titleFitCap drew "Flumazenil" under body size on an iPhone SE where the word
 * fills 82% of the page at body size; by the table a title is under body size only when its longest word does not fit
 * there. `tracking` is the title's letter spacing in pt per character (the 2.0 title's -0.7), counted once per
 * character at every size: the web draws it so, and iOS multiplies it by the text size, which only tightens a negative
 * one. With Bold Text on (every glyph wider, and not measured for letters) the wide estimate decides, as before.
 */
export function screenTitleFitCap(
  title: string,
  width: number,
  fontSize: number,
  boldText = false,
  tracking = 0,
): number | undefined {
  if (boldText) return titleFitCap(title, width, fontSize);
  if (width <= 0) return undefined;
  const room = width * TITLE_ROOM_SHARE;
  // Per word: em * fontSize * cap + letters * tracking <= room.
  const caps = title
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const letters = [...w];
      const em = letters.reduce((sum, ch) => sum + (TITLE_EM[ch] ?? emWidth(ch)), 0);
      return (room - letters.length * Math.min(0, tracking)) / (em * fontSize);
    });
  if (!caps.length) return undefined;
  return Math.max(AX1, Math.floor(Math.min(...caps) * 100) / 100);
}

/**
 * U4.6 fix 8 (copy): the unit a calculator field's label shows. fieldUnit, with a placeholder resolved to the unit the
 * resident chose: "see direction" (or the direction's input word "Dose") becomes the dose unit chosen, or mL/h for mL/h
 * → dose; "see concentration unit" becomes the concentration unit chosen. A placeholder nothing resolves yet is ""
 * (the label then names no unit; the choice above it is still unanswered). Display only: tools.ts is unchanged.
 */
export function shownFieldUnit(
  tool: Pick<ToolDefinition, "id" | "choices" | "fields">,
  f: ToolField,
  values: Record<string, string>,
): string {
  const v = withInitialChoices(tool as ToolDefinition, values);
  let unit = fieldUnit(tool, f, v).trim();
  // The direction's input word: the dose itself, in the dose unit chosen (a tool with a "unit" choice).
  if (/^dose( unit)?$/i.test(unit))
    unit = (tool.choices ?? []).some((c) => c.id === "unit") ? (v.unit ?? "") : "";
  const see = /^see (.+)$/i.exec(unit);
  if (see) {
    const choice = (tool.choices ?? []).find(
      (c) => c.label.toLowerCase() === see[1].toLowerCase(),
    );
    unit = choice ? (v[choice.id] ?? "") : "";
  }
  return notAUnit(unit) ? "" : unit;
}

/**
 * U4.6 fix 8 (copy): a calculator field's visible label with its unit. One parenthetical only: a label with none takes
 * "(unit)"; a label or a unit that has one ("Weight (used only for per-kg units)", "mg (units for vasopressin)") takes
 * ", unit" after the label; a label that already names the unit in its parenthetical, or no unit, adds nothing.
 */
export function fieldTitle(label: string, unit: string): string {
  const u = unit.trim();
  if (!u) return label;
  const plain = (s: string) => s.toLowerCase().replace(/[,;]/g, " ").replace(/\s+/g, " ").trim();
  const named = new RegExp(`(^|[\\s(])${literal(plain(u))}($|[\\s)])`).test(plain(label));
  if (named && /\(/.test(label)) return label;
  return /\(/.test(label + u) ? `${label}, ${u}` : `${label} (${u})`;
}

/**
 * U4.6 fix 7 (review: never a clinical number without its unit in view): the text scale at which a pinned row's
 * leading number (or range) and its unit fit one line of `room` pt at body size, by the wide estimate and the
 * FIT_ROOM_SHARE margin, so they are never split across lines. Undefined when the value does not start with a number
 * followed by a unit word ("0.08 mcg/kg/min", "0.01–0.5 mcg/kg/min"; not "about 80% (high)" or "1 : 1"), the room is
 * not measured, or they already fit at `fontScale`. Never below 1.
 * The page applies it only in the tray at accessibility sizes, where a wrapped unit could sit below the tray's edge.
 * "0.08 mcg/kg/min" on an SE (335 pt): about x1.77, 30 pt, in place of 60.7 pt with the unit on a line of its own.
 */
/**
 * U4.6 fix 8 (never a number without its unit in view): a short value as drawn, each number joined to the unit word
 * right after it by a no-break space ("4 mg in 250 mL = 16 mcg/mL"), so a wrapped line never leaves "16" at one line's
 * end and "mcg/mL" on the next. A colon, a bracket, a sign or another number after the space is left as it is. Display
 * only: the string calculateTool returned is unchanged everywhere else (notes, accessibility labels).
 */
export const NO_BREAK_SPACE = "\u00a0";
export const keepUnits = (value: string): string =>
  value.replace(/(\d%?) (?=[^\s\d(=+×÷:–-])/g, `$1${NO_BREAK_SPACE}`);

/**
 * U4.6 fix 8 (hierarchy): the size (pt) the tray's first value is drawn at, by the wide estimate. The hero: its number
 * at title1 times the font scale, shrunk to fit its line as iOS adjustsFontSizeToFit does (never below FIT_MIN_SCALE)
 * when it is put on one line. The lead row: its value at body times its trayValueCap (else the font scale), shrunk the
 * same way. The estimate errs wide, so this errs small: a row capped under it (capUnder) is never drawn larger.
 */
export function trayTopSize(
  value: string,
  hero: boolean,
  room: number,
  fontScale: number,
): number {
  if (hero)
    return (
      typeScale.title1.size * fontScale * shrinkToFit(heroPieces(value, fontScale), room)
    );
  const scale = trayValueCap(value, room, fontScale) ?? fontScale;
  const size = typeScale.body.size * scale;
  return size * shrinkToFit([{ text: value, size }], room);
}

/** The share iOS shrinks a one-line value to (by the estimate); 1 when it wraps at its full size instead. */
function shrinkToFit(pieces: FitPiece[], room: number): number {
  if (!fitsOneLine(pieces, room)) return 1;
  const width = pieces.reduce((w, p) => w + textWidthEstimate(p.text, p.size), 0);
  return width > 0
    ? Math.max(FIT_MIN_SCALE, Math.min(1, (room * FIT_ROOM_SHARE) / width))
    : 1;
}

/**
 * U4.6 fix 8 (hierarchy): the Dynamic Type cap that keeps a text of `base` pt at or under `top` pt (the tray's first
 * value, trayTopSize), and under its own cap `own`; never below 1 (the default size is never shrunk). In the tray at
 * accessibility sizes every other value, every label and the source line take it, so no row outranks the answer.
 */
export const capUnder = (top: number, base: number, own: number): number =>
  Math.max(1, Math.min(own, Math.floor((top / base) * 100) / 100));

export function trayValueCap(
  value: string,
  room: number,
  fontScale: number,
): number | undefined {
  if (room <= 0) return undefined;
  const [before, number, unit] = heroParts(value);
  if (before || !number || !unit.trim() || /\d/.test(unit)) return undefined;
  const width = textWidthEstimate(`${number}${unit}`, typeScale.body.size);
  const cap = Math.floor(((room * FIT_ROOM_SHARE) / width) * 100) / 100;
  return cap < fontScale ? Math.max(1, cap) : undefined;
}

/**
 * S-207 (hierarchy): at accessibility sizes, the most of the answer's drawn size any other text in the tray may take, so
 * local-max's "By weight 450 mg" is plainly smaller than the 300 mg that binds. A tool with no known answer (body, qtc:
 * neither in HERO_TOOLS nor ANSWER_ROW) lists equals, so there no row is ranked under another (1, as before).
 */
export const TRAY_ROW_SHARE = 0.75;
export const trayRowShare = (toolId: string): number =>
  HERO_TOOLS.includes(toolId) || toolId in ANSWER_ROW ? TRAY_ROW_SHARE : 1;

/** S-207: the height (pt) of the "More below" line at the tray's foot; a row is read in the rest of the tray's cap. */
export const TRAY_MORE_LINE = 28;

/**
 * S-207: a tray value at accessibility sizes, its ratios held on one line by no-break spaces ("1 : 2", never "1 :" and
 * then "2"). Display only, apart from keepUnits, which leaves a ratio as it is.
 */
export const keepRatios = (value: string): string =>
  value.replace(/(\d) : (?=\d)/g, `$1${NO_BREAK_SPACE}:${NO_BREAK_SPACE}`);

/** The lines a text wraps to between its words (a no-break space holds), by the wide estimate, so rarely too few. */
function wrappedLines(text: string, size: number, room: number): number {
  let lines = 1;
  let used = 0;
  for (const word of text.split(" ")) {
    const width = textWidthEstimate(word, size);
    const next = used ? used + textWidthEstimate(" ", size) + width : width;
    if (used && next > room) lines++;
    used = used && next <= room ? next : width;
  }
  return lines;
}

/**
 * S-207 (accessibility): the largest text scale, up to `own`, at which a tray row, its label over every line of its value,
 * is no taller than the tray's `view` (pt), so the whole row (both ends of a range, the unit) can be scrolled into view
 * at once. Never below 1; `own` until the room is measured. The label is counted at the label role's cap (x2).
 */
export function trayFitCap(row: ToolRow, hero: boolean, room: number, view: number, own: number): number {
  if (room <= 0) return own;
  const { caption, body, title1, title3 } = typeScale;
  const forValue = view - wrappedLines(row.label, caption.size * 2, room) * caption.line * 2;
  const height = (scale: number): number => {
    if (!hero) return wrappedLines(keepUnits(keepRatios(row.value)), body.size * scale, room) * body.line * scale;
    // The hero's number and unit take one line, 38 pt at 1x (the smaller unit on the same baseline adds 4 to title1's
    // line); words after them sit beside it or wrap under it.
    const rest = heroParts(row.value)[3].trim();
    const line = heroPieces(row.value, scale).reduce((w, p) => w + textWidthEstimate(p.text, p.size), 0);
    const beside = !rest || line + 8 + textWidthEstimate(rest, title3.size * scale) <= room;
    return (38 + (beside ? 0 : wrappedLines(rest, title3.size * scale, room) * title1.line)) * scale;
  };
  let scale = own;
  while (scale > 1 && height(scale) > forValue) scale -= 0.02;
  return Math.max(1, Math.floor(scale * 100) / 100);
}
