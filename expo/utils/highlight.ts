import { AX1 } from "../constants/theme";

/**
 * M-10: split text so doses, rates and other numbers with units can be shown in bold colour. Pure; the screen decides
 * how a highlighted part looks. S-008 (03 §5 rule 3): durations (6 hours, 3 days), angles (30°), French sizes and
 * lengths are numbers a resident scans for too, so they are marked with their unit as well.
 */
const UNIT =
  "(?:mcg\\/mL|µg\\/mL|mg\\/mL|units?\\/mL|mEq\\/L|mmol\\/L|mg\\/dL|beats\\/min|µg\\/kg|mg\\/kg\\/h|mcg\\/kg\\/min|mcg\\/kg\\/h|ng\\/kg\\/min|mcg\\/kg|mg\\/kg|mcg\\/min|mg\\/min|mg\\/h|units?\\/min|units?\\/h|U\\/L|mL\\/kg\\/h|mL\\/kg\\/min|mL\\/kg|mL\\/h|mL\\/min|L\\/min\\/m²|L\\/min|mOsm\\/L|mEq|mg|mcg|µg|g|mL|L|units?|U|gauge|G|Fr|%|hours?|hrs?|days?|weeks?|months?|years?|minutes?|seconds?|h|min|s|°C|°F|°|mm Hg|mm|cm H₂O|cm|kg|inch(?:es)?|feet|MAC|N|J|breaths)";
const NUMBER = "\\d+(?:[.,]\\d+)?";
const RANGE = `${NUMBER}(?:\\s?(?:–|-|to)\\s?${NUMBER})?`;
/**
 * S-368: the second number of a range whose first is written against a letter ("q5–10min", "x24–48h") is not marked on
 * its own: it drew "q5–" small and "10" large. Such an interval stays plain, as "q6h" does.
 */
const HALF_RANGE = "(?<![A-Za-z]\\d+(?:[.,]\\d+)?\\s?[–-]\\s?)";
const DOSE = new RegExp(`(?<![\\w.])${HALF_RANGE}${RANGE}\\s?${UNIT}(?![\\w])`, "g");

/** `amount`: a marked part that is an amount of drug, not an age, a weight, a time or a lab value (S-148). */
export type Part = { text: string; strong: boolean; amount?: boolean };

/** S-148: a mass, a volume, units or an inhaled agent's percent or MAC, alone or per kg, minute, hour or mL. */
const AMOUNT = new RegExp(`^${RANGE}\\s?(?:mcg|µg|ng|mg|g|mL|L|units?|U|mEq|mmol|%|MAC)(?:\\/(?:kg|min|h|mL))*$`);
/** A percent or a MAC, which is an amount only in a dose (`doseText`): elsewhere it is a share, a rate of events or a depth. */
const INHALED = /(?:%|MAC)$/;
/** An amount after ">" or "≥" is a threshold; after "≤" it is a dose's ceiling, and so is a mass after "<" ("< 6 mg"). */
const isThreshold = (token: string, before: string) =>
  /[>≥]\s*$/.test(before) || (/<\s*$/.test(before) && !/\d\s?(?:mcg|µg|ng|mg|g)$/.test(token));
/** A gas flow, a creatinine clearance, a blood level or a count of red cell units: a drug's unit, but no amount of drug. */
const isOther = (token: string, before: string, after: string) =>
  /(?<!m)L\/min$/.test(token) ||
  (/mL\/min$/.test(token) && /\bclearance[^.;]*$/i.test(before)) ||
  (/\/mL$/.test(token) && /\b(?:levels? of|below|above|at) $/.test(before)) ||
  /^(?:\/d?L\b| (?:pRBC|red cells)\b)/.test(after);
const isAmount = (token: string, before: string, after: string, doseText: boolean) =>
  AMOUNT.test(token) && (doseText || !INHALED.test(token)) && !isThreshold(token, before) && !isOther(token, before, after);

/**
 * S-332: the amounts right before a dose that share its unit: "2, 4 and " before "16 mg/kg", "20, 40, " before "80 mg".
 * Two amounts need "and" or "or" between them ("In 2017, 4 mg" is no list) and no word before them that makes the first
 * one an age, a count or a limit ("7.3% at 25 and 5.2% at 70"); a ratio ("1:200,000 or 0.5%") is none.
 */
const LIST_BEFORE = new RegExp(
  `(?<![\\w.:,/–-])(?!(?:19|20)\\d\\d\\b)(?:(?<!\\b(?:at|under|over|above|below|age|of|Miller) )${RANGE},? (?:and|or) |${RANGE}(?:, ${RANGE})+,? (?:(?:and|or) )?)$`,
);
const IN_LIST = new RegExp(RANGE, "g");

/** The text before a dose, its shared-unit amounts marked like the dose: only the last, largest one used to stand out. */
function pushBefore(out: Part[], text: string, amount: boolean): void {
  const list = LIST_BEFORE.exec(text);
  let last = 0;
  if (list)
    for (const m of text.slice(list.index).matchAll(IN_LIST)) {
      const at = list.index + m.index;
      if (at > last) out.push({ text: text.slice(last, at), strong: false });
      out.push({ text: m[0], strong: true, amount });
      last = at + m[0].length;
    }
  if (last < text.length) out.push({ text: text.slice(last), strong: false });
}

