/**
 * D-05 two-tap case entry (with D-06 "counts toward", D-07 starter templates, D-08 same as last case).
 * Tap 1: "Same as last case" or a template builds a draft. Tap 2: "Save case" on the confirm card.
 * Everything the ACGME form needs is visible on the card; details open only if something must change.
 * U3.5 (S-007): the Quick Log's state and handlers, shared through QuickLogProvider (QuickLog.tsx) with the parts the
 * Log tab places in order: the receipt and To finish, the lists, the shortcuts and the confirm sheet.
 */
import { useCallback, useRef, useState } from "react";
import { useFilingReviews } from "../filing/useFilingReviews";
import { canFileNow, notYetFileable } from "../../content/acgme/batch";
import { BY_WORD, CHECK_LIST, fileFromLine } from "../../content/acgme/filingScreen";
import { finishedNote } from "../../content/logFlow";
import { useFocusEffect, useRouter, useLocalSearchParams } from "expo-router";
import {
  acgmeCaseStore,
  filingStore,
  rotationStore,
  templateStore,
  trashStore,
  useStore,
  homeSite,
  homeAttending,
  homeResidency,
  calendarSite,
  scheduleStore,
  caseRecords,
} from "../../services/data";
import { tallyRepeat } from "./tally";
import { finishWith } from "./toFinish";
import { useFeedback } from "../case/usePageState";
import { useGivenLog } from "./useGivenLog";
import type { LogField } from "../../content/logQuestions";
import { answerLogged, confirmLogged } from "../../services/workspaceLog";
import { feel } from "../../services/haptics";
import { rotationOn, templatesForService, usualCase } from "../../content/rotations";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { editDraft, yearByDate } from "../../content/acgme/graduation";
import {
  canSave,
  defaultsFrom,
  draftFromCase,
  repeatSource,
  draftFromTemplate,
  templateById,
  mostRecent,
  starterTemplates,
  templateFromCase,
  type Template,
  asUnfinished,
  cleanPrivateFields,
  staffNames,
} from "../../content/acgme/quickLog";
import { localDate } from "./caseLine";
import { useKnownNames } from "./useKnownNames";
import { afterLog } from "../../services/afterLog";
import { logNew } from "../../services/milestones";
import { dayService } from "../../content/scheduleFeeds";
import { useLocalDay } from "../../services/useServiceDay";
import { finishPage, toFinishCases } from "./logListsModel";
import { isByWord, isHeld, isRead, mayBeOffered } from "../../content/acgme/filingStatus";
import type { Trashed } from "../../content/acgme/trash";
import { exclusive, receiptCases, receiptUndo, undoReceipt } from "./receiptModel";

