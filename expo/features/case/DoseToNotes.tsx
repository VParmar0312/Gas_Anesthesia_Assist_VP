import React, { useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice } from "../../components/ui";
import { useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import {
  addDoseToNotes,
  currentCase,
  doseOnNotes,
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

function DoseButton({ drug }: { drug: { name: string; dose: string } }) {
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const today = useLocalDay();
  const [said, setSaid] = useState("");
  const c = currentCase(cases, today).current;
  if (!loaded || error || !c) return null;
  const name = c.draft.procedure ?? "your case";
  if (doseOnNotes(c, drug))
    return (
      <Button
        subtle
        title={`Dose in case notes · open ${name}`}
        onPress={() => router.push(`/case/${c.id}`)}
      />
    );
  const add = async () => {
    let full = false;
    try {
      await workspaceStore.update((all) =>
        all.map((x) => {
          if (x.id !== c.id) return x;
          const r = addDoseToNotes(x, drug, new Date());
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
  return (
    <>
      <Button
        subtle
        title={`Dose to case notes · ${name}`}
        hint="Copies this page's dose line, word for word, into the case notes."
        onPress={() => void add()}
      />
      {said ? <Notice error>{said}</Notice> : null}
    </>
  );
}
