import React from "react";
import { View, useWindowDimensions } from "react-native";
import { PressableScale } from "../../../components/ui/PressableScale";
import { useRouter } from "expo-router";
import {
  Screen,
  Txt,
  Button,
  Icon,
  Notice,
  Row,
  RowGroup,
  Skeleton,
  usePageWidth,
  useTheme,
  NumeralFace,
  EmptyState,
} from "../../../components/ui";
import { useCapsule } from "../../../components/ui/useCapsule";
import { useSearchWell } from "../../../components/ui/useSearchWell";
import { AX1, typeScale } from "../../../constants/theme";
import { scaledIconSize } from "../../../components/ui/Icon";
import { textWidth } from "../../../utils/factLines";
import { CaseCard } from "../../../components/flow";
import {
  acgmeCaseStore,
  caseStore,
  filingStore,
  homeResidency,
  preferencesStore,
  startingTotalsStore,
  usePreference,
  useStore,
  useStoreSelect,
  workspaceStore,
} from "../../../services/data";
import { deriveRequirements } from "../../../content/cases";
import { paceRows, paceStart, type Residency } from "../../../content/acgme/pace";
import { SiriInboxBanner } from "../../../features/SiriInbox";
import { StoreHealth, StoreUnread } from "../../../features/StoreHealth";
import { NOT_COUNTED } from "../../../content/storeHealth";
import { mostRecent, quickRepeat } from "../../../content/acgme/quickLog";
import { yearByDate } from "../../../content/acgme/graduation";
import { useGivenLog } from "../../../features/log/useGivenLog";
import { useProgressLog, useStart, useUnread } from "../../../features/log/useProgressLog";
import { feel } from "../../../services/haptics";
import { useLocalDay } from "../../../services/useServiceDay";
import { localDate, summary } from "../../../features/QuickLog";
import { repeatLabels } from "../../../features/log/repeat";
import { LogTodayButton } from "../../../features/log/LogTodayButton";
import { NotMineUndo } from "../../../features/log/NotMine";
import { receiptUndo } from "../../../features/log/receiptModel";
import { FilingStrip } from "../../../features/FilingReminder";
import { TrainingQuestion } from "../../../features/TrainingSetup";
import { WelcomeDemo } from "../../../features/welcome/WelcomeDemo";
import { FirstRunSheet } from "../../../features/welcome/FirstRunSheet";
import { withoutSamples } from "../../../content/sample";
import { TodayDayLine } from "../../../features/schedule/DayLines";
import { useLaunchMark } from "../../../features/useLaunchMark";
import {
  logView,
  showFirstRunSheet,
  showTrainingQuestion,
  showUseQuestion,
} from "../../../content/onboarding";
import { showWelcomeDemo } from "../../../content/welcomeDemo";
import { Private, useLock } from "../../../features/AppLock";
import { CrisisChip } from "../../../features/CrisisChip";
import { useRoomPage } from "../../../features/case/useRoomPage";
import { crisisFirst, todayCrisisSlot } from "../../../content/crisisOrder";
import {
  chooseUse,
  todayOrder,
  USE_MODES,
  type UseMode,
} from "../../../content/useModes";
import {
  moreLabel,
  paceSummary,
  paceWords,
  todayFavorites,
  todayView,
  type TodayCase,
} from "../../../features/today/todayView";
import { catalog } from "../../../content/catalog";
import { CHIP_INSET, wordFitCap } from "../../../content/toolLive";
import { entryRoute } from "../../../features/Discovery";
import { CrisisWay } from "../../../features/CrisisWay";
import { DICTATION_ENABLED } from "../../../content/dictation";
import { useCountLine, withCount } from "../../../features/log/useCountLine";
import { crashProbe } from "../../../features/dev/crashProbe";
import {
  ChartRow,
  ChartValue,
  PaceRing,
  WeekBars,
} from "../../../features/today/TodayCharts";
import { dayTitle } from "../../../utils/dayTitle";

