import React, { PropsWithChildren, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  useWindowDimensions,
} from "react-native";
import {
  Activity,
  Baby,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Droplets,
  FlaskConical,
  HeartPulse,
  Layers,
  Pill,
  Search,
  ShieldAlert,
  Stethoscope,
  TrendingUp,
  Zap,
  LucideIcon,
} from "./icons";
import { useTheme, Txt, Appear } from ".";
import { Tone } from "../../constants/theme";
import { tileTitleSize } from "../../utils/textFit";
export const symbols = {
  activity: Activity,
  baby: Baby,
  book: BookOpen,
  calculator: Calculator,
  check: ClipboardCheck,
  clock: Clock,
  drop: Droplets,
  lab: FlaskConical,
  heart: HeartPulse,
  layers: Layers,
  pill: Pill,
  crisis: ShieldAlert,
  airway: Stethoscope,
  progress: TrendingUp,
  mechanism: Zap,
  done: CheckCircle2,
};
export type SymbolName = keyof typeof symbols;
export function Badge({
  label,
  tone = "teal",
}: {
  label: string;
  tone?: Tone;
}) {
  const c = useTheme().tones[tone];
  return (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        backgroundColor: c.fill,
      }}
    >
      <Text
        style={{
          color: c.ink,
          fontSize: 12,
          fontWeight: "700",
          lineHeight: 17,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
export function IconBox({
  icon,
  tone,
  small = false,
}: {
  icon: SymbolName;
  tone: Tone;
  small?: boolean;
}) {
  const c = useTheme().tones[tone],
    Icon: LucideIcon = symbols[icon];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: small ? 36 : 46,
        height: small ? 36 : 46,
        borderRadius: small ? 8 : 12,
        backgroundColor: c.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={small ? 19 : 23} color={c.ink} strokeWidth={1.8} />
    </View>
  );
}
export function Panel({
  title,
  subtitle,
  tone = "blue",
  icon = "book",
  collapsible = false,
  glance,
  open: openProp,
  onToggle,
  children,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  tone?: Tone;
  icon?: SymbolName;
  /**
   * S-008 (03 §5 rule 2): the header toggles the body. Starts closed; while closed the header shows `glance`, the
   * section's first line cut to one line (no rewording), so the reader sees what is inside.
   */
  collapsible?: boolean;
  glance?: string;
  /** S-008 rule 2: a collapsible panel whose state the page keeps (per page type); without it the panel keeps its own. */
  open?: boolean;
  onToggle?: (open: boolean) => void;
}>) {
  const t = useTheme(),
    c = t.tones[tone];
  // A panel that stops being collapsible (Quick → In-depth) is always open, whatever it was before.
  const [ownOpen, setOwnOpen] = useState(false);
  const opened = openProp ?? ownOpen;
  const setOpen = (o: boolean) => (onToggle ? onToggle(o) : setOwnOpen(o));
  const open = !collapsible || opened;
  const Chevron = open ? ChevronUp : ChevronDown;
  const head = (
    <>
      <IconBox icon={icon} tone={tone} small />
      <View style={{ flex: 1, gap: 4 }}>
        <Text
          accessibilityRole={collapsible ? undefined : "header"}
          style={{
            color: t.text,
            fontSize: 17,
            lineHeight: 25,
            fontWeight: "700",
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Txt size={13} muted>
            {subtitle}
          </Txt>
        )}
        {collapsible && !open && glance ? (
          <Text
            numberOfLines={1}
            style={{ color: t.muted, fontSize: 13, lineHeight: 18 }}
          >
            {glance}
          </Text>
        ) : null}
      </View>
      {collapsible && <Chevron size={20} color={t.muted} />}
    </>
  );
  const headStyle = {
    flexDirection: "row" as const,
    gap: 12,
    alignItems: "center" as const,
    backgroundColor: c.fill,
    padding: 16,
  };
  return (
    <View
      style={{
        borderRadius: 22,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: t.surface,
        overflow: "hidden",
      }}
    >
      {collapsible ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          aria-expanded={open}
          onPress={() => setOpen(!open)}
          style={({ pressed }) => [
            headStyle,
            { minHeight: 44, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          {head}
        </Pressable>
      ) : (
        <View style={headStyle}>{head}</View>
      )}
      {open &&
        (collapsible ? (
          <Appear>
            <View style={{ padding: 16, gap: 12 }}>{children}</View>
          </Appear>
        ) : (
          <View style={{ padding: 16, gap: 12 }}>{children}</View>
        ))}
    </View>
  );
}
export function Tile({
  title,
  subtitle,
  icon,
  tone,
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: SymbolName;
  tone: Tone;
  onPress: () => void;
}) {
  const t = useTheme(),
    c = t.tones[tone];
  return (
    <Pressable
      accessibilityRole="button"
      // B-25: no separate label: the name is the visible title and subtitle, so Voice Control matches what is shown.
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexBasis: 145,
        minWidth: 140,
        // B-22: 14 (was 17) gave the title 6 pt more on an iPhone SE; Y-09 puts it on the 4 pt grid at 12.
        padding: 12,
        borderRadius: 22,
        gap: 8,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: pressed ? c.fill : t.surface,
        minHeight: 153,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <IconBox icon={icon} tone={tone} />
        <ChevronRight size={17} color={c.ink} />
      </View>
      <Txt bold size={tileTitleSize(title)}>
        {title}
      </Txt>
      <Txt muted size={13}>
        {subtitle}
      </Txt>
    </Pressable>
  );
}
export function Grid({ children }: PropsWithChildren) {
  const { fontScale } = useWindowDimensions();
  return (
    <View
      style={{
        flexDirection: fontScale > 1.4 ? "column" : "row",
        flexWrap: "wrap",
        gap: 12,
      }}
    >
      {children}
    </View>
  );
}
export function Progress({
  label,
  value,
  total,
  tone = "teal",
}: {
  label: string;
  value: number;
  total: number;
  tone?: Tone;
}) {
  const t = useTheme(),
    pct = total > 0 ? Math.max(0, Math.min(value / total, 1)) : 0;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(value, total)}
      aria-valuetext={`${value} of ${total}`}
      accessibilityValue={{
        min: 0,
        max: total,
        now: Math.min(value, total),
        text: `${value} of ${total}`,
      }}
      style={{ gap: 8 }}
    >
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View style={{ flexShrink: 1 }}>
          <Txt size={15} bold>
            {label}
          </Txt>
        </View>
        <Text
          style={{
            color: t.tones[tone].ink,
            fontSize: 15,
            fontWeight: "700",
            fontVariant: ["tabular-nums"],
          }}
        >
          {value} / {total}
        </Text>
      </View>
      <View
        style={{
          height: 7,
          backgroundColor: t.raised,
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: 7,
            width: `${pct * 100}%`,
            backgroundColor: t.tones[tone].ink,
            borderRadius: 8,
          }}
        />
      </View>
    </View>
  );
}
export function SearchField({
  placeholder = "Search drugs, tools, labs…",
  value,
  onChange,
}: {
  value: string;
  placeholder?: string;
  onChange: (s: string) => void;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        backgroundColor: t.surface,
        borderWidth: 1,
        borderColor: t.line,
        borderRadius: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingHorizontal: 16,
      }}
    >
      <Search color={t.muted} size={22} />
      <TextInput
        accessibilityLabel="Search names, aliases or topics"
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        value={value}
        onChangeText={onChange}
        autoCorrect={false}
        autoCapitalize="none"
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 56,
          fontSize: 17,
          color: t.text,
          paddingVertical: 16,
        }}
      />
    </View>
  );
}
export function EmptyState({
  title,
  detail,
  icon = "book",
}: {
  title: string;
  detail: string;
  icon?: SymbolName;
}) {
  return (
    <View style={{ padding: 20, gap: 8, alignItems: "flex-start" }}>
      <IconBox icon={icon} tone="blue" />
      <Txt bold>{title}</Txt>
      <Txt muted size={15}>
        {detail}
      </Txt>
    </View>
  );
}
