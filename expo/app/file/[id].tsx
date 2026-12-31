import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
import { useFilingReviews } from "../../features/filing/useFilingReviews";
import { useSpellings } from "../../features/filing/useSpellings";
/**
 * D-22, D-31, W-10 (D-13, D-49, D-57; ADR-001 §3): file one logged case on ACGME from inside Gas. ACGME's page opens
 * in a tab the resident can show or hide; the first time, the resident signs in there and tells Gas which page is the
 * case entry form (checked against the field map before it is saved). Gas fills the form, shows the match card, and
 * presses ACGME's Submit only after the resident taps Submit in Gas. The case is `filed` only when Gas finds it on the
 * resident's ACGME case list. Without the native web view (web preview, older binary) the copy-fields list is offered.
 *
 * S-058, D-72: after a case is filed (read back on the list), Gas opens the next ready case by itself; the ACGME tab
 * opens on the learned entry form, so it fills and shows its match card for the next Submit. "Submit all (n)" files the
 * ready cases in turn and stops at the first that needs the resident or does not read back (content/acgme/filingRun.ts).
 */
import React, { useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Alert, AppState, Platform } from "react-native";
import { lockedNow, useScreenCover } from "../../features/AppLock";
import { Revealed, ShownOnAsk } from "../../features/Refused";
import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import {
  Accordion,
  AsyncButton,
  Button,
  Card,
  Notice,
  Row,
  RowGroup,
  Screen,
  Txt,
  ScreenSkeleton,
} from "../../components/ui";
import { useLoadingHold } from "../../components/ui/useLoadingHold";
import { SymbolGlyph } from "../../components/ui/clinical";
import {
  acgmeCaseStore,
  acgmeSiteStore,
  caseRecords,
  caseStore,
  filledForms,
  filingStore,
  seenOnList,
  workspaceStore,
  useStore,
} from "../../services/data";
import { caseProblems } from "../../content/acgme/caseModel";
import { isSample } from "../../content/sample";
import { pageOf } from "../../features/log/logListsModel";
import { fieldMap, intendedValues } from "../../content/acgme/fieldmap";
import { olderWords } from "../../content/acgme/migrate";
import {
  buildShowScript,
  canInjectFill,
  liveSite,
  parseFormMessage,
  parseListMessage,
  staysOn,
} from "../../content/acgme/fillScript";
import {
  initialFiling,
  applyFilingEvents,
  isByWord,
  isHeld,
  isLeft,
  isRead,
  isSent,
  nextFiling,
  wasPressed,
  type FilingEvent,
} from "../../content/acgme/filingStatus";
import {
  candidatePath,
  emptyLearned,
  siteWith,
  startUrl,
} from "../../content/acgme/learnedSite";
import { acgmeHostMode, mockListUrl } from "../../content/acgme/devSite";
import {
  Effect,
  Flow,
  KEEPS_CLOSING,
  leaveForm,
  learnPage,
  lookScript,
  MOST_CLOSES,
  NO_ANSWER_MS,
  onLook,
  onPageLoaded,
  onTabMessage,
  PAGE_CLOSED,
  pageClosed,
  readAfter,
  readAgain,
  startFlow,
  STAYED_MS,
} from "../../content/acgme/filingFlow";
import {
  buildSubmitScript,
  confirmationFor,
  parseSubmitMessage,
} from "../../content/acgme/submitGate";
import {
  recordTap,
  sayOnAcgme,
  settleTap,
  type Attempt,
} from "../../services/filingAttempt";
import {
  needsReview,
  notYetFileable,
  readyToFile,
  requiredReviews,
} from "../../content/acgme/batch";
import { rowOwes } from "../../content/todayCases";
import {
  filingAll,
  filingScreen,
  holdRun,
  parseRun,
  clearInterrupted,
  interruptedFor,
  interruptRun,
  stallSignal,
  submitHold,
  runParams,
  runProgress,
  runSummary,
  startAll,
  stepRun,
  stopNow,
  submitAllQueue,
  type FilingRun,
  type RunSignal,
} from "../../content/acgme/filingRun";
import {
  acceptMessage,
  expectReply,
  newNonce,
  postsReply,
  stampScript,
} from "../../content/acgme/messageGuard";
import { copyFields } from "../../content/acgme/structure";
import {
  BY_WORD,
  CHECK_LIST,
  fileDay,
  fileFromLine,
  fileSubtitle,
  fileTitle,
} from "../../content/acgme/filingScreen";
import { useLocalDay } from "../../services/useServiceDay";
import { browserConfirm, confirmForget, FORGET_SPELLINGS, GONE_FROM_LIST, NEVER_ARRIVED, NOT_ON_LIST, type ConfirmForgetDeps } from "../../features/filing/confirmForget";
import { useTypingThere } from "../../features/filing/useTypingThere";
import { cardMatches, cardSaid } from "../../content/acgme/matchCard";
import type { Offer } from "../../content/acgme/spelling";
import type { WordField } from "../../content/acgme/caseWords";
import MatchCardView from "../../features/filing/MatchCardView";
import CopyFields from "../../features/filing/CopyFields";
import { feel } from "../../services/haptics";
import { readBackMismatch } from "../../utils/hapticRules";
import AcgmeTab, {
  ACGME_START,
  AcgmeTabHandle,
  webViewAvailable,
} from "../../features/filing/AcgmeTab";
import { CaseNotHere, StoreHealth } from "../../features/StoreHealth";

/** U2.3c (D-60): a Submit all report that stopped is a caution (amber, with its icon); "finished" is slate. */
const STOPPED = "Submit all stopped";

/** How long the Filed card shows before the next ready case opens. */
const NEXT_CASE_DELAY_MS = 1200;

const STATUS: Record<string, string> = {
  draft: "Missing an ACGME field",
  ready: "Ready to file",
  held: CHECK_LIST,
  byWord: BY_WORD,
  submitted: "Submitted, not yet seen on your ACGME list",
  filed: "Filed",
  changed: "Changed in Gas since filing",
};

