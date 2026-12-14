import React, { useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice } from "../../components/ui";
import { useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import {
  addLineToNotes,
  currentCase,
  doseNoteLine,
  lineOnNotes,
} from "../../content/caseNow";
import { feel } from "../../services/haptics";
import { Private } from "../AppLock";

/**
 * S-054 (owner feedback run 137): on a drug page, while today's case is open, one tap copies the page's dose line into
 * the case notes, word for word. Nothing is added without the tap (D-51); once there, the button opens the case.
 */
export function DoseToNotes({
  drug,
}: {
  drug: { name: string; dose: string };
}) {
  return (
    <Private fallback={null}>
      <DoseButton drug={drug} />
    </Private>
  );
}

/** S-054: the ABG worksheet's typed values into the case notes (content/caseNow.ts abgNoteLine); same rules. */
export function ReadingToNotes({ line }: { line: string | null }) {
  return (
    <Private fallback={null}>
      <ReadingButton line={line} />
    </Private>
  );
}

/** The open case, whether the line is already in its notes, and the tap that adds it (once; never past the cap). */
function useLineToNotes(line: string | null) {
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const today = useLocalDay();
  const [said, setSaid] = useState("");
  const c = currentCase(cases, today).current;
  if (!loaded || error || !c) return null;
  if (!line) return null;
  const add = async () => {
    let full = false;
    try {
      await workspaceStore.update((all) =>
        all.map((x) => {
          if (x.id !== c.id) return x;
          const r = addLineToNotes(x, line, new Date());
          full = r.reason === "full";
          return r.case;
        }),
      );
      setSaid(
        full
          ? "Not added: the case notes are full. Shorten them on the case page."
          : "",
      );
      feel(full ? "saveFailed" : "draftSaved");
    } catch {
      setSaid("Not added: the case could not be saved. Try again.");
      feel("saveFailed");
    }
  };
  return {
    name: c.draft.procedure ?? "your case",
    on: lineOnNotes(c, line),
    open: () => router.push(`/case/${c.id}`),
    add,
    said,
  };
}

function DoseButton({ drug }: { drug: { name: string; dose: string } }) {
  const n = useLineToNotes(doseNoteLine(drug));
  if (!n) return null;
  const { name } = n;
  if (n.on)
    return (
      <Button
        subtle
        title={`Dose in case notes · open ${name}`}
        onPress={n.open}
      />
    );
  return (
    <>
      <Button
        subtle
        title={`Dose to case notes · ${name}`}
        hint="Copies this page's dose line, word for word, into the case notes."
        onPress={() => void n.add()}
      />
      {n.said ? <Notice error>{n.said}</Notice> : null}
    </>
  );
}

function ReadingButton({ line }: { line: string | null }) {
  const n = useLineToNotes(line);
  if (!n) return null;
  const { name } = n;
  if (n.on)
    return (
      <Button
        subtle
        title={`Values in case notes · open ${name}`}
        onPress={n.open}
      />
    );
  return (
    <>
      <Button
        subtle
        title={`Values to case notes · ${name}`}
        hint="Copies the values you typed, as typed, into the case notes. The arithmetic stays here."
        onPress={() => void n.add()}
      />
      {n.said ? <Notice error>{n.said}</Notice> : null}
    </>
  );
}
