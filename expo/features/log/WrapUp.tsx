/**
 * S-007 (06-FEATURES F09): the day wrap-up sheet. One card per case done today and not yet logged, each with its one
 * open question as chips; "Log all (n)" logs every case that then owes nothing. A case still owing a field is skipped
 * and stays under To finish (D-22). Filing stays a separate tap on the ready list (D-13, D-49).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { Button, Card, Notice, Txt } from "../../components/ui";
import { acgmeCaseStore, useStore, workspaceStore } from "../../services/data";
import { saveToLog } from "../../services/workspaceLog";
import { feel } from "../../services/haptics";
import { knownValues } from "../../content/acgme/quickLog";
import { useLocalDay } from "../../services/useServiceDay";
import { useCountLine, withCount } from "./useCountLine";
import {
  wrapUpCards,
  wrapUpCases,
  wrapUpPlan,
  type WrapAnswer,
} from "./wrapUpModel";

export function WrapUp() {
  const { data: workspace, loaded } = useStore(workspaceStore);
  const { data: log } = useStore(acgmeCaseStore);
  const countLine = useCountLine();
  const today = useLocalDay();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, WrapAnswer>>({});
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const [failed, setFailed] = useState("");
  const cases = loaded ? wrapUpCases(workspace, today) : [];
  if (!cases.length && !said) return null;
  const cards = wrapUpCards(cases, {
    attendings: knownValues(log, "attending"),
    sites: knownValues(log, "site"),
  });
  const plan = wrapUpPlan(cases, answers, new Date());
  const logAll = async () => {
    if (busy || !plan.ready.length) return;
    setBusy(true);
    setFailed("");
    try {
      const now = new Date();
      const byId = new Map(plan.cases.map((c) => [c.id, c]));
      // The answers go on the workspace cases first, so a case skipped here keeps them under To finish.
      await workspaceStore.update((v) => v.map((c) => byId.get(c.id) ?? c));
      const result = await saveToLog(
        workspaceStore,
        acgmeCaseStore,
        plan.ready,
        now,
        "ready",
      );
      feel("caseSaved");
      setSaid(
        withCount(
          `Logged ${plan.ready.length}.${plan.skipped.length ? ` ${plan.skipped.length} still to finish.` : ""} File them from Ready to file.`,
          countLine(result.before, result.log),
        ),
      );
      setAnswers({});
      setOpen(false);
    } catch (e) {
      feel("saveFailed");
      setFailed(e instanceof Error ? e.message : "Could not log. Try again.");
    } finally {
      setBusy(false);
    }
  };
  if (!open)
    return (
      <View style={{ gap: 8 }}>
        {said ? <Notice appear>{said}</Notice> : null}
        {cases.length > 0 && (
          <Button
            title={`Wrap up today (${cases.length})`}
            subtle
            hint="One card per case done today, with its one open question, then Log all."
            onPress={() => {
              setSaid("");
              setOpen(true);
            }}
          />
        )}
      </View>
    );
  return (
    <Card>
      <Txt
        bold
      >{`Today: ${cases.length} case${cases.length === 1 ? "" : "s"} to log`}</Txt>
      {cards.map((card) => {
        const picked = answers[card.id]?.values[0];
        return (
          <View key={card.id} style={{ gap: 8 }}>
            <Txt>{card.title}</Txt>
            {card.question ? (
              <>
                <Txt muted size={13}>
                  {card.open > 1
                    ? `${card.question.question} (${card.open - 1} more in the case)`
                    : card.question.question}
                </Txt>
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  {card.question.options.map((o) => (
                    <Button
                      key={o}
                      title={o}
                      subtle
                      selected={picked === o}
                      label={`${card.title}: ${card.question!.question} ${o}`}
                      onPress={() => {
                        feel("answerChosen");
                        setAnswers((a) => ({
                          ...a,
                          [card.id]: {
                            field: card.question!.field,
                            values: [o],
                          },
                        }));
                      }}
                    />
                  ))}
                </View>
              </>
            ) : (
              <Txt muted size={13}>
                Complete
              </Txt>
            )}
          </View>
        );
      })}
      {failed ? (
        <Notice error appear>
          {failed}
        </Notice>
      ) : null}
      {/* U3.5 (S-007): Log a case stays the Log tab's one filled button; Log all is a secondary action. */}
      <Button
        title={`Log all (${plan.ready.length})`}
        subtle
        disabled={busy || !plan.ready.length}
        hint={
          plan.skipped.length
            ? `${plan.skipped.length} still owe a field and stay under To finish.`
            : undefined
        }
        onPress={() => void logAll()}
      />
      <Button title="Close" subtle onPress={() => setOpen(false)} />
    </Card>
  );
}
