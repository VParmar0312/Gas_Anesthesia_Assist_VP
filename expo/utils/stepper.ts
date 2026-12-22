/**
 * B-28 glove mode: the arithmetic behind the −/+ steppers that replace sliders.
 * Values stay on the slider's own grid (minimum + n × step), never drift with floating-point error, and never leave
 * [minimum, maximum], so a stepper and a slider over the same range produce exactly the same set of values.
 */
export function decimalsOf(step: number): number {
  const text = String(step);
  return text.includes(".") ? text.length - text.indexOf(".") - 1 : 0;
}

export function stepValue(
  value: number,
  step: number,
  minimum: number,
  maximum: number,
  direction: 1 | -1,
  multiplier = 1,
): number {
  if (!(step > 0) || !Number.isFinite(value))
    return Math.min(Math.max(value, minimum), maximum);
  const places = decimalsOf(step);
  // Snap an off-grid value to the grid first, then move; a value already on the grid moves by exactly one step.
  const index = (value - minimum) / step;
  const onGrid = Math.abs(index - Math.round(index)) < 1e-9;
  const base = onGrid
    ? Math.round(index)
    : direction > 0
      ? Math.floor(index)
      : Math.ceil(index);
  const next = minimum + (base + direction * multiplier) * step;
  const clamped = Math.min(Math.max(next, minimum), maximum);
  return Number(clamped.toFixed(places));
}

/**
 * G-02: a value typed in place of a slider. Accepts any number inside the slider's range (typing is not limited to the
 * slider's step grid); refuses, never clamps, anything else, so a typo is never silently changed into another number.
 * S-401: `whole` refuses a number that is not whole, for a value the screen uses in whole numbers (age in years).
 */
export function parseEntry(
  text: string,
  minimum: number,
  maximum: number,
  whole = false,
): { value: number } | { error: string } {
  const cleaned = text.trim().replace(",", ".");
  const range = `Enter a ${whole ? "whole " : ""}number from ${minimum} to ${maximum}.`;
  if (!/^[0-9]*\.?[0-9]+$|^[0-9]+\.$/.test(cleaned)) return { error: range };
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < minimum || value > maximum || (whole && !Number.isInteger(value)))
    return { error: range };
  return { value };
}
