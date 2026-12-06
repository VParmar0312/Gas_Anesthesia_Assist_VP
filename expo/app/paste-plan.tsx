/**
 * E-04 host, and the offline half of paste-to-plan (ops/design/PASTE-TO-PLAN.md): paste or dictate a plan, review the
 * de-identification (E-04), then see what Gas read on the device (E-06 rules, devicePlanOutput). The pasted text stays
 * in this screen's memory only; nothing is sent from here.
 *
 * E-06b: "Add to tonight's board" keeps the reviewed plan as a planned case (de-identified text and fields only), after
 * the resident answers any required field the plan did not give. After the case: Tonight's board → Log all ready, then
 * Submit in Gas (D-13).
 */
import React, { useMemo, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Card,
  Choice,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../components/ui";
import TechniqueChips from "../features/TechniqueChips";
import { localDate } from "../features/QuickLog";
import { ageBands, ProcedureCase } from "../content/acgme/caseModel";
import { PlanAnswers, plannedFromPlan } from "../content/acgme/planToCase";
import DeidReview from "../features/DeidReview";
import { acgmeCaseStore, boardStore, useStore } from "../services/data";
import { defaultsFrom, staffNames } from "../content/acgme/quickLog";
import { parsePlanText } from "../content/acgme/parsePlan";
import { devicePlanOutput } from "../content/acgme/planOutput";
import { caseSetups } from "../content/caseSetups";

const addDay = (d: string) => {
  const t = new Date(`${d}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
};

export default function PastePlan() {
  const router = useRouter();
  const { data: cases } = useStore(acgmeCaseStore);
  const staff = useMemo(() => staffNames(cases), [cases]);
  // E-06a1: the dictated pre-chart screen hands over its de-identified plan text; it is checked again here.
  const { text: handed } = useLocalSearchParams<{ text?: string }>();
  const [text, setText] = useState(typeof handed === "string" ? handed : "");
  const [reviewing, setReviewing] = useState(false);
  const [clean, setClean] = useState<string | null>(null);
  const [answers, setAnswers] = useState<PlanAnswers>({});
  const [when, setWhen] = useState<"Today" | "Tomorrow">("Tomorrow");
  const [added, setAdded] = useState("");
  const { data: board } = useStore(boardStore);
  const parsed = useMemo(
    () => (clean === null ? null : parsePlanText(clean, staff)),
    [clean, staff],
  );
  const out = useMemo(
    () => (parsed ? devicePlanOutput(parsed) : null),
    [parsed],
  );
  const today = localDate();
  const date = when === "Today" ? today : addDay(today);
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
      subtitle="Read on this phone; nothing is sent"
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
          <Heading>{"Add to tonight's board"}</Heading>
          {out.questions.length > 0 && (
            <Txt size={14} muted>
              Not in the plan; choose before adding:
            </Txt>
          )}
          {out.questions.some((q) => q.field === "anesthesia") && (
            <TechniqueChips
              value={answers.anesthesia ?? []}
              onChange={(v) => setAnswers((x) => ({ ...x, anesthesia: v }))}
            />
          )}
          {out.questions.some((q) => q.field === "ageBand") && (
            <Choice
              label="Patient age band"
              value={answers.ageBand ?? ""}
              options={[...ageBands]}
              onChange={(v) =>
                setAnswers((x) => ({
                  ...x,
                  ageBand: v as PlanAnswers["ageBand"],
                }))
              }
            />
          )}
          {out.questions.some((q) => q.field === "asa") && (
            <Choice
              label="ASA class"
              value={answers.asa ? String(answers.asa) : ""}
              options={["1", "2", "3", "4", "5", "6"]}
              onChange={(v) =>
                setAnswers((x) => ({
                  ...x,
                  asa: Number(v) as ProcedureCase["asa"],
                }))
              }
            />
          )}
          {!defaultsFrom(cases, today).site && (
            <Field
              label="Site (as the ACGME form spells it)"
              value={answers.site ?? ""}
              onChange={(v) => setAnswers((x) => ({ ...x, site: v }))}
            />
          )}
          {!out.acgme.attending && !defaultsFrom(cases, today).attending && (
            <Field
              label="Attending (as the ACGME form spells it)"
              value={answers.attending ?? ""}
              onChange={(v) => setAnswers((x) => ({ ...x, attending: v }))}
            />
          )}
          <Choice
            label="Case day"
            value={when}
            options={["Today", "Tomorrow"]}
            onChange={(v) => setWhen(v as "Today" | "Tomorrow")}
          />
          {added ? (
            <Notice>{added}</Notice>
          ) : (
            <AsyncButton
              title="Add to tonight's board"
              action={async () => {
                const r = plannedFromPlan(
                  parsed!,
                  answers,
                  defaultsFrom(cases, today),
                  date,
                  new Set([
                    ...cases.map((c) => c.caseId),
                    ...board.map((b) => b.draft.caseId),
                  ]),
                );
                if ("problems" in r) {
                  setAdded(`Still needed: ${r.problems.join(", ")}`);
                  return;
                }
                await boardStore.update((v) => [...v, r.planned]);
                setAdded(
                  `Added for ${when.toLowerCase()} (${r.planned.draft.caseId}). After the case: Tonight's board → Log all ready, then Submit in the log.`,
                );
              }}
            />
          )}
          {added.startsWith("Still needed") && (
            <Button title="Try again" subtle onPress={() => setAdded("")} />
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
              setAnswers({});
              setAdded("");
            }}
          />
        </>
      )}
    </Screen>
  );
}