/** The Quick Log's state and handlers (one owner for the Log tab: QuickLogProvider). */
export function useQuickLogState(acgme: boolean) {
  const { data: cases, loaded, error } = useStore(acgmeCaseStore);
  const [draft, setDraft] = useState<AcgmeCase | null>(null);
  // Decide where the two fields live once per draft. Moving a focused input
  // under Change details after its first character drops the rest of the name.
  const writing = useRef(false);
  const [dirty, setDirty] = useState(false);
  const [teamOnCard, setTeamOnCard] = useState(false);
  const begin = useCallback((next: AcgmeCase) => {
    setDirty(false);
    setTeamOnCard(!next.site.trim() || !next.attending.trim());
    setDraft(next);
  }, []);
  const [editing, setEditing] = useState<AcgmeCase | null>(null);
  const [saved, setSaved] = useState<AcgmeCase | null>(null);
  // S-007 F16: a Repeat last × N batch. It belongs to the receipt only while `saved` is its last case, so any other
  // save or a cleared receipt leaves a one-case receipt without extra bookkeeping.
  const [batch, setBatch] = useState<AcgmeCase[]>([]);
  const [tally, setTally] = useState(1);
  const router = useRouter();
  const reviews = useFilingReviews();
  const filing = useStore(filingStore);
  // A local save still deserves a receipt when filing storage is unavailable.
  const currentReceipt = saved && cases.includes(saved);
  const savedAll = receiptCases(saved, batch);
  const canFile =
    !!currentReceipt &&
    filing.loaded &&
    !filing.error &&
    canFileNow(saved, filing.data, reviews);
  const [failed, setFailed] = useState<{ reason: string; short?: string }>({ reason: "" }); // short (S-733): "Not deleted."
  const setFailure = useCallback((reason: string, short?: string) => setFailed({ reason, short }), []);
  const today = useLocalDay();
  // S-376, S-377: everything here that shows or copies a case reads `given`; a write starts from the stored row.
  const { given, pages: work, pagesLoaded } = useGivenLog();
  const asLogged = (c: AcgmeCase) => given.find((x) => x.caseId === c.caseId) ?? c;
  const last = mostRecent(given);
  // D-10, D-11: today's rotation puts its templates first and, after 3 cases, offers the usual case.
  const rotation = rotationOn(useStore(rotationStore).data, today);
  const usual = rotation ? usualCase(given, rotation) : undefined;
  // K-35: with no rotation covering today, the connected calendar's service for the day orders the templates.
  const schedule = useStore(scheduleStore);
  const service = rotation?.service ?? dayService(schedule.data.shifts, today);
  const first = service ? templatesForService[service] : [];
  const orderedTemplates = [
    ...starterTemplates.filter((t) => first.includes(t.id)),
    ...starterTemplates.filter((t) => !first.includes(t.id)),
  ];
  // W-09: Today's "Repeat last" opens this screen with the last case copied (D-08), still one tap from saved.
  // S-302: `edit` names a logged case to correct (the filing screen's Edit this case).
  const { repeat, template, edit } = useLocalSearchParams<{
    repeat?: string;
    template?: string;
    edit?: string;
  }>();
  const own = useStore(templateStore);
  // The tab survives a switch to Today. Consume one incoming action, not
  // one action per template over the lifetime of this mounted screen.
  const consuming = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (!repeat && !template && !edit) {
        consuming.current = false;
        return;
      }
      if (!loaded || !pagesLoaded || (template && !own.loaded) || consuming.current) return;
      if (edit && !filing.loaded && !filing.error) return;
      consuming.current = true;
      router.setParams({ repeat: undefined, template: undefined, edit: undefined });
      // A crisis round trip or a second shortcut must never replace edits.
      if (draft || writing.current || error) return;
      const wrong = cases.find((c) => c.caseId === edit && !c.sample);
      // Never a case submitted and not yet read on ACGME's list (ADR-001). S-397: one read there changes in Gas only.
      if (wrong && !filing.error && filing.data[wrong.caseId]?.status !== "submitted") {
        setSaved(null);
        setEditing(wrong);
        begin(given.find((c) => c.caseId === edit) ?? wrong);
        return;
      }
      const t = templateById(own.data, template);
      const source = repeatSource(repeat, given);
      const date = localDate();
      const next = t
        ? draftFromTemplate(t, defaultsFrom(cases, date, homeSite(), calendarSite(cases, date), homeAttending(), homeResidency()))
        : source
          ? yearByDate(draftFromCase(source, date), homeResidency())
          : null;
      if (next) {
        setEditing(null);
        setSaved(null);
        begin(next);
      }
    }, [
      begin,
      cases,
      draft,
      edit,
      error,
      filing.data,
      filing.error,
      filing.loaded,
      given,
      loaded,
      own.data,
      own.loaded,
      pagesLoaded,
      repeat,
      router,
      template,
    ]),
  );
  const set = (patch: Partial<AcgmeCase>) => {
    if (writing.current) return;
    setDirty(true);
    setDraft((d) => (d ? editDraft(d, patch, homeResidency(), editing ? asLogged(editing) : d) : d));
  };

  const { text: note, say: setNote } = useFeedback();
  const saveTemplate = async (c: AcgmeCase) => {
    const t = templateFromCase(c);
    await templateStore.update((v) =>
      v.some((x) => x.id === t.id) ? v : [...v, t],
    );
    feel("templateSaved");
    setNote(`Template saved: ${t.title}`);
  };
  // A student's log is private (B-18a): only what they saved to finish later waits here.
  const owing = acgme ? toFinishCases(cases, work, filing.data) : cases.filter((c) => c.reconcile?.length);
  const toConfirm = owing.map(asLogged);
  // S-007: names the resident has used, for one-tap answers on a To finish row (never a guess, D-22).
  const finishContext = useKnownNames(cases);
  // S-007: one tap on a chip completes a case that owed one field, where it stands. The note says it is
  // complete; Progress counts it from then on (S-343).
  const finishInPlace = (c: AcgmeCase, field: LogField, value: string) =>
    void write(async () => {
      const done = finishWith(c, field, value, new Date());
      if (!done) return;
      await answerLogged(caseRecords, done, field, value, new Date());
      feel("caseSaved");
      setSaved(null);
      // S-163: a case dated after today waits for its day; the note says when, not "Ready to file".
      const day = localDate();
      setNote(
        finishedNote(
          c.caseId,
          value,
          notYetFileable(done, day) ? fileFromLine(done.date, day) : undefined,
        ),
      );
      if (isByWord(filing.data[c.caseId]) || (isHeld(filing.data[c.caseId]) && !notYetFileable(done, day))) setNote(finishedNote(c.caseId, value, isByWord(filing.data[c.caseId]) ? BY_WORD : CHECK_LIST), undefined, false, true);
    });
  // A second press can arrive before React paints the disabled button.
  const [busy, setBusy] = useState(false);
  // One write at a time (exclusive, receiptModel.ts): a second tap while a write runs never starts its action.
  const write = (action: () => Promise<void>) =>
    exclusive(writing, async () => {
      setBusy(true);
      setFailure("");
      setNote("");
      try {
        await action();
      } catch (e) {
        feel("saveFailed");
        setFailure(e instanceof Error ? e.message : "Could not save. Try again.");
      } finally {
        setBusy(false);
      }
    });
  const logOne = async (c: AcgmeCase) => {
    await logNew([c], acgme);
    feel("caseSaved");
    setSaved(c);
    afterLog.offer(c);
  };
  const save = async (later = false) => {
    if (!draft || (later ? editing || canSave(draft) : !canSave(draft))) return;
    // D-12: identifiers in the private label or note are replaced before anything is stored.
    const cleaned = cleanPrivateFields(draft, staffNames(cases, draft)).case;
    if (later) {
      await acgmeCaseStore.update((v) => [...v, asUnfinished(cleaned)]);
      feel("draftSaved");
      setDraft(null);
      setNote("Saved to finish later (under To finish)");
      return;
    }
    if (editing) {
      // Saving a migrated case from the confirm card is the resident's confirmation: its flags clear (D-03).
      await confirmLogged(caseRecords, editing, cleaned);
      feel("caseSaved");
      setEditing(null);
      setSaved(null);
      setDraft(null);
      setFailure("");
      return;
    }
    await logOne(cleaned);
    setDraft(null);
    setFailure("");
  };
  // A tap on one of the resident's own templates starts fresh (no note carried over); a starter template keeps it.
  const startTemplate = (t: Template, ownTemplate = false) => {
    setSaved(null);
    if (!ownTemplate) {
      begin(draftFromTemplate(t, defaultsFrom(cases, localDate(), homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency())));
      return;
    }
    setNote("");
    begin(draftFromTemplate(t, defaultsFrom(cases, localDate(), homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency())));
  };
  // S-006: Today's template shortcuts moved here (packet 006). Press and hold a template to log it at once, as Repeat
  // last does (W-09): only a complete draft is saved; an incomplete one opens the confirm card, as a tap does.
  const holdTemplate = (t: Template) =>
    void write(async () => {
      if (draft) return;
      const next = draftFromTemplate(t, defaultsFrom(cases, localDate(), homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency()));
      setSaved(null);
      if (!canSave(next)) {
        begin(next);
        return;
      }
      const cleaned = cleanPrivateFields(next, staffNames(cases, next)).case;
      await logOne(cleaned);
    });
  // S-007 F16: × N logs N copies of the last case at once; an incomplete copy opens the confirm card instead.
  const logTally = () =>
    void write(async () => {
      if (draft) return;
      const out = tallyRepeat(given, tally, localDate())?.map((c) => yearByDate(c, homeResidency()));
      setSaved(null);
      if (!out) {
        if (last) begin(yearByDate(draftFromCase(last, localDate()), homeResidency()));
        return;
      }
      await logNew(out, acgme);
      feel("caseSaved");
      setBatch(out);
      setSaved(out[out.length - 1]);
      setTally(1);
    });
  // Undo goes through write: a second tap while this or any other write runs is refused (exclusive).
  const undo = () =>
    void write(async () => {
      if (!saved) return;
      const undone = savedAll;
      // The toast hides Undo once a case went to ACGME or while filing is unknown; a stale tap is refused here too
      // (D-13, ADR-001).
      if (!receiptUndo(undone, cases, filing)) return;
      try {
        await acgmeCaseStore.update((v) => undoReceipt(v, undone));
        feel("caseUndone");
        setSaved(null);
      } catch (e) {
        // Y-07a: an undo that could not be saved says so; the case stays logged.
        feel("saveFailed");
        setFailure(e instanceof Error ? e.message : "Could not undo. Try again.", "Not undone.");
      }
    });
  const cancel = () => {
    if (writing.current) return;
    setDraft(null);
    setEditing(null);
    setFailure("");
  };
  /** Opens a saved case to finish or correct: on its case page when it has one, else (or with a note) on the sheet. */
  const review = (c: AcgmeCase) => {
    const page = finishPage(c, work);
    if (page) return router.push(`/case/${page.id}`);
    setSaved(null); // The save replaces the stored row (confirmDraft).
    setEditing(cases.find((x) => x.caseId === c.caseId) ?? c);
    begin(asLogged(c));
  };
  // S-393, S-437: the cases just moved to the Trash, each with the receipt it came after (`over`). The last still there shows.
  const [removed, setRemoved] = useState<{ entry: Trashed; undo: () => void; over: AcgmeCase | null }[]>([]);
  const trash = useStore(trashStore).data;
  return {
    acgme,
    cases,
    asLogged,
    loaded: loaded && pagesLoaded,
    error,
    failure: failed.reason,
    failureShort: failed.short,
    setFailure,
    note,
    busy,
    draft,
    editing,
    dirty,
    teamOnCard,
    /** S-523: the airway, line and monitor words can change: a new case, or a saved one that cannot be on ACGME. */
    wordsOpen: !editing || (filing.loaded && !filing.error && mayBeOffered(filing.data[editing.caseId])),
    onAcgme: !!editing && isRead(filing.data[editing.caseId]),
    today,
    set,
    write,
    save,
    cancel,
    review,
    saved: currentReceipt ? saved : null,
    savedAll,
    canFile,
    removed: removed.findLast((r) => trash.includes(r.entry)) ?? null,
    showRemoved: (entry: Trashed, undo: () => void) => setRemoved((v) => [...v, { entry, undo, over: saved }]),
    close: { saved: () => setSaved(null), removed: () => setRemoved([]), note: () => setNote("") },
    undo,
    toConfirm,
    finishContext,
    finishInPlace,
    rotation,
    usual,
    last,
    tally,
    setTally,
    own: own.data,
    orderedTemplates,
    startUsual: () => {
      if (!usual) return;
      setSaved(null);
      begin(yearByDate(draftFromCase(usual, localDate()), homeResidency()));
    },
    startLast: () => {
      if (!last) return;
      if (tally > 1) return logTally();
      setSaved(null);
      begin(yearByDate(draftFromCase(last, localDate()), homeResidency()));
    },
    startTemplate,
    holdTemplate,
    removeTemplate: (t: Template) =>
      void templateStore.update((v) => v.filter((x) => x.id !== t.id)),
    saveLastTemplate: () => {
      if (last) void write(() => saveTemplate(last));
    },
    openFiling: (caseId: string) => router.push(`/file/${caseId}`),
  };
}
