/**
 * B-27: the screens carried from the App Store v1.0.0 build (app/appstore/*) were written against a fixed dark
 * palette (constants/colors.ts) in module-level StyleSheets, so they ignored light mode and their tertiary text
 * measured 2.65–3.14:1. This adapter keeps the v1 colour *names* (so each screen's layout and logic stay as they
 * were) and resolves them to the tested 2.0 tokens for the current appearance.
 */
import { palettes } from "./theme";

type Palette = (typeof palettes)["light"] | (typeof palettes)["dark"];

export type LegacyColors = {
  background: string;
  surface: string;
  card: string;
  cardElevated: string;
  border: string;
  borderLight: string;
  divider: string;
  accent: string;
  accentDim: string;
  accentMuted: string;
  emergency: string;
  emergencyDim: string;
  emergencyMuted: string;
  /** Y-13: the rose line, for borders v1 drew as a 27% tint of emergency. */
  emergencyLine: string;
  warning: string;
  warningMuted: string;
  orange: string;
  orangeMuted: string;
  blue: string;
  blueMuted: string;
  purple: string;
  purpleMuted: string;
  success: string;
  successMuted: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  /** Text on a solid accent, emergency or tone-ink fill (buttons, active tabs, score badges). */
  textInverse: string;
};

export function legacyColorsFor(p: Palette): LegacyColors {
  const t = p.tones;
  return {
    background: p.bg,
    surface: p.surface,
    card: p.surface,
    cardElevated: p.raised,
    border: p.line,
    borderLight: p.line,
    divider: p.line,
    accent: p.accent,
    accentDim: t.teal.ink,
    accentMuted: t.teal.fill,
    emergency: p.danger,
    emergencyDim: t.rose.ink,
    emergencyMuted: t.rose.fill,
    emergencyLine: t.rose.line,
    warning: p.warning,
    warningMuted: t.amber.fill,
    orange: t.amber.ink,
    orangeMuted: t.amber.fill,
    blue: t.blue.ink,
    blueMuted: t.blue.fill,
    purple: t.purple.ink,
    purpleMuted: t.purple.fill,
    success: t.green.ink,
    successMuted: t.green.fill,
    textPrimary: p.text,
    // v1 used a dimmer third grey; 2.0 uses the tested muted token for both (≥ 4.5:1 everywhere).
    textSecondary: p.muted,
    textTertiary: p.muted,
    textInverse: p.onAccent,
  };
}

/**
 * Hex colours written into the v1.0.0 content and screens (kept verbatim under content/appstore), mapped to the
 * legacy name whose token replaces them. Unknown values fall back to primary text so nothing renders unreadable.
 */
export const v1HexToLegacy: Record<string, keyof LegacyColors> = {
  "#FF3B30": "emergency",
  "#FF9500": "orange",
  "#FF6B35": "orange",
  "#FFD60A": "warning",
  "#007AFF": "blue",
  "#AF52DE": "purple",
  "#34C759": "success",
  "#30D158": "success",
  "#00E5B0": "accent",
};

export function resolveV1Color(hex: string, c: LegacyColors): string {
  const key = v1HexToLegacy[hex.toUpperCase()];
  return key ? c[key] : c.textPrimary;
}

/**
 * Y-13: the opaque tone fill behind a v1 ink. v1 drew icon and badge backgrounds as the ink plus a 13% alpha ("22");
 * Gas 2.0 keeps text and icons on opaque surfaces, so each ink takes its tone's fill.
 */
export function fillBehind(ink: string, c: LegacyColors): string {
  const pairs: [string, string][] = [
    [c.emergency, c.emergencyMuted],
    [c.emergencyDim, c.emergencyMuted],
    [c.warning, c.warningMuted],
    [c.orange, c.orangeMuted],
    [c.blue, c.blueMuted],
    [c.purple, c.purpleMuted],
    [c.success, c.successMuted],
    [c.accent, c.accentMuted],
    [c.accentDim, c.accentMuted],
  ];
  return pairs.find(([i]) => i.toUpperCase() === ink.toUpperCase())?.[1] ?? c.cardElevated;
}