/**
 * S-006 (04 §6.1): the capture bar is Today's one primary action. It opens the Capture sheet (S-003), the only way a
 * case is started. It looks like a field, not a filled button, so it reads as "type here": the accent's line and no
 * fill, so the page shows through (C2.P, S-855 item 4: a line and a fill together said it twice).
 */
function CaptureBar() {
  const router = useRouter();
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // C2.P (S-855 item 4): at the largest text the words took three lines on an iPhone SE. They are drawn at the size that puts
  // them on two, "Paste or" over "type a case": the longer has the bar's width less its sides, its line, the icon
  // and the gap.
  const room = usePageWidth() - 40 - 2 * (16 + 1.5) - scaledIconSize(20, fontScale) - 12;
  const twoLines = Math.max(AX1, Math.floor((room / textWidth("type a case", typeScale.callout.size)) * 100) / 100);
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityHint={
        // D-82: no dictation in 2.0.
        DICTATION_ENABLED
          ? "Opens Capture: paste a note or board, type a few words, or dictate."
          : "Opens Capture: paste a note or board, or type a few words."
      }
      onPress={() => router.push("/capture")}
      scale
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 56,
        paddingHorizontal: 16,
        borderWidth: 1.5,
        borderColor: t.accent,
        borderRadius: 12,
        backgroundColor: t.bg,
      }}
    >
      <Icon name="notebook" color={t.accent} weight="medium" scale={fontScale} />
      <View style={{ flex: 1 }}>
        <Txt bold maxScale={fontScale >= AX1 ? twoLines : undefined}>Paste or type a case</Txt>
      </View>
    </PressableScale>
  );
}

/**
 * U3.8 fix (rule 9): a tile's caption while its stores load. The words the loaded caption will most likely carry are
 * laid out unseen and unread (no pixels; hidden from VoiceOver and from the web's accessibility tree) and the bar is
 * drawn over them, so each tile keeps the width its own words give it (U2.6b) and Pace and This week do not move
 * sideways when the stores answer. A count is a figure space (U+2007, a digit's width), so no false 0 is in the page.
 * A bare bar has no words to size a tile, and an equal split is not the loaded pair's shape either (measured: SE loaded
 * Pace 177 pt, This week 150 pt).
 */
function SizedSkeleton({ words, label }: { words: string; label: string }) {
  return (
    <View>
      <View
        aria-hidden
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ opacity: 0 }}
      >
        <Txt muted role="secondary">
          {words}
        </Txt>
      </View>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          bottom: 0,
          justifyContent: "center",
        }}
      >
        <Skeleton widths={["80%"]} label={label} />
      </View>
    </View>
  );
}

/** One of the two small cards under the cases; the whole card is one button and its name is its visible text. */
function StatCard({
  children,
  hint,
  onPress,
}: {
  children: React.ReactNode;
  hint: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      scale
      // U2.6b: sized by its own words, so the pair sits side by side at the default size and each takes the whole row
      // once a line outgrows half of it (the largest text sizes), instead of breaking a word mid-way.
      style={{
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: "auto",
        minHeight: 48,
        gap: 4,
        padding: 12,
        borderRadius: 22,
        borderCurve: "continuous",
        // C1.2: a fill; the line returns with the palette's edge (increased contrast).
        borderWidth: t.containerEdge,
        borderColor: t.line,
        backgroundColor: t.surface,
      }}
    >
      {children}
    </PressableScale>
  );
}

/**
 * S-006, U2.6: the case data Today's two case sections share (the next case first, the rest and the stat cards
 * lower down). Each section calls it, so each re-renders only with the stores it reads.
 */
