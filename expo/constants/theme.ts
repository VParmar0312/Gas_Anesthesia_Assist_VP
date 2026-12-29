import type { SymbolName } from "../components/ui/clinical";

/** Semantic material tokens. Clinical text always uses opaque surfaces. */
export type Tone = "teal" | "blue" | "purple" | "amber" | "rose" | "green" | "slate";
/**
 * Y-09 (design system v2): every text size is one of the iOS text styles at the default Large setting (Apple HIG,
 * Typography). Running text uses callout (16 pt) rather than body (17 pt) because clinical pages are dense and must fit an
 * iPhone SE; titles keep the iOS leading, reading styles keep 1.45 leading (`line`); `lineTight` is the iOS leading of
 * the size, for a one- or two-line row, label or chip (C1.3, `leading` below). `Txt` and every raw fontSize in the Gas 2.0
 * screens take only these sizes (tests/design-tokens.test.ts); the v1 App Store screens joined with Y-13.
 */
export const typeScale = {
  caption2: { size: 11, line: 16, lineTight: 16 },
  caption: { size: 12, line: 17, lineTight: 17 },
  footnote: { size: 13, line: 19, lineTight: 18 },
  subhead: { size: 15, line: 22, lineTight: 20 },
  callout: { size: 16, line: 23, lineTight: 21 },
  body: { size: 17, line: 25, lineTight: 22 },
  title3: { size: 20, line: 26, lineTight: 25 },
  title2: { size: 22, line: 28, lineTight: 28 },
  title1: { size: 28, line: 34, lineTight: 34 },
  largeTitle: { size: 34, line: 41, lineTight: 41 },
} as const;
export type TypeStyle = keyof typeof typeScale;
export type TypeSize = (typeof typeScale)[TypeStyle]["size"];
export const typeSizes: readonly number[] = Object.values(typeScale).map((v) => v.size);
/** Leading for a scale size: the style's own line height. */
export function lineFor(size: TypeSize): number {
  return Object.values(typeScale).find((v) => v.size === size)!.line;
}
/**
 * C1.3 (craft program §3.2 "Type"): the leading of a one- or two-line row, label or chip. Below the first accessibility
 * size it is the iOS leading of the size (`lineTight`: 13/18, 15/20, 16/21, 17/22, 20/25); from AX1 up, and wherever
 * `loose` is set (a crisis step, a StaticScope), it is the reading leading (`line`). Running text never takes it. The
 * kit reads it through components/ui/useLeading.ts (a row's title and value, a chip's label, a case card's glance line).
 */
export function leading(size: TypeSize, fontScale = 1, loose = false): number {
  const style = Object.values(typeScale).find((v) => v.size === size)!;
  return loose || fontScale >= AX1 ? style.line : style.lineTight;
}
/**
 * S-009 (04 §2.4): fixed text roles, so screens stop choosing sizes and weights. Each is a scale size with its
 * leading and one weight. `numeral` uses tabular figures so values line up.
 */
export const textRoles = {
  screenTitle: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: "600" },
  cardTitle: { fontSize: 17, lineHeight: 25, fontWeight: "600" },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  secondary: { fontSize: 13, lineHeight: 19, fontWeight: "400" },
  label: { fontSize: 12, lineHeight: 17, fontWeight: "600" },
  numeral: { fontSize: 17, lineHeight: 25, fontWeight: "600", fontVariant: ["tabular-nums"] },
  numeralLarge: { fontSize: 22, lineHeight: 28, fontWeight: "600", fontVariant: ["tabular-nums"] },
  /** U1.6 (S-013, 04 §2.4): largeTitle 34/41, 700, tabular. A calculator result or the pace ring number. */
  numeralHero: { fontSize: 34, lineHeight: 41, fontWeight: "700", fontVariant: ["tabular-nums"] },
  /** C1.3 (craft program §3.2): the muted label above a Section (13/19, 600); the colour is the caller's (muted). */
  groupLabel: { fontSize: 13, lineHeight: 19, fontWeight: "600" },
  /** C1.3 (craft program §3.1 item 2): a unit beside its numeral ("/19", "min"), 400; the colour is the caller's (muted). */
  unit: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
} as const;
export type TextRole = keyof typeof textRoles;
/**
 * C1.3 (craft program §3.2 "Weights"): the weight of the kit's emphasis (`<Txt bold>`): 600. On a crisis screen it
 * stays the 700 it was (boldWeight(true)): what a crisis page draws at the default text size does not change in this
 * unit, and its step headers keep their own 700.
 */
