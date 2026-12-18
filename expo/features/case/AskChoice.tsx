import React, { useState } from "react";
import { Button, Choice, Field, Notice } from "../../components/ui";
import { displayStatus } from "../../content/caseNow";
import {
  answerAsk,
  askAllowed,
  askHasOther,
  type CaseAsk,
  type GasCase,
} from "../../content/caseWorkspace";
import {
  acgmeCaseStore,
  filingStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { editCaseFields } from "../../services/workspaceLog";
import { saveCase } from "./saveCase";

const OTHER = "Other";

/** E-27: a question from the case builder: its options, plus "Other" for any value the form accepts (or a typed one). */
export function AskChoice({ c, a }: { c: GasCase; a: CaseAsk }) {
  const [other, setOther] = useState(false);
  const [typed, setTyped] = useState("");
  const { data: filing } = useStore(filingStore);
  const [failed, setFailed] = useState(false);
  const answer = (v: string, isOther: boolean) => {
    setFailed(false);
    // Preserve the local answer without modifying a submitted or confirmed record.
    if (
      ["submitted", "filed", "changed"].includes(
        displayStatus(c, filing[c.draft.caseId]?.status),
      )
    ) {
      void saveCase(c.id, (x) =>
        answerAsk(x, a.field, v, new Date(), isOther),
      ).catch(() => setFailed(true));
      return;
    }
    void editCaseFields(
      workspaceStore,
      acgmeCaseStore,
      c.id,
      (x) => answerAsk(x, a.field, v, new Date(), isOther),
      [a.field],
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
