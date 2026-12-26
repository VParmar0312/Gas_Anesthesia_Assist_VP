import * as Clipboard from "expo-clipboard";
import React, { useMemo, useState } from "react";
import { Button, Field, Heading, Notice, Txt } from "../../components/ui";
import { staffNames } from "../../content/acgme/quickLog";
import { caseStaff, type GasCase } from "../../content/caseWorkspace";
import { cleanNote, describeTaken } from "../../content/planCheck";
import { cleanPlan, planNote } from "../../content/planNote";
import { acgmeCaseStore, attendingPrefsStore, useStore, workspaceStore } from "../../services/data";

/**
 * E-28: the anesthetic plan note from the case's own entries, edited here before it is copied. Edits are not stored:
 * the case keeps its plan, and "Start over" rebuilds the note from it.
 */
export function CasePlanNote({ c }: { c: GasCase }) {
  const { data: cases } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const staff = useMemo(() => [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)], [logged, c.draft, cases, prefs]);
  // S-737: what the case keeps is checked before it is shown here, so an unedited note is as clean as an edited one.
  const { built, left } = useMemo(() => {
    const r = cleanPlan(c, staff);
    return { built: planNote(r.c), left: describeTaken(r.taken) };
  }, [c, staff]);
  // Until it is edited the note follows the case, so a suggestion confirmed meanwhile is in it.
  const [edited, setEdited] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [lost, setLost] = useState("");
  if (!built) return null;
  const text = edited ?? built;
  const note = lost || (left && `Taken out: ${left}. Read the note before you copy it.`);
  const edit = (next?: string) => {
    setEdited(next);
    setCopied(false);
    setLost("");
  };
  /** S-702: an edit is checked first. What it lost is shown, and the next tap copies what is on the screen. */
  const copy = async () => {
    if (text !== built) {
      const { text: clean, taken } = cleanNote(text, built, staff);
      if (taken) {
        edit(clean);
        return setLost(`Taken out: ${taken}. Read it again, then tap once more.`);
      }
    }
    setLost("");
    await Clipboard.setStringAsync(text).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };
  return (
    <>
      <Heading>Plan note</Heading>
      <Txt muted role="body">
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
