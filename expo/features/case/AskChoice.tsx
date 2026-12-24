import React, { useContext, useState } from "react";
import { Button, Choice, Field, Notice } from "../../components/ui";
import { displayStatus } from "../../content/caseNow";
import {
  answerAsk,
  askAllowed,
  askHasOther,
  type CaseAsk,
  type GasCase,
} from "../../content/caseWorkspace";
import { answerLogQuestion, savedFields } from "../../content/logQuestions";
import {
  caseRecords,
  filingStore,
  maybeSent,
  useStore,
} from "../../services/data";
import { editCaseFields } from "../../services/workspaceLog";
import { markRoom, saveCase } from "./saveCase";
import { InRoom } from "./usePageState";

const OTHER = "Other";

/** E-27: a question from the case builder: its options, plus "Other" for any value the form accepts (or a typed one). */
export function AskChoice({ c, a }: { c: GasCase; a: CaseAsk }) {
  const [other, setOther] = useState(false);
  const [typed, setTyped] = useState("");
  const { data: filing } = useStore(filingStore);
  const [failed, setFailed] = useState(false);
  const inRoom = useContext(InRoom);
  const answer = (v: string, isOther: boolean) => {
    setFailed(false);
    if (inRoom) void markRoom(c.id);
    // One submitted and not yet read on ACGME's list is not changed: its history keeps the answer (S-356). S-188: one read
    // there takes it, in Gas only, as from the log sheet, and reads Changed since filing.
    if (displayStatus(c, filing[c.draft.caseId]?.status) === "submitted") {
      void saveCase(c.id, (x) =>
        answerAsk(x, a.field, v, new Date(), isOther),
      ).catch(() => setFailed(true));
      return;
    }
    // S-456: through the log sheet's own answer for the class, so one typed with an E ("asa 4E") turns Emergency on.
    void editCaseFields(
      caseRecords,
      c.id,
      (x) =>
        a.field === "asa"
          ? answerLogQuestion(x, "asa", [v], new Date())
          : answerAsk(x, a.field, v, new Date(), isOther),
      (before, after) => savedFields(a.field, before, after),
      maybeSent,
    ).catch(() => setFailed(true));
  };
  const all = askAllowed(a.field);
  return (
    <>
      {failed && <Notice error>Could not save this answer. Try again.</Notice>}
      <Choice
        label={a.question}
        options={askHasOther(a) ? [...a.options, OTHER] : a.options}
        value={other ? OTHER : ""}
        onChange={(v) => (v === OTHER ? setOther(true) : answer(v, false))}
      />
      {other && all ? (
        <Choice
          label={`${a.question} Every value the ACGME form takes:`}
          options={all}
          value=""
          onChange={(v) => answer(v, true)}
        />
      ) : null}
      {other && !all ? (
        <>
          <Field
            label={`${a.question} Type it`}
            value={typed}
            onChange={setTyped}
          />
          <Button
            title="Save"
            disabled={!typed.trim()}
            onPress={() => answer(typed.trim(), true)}
          />
        </>
      ) : null}
    </>
  );
}
