/**
 * S-007 (06-FEATURES F09): the day wrap-up sheet. One card per open case, each with its open questions as chips; one
 * Log logs every case that then owes nothing. A case still owing a field is skipped and stays in the wrap-up (D-22).
 * Filing stays a separate tap on the ready list (D-13, D-49). S-244: each case also has "Not my case" (NotMine.tsx).
 * U3.6 (K-23a): one sheet (CaseEditorSheet, in a GuardedSheet or a GuardedModal, so the lock covers it, B-14b), a section per open
 * day of the last seven, newest first. One footer: "Log 5 cases", or, while nothing is ready, a line naming what is left.
 * Fix pass: each day's cases are rows on one grouped surface (RowGroup), so the answer chips are the only bordered
 * controls; a case whose last question is answered folds to one row that a tap opens again (wrapUpReopenAfter).
 * Rebase fix pass (lead decisions, GAS2-S3-5): a case that owes nothing has a check and is logged only once checked, so
 * no case is logged unseen. Nothing is counted before the workspace and the case log have loaded (B-20b).
 * Fix pass 5 (lead review): only a case the Log can take has the check (wrapUpIncludable); a detail no chip gives is
 * typed on the case's own page (wrapUpFinishPath), after the wrap-up has closed.
 * S-178 to S-180: `answers` keeps of `given` what the cards still ask (wrapUpLive); the Log patches stored cases as
 * it finds them and leaves out a case changed since this render; every suggested value it files is marked (D-51).
 * T-C3.6c: on the iPhone the sheet is a page of its own (app/wrap-up.tsx, a form sheet); on the web and Android it is drawn over
 * the Log tab. The answers and checks are in `hold`, outside the sheet, so Crisis, a link and the app lock lose none, and a
 * Log that is running ends, and says so on the Log tab, wherever the resident is by then.
 */
import React from "react";
import { AccessibilityInfo, Platform, View } from "react-native";
import { Button, Notice, Row, RowGroup, Skeleton, Txt } from "../../components/ui";
import { useScreenReader } from "../../components/ui/useScreenReader";
import type { GasCase } from "../../content/caseWorkspace";
import { sheetHold } from "../../content/sheetHold";
import { acgmeCaseStore, caseRecords, filingStore, maybeSent, useStore, workspaceStore } from "../../services/data";
import { editPages, saveToLog } from "../../services/workspaceLog";
import { feel } from "../../services/haptics";
import { useKnownNames } from "./useKnownNames";
import { useLocalDay } from "../../services/useServiceDay";
import { localDate } from "../../content/serviceDay";
import { CaseEditorSheet } from "../CaseEditorSheet";
import { sheetIsPage, useSheetDraft, useSheetOwner, useSheetPage } from "../useSheetRoute";
import { useCountLine, withCount } from "./useCountLine";
import { afterFold, useReadAfterFold } from "./useReadNext";
import { useWrapOpen } from "./useWrapOpen";
import { NotMineButton, NotMineUndo, SharedCaseRule } from "./NotMine";
import { wrapUpRow } from "./WrapUpRow";
import { wrapUpHeld, wrapUpKeep, wrapUpWrite } from "./wrapUpWrite";
import { wrapUpChangedSaid } from "./wrapUpValues";
import {
  wrapUpFinishPath,
  wrapUpFolded,
  wrapUpFooter,
  wrapUpHeader,
  wrapUpLeft,
  wrapUpLive,
  wrapUpOpen,
  wrapUpOwing,
  wrapUpPlan,
  wrapUpReopenAfter,
  wrapUpSaid,
  wrapUpSections,
  type WrapAnswer,
  type WrapCard,
  type WrapQuestion,
} from "./wrapUpModel";

type Draft = {
  given: Record<string, WrapAnswer[]>;
  /** Finished cases the resident tapped open again; a single-choice answer folds the case back. */
  reopened: ReadonlySet<string>;
  /** Cases that owe nothing and that the resident checked: only these (and answered cases) are logged. */
  included: ReadonlySet<string>;
  /** While the Log runs: the cases as they were at the tap, drawn until the sheet has gone. */
  logging: GasCase[] | null;
  /** Why the last Log failed, and how many have: the form goes to its top for each. */
  failed: string;
  tries: number;
};
/** What the sheet hands back: what was logged (`check`, S-872: some are to be checked on the ACGME list), or, for a page opened
 * from inside it, the answers for when Wrap up is opened again. */
type Said = { text: string; check: boolean } | { kept: Draft };

const NOTHING: Draft = { given: {}, reopened: new Set(), included: new Set(), logging: null, failed: "", tries: 0 };
/** Something is answered or checked for a case that is there to be logged. */
const answersFor = (cards: readonly WrapCard[], { given, included }: Draft) =>
  Object.keys(wrapUpLive(cards, given)).length > 0 || cards.some((c) => included.has(c.id));
const hold = sheetHold<Draft, Said>(
  (draft) => !!draft.logging || answersFor(wrapUpSections(workspaceStore.snapshot().data, localDate()).flatMap((s) => s.cards), draft),
  { lapses: false, keeps: (said) => "kept" in said },
);
/** On the newest draft, not the one drawn: a Log that ends later changes nothing of what was tapped meanwhile. */
const set = (change: (draft: Draft) => Partial<Draft>) => {
  const now = hold.draft();
  if (now) hold.change({ ...now, ...change(now) });
};

