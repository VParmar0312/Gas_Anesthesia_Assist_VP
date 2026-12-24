import * as Clipboard from "expo-clipboard";
import React, { useState } from "react";
import { Button, Field, Heading, Notice, Txt } from "../../components/ui";
import { staffNames } from "../../content/acgme/quickLog";
import { cleanNote } from "../../content/attendingMessage";
import { caseStaff, type GasCase } from "../../content/caseWorkspace";
import { planNote } from "../../content/planNote";
import { acgmeCaseStore, attendingPrefsStore, useStore, workspaceStore } from "../../services/data";

/**
 * E-28: the anesthetic plan note from the case's own entries, edited here before it is copied. Edits are not stored:
 * the case keeps its plan, and "Start over" rebuilds the note from it.
 */
export function CasePlanNote({ c }: { c: GasCase }) {
  const { data: cases } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const built = planNote(c);
  // Until it is edited the note follows the case, so a suggestion confirmed meanwhile is in it.
  const [edited, setEdited] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  if (!built) return null;
  const text = edited ?? built;
  const edit = (next?: string) => {
    setEdited(next);
    setCopied(false);
    setNote("");
  };
  /** S-702: an edit is checked first. What it lost is shown, and the next tap copies what is on the screen. */
  const copy = async () => {
    if (text !== built) {
      const { text: clean, taken } = cleanNote(text, built, [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)]);
      if (taken) {
        edit(clean);
        return setNote(`Taken out: ${taken}. Read it again, then tap once more.`);
      }
    }
    setNote("");
    await Clipboard.setStringAsync(text).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };
  return (
    <>
      <Heading>Plan note</Heading>
      <Txt muted size={15}>
        {
          "From this case’s plan and ACGME fields. Edit it, then copy it where you need it."
        }
      </Txt>
      <Field label="Plan note" value={text} onChange={edit} multiline />
      {note ? <Notice caution>{note}</Notice> : null}
      <Button title={copied ? "Copied" : "Copy note"} onPress={() => void copy()} />
      {text !== built ? <Button subtle title="Start over from the case" onPress={() => edit()} /> : null}
    </>
  );
}
