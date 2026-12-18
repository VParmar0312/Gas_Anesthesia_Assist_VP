import { useLocalDay } from "../../services/useServiceDay";
import { useCurrentFilings } from "../filing/useCurrentFilings";
/**
 * W-03, W-04, W-05: one case. Tool view first: what it is, what is still owed for ACGME, then the merged checklist
 * (setups, the resident's plan, attending preferences, their own items) grouped by phase in the M-10 colours, with
 * ticks saved on the case. W-07: the plan form opens from here (app/case-plan.tsx). "Add to this case" takes a pasted
 * plan, a dictation, one of My checklists, the attending's preferences or a typed item; each input says what it added
 * and can be undone from "What was added".
 * D-55: the same body is the middle tab when a case is current (app/(tabs)/or/index.tsx), with the drugs and reading
 * the case names (W-21), notes (W-19) and "Case done · log it" with the owed fields asked in place (W-18).
 */
import {
  caseMeasures,
  choicesFromParams,
  prefillFor,
  prefillFromParams,
} from "../../content/caseSizing";
import * as Clipboard from "expo-clipboard";
import { boardAsa } from "../../content/boardAsa";
import {
  caseCalculatorLinks,
  casePrep,
  prepSummary,
  type PrepId,
} from "../../content/casePrep";
import { Alert, AppState, Platform, Pressable, View } from "react-native";
import { lockedNow } from "../AppLock";
import { storeWriteText } from "../../content/storeHealth";
import { browserConfirm, confirmDelete } from "./confirmDelete";
import {
  EARLIER_NOTES_NOT_SAVED,
  followSavedNotes,
  notesToPersist,
  notesToSave,
  startingNotes,
  stillEdited,
  type UnsavedNotes,
} from "./notesToSave";
import { ChevronDown, ChevronUp } from "../../components/ui/icons";
import { planNote } from "../../content/planNote";
import {
  caseRiskScores,
  caseToolExtras,
  type ExtraToolId,
} from "../../content/caseRisk";
import {
  caseRoomChecklist,
  caseRoomTypes,
  ROOM_SOURCE,
} from "../../content/caseRoom";
import { toolDefinitions } from "../../content/tools";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from "react";
import { useNavigation, useRouter } from "expo-router";
import {
  AsyncButton,
  ScreenFooter,
  useTheme,
  Button,
  Choice,
  Field,
  Heading,
  Notice,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  filingStore,
  preferencesStore,
  myChecklistStore,
  usePreference,
  useStore,
  workspaceStore,
} from "../../services/data";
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
  undoable,
  undoEvent,
  GasCase,
} from "../../content/caseWorkspace";
import {
  prefsFor,
  savePref,
  type AttendingPrefs,
} from "../../content/attendingPrefs";
import { staffNames } from "../../content/acgme/quickLog";
import { describeFindings } from "../../utils/deidentify";
import { ResultDetails } from "../ResultDetails";
import { catalog } from "../../content/catalog";
import {
  AIRWAY_PLAN_SOURCE,
  airwayPlanChecklist,
} from "../../content/airwayPlan";
import { caseSetupIndex as caseSetups } from "../../content/caseSetupIndex";
import { procedurePrimer } from "../../content/setupEntries";
import {
  caseDrugs,
  caseReading,
  logGroups,
  displayStatus,
  setCaseNotes,
} from "../../content/caseNow";
import { editCaseFields, saveToLog } from "../../services/workspaceLog";
import { LogFlow } from "../LogFlow";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { ToolPanel } from "../ToolPanel";
import { useCountLine, withCount } from "../log/useCountLine";
import { CaseSections } from "../CaseSections";
import { CaseTools } from "../CaseTools";
import { AddFromLibrary } from "./AddFromLibrary";
import { SaveAsMine } from "./SaveAsMine";
import { pickVersion, roots } from "../../content/checklistVersions";
import { caseView, type Stage } from "./caseView";
import type { FilingState } from "../../content/acgme/filingStatus";
import { logView } from "../../content/onboarding";
import { EntryRow } from "../Discovery";
import { feel } from "../../services/haptics";
import { DICTATION_ENABLED } from "../../content/dictation";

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

