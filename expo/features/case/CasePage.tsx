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
  casePrep,
  prepSummary,
  type PrepId,
} from "../../content/casePrep";
import { Pressable, View } from "react-native";
import { ChevronDown, ChevronUp } from "../../components/ui/icons";
import {
  caseRoomChecklist,
  caseRoomTypes,
  ROOM_SOURCE,
} from "../../content/caseRoom";
import React, { useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  ScreenFooter,
  useTheme,
  Button,
  Heading,
  Notice,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  preferencesStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import {
  addAttendingPrefs,
  addRoomChecklist,
  caseStaff,
  GasCase,
} from "../../content/caseWorkspace";
import { prefsFor, type AttendingPrefs } from "../../content/attendingPrefs";
import { staffNames } from "../../content/acgme/quickLog";
import {
  AIRWAY_PLAN_SOURCE,
  airwayPlanChecklist,
} from "../../content/airwayPlan";
import { CaseSections } from "../CaseSections";
import { CaseTools } from "../CaseTools";
import { SaveAsMine } from "./SaveAsMine";
import { caseView, type Stage } from "./caseView";
import { logView } from "../../content/onboarding";
import { AddToThisCase } from "./AddToThisCase";
import { BoardAsks } from "./BoardAsks";
import { CaseHistory } from "./CaseHistory";
import { CaseNotes } from "./CaseNotes";
import { CasePlanNote } from "./CasePlanNote";
import {
  CaseCalculators,
  CaseDrugsAndReading,
  CaseRiskScores,
  ProcedurePrimer,
} from "./CaseReading";
import { CaseSuggestions } from "./CaseSuggestions";
import { Details } from "./Details";
import { FinishCase } from "./FinishCase";
import { saveCase } from "./saveCase";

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
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const [note, setNote] = useState("");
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
        <AddToThisCase c={c} save={save} staff={staff} setNote={setNote} />
      </Details>
      <Details title="History and delete">
        <CaseHistory c={c} save={save} onDeleted={onDeleted} />
      </Details>
    </>
  );
}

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
