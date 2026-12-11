/**
 * E-06a1: dictated pre-chart, on the device. The resident dictates (keyboard microphone) or types while reading the
 * chart, saying the headings; Gas removes identifiers first (DeidReview), sorts the note into sections, and reads the
 * opening line and plan with the E-06 rules. Nothing is sent and nothing is kept; "Continue with this plan" hands the
 * de-identified plan text to Paste a plan, where it can be added to tonight's board.
 */
import React, { useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Button, Card, Field, Heading, Screen, Txt } from "../components/ui";
import DeidReview from "../features/DeidReview";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  useStore,
  workspaceStore,
} from "../services/data";
import { caseStaff } from "../content/caseWorkspace";
import { staffNames } from "../content/acgme/quickLog";
import { parsePlanText } from "../content/acgme/parsePlan";
import { devicePlanOutput } from "../content/acgme/planOutput";
import { planTextFrom, splitPreChart } from "../content/acgme/preChart";

export default function PreChart() {
  const router = useRouter();
  // W-03, W-04: opened from a case, the plan goes on to that case; otherwise it can start one.
  const { into } = useLocalSearchParams<{ into?: string }>();
  const { data: cases } = useStore(acgmeCaseStore);
  const { data: workspace } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const staff = useMemo(
    () => [...staffNames(cases), ...caseStaff(workspace, prefs)],
    [cases, workspace, prefs],
  );
  const [text, setText] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [clean, setClean] = useState<string | null>(null);
  const chart = useMemo(
    () => (clean === null ? null : splitPreChart(clean)),
    [clean],
  );
  const planText = chart ? planTextFrom(chart) : "";
  const out = useMemo(
    () => (planText ? devicePlanOutput(parsePlanText(planText, staff)) : null),
    [planText, staff],
  );
  const read: [string, string | undefined][] = out
    ? [
        ["Anesthesia", out.acgme.anesthesia?.value.join(", ")],
        ["Age band", out.acgme.ageBand?.value],
        [
          "ASA",
          out.acgme.asa
            ? `${out.acgme.asa.value}${out.acgme.emergency ? "E" : ""}`
            : undefined,
        ],
        ["ACGME category", out.acgme.category?.value],
        ["Procedure", out.log.procedure?.label],
      ]
    : [];
  return (
    <Screen
      title="Dictate a pre-chart"
      subtitle="Sorted on this phone; nothing is sent"
      back
    >
      {clean === null && !reviewing && (
        <>
          <Txt size={15} muted>
            Use the keyboard microphone and say each heading before its part:
            past medical history, surgical history, meds, allergies, social,
            prior anesthetics, airway, labs, plan. Start with age and procedure.
          </Txt>
          <Field label="Pre-chart" value={text} onChange={setText} multiline />
          <Button
            title="Check for identifiers"
            disabled={!text.trim()}
            onPress={() => setReviewing(true)}
          />
        </>
      )}
      {clean === null && reviewing && (
        <DeidReview
          text={text}
          keepNames={staff}
          onAccept={(c) => setClean(c)}
        />
      )}
      {chart && (
        <>
          {chart.opening ? (
            <Card tone="blue">
              <Txt>{chart.opening}</Txt>
            </Card>
          ) : null}
          {chart.sections.map((s) => (
            <React.Fragment key={s.key}>
              <Heading>{s.label}</Heading>
              <Card>
                <Txt>{s.text}</Txt>
              </Card>
            </React.Fragment>
          ))}
          {!chart.sections.length && (
            <Txt size={15} muted>
              No headings found; the whole note is shown above.
            </Txt>
          )}
          {read.some(([, v]) => v) && (
            <>
              <Heading>What Gas read from the plan</Heading>
              <Card tone="blue">
                {read
                  .filter(([, v]) => v)
                  .map(([label, value]) => (
                    <Txt key={label}>{`${label}: ${value}`}</Txt>
                  ))}
              </Card>
            </>
          )}
          {planText ? (
            <Button
              title="Continue with this plan"
              onPress={() =>
                router.push({
                  pathname: "/paste-plan",
                  params: {
                    text: planText,
                    from: "dictation",
                    ...(typeof into === "string" ? { into } : {}),
                  },
                })
              }
            />
          ) : null}
          <Button
            title="Start over"
            subtle
            onPress={() => {
              setClean(null);
              setReviewing(false);
              setText("");
            }}
          />
        </>
      )}
    </Screen>
  );
}