/** Keep drafts mounted once opened, including an unsaved note across stage switches. */
function Details({ title, children }: PropsWithChildren<{ title: string }>) {
  const [opened, setOpened] = useState<"new" | "open" | "closed">("new");
  const open = opened === "open";
  return (
    <>
      <Button
        subtle
        title={title}
        expanded={open}
        onPress={() => setOpened(open ? "closed" : "open")}
      />
      {opened !== "new" ? (
        <View style={{ display: open ? "flex" : "none", gap: 16 }}>
          {children}
        </View>
      ) : null}
    </>
  );
}

/** The case page's body, shared by /case/[id] and the middle tab (D-55). */
export function CasePage({
  initialStage = "prep",
  c,
  onDeleted,
  logNow,
  place = "page",
}: {
  c: GasCase;
  initialStage?: "room" | "prep";
  /**
   * S-041: "or" is the case inside the OR tab, under the crisis chips. There the stage choice (the tab is already In
   * room, and Log repeats the pinned "Case done · log it") and the before-logging questions move below the checklist,
   * so the first screen of an iPhone SE holds the crisis chips, the case's tools and what is left. Nothing is removed.
   */
  place?: "page" | "or";
  onDeleted?: () => void;
  /** S-005: open the log sheet at once ("Just log it" from a pasted note). */
  logNow?: boolean;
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
  const { data: settings } = useStore(preferencesStore);
  const [stage, setStage] = useState<Exclude<Stage, "log">>(initialStage);
  const [logging, setLogging] = useState(!!logNow && !c.loggedAt);
  const [message, setMessage] = useState("");
  const profile = logView(settings.role);
  const view = caseView(c, {
    depth: settings.caseDepth,
    stage: logging ? "log" : stage,
    profile,
  });
  const { progress } = view;
  const log = () =>
    c.loggedAt ? router.push("/(tabs)/log") : setLogging(true);
  const attending = c.draft.attending.trim();
  const theirs = prefsFor(prefs, attending);
  const prefsOnCase =
    !!theirs &&
    c.checklist.some(
      (i) => i.source === `attending:${theirs.name.toLowerCase()}`,
    );
  const staff = [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)];
  const undo = undoable(c);
  const stageRow = (
    <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
      <Button
        subtle
        title="Prep"
        selected={view.stage === "prep"}
        onPress={() => setStage("prep")}
      />
      <Button
        subtle
        title="In room"
        selected={view.stage === "room"}
        onPress={() => setStage("room")}
      />
      <Button
        subtle
        title="Log"
        // Review (run 139): the spoken name starts with the visible word (WCAG 2.5.3).
        label={
          c.loggedAt
            ? "Log: open the case log"
            : stage === "room"
              ? "Log"
              : "Log: case done"
        }
        selected={logging}
        onPress={log}
      />
    </View>
  );
  return (
    <>
      {note ? <Notice>{note}</Notice> : null}
      {message ? <Notice>{message}</Notice> : null}

      {view.header.length ? (
        <Txt muted size={15}>
          {view.header.join(" · ")}
        </Txt>
      ) : null}
      {place === "or" ? null : stageRow}
      {!logging ? (
        <ScreenFooter>
          <Button
            title={view.action}
            onPress={
              stage === "prep" && !c.loggedAt ? () => setStage("room") : log
            }
          />
        </ScreenFooter>
      ) : null}
      <CaseTools tools={view.tools} />
      <CasePrep
        c={c}
        prefs={prefs}
        actions={{
          attending:
            theirs && !prefsOnCase ? (
              <AsyncButton
                subtle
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
            ) : null,
          checklist: !c.checklist.some(
            (i) => i.source === AIRWAY_PLAN_SOURCE,
          ) ? (
            <AsyncButton
              subtle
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
          ) : null,
          room: !c.checklist.some((i) => i.source === ROOM_SOURCE) ? (
            <AsyncButton
              subtle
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
                  const r = addRoomChecklist(
                    x,
                    caseRoomChecklist(x),
                    new Date(),
                  );
                  n = r.added;
                  return r.case;
                });
                setNote(`Added ${n} room setup items, Machine to Special.`);
              }}
            />
          ) : null,
        }}
      />
      {place === "or" ? null : <BoardAsks c={c} />}
      <Heading>{`Checklist (${progress.done}/${progress.total})`}</Heading>
      {c.checklist.length ? null : (
        <Txt muted>
          No setup matched yet. Add a plan or a checklist below, or open a case
          setup in the library.
        </Txt>
      )}
      <CaseSections c={c} save={save} view={view} />
      <SaveAsMine c={c} staff={staff} />
      {place === "or" ? (
        <>
          <BoardAsks c={c} />
          {stageRow}
        </>
      ) : null}
      <Details title="Setup, tools and reading">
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
        <CaseCalculators c={c} />
        <CaseRiskScores c={c} />
      </Details>
      <CaseSuggestions c={c} />
      <Details title="Plan and notes">
        <CasePlanNote key={`plannote-${c.id}`} c={c} />
        <CaseNotes key={`notes-${c.id}`} c={c} staff={staff} />
      </Details>
      <FinishCase
        c={c}
        open={logging}
        setOpen={setLogging}
        setMessage={setMessage}
      />
      <Details title="Add to this case">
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
        {/* D-82: dictated pre-charting moves to 3.0-1; in 2.0 a plan is pasted. */}
        {DICTATION_ENABLED ? (
          <Button
            subtle
            title="Dictate into this case"
            onPress={() =>
              router.push({ pathname: "/pre-chart", params: { into: c.id } })
            }
          />
        ) : null}
        <AddFromLibrary c={c} save={save} setNote={setNote} />
        {/* S-046a (packet 029 §1): "Use one of mine" is the case page's entry to My checklists. It shows even with no
            list saved yet, and then opens My checklists to make one. */}
        <Button
          subtle
          title={picking ? "Hide my checklists" : "Use one of mine"}
          expanded={picking}
          onPress={() => setPicking((p) => !p)}
        />
        {picking && !lists.length ? (
          <>
            <Txt muted size={15}>
              No checklists of your own yet.
            </Txt>
            <Button
              subtle
              title="Open My checklists"
              onPress={() => router.push("/my-checklists")}
            />
          </>
        ) : null}
        {picking &&
          // S-047: one entry per list; the version that matches this case's attending or site is offered.
          roots(lists).map((root) => {
            const pick = pickVersion(lists, root, c.draft);
            const l = pick.list;
            return (
              <AsyncButton
                key={root.id}
                title={
                  pick.why === "default"
                    ? l.title
                    : `${l.title} (this case's ${pick.why})`
                }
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
            );
          })}
      </Details>
      <Details title="History and delete">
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
            // S-075: ask first; the alert's words are generic (B-14b).
            // S-111: a Delete pressed while Gas is locked, or after it left the screen, deletes nothing.
            const sure = await confirmDelete({
              os: Platform.OS,
              alert: (title, message, buttons) =>
                Alert.alert(title, message, buttons),
              confirm: browserConfirm(),
              locked: lockedNow,
              onBackground: (cb) => {
                const sub = AppState.addEventListener(
                  "change",
                  (s) => s === "background" && cb(),
                );
                return () => sub.remove();
              },
            });
            if (!sure) return;
            if (lockedNow()) return;
            await workspaceStore.update((v) => v.filter((x) => x.id !== c.id));
            // S-113: typed notes a refused save left in memory go with the case.
            unsavedNotes.delete(c.id);
            onDeleted?.();
          }}
        />
      </Details>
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
/**
 * S-004 step 3: the top of the case page is one line naming what is left; the full lines, and the buttons that
 * add the room set-up, airway plan and attending preferences, open under it.
 */
