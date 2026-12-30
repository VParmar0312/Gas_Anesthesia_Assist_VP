import React, { type ComponentRef, type Ref, useContext, useLayoutEffect, useState } from "react";
import { type LayoutChangeEvent, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button, PressableScale, SwitchRow, useTheme } from "../ui";
import { Rise } from "../ui/Appear";
import { ACCESSIBILITY_SCALE } from "../ui/Row";
import { Leaving } from "../ui/Pressable";
import { Icon } from "../ui/Icon";
import { roles, rowFill, typeScale } from "../../constants/theme";
import { ProvenanceTag } from "./ProvenanceTag";

/** The card's padding: how far a held row's ground goes past the row, to the card's sides. */
const PADDING = 16;
/** Between the card's title, its lines and its list. */
const GAP = 12;

/**
 * S-887 (T-C3.6a): how far down the card the last row goes that must be seen before the case is logged: one that is suggested,
 * missing or faulty. 0 when there is none, null until all of it is laid out. Each part's own height is added up, and not
 * its place read: a browser says when a box changes its size, never when it moves. `lines`: some stand between title and list.
 */
function useSeenTo(rows: readonly EntryRow[], lines: boolean, tell?: (end: number | null) => void) {
  const leaving = useContext(Leaving);
  const [heights, setHeights] = useState<Readonly<Record<string, number>>>({});
  const last = rows.map((r) => !!(r.suggested || r.missing || r.fault)).lastIndexOf(true);
  const parts = last < 0 ? [] : ["", ...(lines ? ["lines"] : []), ...rows.slice(0, last + 1).map((r) => r.label)];
  const end = parts.every((name) => name in heights) ? parts.reduce((sum, name) => sum + heights[name], parts.length ? PADDING + (lines ? 2 : 1) * GAP : 0) : null;
  useLayoutEffect(() => {
    if (!leaving) tell?.(end);
  }, [end, leaving, tell]);
  return (name: string) =>
    tell &&
    (({ nativeEvent: { layout } }: LayoutChangeEvent) => setHeights((was) => (was[name] === layout.height ? was : { ...was, [name]: layout.height })));
}

/** A row of the entry's grouped list. */
export type EntryRow<F extends string = string> = {
  field?: F;
  label: string;
  value: string;
  suggested?: true;
  missing?: true;
  /** S-177 fix: what is wrong with the value, under it in the caution role (a label that is not a Gas label). */
  fault?: string;
  /** S-177 fix: the row's own fix, a text button under its value ("Make a new Gas label"). */
  action?: { title: string; onPress: () => void; hint?: string };
};

/**
 * The log entry before it is saved (04 §5.7): what it counts toward, then every ACGME field in the form's order.
 * No field is hidden; one that is owed says "Not set" in the caution role with its icon. The log and file buttons
 * belong to the sheet that shows it. U3.3 (S-005, S-102): with `onEdit`, each field row is a button ("Change Site,
 * Main OR", with a chevron) that reopens that field's question; without it the rows are display only (the catalogue).
 * With `emergency` (a procedure case), the last row of the same list is the Emergency switch. With `status` (an edited
 * filed case), the card opens with that state in the caution role and what to do about it.
 * S-177 fix (hierarchy): a row may carry a `fault` (drawn under its value as a caution line, the same line as the card's
 * fault lines) and its own `action` (a text button under it): the log sheet's Case ID row, which shows the label, says
 * what is wrong with it and offers the fix in one place.
 */