/** `doseText`: the text is a dose (a dose line, a pediatric dose), where an inhaled agent's percent or MAC is an amount too. */
export function highlightParts(text: string, doseText = false): Part[] {
  const out: Part[] = [];
  let last = 0;
  DOSE.lastIndex = 0;
  for (let m = DOSE.exec(text); m; m = DOSE.exec(text)) {
    const end = m.index + m[0].length;
    const amount = isAmount(m[0], text.slice(0, m.index), text.slice(end), doseText);
    if (m.index > last) pushBefore(out, text.slice(last, m.index), amount);
    out.push({ text: m[0], strong: true, amount });
    last = end;
  }
  if (last < text.length) out.push({ text: text.slice(last), strong: false });
  return out;
}

export type DosePart = { text: string; kind: "hero" | "numeral" | "plain" };
const RANGE_AT_START = new RegExp(`^${RANGE}`);
/** U1.6c: a dose unit, optionally per kg, minute, hour or mL, right after a number range ("mg/kg", "mcg/min", "U"). */
const DOSE_UNIT_NEXT = /^\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)(?:\/(?:kg|min|hr|h|mL))?(?!\w)/;
/** S-332: the rest of a list of amounts, up to the one the unit follows (", 4 and 16" after "2"). */
const LIST_REST = new RegExp(`^(?:(?:,? (?:and|or) |, )${RANGE})+`);
/** S-671: "(100 mcg each)" is the strength of one puff, not a dose. */
const EACH_NEXT = /^ each\b/;
/** U1.6c: a range right after a comparison sign is a threshold ("≥ 50 kg", "< 2 years"), never the dose. */
const COMPARISON_BEFORE = /[≥≤<>]\s*$/;
/**
 * C1.3 (S-123): a range right after a written ceiling ("no more than 300 mg", "max 4 mg", "maximum 1 g", "up to 2 mg")
 * is a limit, never the hero, as after a comparison sign (clinical display contract 2: a ceiling is never the hero).
 */
const WRITTEN_CEILING_BEFORE = /\b(?:no more than|max(?:imum)?\.?|up to)\s*$/i;
/**
 * C1.3 (S-123): a count of puffs, tablets or drops whose strength follows in brackets ("4 puffs (100 mcg each)") is
 * the dose: the count is the hero and its counted word the unit. The strength stays a numeral (EACH_NEXT).
 */
const COUNTED = new RegExp(
  `(?<![\\w.,/–-])(${RANGE})( (?:puffs?|tablets?|drops?))(?= \\(${RANGE}\\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol) each\\))`,
);
/**
 * C1.3 (S-123): a range in brackets that open after a written ceiling ("no more than 300 mg PO in most opioid-naive
 * patients (100–300 mg over 65 years)") is the ceiling's own band for a group, a limit too: neither the hero nor the
 * chip. A line that is a ceiling and its band draws no hero and no chip; every amount stays a numeral where it is.
 */