export const boldWeight = (crisisScreen: boolean): "600" | "700" => (crisisScreen ? "700" : "600");
/**
 * U1.6 (S-013): the Dynamic Type cap per role, from 04 §2.4 (the largest multiple of its size a role may reach). A role
 * left out has no cap: on iOS a Text with no maxFontSizeMultiplier grows with the phone's text size without limit.
 * `numeralLarge` is the 22 pt `numeral` and `unit` follows its numeral, so neither has a cap. `groupLabel` has none
 * either (C1.3: a cap is the specification's to give, 04 §2.4).
 *
 * C1.3, dynamicTypeRamp: no role sets it, so every text stays on React Native's own scale. Read in
 * node_modules/react-native/Libraries/Text/Text/RCTDynamicTypeRamp.mm: a Text with a ramp is scaled by UIFontMetrics
 * for that style (body and headline reach 53/17 = 3.118x at the largest accessibility size), a Text without one by
 * React Native's table (3.571x, the fontScale the app and the web gate use). So a role with any ramp, "body" included,
 * would draw smaller than a plain <Txt> beside it at accessibility sizes (a 17 pt card title 53 pt against 57 pt
 * running text), and footnote, subheadline and caption ramps would draw larger than the gate's emulation at xxxLarge
 * (19/13 = 1.46x against 1.353x). A ramp can be set only for every text at once, with the emulation taught the UIKit
 * curves; until then all roles stay unset.
 */
export const roleCaps: Partial<Record<TextRole, number>> = {
  screenTitle: 1.5,
  sectionTitle: 1.6,
  cardTitle: 1.8,
  label: 2.0,
  numeralHero: 1.3,
};
/**
 * The font scale of the first accessibility text size (AX1, UIContentSizeCategoryAccessibilityMedium), as React
 * Native reports it: node_modules/react-native/React/CoreModules/RCTAccessibilityManager.mm, multipliers table.
 */
export const AX1 = 1.786;
/** The font scale of the third accessibility text size (AX3, UIContentSizeCategoryAccessibilityExtraLarge), same table. */
export const AX3 = 2.643;
/** The titles that drop to the cardTitle size and leading at accessibility sizes (roleStyle). */
export const axDropRoles: readonly TextRole[] = ["screenTitle", "sectionTitle"];
/** The titles whose Dynamic Type cap is lifted at accessibility sizes (roleCap). */
export const axUncappedRoles: readonly TextRole[] = ["screenTitle", "sectionTitle", "cardTitle"];
/**
 * A role's style at a font scale (useWindowDimensions().fontScale). At accessibility sizes (fontScale >= AX1) the
 * screen and section titles drop to the cardTitle size and leading and keep their own weight (04 §2.4), so a title
 * still fits a word per line on an iPhone SE. Pure; the cap itself is the Text prop maxFontSizeMultiplier (roleCap).
 */
export function roleStyle(role: TextRole, fontScale = 1) {
  const base = textRoles[role];
  if (fontScale >= AX1 && axDropRoles.includes(role))
    return { ...base, fontSize: textRoles.cardTitle.fontSize, lineHeight: textRoles.cardTitle.lineHeight };
  return base;
}
/**
 * A role's Dynamic Type cap (maxFontSizeMultiplier) at a font scale; undefined means no cap. This follows the
 * default (a) of open owner question GAS2-U16-1, not the cap column of 04 §2.4: at AX1 and up the screen, section
 * and card titles take no cap, so a title (17 pt after the drop) grows with the phone's text size and never renders
 * smaller than the 16 pt running text beside it. With the §2.4 caps an AX5 title stayed at 17 × 1.8 = 30.6 px while
 * body text reached 16 × 3.571 = 57.1 px. Below AX1 every title keeps its §2.4 cap; label (×2.0) and numeralHero
 * (×1.3) keep theirs at every size.
 */
