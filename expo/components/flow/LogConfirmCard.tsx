import React from "react";
import { Platform, StyleSheet, Switch, Text, View, useWindowDimensions } from "react-native";
import { Pressable } from "../../features/Pressable";
import { Button, PressableScale, useTheme } from "../ui";
import { Rise } from "../ui/Appear";
import { ACCESSIBILITY_SCALE } from "../ui/Row";
import { AlertCircle, CheckCircle2, ChevronRight } from "../ui/icons";
import { radius, roles, typeScale } from "../../constants/theme";
import { ProvenanceTag } from "./ProvenanceTag";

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
}) {
  const t = useTheme();
  const r = roles(t);
  // S-274: at large text a value sits under its label (no fixed label column), as Row stacks.
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const line = (role: "success" | "caution", text: string) => {
    const Icon = role === "success" ? CheckCircle2 : AlertCircle;
    return (
      <View
        key={text}
        style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <Icon size={18} color={r[role].ink} strokeWidth={2} />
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
  // U3.3 fix (native feel): an inset grouped list, fill only with no outline; hairline separators sit between rows and
  // above the first, never after the last.
  return (
    <View
      style={{
        gap: 12,
        padding: 16,
        borderRadius: 22,
        backgroundColor: t.surface,
      }}
    >
      <Text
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
      <View style={{ gap: 4 }}>
        {status ? <StatusRow {...status} /> : null}
        {counts ? <Rise key={counts}>{line("success", counts)}</Rise> : null}
        {needs.length
          ? line("caution", `Still needs: ${needs.join(", ")}`)
          : null}
        {faults.map(warn)}
      </View>
      <View>
        {rows.map((row) => {
          const spoken = `${row.label}, ${row.value}${row.fault ? `, ${row.fault}` : ""}${row.suggested ? ", suggested" : ""}`;
          const field = onEdit ? row.field : undefined;
          // S-177 fix: a row with its own action is not one element, so its button stays its own control.
          const stack = !!(row.fault || row.action);
          const value = (
            <Text
              style={{
                flex: stack || large ? undefined : 1,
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
            {row.missing ? <AlertCircle size={16} color={r.caution.ink} strokeWidth={2} /> : null}
            {stack ? (
              <View style={{ flex: large ? undefined : 1, alignSelf: large ? "stretch" : undefined, gap: 4 }}>
                {value}
                {row.fault ? warn(row.fault) : null}
                {row.action ? (
                  // The text button's own padding sits outside the column, so its words line up with the value's.
                  <View style={{ alignSelf: "flex-start", marginLeft: -16 }}>
                    <Button plain title={row.action.title} hint={row.action.hint} onPress={row.action.onPress} />
                  </View>
                ) : null}
              </View>
            ) : (
              value
            )}
            {row.suggested ? <ProvenanceTag from="suggested" /> : null}
            </>
          );
          const body = (
          <View
            key={row.label}
            accessible={!field && !row.action}
            accessibilityLabel={field || row.action ? undefined : spoken}
            style={{
              flexDirection: "row",
              alignItems: stack ? "flex-start" : "center",
              gap: 12,
              minHeight: 48,
              paddingVertical: 8,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderColor: t.line,
            }}
          >
            {large ? <View style={{ flex: 1, alignItems: "flex-start", gap: 4 }}>{parts}</View> : parts}
            {field ? <ChevronRight size={18} color={t.muted} strokeWidth={2} /> : null}
          </View>
          );
          if (!field || !onEdit) return body;
          return (
            <PressableScale
              key={row.label}
              accessibilityRole="button"
              accessibilityLabel={`Change ${spoken}`}
              onPress={() => onEdit(field)}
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
 * U3.3 fix (native feel): the Emergency row of the grouped list. The whole row is the switch (one 48 pt target, read as
 * "Emergency, switch, on"); on iOS the knob is the system switch, elsewhere a drawn track and knob. Teal is the "on"
 * colour (D-60: teal is the action; red is kept for crisis and destructive).
 */
function EmergencyRow({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Emergency"
      accessibilityState={{ checked: on }}
      aria-checked={on}
      onPress={() => onChange(!on)}
      style={({ pressed }) => ({
        flexDirection: large ? "column" : "row",
        alignItems: large ? "flex-start" : "center",
        gap: 12,
        minHeight: 48,
        paddingVertical: 8,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderColor: t.line,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <Text
        style={{
          flex: large ? undefined : 1,
          color: t.text,
          fontSize: typeScale.callout.size,
          lineHeight: typeScale.callout.line,
          fontWeight: "600",
        }}
      >
        Emergency
      </Text>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {Platform.OS === "ios" ? (
          <Switch value={on} trackColor={{ true: t.accent, false: t.line }} />
        ) : (
          <View
            style={{
              width: 44,
              height: 26,
              borderRadius: radius.pill,
              padding: 2,
              justifyContent: "center",
              alignItems: on ? "flex-end" : "flex-start",
              backgroundColor: on ? t.accent : t.line,
            }}
          >
            <View style={{ width: 22, height: 22, borderRadius: radius.pill, backgroundColor: t.onHero }} />
          </View>
        )}
      </View>
    </Pressable>
  );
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
  const Icon = done ? CheckCircle2 : AlertCircle;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Icon size={18} color={ink} strokeWidth={2} />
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
