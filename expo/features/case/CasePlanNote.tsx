import * as Clipboard from "expo-clipboard";
import React, { useState } from "react";
import { Button, Field, Heading, Txt } from "../../components/ui";
import type { GasCase } from "../../content/caseWorkspace";
import { planNote } from "../../content/planNote";

/**
 * E-28: the anesthetic plan note from the case's own entries, edited here before it is copied. Edits are not stored:
 * the case keeps its plan, and "Start over" rebuilds the note from it.
 */
export function CasePlanNote({ c }: { c: GasCase }) {
  const built = planNote(c);
  const [text, setText] = useState(built);
  const [copied, setCopied] = useState(false);
  if (!built) return null;
  return (
    <>
      <Heading>Plan note</Heading>
      <Txt muted size={15}>
        {
          "From this case’s plan and ACGME fields. Edit it, then copy it where you need it."
        }
      </Txt>
      <Field
        label="Plan note"
        value={text}
        onChange={(v) => {
          setText(v);
          setCopied(false);
        }}
        multiline
      />
      <Button
        title={copied ? "Copied" : "Copy note"}
        onPress={() =>
          void Clipboard.setStringAsync(text)
            .then(() => setCopied(true))
            .catch(() => setCopied(false))
        }
      />
      {text !== built ? (
        <Button
          subtle
          title="Start over from the case"
          onPress={() => {
            setText(built);
            setCopied(false);
          }}
        />
      ) : null}
    </>
  );
}
