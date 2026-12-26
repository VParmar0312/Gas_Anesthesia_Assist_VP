/**
 * D-27: the copy-fields fallback (ADR-001 §7, option D). When ACGME's form no longer matches Gas's field map, Gas
 * fills nothing and shows every value as selectable text, in form order, so the resident can file by hand. Each value
 * has a one-tap Copy button (expo-clipboard on the phone, the browser clipboard on the web; D-27a).
 *
 * U3.4 (S-058): the values are one list (RowGroup: one surface, hairlines between rows), each row its label, its value
 * and a borderless Copy text button in the accent colour (the pattern of the capture sheet's Paste): at least 44 x 44
 * pt (the glove target's height in glove mode), a button to VoiceOver and the web, named "Copy <label>", and
 * "Copied <label>" after a copy, so a screen reader hears the confirmation the eye sees.
 */
import React, { useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { Pressable } from "../Pressable";
import * as Clipboard from "expo-clipboard";
import { Notice, RowGroup, Txt, useGlove, useTheme } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { independence } from "../../content/acgme/independence";
import { metrics, rowFill, typeScale } from "../../constants/theme";

function CopyRow({
  label,
  text,
  copied,
  onCopy,
}: {
  label: string;
  text: string;
  copied: boolean;
  onCopy: () => void;
}) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  // From xxxLarge up the Copy button moves under the value, as a row's value does (components/ui/Row.tsx).
  const stacked = fontScale >= ACCESSIBILITY_SCALE;
  return (
    <View
      style={{
        flexDirection: stacked ? "column" : "row",
        alignItems: stacked ? "flex-start" : "center",
        gap: stacked ? 4 : 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        minHeight: glove ? metrics.gloveTarget : metrics.target,
      }}
    >
      <View style={{ ...(stacked ? null : rowFill), gap: 2 }}>
        <Txt muted role="secondary">
          {label}
        </Txt>
        <Text
          selectable
          style={{ color: t.text, fontSize: typeScale.body.size, fontWeight: "600" }}
        >
          {text}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copied ? `Copied ${label}` : `Copy ${label}`}
        onPress={onCopy}
        style={({ pressed }) => ({
          minHeight: glove ? metrics.gloveTarget : 44,
          minWidth: 44,
          alignItems: "center",
          justifyContent: "center",
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Text style={{ color: t.accent, fontSize: typeScale.callout.size, fontWeight: "600" }}>
          {copied ? "Copied" : "Copy"}
        </Text>
      </Pressable>
    </View>
  );
}

export default function CopyFields({
  caseId,
  fields,
  problems,
  intro,
}: {
  caseId: string;
  fields: { label: string; text: string }[];
  problems: string[];
  /** Replaces the "form has changed" notice when the list is offered for another reason (D-22). */
  intro?: string;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <>
      <Notice caution>
        {intro ??
          `ACGME's form has changed since Gas's field map was made, so Gas will not fill it. Copy each value below into the form for ${caseId}. What changed: ${problems.join("; ")}.`}
      </Notice>
      <RowGroup>
        {fields.map((f) => (
          <CopyRow
            key={f.label}
            label={f.label}
            text={f.text}
            copied={copied === f.label}
            onCopy={() =>
              Clipboard.setStringAsync(f.text)
                .then((ok) => setCopied(ok === false ? null : f.label))
                .catch(() => setCopied(null))
            }
          />
        ))}
      </RowGroup>
      <Txt muted role="secondary">
        {independence}
      </Txt>
    </>
  );
}
