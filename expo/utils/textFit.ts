/**
 * B-22: a tile title must not wrap mid-word. A two-column tile on an iPhone SE (375 pt) has about 132 pt for its
 * title; "Anticoagulation" at 18 pt bold is wider than that and broke as "Anticoagulatio / n". The size steps down by
 * the length of the longest word, so short titles keep 18 pt. Widths measured on the web export (B-21 harness);
 * SF Pro runs a few per cent wider, which the steps leave room for. Y-09: the default is 17 pt (iOS headline), the
 * nearest step of the type scale to the old 18 pt.
 */
export function tileTitleSize(title: string): 15 | 16 | 17 {
  const longest = title
    .split(/\s+/)
    .reduce((n, word) => Math.max(n, word.length), 0);
  if (longest >= 14) return 15;
  if (longest >= 12) return 16;
  return 17;
}
