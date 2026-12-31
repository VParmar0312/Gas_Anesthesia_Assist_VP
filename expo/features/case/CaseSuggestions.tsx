import React, { useState } from "react";
import { Button, Heading, Notice } from "../../components/ui";
import {
  caseMeasures,
  choicesFromParams,
  prefillFor,
  prefillFromParams,
} from "../../content/caseSizing";
import { caseToolExtras, type ExtraToolId } from "../../content/caseRisk";
import {
  FIELD_WORDS,
  suggestedFields,
  type GasCase,
} from "../../content/caseWorkspace";
import { toolDefinitions } from "../../content/tools";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { ResultDetails } from "../ResultDetails";
import { ToolPanel } from "../ToolPanel";
import { useHeldAnswers } from "../useHeldAnswers";
import { AskChoice } from "./AskChoice";

/**
 * E-33e (D-16, D-51): what the case builder suggested, marked as suggested: fields it filled that the resident has not
 * changed, its questions (one tap answers), and calculators with its reason. Nothing shows without a build.
 */
export function CaseSuggestions({ c }: { c: GasCase }) {
  // S-004 (spec 05 §5): a suggested calculator opens in place, as the tool row's chips do; the case stays on screen.
  const [inPlace, setInPlace] = useState<string | null>(null);
  const held = useHeldAnswers();
  const fields = suggestedFields(c);
  const asks = (c.asks ?? []).filter((a) => !a.board);
  const tools = (c.suggestedTools ?? [])
    .map((t) => ({
      ...t,
      tool: toolDefinitions.find((d) => d.id === t.toolId),
    }))
    .filter((t) => t.tool);
  if (
    !fields.length &&
    !asks.length &&
    !tools.length &&
    !c.checklist.some((i) => i.suggested)
  )
    return c.builds?.length ? <ResultDetails builds={c.builds} /> : null;
  const m = caseMeasures(c);
  return (
    <>
      <Heading>Suggested from the plan</Heading>
      <ResultDetails builds={c.builds} />
      {fields.length ? (
        <Notice caution>
          {`Suggested: ${fields.map((f) => FIELD_WORDS[f]).join(", ")}. Check before you log; undo is in this case's history.`}
        </Notice>
      ) : null}
      {asks.map((a) => (
        <AskChoice key={a.field} c={c} a={a} />
      ))}
      {tools.map(({ toolId, why, tool }) => (
        <Button
          key={toolId}
          subtle
          title={`${tool!.title} · Suggested${why ? `: ${why}` : ""}`}
          onPress={() => setInPlace(toolId)}
        />
      ))}
      {(() => {
        const open = tools.find((t) => t.toolId === inPlace)?.tool;
        if (!open) return null;
        // E-16: the same sex, creatinine and blood counts the case's own calculator links carry.
        const params = {
          ...prefillFor(open, m),
          ...caseToolExtras(c)[open.id as ExtraToolId]?.params,
        };
        return (
          <CaseEditorSheet
            title={open.title}
            dirty={false}
            typed={!!held[0]}
            closeLabel="Close"
            onCancel={() => {
              setInPlace(null);
              held[1](null);
            }}
          >
            <ToolPanel
              id={open.id}
              caseId={c.id}
              prefill={prefillFromParams(open, params)}
              answered={choicesFromParams(open, params)}
              held={held}
            />
          </CaseEditorSheet>
        );
      })()}
    </>
  );
}
