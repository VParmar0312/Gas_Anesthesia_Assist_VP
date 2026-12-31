/**
 * E-04 host, and the offline half of paste-to-plan (ops/design/PASTE-TO-PLAN.md): paste a plan (D-82), review the
 * de-identification (E-04), then see what Gas read on the device (E-06 rules, devicePlanOutput). The pasted text stays
 * in this screen's memory only; nothing is sent from here.
 *
 * E-06b: "Add to tonight's board" keeps the reviewed plan as a planned case (de-identified text and fields only), after
 * the resident answers any required field the plan did not give. After the case: Tonight's board → Log all ready, then
 * Submit in Gas (D-13).
 *
 * W-03, W-04: "Start a case from this plan" makes a case record (plan items and the matched setup checklists); opened
 * from a case (`into`), "Add to this case" fills only blank fields and says what it added, each part undoable there.
 *
 * E-33e: both then ask the case builder for suggestions in the background, only when the resident allowed it in
 * Preferences and is signed in; the subtitle says "nothing is sent" until then.
 */
import React, { useMemo, useState } from "react";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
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
import CalendarAttending from "../features/CalendarAttending";
import { isSample } from "../content/sample";
import { PlanPrefs } from "../features/attending/PlanPrefs";
import { useServiceDay } from "../services/useServiceDay";
import { logDay } from "../content/serviceDay";
import { dayTitleIn, whenTitle } from "../utils/dayTitle";
import { ageBands, ProcedureCase } from "../content/acgme/caseModel";
import {
  PlanAnswers,
  plannedForLog,
  plannedFromPlan,
} from "../content/acgme/planToCase";
import { mayBeOnAcgme } from "../services/mayBeOnAcgme";
import DeidReview from "../features/DeidReview";
import { canSend } from "../content/aiConsent";
import {
  acgmeCaseStore,
  aiConsentStore,
  attendingPrefsStore,
  boardStore,
  filingStore,
  useStore,
  workspaceStore,
  homeSite,
  homeAttending,
  homeResidency,
  calendarSite,
} from "../services/data";
import {
  caseStaff,
  confirmAsks,
  enrichFromPlan,
  keepsLogDetails,
  startFromPlan,
} from "../content/caseWorkspace";
import { caseName } from "../content/caseName";
import { withNote } from "../content/planRead";
import { holdsSeveral } from "../features/capture/readCapture";
import { withCase } from "../content/routes";
import { checklistFor } from "../content/caseChecklists";
import { defaultsFrom, staffNames } from "../content/acgme/quickLog";
import { measuresRead } from "../content/acgme/board";
import { addCompactAge } from "../content/acgme/compactAge";
import { parsePlanText } from "../content/acgme/parsePlan";
import { namesAttending } from "../content/acgme/savedName";
import { devicePlanOutput } from "../content/acgme/planOutput";
import { caseSetupIndex as caseSetups } from "../content/caseSetupIndex";
import { buildInBackground } from "../services/caseBuild";
import AiAsk from "../features/AiAsk";
import { DICTATION_ENABLED } from "../content/dictation";

/** U2.3c (D-60): a plan that still needs details is a caution (amber, with its icon); "Added ..." is slate. */
const STILL_NEEDED = "Still needed: ";

const setupName = (id: string) =>
  (caseSetups.find((x) => x.id === id)?.title ?? id).replace(
    /: case setup$/,
    "",
  );

export default function PastePlan() {
  const { fields, into, from, text } = useLocalSearchParams<{
    fields?: string;
    into?: string;
    from?: string;
    text?: string;
  }>();
  // Keep the existing detailed field-by-field review and older pre-chart handoffs.
  if (fields === "1" || typeof text === "string") return <DetailedPlan />;
  return (
    <Redirect
      href={{
        pathname: "/capture",
        params: {
          mode:
            DICTATION_ENABLED && from === "dictation" ? "dictation" : "plan",
          ...(typeof into === "string" ? { into } : {}),
        },
      }}
    />
  );
}