export function LogConfirmCard<F extends string = string>({
  title,
  rows: fieldRows,
  lead,
  counts,
  needs = [],
  faults = [],
  onEdit,
  emergency,
  status,
  heading,
  onSeenTo,
}: {
  title: string;
  rows: readonly EntryRow<F>[];
  /** S-177 fix (hierarchy): a row drawn first in the list, before `rows` (the log sheet's Case ID row). */
  lead?: EntryRow<F>;
  counts?: string;
  needs?: readonly string[];
  faults?: readonly string[];
  /** Reopen the question for a row's field. */
  onEdit?: (field: F) => void;
  /** U3.3 fix (native feel): the Emergency switch, drawn as the list's last row with the same hairline separator. */
  emergency?: { on: boolean; onChange: (on: boolean) => void };
  /**
   * U3.3 review fix (states): a state the entry is in that the resident must act on outside Gas ("Changed since
   * filing"), first in the card in the caution role with its icon (amber, never red or purple, D-60), and one line on
   * what to do.
   */
  status?: { title: string; detail?: string };
  /** C3.4: the title's own words, for the sheet to move VoiceOver to. */
  heading?: Ref<ComponentRef<typeof Text>>;
  /** S-887: told how far down the card the last row goes that must be seen (useSeenTo). */
  onSeenTo?: (end: number | null) => void;
}) {
  const t = useTheme();
  const r = roles(t);
  // S-274: at large text a value sits under its label (no fixed label column), as Row stacks.
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const line = (role: "success" | "caution", text: string) => {
    return (
      <View
        key={text}
        style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <Icon name={role === "success" ? "done" : "caution"} color={r[role].ink} weight="medium" />
        <Text
          style={{
            flex: 1,
            color: r[role].ink,
            fontSize: typeScale.subhead.size,
            lineHeight: typeScale.subhead.line,
            fontWeight: "600",
          }}
        >
          {text}
        </Text>
      </View>
    );
  };
  const warn = (text: string) => line("caution", text);
  const rows = lead ? [lead, ...fieldRows] : fieldRows;
  const lines = !!(status || counts || needs.length || faults.length);
  const laid = useSeenTo(rows, lines, onSeenTo);
  // U3.3 fix (native feel): an inset grouped list, fill only with no outline; hairline separators sit between rows and
  // above the first, never after the last.
  return (
    <View
      style={{
        gap: GAP,
        padding: PADDING,
        borderRadius: 22,
        // C3.2: a held last row's ground reaches the sides, and would pass the corner by under a point.
        overflow: "hidden",
        backgroundColor: t.surface,
      }}
    >
      <Text
        ref={heading}
        onLayout={laid("")}
        accessibilityRole="header"
        style={{
          color: t.text,
          fontSize: typeScale.title3.size,
          lineHeight: typeScale.title3.line,
          fontWeight: "600",
        }}
      >
        {title}
      </Text>
      {/* S-888 (40): not drawn with nothing in it, or the gap under the title would be there twice. */}
      {lines ? (
        <View onLayout={laid("lines")} style={{ gap: 4 }}>
          {status ? <StatusRow {...status} /> : null}
          {counts ? <Rise key={counts}>{line("success", counts)}</Rise> : null}
          {needs.length
            ? line("caution", `Still needs: ${needs.join(", ")}`)
            : null}
          {faults.map(warn)}
        </View>
      ) : null}
      <View>
        {rows.map((row) => {
          const spoken = `${row.label}, ${row.value}${row.fault ? `, ${row.fault}` : ""}${row.suggested ? ", suggested" : ""}`;
          const field = onEdit ? row.field : undefined;
          // S-177 fix: a row with its own action is not one element, so its button stays its own control.
          const stack = !!(row.fault || row.action);
          // S-888 (63): the mark stands beside a value that fits on one line there, and else under it: on the smallest iPhone a
          // name broke inside the word to make room.
          const beside = !!row.suggested && !stack && !large;
          const mark = <>{row.suggested ? <ProvenanceTag from="suggested" /> : null}</>;
          const value = (
            <Text
              style={{
                ...(stack || large ? null : beside ? { flexShrink: 1 } : rowFill),
                color: row.missing ? r.caution.ink : t.text,
                fontSize: typeScale.callout.size,
                lineHeight: typeScale.callout.line,
                fontWeight: "600",
              }}
            >
              {row.value}
            </Text>
          );
          const parts = (
            <>
            <Text
              style={{
                width: large ? undefined : 112,
                color: t.muted,
                fontSize: typeScale.subhead.size,
                lineHeight: typeScale.subhead.line,
              }}
            >
              {row.label}
            </Text>
            {/* U2.3c (D-60): an owed field's amber "Not set" follows the caution icon, as the needs line does. */}
            {row.missing ? <Icon name="caution" size={16} color={r.caution.ink} /> : null}
            {stack ? (
              <View style={{ ...(large ? { alignSelf: "stretch" } : rowFill), gap: 4 }}>
                {value}
                {row.fault ? warn(row.fault) : null}
                {row.action ? (
                  // The text button's own padding sits outside the column, so its words line up with the value's.
                  <View style={{ alignSelf: "flex-start", marginLeft: -16 }}>
                    <Button plain title={row.action.title} hint={row.action.hint} onPress={row.action.onPress} />
                  </View>
                ) : null}
              </View>
            ) : beside ? (
              <View style={{ ...rowFill, flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 12, rowGap: 4 }}>
                {value}
                {mark}
              </View>
            ) : (
              value
            )}
            {beside ? null : mark}
            </>
          );
          const body = (
          <View
            key={row.label}
            accessible={!field && !row.action}
            accessibilityLabel={field || row.action ? undefined : spoken}
            onLayout={laid(row.label)}
            style={{
              flexDirection: "row",
              alignItems: stack ? "flex-start" : "center",
              gap: 12,
              minHeight: 48,
              paddingVertical: 8,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderColor: t.separator,
            }}
          >
            {large ? <View style={{ flex: 1, alignItems: "flex-start", gap: 4 }}>{parts}</View> : parts}
            {field ? <Icon name="chevron-right" color={t.muted} /> : null}
          </View>
          );
          if (!field || !onEdit) return body;
          return (
            <PressableScale
              key={row.label}
              accessibilityRole="button"
              accessibilityLabel={`Change ${spoken}`}
              onPress={() => onEdit(field)}
              highlight={PADDING}
            >
              {body}
            </PressableScale>
          );
        })}
        {emergency ? <EmergencyRow {...emergency} /> : null}
      </View>
    </View>
  );
}

