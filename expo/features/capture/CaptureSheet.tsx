import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SAMPLE_NOTE, asSamplePlan, isSampleBuild } from "../../content/welcomeDemo";
import { isSample } from "../../content/sample";
import CaseDateBanner from "../../components/ui/CaseDateBanner";
import { CaseEditorSheet, SheetRow } from "../../features/CaseEditorSheet";
import { useIsFocused, useRouter, useLocalSearchParams } from "expo-router";
import {
  AsyncButton,
  Check,
  Button,
  Choice,
  Field,
  Heading,
  Notice,
  Row,
  RowGroup,
  Txt,
} from "../../components/ui";
import {
  acgmeCaseStore,
  aiConsentStore,
  boardStore,
  filingStore,
  attendingPrefsStore,
  myChecklistStore,
  templateStore,
  useStore,
  workspaceStore,
  homeSite,
  homeAttending,
  homeResidency,
  calendarSite,
  useCaseProblems,
} from "../../services/data";
import {
  defaultsFrom,
  draftFromTemplate,
  starterTemplates,
  staffNames,
  Template,
} from "../../content/acgme/quickLog";
import { yearByDate } from "../../content/acgme/graduation";
import { uniqueCaseId } from "../../content/acgme/caseModel";
import { feel } from "../../services/haptics";
import {
  addMyChecklist,
  caseStaff,
  GasCase,
  confirmAsks,
  deriveStatus,
  enrichFromPlan,
  startFromPlan,
  startFromTemplate,
  startFromText,
  withTyped,
} from "../../content/caseWorkspace";
import { checklistFor } from "../../content/caseChecklists";
import { firstDetailBuildText } from "../../content/firstDetail";
import { buildInBackground } from "../../services/caseBuild";
import { mayBeOnAcgme } from "../../services/mayBeOnAcgme";
import { checklistsForLabel } from "../../content/boardChecklists";
import { caseSetupIndex as caseSetups } from "../../content/caseSetupIndex";
import { useServiceDay } from "../../services/useServiceDay";
import { logDay } from "../../content/serviceDay";

import type { Href } from "expo-router";
import { AccessibilityInfo, Keyboard, Platform, Text, View, useWindowDimensions } from "react-native";
import { PressableScale } from "../../components/ui/PressableScale";
import { Refused, Revealed } from "../Refused";
import { AX1, metrics, space, textRoles, typeScale } from "../../constants/theme";
import { largeContent, roleProps } from "../../components/ui/Txt";
import { useGlove, useTheme } from "../../components/ui/theme";
import { Icon } from "../../components/ui/Icon";
import { NATIVE_SHEET, nativeSheetOn } from "../../content/shell";
import {
  draftToHold,
  heldCapture,
  holdCapture,
  type OpenCapture,
  registerCapture,
  releaseCapture,
} from "../../content/captureHold";
import { timeWords } from "../../content/sharedValues";
import { captureNote, type CaptureNote, noteUsed, stillHolds } from "../../services/captureNote";
import * as Clipboard from "expo-clipboard";
import AiAsk from "../AiAsk";
import {
  readCapture,
  readOnto,
  removedShown,
  attendingCandidates,
  type CaptureKind,
} from "./readCapture";
import { canSend, withdraw } from "../../content/aiConsent";
import { plannedForLog, usualAttending } from "../../content/acgme/planToCase";
import { isHeading, planFromLines, unreadLine } from "../../content/acgme/board";
import { storageText, storeProblemText } from "../../content/storeHealth";
import { prepareBoardCase } from "../../services/boardTransfer";
import { describeFindings } from "../../utils/deidentify";
import { IdentifierStrip } from "./IdentifierStrip";
import CalendarAttending from "../CalendarAttending";
import { NearOffer, useNearProcedure } from "../case/DidYouMean";
import { withRightWords } from "../../content/nearProcedure";
import { PlanPrefs } from "../attending/PlanPrefs";
import {
  applyRowStaff,
  dropRowStaff,
  rowStaffCandidates,
  rowStaffFor,
  toggleRowStaff,
  type RowStaffChoice,
} from "./boardStaff";
import { DICTATION_ENABLED } from "../../content/dictation";
import { whenTitle } from "../../utils/dayTitle";
import { captureWhen, otherDays, seedDay, startOption, switchDay } from "../../content/captureWhen";
import { capturePage, staysOnCapture } from "../../content/sheetOpener";
import { pasteBoxInset, pasteButtonBox, pasteIconStart } from "../../utils/pasteButton";

/**
 * U3.2 fix (S-082): Paste is the note field's accessory, not a chip: a borderless text button in the accent colour,
 * right under the box, with the clipboard SF Symbol on the iPhone and plain text on the web. Only the day choices keep
 * the chip outline. It keeps a target of at least 44 x 44 pt (the glove target's height in glove mode), is a button to
 * VoiceOver and the web (role button, named by its word), and keeps AsyncButton's error path: a failed read is felt and
 * shown in a notice above the field's accessory row (onError). `color` is the sheet's accent.
 */