function useTodayCases() {
  const router = useRouter();
  const { data: log, loaded, error: logError } = useStore(acgmeCaseStore);
  const {
    data: work,
    loaded: workLoaded,
    error: workError,
  } = useStore(workspaceStore);
  const { data: filing, loaded: filingLoaded } = useStore(filingStore);
  // U1.4 (S-074): the fields it reads, so recording a recent page does not re-render the cases.
  const role = usePreference("role");
  const today = useLocalDay();
  const acgme = logView(role).acgme;
  // U3.7 (S-083): the welcome sample is not in this week's count or bars.
  const view = todayView({ work, log: withoutSamples(log), filing, today, acgme });
  const openInRoom = useRoomPage("/today");
  const card = (c: TodayCase, size: "hero" | "compact") => (
    <CaseCard
      key={c.key}
      size={size}
      title={c.title}
      mark={c.mark}
      when={c.when}
      facts={c.facts}
      attending={c.attending}
      done={c.done}
      total={c.total}
      stage={c.stage}
      owed={c.owed}
      next={c.next}
      // S-948: the case in the room opens where it is worked, on the OR tab. U2.6: another of today's opens on its room stage
      // (case/[id].tsx reads ?stage=room).
      onPress={() =>
        c.inRoom
          ? openInRoom(c.inRoom)
          : router.push(
              (c.stage === "room" ? `${c.href}?stage=room` : c.href) as never,
            )
      }
    />
  );
  return {
    loaded,
    logError,
    workLoaded,
    workError,
    filingLoaded,
    acgme,
    view,
    card,
  };
}

/**
 * S-006, U2.6: what is next. The capture bar, the next case as the hero (or one line pointing at the capture bar),
 * then the filing pill when a case is ready to file. S-145 (GAS2-S2-13 (a)): at the accessibility text sizes the Crisis
 * chip sits under the capture bar, before the hero, so it stays on the first screen; Home then draws no chip of its own.
 */
function TodayNext() {
  const { loaded, logError, workLoaded, workError, view, card } =
    useTodayCases();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={{ gap: 12 }}>
      <CaptureBar />
      {crisisFirst(fontScale) ? <TodayTools /> : null}
      {/* B-20d: a store that cannot be read is named by the storage notice above; never "no case". */}
      {!loaded || !workLoaded ? (
        <Skeleton widths={["100%", "70%"]} label="Loading your cases" />
      ) : view.hero ? (
        card(view.hero, "hero")
      ) : workLoaded && !workError && !logError ? (
        <EmptyState section>No case yet. Paste tomorrow&apos;s note above.</EmptyState>
      ) : null}
      <FilingStrip />
    </View>
  );
}

/**
 * S-006, U2.6: the rest of the cases folded behind one row, the end-of-day batch log (D-55), then pace and this
 * week's bars, below the first screen.
 */
