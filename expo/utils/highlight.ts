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