/** The row on the Log tab, what the sheet says as it closes, and the sheet itself where it is no page of its own. */
export function WrapUp() {
  const { data: workspace, loaded } = useStore(workspaceStore);
  const { data: log, loaded: logLoaded } = useStore(acgmeCaseStore);
  const names = useKnownNames(log);
  const today = useLocalDay();
  const { open, said, drawn } = useSheetOwner(hold, "/wrap-up");
  const start = () => open(() => (said && "kept" in said ? said.kept : NOTHING));
  // U3.6, S-185, S-183: every /log?wrap= arrival opens the sheet, a repeated value too (useWrapOpen takes it away).
  useWrapOpen(start);
  // Nothing is counted before both stores have loaded (B-20b).
  const cards = loaded && logLoaded ? wrapUpSections(workspace, today, names).flatMap((s) => s.cards) : [];
  const logged = said && "text" in said ? said : null;
  if (!cards.length && !logged && !drawn) return null;
  return (
    <View style={{ gap: 8 }}>
      {logged ? <Notice appear caution={logged.check}>{logged.text}</Notice> : null}
      {cards.length > 0 && (
        <RowGroup>
          <Row
            title="Wrap up"
            icon="check"
            value={`${cards.length}`}
            numeral
            label={`Wrap up: ${cards.length} open ${cards.length === 1 ? "case" : "cases"}`}
            hint="Every case from the last seven days you have not logged, by day, with its open questions."
            onPress={start}
          />
        </RowGroup>
      )}
      {drawn ? <WrapUpSheet native={false} /> : null}
    </View>
  );
}

/** The route's page. */
export default function WrapUpPage() {
  useSheetPage(hold, "/log");
  return sheetIsPage() ? <WrapUpSheet native /> : null;
}

function WrapUpSheet({ native }: { native: boolean }) {
  const held = useSheetDraft(hold);
  return held.draft ? <WrapUpCases native={native} draft={held.draft} live={held.live} /> : null;
}