function TodayMore() {
  const router = useRouter();
  const { loaded, filingLoaded, acgme, view, card } = useTodayCases();
  const counting = useProgressLog();
  const older = useStore(caseStore);
  const start = useStart();
  const { loaded: totalsLoaded } = useStore(startingTotalsStore);
  const filingError = useStoreSelect(filingStore, (s) => s.error);
  const unread = useUnread();
  const weekUnread = unread.log || (acgme && !!filingError);
  // U3.8 (S-084): the stat lines wait for the stores they read, so they never show a false zero or ask for a
  // residency start that is saved but not read yet.
  const prefsLoaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const paceLoaded = prefsLoaded && older.loaded && totalsLoaded && loaded;
  const prefs = {
    residencyStart: usePreference("residencyStart"),
    residencyYears: usePreference("residencyYears"),
  };
  const today = useLocalDay();
  const [open, setOpen] = React.useState(false);
  const residency: Residency | null = prefs.residencyStart
    ? {
        start: prefs.residencyStart,
        years: prefs.residencyYears === "4" ? 4 : 3,
      }
    : null;
  // S-392: of ACGME's own numbers, so a higher target of the resident's does not take a minimum off the ring.
  const pace =
    acgme && residency && !unread.pace
      ? paceSummary(
          paceRows(
            deriveRequirements(older.data, counting, paceStart(residency), start),
            residency,
            today,
          ),
        )
      : null;
  return (
    <View style={{ gap: 12 }}>
      {view.more.length ? (
        <>
          <Button
            subtle
            title={moreLabel(view.more)}
            expanded={open}
            onPress={() => setOpen(!open)}
          />
          {open ? view.more.map((c) => card(c, "compact")) : null}
        </>
      ) : null}
      <NotMineUndo pinned />
      <LogTodayButton min={2} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {acgme ? (
          <StatCard
            hint="Opens Log: progress against the ACGME minimums."
            onPress={() => router.push("/(tabs)/log")}
          >
            {/* S-044: the same title, value, caption roles as This week beside it. */}
            <Txt bold role="secondary">
              Pace
            </Txt>
            {/* U3.8 fix: the ring and its percent wait for the case log too, so a slow read never shows 0%. */}
            {pace?.total && paceLoaded ? (
              <ChartRow>
                <PaceRing percent={pace.percent} />
                <ChartValue large>{`${pace.percent}%`}</ChartValue>
              </ChartRow>
            ) : null}
            {/* C2.R (S-863 item 20): with no residency start the ring is drawn empty, with no number, as the week's bars are. */}
            {paceLoaded && !pace && !unread.pace ? (
              <ChartRow>
                <PaceRing percent={0} />
              </ChartRow>
            ) : null}
            {paceLoaded ? (
              <Txt muted role="secondary">
                {unread.pace ? NOT_COUNTED : pace ? paceWords(pace) : "Set your residency start"}
              </Txt>
            ) : (
              <SizedSkeleton
                words={
                  residency ? "of minimums on pace" : "Set your residency start"
                }
                label="Loading pace"
              />
            )}
            {pace && paceLoaded && unread.short ? <Txt muted role="secondary">{unread.short}</Txt> : null}
          </StatCard>
        ) : null}
        <StatCard
          hint="Opens Weekly review."
          onPress={() => router.push("/weekly-review")}
        >
          <Txt bold role="secondary">
            This week
          </Txt>
          {weekUnread ? null : (
            <ChartRow>
              <WeekBars days={view.week.days} />
            </ChartRow>
          )}
          {loaded && filingLoaded ? (
            <Txt muted role="secondary">
              {weekUnread
                ? NOT_COUNTED
                : acgme
                  ? `${view.week.logged} logged · ${view.week.filed} filed`
                  : `${view.week.logged} logged`}
            </Txt>
          ) : (
            <SizedSkeleton
              words={acgme ? "\u2007 logged · \u2007 filed" : "\u2007 logged"}
              label="Loading this week"
            />
          )}
          {!weekUnread && unread.short ? <Txt muted role="secondary">{unread.short}</Txt> : null}
        </StatCard>
      </View>
    </View>
  );
}

/** S-121: the largest text a full-width button's title takes with every word whole ("Preferences," is wider than it). */
const useWholeWords = () => {
  const width = usePageWidth() - 40;
  return (title: string) => wordFitCap([title], width, typeScale.body.size, CHIP_INSET);
};

/**
 * W-09: Repeat last, under the next case (S-006 keeps it on Today below the cases: tap to check the copy, press and
 * hold to log it at once).
 */
