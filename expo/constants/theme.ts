/** Semantic material tokens. Clinical text always uses opaque surfaces. */
export type Tone = "teal" | "blue" | "purple" | "amber" | "rose" | "green" | "slate";
export const metrics = {
  space: { xs: 4, sm: 8, md: 12, lg: 20, xl: 28, xxl: 36 },
  radius: { control: 14, card: 22, pill: 999 },
  target: 48,
  /** Glove mode (B-28): every primary control at least this tall, in points. */
  gloveTarget: 64,
  contentWidth: 960,
  motion: { pressMs: 90, settleMs: 160 },
};
export const palettes = {
  light: {
    dark: false,
    bg: "#F3F5FA",
    surface: "#FFFFFF",
    raised: "#EAF0F8",
    text: "#18253E",
    muted: "#526078",
    line: "#C8D1DF",
    accent: "#006D66",
    onAccent: "#FFFFFF",
    danger: "#B22943",
    warning: "#825000",
    chrome: "#F9FBFF",
    hero: "#163A4A",
    onHero: "#F1FCFF",
    heroMuted: "#C4DFEA",
    tones: {
      teal: { ink: "#006D66", fill: "#E2F4F0", line: "#A2D3C9" },
      blue: { ink: "#2756B1", fill: "#E9F0FF", line: "#B2C8F1" },
      purple: { ink: "#7541A2", fill: "#F2EAFC", line: "#CFB6E8" },
      amber: { ink: "#825000", fill: "#FFF3DC", line: "#E3C486" },
      rose: { ink: "#B22943", fill: "#FDEBF0", line: "#E5B0BE" },
      green: { ink: "#326C39", fill: "#EAF5E8", line: "#B3D4AD" },
      slate: { ink: "#465265", fill: "#ECEFF4", line: "#BCC5D3" },
    },
  },
  dark: {
    dark: true,
    bg: "#0C1220",
    surface: "#172134",
    raised: "#202E46",
    text: "#F1F5FF",
    muted: "#AFBFD7",
    line: "#435570",
    accent: "#77DFCB",
    onAccent: "#092B29",
    danger: "#FF9FB0",
    warning: "#F4CD81",
    chrome: "#152034",
    hero: "#183B4B",
    onHero: "#F1FCFF",
    heroMuted: "#C4DFEA",
    tones: {
      teal: { ink: "#77DFCB", fill: "#193A3C", line: "#3E776E" },
      blue: { ink: "#A7C5FF", fill: "#1D3155", line: "#476A9D" },
      purple: { ink: "#D5B2FF", fill: "#332648", line: "#715991" },
      amber: { ink: "#F4CD81", fill: "#3B3020", line: "#80673E" },
      rose: { ink: "#FFABBB", fill: "#402532", line: "#905566" },
      green: { ink: "#AFE0A5", fill: "#243925", line: "#57794F" },
      slate: { ink: "#C6CFDC", fill: "#252E3D", line: "#566276" },
    },
  },
};
export function categoryTone(category: string): Tone {
  if (/opioid|analgesi|timing|fluid/i.test(category)) return "amber";
  if (/sedation|neuromuscular|induction|body|dilution/i.test(category))
    return "purple";
  if (/vasopressor|emergency|hemo|crisis|cardiac|blood/i.test(category))
    return "rose";
  if (/reversal|success/i.test(category)) return "green";
  if (
    /inhaled|volatile|prepare|procedure|infusion|concentration/i.test(category)
  )
    return "teal";
  return "blue";
}

/**
 * Evidence-strength scale (ADR-005 §7, D-23). The label and the bar count always travel with the
 * colour so the level reads without colour vision, in VoiceOver and in glove mode. Rose is never
 * used: it belongs to alarms and crisis screens.
 */
export type EvidenceLevel = "guideline" | "high" | "moderate" | "low";
export const evidenceLevels: Record<
  EvidenceLevel,
  { label: string; tone: Tone; bars: 0 | 1 | 2 | 3; spoken: string }
> = {
  guideline: { label: "Guideline", tone: "teal", bars: 0, spoken: "Evidence: society guideline" },
  high: { label: "Strong evidence", tone: "green", bars: 3, spoken: "Evidence: strong" },
  moderate: { label: "Moderate evidence", tone: "amber", bars: 2, spoken: "Evidence: moderate" },
  low: { label: "Limited evidence", tone: "slate", bars: 1, spoken: "Evidence: limited" },
};

// Y-06a: the increased-contrast palette. Every ink (accent, danger, warning and each tone's ink) is mixed towards
// black (light scheme) or white (dark scheme) in 2% steps until it reaches 7:1 (WCAG 2.2 AAA, 1.4.6) against every
// surface it can sit on: the page, cards, raised surfaces, the chrome and every tone fill. Lines take the muted colour
// and muted text takes the body colour, as before. Pure and cached per palette.
type Palette = (typeof palettes)["light"];
const hexRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
const luminance = (h: string) => {
  const [r, g, b] = hexRgb(h).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrastRatio = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const AAA = 7;
function strengthen(ink: string, grounds: string[], towardsWhite: boolean): string {
  const target = towardsWhite ? [255, 255, 255] : [0, 0, 0];
  const start = hexRgb(ink);
  for (let k = 0; k <= 50; k++) {
    const c = rgbHex(start.map((v, i) => v + ((target[i] - v) * k) / 50));
    if (grounds.every((g) => contrastRatio(c, g) >= AAA)) return c;
  }
  return rgbHex(target);
}
const increasedCache = new Map<Palette, Palette>();
export function increasedContrast(p: Palette): Palette {
  const hit = increasedCache.get(p);
  if (hit) return hit;
  const grounds = [p.bg, p.surface, p.raised, p.chrome, ...Object.values(p.tones).map((t) => t.fill)];
  const up = (ink: string) => strengthen(ink, grounds, p.dark);
  const tones = Object.fromEntries(
    Object.entries(p.tones).map(([k, t]) => [k, { ...t, ink: up(t.ink) }]),
  ) as Palette["tones"];
  const out: Palette = {
    ...p,
    line: p.muted,
    muted: p.text,
    accent: up(p.accent),
    danger: up(p.danger),
    warning: up(p.warning),
    tones,
  };
  increasedCache.set(p, out);
  return out;
}
