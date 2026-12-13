import { useLocalDay } from "../services/useServiceDay";
import { useCurrentFilings } from "./filing/useCurrentFilings";
/**
 * W-03, W-04, W-05: one case. Tool view first: what it is, what is still owed for ACGME, then the merged checklist
 * (setups, the resident's plan, attending preferences, their own items) grouped by phase in the M-10 colours, with
 * ticks saved on the case. W-07: the plan form opens from here (app/case-plan.tsx). "Add to this case" takes a pasted
 * plan, a dictation, one of My checklists, the attending's preferences or a typed item; each input says what it added
 * and can be undone from "What was added".
 * D-55: the same body is the middle tab when a case is current (app/(tabs)/or/index.tsx), with the drugs and reading
 * the case names (W-21), notes (W-19) and "Case done · log it" with the owed fields asked in place (W-18).
 */
import { caseMeasures, prefillFor } from "../content/caseSizing";
import * as Clipboard from "expo-clipboard";
import { boardAsa } from "../content/boardAsa";
import { itemBasis } from "../content/caseBasis";
import { caseCalculatorLinks, casePrep } from "../content/casePrep";
import { planNote } from "../content/planNote";
import {
  caseRiskScores,
  caseToolExtras,
  type ExtraToolId,
} from "../content/caseRisk";
import {
  caseRoomChecklist,
  caseRoomTypes,
  ROOM_SOURCE,
} from "../content/caseRoom";
import { toolDefinitions } from "../content/tools";
import React, { useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Check,
  Choice,
  Field,
  Heading,
  Notice,
  Txt,
} from "../components/ui";
import { Panel } from "../components/ui/clinical";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  filingStore,
  preferencesStore,
  myChecklistStore,
  useStore,
  workspaceStore,
} from "../services/data";
import {
  addAttendingPrefs,
  addRoomChecklist,
  addMyChecklist,
  addPersonalItem,
  answerAsk,
  askAllowed,
  askHasOther,
  type CaseAsk,
  caseStaff,
  FIELD_WORDS,
  suggestedFields,
  owed,
  removeCaseItem,
  toggleCaseItem,
  undoable,
  undoEvent,
  GasCase,
} from "../content/caseWorkspace";
import {
  prefsFor,
  savePref,
  type AttendingPrefs,
} from "../content/attendingPrefs";
import { knownValues, staffNames } from "../content/acgme/quickLog";
import { AcgmeCase, AgeBand, ageBands } from "../content/acgme/caseModel";
import { sectionStyle } from "../content/sectionStyle";
import { describeFindings } from "../utils/deidentify";
import { Highlighted, Legend } from "./CaseChecklist";
import { ResultDetails } from "./ResultDetails";
import TechniqueChips from "./TechniqueChips";
import { catalog } from "../content/catalog";
import { AIRWAY_PLAN_SOURCE, airwayPlanChecklist } from "../content/airwayPlan";
import { caseSetupIndex as caseSetups } from "../content/caseSetupIndex";
import { procedurePrimer } from "../content/setupEntries";
import {
  caseDrugs,
  caseReading,
  logGroups,
  displayStatus,
  setCaseNotes,
} from "../content/caseNow";
import { editCaseFields, saveToLog } from "../services/workspaceLog";
import {
  owedAfter,
  typedPatch,
  typedProblem,
  typedValue,
  type TypedKey,
} from "../content/typedFields";
import type { FilingState } from "../content/acgme/filingStatus";
import { logView } from "../content/onboarding";
import { EntryRow } from "./Discovery";
import { feel } from "../services/haptics";

export const CASE_STATUS: Record<string, string> = {
  planned: "Planned",
  prepared: "Prepared",
  done: "Done · fields owed",
  ready: "Ready to file",
  filed: "Filed",
  submitted: "Check your ACGME list",
  changed: "Changed since filing",
};

/** "Today · Planned · Dr A" under the case title. */
export function caseSubtitle(
  c: GasCase,
  status?: FilingState["status"],
  acgme = true,
): string {
  const attending = c.draft.attending.trim();
  return `${c.draft.date} · ${!acgme && c.loggedAt ? "Logged" : CASE_STATUS[displayStatus(c, status)]}${attending ? ` · ${attending}` : ""}`;
}

