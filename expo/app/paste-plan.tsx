/**
 * E-04 host, and the offline half of paste-to-plan (ops/design/PASTE-TO-PLAN.md): paste or dictate a plan, review the
 * de-identification (E-04), then see what Gas read on the device (E-06 rules, devicePlanOutput). The pasted text stays
 * in this screen's memory only; nothing is saved or sent from here.
 */
import React, { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import {
  Button,
  Card,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../components/ui";
import DeidReview from "../features/DeidReview";
import { acgmeCaseStore, useStore } from "../services/data";
import { staffNames } from "../content/acgme/quickLog";
import { parsePlanText } from "../content/acgme/parsePlan";
import { devicePlanOutput } from "../content/acgme/planOutput";
import { caseSetups } from "../content/caseSetups";

export default function PastePlan() {
  const router = useRouter();
  const { data: cases } = useStore(acgmeCaseStore);
  const staff = useMemo(() => staffNames(cases), [cases]);
  const [text, setText] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [clean, setClean] = useState<string | null>(null);
  const out = useMemo(
    () =>
      clean === null ? null : devicePlanOutput(parsePlanText(clean, staff)),
    [clean, staff],
  );
  const a = out?.acgme;
  const rows: [string, string | undefined, string | undefined][] = out
    ? [
        [
          "Anesthesia",
          a?.anesthesia?.value.join(", "),
          a?.anesthesia?.evidence,
        ],
        ["Age band", a?.ageBand?.value, a?.ageBand?.evidence],
        [
          "ASA",
          a?.asa ? `${a.asa.value}${a.emergency ? "E" : ""}` : undefined,
          a?.asa?.evidence,
        ],
        ["ACGME category", a?.category?.value, a?.category?.evidence],
        ["Attending", a?.attending?.value, a?.attending?.evidence],
        ["Procedure", out.log.procedure?.label, out.log.procedure?.evidence],
        [
          "Weight",
          out.log.weightKg ? `${out.log.weightKg.value} kg` : undefined,
          out.log.weightKg?.evidence,
        ],
        [
          "Height",
          out.log.heightCm ? `${out.log.heightCm.value} cm` : undefined,
          out.log.heightCm?.evidence,
        ],
      ]
    : [];
  return (
    <Screen
      title="Paste a plan"
      subtitle="Read on this phone; nothing is saved or sent"
      back
    >
      {clean === null && !reviewing && (
        <>
          <Field
            label="Plan (as you would text it)"
            value={text}
            onChange={setText}
            multiline
          />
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
      {out && (
        <>
          <Heading>What Gas read</Heading>
          <Card tone="blue">
            {rows
              .filter(([, v]) => v)
              .map(([label, value, evidence]) => (
                <Txt
                  key={label}
                >{`${label}: ${value}  ·  from “${evidence}”`}</Txt>
              ))}
          </Card>
          {out.questions.length > 0 && (
            <Notice>{`Not in the plan: ${out.questions.map((q) => q.question.replace(/\?$/, "").toLowerCase()).join("; ")}. You choose these when you log the case.`}</Notice>
          )}
          {out.log.procedure?.setupIds.map((id) => {
            const s = caseSetups.find((x) => x.id === id);
            return s ? (
              <Button
                key={id}
                subtle
                title={`Open the setup: ${s.title}`}
                onPress={() => router.push(`/library/${id}`)}
              />
            ) : null;
          })}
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