export function roleCap(role: TextRole, fontScale = 1): number | undefined {
  if (fontScale >= AX1 && axUncappedRoles.includes(role)) return undefined;
  return roleCaps[role];
}
/** Y-09: spacing on a 4 pt grid (2 for hairline offsets). */
export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 28, huge: 36 } as const;
export const spaceSteps: readonly number[] = [0, ...Object.values(space), 32, 40, 48];
/**
 * C1.3 (T-C1.3, craft program §3.2 "Rhythm"): the vertical tiers. 8 inside one thing, 12 between siblings, 24 above a
 * section (20 where 24 would push a budgeted control off the first screen: `sectionTight`). Section draws them.
 */
export const stack = { tight: space.sm, related: space.md, section: space.xxl, sectionTight: space.xl } as const;
/**
 * C1.3 (craft program §3.1 item 2, spike S6): the numeral face of a screen. `rounded` is the system's rounded face,
 * iOS only; `system` adds nothing. It is opt-in through the kit's NumeralFace, never part of textRoles.numeral*, so
 * Library, tools, crisis and v1 pages, and every dose line, stay in the system face.
 */
export const numeralFace = { rounded: { fontFamily: "ui-rounded" }, system: {} } as const;
export type NumeralFaceName = keyof typeof numeralFace;
/** Y-09: four corner radii (badge, control, card, pill) instead of the sixteen Y-02 counted. */
export const radius = { badge: 8, control: 12, card: 22, pill: 999 } as const;
export const radiusSteps: readonly number[] = Object.values(radius);
/**
 * C2.2 (S-862 item 1, craft program §3.2 "Radius"): the corner of a shape nested in a container, concentric with it: the
 * container's corner (22) less the inset between the two, snapped to the nearer of the control's 12 and the badge's 8.
 */
export const nestedRadius = (inset: number, outer: number = radius.card): number =>
  outer - inset >= (radius.control + radius.badge) / 2 ? radius.control : radius.badge;
export const metrics = {
  space,
  radius,
  target: 48,
  /** C2.2 (craft program §3.2 "Pills"): the filled primary, in points; every other control starts at `target`. */
  primaryTarget: 52,
  /** Glove mode (B-28): every primary control at least this tall, in points. */
  gloveTarget: 64,
  contentWidth: 960,
  /**
   * U2.4 (S-078, ops/design/MOTION-HAPTICS.md): press state, a fade that answers a tap, a chevron turn, the rail
   * filling, the delay between sections assembling after capture, and how long a finished section stays open.
   * C3.1 (craft program §3.4): something leaving, a body cross-fading, the one-shot Seal, and the most sections that wait
   * their turn (a list longer than that arrives with the last of them).
   */
  motion: {
    pressMs: 90,
    exitMs: 120,
    settleMs: 160,
    swapMs: 180,
    expandMs: 200,
    fillMs: 240,
    sweepMs: 480,
    staggerMs: 60,
    staggerCap: 6,
    foldDelayMs: 600,
  },
};
/**
 * C3.1 (craft program §3.4): the three curves, as the control points both engines and a CSS transition take. enter is
 * out-cubic and exit in-cubic, exactly (x runs evenly, so the points are the cubic's own); move is the usual four-point
 * form of in-out-cubic. linear is for the fill that tracks a held finger (Hold) and nothing else.
 */
export const motionCurves = {
  enter: [1 / 3, 1, 2 / 3, 1],
  exit: [1 / 3, 0, 2 / 3, 0],
  move: [0.65, 0, 0.35, 1],
  linear: [1 / 3, 1 / 3, 2 / 3, 2 / 3],
} as const;
export type MotionCurve = keyof typeof motionCurves;
/** The four springs: release of a press, a thing that travels, a mark that pops (overshoot under 2%), a row let go with speed. */
export const motionSprings = {
  press: { stiffness: 400, damping: 40, mass: 1 },
  move: { stiffness: 260, damping: 30, mass: 1 },
  pop: { stiffness: 300, damping: 28, mass: 1 },
  toss: { stiffness: 250, damping: 27, mass: 1 },
} as const;
export type MotionSpring = keyof typeof motionSprings;
/**
 * C2.4 (craft program §3.1 item 1): the flow tube, one geometry for every how-far-along object, in points: the track's
 * width and radius, the float (a disc) with its ring in the ground's colour, and the "expected by today" tick. GasMark,
 * the rail and FlowBar are drawn from it. C2.7: `gap` is the space between a tube and the words beside it.
 */
