/**
 * W-03, W-04, W-05: one case. Tool view first: what it is, what is still owed for ACGME, then the merged checklist
 * (setups, the resident's plan, attending preferences, their own items) grouped by phase in the M-10 colours, with
 * ticks saved on the case. W-07: the plan form opens from here (app/case-plan.tsx). "Add to this case" takes a pasted
 * plan, a dictation, one of My checklists, the attending's preferences or a typed item; each input says what it added
 * and can be undone from "What was added".
 * D-55: the same body is the middle tab when a case is current (app/(tabs)/or/index.tsx), with the drugs and reading
 * the case names (W-21), notes (W-19) and "Case done · log it" with the owed fields asked in place (W-18).
 */
import { casePrep, prepSummary, type PrepId } from "../../content/casePrep";
import { View } from "react-native";
import { Pressable } from "../Pressable";
import { Icon } from "../../components/ui/Icon";
import {
  caseRoomChecklist,
  caseRoomTypes,
  ROOM_SOURCE,
} from "../../content/caseRoom";
import React, { useState } from "react";
import { useIsFocused, useRouter } from "expo-router";
import {
  AsyncButton,
  ScreenFooter,
  useTheme,
  Button,
  Segmented,
  Toast,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  acgmeSpellingStore,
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
import type { Pair } from "../../content/acgme/spelling";
import { prefsFor, prefsToAdd, type AttendingPrefs } from "../../content/attendingPrefs";
import { staffNames } from "../../content/acgme/quickLog";
import {
  AIRWAY_PLAN_SOURCE,
  airwayPlanChecklist,
} from "../../content/airwayPlan";
import { CaseSections } from "../CaseSections";
import { CaseTools } from "../CaseTools";
import { AskAfterLog } from "../attending/AskAfterLog";
import { caseView, prepLeftLine, type Stage } from "./caseView";
import { logView } from "../../content/onboarding";
import { AddToThisCase } from "./AddToThisCase";
import { BoardAsks, BoardAsksInline, boardAskNames } from "./BoardAsks";
import { caseDeletes, CaseHistory } from "./CaseHistory";
import { CaseSetupList } from "./CaseSetupList";
import { ChecklistHeading } from "./ChecklistHeading";
import { CaseSuggestions } from "./CaseSuggestions";
import { NotMineUndo } from "../log/NotMine";
import { DidYouMean } from "./DidYouMean";
import { FiledStatus, FinishCase, useLogStatus } from "./FinishCase";
import { SampleRow } from "./SampleRow";
import { markRoom, saveCase } from "./saveCase";
import { DELETED_MESSAGE } from "./undoDelete";
import { CaseSay, InRoom, ShownCase, useFeedback, useOpenedInRoom, usePendingDelete } from "./usePageState";
import { usePageSettled } from "./usePageSettled";
import { FactLine } from "../../components/ui/FactLine";

/** U2.7: the stage control's words; the values stay prep, room and log. */
const STAGE_TITLE: Record<Stage, string> = {
  prep: "Prep",
  room: "In room",
  log: "Log",
};
const STAGES: readonly Stage[] = ["prep", "room", "log"];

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
  const { data: pairs } = useStore(acgmeSpellingStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const { shown, say, hush } = useFeedback(useIsFocused(), place === "or");
  const setNote = say;
  // U2.7: a pending delete (Undo window) shows only the Undo toast (CaseHistory, undoDelete.ts).
  const { deleting, deleted, mayGoBack } = usePendingDelete(
    caseDeletes,
    c.id,
    onDeleted,
    say,
  );
  const { data: settings } = useStore(preferencesStore);
  // U3.3 third fix pass (states): until the resident picks a stage, a case already on ACGME (submitted, filed or
  // changed since filing) opens on Log, not on Prep with its pre-case nudge; any other case on initialStage.
  const [stage, setStage] = useState<Exclude<Stage, "log"> | null>(null);
  const [logging, setLogging] = useState(!!logNow && !c.loggedAt);
  // S-327: a log sheet that opens with the page waits until the page has arrived, or iOS drops it.
  const settled = usePageSettled(logging);
  const { sent, status } = useLogStatus(c);
  const setMessage = say;
  const profile = logView(settings.role);
  const view = caseView(c, {
    depth: settings.caseDepth,
    stage: logging ? "log" : (stage ?? (sent ? "log" : initialStage)),
    profile,
    sent,
    filed: status === "filed",
  });
  const { progress } = view;
  const inRoom = view.stage === "room";
  const save = (f: (x: GasCase) => GasCase) => saveCase(c.id, f, inRoom);
  useOpenedInRoom(c.id, place === "page" && initialStage === "room");
  const log = () => {
    void markRoom(c.id, inRoom);
    return c.loggedAt && !view.finish ? router.push("/(tabs)/log") : setLogging(true);
  };
  const attending = c.draft.attending.trim();
  const theirs = prefsFor(prefs, attending, pairs);
  const toAdd = prefsToAdd(prefs, attending, c.checklist, pairs);
  const staff = [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)];
  // U2.7: one segmented control. Its spoken names are its visible words (WCAG 2.5.3); Log opens the log sheet, or the
  // case log once the case is logged, exactly as the footer does.
  const stageRow = (
    <Segmented
      label="Stage"
      options={STAGES}
      display={(v) => STAGE_TITLE[v]}
      value={view.stage}
      onChange={(v) => {
        hush();
        if (v === "log") log();
        else {
          if (v === "room") void markRoom(c.id);
          // S-327: the open sheet covers this control, so a tap here means no sheet is showing: give the page back.
          setLogging(false);
          setStage(v);
        }
      }}
    />
  );
  const addRoom = async () => {
    let n = 0;
    await save((x) => {
      const r = addRoomChecklist(x, caseRoomChecklist(x), new Date());
      n = r.added;
      return r.case;
    });
    setNote(`Added ${n} room setup items, Machine to Special.`);
  };
  if (deleting)
    // Generic words only (B-14b): no procedure, attending or note text.
    return (
      <Toast message={DELETED_MESSAGE} onUndo={() => caseDeletes.undo(c.id)} />
    );
  return (
    <InRoom.Provider value={inRoom}>
    <ShownCase.Provider value={c.id}>
    <CaseSay.Provider value={say}>
      {/* C2.R: the OR tab draws this line itself, under its title and above the Crisis row (app/(tabs)/or/index.tsx). */}
      {place === "or" ? null : <FactLine facts={view.header} />}
      {/* U3.7 (S-083): a sample case says so once, under its title, with Dismiss in the same row. */}
      <SampleRow c={c} />
      {/* U2.7: the case is still being built; its suggestions arrive later (D-51: no vendor or model name). */}
      {c.buildPending ? <Txt muted role="body">Suggestions pending</Txt> : null}
      {/* U3.3 third fix pass (hierarchy): a case on ACGME says so first, under the header, above the stage control. */}
      <FiledStatus c={c} />
      {place === "or" ? null : stageRow}
      {/* S-280: it stays under the open log sheet, so on the web the button that opened the sheet is there for focus. */}
      <ScreenFooter>
        {shown.message ? <Toast {...shown} /> : null}
        <AskAfterLog caseId={place === "or" ? undefined : c.draft.caseId} where="footer" say={say} />
        {/* S-244: the batch on the OR tab is under the case, and a screen has one footer. D-74: one message, the newest. */}
        {place === "or" && !shown.message ? <NotMineUndo or /> : null}
        {/* U4.2 fix (S-108): in the OR tab the log bar is drawn subtle, as is every button of the case there (the OR
            tab draws CasePage under FilledButtons false). Fix pass 7 (hierarchy): it stays the tab's one focal
            action, drawn with the action colour's label and hairline (focal); the case's other buttons stay neutral. */}
        <Button
          title={view.action}
          subtle={place === "or"}
          focal={place === "or"}
          onPress={() => {
            hush();
            log();
          }}
        />
      </ScreenFooter>
      <AskAfterLog caseId={place === "or" ? undefined : c.draft.caseId} where="page" say={say} />
      <CaseTools tools={view.tools} caseId={c.id} />
      {/* No preparation nudge on a case already on ACGME (U3.3): only what is still asked, once it is read there (S-188). */}
      {sent ? null : (
        <CasePrep
          c={c}
          prefs={prefs}
          pairs={pairs}
          asks={place === "or" ? null : <BoardAsks c={c} />}
          actions={{
            attending:
              theirs && toAdd.length ? (
                <AsyncButton
                  subtle
                  title={`Add ${theirs.name}'s preferences (${toAdd.flatMap((p) => p.items).length})`}
                  action={async () => {
                    let n = 0;
                    await save((x) => {
                      n = 0;
                      for (const p of toAdd) {
                        const r = addAttendingPrefs(x, p, new Date());
                        n += r.added;
                        x = r.case;
                      }
                      return x;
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
                action={addRoom}
              />
            ) : null,
          }}
        />
      )}
      {sent && status !== "submitted" && place !== "or" ? <BoardAsks c={c} title="Not answered yet" /> : null}
      <ChecklistHeading progress={progress} segments={view.segments} filed={view.filed} />
      {c.checklist.length ? null : (
        <Txt muted>
          No setup matched yet. Add a plan or a checklist below, or open a
          case setup in the library.
        </Txt>
      )}
      <DidYouMean c={c} save={save} setNote={setNote} />
      <CaseSections c={c} save={save} view={view} place={place} />
      {place === "or" ? (
        <>
          <BoardAsks c={c} />
          {stageRow}
        </>
      ) : null}
      <CaseSuggestions c={c} />
      {/* U3.3 (hierarchy, density): one grouped list for the case's setup, the checklist's depth and Save as mine. */}
      <CaseSetupList c={c} staff={staff} rest={view.rest} addRoom={addRoom} setNote={setNote} />
      {/* U3.3 fix (density): Add to this case and History and delete end the Log area's one grouped list. */}
      <FinishCase
        c={c}
        open={logging && settled}
        setOpen={setLogging}
        setMessage={setMessage}
        folds={[
          {
            title: "Add to this case",
            content: (
              <AddToThisCase c={c} save={save} staff={staff} setNote={setNote} />
            ),
          },
          {
            title: "History and delete",
            content: (
              <CaseHistory
                c={c}
                save={save}
                onDeleted={deleted}
                mayGoBack={mayGoBack}
              />
            ),
          },
        ]}
      />
    </CaseSay.Provider>
    </ShownCase.Provider>
    </InRoom.Provider>
  );
}

/**
 * E-30 (D-22): what is ready and what is left before the case, one line per part, from what is on the case now. Each
 * line says "Done" or "To do" in words, not by colour alone (B-10).
 *
 * S-004 step 3: the top of the case page is one line naming what is left; the full lines, and the buttons that
 * add the room set-up, airway plan and attending preferences, open under it.
 *
 * U2.7: on the case page the board's "Before logging" questions join this line (one control above the fold, not two):
 * the line names them first and opens onto them, then the preparation lines. The OR tab keeps its own BoardAsks below
 * the checklist and passes no asks here.
 */
function CasePrep({
  c,
  prefs,
  pairs,
  actions,
  asks,
}: {
  c: GasCase;
  prefs: AttendingPrefs[];
  pairs: readonly Pair[];
  actions: Partial<Record<PrepId, React.ReactNode>>;
  asks?: React.ReactNode;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const lines = casePrep(c, prefs, pairs);
  const left = lines.filter((l) => !l.done).length;
  const askNames = asks ? boardAskNames(c) : "";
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
          {askNames ? <Txt bold>{`Before logging: ${askNames}`}</Txt> : null}
          <Txt bold={!askNames}>
            {prepLeftLine(left)}
          </Txt>
          {open ? <Txt role="body">{prepSummary(lines)}</Txt> : null}
        </View>
        <Icon name={open ? "chevron-up" : "chevron-down"} color={t.muted} />
      </Pressable>
      {askNames ? (
        <BoardAsksInline.Provider value={open ? "open" : "closed"}>
          {asks}
        </BoardAsksInline.Provider>
      ) : null}
      {open
        ? lines.map((l) => (
            <React.Fragment key={l.id}>
              <Txt role="body" muted={l.done}>
                {`${l.done ? "✓ Done" : "○ To do"} · ${l.text}`}
              </Txt>
              {actions[l.id] ?? null}
            </React.Fragment>
          ))
        : null}
    </>
  );
}
