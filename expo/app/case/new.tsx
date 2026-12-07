/**
 * W-03: start a case from one detail — a case name, a board line, or text naming the attending. The text is read on
 * this phone (identifiers dropped, D-07) and every matched setup adds its checklist. More inputs come with W-04.
 */
import React, { useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Choice,
  Field,
  Notice,
  Screen,
  Txt,
} from "../../components/ui";
import { acgmeCaseStore, useStore, workspaceStore } from "../../services/data";
import { defaultsFrom, staffNames } from "../../content/acgme/quickLog";
import { startFromText } from "../../content/caseWorkspace";
import { checklistFor } from "../../content/caseChecklists";
import { checklistsForLabel } from "../../content/boardChecklists";
import { caseSetups } from "../../content/caseSetups";
import { localDate } from "../../features/QuickLog";

const tomorrow = (today: string) => {
  const d = new Date(`${today}T12:00:00`);
  d.setDate(d.getDate() + 1);
  return localDate(d);
};

export default function NewCase() {
  const router = useRouter();
  const { data: cases } = useStore(acgmeCaseStore);
  const [text, setText] = useState("");
  const [when, setWhen] = useState("Tomorrow");
  const [note, setNote] = useState("");
  const today = localDate();
  return (
    <Screen
      title="Start a case"
      subtitle="One detail is enough; add the rest later"
      back
    >
      {note ? <Notice>{note}</Notice> : null}
      <Field
        label="Case, board line or attending"
        value={text}
        onChange={setText}
      />
      <Txt muted size={13}>
        For example “lap chole”, “0730 TKA spinal Okafor” or “repeat C-section”.
        Leave out patient names and numbers; anything that looks like one is
        removed on this phone.
      </Txt>
      <Choice
        label="When"
        options={["Today", "Tomorrow"]}
        value={when}
        onChange={setWhen}
      />
      <AsyncButton
        title="Start the case"
        action={async () => {
          const date = when === "Today" ? today : tomorrow(today);
          const d = defaultsFrom(cases, today);
          const id = `case-${Date.now()}`;
          const r = startFromText(
            text,
            date,
            { yearInProgram: d.yearInProgram, site: d.site },
            staffNames(cases, undefined),
            id,
            new Date(),
            checklistFor,
            (s) =>
              (caseSetups.find((x) => x.id === s)?.title ?? s).replace(
                /: case setup$/,
                "",
              ),
            (label) => checklistsForLabel(label).map((k) => k.setupId),
          );
          if (!r) throw Error("Type a case name, for example “lap chole”.");
          await workspaceStore.update((v) => [r.case, ...v]);
          if (r.removed)
            setNote(
              `Removed ${r.removed} possible identifier${r.removed === 1 ? "" : "s"}.`,
            );
          router.replace(`/case/${id}`);
        }}
      />
    </Screen>
  );
}