function CasePrep({
  c,
  prefs,
  actions,
}: {
  c: GasCase;
  prefs: AttendingPrefs[];
  actions: Partial<Record<PrepId, React.ReactNode>>;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const lines = casePrep(c, prefs);
  const left = lines.filter((l) => !l.done).length;
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 48,
        }}
      >
        <View style={{ flex: 1 }}>
          <Txt bold>{left ? `${left} remaining` : "Preparation complete"}</Txt>
          {open ? <Txt size={15}>{prepSummary(lines)}</Txt> : null}
        </View>
        <Chevron size={18} color={t.muted} strokeWidth={2} />
      </Pressable>
      {open
        ? lines.map((l) => (
            <React.Fragment key={l.id}>
              <Txt size={15} muted={l.done}>
                {`${l.done ? "✓ Done" : "○ To do"} · ${l.text}`}
              </Txt>
              {actions[l.id] ?? null}
            </React.Fragment>
          ))
        : null}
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

function CaseSuggestions({ c }: { c: GasCase }) {
  // S-004 (spec 05 §5): a suggested calculator opens in place, as the tool row's chips do; the case stays on screen.
  const [inPlace, setInPlace] = useState<string | null>(null);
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
            closeLabel="Close"
            onCancel={() => setInPlace(null)}
          >
            <ToolPanel
              id={open.id}
              prefill={prefillFromParams(open, params)}
              answered={choicesFromParams(open, params)}
            />
          </CaseEditorSheet>
        );
      })()}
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
    // S-053: collapsed to its title and count; the scores open on tap.
    <Details title={`Risk scores for this case (${scores.length})`}>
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
    </Details>
  );
}

