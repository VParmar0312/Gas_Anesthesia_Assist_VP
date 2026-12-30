import React from "react";
import { Platform, View, type ColorValue } from "react-native";
import type { SymbolViewProps } from "expo-symbols";
import {
  Activity,
  AlertCircle,
  Baby,
  BedDouble,
  BookMarked,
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
  ClipboardPaste,
  Clock,
  Droplets,
  Eye,
  FileSearch,
  FileText,
  FlaskConical,
  HeartPulse,
  Info,
  Layers,
  MessageSquare,
  Minus,
  NotebookPen,
  OctagonAlert,
  Pencil,
  Pill,
  Plus,
  Repeat,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Square,
  SquareActivity,
  SquareCheck,
  Star,
  Sun,
  Syringe,
  TextQuote,
  Trash,
  TrendingUp,
  User,
  Wind,
  XMark,
  Zap,
  type LucideIcon,
} from "./icons";
import { SystemSymbol, type SymbolEffect } from "./Symbol";
import { useTheme } from "./theme";

/** An SF Symbols name; the type comes from expo-symbols' catalogue, so a misspelt name fails the type check. */
type SFName = Extract<SymbolViewProps["name"], string>;

/**
 * U1.7 (B-15, 04 §2.6): every icon by meaning. Each Gas name maps to an SF Symbol for the iPhone and a Lucide icon
 * for the web preview (and for a build without the symbols module). Every SF name exists in SF Symbols 4.2 or earlier
 * (iOS 16.4, the app's minimum); tests/press-state.test.ts checks that against the catalogue.
 *
 * C2.1 (T-C2.1): the one map. clinical.tsx's `symbols` is folded in, so a name has one picture in every kit part, and
 * no file but this one draws a Lucide icon outside the v1 screens (tests/icon-family.test.ts). S-130: `caution` is the
 * circle (04 §2.1, "needs attention before proceeding; a field owed"). C2.3: `error` is an octagon, so an error and a
 * caution differ by shape where OR-dim gives both one fill.
 */