function WrapUpCases({ native, draft, live }: { native: boolean; draft: Draft; live: boolean }) {
  const { given, reopened, included, failed, tries } = draft;
  const { data: workspace, loaded } = useStore(workspaceStore);
  const { data: log, loaded: logLoaded } = useStore(acgmeCaseStore);
  const names = useKnownNames(log);
  // The count, the empty line and the attending and site chips (known names from the case log) wait for both stores.
  const storesLoaded = loaded && logLoaded;
  const countLine = useCountLine();
  const today = useLocalDay();
  const busy = !!draft.logging;
  const list = draft.logging ?? (storesLoaded ? workspace : []);
  const sections = wrapUpSections(list, today, names);
  const cards = sections.flatMap((s) => s.cards);
  const answers = wrapUpLive(cards, given);
  // The one Log covers every case shown: every section is on the one list.
  const plan = wrapUpPlan(wrapUpOpen(list, today), answers, new Date(), included);
  // C3.4: an answer that folds its case takes its chips away, so VoiceOver is moved on; with it running nothing moves.
  const { at, answered } = useReadAfterFold((id) => wrapUpFolded(id, plan.ready, reopened), (id) => afterFold(cards, answers, id));
  const listening = useScreenReader();
  const left = wrapUpLeft(cards, answers);
  const foot = wrapUpFooter(plan.log.length, left, plan.unchecked.length, wrapUpOwing(cards, answers), cards.length);
  const empty = storesLoaded && cards.length === 0;
  const logAll = async () => {
    if (!plan.log.length || !live || hold.draft()?.logging) return;
    set(() => ({ logging: list, failed: "" }));
    try {
      const now = new Date();
      // The answers go on first, so a case skipped here keeps them; each on the stored case, never a render snapshot
      // (S-180). saveToLog leaves out a case whose values differ from this render's (S-178).
      await filingStore.load(); // S-456: `maybeSent` reads it
      await editPages(caseRecords, (v) => wrapUpWrite(v, answers, now), maybeSent);
      const keep = wrapUpKeep(plan.cases);
      const result = await saveToLog(caseRecords, plan.log, now, "ready", keep, maybeSent);
      const held = wrapUpHeld(result.cases, plan.log, result.left, filingStore.snapshot().data);
      const changed = result.left.length;
      if (plan.log.length > changed) feel("caseSaved"); // Nothing logged (every case changed): no success haptic.
      const text = withCount(
        held ? wrapUpSaid(plan.log.length - changed, plan.skipped.length, held) + wrapUpChangedSaid(changed)
          : wrapUpSaid(plan.log.length - changed, plan.skipped.length) + wrapUpChangedSaid(changed),
        countLine(result.before, result.log));
      hold.done({ text, check: held > 0 });
    } catch (e) {
      feel("saveFailed");
      const why = e instanceof Error ? e.message : "Could not log. Try again.";
      set((now) => ({ logging: null, failed: why, tries: now.tries + 1 }));
      if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(why);
    }
  };
  const chosen = (id: string, field: string) =>
    answers[id]?.find((a) => a.field === field)?.values ?? [];
  const setIncluded = (change: (all: ReadonlySet<string>) => ReadonlySet<string>) => set((now) => ({ included: change(now.included) }));
  const reopen = (id: string, on: boolean) =>
    set((now) => {
      const out = new Set(now.reopened);
      if (on) out.add(id);
      else out.delete(id);
      return { reopened: out };
    });
  const choose = (id: string, q: WrapQuestion, option: string) => {
    feel("answerChosen");
    // A technique toggles and keeps the case open for the next one (fix pass: even a case it finishes); any other
    // answer folds it back.
    set((now) => {
      const mine = now.given[id] ?? [];
      const was = mine.find((a) => a.field === q.field)?.values ?? [];
      // Anesthesia type takes more than one technique: a chip toggles, with no Done.
      const values = q.multi
        ? was.includes(option)
          ? was.filter((v) => v !== option)
          : [...was, option]
        : [option];
      const rest = mine.filter((a) => a.field !== q.field);
      const nextAnswers = values.length ? [...rest, { field: q.field, values }] : rest;
      const out = { ...now.given, [id]: nextAnswers };
      if (!nextAnswers.length) delete out[id];
      return { given: out, reopened: wrapUpReopenAfter(now.reopened, id, q) };
    });
    answered(id);
  };
  // U3.6: with cases, the footer is the sheet's one filled primary ("Log 5 cases"), or, with none ready, a plain line
  // naming what is left (no disabled button). Rebase fix pass: with nothing open, the bar's one filled primary is Log a
  // case (it closes the wrap-up first; the Log tab opens the log sheet once this one is gone, useAfterSheet).
  // S-897: why a Log failed is said at the top of the form and never here: pinned, it would cover the form at the largest text.
  const footer =
    cards.length > 0 || empty ? (
      <>
        {cards.length > 0 && foot.note ? (
          <View accessibilityLiveRegion="polite" style={{ alignItems: "center" }}>
            <Txt muted role="body">
              {foot.note}
            </Txt>
          </View>
        ) : null}
        {cards.length > 0 && foot.log ? (
          <Button
            title={foot.log}
            disabled={busy}
            hint={
              plan.skipped.length
                ? `${plan.skipped.length} still ${plan.skipped.length === 1 ? "owes a field and stays" : "owe a field and stay"} in Wrap up.`
                : undefined
            }
            onPress={() => void logAll()}
          />
        ) : null}
        {empty ? (
          <Button
            title="Log a case"
            hint="Closes the wrap-up and opens a sheet to type or paste the case."
            onPress={() => hold.done(null, "/capture?mode=log")}
          />
        ) : null}
      </>
    ) : undefined;
  // Fix pass 5: a detail no chip gives is typed on the case's own page, in its log sheet; the wrap-up closes first
  // (no sheet over a sheet). Answers already tapped stay for when it is reopened.
  // The text button's own 16 pt inset lines its words up with the row's text.
  const casePage = (c: (typeof cards)[number]) => (
    <View style={{ alignItems: "flex-start" }}>
      <Button
        title="Open case page"
        subtle
        plain
        label={`Open ${c.title} to type a detail`}
        hint="Closes the wrap-up and opens this case's log sheet."
        onPress={() => hold.done({ kept: { ...draft, failed: "" } }, wrapUpFinishPath(c.id))}
      />
    </View>
  );
  const row = wrapUpRow({ plan, included, setIncluded, answers, reopened, reopen, chosen, choose, casePage, at, listening });
  const card = (c: (typeof cards)[number]) => (
    <View key={c.id}>
      {row(c)}
      {/* S-244: after Undo a case waits for its check again, so it is never logged unseen. */}
      <NotMineButton id={c.id} name={c.title} disabled={busy} onDone={() => setIncluded((all) => new Set([...all].filter((id) => id !== c.id)))} />
    </View>
  );
  const undo = <NotMineUndo />; // S-244: in view at every text size, unlike the footer
  return (
    <CaseEditorSheet
      title="Wrap up"
      closeLabel="Close"
      nativeSheet={native}
      busy={busy}
      dirty={live && answersFor(cards, draft)}
      toast={undo}
      onCancel={() => hold.done()}
      shows={`try ${tries}`}
      actions={footer}
    >
      {failed ? <Notice key={tries} error appear>{failed}</Notice> : null}
      {cards.length ? (
        sections.map((s) => (
          <View key={s.day} style={{ gap: 8 }}>
            <View accessibilityRole="header">
              <Txt bold>{wrapUpHeader(s)}</Txt>
            </View>
            <RowGroup>{s.cards.map(card)}</RowGroup>
          </View>
        ))
      ) : storesLoaded ? (
        <Txt muted role="body">
          Nothing to wrap up. Cases you did and have not logged show here.
        </Txt>
      ) : (
        <Skeleton widths={["90%", "60%"]} label="Loading cases to wrap up" />
      )}
      {cards.length ? <SharedCaseRule /> : null}
    </CaseEditorSheet>
  );
}