function RepeatLast() {
  const wholeWords = useWholeWords();
  const router = useRouter();
  const { data: log } = useStore(acgmeCaseStore);
  // S-376: Repeat last copies, and names, only the answers the last case was given; the open questions are on its page.
  const { given } = useGivenLog();
  // S-174 (D-13, ADR-001): Undo is offered only while the held copy is still in the log and unsent, as on the Log tab's
  // receipt; a copy filed in the meantime, or a filing store still loading or unreadable, offers none.
  const filing = useStore(filingStore);
  const countLine = useCountLine();
  const last = mostRecent(given);
  const [held, setHeld] = React.useState<{ id: string; text: string }>();
  const heldCase = held ? log.find((c) => c.caseId === held.id) : undefined;
  // W-09: a hold logs a complete copy at once; an incomplete one opens the confirm card instead.
  const holdRepeat = async () => {
    const copy = yearByDate(quickRepeat(given, localDate()), homeResidency());
    if (!copy) {
      router.push({ pathname: "/(tabs)/log", params: { repeat: "last" } });
      return;
    }
    let before: typeof log = [];
    try {
      await acgmeCaseStore.update((v) => {
        before = v;
        return [...v, copy];
      });
    } catch {
      // Y-07a, Y-07b: a hold that could not be saved is felt, and Today's storage notice (above this card) says so;
      // before, nothing happened at all.
      feel("saveFailed");
      return;
    }
    feel("caseSaved");
    setHeld({
      id: copy.caseId,
      // S-007: the counts this hold moved, as on the Quick Log.
      text: withCount(
        `Logged ${copy.caseId} · ${summary(copy)}.`,
        countLine(before, [...before, copy]),
      ),
    });
  };
  const undoHeld = async (id: string) => {
    // S-174: read the stores as they are now, not as this render saw them; a case that went to ACGME is never removed.
    const now = acgmeCaseStore.snapshot().data;
    const c = now.find((x) => x.caseId === id);
    if (!c || !receiptUndo([c], now, filingStore.snapshot())) return;
    try {
      await acgmeCaseStore.update((v) => v.filter((c) => c.caseId !== id));
    } catch {
      // Y-07a: the undo haptic played and the notice cleared even when the undo was not saved; now the logged notice
      // stays and the storage notice says the undo was not saved.
      feel("saveFailed");
      return;
    }
    feel("caseUndone");
    setHeld(undefined);
  };
  if (!held && !last) return null;
  // U2.6 fix: the button shows the procedure name only; the spoken label keeps the whole summary of what it copies.
  const repeat = last ? repeatLabels(last, summary(last)) : undefined;
  return (
    <View style={{ gap: 12 }}>
      {held ? (
        <>
          <Notice appear>{held.text}</Notice>
          {heldCase && receiptUndo([heldCase], log, filing) ? (
            <Button subtle title="Undo" onPress={() => void undoHeld(held.id)} />
          ) : null}
        </>
      ) : null}
      {repeat ? (
        <Button
          subtle
          title={repeat.title}
          label={repeat.label}
          textMaxScale={wholeWords(repeat.title)}
          hint="Tap to check the copy before saving; press and hold to log it now."
          onPress={() =>
            router.push({
              pathname: "/(tabs)/log",
              params: { repeat: "last" },
            })
          }
          onLongPress={() => void holdRepeat()}
        />
      ) : null}
    </View>
  );
}

/**
 * S-041, D-74: Today's one Crisis chip (the list of crisis scenarios), on the first screen under Repeat last. It sits
 * outside the lock, so it shows while locked too (crisis is never behind the lock, B-14).
 * S-934: as wide as the capture bar, Repeat last and the cards it stands between, so its two sides are theirs and its word is in
 * the middle of the page. In a row of its own it was as wide as its word, at the left.
 */
function TodayTools() {
  return (
    <View>
      <CrisisChip />
    </View>
  );
}

/**
 * S-055 (owner feedback run 137): saved favorites at the foot of Today, below the first screen, for quick reference in
 * the room. At most six, as compact chips named by their titles; "All favorites (n)" opens the rest in Library. Only
 * while unlocked, since they are the resident's own. U2.6 keeps them here; only the Crisis chip moved up (TodayTools).
 */