function PasteText({
  title,
  color: ink,
  start,
  disabled,
  action,
  onError,
}: {
  title: string;
  color: string;
  /** C2.P (S-866 item 12): where the iPhone's own Paste drew its icon, in from the column, so it does not move as it goes off. */
  start: number;
  disabled: boolean;
  action: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  const [busy, setBusy] = useState(false);
  const off = disabled || busy;
  // C2.R (S-852 item 2): with a note in the box Paste is off and quiet, in the caption's ink, not a washed-out accent.
  const muted = useTheme().muted;
  const color = disabled ? muted : ink;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: off }}
      aria-disabled={off}
      disabled={off}
      // C2.R: off because of a note it keeps its look; it dims only while it pastes.
      busy={busy}
      onPress={() => {
        setBusy(true);
        onError("");
        action()
          .catch((e) => {
            feel("saveFailed");
            onError(e instanceof Error ? e.message : "Action failed");
          })
          .finally(() => setBusy(false));
      }}
      style={{
        minHeight: glove ? metrics.gloveTarget : 44,
        minWidth: 44,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        marginLeft: start,
      }}
    >
      {Platform.OS === "ios" ? (
        <Icon name="paste" size={16} color={color} scale={fontScale} />
      ) : null}
      {/* C2.P (papercuts-c2r 13): off, it is a caption like the one beside it; large and heavy it read as a heading. */}
      <Text style={{ ...(disabled ? textRoles.secondary : { fontSize: typeScale.callout.size, fontWeight: "600" }), color }}>{title}</Text>
    </PressableScale>
  );
}

/** Under this window height (an iPhone SE is 667 pt) the note box starts at one line. */
const TALL_WINDOW = 700;

const setupName = (s: string) =>
  (caseSetups.find((x) => x.id === s)?.title ?? s).replace(/: case setup$/, "");
const matchSetups = (label: string, ageBand?: string) =>
  checklistsForLabel(label, 2, ageBand).map((k) => k.setupId);

/**
 * S-231: on the native sheet the page is one per case it adds to. A link to another case's page (or from one to a new
 * case) keeps the route, so without the key the typed text would move to the wrong case; the sheet holds the draft first
 * (onLeave), and the page that opens takes back its own.
 */
export default function CaptureSheet() {
  const { into } = useLocalSearchParams<{ into?: string }>();
  return <CapturePage key={nativeSheetOn(Platform.OS, NATIVE_SHEET) ? capturePage(into) : undefined} />;
}