/** W-06: calculators that take this case's weight or height, opened with them filled in. */
function CaseCalculators({ c }: { c: GasCase }) {
  const router = useRouter();
  // W-06, E-16: weight, height, sex, creatinine, hemoglobin and hematocrit from the case (content/casePrep.ts).
  const { links, evidence } = caseCalculatorLinks(c);
  return (
    <Details
      title={`Calculators for this case${links.length ? ` (${links.length})` : ""}`}
    >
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
    </Details>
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
        <Details title={`Drugs on this case (${drugs.length})`}>
          {drugs.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </Details>
      ) : null}
      {reading.length ? (
        <Details title={`Blocks, tools and reading (${reading.length})`}>
          {reading.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </Details>
      ) : null}
    </>
  );
}

/**
 * S-111: typed notes whose automatic save the phone refused after the case page had gone, by case id, with the saved
 * notes they were typed over. Kept in memory only, never in storage, because the text is not yet de-identified (D-07).
 * The page starts from it when it opens again, still edited, so the next save tries again, but only while the saved
 * notes are unchanged (startingNotes); any later save of the case's notes from this field clears it.
 */
const unsavedNotes = new Map<string, UnsavedNotes>();

/** W-19: notes for the case, de-identified on this phone before they are kept (D-07). */
function CaseNotes({ c, staff }: { c: GasCase; staff: string[] }) {
  const [start] = useState(() => startingNotes(unsavedNotes.get(c.id), c.notes));
  const [text, setText] = useState(start.text);
  const [said, setSaid] = useState("");
  // S-111: the last save was refused; the typed text stays in the field and stays edited.
  const [notSaved, setNotSaved] = useState(false);
  // S-111: typing a refused save left in memory was dropped because the notes were saved since; say it was not saved.
  const [earlierNotSaved, setEarlierNotSaved] = useState(start.dropped);
  const navigation = useNavigation();
  // S-075: the latest text and staff, for the saves that run outside a render (leaving the page, unmount).
  const latest = useRef({ text, staff, notes: c.notes });
  useEffect(() => {
    latest.current = { text, staff, notes: c.notes };
  });
  const lastSent = useRef<string | undefined>(undefined);
  // Set by typing, cleared when that text is sent to be saved. Only an edited field saves on its own: one that was
  // not edited holds an old copy and would overwrite notes added elsewhere (the S-054 dose line).
  const edited = useRef(start.edited);
  const mounted = useRef(true);
  const id = c.id;
  // The saved notes the field last followed, so a field whose typing was reverted to them still follows a change.
  const shownNotes = useRef(c.notes);
  // A field that was not edited follows the saved notes when they change elsewhere.
  useEffect(() => {
    const before = shownNotes.current;
    shownNotes.current = c.notes;
    setText((now) => followSavedNotes(edited.current, now, c.notes, before));
  }, [c.notes]);
  /** One save for every path: de-identified on this phone (D-07), skipped when nothing was edited or changed. */
  const persist = useCallback(
    async (typedNow?: string) => {
      const field = {
        text: typedNow ?? latest.current.text,
        saved: latest.current.notes,
        lastSent: lastSent.current,
      };
      const typed = notesToPersist({ edited: edited.current, ...field });
      if (typed === null) {
        // Typing reverted to the saved notes (or already sent) is no longer edited, so the field follows notes added
        // elsewhere and no later save writes this copy over them.
        edited.current = stillEdited({ edited: edited.current, ...field });
        return;
      }
      lastSent.current = typed;
      edited.current = false;
      let removed = "";
      let kept = "";
      try {
        await saveCase(id, (x) => {
          if (notesToSave(typed, x.notes) === null) {
            kept = x.notes ?? "";
            return x;
          }
          const r = setCaseNotes(x, typed, latest.current.staff, new Date());
          if (r.removed.length) removed = describeFindings(r.removed);
          kept = r.case.notes ?? "";
          return r.case;
        });
      } catch {
        // Not saved: the typing stays edited, so the next save tries again.
        edited.current = true;
        lastSent.current = undefined;
        // S-111: no save path throws (blur, leaving, backgrounding and unmount call it with void). On the page the
        // refusal shows next to the field and is felt (Y-07a); after the page has gone, the text waits in memory for
        // the page's return.
        if (mounted.current) {
          setNotSaved(true);
          feel("saveFailed");
        } else unsavedNotes.set(id, { typed, base: field.saved });
        return;
      }
      // Saved: nothing typed in this case's notes waits in memory any more.
      unsavedNotes.delete(id);
      if (!mounted.current) return;
      setNotSaved(false);
      setEarlierNotSaved(false);
      // Keep anything typed while the save ran.
      setText((now) => (now === typed ? kept : now));
      setSaid(
        removed ? `Saved. Removed on this phone: ${removed}.` : "Saved.",
      );
    },
    [id],
  );
  useEffect(() => {
    mounted.current = true;
    // S-111: the field has started from any text a refused save left behind; it is the field's again.
    unsavedNotes.delete(id);
    // Leaving the case page saves the notes and never blocks it. expo-router 58 has no "beforeRemove" event: "blur"
    // covers a screen pushed on top or a tab switch, and the unmount flush below covers the page being removed.
    const off = navigation.addListener("blur", () => {
      void persist();
    });
    // S-111: Gas leaving the screen (home, app switch, lock, a call) saves too: iOS may end it there without an unmount.
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background" || s === "inactive") void persist();
    });
    return () => {
      off();
      mounted.current = false;
      sub.remove();
      // Unmount flush: the latest text in the ref is saved.
      void persist();
    };
  }, [id, navigation, persist]);
  return (
    <>
      <Heading>Notes</Heading>
      <Field
        label="Notes for this case (no patient identifiers)"
        value={text}
        onChange={(v) => {
          // New typing is a new save, even if it repeats text de-identification changed.
          lastSent.current = undefined;
          edited.current = true;
          // An old "Saved." would show over unsaved typing.
          setSaid("");
          setEarlierNotSaved(false);
          setText(v);
        }}
        onBlur={() => void persist(text)}
        multiline
      />
      {said ? <Notice>{said}</Notice> : null}
      {notSaved && text !== (c.notes ?? "") ? (
        <Notice error>{storeWriteText(["cases"])}</Notice>
      ) : null}
      {/* S-113: typing from an earlier refused save gave way to notes saved since; that is not a refused write now. */}
      {earlierNotSaved ? <Notice error>{EARLIER_NOTES_NOT_SAVED}</Notice> : null}
      {text !== (c.notes ?? "") ? (
        <AsyncButton title="Save notes" action={() => persist(text)} />
      ) : null}
    </>
  );
}