const saveCase = (id: string, f: (x: GasCase) => GasCase) =>
  workspaceStore.update((v) => v.map((x) => (x.id === id ? f(x) : x)));

/** The case page's body, shared by /case/[id] and the middle tab (D-55). */
export function CaseBody({
  c,
  onDeleted,
}: {
  c: GasCase;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const { data: cases } = useStore(workspaceStore);
  const { data: lists } = useStore(myChecklistStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const [item, setItem] = useState("");
  const [alsoPref, setAlsoPref] = useState("Only this case");
  const [note, setNote] = useState("");
  const [picking, setPicking] = useState(false);
  const save = (f: (x: GasCase) => GasCase) => saveCase(c.id, f);
  const phases = [...new Set(c.checklist.map((i) => i.phase))];
  const done = c.checklist.filter((i) => i.done).length;
  const attending = c.draft.attending.trim();
  const theirs = prefsFor(prefs, attending);
  const prefsOnCase =
    !!theirs &&
    c.checklist.some(
      (i) => i.source === `attending:${theirs.name.toLowerCase()}`,
    );
  const staff = [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)];
  const undo = undoable(c);
  return (
    <>
      {note ? <Notice>{note}</Notice> : null}
      <CasePrep c={c} prefs={prefs} />
      {theirs && !prefsOnCase ? (
        <AsyncButton
          title={`Add ${theirs.name}'s preferences (${theirs.items.length})`}
          action={async () => {
            let n = 0;
            await save((x) => {
              const r = addAttendingPrefs(x, theirs, new Date());
              n = r.added;
              return r.case;
            });
            setNote(`Added ${n} from ${theirs.name}'s preferences.`);
          }}
        />
      ) : null}
      {!c.checklist.some((i) => i.source === AIRWAY_PLAN_SOURCE) ? (
        <AsyncButton
          title="Add the airway plan (Plans A–D)"
          action={async () => {
            let n = 0;
            await save((x) => {
              const r = addRoomChecklist(
                x,
                airwayPlanChecklist(),
                new Date(),
                "airway plan item",
                " (Plans A–D)",
              );
              n = r.added;
              return r.case;
            });
            setNote(`Added ${n} airway plan items, Plans A–D.`);
          }}
        />
      ) : null}
      {!c.checklist.some((i) => i.source === ROOM_SOURCE) ? (
        <AsyncButton
          title={`Add room setup (MS MAIDS)${
            caseRoomTypes(c).length
              ? `: general and ${caseRoomTypes(c)
                  .map((r) => r.label.toLowerCase())
                  .join(", ")}`
              : ""
          }`}
          action={async () => {
            let n = 0;
            await save((x) => {
              const r = addRoomChecklist(x, caseRoomChecklist(x), new Date());
              n = r.added;
              return r.case;
            });
            setNote(`Added ${n} room setup items, Machine to Special.`);
          }}
        />
      ) : null}
      <Heading>{`Checklist (${done}/${c.checklist.length})`}</Heading>
      {c.checklist.length ? (
        <Legend titles={phases} />
      ) : (
        <Txt muted>
          No setup matched yet. Add a plan or a checklist below, or open a case
          setup in the library.
        </Txt>
      )}
      {phases.map((ph) => {
        const st = sectionStyle(ph);
        return (
          <Panel
            key={ph}
            title={ph}
            subtitle={st.tag}
            tone={st.tone}
            icon={st.icon}
          >
            {c.checklist.map((it, k) => {
              if (it.phase !== ph) return null;
              // E-14: why the items below are here, printed once per run of items that share it.
              const basis = itemBasis(c, it);
              const prev = c.checklist
                .slice(0, k)
                .filter((x) => x.phase === ph)
                .pop();
              const showBasis = !prev || itemBasis(c, prev) !== basis;
              return (
                <React.Fragment key={k}>
                  {showBasis ? (
                    <Txt muted size={13}>
                      {basis}
                    </Txt>
                  ) : null}
                  <Check
                    label={it.suggested ? `${it.text}, suggested` : it.text}
                    labelNode={
                      <Highlighted
                        text={it.suggested ? `${it.text} · Suggested` : it.text}
                        tone={st.tone}
                      />
                    }
                    checked={it.done}
                    onPress={() =>
                      void save((x) => toggleCaseItem(x, k, new Date()))
                    }
                  />
                  {it.source === "mine" ? (
                    <Button
                      subtle
                      title={`Remove “${it.text.slice(0, 40)}”`}
                      onPress={() =>
                        void save((x) => removeCaseItem(x, k, new Date()))
                      }
                    />
                  ) : null}
                </React.Fragment>
              );
            })}
          </Panel>
        );
      })}
      {c.setupIds.map((s) => (
        <React.Fragment key={s}>
          <ProcedurePrimer id={s} />
          <Button
            subtle
            title="Open the full case setup"
            onPress={() => router.push(`/library/${s}`)}
          />
        </React.Fragment>
      ))}

      <CaseDrugsAndReading c={c} />
      <BoardAsks c={c} />
      <CaseSuggestions c={c} />
      <CaseCalculators c={c} />
      <CaseRiskScores c={c} />
      <CasePlanNote key={`plannote-${c.id}`} c={c} />
      <CaseNotes key={`notes-${c.id}`} c={c} staff={staff} />
      <FinishCase c={c} />

      <Heading>Add to this case</Heading>
      <Button
        title={c.planForm ? "Open the plan form" : "Write the plan (form)"}
        onPress={() =>
          router.push({ pathname: "/case-plan", params: { id: c.id } })
        }
      />
      <Field label="An item of your own" value={item} onChange={setItem} />
      {attending ? (
        <Choice
          label="Keep it for"
          options={["Only this case", `Every ${attending} case`]}
          value={alsoPref}
          onChange={setAlsoPref}
        />
      ) : null}
      <AsyncButton
        title="Add the item"
        action={async () => {
          if (!item.trim()) throw Error("Type an item first.");
          const now = new Date();
          let removed = "";
          await save((x) => {
            const r = addPersonalItem(x, item, staff, now);
            if (r.removed.length) removed = describeFindings(r.removed);
            return r.case;
          });
          let pref = "";
          if (attending && alsoPref !== "Only this case") {
            await attendingPrefsStore.update((all) => {
              const r = savePref(all, attending, item, staff, now);
              if (r.added) pref = ` Saved to ${attending}'s preferences.`;
              return r.all;
            });
          }
          setItem("");
          setNote(
            `Added.${pref}${removed ? ` Removed on this phone: ${removed}.` : ""}`,
          );
        }}
      />
      <Button
        subtle
        title="Add a pasted plan"
        onPress={() =>
          router.push({ pathname: "/paste-plan", params: { into: c.id } })
        }
      />
      <Button
        subtle
        title="Dictate into this case"
        onPress={() =>
          router.push({ pathname: "/pre-chart", params: { into: c.id } })
        }
      />
      {lists.length ? (
        <Button
          subtle
          title={picking ? "Hide my checklists" : "Add one of my checklists"}
          expanded={picking}
          onPress={() => setPicking((p) => !p)}
        />
      ) : null}
      {picking &&
        lists.map((l) => (
          <AsyncButton
            key={l.id}
            title={l.title}
            action={async () => {
              let n = 0;
              await save((x) => {
                const r = addMyChecklist(x, l, new Date());
                n = r.added;
                return r.case;
              });
              setPicking(false);
              setNote(
                n
                  ? `Added ${n} items from “${l.title}”.`
                  : `Everything in “${l.title}” is already on the case.`,
              );
            }}
          />
        ))}

      <Heading>What was added</Heading>
      {c.history.map((h, k) => (
        <React.Fragment key={k}>
          <Txt
            muted
            size={13}
          >{`${h.at.slice(0, 16).replace("T", " ")} · ${h.added}${h.undone ? " (undone)" : ""}`}</Txt>
          {undo.includes(k) ? (
            <Button
              subtle
              title={`Undo: ${h.added}`}
              onPress={() => void save((x) => undoEvent(x, k, new Date()))}
            />
          ) : null}
        </React.Fragment>
      ))}
      <AsyncButton
        danger
        title="Delete this case"
        action={async () => {
          await workspaceStore.update((v) => v.filter((x) => x.id !== c.id));
          onDeleted?.();
        }}
      />
    </>
  );
}

/**
 * E-33e (D-16, D-51): what the case builder suggested, marked as suggested: fields it filled that the resident has not
 * changed, its questions (one tap answers), and calculators with its reason. Nothing shows without a build.
 */
/** D-33a: ASA and the age band a board line did not give, asked before the case is logged. */
/**
 * E-30 (D-22): what is ready and what is left before the case, one line per part, from what is on the case now. Each
 * line says "Done" or "To do" in words, not by colour alone (B-10).
 */
function CasePrep({ c, prefs }: { c: GasCase; prefs: AttendingPrefs[] }) {
  const lines = casePrep(c, prefs);
  const left = lines.filter((l) => !l.done).length;
  return (
    <>
      <Heading>
        {left ? `Before the case (${left} to do)` : "Before the case: ready"}
      </Heading>
      {lines.map((l) => (
        <Txt key={l.id} size={15} muted={l.done}>
          {`${l.done ? "✓ Done" : "○ To do"} · ${l.text}`}
        </Txt>
      ))}
    </>
  );
}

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

function BoardAsks({ c }: { c: GasCase }) {
  const asks = (c.asks ?? []).filter((a) => a.board);
  if (!asks.length) return null;
  return (
    <>
      <Heading>Set before logging</Heading>
      <BoardClassConfirmation c={c} />
      {asks.map((a) => (
        <AskChoice key={a.field} c={c} a={a} />
      ))}
    </>
  );
}

function CaseSuggestions({ c }: { c: GasCase }) {
  const router = useRouter();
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
        <Notice>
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
          onPress={() =>
            router.push({
              pathname: "/tool/[id]",
              params: {
                id: toolId,
                ...prefillFor(tool!, m),
                // E-16: the same sex, creatinine and blood counts the case's own calculator links carry.
                ...caseToolExtras(c)[toolId as ExtraToolId]?.params,
              },
            })
          }
        />
      ))}
    </>
  );
}