export const tube = { track: 6, radius: 3, float: 10, ring: 2, gap: 10, tick: { width: 2, height: 14 } } as const;
/**
 * C1.2 (T-C1.2, ops/design/FLOWLINE-2.md §1): the surface model. A container (Card, CaseCard, Tile, the Accordion
 * header, a boxed row) is a fill and draws no line in light and dark; it draws `borderWidth: containerEdge`, which is 0
 * there and 1 in OR-dim and in increased contrast, where the line returns. In dark, lighter means nearer: bg, surface,
 * raised, floating. `separator` is the hairline between rows inside one fill; `controlLine` is a control's outline, at
 * least 3:1 on every ground; `accentFill` with `onAccentFill` is the filled primary.
 * C2.2 (T-C2.2): `secondaryFill` is the tint of a secondary button and of nothing else (label: the teal tone's ink). It is
 * a step darker than the teal tone's fill, which is 1.01:1 on the light page; a scheme with an edge (OR-dim, increased
 * contrast) keeps its plain teal fill and draws a controlLine round it. `thumb` is the chosen segment on its `raised`
 * track, lighter than the track in every scheme (dark 1.48:1, OR-dim 1.54:1).
 * C2.5 (S-853): dark `chrome` (the bars) and `line` are on the ramp's own hue and chroma (262, 0.02) too. The bars stand
 * midway between the page and a card (1.09:1 and 1.08:1), so they read as neither; the line keeps the contrast it had.
 * C2.7 (T-C2.7): `flowTrack` is FlowBar's empty track, which stands on the page, where `raised` is 1.09:1 in light; the
 * float is at least 3:1 on it. `panel` is what an InstrumentPanel adds to hero, onHero and heroMuted (panelPalette below).
 */