const CEILING_BRACKET_BEFORE = /\b(?:no more than|max(?:imum)?\.?|up to)\s[^()]*\([^()]*$/i;
/** S-861: a written ceiling and what follows it, from the last one in the text ("up to 8 mEq/h peripherally, "). */
const LAST_CEILING = /^.*\b(?:no more than|max(?:imum)?\.?|up to)\s+/is;
/** S-861: text ending where the next amount of a list would stand: after a comma, "and" or "or" and nothing else. */
const LIST_JOINT = /(?:,\s+(?:(?:and|or)\s+)?|\s(?:and|or)\s+)$/;
/**
 * S-861: a ceiling's list starts with an amount of drug: numbers that share a dose unit, or that share one still to come
 * ("2, 4 or " before "8 mg"), or a count of puffs, tablets or drops.
 */
const AMOUNT_AT_START = new RegExp(
  `^${RANGE}(?:(?:,? (?:and|or) |, )${RANGE})*(?:\\s?(?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)(?!\\w)| (?:puffs?|tablets?|drops?)\\b|${LIST_JOINT.source})`,
);
/**
 * S-861: whether a range is a later amount of a list that a written ceiling opened: in "up to 8 mEq/h peripherally,
 * 10–20 mEq/h centrally" the ceiling governs both, so neither is the dose. The list runs while each part, from comma to
 * comma, starts with an amount, and the range follows a comma, "and" or "or" directly. A semicolon, a colon, a line's or
 * a sentence's end, a closed bracket or another word first ("then 1 mg", "usual 0.5 mg") ends it, and so does a ceiling
 * that is no amount of drug ("up to 3 times, 2 mg", "up to 50 kg, 2 mg").
 */
function inCeilingList(before: string): boolean {
  const opened = LAST_CEILING.exec(before)?.[0].length;
  if (!opened || !LIST_JOINT.test(before)) return false;
  const list = before.slice(opened).replace(/\s?\([^()]*\)/g, "");
  if (/[;:()\n]|\.\s/.test(list) || !AMOUNT_AT_START.test(list)) return false;
  return list
    .replace(LIST_JOINT, "")
    .split(/,\s+(?:(?:and|or)\s+)?/)
    .every((part) => /^\d/.test(part));
}
/** Whether the text before a range makes it a limit or a threshold rather than a dose. */
const isLimit = (before: string) =>
  COMPARISON_BEFORE.test(before) || WRITTEN_CEILING_BEFORE.test(before) || CEILING_BRACKET_BEFORE.test(before) || inCeilingList(before);

/**
 * U1.6b (rule 3): a dose string drawn as type, kept as one flowing line. The hero is the first number range that is a
 * dose: followed by a dose unit (mcg, µg, mg, g, mL, unit(s), U, mEq or mmol, optionally /kg, /min, /h, /hr or /mL) and
 * not after a comparison sign (U1.6c: "≥ 50 kg" is a threshold, so acetaminophen's hero is "1000", and an inhaled
 * agent's MAC percentage is not a dose, so its line has no hero). Every other amount on the string ("100–200" for
 * maintenance, "max 4 mg") is a smaller tabular numeral, so a string with several doses still has at most one focal
 * number; a weight, an age or a time is running text (S-148). Units, routes, words ("approximately") and the separators
 * between doses stay plain
 * running text. Pure, and the parts join back to the text unchanged (D-12: style only; no semicolon or word is moved or
 * dropped).
 */
export function doseLineParts(text: string): DosePart[] {
  const out: DosePart[] = [];
  let hero = false;
  let offset = 0;
  for (const p of highlightParts(text, true)) {
    const range = p.amount ? RANGE_AT_START.exec(p.text) : null;
    if (!range) {
      // S-123: the first dose of a line may be a count ("4 puffs (100 mcg each)"); the words rejoin to the text.
      const counted = hero || p.strong ? null : COUNTED.exec(text.slice(offset));
      if (counted && counted.index + counted[0].length <= p.text.length && !isLimit(text.slice(0, offset + counted.index))) {
        if (counted.index > 0) out.push({ text: p.text.slice(0, counted.index), kind: "plain" });
        out.push({ text: counted[1], kind: "hero" });
        out.push({ text: counted[2], kind: "plain" });
        const rest = p.text.slice(counted.index + counted[0].length);
        if (rest) out.push({ text: rest, kind: "plain" });
        hero = true;
      } else out.push({ text: p.text, kind: "plain" });
      offset += p.text.length;
      continue;
    }
    const isDose =
      DOSE_UNIT_NEXT.test(
        // S-332: a bare amount was marked because it shares the unit after its list.
        p.text === range[0]
          ? text.slice(offset + range[0].length).replace(LIST_REST, "")
          : text.slice(offset + range[0].length),
      ) &&
      !isLimit(text.slice(0, offset)) &&
      !EACH_NEXT.test(text.slice(offset + p.text.length));
    const isHero: boolean = !hero && isDose;
    out.push({ text: range[0], kind: isHero ? "hero" : "numeral" });
    hero = hero || isHero;
    if (p.text.length > range[0].length) out.push({ text: p.text.slice(range[0].length), kind: "plain" });
    offset += p.text.length;
  }
  return out;
}

/**
 * U1.6b: a number range drawn so a line never breaks inside it ("100–" / "200" was the fault on the propofol line): a
 * word joiner (U+2060) on each side of the dash and a no-break space (U+00A0) for a space ("2 to 4"). Both are
 * invisible and screen readers skip them; only the rendering changes, never the stored dose text (D-12). S-340: a
 * ratio's colon ("1:200,000") is held the same way.
 */
export function unbreakable(range: string): string {
  return range.replace(/ /g, "\u00A0").replace(/[:–-]/g, "\u2060$&\u2060");
}

/** S-340: a held range or ratio too long for its line may break after its dash or its colon, never between digits. */
const openRange = (held: string) => held.replace(/[:–-]\u2060?/g, "$&\u200B");

/**
 * U2.8c, S-335: a comparison or approximation sign and its space right before a number, with a unit or without one
 * ("< 50 kg", "≥ 1", "~ 2 mg"), or at the end of the text, where a dose token or a chip follows.
 */
const SIGN_BEFORE = /([≤≥<>~±≈]) (?=[−-]?\d|$)/g;

/** S-335: text drawn so that a line never ends in a comparison sign apart from its number. */
export function keepSigns(text: string): string {
  return text.replace(SIGN_BEFORE, "$1\u00A0");
}

/**
 * s5-a: the room one dose token has: a line's width and the drawn sizes of the number and of its unit (16 when not
 * given), in points, and the text scale. S-350: `column` is the real column where a page's is narrower than `line` (a
 * v1.0.0 crisis step); only there may a dose leave its unit below AX1. S-830: `numberWeight` is the weight the number
 * is drawn in (600, the numeral role, when not given; 700 for a drug page's hero), `face` its numeral face (system
 * when not given) and `boldText` the phone's Bold Text setting; they choose the measured digit width.
 */
export type DoseRoom = {
  line: number;
  numberSize: number;
  unitSize?: number;
  scale: number;
  column?: number;
  numberWeight?: DigitWeight;
  face?: DigitFace;
  boldText?: boolean;
  /**
   * S-830: the weight the running text round the number is drawn in, where it is not regular: a bold or semibold plain
   * line (components/ui/Txt.tsx PairTxt) and a card's title (features/DrugDetail.tsx NoteTitle). A ratio or a range in
   * such a line ("1:200,000") and a unit are then measured in that weight, not as regular text.
   */
  textWeight?: DigitWeight;
  /**
   * C1.3 (T-C1.3): the width the text was really laid out in, read back from the phone (components/ui/Txt.tsx
   * useMeasuredRoom), at accessibility sizes only. Where it is known it is the line: `line` is the narrowest column
   * any page has, so a dose that fits its own, wider column was parted from its unit for nothing.
   */
  measured?: number;
  /**
   * C1.3: a crisis screen's room (components/ui/Txt.tsx useDoseRoom sets it from the screen's own route). Every width
   * is then the estimate before S-830 (EARLIER_EM), whatever the weight, the face or Bold Text, and no measured width
   * is the line: a crisis dose leaves its unit exactly where it did before this unit, at every text size.
   */
  earlier?: boolean;
};

/** The width a dose has at the largest text sizes: the measured column where the page has read it back, else `line`. */
const lineOf = (room: DoseRoom) => (room.scale >= AX1 && room.measured && !room.earlier ? room.measured : room.line);

export type DigitFace = "system" | "rounded";
export type DigitWeight = "400" | "600" | "700";
/**
 * S-830 (spike S6, tests/fixtures/digit-widths-s6.md, iOS 26.2 and 27.2): the advance of a tabular digit in ems, per face and
 * weight, as [Bold Text off, Bold Text on]. Each is the largest of the four sizes measured (17, 22, 34 and 61 pt; the
 * 17 pt value for the rounded face, the 34 pt one for the system face), so an estimate errs wide.
 */
export const DIGIT_EM: Record<DigitFace, Record<DigitWeight, readonly [number, number]>> = {
  system: { "400": [0.616, 0.643], "600": [0.643, 0.681], "700": [0.658, 0.701] },
  rounded: { "400": [0.626, 0.653], "600": [0.653, 0.691], "700": [0.669, 0.711] },
};
/**
 * S-830 (S6): marks in ems, measured at weight 700 and 17 pt (the widest weight, so it serves every weight). `bold` is
 * the system face with Bold Text on where S6 gives it (the percent sign and the en dash); the rounded face was not
 * measured with Bold Text for marks, so it takes the system's, the wider.
 */
export const MARK_EM: Record<DigitFace, { point: number; slash: number; dash: number; percent: number }> & {
  bold: { dash: number; percent: number };
} = {
  system: { point: 0.322, slash: 0.309, dash: 0.602, percent: 1.01 },
  rounded: { point: 0.3, slash: 0.404, dash: 0.522, percent: 0.906 },
  bold: { dash: 0.646, percent: 1.121 },
};
/**
 * The estimate before S-830, in ems: no measured width ever lowers it, so a token that opened still opens. A crisis
 * screen's room (DoseRoom.earlier) is measured in these widths alone, a digit at 0.62 in every weight: where a crisis
 * dose breaks moves in C9, under that unit's rendered pins, and not before.
 */
export const EARLIER_EM = { digit: 0.62, thin: 0.3, wide: 0.9, letter: 0.57, other: 0.62 };
type Draw = { face?: DigitFace; weight?: DigitWeight; boldText?: boolean; earlier?: boolean };
/** How a room's number is drawn, and how its unit and the running text are (regular unless the room says, the system face). */
const numberDraw = (room: DoseRoom): Draw =>
  room.earlier ? { earlier: true } : { face: room.face, weight: room.numberWeight ?? "600", boldText: room.boldText };
const textDraw = (room: DoseRoom): Draw => (room.earlier ? { earlier: true } : { weight: room.textWeight ?? "400", boldText: room.boldText });

/** One character's width in ems as it was estimated before S-830: the same for every weight, face and Bold Text setting. */
const earlierEm = (c: string): number =>
  /[%mMW]/.test(c) ? EARLIER_EM.wide : /[\s.,:;/()[\]fijlrtI]/.test(c) ? EARLIER_EM.thin : /[a-z]/.test(c) ? EARLIER_EM.letter : EARLIER_EM.other;

/** S-830: one character's width in ems for a face, a weight and the Bold Text setting. Exported for its test. */
export function charEm(c: string, { face = "system", weight = "600", boldText = false, earlier = false }: Draw = {}): number {
  if (earlier) return earlierEm(c);
  const wider = (earlier: number, measured: number) => Math.max(earlier, measured);
  if (/\d/.test(c)) return wider(EARLIER_EM.digit, DIGIT_EM[face][weight][boldText ? 1 : 0]);
  // S6 measured the marks at weight 700 only. A number (600 or 700) takes them; regular running text keeps the earlier
  // estimate, which no measurement of that weight contradicts.
  const marks = weight !== "400";
  if (c === "%") return marks ? wider(EARLIER_EM.wide, boldText ? MARK_EM.bold.percent : MARK_EM[face].percent) : EARLIER_EM.wide;
  if (/[mMW]/.test(c)) return EARLIER_EM.wide;
  if (c === "/") return marks ? wider(EARLIER_EM.thin, MARK_EM[face].slash) : EARLIER_EM.thin;
  if (/[.,:;]/.test(c)) return marks ? wider(EARLIER_EM.thin, MARK_EM[face].point) : EARLIER_EM.thin;
  if (/[–—-]/.test(c)) return marks ? wider(EARLIER_EM.other, boldText ? MARK_EM.bold.dash : MARK_EM[face].dash) : EARLIER_EM.other;
  if (/[\s()[\]fijlrtI]/.test(c)) return EARLIER_EM.thin;
  return /[a-z]/.test(c) ? EARLIER_EM.letter : EARLIER_EM.other;
}

/**
 * Estimated from SF, in ems: "m" about 0.9, most small letters 0.57, a space and a thin letter 0.3 (S-340: at 0.6 for
 * all, "1:200,000" was taken as too long for lines that hold it). S-830: a digit, a slash, a point, a dash and "%" take
 * the width measured on a phone for the face and weight they are drawn in (charEm); the earlier 0.62 em per digit was
 * under the numeral role's 0.643.
 */
export const drawnWidth = (text: string, size: number, scale: number, draw?: Draw) => {
  let em = 0;
  for (const c of text.replace(/[\u200B\u2060]/g, "")) em += charEm(c, draw);
  return em * size * scale;
};

/**
 * S-340: what no line can part from a number: a bracket or a sign before it, and what follows it up to a break. A line
 * breaks after a dash but not after a slash (measured in Chromium), so the "5/" of "5/8–1 inch" counts.
 */
type Stuck = { before: string; after: string };
const STUCK_BEFORE = /(?:[^\s–—-]*[≤≥<>~±≈]\s)?[^\s–—-]*$/;
const STUCK_AFTER = /^[^\s–—-]*[–—-]?/;
const stuckTo = (text: string, start: number, end: number): Stuck => ({
  before: STUCK_BEFORE.exec(text.slice(0, start))?.[0] ?? "",
  after: STUCK_AFTER.exec(text.slice(end))?.[0] ?? "",
});

/**
 * S-340: a unit that goes on after the marked token ("mL/kg" then "/%TBSA") and is too long for a line as a whole opens
 * after the slash between them, so only that slash counts for the token ("mL/kg/%TBS" / "A" was the fault at 320 pt).
 */
const goesOn = (unit: string, after: string, room?: DoseRoom) =>
  !!room && room.scale >= AX1 && /^\/./.test(after) && drawnWidth(unit.trim() + after, room.unitSize ?? 16, room.scale, textDraw(room)) > lineOf(room);
const openTail = (unit: string, stuck: Stuck | undefined, room?: DoseRoom): Stuck | undefined =>
  stuck && goesOn(unit, stuck.after, room) ? { ...stuck, after: "/" } : stuck;

/** S-340: a ratio or a range in running text ("1:200,000", "10–40", "4-2-1"), with a "/1000" written against it. */
const PAIR = /\d[\d.,]*(?:[:–/-]\d[\d.,]*)+/g;

/** C1.3: whether a plain line holds a number with a unit ("Cefazolin 2 g IV"), which Txt holds together at the largest sizes. */
export const hasDose = (text: string) => text.search(DOSE) >= 0;

/** S-340: whether a plain line holds a ratio or a range, so components/ui/Txt.tsx draws it for the text size. */
export const hasPair = (text: string) => text.search(PAIR) >= 0;

/**
 * S-335, S-340: the running text from `start` to `end` of a line, as drawn. A sign holds to its number at every size.
 * From AX1 up a ratio or a range is held whole too, or opened after its colon or dash when it is too long for a line:
 * a line that cannot hold it was cut anywhere ("1:200,00" / "0").
 */
function plainAsDrawn(line: string, start: number, end: number, room?: DoseRoom): string {
  const text = line.slice(start, end);
  if (!room || room.scale < AX1) return keepSigns(text);
  return keepSigns(text).replace(PAIR, (pair, at: number) => {
    const { before, after } = stuckTo(line, start + at, start + at + pair.length);
    const width = drawnWidth(before + pair + after, room.unitSize ?? 16, room.scale, textDraw(room));
    return width > lineOf(room) ? openRange(unbreakable(pair)) : unbreakable(pair);
  });
}

/**
 * s5-a (U5.1): from AX1 up, a dose token too long for a line of its own breaks before its unit ("25–75" /
 * "mcg/kg/min") and, when the number alone is too long, after its dash. When the unit alone is too long it may also break
 * after its slashes ("mcg/kg/" / "min"), never inside "mcg", "kg" or "min": held together, "25–75 mcg/kg/min" read
 * "25–75 mc" / "g/kg/min", then "mcg/kg/mi" / "n". A zero-width space marks each place; a token that fits is unchanged,
 * and so is every token below AX1. Widths are estimates (drawnWidth). S-340: `stuck` is what no line can part from the
 * token ("(10–40%)" with its brackets), so it counts in the width; "(10–40%)" read "(10–4" / "0%)".
 * S-350: below AX1 a token too long for a given `column` keeps its plain space ("0.02–0.1 mcg/kg/mi" / "n" at 320 pt).
 */
export function openTooLong(value: string, unit: string, room?: DoseRoom, stuck?: Stuck): { value: string; unit: string } {
  if (!room || (room.scale < AX1 && !room.column)) return { value, unit };
  const size = room.unitSize ?? 16;
  const number = drawnWidth(stuck?.before ?? "", size, room.scale, textDraw(room)) + drawnWidth(value, room.numberSize, room.scale, numberDraw(room));
  const perUnit = drawnWidth(unit + (stuck?.after ?? ""), size, room.scale, textDraw(room));
  if (room.scale < AX1) return { value, unit: number + perUnit > room.column! ? unit.replace(/^\u00A0/, " ") : unit };
  // A sign written against its number ("8.5%", "30°") stays on it; such a range opens at its dash.
  const held = !unit || /^[%°]/.test(unit);
  const alone = drawnWidth(unit.replace(/^\u00A0/, "") + (stuck?.after ?? ""), size, room.scale, textDraw(room));
  const slashes = alone > lineOf(room) ? unit.replace(/\//g, "/\u200B") : unit;
  return {
    value: number + (held ? perUnit : 0) > lineOf(room) ? openRange(value) : value,
    unit: unit && !held && number + perUnit > lineOf(room) ? slashes.replace(/^\u00A0?/, "$&\u200B") : unit,
  };
}

/** S-503: a unit drawn on iOS, which may end a line after a slash ("2 mg/" then "kg IV"): a word joiner after each slash
 * holds it, unless openTooLong marked a break there. A dose too wide for its column leaves its number instead and goes to
 * the next line whole; one with nothing to break at keeps its slashes, so it is never cut inside "kg" or "min". */
export function wholeUnit(unit: string, value = "", room?: DoseRoom): string {
  const width = (s: string, size: number, number = false) => drawnWidth(s, size, room!.scale, number ? numberDraw(room!) : textDraw(room!));
  if (room && width(value, room.numberSize, true) + width(unit, room.unitSize ?? 16) > (room.scale >= AX1 && room.measured && !room.earlier ? room.measured : (room.column ?? room.line))) {
    if (!/^\u00A0|\u200B/.test(unit)) return unit;
    unit = unit.replace(/^\u00A0/, " ");
  }
  return unit.replace(/\/(?!\u200B)/g, "/\u2060");
}

/** s5-a: the route after a chip's unit, on a line of its own when number, unit and route together are too long for one
 * ("300 mg" / "PO"; it was cut as "300 mg P" / "O"). `opened` says the unit has already left its number. */
export function openRoute(value: string, unit: string, route: string, room: DoseRoom, opened: boolean): string {
  if (!route || room.scale < AX1) return route;
  const size = room.unitSize ?? 16;
  const all = drawnWidth(value, room.numberSize, room.scale, numberDraw(room)) + drawnWidth(`\u00A0${unit}\u00A0${route}`, size, room.scale, textDraw(room));
  return opened || all > lineOf(room) ? `\u200B${route}` : route;
}

/**
 * S-720: a unit and its route as drawn: where a line may break between them, a plain space, not a no-break one before the
 * mark. At a line's end a plain space takes no room; the other one did, and pushed "mg" off a line that holds "0.2–1 mg".
 * The space between a number and its unit stays as it is, so a number still moves to the next line with its unit.
 */
export const openSpaces = (text: string) => text.replace(/(\S)\u00A0\u200B/g, "$1 ");

/** S-372: a number whole, with what no line can part from it: its sign, its bracket or stop, or a range's dash. */
const WHOLE_NUMBER = /(?:[≤≥<>~±≈] ?)?[([]?\d+(?:[.,]\d+)*[%°]?(?:[–-]|[)\].,;:]*)/g;

/**
 * S-372: at the largest text sizes, the text scale at which a line's longest number still fits ("1,000,000", "200,000" on
 * the narrowest iPhone). No break can hold such a number, and cut in two it reads as another. Undefined when all fit.
 */
export function numberCap(text: string, room: DoseRoom): number | undefined {
  if (room.scale < AX1) return undefined;
  const widest = Math.max(0, ...[...text.matchAll(WHOLE_NUMBER)].map((m) => drawnWidth(m[0], room.numberSize, 1, numberDraw(room))));
  return widest * room.scale > lineOf(room) ? Math.floor((lineOf(room) / widest) * 100) / 100 : undefined;
}

/** A highlighted part as drawn; a marked part also carries its number and its unit apart. */
export type KeptPart = Part & { value?: string; unit?: string };

/**
 * U2.8c (S-080): highlighted parts drawn so a dose token never splits from its unit or its sign. Each marked token goes
 * through unbreakable() (its spaces become no-break spaces, its dashes are held by word joiners), and the text between
 * tokens is drawn by plainAsDrawn (S-335, S-340). Rendering only: with
 * the joiners removed and each no-break space read as a space, the parts join back to the text unchanged (D-12). A
 * marked part also carries its number (`value`) and the unit after it (`unit`, with a "/day" left just outside the
 * token) apart, for the numeral and unit roles.
 */
export function keepTogether(parts: Part[], room?: DoseRoom): KeptPart[] {
  const out: KeptPart[] = [];
  const line = parts.map((p) => p.text).join("");
  let carry = "";
  let opens = false;
  let end = 0;
  parts.forEach((p, i) => {
    const start = end;
    end += p.text.length;
    if (p.strong) {
      // 04 §2.4: the number takes the numeral role and its unit the unit role, so each marked part keeps the two apart.
      // A "per" the highlighter leaves outside the token ("120 mg" then "/day") belongs to the unit.
      const range = RANGE_AT_START.exec(p.text)?.[0] ?? p.text;
      const next = parts[i + 1];
      carry = next && !next.strong ? (/^(?:\/[a-z]+)+/i.exec(next.text)?.[0] ?? "") : "";
      const stuck = room && (room.scale >= AX1 || room.column) ? stuckTo(line, start, end + carry.length) : undefined;
      // Two amounts written as one ("1 g/250 mL") part at their slash when too long (below), so each counts alone.
      if (stuck && i > 1 && parts[i - 1].text === "/") stuck.before = "";
      if (stuck && next?.text === "/" && parts[i + 2]) stuck.after = "/";
      const own = p.text.slice(range.length).replace(/^ /, "\u00A0") + carry;
      opens = !!stuck && goesOn(own, stuck.after, room);
      const { value, unit } = openTooLong(unbreakable(range), own, room, openTail(own, stuck, room));
      out.push({ text: value + unit, strong: true, amount: p.amount, value, unit });
      return;
    }
    const text = plainAsDrawn(line, start + carry.length, end, room).replace(/^\/(?=.)/, opens ? "/\u200B" : "/");
    carry = "";
    opens = false;
    if (!text) return;
    const next = parts[i + 1];
    if (text === "/" && next?.strong && room && room.scale >= AX1) {
      // s5-a (U5.1): two amounts written as one ("1 g/250 mL") hold together as each token does, so where the pair is too
      // long for a line, its brackets counted (S-340: "(1 mg/3 L)"), it breaks after the slash between them; it was cut
      // inside its last unit ("1 g/250 m" / "L").
      const first = parts[i - 1]?.text ?? "";
      const { before, after } = stuckTo(line, start - first.length, end + next.text.length);
      const pair = drawnWidth(before + first + text + next.text + after, room.numberSize, room.scale, numberDraw(room));
      out.push({ text: pair > lineOf(room) ? "/\u200B" : text, strong: false });
    } else out.push({ text, strong: false });
  });
  return out;
}

/**
 * s5-a (U5.1): a plain line of text that may hold a dose (a "Gas follows: 200 mcg/kg/min for rate" title), its dose
 * tokens drawn as keepTogether draws them from AX1 up. Below AX1 it is the text itself, its signs held (S-335).
 */
export function openDoses(text: string, room: DoseRoom): string {
  if (room.scale < AX1) return keepSigns(text);
  return keepTogether(highlightParts(text), room).map((p) => p.text).join("");
}

/**
 * s5-a: what the phone speaks for a line whose doses were opened: the line as written, so the break marks change nothing a
 * screen reader says. S-340: the same for a line whose ratios or ranges are held at the largest text sizes only.
 * Undefined when the line is drawn as at the standard sizes (the drawn text is then spoken, as before).
 */
export function spokenIfOpened(text: string, room: DoseRoom): string | undefined {
  if (room.scale < AX1) return undefined;
  return openDoses(text, room) === keepTogether(highlightParts(text)).map((p) => p.text).join("") ? undefined : text;
}

/** U2.8c: a dose unit with every "per" segment it has ("mcg/kg/min", "mg/hr"), right after a number range. */
const FULL_DOSE_UNIT = /^ ?((?:mcg|µg|mg|g|mL|units?|U|mEq|mmol)(?:\/(?:kg|min|hr|h|mL))*)(?![\w/])/;
/** U2.8c: a route of giving a drug, as dose strings write it. "IV/IM" is two routes, so it stays text after the chip. */
const ROUTE_WORD =
  "IV|IM|PO|SC|SQ|SL|IO|PR|MDI|Neb|[Oo]ral(?:ly)?|[Ss]ublingual(?:ly)?|[Ii]ntranasal(?:ly)?|[Ii]ntrathecal|[Ee]pidural|[Ss]ubcutaneous(?:ly)?|[Ii]nhaled|[Rr]ectal(?:ly)?|[Tt]ransdermal|[Pp]atch";
/** The route right after a dose's unit: one space, then a route word ending at a space, punctuation or the end. */
const ROUTE_NEXT = new RegExp(`^ (${ROUTE_WORD})(?![\\w/])`);

export type DoseChip = { value: string; unit: string; route: string };

/**
 * U2.8c (S-080, 04 §5.13): the chip of a dose string, "⌈ 2–2.5 mg/kg IV ⌉": its first dose (the range DoseLine would
 * draw as the hero: followed by a dose unit, not after a comparison sign or a written ceiling, S-123), the whole unit, and
 * the route when it is right after the unit, each cut from the text as written (never computed, never reworded). The
 * page draws the chip in place of that span, inside the line (doseChipSpan), so every word around it, a second dose, a
 * second route, a word before the amount ("approximately") or a unit that goes on ("per 100 units heparin"), still shows
 * where the text has it. Null when the line has no dose: a line whose only amounts are ceilings ("no more than 300 mg",
 * S-123, S-861) has none, and an inhaled agent's MAC percentage is not a dose (GAS2-S2-7).
 */
export function doseChip(text: string): DoseChip | null {
  return doseChipSpan(text)?.chip ?? null;
}

/** U2.8c: a chip and the text around the span it was cut from; before + the span + after is the text. */
export type ChipSpan = { chip: DoseChip; before: string; after: string };

/**
 * U2.8c (S-080): the chip of a dose string (doseChip) with the text before and after the span it was cut from, so the
 * page draws the chip in place of that span and the rest of the line runs after it: each amount shows once, and with
 * the span read back ("0.2–0.3 mg/kg IV") the line is the text unchanged (D-12). The span is one contiguous run of
 * amount, unit and route.
 */
export function doseChipSpan(text: string): ChipSpan | null {
  let offset = 0;
  for (const p of highlightParts(text)) {
    // C1.3 (S-123): a count whose strength follows in brackets ("4 puffs (100 mcg each)") is the first dose.
    const counted = p.strong ? null : COUNTED.exec(text.slice(offset));
    if (counted && counted.index + counted[0].length <= p.text.length && !isLimit(text.slice(0, offset + counted.index)))
      return {
        chip: { value: counted[1], unit: counted[2].trimStart(), route: "" },
        before: text.slice(0, offset + counted.index),
        after: text.slice(offset + counted.index + counted[0].length),
      };
    const range = p.strong ? RANGE_AT_START.exec(p.text) : null;
    // S-332: a chip holds one amount, so a line whose first dose is a list has none (it showed the last, largest one).
    if (range && p.text === range[0]) return null;
    if (range) {
      const unit = FULL_DOSE_UNIT.exec(text.slice(offset + range[0].length));
      const before = text.slice(0, offset);
      // C1.3 (S-123): a written ceiling ("no more than", "max", "up to") is skipped, as a sign's is, and so is every
      // later amount of the list it opened (S-861).
      if (unit && !isLimit(before)) {
        const end = offset + range[0].length + unit[0].length;
        const route = ROUTE_NEXT.exec(text.slice(end));
        if (EACH_NEXT.test(text.slice(end))) {
          offset += p.text.length;
          continue;
        }
        return {
          chip: { value: range[0], unit: unit[0].trimStart(), route: route?.[1] ?? "" },
          before,
          after: text.slice(end + (route ? route[0].length : 0)),
        };
      }
    }
    offset += p.text.length;
  }
  return null;
}

/**
 * U2.8c: an amount as a label gives it, with any words before its number ("approximately 1–1.5") apart from the number,
 * so a chip shows the number and the words stay plain text beside it, unchanged.
 */
export function leadAndValue(amount: string): { lead: string; value: string } {
  const m = /^(\D*?)\s*(\d.*)$/.exec(amount);
  return m ? { lead: m[1], value: m[2] } : { lead: "", value: amount };
}

/**
 * S-674, S-718: a number and a unit DOSE does not know: an age, a gestation, a count of puffs or compressions, cmH2O,
 * mmHg. With what is written against each, so its width can be read.
 */
const OTHER_UNIT = /([^ ]*\d) ((?:y|yr|wk|mo|puffs?|compressions|cmH2O|mmHg)\b[^ \d]*)/g;

/**
 * S-148: a weight, an age or a time in a drug page's running text never parts from its unit ("29 days", "15-min"), nor
 * does a range part at its dash (S-674: "≥ 6 y", "q20–30min"). Not at the largest text sizes, where they may not fit one
 * line. S-718: nor where a number and its unit are together too long for the room's line: held, "100–120
 * compressions/min" was cut inside its unit. A unit too long for a line of its own may also break after its slash.
 */
export const keepPlain = (text: string, room?: DoseRoom) =>
  room && room.scale >= AX1
    ? text
    : text
        .replace(DOSE, (m) => unbreakable(m))
        .replace(PAIR, (m) => unbreakable(m))
        .replace(OTHER_UNIT, (pair, number: string, unit: string) => {
          const tooLong = (s: string) => !!room && drawnWidth(s, room.numberSize, room.scale, textDraw(room)) > lineOf(room);
          if (!tooLong(pair)) return `${number}\u00A0${unit}`;
          return `${number} ${tooLong(unit) ? unit.replace(/\//g, "/\u200B") : unit}`;
        })
        .replace(/(\d)-(?=(?:min|hour|day)\b)/g, "$1\u2060-\u2060");

/**
 * U2.8c (S-080): DoseLine's parts drawn so no number splits from its unit or its sign: the space between a numeral and
 * the unit after it ("15 mg") and between a comparison sign and the number after it ("< 50 kg", "≥ 1") become no-break
 * spaces. Kinds and words are unchanged; with each no-break space read as a space the parts join back to the text.
 */
export function keepDoseLine(parts: DosePart[]): DosePart[] {
  return parts.map((p, i) => {
    if (p.kind !== "plain") return p;
    let text = p.text;
    if (i > 0 && parts[i - 1].kind !== "plain") text = text.replace(/^ /, "\u00A0");
    return { ...p, text: keepPlain(keepSigns(text)) };
  });
}

/** A run of a dose line as drawn: a number (hero or numeral), the unit right after it, or plain running text. */
export type DoseRun = { text: string; kind: DosePart["kind"] | "unit" };

/**
 * U2.8c (S-080, 04 §2.4): DoseLine's runs (keepDoseLine over doseLineParts) with each number's unit apart, so the unit
 * takes the unit role (400, muted) as in a body line (Highlighted) and a NumberChip: every unit on a drug page looks the
 * same. The unit is the rest of the marked token after the number, plus a "per" the highlighter leaves just outside it
 * ("120 mg" then "/day"), as keepTogether does. Kinds of numbers are unchanged; with each no-break space read as a
 * space the runs join back to the text (D-12).
 */
export function doseLineRuns(text: string, room?: DoseRoom): DoseRun[] {
  const written = doseLineParts(text);
  const parts = keepDoseLine(written);
  const out: DoseRun[] = [];
  let carry = 0;
  let opens = false;
  let end = 0;
  parts.forEach((p, i) => {
    const start = end;
    // Places in `text`, so counted without the joiners keepDoseLine adds.
    end += written[i].text.length;
    if (p.kind !== "plain") {
      out.push({ ...p });
      return;
    }
    if (i > 0 && parts[i - 1].kind !== "plain") {
      const next = parts[i + 1];
      const per = next && next.kind === "plain" ? (/^(?:\/[a-z]+)+/i.exec(next.text)?.[0] ?? "") : "";
      const number = out[out.length - 1];
      // Only the hero is drawn at the room's number size; every other number takes the numeral role.
      const own = room && number.kind !== "hero" ? { ...room, numberSize: 17, numberWeight: "600" as const } : room;
      const stuck = own && own.scale >= AX1 ? stuckTo(text, start - number.text.length, end + per.length) : undefined;
      opens = !!stuck && goesOn(p.text + per, stuck.after, own);
      const open = openTooLong(number.text, p.text + per, own, openTail(p.text + per, stuck, own));
      number.text = open.value;
      out.push({ text: open.unit, kind: "unit" });
      carry = per.length;
      return;
    }
    const rest = keepPlain(plainAsDrawn(text, start + carry, end, room), room).replace(/^\/(?=.)/, opens ? "/\u200B" : "/");
    carry = 0;
    opens = false;
    if (rest) out.push({ text: rest, kind: "plain" });
  });
  return out;
}