function TodayFavorites() {
  const router = useRouter();
  const { locked } = useLock();
  const p = { favorites: usePreference("favorites") };
  const { shown, more } = todayFavorites(p.favorites, catalog);
  const favorites = locked ? [] : shown;
  if (!favorites.length) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {favorites.map((e) => (
        <CrisisWay key={e.id} to={entryRoute(e)}>
          <Button subtle title={e.title} onPress={() => router.push(entryRoute(e))} />
        </CrisisWay>
      ))}
      {more ? (
        <Button
          subtle
          title={`All favorites (${shown.length + more})`}
          hint="Opens Library, where every saved favorite is listed."
          onPress={() => router.push("/(tabs)/library")}
        />
      ) : null}
    </View>
  );
}

/** W-13: asked once; the answer only changes what comes first and the library's default depth.
 * U3.7 fix pass 2 (native feel, rule 2): a section, not a card holding bordered buttons. The question and a plain Skip
 * text button head it; the four answers are one grouped list (RowGroup: one surface, hairlines between rows), each row
 * a left-aligned title with what comes first as its lighter second line, and a chevron.
 */
function UseQuestion() {
  const choose = (use: UseMode) =>
    void preferencesStore.update((v) => chooseUse(v, use));
  return (
    <View style={{ gap: 8 }}>
      {/* Z-02e: Skip sits beside the question, so at 375×667 every choice and Skip clear the tab bar. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Txt role="cardTitle">
            How will you use Gas?
          </Txt>
        </View>
        <Button
          plain
          title="Skip"
          hint="Keeps the current order and default view."
          onPress={() =>
            void preferencesStore.update((v) => ({ ...v, use: "power" }))
          }
        />
      </View>
      <Txt muted role="body">
        Only the order changes; nothing is hidden. Preferences changes it later.
      </Txt>
      <RowGroup>
        {USE_MODES.map((m) => (
          <Row
            key={m.id}
            title={m.label}
            detail={m.firsts}
            onPress={() => choose(m.id)}
          />
        ))}
      </RowGroup>
    </View>
  );
}

function SearchBar() {
  const router = useRouter();
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // C2.2: the same well as Library's field, which it opens; a 12 pt corner once its words wrap.
  const well = useSearchWell();
  const capsule = useCapsule({ line: typeScale.callout.line * fontScale, floor: well.height, padding: 2 * 16 + 2 });
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityHint="Search the whole library"
      onLayout={capsule.onBox}
      // U4.4 (S-088): Library puts the cursor in its search field, so the next thing typed is the search.
      onPress={() => router.push({ pathname: "/(tabs)/library", params: { focus: "1" } })}
      style={{
        ...well.box,
        minHeight: well.height,
        borderRadius: capsule.corner,
        paddingVertical: 16,
      }}
    >
      <Icon name="search" scale={fontScale} />
      <View style={{ flex: 1 }} onLayout={capsule.onText}>
        <Txt muted>Search drugs, tools, labs…</Txt>
      </View>
      <Icon name="chevron-right" color={t.muted} />
    </PressableScale>
  );
}

/**
 * S-006 (packet 006): Today answers "what is next for me?". The tagline, template shortcuts, the preparation-session
 * card, the tile grid, favorites and recents left Today; each stays within two taps (Log, Plan, OR, Library), listed in
 * the S-006 ledger row. S-055 (owner feedback run 137) brings saved favorites back as a strip at the foot, below the
 * first screen. U2.6 moves the Crisis chip (D-74) up into the first screen, under Repeat last; the favorites stay at
 * the foot.
 */
export default function Home() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("today-home");
  useLaunchMark();
  const wholeWords = useWholeWords();
  const router = useRouter();
  // S-145: at the accessibility text sizes the unlocked chip moves under the capture bar (TodayNext); while locked it
  // keeps its row here, outside the lock (B-14). One chip either way (D-74, content/crisisOrder.ts).
  const { fontScale } = useWindowDimensions();
  const { locked } = useLock();
  // U1.4 (S-074): only what Today's cards and order depend on, so recording a recent page does not re-render Today.
  const p = {
    use: usePreference("use"),
    demoSeen: usePreference("demoSeen"),
    trainingAsked: usePreference("trainingAsked"),
    residencyStart: usePreference("residencyStart"),
  };
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  // Unreadable, not only a refused recovery (S-728).
  const error = useStoreSelect(preferencesStore, (s) => !!s.error) && !preferencesStore.sound;
  const cases = useStore(caseStore);
  const workspace = useStore(workspaceStore);
  const logged = useStore(acgmeCaseStore);
  const today = useLocalDay();
  // Z-02e: the same test WelcomeDemo uses, so exactly one first-run card shows; nothing until every store has loaded.
  const storesLoaded =
    loaded && cases.loaded && workspace.loaded && logged.loaded;
  const welcomeShowing =
    storesLoaded &&
    showWelcomeDemo(p, {
      cases: workspace.data.length,
      logged: logged.data.length + cases.data.length,
    });
  // U3.7 (S-083): while the first-run sheet asks, the use question waits behind it (one first-run question at a time).
  const firstRunShowing = storesLoaded && showFirstRunSheet(p, logged.data);
  // W-13 (U2.6b fix 4): a Learner's Today opens on Library search ("Library search first", USE_MODES), above the
  // first-screen block; every other mode keeps search after the cases. The order still comes from todayOrder.
  const searchFirst = todayOrder(p.use)[0] === "search";
  return (
    <NumeralFace>
    <Screen title={dayTitle(today)}>
      {/* K-35: the connected calendar's line for today, under the date; the resident's own record, so behind the lock. */}
      <Private fallback={null}>
        <TodayDayLine />
      </Private>
      {/* S-502: it can name a case by its label. */}
      <Private fallback={null}>
        <StoreHealth />
      </Private>
      <Private fallback={null}>
        <SiriInboxBanner />
      </Private>
      {/* U2.6 (S-006): the first screen at 375×667 is capture, the next case, the filing pill, Repeat last and the
          Crisis chip; the first-run cards, the other cases, the stat cards, search and the favorites follow. A Learner's
          search comes first of all (W-13). */}
      {searchFirst ? <SearchBar /> : null}
      <Private>
        <TodayNext />
      </Private>
      <Private fallback={null}>
        <RepeatLast />
      </Private>
      {todayCrisisSlot(fontScale, locked) === "tools" ? <TodayTools /> : null}
      {/* S-010 (03 §6 rule 1): on a clean phone, the product working comes first. */}
      <WelcomeDemo />
      {/* S-790: an answer that is saved and could not be read is not asked for again. */}
      {storesLoaded && !error && showUseQuestion(p, welcomeShowing) && !firstRunShowing ? (
        <UseQuestion />
      ) : null}
      {/* U3.7 (S-083): after the sample's count line, one card offers the sheet that asks what the first real case
          needs; the Today training card waits behind it (one first-run card at a time). */}
      <FirstRunSheet />
      {/* S-173 (B-14b): it hides itself while locked. */}
      {loaded && !error && showTrainingQuestion(p) && !firstRunShowing ? (
        <TrainingQuestion />
      ) : null}
      {todayOrder(p.use).map((section) =>
        section === "cases" ? (
          <Private key="cases" fallback={null}>
            <TodayMore />
          </Private>
        ) : searchFirst ? null : (
          <SearchBar key="search" />
        ),
      )}
      {/* S-055: the saved favorites stay at the foot, below the first screen. */}
      <TodayFavorites />
      {/* S-728: StoreHealth says it above, but not while Gas is locked. */}
      {locked ? (
        <>
          <StoreUnread store={preferencesStore} />
          <StoreUnread store={caseStore} />
        </>
      ) : null}
      {/* C2.2 (design critic): a settings link, not an action: no fill, so it is not a second teal bar under Repeat last. */}
      <Button
        title="Preferences, backups & about"
        plain
        textMaxScale={wholeWords("Preferences,")}
        onPress={() => router.push("/about")}
      />
    </Screen>
    </NumeralFace>
  );
}