export default function FileCase() {
  const { id, all, at, run } = useLocalSearchParams<{
    id: string;
    all?: string;
    at?: string;
    run?: string;
  }>();
  const filing = useStore(filingStore);
  const site = useStore(acgmeSiteStore);
  const cases = useStore(acgmeCaseStore);
  // The session below starts once all three are read, so it never opens on a case that is only not there yet.
  const ready = useLoadingHold(filing.loaded && site.loaded && cases.loaded);
  if (filing.error || site.error)
    return (
      <Screen title="File to ACGME" back>
        <StoreHealth />
      </Screen>
    );
  if (!ready)
    return (
      <Screen title="File to ACGME" back>
        <ScreenSkeleton shape="card" label="Loading the filing record" />
      </Screen>
    );
  return <FilingSession key={id} id={id} all={all} at={at} token={run} />;
}

function FilingSession({
  id,
  all,
  at,
  token,
}: {
  id: string;
  all?: string;
  at?: string;
  token?: string;
}) {
  React.useEffect(filingScreen, []);
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(acgmeCaseStore);
  const { data: states } = useCurrentFilings();
  const { data: learned } = useStore(acgmeSiteStore);
  // U3.1 (S-081): live in a release build; the local mock, or off (copy fields only), in a development build.
  const [hostMode] = useState(acgmeHostMode);
  const reviews = useFilingReviews();
  const { data: work, error: workError } = useStore(workspaceStore);
  const { data: older } = useStore(caseStore);
  const tab = useRef<AcgmeTabHandle>(null);
  // L-22: nonces handed to injected scripts that have not replied yet. Kept in a ref so a reply arriving before the
  // next render is still matched.
  const waiting = useRef<string[]>([]);
  // S-491: the structure check's nonce, on which the page says that the form was typed in or sent.
  const listening = useRef("");
  // S-529: Gas's own reading of the page under way, for the page and screen it was asked on.
  const looking = useRef<{ nonce: string; version: number } | null>(null);
  // S-491: the form was sent or left on ACGME's page while Gas saved the tap on Submit.
  const leftMeanwhile = useRef(false);
  // S-491: this case's form was filled before, here or on an earlier screen, and left; Submit all stops at it. S-494: and at
  // one Gas pressed Submit for, which can still reach ACGME late, also after Gas was closed.
  const [leftBefore, setLeftBefore] = useState(() => filledForms.has(id) || wasPressed(states[id]));
  const [session, setFlow] = useState<Flow>(() => startFlow(states[id], seenOnList.has(id)));
  const pending = useRef<FilingEvent[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const [siteError, setSiteError] = useState(false);
  const sending = useRef(false);
  // A list read can arrive before the Submit reply. The two replies must
  // never consume one another's permission or reopen a confirmed case.
  const submitted = useRef<{
    nonce: string;
    attempt: Attempt;
  } | null>(null);
  const [tapError, setTapError] = useState("");
  const focused = useIsFocused();
  const covered = useScreenCover();
  const generation = useRef(0);
  React.useLayoutEffect(() => {
    const invalidate = () => {
      generation.current++;
    };
    const sub = AppState.addEventListener("change", invalidate);
    return () => {
      invalidate();
      sub.remove();
    };
  }, [focused, covered]);
  const [submitting, setSubmitting] = useState(false);
  const [url, setUrl] = useState("");
  const [showPage, setShowPage] = useState(true);
  // S-578: the taps on "Show me"; each brings ACGME's page up from below the match card.
  const [asked, setAsked] = useState(0);
  const typing = useTypingThere();
  // S-254: a page finished loading since this case was submitted, so leaving it cannot cut a submission off.
  const [pageLoaded, setPageLoaded] = useState(false);
  // A new key opens the ACGME tab afresh at its start address; the sign-in lives in the shared cookie store.
  const [tabKey, setTabKey] = useState(0);
  // S-246: how often ACGME's page closed; each time the sentence is scrolled into view and spoken again.
  const [closes, setCloses] = useState(0);
  // S-475: the closes in a row, when the page that is open first loaded (S-646), and whether Gas now waits for a tap before
  // it opens one more.
  const inRow = useRef(0);
  const loadedAt = useRef(0);
  const [resting, setResting] = useState(false);
  // S-658: with no page loaded, the case list can be opened once a load would have ended by itself.
  const noAnswer = session.step === "submitted" && !pageLoaded;
  const answerTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => {
    clearTimeout(answerTimer.current);
    if (noAnswer) answerTimer.current = setTimeout(() => setPageLoaded(true), NO_ANSWER_MS);
    return () => clearTimeout(answerTimer.current);
  }, [noAnswer, tabKey]);
  // S-324: the case list as Gas last read it, and whether the next reading was asked for by a tap.
  const lastList = useRef("");
  const checking = useRef(false);
  // S-058, D-72: Submit one by one, or Submit all carried from the previous case's screen. The parameters count only
  // when they name the run held in memory (filingRun.ts holdRun), so a link alone never starts submitting.
  const [filingRun, setRunState] = useState<FilingRun>(() =>
    parseRun(id, { all, at, run: token }),
  );
  const runNow = useRef(filingRun);
  const setRun = (r: FilingRun) => {
    runNow.current = r;
    holdRun(r);
    setRunState(r);
  };
  // Set when this screen hands a running Submit all to the next case's screen; otherwise leaving ends the run.
  const handedOff = useRef(false);
  React.useEffect(
    () => () => {
      const r = runNow.current;
      if (!handedOff.current && r.mode === "all") interruptRun(r);
    },
    [],
  );
  const inFront = useRef(focused);
  React.useEffect(() => {
    inFront.current = focused;
  }, [focused]);
  // Set once this screen presses Submit; a Submit all that lands on a case already submitted or filed stops there.
  const [tapped, setTapped] = useState(false);
  // S-067b: a Submit all that stopped because this screen was re-created says so here.
  const [report, setReport] = useState(() => interruptedFor(id));
  const [opening, setOpening] = useState(false);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set when this screen saw the list read that filed the case (not when a filed case is merely opened).
  const [justFiled, setJustFiled] = useState(false);
  // The message of a list read after Submit that did not find the case (Submit all stops there).
  const [readBackFailed, setReadBackFailed] = useState("");
  React.useEffect(
    () => () => {
      if (openTimer.current) clearTimeout(openTimer.current);
    },
    [],
  );
  const c = cases.find((x) => x.caseId === id);
  // S-163: the local day, refreshed at midnight, so a case dated tomorrow can be filed once its day comes.
  const today = useLocalDay();
  const intended = useMemo(() => (c ? intendedValues(c) : []), [c]);
  const spellings = useSpellings(c, intended, focused && !covered && session.step === "filled" && !!session.card?.ready);
  // Ends Submit all on this case with its count when no other signal would come (S-058 review).
  const halt = (signal: RunSignal) => {
    const r = stepRun(runNow.current, signal);
    setRun(r.run);
    if (r.effect.type === "report") setReport(r.effect.message);
  };
  const stall = (reason: Parameters<typeof stallSignal>[2]) => {
    const signal = c ? stallSignal(filingRun, c.caseId, reason) : null;
    return signal ? (
      <SignalOnce id={`stall|${reason}`} send={() => halt(signal)} />
    ) : null;
  };

  if (!c)
    return (
      <Screen title="File to ACGME" back>
        {error ? (
          <StoreHealth />
        ) : (
          <CaseNotHere loaded={loaded} label={id} />
        )}
      </Screen>
    );
  // U3.7 (S-083): the welcome sample is refused before anything else: no ACGME tab, no Submit. Submit all puts the case
  // on screen first even when it is not ready (submitAllQueue), so this is the one stop for it.
  if (isSample(c))
    return (
      <Screen title="File to ACGME" back>
        <Txt>A sample case can&apos;t be filed.</Txt>
        <Txt muted role="body">
          It shows how Gas logs a case and never counts or goes to ACGME.
        </Txt>
      </Screen>
    );
  // S-302: a wrong value is corrected before Submit, where the case is edited: its case page, or the Log's sheet.
  const editButton = (first = false) => (
    <Button
      subtle={!first}
      title="Edit this case"
      onPress={() => {
        const page = pageOf(c, work);
        router.replace(page ? `/case/${page.id}` : `/log?edit=${c.caseId}`);
      }}
    />
  );
  const edit = editButton();
  // S-163: a case dated after today waits for its day: no ACGME tab, no Submit. A case already submitted, filed or
  // changed since filing still opens, so its read-back is never cut off (D-13). S-351: one on ACGME by the resident's
  // word is never filed from here, so it waits for no day.
  if (
    notYetFileable(c, today) &&
    !["submitted", "filed", "changed"].includes(states[c.caseId]?.status ?? "") &&
    !isByWord(states[c.caseId])
  )
    return (
      <Screen title={fileTitle(c)} back>
        <Txt>{fileFromLine(c.date, today)}</Txt>
        <Txt muted role="body">
          It stays in your log until then.
        </Txt>
        {edit}
      </Screen>
    );

  const complete = caseProblems(c).length === 0;
  // S-322
  const byHand = olderWords(c, older);
  const state = states[c.caseId] ?? initialFiling(complete);
  const uncertain = state.status === "submitted" && state.awaitingReply;
  const savedFlow = startFlow(state, seenOnList.has(c.caseId));
  const flow =
    savedFlow.step === "filed" ||
    (savedFlow.step === "submitted" &&
      session.step !== "filed" &&
      session.step !== "submitted")
      ? savedFlow
      : session;
  if (flow.step !== "submitted" && flow.step !== "filed" && c.reconcile?.length)
    return (
      <Screen title="Review before filing" back>
        {stall("reconcile")}
        {report ? <Notice caution={report.startsWith(STOPPED)}>{report}</Notice> : null}
        {report ? <RunSummaryRows run={filingRun} /> : null}
        <Notice caution>
          Open To finish in Log and check this case before filing.
        </Notice>
        <Button title="Open Log" onPress={() => router.replace("/log")} />
      </Screen>
    );
  const preparation = reviews?.get(c.caseId);
  if (flow.step !== "submitted" && flow.step !== "filed") {
    if (!reviews)
      return (
        <Screen title="File to ACGME" back>
          <StoreHealth />
          {workError ? null : <ScreenSkeleton shape="card" label="Checking your preparation" />}
        </Screen>
      );
    if (preparation)
      return (
        <Screen title="Review before filing" back>
          {stall("preparation")}
          {report ? <Notice caution={report.startsWith(STOPPED)}>{report}</Notice> : null}
          {report ? <RunSummaryRows run={filingRun} /> : null}
          <Notice caution>
            Confirm the unanswered details in your preparation first.
          </Notice>
          <Button
            title="Review preparation"
            onPress={() => router.replace(`/case/${preparation}`)}
          />
        </Screen>
      );
  }
  // The mock keeps its own paths: a live path learned earlier must never steer the mock (or lose its port).
  const base = hostMode.kind === "mock" ? hostMode.site : liveSite;
  const known = hostMode.kind === "mock" ? emptyLearned : learned;
  const site = siteWith(known, base);
  const ctx = { map: fieldMap, c, intended, learned: known, base, now: new Date(), pairs: spellings.pairs };
  const fields = copyFields(intended);

  const persist = async () => {
    const events = [...pending.current];
    try {
      await filingStore.update((s) => ({
        ...s,
        [c.caseId]: applyFilingEvents(
          s[c.caseId] ?? initialFiling(complete),
          events,
        ),
      }));
      pending.current = pending.current.filter((e) => !events.includes(e));
      setUnsaved(false);
      if (events.some((e) => e.type === "listRead" && e.found))
        feel("caseFiled");
    } catch {
      setUnsaved(true);
    }
  };
  /** S-238: nothing was checked yet when a held case opens. */
  const checkTitle = flow.held && !flow.missed && !flow.seen ? "Check my ACGME list" : "Check again";
  /** Asks on this screen; only a yes, given unlocked and in front, counts. */
  const ask = (words?: ConfirmForgetDeps["words"]) =>
    confirmForget({
      os: Platform.OS,
      alert: (title, message, buttons) => Alert.alert(title, message, buttons),
      confirm: browserConfirm(),
      locked: lockedNow,
      onBackground: (cb) => {
        const sub = AppState.addEventListener(
          "change",
          (s) => s === "background" && cb(),
        );
        return () => sub.remove();
      },
      // S-697: Gas has read the list, and the case was on it once.
      words: flow.gone && words === NOT_ON_LIST ? GONE_FROM_LIST : words,
    });
  // S-238: the resident looked at the list themselves. The list read wins if it got there first (nextFiling). One tap once
  // Gas has read a page of the list without the case; before that a slip would offer a filed case again, so it asks.
  const notOnAcgme = async () => {
    if (!flow.missed && !(await ask(NOT_ON_LIST))) return;
    await filingStore.update((s) => ({
      ...s,
      [c.caseId]: nextFiling(s[c.caseId] ?? state, { type: "saidNotOnAcgme", complete }),
    }));
    router.replace("/log");
    filledForms.delete(c.caseId);
    seenOnList.delete(c.caseId);
  };
  // S-494: Gas pressed Submit for this one, so it always asks. Submit all still stops at the case (`leftBefore`): only the
  // resident's own tap on Submit sends it again.
  const neverArrived = async () => {
    if (!(await ask(NEVER_ARRIVED))) return;
    await filingStore.update((s) => ({
      ...s,
      [c.caseId]: nextFiling(s[c.caseId] ?? state, { type: "saidNeverArrived", complete }),
    }));
    router.replace("/log");
    seenOnList.delete(c.caseId);
  };
  // S-351: no question first; the screen that follows has the way back. The flow starts over: a list page read before the
  // resident's word must not let "Not on ACGME after all" skip its question.
  const sayOn = async () => {
    await sayOnAcgme(caseRecords, c.caseId, new Date());
    setFlow(startFlow(filingStore.snapshot().data[c.caseId]));
  };
  const onAcgme = <AsyncButton title="Already on ACGME" subtle action={sayOn} />;
  // U3.4 (S-058): forgetting the learned pages asks first; only a yes, given unlocked and in front, forgets them.
  const forgetPages = async () => {
    if (await ask()) saveSite({});
  };
  const forgetSpellings = async () => {
    if (await ask(FORGET_SPELLINGS)) await spellings.forget();
  };
  const saveSite = (value: typeof learned) => {
    void acgmeSiteStore
      .update(() => value)
      .then(
        () => setSiteError(false),
        () => setSiteError(true),
      );
  };
  // L-22: every script that can reply gets a fresh nonce; only its reply moves the filing on, and only once.
  const inject = (script: string) => {
    if (!postsReply(script)) return tab.current?.inject(script);
    const nonce = newNonce();
    waiting.current = expectReply(waiting.current, nonce);
    if (staysOn(script)) listening.current = nonce;
    tab.current?.inject(stampScript(script, nonce));
  };
  // S-529: whether the page may be read now without a tap: its card is on screen and is of this case, and no Submit,
  // write, check or Submit all is under way.
  const canLook = () =>
    flow.step === "filled" &&
    !!flow.card &&
    cardMatches(flow.card, intended, fieldMap.version) &&
    onEntry &&
    focused &&
    !covered &&
    !sending.current &&
    !submitted.current &&
    !spellings.taking &&
    !filingAll(filingRun);
  // The page says that the resident picked or ticked. It could say so by itself, so this only reads; the newest one counts.
  const look = () => {
    if (!canLook()) return;
    const nonce = newNonce();
    looking.current = { nonce, version: generation.current };
    tab.current?.inject(stampScript(lookScript(ctx, flow.card!), nonce));
  };
  const hear = (data: string) => {
    const asked = looking.current;
    const read = asked && acceptMessage([asked.nonce], data).data;
    if (read) {
      looking.current = null;
      const next = generation.current === asked.version && canLook() ? onLook(ctx, flow, read) : flow;
      if (next === flow) return;
      setFlow((now) => onLook(ctx, now, read));
      if (Platform.OS !== "web") AccessibilityInfo.announceForAccessibility(cardSaid(next.card!));
      return;
    }
    const active = submitted.current;
    if (active) {
      const response = acceptMessage([active.nonce], data).data;
      if (response) {
        submitted.current = null;
        const reply = parseSubmitMessage(response);
        if (!reply) return; // Unknown outcome. Stay on the list check.
        void settleTap(filingStore, active.attempt, reply)
          .then(() => {
            if (reply.type !== "submitClicked") {
              const stopped = onTabMessage(
                ctx,
                { step: "filled" },
                response,
              ).flow;
              // A fresh read and another deliberate tap are required. S-491: or the case is held.
              const now = filingStore.snapshot().data[id];
              if (isHeld(now))
                setFlow({ ...startFlow(now), ...(reply.type === "submitStopped" ? { note: stopped.note } : {}) });
              else
                setFlow({
                  step: "open",
                  note: stopped.note,
                  ...(reply.type === "submitStopped" ? { entered: true } : {}),
                });
            }
          })
          .catch(() =>
            setTapError(
              "Gas could not save the page reply. Check your ACGME list before doing anything else.",
            ),
          );
        return;
      }
    }
    const r = acceptMessage(waiting.current, data);
    waiting.current = r.outstanding;
    if (!r.data) {
      const said = acceptMessage([listening.current], data).data;
      const form = said && parseFormMessage(said);
      if (!form) return;
      if (form.what === "chose") return look();
      if (form.what !== "typed" && sending.current && !submitted.current) {
        generation.current++;
        leftMeanwhile.current = true;
        return;
      }
      // Gas's own Submit is heard here too; its receipt is already saved.
      if (submitted.current || isSent(filingStore.snapshot().data[id])) return;
      run(onTabMessage(ctx, flow, said!));
      if (form.what === "sent") {
        generation.current++; // S-523: a word still being saved fills nothing in the page that follows
        setPageLoaded(false); // ACGME's answer has not loaded yet
      }
      return;
    }
    const reply = parseSubmitMessage(r.data);
    if (reply && reply.type !== "refused") return;
    if (parseListMessage(r.data)?.type === "list") {
      // S-324: a tap on a page that shows what it showed before: the list is opened afresh, which reads it.
      const same = checking.current && lastList.current === r.data;
      checking.current = false;
      lastList.current = r.data;
      if (same && pageLoaded && listUrl) {
        setUrl("");
        return openList();
      }
    }
    // The time of this message, not of the last drawing: two empty lists count by the time between them.
    run(onTabMessage({ ...ctx, now: new Date() }, flow, r.data));
  };

  const run = ({ flow: next, effects }: { flow: Flow; effects: Effect[] }) => {
    // S-238: a held case found on the list was looked up, not filed now, so the next ready case does not open by itself.
    if (flow.step === "submitted" && next.step === "filed" && !flow.held) setJustFiled(true);
    if (flow.step === "submitted" && next.step === "submitted" && next.note) {
      // U2.4 (S-078): a real read-back mismatch is felt as well as read, once per new reason (the same page read again
      // does not buzz again); a note that only asks the resident to look does not buzz. The case stays unfiled (D-13).
      if (next.note !== readBackFailed && readBackMismatch(next.note)) feel("filingMismatch");
      setReadBackFailed(next.note);
    }
    // S-491: the page that took the form's place has loaded, so the case list can open.
    if (flow.step !== "submitted" && next.held) setPageLoaded(true);
    // S-529: a reading still under way is of a form that is gone, or that is read anew.
    if (next.step !== "filled") looking.current = null;
    if (next.seen) seenOnList.add(c.caseId);
    if (next.entered && !flow.entered) {
      if (filledForms.has(c.caseId)) setLeftBefore(true);
      filledForms.add(c.caseId);
    }
    setFlow(next);
    for (const e of effects) {
      if (e.type === "inject") inject(e.script);
      else if (e.type === "learned") saveSite(e.learned);
      else if (e.type === "spell") void spellings.put(c, e.offers).then(() => inject(e.script));
      else {
        pending.current.push(e.event);
        void persist();
      }
    }
  };

  // S-360: the tap writes the case, then the form is read again. The card is never edited into a match, and Submit waits
  // for its own tap. A page or screen that changed during the write asks for itself. S-560: `only`: the one field to fill.
  const writeThenRead = async (write: Promise<void>, only: string | null) => {
    const version = generation.current;
    await write;
    const now = acgmeCaseStore.snapshot().data.find((x) => x.caseId === id);
    if (generation.current !== version || !now) return;
    const again = readAfter({ ...ctx, c: now, intended: intendedValues(now) }, flow, only);
    setFlow((f) => (f.step === "filled" ? again.flow : f));
    for (const e of again.effects) if (e.type === "inject") inject(e.script);
  };
  // The page has the word: the resident picked it there.
  const takeSpelling = (offer: Offer) => writeThenRead(spellings.take(c, offer), null);
  const changeWords = (row: string, field: WordField, words: string[]) => writeThenRead(spellings.change(c, field, words), row);

  // S-254: the resident's case list, or "" while Gas does not know it. A submitted case opens the tab there.
  const listUrl = mockListUrl(hostMode) ?? startUrl(known, "", base, "list");
  const openList = () => {
    setPageLoaded(false);
    setTabKey((k) => k + 1);
  };
  const checkList = () => {
    checking.current = true;
    run(onPageLoaded(ctx, flow, url));
  };
  // S-246: a new tab at the start address, never a reload, so a form is not sent twice. It is shown, to sign in on.
  const onClosed = () => {
    generation.current++;
    waiting.current = [];
    listening.current = "";
    setUrl("");
    setShowPage(true);
    openList();
    setCloses((n) => n + 1);
    const stayed = !!loadedAt.current && new Date().getTime() - loadedAt.current >= STAYED_MS;
    loadedAt.current = 0;
    inRow.current = stayed ? 1 : inRow.current + 1;
    const rest = inRow.current >= MOST_CLOSES;
    setResting(rest);
    run(pageClosed(flow, rest ? KEEPS_CLOSING : PAGE_CLOSED));
  };
  const openAgain = () => {
    inRow.current = 0;
    setResting(false);
    run(pageClosed(flow));
  };
  const path = candidatePath(url, base);
  const onEntry = canInjectFill(url, site, "entry");
  const onList = canInjectFill(url, site, "list");
  const readyIds = (
    reviews ? readyToFile(cases, states, reviews, today) : []
  ).map((x) => x.caseId);
  const next = readyIds.filter((x) => x !== c.caseId);

  const submit = async () => {
    if (!flow.card || sending.current || !tab.current || !focused || covered)
      return;
    clearInterrupted();
    const confirmation = confirmationFor(c.caseId, intended, flow.card);
    const script = buildSubmitScript(
      fieldMap,
      c.caseId,
      intended,
      flow.card,
      confirmation,
      site,
    );
    if (!script || !onEntry)
      return setFlow({
        ...flow,
        note: "Gas did not press Submit: the form is not open or the card is not ready. Read it again.",
      });
    sending.current = true;
    leftMeanwhile.current = false;
    setPageLoaded(false);
    setTapped(true);
    setSubmitting(true);
    setTapError("");
    const version = generation.current;
    waiting.current = [];
    const result = await recordTap(
      filingStore,
      id,
      flow.card,
      new Date(),
      (row = c) => {
        // Storage can yield to navigation, a lock, a new page or an edit.
        const log = acgmeCaseStore.snapshot();
        const workspace = workspaceStore.snapshot();
        const pages = acgmeSiteStore.snapshot();
        return (
          generation.current === version &&
          !!tab.current &&
          AppState.currentState === "active" &&
          !log.error &&
          !pages.error &&
          pages.data === learned &&
          log.data.find((x) => x.caseId === id) === row &&
          workspace.loaded &&
          !workspace.error &&
          !requiredReviews(workspace.data).has(id)
        );
      },
      (attempt) => {
        const nonce = newNonce();
        submitted.current = { nonce, attempt };
        setFlow(startFlow(attempt.receipt));
        tab.current?.inject(stampScript(script, nonce));
      },
      { cases: caseRecords, row: c },
    );
    sending.current = false;
    setSubmitting(false);
    // S-491: the form was sent or left during the write, and the case is not saved as submitted.
    if (leftMeanwhile.current && (result === "stale" || result === "unsaved")) run(leaveForm(ctx));
    else if (result === "unsaved")
      setTapError(
        "This phone could not save the filing step. Gas did not press Submit. Free some storage and try again.",
      );
    else if (result === "stale")
      setFlow((now) => ({
        step: "open",
        note: "The case or page changed. Gas did not press Submit. Open the form again to review it.",
        ...(now.entered ? { entered: true } : {}),
      }));
    if (result === "uncertain")
      setTapError(
        "The page did not confirm what happened. Check your ACGME list before continuing.",
      );
  };

  const openCase = (caseId: string, carried: FilingRun) => {
    setOpening(true);
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      // The resident opened another screen meanwhile: replacing it would take them away from it. Stay; Submit all
      // ends here with its count.
      if (!inFront.current) {
        setOpening(false);
        const r = stopNow(runNow.current, "you left the filing screen.");
        setRun(r.run);
        if (r.effect.type === "report") setReport(r.effect.message);
        return;
      }
      const query = new URLSearchParams(runParams(runNow.current)).toString();
      handedOff.current = runNow.current.mode === "all";
      router.replace(`/file/${caseId}${query ? `?${query}` : ""}`);
    }, NEXT_CASE_DELAY_MS);
  };
  const stayHere = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    openTimer.current = null;
    setOpening(false);
    const r = stopNow(filingRun);
    setRun(r.run);
    if (r.effect.type === "report") setReport(r.effect.message);
  };
  const dispatch = (from: FilingRun, signal: RunSignal) => {
    const { run: after, effect } = stepRun(from, signal);
    setRun(after);
    if (effect.type === "submit") {
      // submit() does nothing when it cannot press Submit; Submit all must not wait for a signal that never comes.
      const hold = submitHold({
        card: !!flow.card,
        page: !!tab.current,
        inFront: focused && !covered,
      });
      const stalled = hold && stallSignal(after, effect.caseId, hold);
      if (stalled) dispatch(after, stalled);
      else void submit();
    } else if (effect.type === "open") openCase(effect.caseId, effect.run);
    else if (effect.type === "report") setReport(effect.message);
  };
  // The first Submit goes out through the same signal as every later case (below), so there is one path to it.
  const submitAll = () => {
    if (!flow.card || sending.current) return;
    setReport("");
    setTapError("");
    setRun(startAll(c.caseId, readyIds));
  };
  const signal = ((): { key: string; signal: RunSignal } | null => {
    // Submit all landed on a case that is already submitted or filed (not by a tap on this screen).
    const landed =
      (!tapped || flow.held) && (flow.step === "filed" || flow.step === "submitted")
        ? stallSignal(filingRun, c.caseId, flow.held ? "held" : "alreadyFiled")
        : leftBefore && flow.step !== "filed" && flow.step !== "submitted"
          ? stallSignal(filingRun, c.caseId, "leftBefore")
          : null;
    if (landed) return { key: `stall|${flow.held ? "held" : "landed"}`, signal: landed };
    if (flow.step === "filed") {
      if (!justFiled || unsaved || state.status !== "filed") return null;
      return {
        key: `filed|${c.caseId}`,
        signal: { type: "filed", caseId: c.caseId, ready: readyIds },
      };
    }
    const needs = (reason: string) => ({
      key: `needs|${reason}`,
      signal: { type: "needsResident", caseId: c.caseId, reason } as RunSignal,
    });
    if (tapError) return needs(tapError);
    if (flow.step === "submitted" && readBackFailed)
      return {
        key: `notFiled|${readBackFailed}`,
        signal: { type: "notFiled", caseId: c.caseId, reason: readBackFailed },
      };
    if (flow.step === "filled" && flow.note && !submitting)
      return needs(flow.note);
    // S-360, D-72: Submit all sends only what the resident has seen. The case it was started on is on screen.
    const respelled = filingRun.mode === "all" && filingRun.batch.at > 0 && spellings.replaced.some((r) => !r.seen);
    const unseen = respelled && flow.step === "filled" && flow.card?.ready && stallSignal(filingRun, c.caseId, "replaced");
    if (unseen) return { key: "stall|replaced", signal: unseen };
    // S-658: nor what the page put there.
    const added = filingRun.mode === "all" && filingRun.batch.at > 0 && flow.step === "filled" && flow.card?.ready && flow.card.rows.some((r) => r.by);
    const byPage = added && stallSignal(filingRun, c.caseId, "byPage");
    if (byPage) return { key: "stall|byPage", signal: byPage };
    if (flow.step === "filled" && flow.card && !submitting)
      return flow.card.ready &&
        cardMatches(flow.card, intended, fieldMap.version)
        ? {
            key: `ready|${c.caseId}`,
            signal: { type: "cardReady", caseId: c.caseId },
          }
        : needs("set or check the fields on its match card.");
    if (flow.step === "unhealthy")
      return needs("ACGME's form does not match Gas's field map.");
    if (flow.step === "open" && flow.note) return needs(flow.note);
    return null;
  })();
  const sendSignal =
    signal && (filingRun.mode === "all" || signal.signal.type === "filed")
      ? signal
      : null;
  // Submit all started again on a screen that has not changed is a new run; a filed case is counted once in any run.
  const runToken = filingRun.mode === "all" && signal?.signal.type !== "filed" ? filingRun.token : "";
  const progress = runProgress(filingRun);

  const copyList = (intro: string) => (
    <CopyFields
      caseId={c.caseId}
      fields={fields}
      problems={[]}
      intro={intro}
    />
  );
  const copyInstead =
    flow.step !== "submitted" ? (
      <Accordion title="Copy the values instead">
        {copyList(`Copy each value into ACGME's case entry form for ${c.caseId}.`)}
      </Accordion>
    ) : null;
  const native = webViewAvailable() && hostMode.kind !== "off";
  const pageHere = native && !resting;
  const note = flow.note ? <Notice caution>{flow.note}</Notice> : null;

  // S-351: on ACGME by the resident's word. Nothing to fill, copy or submit, so the ACGME tab never opens.
  if (isByWord(state)) {
    const owes = rowOwes(c, state) || !!reviews?.has(c.caseId);
    return (
      <Screen title={fileTitle(c)} subtitle={fileSubtitle(c, STATUS[state.status], today)} back>
        <Card>
          <Txt bold>{BY_WORD}</Txt>
          <Txt>You said this case is on ACGME. Gas has not read it there and never offers it for filing.</Txt>
          {owes ? (
            <Txt>{`${complete ? "It still has details to confirm" : `Gas still needs: ${caseProblems(c).join(", ")}`}. It stays under To finish until then.`}</Txt>
          ) : null}
          {editButton(owes)}
          <AsyncButton title="Not on ACGME after all" busyTitle="Not on ACGME after all" subtle action={notOnAcgme} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      title={fileTitle(c)}
      subtitle={fileSubtitle(c, uncertain ? "Check case list" : (STATUS[state.status] ?? state.status), today)}
      back
      steady
    >
      {progress ? (
        <Card tone="blue">
          <Txt bold>{progress}</Txt>
          {filingRun.mode === "all" &&
          !filingRun.cancelled &&
          !opening &&
          filingAll(filingRun) ? (
            <Button
              subtle
              title="Stop after this case"
              onPress={() => setRun(stepRun(filingRun, { type: "cancel" }).run)}
            />
          ) : null}
        </Card>
      ) : null}
      {sendSignal ? (
        <SignalOnce
          id={`${sendSignal.key}|${runToken}`}
          send={() => dispatch(filingRun, sendSignal.signal)}
        />
      ) : null}
      {report && !opening ? <Notice caution={report.startsWith(STOPPED)}>{report}</Notice> : null}
      {report && !opening ? <RunSummaryRows run={filingRun} /> : null}
      {tapError && flow.step !== "filed" && <Notice error>{tapError}</Notice>}
      {siteError && (
        <Notice error>
          Could not remember this page. You may need to identify it again next
          time.
        </Notice>
      )}
      {unsaved && (
        <>
          <Notice error>
            Filing status was not saved on this phone. Retry saving before
            leaving. Check your ACGME list before any new submission.
          </Notice>
          <Button title="Retry saving status" onPress={() => void persist()} />
        </>
      )}
      {flow.step === "open" && !complete ? (
        <Notice caution>{`Still missing for ACGME: ${caseProblems(c).join(", ")}. Gas fills what it has; set the rest on ACGME's page.`}</Notice>
      ) : null}
      {byHand.length && flow.step !== "submitted" && flow.step !== "filed" ? (
        <Txt>{`Your older log has ${byHand.join(", ")}, and Gas does not fill it in. To send it, tap Edit this case and add it there, then set it by hand on ACGME's page.`}</Txt>
      ) : null}
      {flow.note === PAGE_CLOSED || flow.note === KEEPS_CLOSING ? <Revealed key={closes} say={flow.note}>{note}</Revealed> : note}

      {!native && flow.step === "submitted" && !flow.held && (
        <Notice caution>
          Check this case on your ACGME list in the iPhone app. Do not submit
          again.
        </Notice>
      )}
      {!native && flow.step === "open" ? (
        copyList(
          `Filing inside Gas needs the iPhone app. Here, copy each value into ACGME's case entry form for ${c.caseId}.`,
        )
      ) : null}

      {!resting && native && flow.step === "open" && !site.entryPaths.length ? (
        <Card tone="blue">
          <Txt bold>First time: show Gas the case entry form</Txt>
          <Txt role="body">1. Sign in on ACGME&apos;s page below.</Txt>
          <Txt role="body">2. Open the form for adding a case.</Txt>
          <Txt role="body">
            3. Tap the button. Gas checks the form&apos;s labels and options and
            remembers the page on this phone.
          </Txt>
          <Button
            title="This is the case entry form"
            disabled={!path}
            onPress={() => path && run(learnPage(ctx, flow, "entry", path))}
          />
        </Card>
      ) : null}
      {pageHere && flow.step === "open" && site.entryPaths.length > 0 && !onEntry ? (
        <Txt muted role="secondary">
          Open ACGME&apos;s case entry form below; Gas fills it when it loads.
        </Txt>
      ) : null}
      {native && onEntry && flow.step === "open" && flow.note && (
        <Button
          title="Check the form again"
          onPress={() => !sending.current && run(readAgain(ctx, flow))}
        />
      )}
      {flow.step === "checking" ? (
        <Txt muted>Checking the form and filling it…</Txt>
      ) : null}

      {flow.step === "unhealthy" ? (
        <CopyFields
          caseId={c.caseId}
          fields={fields}
          problems={flow.problems ?? []}
        />
      ) : null}

      {flow.step === "filled" && flow.card ? (
        !submitting && !spellings.taking && !cardMatches(flow.card, intended, fieldMap.version) ? (
          <Card tone="amber" icon={<SymbolGlyph icon="caution" tone="amber" />}>
            <Txt bold>Case updated in Gas</Txt>
            <Txt>
              Review the updated values before submitting. Gas will fill the
              form again.
            </Txt>
            <Button
              title="Update form"
              disabled={!onEntry}
              onPress={() => !sending.current && run(readAgain(ctx, flow))}
            />
          </Card>
        ) : (
          <MatchCardView
            card={flow.card}
            caseId={c.caseId}
            onShowMe={(row) => {
              setShowPage(true);
              setAsked(asked + 1);
              inject(buildShowScript(row.label, site));
            }}
            onReadAgain={() => !sending.current && run(readAgain(ctx, flow))}
            submitting={submitting}
            replaced={spellings.replaced}
            onSpelling={takeSpelling}
            onWords={changeWords}
            taking={spellings.taking}
            onSubmit={submit}
            onSubmitAll={filingAll(filingRun) ? undefined : submitAll}
            allCount={submitAllQueue(c.caseId, readyIds).length}
          />
        )
      ) : null}

      {flow.step === "submitted" && (native || flow.held) ? (
        <Card tone="amber" icon={<SymbolGlyph icon="caution" tone="amber" />}>
          <Txt bold>
            {flow.held
              ? CHECK_LIST
              : uncertain
                ? "Check whether this case went through"
                : "Submitted · awaiting confirmation"}
          </Txt>
          {flow.again ? (
            <Txt>
              {`An older case that may have been sent to ACGME was deleted or brought in twice, so Gas cannot tell whether this one is there. If it is, it has another Gas label: look for ${fileDay(c.date, today)} and the procedure, not for ${c.caseId}.`}
            </Txt>
          ) : flow.held ? (
            <Txt>
              {isHeld(state) && !isLeft(state)
                ? "This case came from a backup, its filing status was reset, or a case on this phone could not be read. Gas cannot tell whether it is already on ACGME."
                : "This case was filled in on ACGME's page and Gas did not press Submit there. Gas cannot tell whether you did."}{" "}
              Look for {c.caseId} on your list.
            </Txt>
          ) : null}
          {uncertain && (
            <Txt>
              Gas saved your tap but has no reply from the page. Check for{" "}
              {c.caseId} on {fileDay(flow.caseDate ?? c.date, today)} before
              entering it again. Gas will not resend it.
            </Txt>
          )}
          {flow.caseDate && flow.caseDate !== c.date ? (
            <Txt>
              Gas is checking the reviewed date (
              {fileDay(flow.caseDate, today)}). Your log now shows{" "}
              {fileDay(c.date, today)}.
            </Txt>
          ) : null}
          {pageHere ? (
            <Txt role="body">
              {listUrl && !onList
                ? `${pageLoaded ? "" : "ACGME's page can take up to a minute to answer. "}Sign in below if ACGME asks, then tap ${checkTitle} to open your case list. Gas marks the case filed when it finds it.`
                : site.listPaths?.length
                  ? `Open ${flow.missed ? "the next page of your" : "your ACGME case"} list below. Gas reads it and marks the case filed when it finds it.`
                  : "Open the page that lists your ACGME cases, then tap the button so Gas can confirm the case is there."}
            </Txt>
          ) : null}
          {!pageHere ? null : !site.listPaths?.length ? (
            <Button
              title="This page is my case list"
              disabled={!path}
              onPress={() => path && run(learnPage(ctx, flow, "list", path))}
            />
          ) : (
            <Button
              title={checkTitle}
              hint={onList ? undefined : "Opens your ACGME case list below."}
              disabled={!onList && !(listUrl && pageLoaded)}
              onPress={() => (onList ? checkList() : openList())}
            />
          )}
          {flow.held ? onAcgme : null}
          {flow.held && !flow.seen ? <AsyncButton title="Not on ACGME" busyTitle="Not on ACGME" subtle action={notOnAcgme} /> : null}
          {!flow.held && flow.missed && !flow.seen ? (
            <>
              <AsyncButton title="Not on ACGME" busyTitle="Not on ACGME" subtle action={neverArrived} />
              <Txt muted role="secondary">
                If it is on no page of your list, tap Not on ACGME.{" "}
                {complete && !!reviews && !needsReview(c, reviews)
                  ? "It goes back to Ready to file, and Gas sends it only when you tap Submit in Gas."
                  : "It then stays under To finish."}
              </Txt>
            </>
          ) : null}
          {flow.held && !flow.seen ? (
            <Txt muted role="secondary">
              {complete && !!reviews && !needsReview(c, reviews) ? "Not on ACGME moves it to Ready to file." : "With Not on ACGME it stays under To finish."}
            </Txt>
          ) : null}
        </Card>
      ) : null}

      {flow.step === "filed" ? (
        <Card tone={state.status === "changed" ? "amber" : "green"}>
          <Txt
            bold
          >{`${state.status === "changed" ? "Changed since filing" : "Filed"} · ACGME case ${flow.acgmeCaseNumber ?? ""}`}</Txt>
          <Txt role="body">
            {state.status === "changed"
              ? "Review the existing entry on ACGME. Gas has not changed it."
              : "Gas found this case on your ACGME list."}
          </Txt>
          {opening ? (
            <>
              <Txt muted role="secondary">
                Opening the next ready case…
              </Txt>
              <Button subtle title="Stay on this case" onPress={stayHere} />
            </>
          ) : unsaved || !isRead(state) ? null : next.length ? (
            <Button
              title={`Next ready case (${next.length} left)`}
              onPress={() => router.replace(`/file/${next[0]}`)}
            />
          ) : (
            <Txt muted role="secondary">
              No other cases are ready to file.
            </Txt>
          )}
        </Card>
      ) : null}

      {(flow.step === "open" || flow.step === "filled" || flow.step === "unhealthy") &&
      !submitting &&
      !unsaved &&
      (filingRun.mode !== "all" || filingRun.stopped) ? (
        <>
          {edit}
          {onAcgme}
        </>
      ) : null}

      {native && flow.step !== "filed" && resting ? (
        <>
          <Button title="Open ACGME's page again" onPress={openAgain} />
          {copyInstead}
        </>
      ) : null}
      {pageHere && flow.step !== "filed" ? (
        <>
          <Button
            subtle
            title={showPage ? "Hide ACGME's page" : "Show ACGME's page"}
            expanded={showPage}
            onPress={() => setShowPage(!showPage)}
          />
          <ShownOnAsk ask={asked + typing.times}>
            <AcgmeTab
              key={tabKey}
              ref={tab}
              start={
                (flow.step === "submitted" && listUrl) ||
                startUrl(known, ACGME_START, base)
              }
              mode={hostMode}
              visible={showPage}
              height={Math.min(560, typing.room ?? 560)}
              onUrl={(u) => {
                if (u !== url) generation.current++;
                setUrl(u);
              }}
              onLoaded={(u) => {
                generation.current++;
                loadedAt.current ||= new Date().getTime();
                checking.current = false;
                setUrl(u);
                if (flow.step === "submitted") setPageLoaded(true);
                const next = onPageLoaded(ctx, flow, u);
                if (!sending.current || flow.step === "submitted") run(next);
                else if (next.flow.held) leftMeanwhile.current = true;
                else if (next.flow.step === "open") setFlow(next.flow);
              }}
              onClosed={onClosed}
              onMessage={hear}
              fallback={null}
            />
          </ShownOnAsk>
          {copyInstead}
          {known.entryPath ? (
            <Button
              subtle
              title="Forget the ACGME pages Gas learned"
              onPress={() => void forgetPages()}
            />
          ) : null}
          {spellings.any ? (
            <AsyncButton title="Forget remembered spellings" busyTitle="Forget remembered spellings" subtle action={forgetSpellings} />
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

/**
 * U3.4 (S-058): under the Submit all report, the cases it filed and, when it stopped, where and why
 * (content/acgme/filingRun.ts runSummary). Plain rows: the report notice above carries the tone.
 */
function RunSummaryRows({ run }: { run: FilingRun }) {
  const summary = runSummary(run);
  if (!summary) return null;
  return (
    <RowGroup>
      <Row
        title={`Filed: ${summary.filed.length}`}
        detail={summary.filed.length ? summary.filed.join(", ") : "None"}
      />
      {summary.stoppedAt ? (
        <Row title={`Stopped at ${summary.stoppedAt}`} detail={summary.why} />
      ) : null}
    </RowGroup>
  );
}

/** Sends one run signal once per distinct id, after the render that produced it commits (S-058). */
function SignalOnce({ id, send }: { id: string; send: () => void }) {
  const latest = useRef(send);
  React.useEffect(() => {
    latest.current = send;
  });
  React.useEffect(() => {
    latest.current();
  }, [id]);
  return null;
}
