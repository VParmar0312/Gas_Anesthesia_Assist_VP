import React from "react";
import { Text, View } from "react-native";
import { useTheme } from "../ui";
import { AlertCircle, CheckCircle2 } from "../ui/icons";
import { roles, typeScale } from "../../constants/theme";
import { ProvenanceTag } from "./ProvenanceTag";

/**
 * The log entry before it is saved (04 §5.7): what it counts toward, then every ACGME field in the form's order.
 * No field is hidden; one that is owed says "Not set" in the caution role with its icon. Display only: the buttons
 * belong to the sheet that shows it.
 */
export function LogConfirmCard({
  title,
  rows,
  counts,
  needs = [],
  faults = [],
}: {
  title: string;
  rows: readonly {
    label: string;
    value: string;
    suggested?: true;
    missing?: true;
  }[];
  counts?: string;
  needs?: readonly string[];
  faults?: readonly string[];
}) {
  const t = useTheme();
  const r = roles(t);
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
  return (
    <View
      style={{
        gap: 12,
        padding: 16,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: t.line,
        backgroundColor: t.surface,
      }}
    >
      <Text
        accessibilityRole="header"
        style={{
          color: t.text,
          fontSize: typeScale.title3.size,
          lineHeight: typeScale.title3.line,
          fontWeight: "700",
        }}
      >
        {title}
      </Text>
      <View style={{ gap: 4 }}>
        {counts ? line("success", counts) : null}
        {needs.length
          ? line("caution", `Still needs: ${needs.join(", ")}`)
          : null}
        {faults.map((f) => line("caution", f))}
      </View>
      <View style={{ borderTopWidth: 1, borderColor: t.line }}>
        {rows.map((row) => (
          <View
            key={row.label}
            accessible
            accessibilityLabel={`${row.label}, ${row.value}${row.suggested ? ", suggested" : ""}`}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              minHeight: 48,
              paddingVertical: 8,
              borderBottomWidth: 1,
              borderColor: t.line,
            }}
          >
            <Text
              style={{
                width: 112,
                color: t.muted,
                fontSize: typeScale.subhead.size,
                lineHeight: typeScale.subhead.line,
              }}
            >
              {row.label}
            </Text>
            {/* U2.3c (D-60): an owed field's amber "Not set" follows the caution icon, as the needs line does. */}
            {row.missing ? <AlertCircle size={16} color={r.caution.ink} strokeWidth={2} /> : null}
            <Text
              style={{
                flex: 1,
                color: row.missing ? r.caution.ink : t.text,
                fontSize: typeScale.callout.size,
                lineHeight: typeScale.callout.line,
                fontWeight: "600",
              }}
            >
              {row.value}
            </Text>
            {row.suggested ? <ProvenanceTag from="suggested" /> : null}
          </View>
        ))}
      </View>
    </View>
  );
}
