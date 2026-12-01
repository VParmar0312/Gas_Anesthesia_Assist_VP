/**
 * D-27: the copy-fields fallback (ADR-001 §7, option D). When ACGME's form no longer matches Gas's field map, Gas
 * fills nothing and shows every value as selectable text, in form order, so the resident can file by hand. On the
 * web a Copy button uses the browser clipboard; one-tap copy on the phone needs expo-clipboard (row D-27a).
 */
import React, { useState } from "react";
import { Platform, Text } from "react-native";
import { Button, Card, Notice, Txt, useTheme } from "../../components/ui";
import { independence } from "../../content/acgme/independence";

type Clip = { writeText: (s: string) => Promise<void> };
const webClipboard = (): Clip | undefined =>
  Platform.OS === "web"
    ? (globalThis as unknown as { navigator?: { clipboard?: Clip } }).navigator
        ?.clipboard
    : undefined;

export default function CopyFields({
  caseId,
  fields,
  problems,
}: {
  caseId: string;
  fields: { label: string; text: string }[];
  problems: string[];
}) {
  const t = useTheme();
  const clip = webClipboard();
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <>
      <Notice>
        {`ACGME's form has changed since Gas's field map was made, so Gas will not fill it. Copy each value below into the form for ${caseId}. What changed: ${problems.join("; ")}.`}
      </Notice>
      {fields.map((f) => (
        <Card key={f.label}>
          <Txt muted size={13}>
            {f.label}
          </Txt>
          <Text
            selectable
            style={{ color: t.text, fontSize: 18, fontWeight: "600" }}
          >
            {f.text}
          </Text>
          {clip ? (
            <Button
              subtle
              title={copied === f.label ? "Copied" : "Copy"}
              onPress={() =>
                clip
                  .writeText(f.text)
                  .then(() => setCopied(f.label))
                  .catch(() => setCopied(null))
              }
            />
          ) : null}
        </Card>
      ))}
      <Txt muted size={13}>
        {independence}
      </Txt>
    </>
  );
}