/**
 * W-18, S-005: finish the case where it was worked. "Case done · log it" opens the log sheet (features/LogFlow.tsx),
 * which asks only for the ACGME fields the case still owes, one tap each, then shows the entry and logs it. A logged
 * case waits in the background for File all ready (W-10); a field answered later also fixes the logged copy.
 */
function FinishCase({
  c,
  open,
  setOpen,
  setMessage,
}: {
  c: GasCase;
  open: boolean;
  setOpen: (v: boolean) => void;
  setMessage: (s: string) => void;
}) {
  const router = useRouter();
  const d = c.draft;
  const missing = owed(c);
  const { data: filing } = useCurrentFilings();
  const { data: prefs } = useStore(preferencesStore);
  const { acgme } = logView(prefs.role);
  const status = displayStatus(c, filing[d.caseId]?.status);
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
  const needs = missing.join(", ").toLowerCase();
  return (
    <>
      <Heading>{c.loggedAt ? "Logged" : "Done with this case?"}</Heading>
      {c.loggedAt ? (
        <>
          <Txt muted size={15}>
            {!acgme
              ? "In your case log."
              : missing.length
                ? `In your case log; ${needs} still owed before it can be filed.`
                : "In your case log and ready to file. It waits under Log until you tap File all ready."}
          </Txt>
          {missing.length ? (
            <Button
              title={`Finish the log (${missing.length} to answer)`}
              onPress={() => setOpen(true)}
            />
          ) : null}
          <Button
            subtle
            title={acgme ? "Open the case log and filing" : "Open the case log"}
            onPress={() => router.push("/(tabs)/log")}
          />
        </>
      ) : (
        <>
          {missing.length ? (
            <Txt muted size={15}>
              Gas will ask for: {needs}.
            </Txt>
          ) : null}
        </>
      )}
      {open ? (
        <LogFlow
          c={c}
          acgme={acgme}
          onClose={(message) => {
            setOpen(false);
            if (message) setMessage(message);
          }}
        />
      ) : null}
    </>
  );
}

