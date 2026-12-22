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

export type Part = { text: string; strong: boolean };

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
function pushBefore(out: Part[], text: string): void {
  const list = LIST_BEFORE.exec(text);
  let last = 0;
  if (list)
    for (const m of text.slice(list.index).matchAll(IN_LIST)) {
      const at = list.index + m.index;
      if (at > last) out.push({ text: text.slice(last, at), strong: false });
      out.push({ text: m[0], strong: true });
      last = at + m[0].length;
    }
  if (last < text.length) out.push({ text: text.slice(last), strong: false });
}

export function highlightParts(text: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  DOSE.lastIndex = 0;
  for (let m = DOSE.exec(text); m; m = DOSE.exec(text)) {
    if (m.index > last) pushBefore(out, text.slice(last, m.index));
    out.push({ text: m[0], strong: true });
    last = m.index + m[0].length;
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
/** U1.6c: a range right after a comparison sign is a threshold ("≥ 50 kg", "< 2 years"), never the dose. */
const COMPARISON_BEFORE = /[≥≤<>]\s*$/;

/**
 * U1.6b (rule 3): a dose string drawn as type, kept as one flowing line. The hero is the first number range that is a
 * dose: followed by a dose unit (mcg, µg, mg, g, mL, unit(s), U, mEq or mmol, optionally /kg, /min, /h, /hr or /mL) and
 * not after a comparison sign (U1.6c: "≥ 50 kg" is a threshold, so acetaminophen's hero is "1000", and an inhaled
 * agent's MAC percentage is not a dose, so its line has no hero). Every other range on the string ("100–200" for
 * maintenance, "max 4 mg", a weight or age threshold) is a smaller tabular numeral, so a string with several doses still
 * has at most one focal number. Units, routes, words ("approximately") and the separators between doses stay plain
 * running text. Pure, and the parts join back to the text unchanged (D-12: style only; no semicolon or word is moved or
 * dropped).
 */
export function doseLineParts(text: string): DosePart[] {
  const out: DosePart[] = [];
  let hero = false;
  let offset = 0;
  for (const p of highlightParts(text)) {
    const range = p.strong ? RANGE_AT_START.exec(p.text) : null;
    if (!range) {
      out.push({ text: p.text, kind: "plain" });
      offset += p.text.length;
      continue;
    }
    const isDose =
      DOSE_UNIT_NEXT.test(
        // S-332: a bare amount was marked because it shares the unit after its list.
        p.text === range[0]
          ? text.slice(offset + range[0].length).replace(LIST_REST, "")
          : text.slice(offset + range[0].length),
      ) && !COMPARISON_BEFORE.test(text.slice(0, offset));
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
 * invisible and screen readers skip them; only the rendering changes, never the stored dose text (D-12).
 */
export function unbreakable(range: string): string {
  return range.replace(/ /g, "\u00A0").replace(/[–-]/g, "\u2060$&\u2060");
}

/**
 * s5-a: the room one dose token has: a line's width and the drawn sizes of the number and of its unit (16 when not
 * given), in points, and the text scale.
 */
export type DoseRoom = { line: number; numberSize: number; unitSize?: number; scale: number };

const drawnWidth = (text: string, size: number, scale: number) =>
  text.replace(/[\u200B\u2060]/g, "").length * 0.6 * size * scale;

/**
 * s5-a (U5.1): two amounts written as one ("1 g/250 mL") hold together as each token does, so where the pair is too long
 * for a line it breaks after the slash between them; it was cut inside its last unit ("1 g/250 m" / "L").
 */
function openPair(slash: string, before: string, after: string, room?: DoseRoom): string {
  if (!room || room.scale < AX1 || slash !== "/") return slash;
  return drawnWidth(before + slash + after, room.numberSize, room.scale) > room.line ? "/\u200B" : slash;
}

/**
 * s5-a (U5.1): from AX1 up, a dose token too long for a line of its own breaks before its unit ("25–75" /
 * "mcg/kg/min") and, when the number alone is too long, after its dash. When the unit alone is too long it may also break
 * after its slashes ("mcg/kg/" / "min"), never inside "mcg", "kg" or "min": held together, "25–75 mcg/kg/min" read
 * "25–75 mc" / "g/kg/min", then "mcg/kg/mi" / "n". A zero-width space marks each place; a token that fits is unchanged,
 * and so is every token below AX1. Widths are estimated at 0.6 of the size a character (SF digits are about that; units
 * run narrower).
 */
export function openTooLong(value: string, unit: string, room?: DoseRoom): { value: string; unit: string } {
  if (!room || room.scale < AX1) return { value, unit };
  const number = drawnWidth(value, room.numberSize, room.scale);
  const perUnit = drawnWidth(unit, room.unitSize ?? 16, room.scale);
  // A sign written against its number ("8.5%", "30°") stays on it; such a range opens at its dash.
  const held = /^[%°]/.test(unit);
  const alone = drawnWidth(unit.replace(/^\u00A0/, ""), room.unitSize ?? 16, room.scale);
  const slashes = alone > room.line ? unit.replace(/\//g, "/\u200B") : unit;
  return {
    value: number + (held ? perUnit : 0) > room.line ? value.replace(/[–-]\u2060?/g, "$&\u200B") : value,
    unit: unit && !held && number + perUnit > room.line ? slashes.replace(/^\u00A0?/, "$&\u200B") : unit,
  };
}

/** s5-a: the route after a chip's unit, on a line of its own when number, unit and route together are too long for one
 * ("300 mg" / "PO"; it was cut as "300 mg P" / "O"). `opened` says the unit has already left its number. */
export function openRoute(value: string, unit: string, route: string, room: DoseRoom, opened: boolean): string {
  if (!route || room.scale < AX1) return route;
  const size = room.unitSize ?? 16;
  const all = drawnWidth(value, room.numberSize, room.scale) + drawnWidth(`\u00A0${unit}\u00A0${route}`, size, room.scale);
  return opened || all > room.line ? `\u200B${route}` : route;
}

/** U2.8c: a comparison or approximation sign and its space right before a dose token ("< 50 kg", "≤ 3 mg", "~ 2 mg"). */
const SIGN_BEFORE = /([≤≥<>~±]) $/;

/** A highlighted part as drawn; a marked part also carries its number and its unit apart. */
export type KeptPart = Part & { value?: string; unit?: string };

/**
 * U2.8c (S-080): highlighted parts drawn so a dose token never splits from its unit or its sign. Each marked token goes
 * through unbreakable() (its spaces become no-break spaces, its dashes are held by word joiners), and a plain part that
 * ends in a comparison sign and a space, right before a token, ends in a no-break space instead. Rendering only: with
 * the joiners removed and each no-break space read as a space, the parts join back to the text unchanged (D-12). A
 * marked part also carries its number (`value`) and the unit after it (`unit`, with a "/day" left just outside the
 * token) apart, for the numeral and unit roles.
 */
export function keepTogether(parts: Part[], room?: DoseRoom): KeptPart[] {
  const out: KeptPart[] = [];
  let carry = "";
  parts.forEach((p, i) => {
    if (p.strong) {
      // 04 §2.4: the number takes the numeral role and its unit the unit role, so each marked part keeps the two apart.
      // A "per" the highlighter leaves outside the token ("120 mg" then "/day") belongs to the unit.
      const range = RANGE_AT_START.exec(p.text)?.[0] ?? p.text;
      const next = parts[i + 1];
      carry = next && !next.strong ? (/^\/[a-z]+/i.exec(next.text)?.[0] ?? "") : "";
      const { value, unit } = openTooLong(
        unbreakable(range),
        p.text.slice(range.length).replace(/^ /, "\u00A0") + carry,
        room,
      );
      out.push({ text: value + unit, strong: true, value, unit });
      return;
    }
    const text = p.text.slice(carry.length);
    carry = "";
    if (!text) return;
    const next = parts[i + 1];
    out.push({
      text: next?.strong
        ? openPair(text, parts[i - 1]?.text ?? "", next.text, room).replace(SIGN_BEFORE, "$1\u00A0")
        : text,
      strong: false,
    });
  });
  return out;
}

/**
 * s5-a (U5.1): a plain line of text that may hold a dose (a "Gas follows: 200 mcg/kg/min for rate" title), its dose
 * tokens drawn as keepTogether draws them from AX1 up. Below AX1 it is the text itself.
 */
export function openDoses(text: string, room: DoseRoom): string {
  if (room.scale < AX1) return text;
  return keepTogether(highlightParts(text), room).map((p) => p.text).join("");
}

/**
 * s5-a: what the phone speaks for a line whose doses were opened: the line as written, so the break marks change nothing a
 * screen reader says. Undefined when nothing was opened (the drawn text is then spoken, as before).
 */
export function spokenIfOpened(text: string, room: DoseRoom): string | undefined {
  return openDoses(text, room).includes("\u200B") ? text : undefined;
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
 * draw as the hero: followed by a dose unit, not after a comparison sign, and not a "max" ceiling), the whole unit, and
 * the route when it is right after the unit, each cut from the text as written (never computed, never reworded). The
 * page draws the chip in place of that span, inside the line (doseChipSpan), so every word around it, a second dose, a
 * second route, a word before the amount ("approximately", "no more than") or a unit that goes on ("per 100 units
 * heparin"), still shows where the text has it. Null when the line has no dose: an inhaled agent's MAC percentage is not
 * a dose (GAS2-S2-7), so its line has no chip.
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
    const range = p.strong ? RANGE_AT_START.exec(p.text) : null;
    // S-332: a chip holds one amount, so a line whose first dose is a list has none (it showed the last, largest one).
    if (range && p.text === range[0]) return null;
    if (range) {
      const unit = FULL_DOSE_UNIT.exec(text.slice(offset + range[0].length));
      const before = text.slice(0, offset);
      if (unit && !COMPARISON_BEFORE.test(before) && !/\bmax(?:imum)?\.? $/i.test(before)) {
        const end = offset + range[0].length + unit[0].length;
        const route = ROUTE_NEXT.exec(text.slice(end));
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
 * U2.8c (S-080): DoseLine's parts drawn so no number splits from its unit or its sign: the space between a numeral and
 * the unit after it ("15 mg") and between a comparison sign and the numeral after it ("< 50 kg") become no-break
 * spaces. Kinds and words are unchanged; with each no-break space read as a space the parts join back to the text.
 */
export function keepDoseLine(parts: DosePart[]): DosePart[] {
  return parts.map((p, i) => {
    if (p.kind !== "plain") return p;
    let text = p.text;
    if (i > 0 && parts[i - 1].kind !== "plain") text = text.replace(/^ /, "\u00A0");
    if (parts[i + 1] && parts[i + 1].kind !== "plain") text = text.replace(SIGN_BEFORE, "$1\u00A0");
    return { ...p, text };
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
  const parts = keepDoseLine(doseLineParts(text));
  const out: DoseRun[] = [];
  let carry = 0;
  parts.forEach((p, i) => {
    if (p.kind !== "plain") {
      out.push({ ...p });
      return;
    }
    if (i > 0 && parts[i - 1].kind !== "plain") {
      const next = parts[i + 1];
      const per = next && next.kind === "plain" ? (/^\/[a-z]+/i.exec(next.text)?.[0] ?? "") : "";
      const number = out[out.length - 1];
      // Only the hero is drawn at the room's number size; every other number takes the numeral role.
      const own = room && number.kind !== "hero" ? { ...room, numberSize: 17 } : room;
      const open = openTooLong(number.text, p.text + per, own);
      number.text = open.value;
      out.push({ text: open.unit, kind: "unit" });
      carry = per.length;
      return;
    }
    const rest = p.text.slice(carry);
    carry = 0;
    if (rest) out.push({ text: rest, kind: "plain" });
  });
  return out;
}