/**
 * U3.3 fix (native feel): the Emergency row of the grouped list, the whole row a switch (C2.2: the kit's SwitchRow, which
 * was this row), under the same hairline as the rows above it.
 */
function EmergencyRow({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return <SwitchRow label="Emergency" on={on} onChange={onChange} separator bleed={PADDING} />;
}

/**
 * U3.3 fix (hierarchy): the one status row of a logged entry: an icon and a label, with one line under it on what to
 * do. The same row heads the log sheet's entry (LogConfirmCard `status`) and the case page's Log area
 * (features/case/FinishCase.tsx), so a changed case reads the same in both places. `done` (a filed case) draws the
 * success role and its tick; anything else is a state to act on, the caution role with its icon (amber, never red or
 * purple, D-60).
 */
export function StatusRow({
  title,
  detail,
  done = false,
}: {
  title: string;
  detail?: string;
  done?: boolean;
}) {
  const t = useTheme();
  const r = roles(t);
  const ink = done ? r.success.ink : r.caution.ink;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon name={done ? "done" : "caution"} color={ink} weight="medium" />
        <Text
          style={{
            flex: 1,
            color: ink,
            fontSize: typeScale.subhead.size,
            lineHeight: typeScale.subhead.line,
            fontWeight: "600",
          }}
        >
          {title}
        </Text>
      </View>
      {detail ? (
        // Under the label: an icon-wide spacer and the same gap, so the words line up.
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ width: 18 }} />
          <Text
            style={{
              flex: 1,
              color: t.muted,
              fontSize: typeScale.subhead.size,
              lineHeight: typeScale.subhead.line,
            }}
          >
            {detail}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