/**
 * W-22. Older preparations get their own explicit action, even when today's group is empty.
 */
export function LogTodayButton({ min = 1 }: { min?: number }) {
  const { data: cases } = useStore(workspaceStore);
  // U1.4 (S-074): the role only; this button sits on Today, which no longer re-renders on every preference write.
  const prefs = { role: usePreference("role") };
  const countLine = useCountLine();
  const [said, setSaid] = useState("");
  const groups = logGroups(cases, useLocalDay());
  const batch = (rows: GasCase[], label: string) => {
    const incomplete = rows.filter((c) => owed(c).length).length;
    return (
      <AsyncButton
        title={incomplete ? `${label} · Finish later for ${incomplete}` : label}
        action={async () => {
          const result = await saveToLog(
            workspaceStore,
            acgmeCaseStore,
            rows.map((c) => c.id),
            new Date(),
            incomplete ? "finish-later" : "ready",
          );
          feel("caseSaved");
          // S-007: the counts this save moved, as on the Quick Log (Gas's own log until ACGME reads them back).
          setSaid(
            withCount(
              `Added ${result.logged} to your case log.` +
                (logView(prefs.role).acgme && result.owed.length
                  ? ` ${result.owed.length} still need details. See To finish on Today.`
                  : ""),
              logView(prefs.role).acgme
                ? countLine(result.before, result.log)
                : null,
            ),
          );
        }}
      />
    );
  };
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
