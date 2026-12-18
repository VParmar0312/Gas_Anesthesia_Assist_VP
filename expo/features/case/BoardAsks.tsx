import React from "react";
import { AsyncButton } from "../../components/ui";
import { boardAsa } from "../../content/boardAsa";
import { displayStatus } from "../../content/caseNow";
import { answerAsk, type GasCase } from "../../content/caseWorkspace";
import {
  acgmeCaseStore,
  filingStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { editCaseFields } from "../../services/workspaceLog";
import { AskChoice } from "./AskChoice";
import { Details } from "./Details";

/** D-33a: ASA and the age band a board line did not give, asked before the case is logged. */
function BoardClassConfirmation({ c }: { c: GasCase }) {
  const { data: filing } = useStore(filingStore);
  const hint = boardAsa(c.draft.procedure);
  if (
    !hint ||
    !c.asks?.some((a) => a.board && a.field === "asa") ||
    ["submitted", "filed", "changed"].includes(
      displayStatus(c, filing[c.draft.caseId]?.status),
    )
  )
    return null;
  return (
    <AsyncButton
      title={hint.title}
      action={() =>
        editCaseFields(
          workspaceStore,
          acgmeCaseStore,
          c.id,
          (x) => {
            if (
              x.draft.kind !== "procedure" ||
              x.draft.procedure !== c.draft.procedure ||
              !x.asks?.some((a) => a.board && a.field === "asa") ||
              x.filedAt
            )
              return x;
            const answered = answerAsk(
              x,
              "asa",
              String(hint.patch.asa),
              new Date(),
            );
            if (answered === x || answered.draft.kind !== "procedure") return x;
            return { ...answered, draft: { ...answered.draft, ...hint.patch } };
          },
          Object.keys(hint.patch),
        )
      }
    />
  );
}

export function BoardAsks({ c }: { c: GasCase }) {
  const asks = (c.asks ?? []).filter((a) => a.board);
  if (!asks.length) return null;
  return (
    <>
      <BoardClassConfirmation c={c} />
      <Details
        title={`Before logging\n${asks.map((a) => (a.field === "asa" ? "ASA" : a.field === "ageBand" ? "Age band" : a.question.replace(/\?$/, ""))).join(", ")}`}
      >
        {asks.map((a) => (
          <AskChoice key={a.field} c={c} a={a} />
        ))}
      </Details>
    </>
  );
}