export const iconMap = {
  activity: { sf: "waveform.path.ecg", lucide: Activity },
  baby: { sf: "figure.and.child.holdinghands", lucide: Baby },
  book: { sf: "book", lucide: BookOpen },
  textbook: { sf: "text.book.closed", lucide: BookMarked },
  calculator: { sf: "function", lucide: Calculator },
  check: { sf: "checklist", lucide: ClipboardCheck },
  clock: { sf: "clock", lucide: Clock },
  drop: { sf: "drop", lucide: Droplets },
  lab: { sf: "testtube.2", lucide: FlaskConical },
  heart: { sf: "heart.text.square", lucide: HeartPulse },
  layers: { sf: "square.stack.3d.up", lucide: Layers },
  pill: { sf: "pills", lucide: Pill },
  crisis: { sf: "exclamationmark.shield", lucide: ShieldAlert },
  airway: { sf: "lungs", lucide: Wind },
  progress: { sf: "chart.line.uptrend.xyaxis", lucide: TrendingUp },
  mechanism: { sf: "bolt", lucide: Zap },
  done: { sf: "checkmark.circle.fill", lucide: CheckCircle2 },
  postop: { sf: "bed.double", lucide: BedDouble },
  plan: { sf: "list.clipboard", lucide: ClipboardList },
  drugs: { sf: "syringe", lucide: Syringe },
  watch: { sf: "eye", lucide: Eye },
  note: { sf: "text.quote", lucide: TextQuote },
  notebook: { sf: "square.and.pencil", lucide: NotebookPen },
  paste: { sf: "doc.on.clipboard", lucide: ClipboardPaste },
  evidence: { sf: "doc.text.magnifyingglass", lucide: FileSearch },
  suggested: { sf: "sparkles", lucide: Sparkles },
  you: { sf: "person", lucide: User },
  caution: { sf: "exclamationmark.circle", lucide: AlertCircle },
  error: { sf: "exclamationmark.octagon", lucide: OctagonAlert },
  info: { sf: "info.circle", lucide: Info },
  calendar: { sf: "calendar", lucide: CalendarDays },
  // C2.5: the tab bar's own three (the native bar names the same symbols, components/shell/NativeShellTabs.ios.tsx).
  today: { sf: "sun.max", lucide: Sun },
  room: { sf: "waveform.path.ecg.rectangle", lucide: SquareActivity },
  log: { sf: "doc.text", lucide: FileText },
  search: { sf: "magnifyingglass", lucide: Search },
  settings: { sf: "gearshape", lucide: Settings },
  feedback: { sf: "message", lucide: MessageSquare },
  star: { sf: "star", lucide: Star },
  starred: { sf: "star.fill", lucide: Star },
  tick: { sf: "checkmark", lucide: CheckMark },
  close: { sf: "xmark", lucide: XMark },
  plus: { sf: "plus", lucide: Plus },
  minus: { sf: "minus", lucide: Minus },
  // C3.5: what a swiped row does, beside its word.
  edit: { sf: "pencil", lucide: Pencil },
  delete: { sf: "trash", lucide: Trash },
  repeat: { sf: "repeat", lucide: Repeat },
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

/** C2.1: four sizes: 16 beside small text, 20 in rows, 24 in headers and empty states, 28 for the stepper's signs. */
export type IconSize = 16 | 20 | 24 | 28;
/** C2.1: the glyph's weight follows the text beside it: medium at 16 and beside 600 text, regular at the larger sizes. */
export type IconWeight = "regular" | "medium" | "semibold";
/** The Lucide stroke (in its 24-unit box) that stands for each weight on the web. */
const STROKE: Record<IconWeight, number> = { regular: 1.75, medium: 2, semibold: 2.5 };
/**
 * C2.1: a chevron is one spec everywhere: a 20 pt slot with a 14 pt semibold SF glyph in it. An SF Symbol fills the box
 * it is given while a Lucide icon keeps a margin inside its own, so the same number drew two sizes on the iPhone. The
 * Lucide chevron takes the whole slot (its own margin leaves about the same mark) at stroke 2.
 */
const CHEVRON_SHARE = 14 / 20;

/** An icon's drawn size: the base size times the font scale, held between 1x and 2x (see Icon `scale`). */
export function scaledIconSize(base: number, scale: number): number {
  return Math.round(base * Math.min(2, Math.max(1, scale)));
}

/**
 * A decorative icon: hidden from VoiceOver and the web's accessibility tree, because the control or text beside it
 * carries the meaning (04 §8 rule 3). Always one flat colour: a hierarchical symbol drew the caution's ring at half
 * strength, 2.23:1 on its notice (iPhone 17 Pro, 26 Dec 2026), where a mark needs 3:1.
 */
export function Icon({
  name,
  size: base = 20,
  color,
  scale = 1,
  weight,
  effect,
}: {
  name: IconName;
  size?: IconSize;
  /** Defaults to the muted ink. */
  color?: ColorValue;
  /**
   * For an icon that sits beside text that grows with the text size (a chip's leading mark): pass the font scale and
   * the icon grows with it, between 1x and 2x, so it stays legible beside the largest sizes without crowding a row.
   */
  scale?: number;
  /** Defaults to medium at 16, regular above it; a chevron is always semibold. */
  weight?: IconWeight;
  /** C2.1: a symbol effect, iPhone only (Symbol.ios.tsx). No screen passes one before craft unit C3. */
  effect?: SymbolEffect;
}) {
  const t = useTheme();
  const ink = color ?? t.muted;
  const size = scaledIconSize(base, scale);
  const { sf, lucide: Lucide } = iconMap[name];
  const chevron = name.startsWith("chevron-");
  const drawn: IconWeight = weight ?? (chevron ? "semibold" : base === 16 ? "medium" : "regular");
  const fallback = (
    <Lucide
      size={size}
      color={ink}
      strokeWidth={chevron ? 2 : STROKE[drawn]}
      fill={name === "starred" ? ink : "none"}
    />
  );
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}
    >
      {Platform.OS === "ios" ? (
        <SystemSymbol
          name={sf}
          size={chevron ? Math.round(size * CHEVRON_SHARE) : size}
          color={ink}
          weight={drawn}
          effect={effect}
          fallback={fallback}
        />
      ) : (
        fallback
      )}
    </View>
  );
}