export const palettes = {
  light: {
    dark: false,
    bg: "#EEF1F6",
    surface: "#FFFFFF",
    raised: "#E2E8F1",
    floating: "#FFFFFF",
    text: "#18253E",
    muted: "#526078",
    line: "#C8D1DF",
    separator: "#CAD1DF",
    controlLine: "#7D8390",
    containerEdge: 0,
    accent: "#006D66",
    onAccent: "#FFFFFF",
    accentFill: "#006D66",
    onAccentFill: "#FFFFFF",
    secondaryFill: "#C6E5DE",
    thumb: "#FFFFFF",
    danger: "#B22943",
    warning: "#825000",
    chrome: "#F9FBFF",
    hero: "#163A4A",
    onHero: "#F1FCFF",
    heroMuted: "#C4DFEA",
    flowTrack: "#BCC5D3",
    panel: { mark: "#77DFCB", onMark: "#092B29", track: "#44697B" },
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
    bg: "#0D121B",
    surface: "#1C222B",
    raised: "#282E38",
    floating: "#353B45",
    text: "#F1F5FF",
    muted: "#AFBFD7",
    line: "#4F5661",
    separator: "#424853",
    controlLine: "#808693",
    containerEdge: 0,
    accent: "#77DFCB",
    onAccent: "#092B29",
    accentFill: "#3CC4AE",
    onAccentFill: "#04211E",
    secondaryFill: "#1E4648",
    thumb: "#424853",
    danger: "#FF9FB0",
    warning: "#F4CD81",
    chrome: "#161B24",
    hero: "#183B4B",
    onHero: "#F1FCFF",
    heroMuted: "#C4DFEA",
    flowTrack: "#424853",
    panel: { mark: "#77DFCB", onMark: "#092B29", track: "#44697B" },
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
/**
 * A drug or tool category's tone. U2.3 (S-077, D-60): a category is not a meaning, so every category is slate. Purple
 * means Suggested and rose means crisis or destructive, and nothing else; the icon beside a category tells it apart
 * (categoryIcon), not the colour. The argument stays so callers keep one call site per category.
 */
export function categoryTone(_category: string): Tone {
  return "slate";
}

/**
 * U2.3 (S-077): a drug category's icon, so a category row keeps a cue once its colour is gone. The groups start from the
 * ones categoryTone used before U2.3, widened to the v1.0.0 drug classes in the catalogue; a category no group names
 * takes `fallback` (a drug row passes "pill", so every drug keeps a drug icon).
 */
export function categoryIcon(category: string, fallback: SymbolName = "book"): SymbolName {
  if (/opioid|analgesi/i.test(category)) return "pill";
  if (/sedation|neuromuscular|induction|antiemetic/i.test(category)) return "pill";
  if (/hemo|blood/i.test(category)) return "drop";
  if (/vasopressor|inotrope|antihypertensive|cardio|arrhythmi|emergency|crisis|cardiac/i.test(category)) return "heart";
  if (/reversal|success/i.test(category)) return "check";
  if (/inhaled|volatile|bronchodilator/i.test(category)) return "airway";
  return fallback;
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
// C1.2 (S-829): `floating` is a ground too (1); heroMuted is raised to 7:1 on hero, which only moves OR-dim (2); the
// container line returns (containerEdge 1); separator and controlLine take the base muted colour, as line does; the
// filled primary follows the strengthened accent where the scheme's accentFill is its accent (light, OR-dim).
export type Palette = (typeof palettes)["light"];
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
  const grounds = [p.bg, p.surface, p.raised, p.floating, p.chrome, ...Object.values(p.tones).map((t) => t.fill)];
  const up = (ink: string) => strengthen(ink, grounds, p.dark);
  const tones = Object.fromEntries(
    Object.entries(p.tones).map(([k, t]) => [k, { ...t, ink: up(t.ink) }]),
  ) as Palette["tones"];
  const out: Palette = {
    ...p,
    line: p.muted,
    separator: p.muted,
    controlLine: p.muted,
    containerEdge: 1,
    muted: p.text,
    accent: up(p.accent),
    accentFill: p.accentFill === p.accent ? up(p.accent) : p.accentFill,
    secondaryFill: p.tones.teal.fill,
    // C2.2: the chosen segment's words reach 7:1 too: its thumb moves towards the track until they do (OR-dim's was 6.3).
    thumb: strengthen(p.thumb, [p.text], !p.dark),
    heroMuted: strengthen(p.heroMuted, [p.hero], luminance(p.hero) < luminance(p.heroMuted)),
    danger: up(p.danger),
    warning: up(p.warning),
    tones,
  };
  increasedCache.set(p, out);
  return out;
}

/**
 * C2.7 (T-C2.7, craft program §3.1): the palette inside an InstrumentPanel, the one dark instrument surface of a screen:
 * its ground is hero, its words onHero and heroMuted, and its filled primary the panel's teal `mark`. The panel hands it
 * to what it holds, so the kit's Button, Heading and Txt draw there with no colour of their own to choose. Kept per
 * palette, so the provider's value changes only when the colours do.
 */
const panelCache = new Map<Palette, Palette>();
export function panelPalette(p: Palette): Palette {
  const hit = panelCache.get(p);
  if (hit) return hit;
  const { mark, onMark } = p.panel;
  const out: Palette = {
    ...p,
    dark: true,
    bg: p.hero,
    surface: p.hero,
    text: p.onHero,
    muted: p.heroMuted,
    accent: mark,
    onAccent: onMark,
    accentFill: mark,
    onAccentFill: onMark,
  };
  panelCache.set(p, out);
  return out;
}

/**
 * Flowline semantic roles (ops/v3/fable/04-DESIGN-SYSTEM.md §2.1; packet 002). New components take a role, never a
 * tone, so one colour keeps one meaning: purple is only "Suggested" (D-51), rose is only crisis or a destructive
 * confirm. Every role is shown with its icon and word; colour never carries the meaning alone.
 */
export type Role = "action" | "danger" | "caution" | "info" | "success" | "suggested" | "neutral";
export const roleTone: Record<Role, Tone> = {
  action: "teal",
  danger: "rose",
  caution: "amber",
  info: "blue",
  success: "green",
  suggested: "purple",
  neutral: "slate",
};
export const roleNames = Object.keys(roleTone) as Role[];
export type RoleColours = { ink: string; fill: string; line: string };
export function roles(p: Palette): Record<Role, RoleColours> {
  return Object.fromEntries(roleNames.map((r) => [r, p.tones[roleTone[r]]])) as Record<Role, RoleColours>;
}

/**
 * OR-dim (04 §2.3): a third scheme for a darkened room. Lower peak luminance than dark mode and no tinted fills
 * (each tone sits on `raised` with its ink as the line). Kept outside `palettes`, so nothing that walks light and
 * dark changes; U4.2 (S-086) adopts it on the OR tab through orPalette. Whether the warm text helps in a real OR is
 * untested (Y-14).
 */
const dimTone = (ink: string) => ({ ink, fill: "#16191C", line: ink });
export const orDim: Palette = {
  dark: true,
  bg: "#050607",
  surface: "#0E1012",
  raised: "#16191C",
  floating: "#16191C",
  text: "#CDBFA8",
  muted: "#9A8F7E",
  line: "#3A3A36",
  separator: "#3A3A36",
  controlLine: "#6F6454",
  containerEdge: 1,
  accent: "#5DB8A8",
  onAccent: "#04110F",
  accentFill: "#5DB8A8",
  onAccentFill: "#04110F",
  secondaryFill: "#16191C",
  thumb: "#3A3A36",
  danger: "#E58A97",
  warning: "#D3A24E",
  chrome: "#0E1012",
  hero: "#16191C",
  onHero: "#CDBFA8",
  heroMuted: "#9A8F7E",
  flowTrack: "#3A3A36",
  panel: { mark: "#5DB8A8", onMark: "#04110F", track: "#3A3A36" },
  tones: {
    teal: dimTone("#5DB8A8"),
    blue: dimTone("#8FA9D6"),
    purple: dimTone("#B79AD6"),
    amber: dimTone("#D3A24E"),
    rose: dimTone("#E58A97"),
    green: dimTone("#8FBF86"),
    slate: dimTone("#9A8F7E"),
  },
};

/**
 * C2.R: the child that takes the rest of a row, for a row whose arrangement changes while the page is open (stacked at the
 * large text sizes, a row again below them). React Native keeps the first flex basis it works out for a box, so there
 * `flex: 1` came back as wide as its words on one line and ran off the screen; an explicit width is worked out every time.
 * The same layout as `flex: 1` in a row. In a column use neither: a width of 0 hides the words.
 */
export const rowFill = { flexGrow: 1, flexShrink: 1, width: 0 } as const;

/** U4.2 (S-086): the stored OR-dim setting (services/data.ts Preferences.orDim); absent reads as "auto". */
export type OrDimSetting = "auto" | "on" | "off";

/** U4.2: OR-dim follows dark by default: on when Gas is drawn dark, unless the resident set it on or off. */
export function orDimOn(setting: OrDimSetting | undefined, dark: boolean): boolean {
  return setting === "on" || (setting !== "off" && dark);
}

/**
 * U4.2 (S-086): the OR tab's palette (app/(tabs)/or/_layout.tsx). The app's own palette when OR-dim is off; OR-dim
 * otherwise, raised to 7:1 with increased contrast as the app's palettes are (Y-06a). Both results are kept objects
 * (orDim and increasedContrast's cache), so the OR tab's provider value only changes when the colours do.
 */
export function orPalette(
  app: Palette,
  setting: OrDimSetting | undefined,
  contrast: "standard" | "increased" | undefined,
): Palette {
  if (!orDimOn(setting, app.dark)) return app;
  return contrast === "increased" ? increasedContrast(orDim) : orDim;
}
