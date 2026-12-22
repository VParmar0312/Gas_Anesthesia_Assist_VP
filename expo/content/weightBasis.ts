/**
 * E-16: a weight field that asks for another basis ("Lean body weight") never takes the measured weight. One rule for
 * the case pre-fill (content/caseSizing.ts) and the values offered across tools (content/sharedValues.ts, U4.8).
 * Kept in its own file, with no imports, so the memory-only slot in sharedValues.ts loads nothing else heavy.
 */
export const OTHER_WEIGHT = /\b(?:lean|ideal|predicted|adjusted)\b/i;