function CapturePage() {
  const { mode, into, ...opened } = useLocalSearchParams<{
    mode?: string;
    into?: string;
    /** S-010: "1" from Today's welcome card: the sample note is typed in, and its build stays on the phone. */
    sample?: string;
  }>();
  // S-231: a link that switches the mode replaces the parameters; the flag the page opened with still holds (S-010).
  const [sample] = useState(opened.sample);
  // D-82: dictation moves to 3.0-1; with the flag off a "dictation" link opens the paste path.
  const [dictation, setDictation] = useState(
    DICTATION_ENABLED && mode === "dictation",
  );
  const input = dictation ? "dictation" : "plan";
  const [kind, setKind] = useState<CaptureKind | undefined>(
    mode === "board" && !into ? "board" : undefined,
  );
  const [pending, setPending] = useState<"build" | "log">();
  const [attending, setAttending] = useState("");
  const [options, setOptions] = useState(false);
  const [consent, setConsent] = useState(false);
  const [skip, setSkip] = useState<number[]>([]);
  // S-034: a kept staff name belongs to one board row; see boardStaff.ts.
  const [rowStaff, setRowStaff] = useState<RowStaffChoice[]>([]);
  const [added, setAdded] = useState("");
  const { data: consents } = useStore(aiConsentStore);
  const { data: board, error: boardError } = useStore(boardStore);
  const router = useRouter();
  const { data: cases, error: logError } = useStore(acgmeCaseStore);
  const { data: saved } = useStore(templateStore);
  const { data: lists } = useStore(myChecklistStore);
  const { data: workspace, error: workspaceError } = useStore(workspaceStore);
  // S-042: the stores this sheet reads or writes, named before the first write when the phone could not read them
  // (the store keeps the raw record and refuses writes; B-20a wording, same names as services/data.ts allStores).
  const caseProblems = useCaseProblems();
  const notRead = [
    workspaceError ? "cases" : "",
    boardError ? "planned cases (board)" : "",
    logError ? "case log" : "",
  ].filter(Boolean);
  const unreadable =
    caseProblems.tooMany || caseProblems.closed ? storageText(notRead, caseProblems) : storeProblemText(notRead);
  const { data: prefs } = useStore(attendingPrefsStore);
  const theme = useTheme();
  // U2.2 fix (B-15b): a draft held when the native sheet stepped aside (Crisis, a link) comes back here, once.
  const [held] = useState(() => heldCapture(into ?? ""));
  useEffect(() => releaseCapture(into ?? ""), [into]);
  const [text, setText] = useState(
    held?.text ?? (sample === "1" ? SAMPLE_NOTE : ""),
  );
  // U3.5 (S-007): the Log tab's "Log a case" opens this sheet with mode "log": logging is the filled action and
  // building a case the secondary one. A held draft comes back without the mode and opens as Start a case.
  const logMode = mode === "log";
  const { today, date, retain, pick } = useServiceDay(held?.date);
  // S-171: log mode logs a case already done, so a fresh log sheet keeps today on its first render (set during render,
  // React's documented pattern: no effect, no flash of Tomorrow). A held draft's day always wins (seedDay gives
  // undefined), and Start a case keeps no day, so it still follows the clock to tomorrow.
  const [seed, setSeed] = useState(() => seedDay(mode, today, held?.date));
  if (seed) {
    setSeed(undefined);
    pick(seed);
  }
  // S-346: the cleaned note kept when Gas last went to the background comes back into an untouched, empty field, during
  // render as the seed above. Never over a held draft, the sample or typing, however late storage answers.
  const [awaitsNote, setAwaitsNote] = useState(!held && sample !== "1");
  const [note, setNote] = useState<CaptureNote>();
  const stored = useSyncExternalStore(
    captureNote.subscribe,
    () => captureNote.get(into ?? ""),
    () => undefined,
  );
  // S-598: not one that is a case already, which is known once the cases are read.
  const kept = stored && workspaceStore.snapshot().loaded && !noteUsed(stored, into ?? "", workspace) ? stored : undefined;
  if (awaitsNote && kept) {
    setAwaitsNote(false);
    setNote(kept);
    setText(kept.text);
    if (kept.date) pick(kept.date);
  }
  // The keyboard would cover the line that says the note was kept, so it stays down until the field is tapped.
  useEffect(() => {
    if (note) Keyboard.dismiss();
  }, [note]);
  // U3.2 (S-082): Today, Yesterday, and a third chip (Tomorrow, the kept day, or "Other day") that opens Tomorrow and
  // the 7 days before yesterday in place. The day chosen is the case's day (startFromText, plannedForLog).
  const [otherOpen, setOtherOpen] = useState(false);
  const choice = captureWhen(today, date, pick, () => setOtherOpen(!otherOpen), otherOpen);
  const other = otherDays(today, date, pick, () => setOtherOpen(false));
  // S-167: on the native sheet it comes into view above the keyboard.
  const day = <Choice label="Day" {...other} display={whenTitle} />;
  const [starters, setStarters] = useState(false);
  // S-231: a link to this sheet while it is open switches its mode in place, during render as the seed above. The typed
  // text stays; the read-as starts as the new mode does, the day too unless the resident chose it, and what was open
  // for the old mode (the other days, Suggestions, a review waiting for "Looks right") closes.
  const [shownMode, setShownMode] = useState(mode);
  if (mode !== shownMode) {
    setShownMode(mode);
    const day = switchDay(shownMode, mode, today, date, !!text.trim());
    if (day) pick(day);
    if (mode === "board" || shownMode === "board")
      setKind(mode === "board" && !into ? "board" : undefined);
    setOtherOpen(false);
    setConsent(false);
    setPending(undefined);
  }
  const [pasteError, setPasteError] = useState("");
  const [refused, setRefused] = useState({ why: "", n: 0 });
  const glove = useGlove();
  const { width: windowWidth, height: windowHeight, fontScale } = useWindowDimensions();
  // K1: on an iPhone SE the box's empty lines put the day's chips against the keyboard, and behind it in glove mode.
  const short = windowHeight < TALL_WINDOW;
  // K1: at the largest text the example took two lines, and the box then pushed the first words of its own label out of view.
  const example = fontScale >= AX1 ? "“lap chole”" : "Try “lap chole”.";
  // U3.2 fix: the iPhone paste button's box grows with the text size and never cuts its word (utils/pasteButton.ts).
  const pasteBox = pasteButtonBox(fontScale, glove ? metrics.gloveTarget : 44, windowWidth - 2 * space.lg);
  // U3.2 fix (D-60): the accent marks one control here, the field's Paste text button (both platforms' drawings).
  const pasteInk = theme.accent;

  const d = defaultsFrom(cases, today, homeSite(), calendarSite(cases, today), homeAttending(), homeResidency());
  // All entry paths share this guard. A second tap can precede even the
  // first disabled render. Keep the guard until this route is replaced.
  const starting = useRef(false);
  const closed = useRef(false);
  // S-346: this page's kept note goes with it. The sample never shows the resident's own note, so it leaves it alone.
  const forgetNote = () => {
    if (!isSampleBuild(sample ?? held?.sample, text)) void captureNote.forget(into ?? "");
  };
  const [busy, setBusy] = useState(false);
  const start = async (action: () => Promise<void>) => {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      starting.current = false;
      setBusy(false);
      throw error;
    }
  };
  const focused = useIsFocused();
  const [destination, setDestination] = useState<string>();
  // Never replace a crisis screen if storage settles after leaving the form; `left`: nor in the moment before Crisis is there (S-898).
  const left = useRef(false);
  useEffect(() => {
    if (focused && destination && !left.current) router.replace(destination as Href);
  }, [destination, focused, router]);

  const staff = useMemo(
    () => [...staffNames(cases, undefined), ...caseStaff(workspace, prefs)],
    [cases, workspace, prefs],
  );
  const revision = useRef(0);
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 300);
    return () => clearTimeout(timer);
  }, [text]);
  const settings = { kind: into ? ("note" as const) : kind, dictation };
  const preview = useMemo(
    () =>
      readCapture(settled, staff, { kind: into ? "note" : kind, dictation }),
    [settled, staff, kind, dictation, into],
  );
  const shown = text === settled ? preview : undefined;
  // F-09 (U7.3): whose saved preferences the review names: of one case only, and never the sample, nor what is added to it.
  const target = into ? workspace.find((c) => c.id === into)?.draft : undefined;
  const oneCase = shown && text.trim() && shown.kind !== "board" && !shown.several && !isSample(target) && !isSampleBuild(sample ?? held?.sample, text);
  const theirs = oneCase ? attending || shown.parsed.plan.attending || target?.attending : undefined;
  // S-680: a misspelled operation is offered here too; the tap puts the word right in the field, and the text is read
  // anew. Of a few words only: in a note the word may be history.
  const oneTyped = shown?.kind === "detail" && !into && !shown.several && !shown.parsed.plan.procedure;
  const near = useNearProcedure(oneTyped ? shown.parsed.clean : "", oneTyped ? shown.parsed.fields.ageBand : undefined);
  const change = (v: string) => {
    revision.current++;
    retain();
    setAwaitsNote(false);
    // S-346: a kept note that was emptied or typed over is gone for good, not offered again for another case.
    if (kept && sample !== "1" && !stillHolds(v, kept.text)) void captureNote.forget(into ?? "");
    if (note && !stillHolds(v, note.text)) setNote(undefined);
    setText(v);
    setPending(undefined);
    setAttending("");
    setSkip([]);
    setRowStaff([]);
  };
  // U3.2 (S-082): both Paste controls (iOS's system paste button and the drawn one) end here. The text goes through
  // change(), the setter typing uses, so readCapture de-identifies it before capture() keeps or sends anything (D-07),
  // and a second entry path (a typed key, a save already running) wins over a late clipboard read.
  // U3.2 fix: Paste fills an empty note only. It never replaces typed text, whatever reaches it (a tap, VoiceOver,
  // Switch Control, Full Keyboard Access): with text in the field it refuses here, and the system paste control is
  // not drawn at all (the disabled drawn button stands in, so VoiceOver reads it as dimmed).
  const paste = (clip: string, before = revision.current) => {
    if (clip && !text && revision.current === before && !starting.current) change(clip);
  };
  const taken = () =>
    new Set([
      ...cases.map((c) => c.caseId),
      ...board.map((p) => p.draft.caseId),
      ...workspace.map((c) => c.draft.caseId),
    ]);
  // A device clock can repeat, including across a date change.
  const freshId = () => {
    const base = `case-${Date.now()}`;
    const ids = new Set(workspace.map((c) => c.id));
    let id = base;
    for (let i = 2; ids.has(id); i++) id = `${base}-${i}`;
    return id;
  };
  const keep = async (first: GasCase, rest: GasCase[] = [], logNow = false) => {
    // S-239: the defaults are today's; each case takes the year of its own day.
    const items = [first, ...rest].map((c) => ({ ...c, draft: yearByDate(c.draft, homeResidency()) }));
    await workspaceStore.update((current) => {
      const used = new Set(current.map((c) => c.draft.caseId));
      const ids = new Set(current.map((c) => c.id));
      for (const c of items) {
        if (used.has(c.draft.caseId) || ids.has(c.id))
          throw Error("This case label is taken. Try again.");
        used.add(c.draft.caseId);
        ids.add(c.id);
      }
      return [...items, ...current];
    });
    forgetNote();
    // U2.4 (S-078): the case is built. Felt here.
    feel("caseBuilt");
    setText("");
    setSettled("");
    setDestination(
      items.length === 1
        ? `/case/${items[0].id}${logNow ? "?log=1" : ""}`
        : "/(tabs)/plan",
    );
  };
  // U2.2 fix: the "Or start from" rows are list rows, not filled buttons, so the save button stays the one primary.
  // A row runs through the same start() guard (a second entry path is a no-op) and, like AsyncButton, says "Saving…"
  // and shows its error above its set.
  const [from, setFrom] = useState<{ id: string; error?: string }>();
  const failedFrom = (id: string) => (e: unknown) => {
    feel("saveFailed");
    setFrom({ id, error: e instanceof Error ? e.message : "Action failed" });
  };
  const fromError = (set: string) =>
    from?.error && from.id.startsWith(set) ? (
      <Notice error appear>
        {from.error}
      </Notice>
    ) : null;
  const saving = (id: string) =>
    from?.id === id && !from.error ? "Saving…" : undefined;
  // U2.2b: "Or start from" is the one heading; each set under it takes a smaller label (a header for VoiceOver).
  // C1.3: the label's cap (x2): its words are shown large on a long press with Larger Text on (largeContent).
  const sectionLabel = (title: string) => (
    <Text
      accessibilityRole="header"
      {...roleProps("label")}
      {...largeContent(title)}
      style={{ ...textRoles.label, color: theme.muted, marginTop: 4 }}
    >
      {title}
    </Text>
  );
  // Text start, shared by the field and by My checklists (whose title names the case).
  const fromText = (t: string, id: string, typed = t) =>
    startFromText(
      t,
      date,
      d,
      staff,
      id,
      new Date(),
      checklistFor,
      setupName,
      matchSetups,
      typed,
    );
  const templates: Template[] = [...saved, ...starterTemplates];
  const capture = async (action: "build" | "log") => {
    // A tap can beat the debounce. Always check the exact current input.
    const r = shown ?? readCapture(text, staff, settings);
    if (!text.trim()) throw Error("Enter a case first.");
    if (!shown && (r.kind === "board" || r.removed.length)) setSettled(text);
    if (r.removed.length && !pending) {
      setPending(action);
      return;
    }
    if (r.kind === "board" && !shown && !pending) {
      setPending(action);
      return;
    }
    const now = new Date();
    const id = freshId();
    // U2.2b: a draft given back after Crisis or a link keeps its sample flag (the route that reopens it has none).
    const demo = isSampleBuild(sample ?? held?.sample, text);
    const { parsed } = r;
    const logNow = action === "log";
    const request = { clean: parsed.clean, parsed, staff };
    if (r.kind === "board") {
      const rows = applyRowStaff(
        r.rows,
        skip,
        rowStaff,
        rowStaffCandidates(text, staff, r),
      );
      if (!rows.length) throw Error("Choose a case or edit the board.");
      const labels = taken();
      const items = planFromLines(rows, date, d).map((p) => {
        if (labels.has(p.draft.caseId)) p.draft.caseId = uniqueCaseId(labels);
        labels.add(p.draft.caseId);
        return prepareBoardCase(p, now);
      });
      await start(() => keep(items[0], items.slice(1)));
      return;
    }
    // S-378: the column names of a list, or its day or room, alone are no case either.
    if (
      !/[a-z]/i.test(parsed.clean.replace(/\[[^\]]+\]/g, "")) ||
      (!into && !parsed.clean.includes("[") && parsed.clean.split("\n").every((line) => !line.trim() || isHeading(line)))
    )
      throw Error("Add a procedure or another case detail.");
    await start(async () => {
      if (into) {
        let summary = "";
        await filingStore.load();
        await workspaceStore.update((current) => {
          if (!current.some((c) => c.id === into))
            throw Error("The case is no longer in Plan.");
          return current.map((c) => {
            if (c.id !== into) return c;
            const onto = readOnto(c, r, text);
            const local = attending
              ? { ...onto, plan: { ...onto.plan, attending } }
              : onto;
            const result = enrichFromPlan(
              c,
              local,
              input,
              now,
              checklistFor,
              setupName,
              mayBeOnAcgme,
            );
            const said = result.added.length
              ? `Added ${result.added.join(", ")}.`
              : "No new details.";
            summary = `${said} ${result.kept}`.trim();
            return result.case;
          });
        });
        void captureNote.forget(into);
        setNote(undefined);
        setText("");
        setSettled("");
        setAdded(summary);
        setBusy(false);
        if (!demo && !r.several) buildInBackground(into, input, request, setupName);
        return;
      }
      // B03: text that may hold two patients never takes the few-words path, which reads one line as one case.
      if (r.kind === "detail" && !logNow && r.rows.length && !r.several) {
        const detail = fromText(parsed.clean, id, text);
        if (detail) {
          const c = withTyped(detail.case, parsed.fields);
          c.draft.caseId = uniqueCaseId(taken());
          if (attending) c.draft.attending = attending;
          // S-479: never the usual one where the text names somebody Gas cannot tell.
          else if (c.draft.attending === d.attending) c.draft.attending = parsed.plan.attending ?? usualAttending(parsed, d.attending);
          c.status = deriveStatus(c);
          await keep(c);
          const send = firstDetailBuildText(parsed.clean, staff);
          if (send && !demo) buildInBackground(id, input, send, setupName);
          return;
        }
      }
      const planned = plannedForLog(
        parsed,
        { attending },
        d,
        logNow ? logDay(today, date) : date,
        taken(),
      );
      // U3.7 (S-083): the welcome sample is flagged and gets synthetic staff and an ACGME age band, so it logs in 4 taps
      // and never counts, files or lends its site or attending to a real case (content/sample.ts).
      const plan = demo ? asSamplePlan(planned) : planned;
      const c = startFromPlan(
        plan.draft,
        parsed,
        input,
        id,
        now,
        checklistFor,
        setupName,
      );
      if (plan.unconfirmed?.length)
        c.asks = confirmAsks(plan.unconfirmed);
      c.status = deriveStatus(c);
      await keep(c, [], logNow);
      // S-010: the welcome sample is read on the phone only; it never goes to the case builder.
      // B03: nor does text that may hold two patients, whose facts would come back mixed.
      if (!logNow && !demo && !r.several) buildInBackground(id, input, request, setupName);
    });
  };
  const cancel = () => {
    if (starting.current && !added) return;
    closed.current = true;
    forgetNote();
    if (router.canGoBack()) router.back();
    // S-138 (3): opened cold from a link (gas-anesthesia://capture), nothing is under it: close to the app's start
    // (Today, or Plan for a planner), as the kit's Back does. Not a root `unstable_settings.anchor` of "(tabs)": on the
    // web export that anchor put the tabs on the OR tab, not Today, under every cold-opened root route, and moved
    // Back from /about to OR.
    else router.replace("/");
  };
  // U2.2 (Y-11b): on iOS with NATIVE_SHEET this route is a native form sheet (app/_layout.tsx); the web keeps the
  // drawn sheet and the same page.
  const sheet = nativeSheetOn(Platform.OS, NATIVE_SHEET);
  // S-171: an empty sheet on its mode's own start day (Today in log mode, Tomorrow otherwise) is not a draft.
  const draftDirty = !!text.trim() || choice.value !== startOption(mode);
  // U2.2 fix: before the native sheet steps aside for another page, keep the draft for its next open.
  // U2.2b: not while a save runs (the draft is becoming a case), and with the sample flag (S-010) carried along.
  const holdDraft = () => {
    left.current = true;
    holdCapture(
      draftToHold({
        into: into ?? "",
        text,
        date: !into && draftDirty ? date : undefined,
        // A draft given back once can step aside again: its flag goes with it a second time.
        sample: sample ?? held?.sample,
        saving: starting.current,
      }),
    );
  };
  // S-346: what this page holds when Gas goes to the background (features/useCaptureNote.ts); nothing once it is saving
  // or was closed with Cancel or Discard.
  const open = useRef<OpenCapture>({ into: into ?? "", text: "", saving: false });
  useEffect(() => {
    open.current = {
      into: into ?? "",
      text,
      date: !into && draftDirty ? date : undefined,
      sample: sample ?? held?.sample,
      saving: false,
      board: !into && kind === "board",
    };
  });
  // S-940: a pull down takes the page away without Cancel. A note that was taken out of the field first is forgotten all the same.
  const emptied = useRef(false);
  useEffect(() => {
    emptied.current = !awaitsNote && (sample ?? held?.sample) !== "1" && !text.trim();
  });
  useEffect(
    () => () => {
      if (emptied.current && !closed.current && !left.current && !starting.current) void captureNote.forget(open.current.into);
    },
    [],
  );
  useEffect(
    () => registerCapture(() => ({ ...open.current, saving: starting.current || closed.current })),
    [],
  );
  // S-231: a link to this page (another mode of it) keeps the native sheet up, draft and all.
  const staysFor = (href: string) => staysOnCapture(href, into);
  const isBoard = (shown?.kind ?? kind) === "board";
  const rowNames =
    isBoard && shown && pending ? rowStaffCandidates(text, staff, shown) : [];
  const featureAllowed = canSend(input, consents);
  const dictate = DICTATION_ENABLED ? (
    <Button
      title="Dictate"
      subtle
      selected={dictation}
      onPress={() => {
        change(text);
        setKind(undefined);
        setDictation(!dictation);
      }}
    />
  ) : null;
  // S-897: on the native sheet the buttons are in the pinned footer, and a save that failed says so at the top of the form,
  // until the next press: gone as the note is typed in, it would take the note up with it.
  const refuse = sheet
    ? (why: string) => {
        setRefused((was) => ({ why, n: was.n + 1 }));
        if (why) AccessibilityInfo.announceForAccessibility(why);
      }
    : undefined;
  const logFirst =
    logMode && text.trim() && !pending && !into && !isBoard ? (
      <>
        <AsyncButton
          title="Log it"
          disabled={busy}
          onError={refuse}
          action={() => capture("log")}
        />
        <AsyncButton
          title={shown?.kind === "detail" ? "Start the case" : "Build case"}
          subtle
          disabled={busy}
          onError={refuse}
          action={() => capture("build")}
        />
      </>
    ) : null;
  const primary = logFirst ? logFirst : text.trim() ? (
    pending ? (
      <AsyncButton
        title="Looks right"
        disabled={busy}
        onError={refuse}
        action={() => capture(pending)}
      />
    ) : (
      <>
        <AsyncButton
          title={
            into
              ? "Add to this case"
              : isBoard
                ? "Build all"
                : shown?.kind === "detail" && mode !== "plan"
                  ? "Start the case"
                  : "Build case"
          }
          disabled={busy || !text.trim()}
          onError={refuse}
          action={() => capture("build")}
        />
        {!into && !isBoard ? (
          <AsyncButton
            title="Just log it"
            subtle
            disabled={busy || !text.trim()}
            onError={refuse}
            action={() => capture("log")}
          />
        ) : null}
      </>
    )
  ) : null;
  if (consent)
    return (
      <CaseEditorSheet
        title="Suggestions"
        onCancel={() => setConsent(false)}
        dirty={false}
        nativeSheet={sheet}
        atOnce={sheet}
        // The draft lives on the page behind this one: a swipe down returns to it instead of dropping it.
        guard={sheet && draftDirty}
        onBlocked={() => setConsent(false)}
        onLeave={holdDraft}
        staysFor={staysFor}
      >
        <AiAsk feature={input} />
        {featureAllowed ? (
          <AsyncButton
            subtle
            title="Turn off suggestions"
            action={async () => {
              await aiConsentStore.update((c) => withdraw(c, input));
            }}
          />
        ) : null}
        <Button title="Done" onPress={() => setConsent(false)} />
      </CaseEditorSheet>
    );
  if (added && into)
    return (
      <CaseEditorSheet
        title="Case updated"
        onCancel={cancel}
        dirty={false}
        nativeSheet={sheet}
        atOnce={sheet}
        onLeave={holdDraft}
        staysFor={staysFor}
      >
        <Notice>{added}</Notice>
        <Button
          title="Fill the plan form from it"
          onPress={() =>
            router.replace({
              pathname: "/case-plan",
              params: { id: into, fill: "1" },
            })
          }
        />
        <Button title="Back to the case" subtle onPress={cancel} />
      </CaseEditorSheet>
    );
  return (
    <CaseEditorSheet
      title={into ? "Add a pasted plan" : logMode ? "Log a case" : "Start a case"}
      banner={<CaseDateBanner date={date} />}
      busy={busy}
      // S-940: a day chosen with nothing typed closes without a question; Crisis still keeps it for the way back (holdDraft).
      dirty={!!text.trim()}
      onCancel={cancel}
      nativeSheet={sheet}
      atOnce={sheet}
      onLeave={holdDraft}
      staysFor={staysFor}
      // On the native sheet the save buttons sit in the pinned footer, above the keyboard.
      actions={sheet ? primary : undefined}
    >
      {refused.why ? <Refused key={refused.n} reason={refused.why} /> : null}
      {unreadable ? <Notice error>{unreadable}</Notice> : null}
      <Field
        label="Note or board"
        multiline
        autoFocus={!note}
        placeholder={example}
        value={text}
        onChange={change}
        snug={sheet && (short || !!near)}
      />
      {/* S-723: on a small phone the keyboard and the pinned buttons left the offer out of sight. It comes up over them as it
          appears, in the place of the box's empty lines, so the words typed stay in view above it. */}
      {near ? (
        <Revealed>
          <NearOffer found={near} action={async () => change(withRightWords(text, near))} />
        </Revealed>
      ) : null}
      {note && text.trim() ? (
        <Txt muted role="secondary">
          {`Kept from ${timeWords(note.at)}.${/\[[A-Z>\d]+\]/.test(text) ? " Names, dates and words Gas does not know were taken out. Check it first." : ""}`}
        </Txt>
      ) : null}
      {/* U3.2 (S-082): the field's accessory row, under the box and above the day: Paste (iOS's system paste button
          where it exists and the field is empty, which pastes without the clipboard prompt; the borderless text
          button elsewhere, dimmed and disabled once there is text) and the identifier-check caption. Both Paste
          controls end in paste(). U3.2 fix: the example ("Try lap chole") is the box's placeholder, not a line here. */}
      {pasteError ? (
        <Notice error appear>
          {pasteError}
        </Notice>
      ) : null}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          columnGap: 16,
        }}
      >
        {Platform.OS === "ios" && Clipboard.isPasteButtonAvailable && !text ? (
          <Clipboard.ClipboardPasteButton
            acceptedContentTypes={["plain-text"]}
            cornerStyle="capsule"
            displayMode={pasteBox.displayMode}
            // Borderless: the sheet's own ground behind accent text, so it reads as the field's text button.
            backgroundColor={theme.bg}
            foregroundColor={pasteInk}
            style={{ width: pasteBox.width, height: pasteBox.height, marginLeft: -pasteBoxInset(pasteBox, space.lg) }}
            onPress={(data) => {
              if (data.type === "text") paste(data.text);
            }}
          />
        ) : (
          <PasteText
            title="Paste"
            color={pasteInk}
            disabled={!!text}
            action={async () => {
              const before = revision.current;
              const clip = await Clipboard.getStringAsync().catch(() => "");
              if (!clip) throw Error("Paste directly into the field.");
              paste(clip, before);
            }}
            onError={setPasteError}
            start={Platform.OS === "ios" && Clipboard.isPasteButtonAvailable ? pasteIconStart(fontScale, pasteBox, space.lg) : 0}
          />
        )}
        <Txt muted role="secondary">
          {shown && text.trim() && !shown.removed.length
            ? "No identifiers found"
            : "On-device identifier check"}
        </Txt>
      </View>
      {dictation ? <Txt>Keyboard dictation</Txt> : null}
      {!into ? <Choice label="When" {...choice} display={whenTitle} /> : null}
      {!into && otherOpen ? (sheet ? <Revealed>{day}</Revealed> : day) : null}
      {shown && text.trim() && !into && !dictation ? (
        <Choice
          label="Read as"
          options={["detail", "note", "board"]}
          display={(v) =>
            v === "detail" ? "Few words" : v === "board" ? "Board" : "Note"
          }
          value={shown.kind}
          onChange={(v) => {
            change(text);
            setKind(v as CaptureKind);
          }}
        />
      ) : null}
      {/* U3.2 (S-082): Suggestions, a neutral chip whose spoken name carries its state, sits under the day. It shows
          once there is text to suggest from (always when adding to a case), so the empty sheet stays within its
          9-control budget at 375x667 (scripts/surface-budget.js, D-61). */}
      {into || (!isBoard && text.trim()) ? (
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {!isBoard && (into || text.trim()) ? (
            <Button
              title="Suggestions"
              label={`Suggestions: ${featureAllowed ? "Allowed" : "Off"}`}
              subtle
              onPress={() => setConsent(true)}
            />
          ) : null}
          {into ? dictate : null}
        </View>
      ) : null}
      {shown?.chart?.sections.map((s) => (
        <Txt key={s.key}>
          {s.label} · {s.text}
        </Txt>
      ))}
      {isBoard && shown && text.trim() ? (
        <>
          <Heading>
            {`${shown.rows.length} ${shown.rows.length === 1 ? "case" : "cases"} found${shown.unread.length ? `, ${shown.unread.length} not read` : ""}`}
          </Heading>
          {/* B01: a line that lost every word to the identifier check is named by its number and time, never dropped. */}
          {shown.unread.length ? (
            <Txt>{`${unreadLine(shown.unread)} Add its procedure in the box above.`}</Txt>
          ) : null}
          {shown.rows.map((row, i) => (
            <Check
              key={i}
              label={[row.label, row.ageBand, row.attending, row.askCategory && "category to set"]
                .filter(Boolean)
                .join(" · ")}
              checked={!skip.includes(i)}
              onPress={() => {
                if (!skip.includes(i)) setRowStaff((cs) => dropRowStaff(cs, i));
                setSkip((xs) =>
                  xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i],
                );
              }}
            />
          ))}
        </>
      ) : null}
      {!isBoard && shown?.several ? (
        <Txt>
          {`This may be more than one case, so Gas fills in no age, ASA class or technique from it.${into ? "" : " For separate cases, put each on its own line and read it as Board."}`}
        </Txt>
      ) : null}
      {/* S-619: the first tap on Log it or Start the case asks for a look at this, so it comes up over the keyboard. */}
      {pending && shown && shown.removed.length ? (
        <Revealed say={`Removed before saving: ${describeFindings(removedShown(shown, isBoard).map((type) => ({ type })))}. Check what is left.`}>
          <IdentifierStrip
            removed={removedShown(shown, isBoard)}
            clean={
              isBoard
                ? shown.rows.map((x) => x.label).join("\n")
                : shown.parsed.clean
            }
            candidates={isBoard ? [] : attendingCandidates(text, staff)}
            attending={attending}
            choose={setAttending}
            rows={
              isBoard
                ? shown.rows.flatMap((row, i) =>
                    skip.includes(i) || !rowNames[i]?.length
                      ? []
                      : [
                          {
                            row: i,
                            label: row.label,
                            names: rowNames[i],
                            chosen: rowStaffFor(
                              rowStaff,
                              i,
                              shown.rows,
                              rowNames,
                              skip,
                            ),
                          },
                        ],
                  )
                : []
            }
            chooseRow={(i, name) =>
              setRowStaff((cs) =>
                toggleRowStaff(cs, i, name, shown.rows[i]?.label ?? ""),
              )
            }
          />
        </Revealed>
      ) : null}
      {/* K-35a, D-79: the calendar's attending for the case's day (an already-logged name only) as a tap, never filled;
          not on a board (each row keeps its own attending), and only once the note is read and names none (no flicker). */}
      {!isBoard && text.trim() && shown && !shown.parsed.plan.attending ? (
        <CalendarAttending
          cases={cases}
          date={
            (into && workspace.find((c) => c.id === into)?.draft.date) || date
          }
          current={attending}
          choose={setAttending}
          keepChosen
        />
      ) : null}
      <PlanPrefs name={theirs} />
      {text.trim() && !sheet ? primary : null}
      {/* U2.2b: More options is a disclosure row, and what it discloses opens in the same set, right under it, as
          rows that leave through the sheet (SheetRow). U3.2 (S-082): the set sits under the chips and the save
          buttons; Suggestions moved to the chip row; the start-from sets fold under a Starters row disclosed here,
          shaped like More options. U3.2 fix: a board keeps the set too (Detailed plan review, Starters) once the
          board has text, and an open set never disappears when the read turns the text into a board. On a board the
          set opens with the board's own Manage board row (a row with a chevron, like More options, not an outlined
          button), so the set does not repeat it below. Only the empty board sheet leaves More options out: with the
          three-chip day row it has room for 9 controls at 375x667 (scripts/surface-budget.js, D-61), and the ninth
          is Manage board. */}
      {!into ? (
        <RowGroup>
          {isBoard ? (
            <SheetRow title="Manage board" href="/board?manage=1" />
          ) : null}
          {!isBoard || !!text.trim() || options ? (
            <Row
              title="More options"
              expanded={options}
              onPress={() => setOptions(!options)}
            />
          ) : null}
          {options ? (
            <SheetRow title="Detailed plan review" href="/paste-plan?fields=1" />
          ) : null}
          {options && !isBoard ? (
            <SheetRow title="Manage board" href="/board?manage=1" />
          ) : null}
          {options ? (
            <Row
              title="Starters"
              expanded={starters}
              onPress={() => setStarters(!starters)}
            />
          ) : null}
        </RowGroup>
      ) : null}
      {!into && options ? dictate : null}
      {!into && options && starters ? (
        <>
          <Heading>Or start from</Heading>
          {lists.length ? (
            <>
              {sectionLabel("One of my checklists")}
              {fromError("list:")}
              <RowGroup>
                {lists.slice(0, 8).map((l) => (
                  <Row
                    key={l.id}
                    icon="check"
                    title={l.title}
                    value={saving(`list:${l.id}`)}
                    disabled={busy}
                    onPress={() =>
                      start(async () => {
                        setFrom({ id: `list:${l.id}` });
                        const id = freshId();
                        const r = fromText(l.title, id);
                        if (!r)
                          throw Error(
                            "This list's title names no case; start from the case name, then add the list on the case.",
                          );
                        await keep(addMyChecklist(r.case, l, new Date()).case);
                      }).catch(failedFrom(`list:${l.id}`))
                    }
                  />
                ))}
              </RowGroup>
            </>
          ) : null}
          {sectionLabel("A log template")}
          {fromError("template:")}
          <RowGroup>
            {templates.map((t) => (
              <Row
                key={t.id}
                icon="plan"
                title={t.title}
                detail={t.detail}
                // U2.2b: no separate spoken name. The name is the visible title then detail, so it holds the words on
                // screen in order (axe label-content-name-mismatch, WCAG 2.5.3); editor-audit.js finds it by them.
                value={saving(`template:${t.id}`)}
                disabled={busy}
                onPress={() =>
                  start(async () => {
                    setFrom({ id: `template:${t.id}` });
                    const draft = {
                      ...draftFromTemplate(t, { ...d, today: date }),
                      caseId: uniqueCaseId(
                        new Set([
                          ...cases.map((c) => c.caseId),
                          ...workspace.map((w) => w.draft.caseId),
                          ...board.map((p) => p.draft.caseId),
                        ]),
                      ),
                    };
                    await keep(
                      startFromTemplate(
                        draft,
                        `${t.title} · ${t.detail}`,
                        freshId(),
                        new Date(),
                        checklistFor,
                        setupName,
                        matchSetups,
                      ),
                    );
                  }).catch(failedFrom(`template:${t.id}`))
                }
              />
            ))}
          </RowGroup>
          {/* U2.2b: the set's note sits under it, as a list footer, so its label stays directly above the rows. */}
          <Txt muted role="secondary">
            Fills the ACGME fields the template holds; check them before
            logging.
          </Txt>
        </>
      ) : null}
    </CaseEditorSheet>
  );
}
