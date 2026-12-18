/**
 * M-10: split text so doses, rates and other numbers with units can be shown in bold colour. Pure; the screen decides
 * how a highlighted part looks. S-008 (03 §5 rule 3): durations (6 hours, 3 days), angles (30°), French sizes and
 * lengths are numbers a resident scans for too, so they are marked with their unit as well.
 */
const UNIT =
  "(?:mcg\\/mL|µg\\/mL|mg\\/mL|units?\\/mL|mEq\\/L|mmol\\/L|mg\\/dL|beats\\/min|µg\\/kg|mg\\/kg\\/h|mcg\\/kg\\/min|mcg\\/kg\\/h|ng\\/kg\\/min|mcg\\/kg|mg\\/kg|mcg\\/min|mg\\/min|mg\\/h|units?\\/min|units?\\/h|U\\/L|mL\\/kg\\/h|mL\\/kg\\/min|mL\\/kg|mL\\/h|mL\\/min|L\\/min\\/m²|L\\/min|mOsm\\/L|mEq|mg|mcg|µg|g|mL|L|units?|U|gauge|G|Fr|%|hours?|hrs?|days?|weeks?|months?|years?|minutes?|seconds?|h|min|s|°C|°F|°|mm Hg|mm|cm H₂O|cm|kg|inch(?:es)?|feet|MAC|N|J|breaths)";
const NUMBER = "\\d+(?:[.,]\\d+)?";
const RANGE = `${NUMBER}(?:\\s?(?:–|-|to)\\s?${NUMBER})?`;
const DOSE = new RegExp(`(?<![\\w.])${RANGE}\\s?${UNIT}(?![\\w])`, "g");

export type Part = { text: string; strong: boolean };

export function highlightParts(text: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  DOSE.lastIndex = 0;
  for (let m = DOSE.exec(text); m; m = DOSE.exec(text)) {
    if (m.index > last)
      out.push({ text: text.slice(last, m.index), strong: false });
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
      DOSE_UNIT_NEXT.test(text.slice(offset + range[0].length)) && !COMPARISON_BEFORE.test(text.slice(0, offset));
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
