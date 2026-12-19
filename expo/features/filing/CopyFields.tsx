/**
 * D-27: the copy-fields fallback (ADR-001 §7, option D). When ACGME's form no longer matches Gas's field map, Gas
 * fills nothing and shows every value as selectable text, in form order, so the resident can file by hand. Each value
 * has a one-tap Copy button (expo-clipboard on the phone, the browser clipboard on the web; D-27a).
 */
import React, { useState } from "react";
import { Text } from "react-native";
import * as Clipboard from "expo-clipboard";
import { Button, Card, Notice, Txt, useTheme } from "../../components/ui";
import { independence } from "../../content/acgme/independence";
import { typeScale } from "../../constants/theme";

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
  const t = useTheme();
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <>
      <Notice caution>
        {intro ??
          `ACGME's form has changed since Gas's field map was made, so Gas will not fill it. Copy each value below into the form for ${caseId}. What changed: ${problems.join("; ")}.`}
      </Notice>
      {fields.map((f) => (
        <Card key={f.label}>
          <Txt muted size={13}>
            {f.label}
          </Txt>
          <Text
            selectable
            style={{ color: t.text, fontSize: typeScale.body.size, fontWeight: "600" }}
          >
            {f.text}
          </Text>
          <Button
            subtle
            title={copied === f.label ? "Copied" : `Copy ${f.label}`}
            onPress={() =>
              Clipboard.setStringAsync(f.text)
                .then((ok) => setCopied(ok === false ? null : f.label))
                .catch(() => setCopied(null))
            }
          />
        </Card>
      ))}
      <Txt muted size={13}>
        {independence}
      </Txt>
    </>
  );
}
