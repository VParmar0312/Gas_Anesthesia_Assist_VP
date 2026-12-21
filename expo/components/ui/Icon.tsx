import React from "react";
import { Platform, View } from "react-native";
import type { SymbolViewProps } from "expo-symbols";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Baby,
  BookOpen,
  Calculator,
  CalendarDays,
  CheckCircle2,
  CheckMark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Droplets,
  Eye,
  FileSearch,
  FlaskConical,
  HeartPulse,
  Info,
  Layers,
  MessageSquare,
  Minus,
  Pill,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Square,
  SquareCheck,
  Star,
  Stethoscope,
  Syringe,
  TextQuote,
  TrendingUp,
  User,
  XMark,
  Zap,
  type LucideIcon,
} from "./icons";
import { SystemSymbol } from "./Symbol";
import { useTheme } from "./theme";

/** An SF Symbols name; the type comes from expo-symbols' catalogue, so a misspelt name fails the type check. */
type SFName = Extract<SymbolViewProps["name"], string>;

/**
 * U1.7 (B-15, 04 §2.6): every icon by meaning. Each Gas name maps to an SF Symbol for the iPhone and a Lucide icon
 * for the web preview (and for a build without the symbols module). The first sixteen names are clinical.tsx's
 * `symbols`; the rest come from 04 §2.6 where Gas already ships the Lucide icon, plus the glyph controls (stepper,
 * check box, back). Every SF name exists in SF Symbols 4.2 or earlier (iOS 16.4, the app's minimum);
 * tests/press-state.test.ts checks that against the catalogue. Whether each one draws as intended is checked on the
 * simulator.
 */
export const iconMap = {
  activity: { sf: "waveform.path.ecg", lucide: Activity },
  baby: { sf: "figure.and.child.holdinghands", lucide: Baby },
  book: { sf: "book", lucide: BookOpen },
  calculator: { sf: "function", lucide: Calculator },
  check: { sf: "checklist", lucide: ClipboardCheck },
  clock: { sf: "clock", lucide: Clock },
  drop: { sf: "drop", lucide: Droplets },
  lab: { sf: "testtube.2", lucide: FlaskConical },
  heart: { sf: "heart.text.square", lucide: HeartPulse },
  layers: { sf: "square.stack.3d.up", lucide: Layers },
  pill: { sf: "pills", lucide: Pill },
  crisis: { sf: "exclamationmark.shield", lucide: ShieldAlert },
  airway: { sf: "stethoscope", lucide: Stethoscope },
  progress: { sf: "chart.line.uptrend.xyaxis", lucide: TrendingUp },
  mechanism: { sf: "bolt", lucide: Zap },
  done: { sf: "checkmark.circle.fill", lucide: CheckCircle2 },
  plan: { sf: "list.clipboard", lucide: ClipboardList },
  drugs: { sf: "syringe", lucide: Syringe },
  watch: { sf: "eye", lucide: Eye },
  note: { sf: "text.quote", lucide: TextQuote },
  evidence: { sf: "doc.text.magnifyingglass", lucide: FileSearch },
  suggested: { sf: "sparkles", lucide: Sparkles },
  you: { sf: "person", lucide: User },
  owed: { sf: "exclamationmark.circle", lucide: AlertCircle },
  caution: { sf: "exclamationmark.triangle", lucide: AlertTriangle },
  info: { sf: "info.circle", lucide: Info },
  calendar: { sf: "calendar", lucide: CalendarDays },
  search: { sf: "magnifyingglass", lucide: Search },
  settings: { sf: "gearshape", lucide: Settings },
  feedback: { sf: "message", lucide: MessageSquare },
  star: { sf: "star", lucide: Star },
  tick: { sf: "checkmark", lucide: CheckMark },
  close: { sf: "xmark", lucide: XMark },
  plus: { sf: "plus", lucide: Plus },
  minus: { sf: "minus", lucide: Minus },
  square: { sf: "square", lucide: Square },
  circle: { sf: "circle", lucide: Circle },
  "square-check": { sf: "checkmark.square", lucide: SquareCheck },
  "chevron-left": { sf: "chevron.left", lucide: ChevronLeft },
  "chevron-right": { sf: "chevron.right", lucide: ChevronRight },
  "chevron-down": { sf: "chevron.down", lucide: ChevronDown },
  "chevron-up": { sf: "chevron.up", lucide: ChevronUp },
} satisfies Record<string, { sf: SFName; lucide: LucideIcon }>;
export type IconName = keyof typeof iconMap;
export const iconNames = Object.keys(iconMap) as IconName[];

/** 04 §2.6: one size per context, 20 in rows, 24 in headers, 28 in the tab bar. */
export type IconSize = 20 | 24 | 28;

/** An icon's drawn size: the base size times the font scale, held between 1x and 2x (see Icon `scale`). */
export function scaledIconSize(base: number, scale: number): number {
  return Math.round(base * Math.min(2, Math.max(1, scale)));
}

/**
 * A decorative icon: hidden from VoiceOver and the web's accessibility tree, because the control or text beside it
 * carries the meaning (04 §8 rule 3). One weight: SF regular, Lucide stroke 2.
 */
export function Icon({
  name,
  size: base = 20,
  color,
  scale = 1,
}: {
  name: IconName;
  size?: IconSize;
  /** Defaults to the muted ink. */
  color?: string;
  /**
   * For an icon that sits beside text that grows with the text size (a chip's leading mark): pass the font scale and
   * the icon grows with it, between 1x and 2x, so it stays legible beside the largest sizes without crowding a row.
   */
  scale?: number;
}) {
  const t = useTheme();
  const ink = color ?? t.muted;
  const size = scaledIconSize(base, scale);
  const { sf, lucide: Lucide } = iconMap[name];
  const fallback = <Lucide size={size} color={ink} strokeWidth={2} />;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      {Platform.OS === "ios" ? <SystemSymbol name={sf} size={size} color={ink} fallback={fallback} /> : fallback}
    </View>
  );
}