function DetailedPlan() {
  const router = useRouter();
  const { data: cases } = useStore(acgmeCaseStore);
  // E-06a1: the dictated pre-chart screen hands over its de-identified plan text; it is checked again here.
  const {
    text: handed,
    into,
    from,
  } = useLocalSearchParams<{ text?: string; into?: string; from?: string }>();
  // D-82: with dictation off, an older pre-chart handoff is treated as a pasted plan.
  const input =
    DICTATION_ENABLED && from === "dictation" ? "dictation" : "plan";
  const { data: workspace } = useStore(workspaceStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const staff = useMemo(
    () => [...staffNames(cases), ...caseStaff(workspace, prefs)],
    [cases, workspace, prefs],
  );
  const target =
    typeof into === "string" ? workspace.find((c) => c.id === into) : undefined;
  useStore(filingStore);
  const onAcgme = !!target && keepsLogDetails(target, mayBeOnAcgme);
  const [text, setText] = useState(typeof handed === "string" ? handed : "");
  const [reviewing, setReviewing] = useState(false);
  const [clean, setClean] = useState<string | null>(null);
  // Review.typed: read for whose each number is, never kept.
  const [typed, setTyped] = useState("");
  const [answers, setAnswers] = useState<PlanAnswers>({});
  const { today, date, choice, retain, reset } = useServiceDay();
  const [added, setAdded] = useState("");
  const { data: board } = useStore(boardStore);
  const { data: consents } = useStore(aiConsentStore);
  const sends = canSend(input, consents);
  const several = useMemo(() => clean !== null && holdsSeveral(clean, typed, staff), [clean, staff, typed]);
  const parsed = useMemo(
    // S-479: read on the text as typed, where "Dr. Okafor" is not yet a bare [NAME].
    // S-690: whose an age or a weight is, too: "foster mom 44F" is a bare [NAME] 44F.
    () => {
      if (clean === null) return null;
      const read = parsePlanText(clean, staff, typed);
      addCompactAge(read, typed);
      // S-760: of two patients, neither's, as on the capture sheet.
      const own = several ? "" : measuresRead(read.clean, typed, read.fields.ageBand);
      return { ...read, plan: several ? { ...read.plan, weightKg: undefined } : read.plan, asked: namesAttending(text, staff), read: own };
    },
    [clean, staff, text, typed, several],
  );
  const out = useMemo(
    () => (parsed ? devicePlanOutput(parsed) : null),
    [parsed],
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
  const startCase = async (logNow: boolean) => {
    const taken = new Set([
      ...cases.map((c) => c.caseId),
      ...board.map((b) => b.draft.caseId),
      ...workspace.map((w) => w.draft.caseId),
    ]);
    // S-005: "Just log it" never stops here for a missing field; the log sheet asks for it on the case page.
    // S-075: a case is never logged in the future; the intake day defaults to tomorrow.
    const day = logNow ? logDay(today, date) : date;
    // S-239: the year is the case's own day's.
    const ctx = defaultsFrom(cases, day, homeSite(), calendarSite(cases, today), homeAttending(), homeResidency());
    const r = logNow
      ? { planned: plannedForLog(parsed!, answers, ctx, day, taken) }
      : plannedFromPlan(parsed!, answers, ctx, day, taken);
    if ("problems" in r) {
      setAdded(`${STILL_NEEDED}${r.problems.join(", ")}`);
      return;
    }
    const id = `case-${Date.now()}`;
    let c = startFromPlan(
      r.planned.draft,
      parsed!,
      input,
      id,
      new Date(),
      checklistFor,
      setupName,
    );
    if (r.planned.unconfirmed?.length)
      c = { ...c, asks: confirmAsks(r.planned.unconfirmed) };
    await workspaceStore.update((v) => [c, ...v]);
    // The case is over when it is only being logged, so no suggestions are asked for.
    if (!logNow)
      buildInBackground(
        id,
        input,
        { clean: clean!, staff, parsed: parsed! },
        setupName,
      );
    router.replace(logNow ? `/case/${id}?log=1` : `/case/${id}`);
  };
  return (
    <Screen
      title="Paste a plan"
      subtitle={
        sends
          ? "Read on this phone; after the identifier check, sent for suggestions"
          : "Read on this phone; nothing is sent"
      }
      back
    >
      {clean === null && !reviewing && (
        <>
          <AiAsk feature={input} />
          <Field
            label="Plan (as you would text it)"
            value={text}
            onChange={(v) => {
              retain();
              setText(v);
            }}
            multiline
          />
          <Button
            title="Check for identifiers"
            disabled={!text.trim()}
            onPress={() => {
              retain();
              setReviewing(true);
            }}
          />
        </>
      )}
      {clean === null && reviewing && (
        <DeidReview
          text={text}
          keepNames={staff}
          onAccept={(c, asTyped = text) => {
            setClean(c);
            setTyped(asTyped);
          }}
        />
      )}
      {out && (
        <>
          <Heading>What Gas read</Heading>
          <Card>
            {rows
              .filter(([, v]) => v)
              .map(([label, value, evidence]) => (
                <Txt
                  key={label}
                >{`${label}: ${value}  ·  from “${evidence}”`}</Txt>
              ))}
          </Card>
          {isSample(target?.draft) ? null : <PlanPrefs name={answers.attending || a?.attending?.value || target?.draft.attending} />}
          {target ? (
            <>
              <Heading>Add to this case</Heading>
              <Txt role="body" muted>
                {`${onAcgme ? "Adds the plan's items to" : "Fills only what"} “${caseName(target, workspace, today)}”${onAcgme ? "" : " does not have yet"}; you can undo it on the case.`}
              </Txt>
              {added ? (
                <Notice caution={added.startsWith(STILL_NEEDED)}>{added}</Notice>
              ) : (
                <AsyncButton
                  title="Add to this case"
                  action={async () => {
                    let lines: string[] = [];
                    let kept = "";
                    await filingStore.load();
                    await workspaceStore.update((v) =>
                      v.map((c) => {
                        if (c.id !== target.id) return c;
                        const r = enrichFromPlan(
                          c,
                          { ...parsed!, joint: withNote(c, parsed!.clean, typed, several) },
                          input,
                          new Date(),
                          checklistFor,
                          setupName,
                          mayBeOnAcgme,
                        );
                        lines = r.added;
                        kept = r.kept;
                        return r.case;
                      }),
                    );
                    const said = lines.length
                      ? `Added: ${lines.join("; ")}.`
                      : "Nothing new in this plan for the case.";
                    setAdded(`${said} ${kept}`.trim());
                    // E-33e: suggestions follow in the background when allowed; the rules' additions stand either way.
                    buildInBackground(
                      target.id,
                      input,
                      { clean: clean!, staff, parsed: parsed! },
                      setupName,
                    );
                  }}
                />
              )}
              {added ? (
                <Button
                  title="Fill the plan form from it"
                  onPress={() =>
                    router.replace({
                      pathname: "/case-plan",
                      params: { id: target.id, fill: "1" },
                    })
                  }
                />
              ) : null}
              {added ? (
                <Button
                  subtle
                  title="Back to the case"
                  onPress={() => router.replace(`/case/${target.id}`)}
                />
              ) : null}
            </>
          ) : null}
          {target ? null : (
            <>
              <Heading>Keep this plan</Heading>
              {out.questions.length > 0 && (
                <Txt role="body" muted>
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
              {!defaultsFrom(cases, today, homeSite(), calendarSite(cases, today), homeAttending(), homeResidency()).site && (
                <Field
                  label="Site (as the ACGME form spells it)"
                  value={answers.site ?? ""}
                  onChange={(v) => setAnswers((x) => ({ ...x, site: v }))}
                />
              )}
              {!out.acgme.attending &&
                (parsed!.asked || !defaultsFrom(cases, today, homeSite(), calendarSite(cases, today), homeAttending(), homeResidency()).attending) && (
                  <Field
                    label="Attending (as the ACGME form spells it)"
                    value={answers.attending ?? ""}
                    onChange={(v) =>
                      setAnswers((x) => ({ ...x, attending: v }))
                    }
                  />
                )}
              {/* K-35a, D-79: only when the plan names no attending (a named one wins); an already-logged name, a tap. */}
              {!out.acgme.attending && (
                <CalendarAttending
                  cases={cases}
                  date={date}
                  current={answers.attending ?? ""}
                  choose={(v) => setAnswers((x) => ({ ...x, attending: v }))}
                  // Review run 140: where the Attending field shows, it already shows the choice; keep the tap only
                  // where it is the one place the choice is seen.
                  keepChosen={!!defaultsFrom(cases, today, homeSite(), calendarSite(cases, today), homeAttending(), homeResidency()).attending}
                />
              )}
              <Choice label="Case day" {...choice} display={(o) => whenTitle(o, today)} />
            </>
          )}
          {target ? null : added ? (
            <Notice caution={added.startsWith(STILL_NEEDED)}>{added}</Notice>
          ) : (
            <AsyncButton
              title="Add to tonight's board"
              action={async () => {
                const r = plannedFromPlan(
                  parsed!,
                  answers,
                  defaultsFrom(cases, date, homeSite(), calendarSite(cases, today), homeAttending(), homeResidency()),
                  date,
                  new Set([
                    ...cases.map((c) => c.caseId),
                    ...board.map((b) => b.draft.caseId),
                  ]),
                );
                if ("problems" in r) {
                  setAdded(`${STILL_NEEDED}${r.problems.join(", ")}`);
                  return;
                }
                await boardStore.update((v) => [...v, r.planned]);
                setAdded(
                  `Added for ${dayTitleIn(date, today)} (${r.planned.draft.caseId}). After the case: Tonight's board → Log all ready, then Submit in the log.`,
                );
              }}
            />
          )}
          {!target && !added && (
            <>
              {/* U3.8 fix (hierarchy): one filled primary per step. Adding to tonight's board is this step's action;
                starting the case now is the outlined second choice. */}
              <AsyncButton
                subtle
                title="Start a case from this plan"
                action={() => startCase(false)}
              />
              {/* S-005: the same case, opened on its log sheet: for a note pasted after the case is over. */}
              <AsyncButton
                subtle
                title="Just log it"
                action={() => startCase(true)}
              />
            </>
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
                onPress={() => router.push(withCase(`/library/${id}`, target?.id))}
              />
            ) : null;
          })}
          <Button
            title="Start over"
            subtle
            onPress={() => {
              reset();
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
