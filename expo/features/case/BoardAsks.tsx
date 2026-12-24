import React from "react";
import { AsyncButton } from "../../components/ui";
import { boardAsa } from "../../content/boardAsa";
import { isSent } from "../../content/acgme/filingStatus";
import { displayStatus } from "../../content/caseNow";
import { answerAsk, type GasCase } from "../../content/caseWorkspace";
import {
  caseRecords,
  filingStore,
  maybeSent,
  useStore,
} from "../../services/data";
import { editCaseFields } from "../../services/workspaceLog";
import { AskChoice } from "./AskChoice";
import { Details } from "./Details";
import { markRoom } from "./saveCase";
import { InRoom } from "./usePageState";

/** D-33a: ASA and the age band a board line did not give, asked before the case is logged. */
function BoardClassConfirmation({ c }: { c: GasCase }) {
  const { data: filing } = useStore(filingStore);
  const inRoom = React.useContext(InRoom);
  const hint = boardAsa(c.draft.procedure);
  if (
    !hint ||
    !c.asks?.some((a) => a.board && a.field === "asa") ||
    isSent({ status: displayStatus(c, filing[c.draft.caseId]?.status) })
  )
    return null;
  return (
    <AsyncButton
      title={hint.title}
      action={() => {
        if (inRoom) void markRoom(c.id);
        return editCaseFields(
          caseRecords,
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
          maybeSent,
        );
      }}
    />
  );
}

/** The board's open questions, named as the "Before logging" line names them ("ASA, Age band"). */
export function boardAskNames(c: GasCase): string {
  return (c.asks ?? [])
    .filter((a) => a.board)
    .map((a) =>
      a.field === "asa"
        ? "ASA"
        : a.field === "ageBand"
          ? "Age band"
          : a.question.replace(/\?$/, ""),
    )
    .join(", ");
}

/**
 * U2.7: set inside the case page's preparation line, which already says "Before logging: …" and opens onto the
 * questions. There the one-tap class confirmation stays in view, and the questions show when the line is open,
 * without a second fold. null elsewhere (the OR tab keeps its own fold).
 */
export const BoardAsksInline = React.createContext<"open" | "closed" | null>(
  null,
);

/** `title`: for a case already on ACGME, where nothing is left to log. */
export function BoardAsks({ c, title = "Before logging" }: { c: GasCase; title?: string }) {
  const inline = React.useContext(BoardAsksInline);
  const asks = (c.asks ?? []).filter((a) => a.board);
  if (!asks.length) return null;
  if (inline)
    return (
      <>
        <BoardClassConfirmation c={c} />
        {inline === "open"
          ? asks.map((a) => <AskChoice key={a.field} c={c} a={a} />)
          : null}
      </>
    );
  return (
    <>
      <BoardClassConfirmation c={c} />
      <Details title={`${title}\n${boardAskNames(c)}`}>
        {asks.map((a) => (
          <AskChoice key={a.field} c={c} a={a} />
        ))}
      </Details>
    </>
  );
}