/**
 * E-28: the anesthetic plan note from the case's own entries, edited here before it is copied. Edits are not stored:
 * the case keeps its plan, and "Start over" rebuilds the note from it.
 */
function CasePlanNote({ c }: { c: GasCase }) {
  const built = planNote(c);
  const [text, setText] = useState(built);
  const [copied, setCopied] = useState(false);
  if (!built) return null;
  return (
    <>
      <Heading>Plan note</Heading>
      <Txt muted size={15}>
        {
          "From this case’s plan and ACGME fields. Edit it, then copy it where you need it."
        }
      </Txt>
      <Field
        label="Plan note"
        value={text}
        onChange={(v) => {
          setText(v);
          setCopied(false);
        }}
        multiline
      />
      <Button
        title={copied ? "Copied" : "Copy note"}
        onPress={() =>
          void Clipboard.setStringAsync(text)
            .then(() => setCopied(true))
            .catch(() => setCopied(false))
        }
      />
      {text !== built ? (
        <Button
          subtle
          title="Start over from the case"
          onPress={() => {
            setText(built);
            setCopied(false);
          }}
        />
      ) : null}
    </>
  );
}

const OTHER = "Other";

/** E-27: a question from the case builder: its options, plus "Other" for any value the form accepts (or a typed one). */
function AskChoice({ c, a }: { c: GasCase; a: CaseAsk }) {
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

/**
 * E-17: STOP-Bang, Apfel and RCRI with the answers the case states, each with the words it came from, and what is
 * still to ask. Nothing is scored here; the tool screen scores once every question is answered.
 */
function CaseRiskScores({ c }: { c: GasCase }) {
  const router = useRouter();
  const scores = caseRiskScores(c);
  if (!scores.length) return null;
  return (
    <>
      <Heading>Risk scores for this case</Heading>
      {scores.map((s) => (
        <React.Fragment key={s.toolId}>
          <Txt muted size={15}>
            {`${s.title}: ${Object.keys(s.answers).length} answered from the plan (${Object.values(
              s.answers,
            )
              .map(
                (a) =>
                  `${a.label}: ${/^(yes|no)$/i.test(a.value) ? a.value.toLowerCase() : a.value}, from “${a.evidence}”`,
              )
              .join(
                "; ",
              )}). Still to ask: ${s.missing.join("; ") || "nothing"}.`}
          </Txt>
          <Button
            subtle
            title={`Open ${s.title}`}
            onPress={() =>
              router.push({
                pathname: "/tool/[id]",
                params: { id: s.toolId, ...s.params },
              })
            }
          />
        </React.Fragment>
      ))}
    </>
  );
}

/** W-06: calculators that take this case's weight or height, opened with them filled in. */
function CaseCalculators({ c }: { c: GasCase }) {
  const router = useRouter();
  // W-06, E-16: weight, height, sex, creatinine, hemoglobin and hematocrit from the case (content/casePrep.ts).
  const { links, evidence } = caseCalculatorLinks(c);
  return (
    <>
      <Heading>Calculators for this case</Heading>
      {links.length ? (
        <>
          <Txt muted size={15}>
            {`From the plan: ${evidence.join(", ")}. Calculators that use these open with them filled in.`}
          </Txt>
          {links.map((l) => (
            <Button
              key={l.toolId}
              subtle
              title={l.title}
              onPress={() =>
                l.pathname
                  ? router.push({
                      pathname: l.pathname as never,
                      params: l.params,
                    })
                  : router.push({
                      pathname: "/tool/[id]",
                      params: { id: l.toolId, ...l.params },
                    })
              }
            />
          ))}
        </>
      ) : (
        <Txt muted size={15}>
          {
            "Add a weight (with kg or lb) or a height to the plan form’s patient note, and the calculators here open with it filled in."
          }
        </Txt>
      )}
    </>
  );
}

/** E-19 (J-K01): the setup's procedure at a glance, opened on tap so the setup text loads only when wanted (B-40). */
function ProcedurePrimer({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const title =
    caseSetups.find((x) => x.id === id)?.title.replace(/: case setup$/, "") ??
    "this procedure";
  const primer = open ? procedurePrimer(id) : undefined;
  return (
    <>
      <Button
        subtle
        title={
          open
            ? `Hide the procedure at a glance`
            : `Procedure at a glance: ${title}`
        }
        onPress={() => setOpen((v) => !v)}
      />
      {primer ? (
        <>
          <Txt size={15}>{primer.text}</Txt>
          {primer.positioning ? (
            <Txt size={15}>{`Positioning: ${primer.positioning}`}</Txt>
          ) : null}
          {primer.section ? (
            <Txt muted size={13}>
              {primer.section}
            </Txt>
          ) : null}
        </>
      ) : null}
    </>
  );
}

/** W-21: the drugs the case names and the pages its setups link to, Gas's own pages only. */
function CaseDrugsAndReading({ c }: { c: GasCase }) {
  const drugs = caseDrugs(c, catalog);
  const reading = caseReading(
    c,
    catalog,
    (id) => caseSetups.find((s) => s.id === id)?.related ?? [],
  );
  if (!drugs.length && !reading.length) return null;
  return (
    <>
      {drugs.length ? (
        <>
          <Heading>Drugs on this case</Heading>
          {drugs.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </>
      ) : null}
      {reading.length ? (
        <>
          <Heading>Blocks, tools and reading for this case</Heading>
          {reading.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </>
      ) : null}
    </>
  );
}

/** W-19: notes for the case, de-identified on this phone before they are kept (D-07). */
function CaseNotes({ c, staff }: { c: GasCase; staff: string[] }) {
  const [text, setText] = useState(c.notes ?? "");
  const [said, setSaid] = useState("");
  return (
    <>
      <Heading>Notes</Heading>
      <Field
        label="Notes for this case (no patient identifiers)"
        value={text}
        onChange={setText}
        multiline
      />
      {said ? <Notice>{said}</Notice> : null}
      {text !== (c.notes ?? "") ? (
        <AsyncButton
          title="Save notes"
          action={async () => {
            let removed = "";
            let kept = "";
            await saveCase(c.id, (x) => {
              const r = setCaseNotes(x, text, staff, new Date());
              if (r.removed.length) removed = describeFindings(r.removed);
              kept = r.case.notes ?? "";
              return r.case;
            });
            setText(kept);
            setSaid(
              removed ? `Saved. Removed on this phone: ${removed}.` : "Saved.",
            );
          }}
        />
      ) : null}
    </>
  );
}

/**
 * W-18: finish the case where it was worked. The ACGME fields it still owes are asked here as choices (age band, ASA,
 * anesthesia) or typed with the resident's known values as chips (site, attending), then one tap logs it. A logged
 * case waits in the background for File all ready (W-10); an owed field fixed here also fixes the logged copy.
 */
function FinishCase({ c }: { c: GasCase }) {
  const router = useRouter();
  const { data: log } = useStore(acgmeCaseStore);
  const [said, setSaid] = useState("");
  // Z-02b: what is typed but not yet saved, so logging never drops it.
  const pending = useRef<Partial<Record<TypedKey, string>>>({});
  const d = c.draft;
  const missing = owed(c);
  const { data: filing } = useCurrentFilings();
  const { data: prefs } = useStore(preferencesStore);
  const { acgme } = logView(prefs.role);
  const status = displayStatus(c, filing[d.caseId]?.status);
  const patch = async (p: Partial<AcgmeCase>) => {
    const at = new Date().toISOString();
    await editCaseFields(
      workspaceStore,
      acgmeCaseStore,
      c.id,
      (x) => ({
        ...x,
        draft: { ...x.draft, ...p } as AcgmeCase,
        updatedAt: at,
        asks: x.asks?.filter((a) => !Object.hasOwn(p, a.field)),
      }),
      Object.keys(p),
    ).catch(() => setSaid("Could not save this change. Try again."));
  };
  if (status === "filed" || status === "submitted" || status === "changed")
    return (
      <Button
        subtle
        title={
          acgme
            ? CASE_STATUS[status] + " · Open the case log"
            : "Open the case log"
        }
        onPress={() => router.push("/(tabs)/log")}
      />
    );
  const sites = knownValues(log, "site");
  const attendings = knownValues(log, "attending");
  return (
    <>
      <Heading>{c.loggedAt ? "Logged" : "Done with this case?"}</Heading>
      {missing.includes("Patient age band") ? (
        <Choice
          label="Patient age"
          options={ageBands}
          value=""
          onChange={(v) => void patch({ ageBand: v as AgeBand })}
        />
      ) : null}
      {d.kind === "procedure" && missing.includes("ASA class") ? (
        <>
          <BoardClassConfirmation c={c} />
          <Choice
            label="ASA"
            options={["1", "2", "3", "4", "5", "6"]}
            value=""
            onChange={(v) =>
              void patch({ asa: Number(v) as 1 | 2 | 3 | 4 | 5 | 6 })
            }
          />
        </>
      ) : null}
      {d.kind === "procedure" ? (
        <Check
          label="Emergency"
          checked={d.emergency}
          onPress={() => void patch({ emergency: !d.emergency })}
        />
      ) : null}
      {d.kind === "procedure" && missing.includes("Anesthesia type") ? (
        <>
          <Txt bold>Anesthesia</Txt>
          <TechniqueChips
            value={d.anesthesia}
            onChange={(anesthesia) => void patch({ anesthesia })}
          />
        </>
      ) : null}
      {missing.includes("Year in program") ? (
        <Choice
          label="Year in program"
          options={["1", "2", "3", "4"]}
          value={String(d.yearInProgram)}
          onChange={(v) =>
            void patch({ yearInProgram: Number(v) as 1 | 2 | 3 | 4 })
          }
        />
      ) : null}
      {missing.includes("Attending") ? (
        <TypedField
          label="Attending (as on your ACGME list)"
          known={attendings}
          onPending={(v) => (pending.current.attending = v)}
          onSave={(attending) => patch({ attending })}
        />
      ) : null}
      {missing.includes("Site") ? (
        <TypedField
          label="Site (as on your ACGME list)"
          known={sites}
          onPending={(v) => (pending.current.site = v)}
          onSave={(site) => patch({ site })}
        />
      ) : null}
      {said ? <Notice>{said}</Notice> : null}
      {c.loggedAt ? (
        <>
          <Txt muted size={15}>
            {!acgme
              ? "In your case log."
              : missing.length
                ? `In your case log; ${missing.join(", ").toLowerCase()} still owed before it can be filed.`
                : "In your case log and ready to file. It waits under Log until you tap File all ready."}
          </Txt>
          <Button
            subtle
            title={acgme ? "Open the case log and filing" : "Open the case log"}
            onPress={() => router.push("/(tabs)/log")}
          />
        </>
      ) : (
        <AsyncButton
          title={
            missing.length
              ? `Case done · log it (${missing.length} still owed)`
              : "Case done · log it"
          }
          action={async () => {
            // Z-02b: text still in the attending or site field is saved first, so the case is not logged owing it.
            const typed = typedPatch(pending.current);
            if (Object.keys(typed).length) await patch(typed);
            pending.current = {};
            const still = owedAfter(missing, typed);
            await saveToLog(workspaceStore, acgmeCaseStore, [c.id], new Date());
            feel("caseSaved");
            setSaid(
              !acgme
                ? "Logged."
                : still.length
                  ? `Logged. Still owed: ${still.join(", ").toLowerCase()}.`
                  : "Logged. Ready to file with File all ready.",
            );
          }}
        />
      )}
    </>
  );
}

/**
 * A typed field with the resident's known values as one-tap chips. Z-02b: no Save button; it saves when the field
 * loses focus or on Return, and the parent saves whatever is still typed before it logs the case.
 */
function TypedField({
  label,
  known,
  onSave,
  onPending,
}: {
  label: string;
  known: string[];
  onSave: (v: string) => Promise<void>;
  onPending: (v: string) => void;
}) {
  const [v, setV] = useState("");
  // S-025 (D-07): a record number, a date, contact details or wording about a patient is never kept here.
  const problem = typedProblem(v);
  const commit = () => {
    const value = typedValue(v);
    if (!value || problem) return;
    onPending("");
    void onSave(value);
  };
  return (
    <>
      {known.length ? (
        <Choice
          label={label}
          options={known}
          value=""
          onChange={(x) => void onSave(x)}
        />
      ) : null}
      <Field
        label={known.length ? "Or type it" : label}
        value={v}
        onChange={(x) => {
          setV(x);
          onPending(x);
        }}
        onBlur={commit}
        onSubmit={commit}
      />
      {problem ? <Notice error>{problem}</Notice> : null}
    </>
  );
}

/**
 * W-22. Older preparations get their own explicit action, even when today's group is empty.
 */
export function LogTodayButton({ min = 1 }: { min?: number }) {
  const { data: cases } = useStore(workspaceStore);
  const { data: prefs } = useStore(preferencesStore);
  const [said, setSaid] = useState("");
  const groups = logGroups(cases, useLocalDay());
  const batch = (rows: GasCase[], label: string) => (
    <AsyncButton
      title={label}
      action={async () => {
        const result = await saveToLog(
          workspaceStore,
          acgmeCaseStore,
          rows.map((c) => c.id),
          new Date(),
        );
        feel("caseSaved");
        setSaid(
          `Added ${result.logged} to your case log.` +
            (logView(prefs.role).acgme && result.owed.length
              ? ` ${result.owed.length} still need details. See To finish on Today.`
              : ""),
        );
      }}
    />
  );
  return (
    <>
      {said ? <Notice appear>{said}</Notice> : null}
      {groups.today.length >= min
        ? batch(
            groups.today,
            `Log all of today's cases (${groups.today.length})`,
          )
        : null}
      {groups.earlier.length
        ? batch(groups.earlier, `Log earlier cases (${groups.earlier.length})`)
        : null}
    </>
  );
}
