import React from "react";
import { View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import {
  Search,
  ChevronRight,
  NotebookPen,
} from "../../../components/ui/icons";
import {
  Screen,
  Txt,
  Card,
  Button,
  Notice,
  useTheme,
} from "../../../components/ui";
import { CaseCard } from "../../../components/flow";
import {
  acgmeCaseStore,
  caseStore,
  filingStore,
  preferencesStore,
  targetStore,
  usePreference,
  useStore,
  useStoreSelect,
  workspaceStore,
} from "../../../services/data";
import { deriveRequirements } from "../../../content/cases";
import { applyTargets } from "../../../content/acgme/targets";
import { paceRows, type Residency } from "../../../content/acgme/pace";
import { SiriInboxBanner } from "../../../features/SiriInbox";
import { StoreHealth } from "../../../features/StoreHealth";
import { mostRecent, quickRepeat } from "../../../content/acgme/quickLog";
import { feel } from "../../../services/haptics";
import { useLocalDay } from "../../../services/useServiceDay";
import { localDate, summary } from "../../../features/QuickLog";
import { LogTodayButton } from "../../../features/log/LogTodayButton";
import { FilingStrip } from "../../../features/FilingReminder";
import { TrainingQuestion } from "../../../features/TrainingSetup";
import { WelcomeDemo } from "../../../features/welcome/WelcomeDemo";
import { TodayDayLine } from "../../../features/schedule/DayLines";
import {
  logView,
  showTrainingQuestion,
  showUseQuestion,
} from "../../../content/onboarding";
import { showWelcomeDemo } from "../../../content/welcomeDemo";
import { Private, useLock } from "../../../features/AppLock";
import { CrisisChip } from "../../../features/CrisisChip";
import {
  chooseUse,
  todayOrder,
  USE_MODES,
  type UseMode,
} from "../../../content/useModes";
import {
  moreLabel,
  paceSummary,
  todayFavorites,
  todayView,
  type TodayCase,
} from "../../../features/today/todayView";
import { catalog } from "../../../content/catalog";
import { entryRoute } from "../../../features/Discovery";
import { DICTATION_ENABLED } from "../../../content/dictation";
import { useCountLine, withCount } from "../../../features/log/useCountLine";
import { crashProbe } from "../../../features/dev/crashProbe";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
/** "Sun 13 Dec" from a local YYYY-MM-DD, the same on every phone language (04 §6.1: the date is the title). */
function dayTitle(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/**
 * S-006 (04 §6.1): the capture bar is Today's one primary action. It opens the Capture sheet (S-003), the only way a
 * case is started. It looks like a field, not a filled button, so it reads as "type here".
 */
function CaptureBar() {
  const router = useRouter();
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={
        // D-82: no dictation in 2.0.
        DICTATION_ENABLED
          ? "Opens Capture: paste a note or board, type a few words, or dictate."
          : "Opens Capture: paste a note or board, or type a few words."
      }
      onPress={() => router.push("/capture")}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 56,
        paddingHorizontal: 16,
        borderWidth: 1.5,
        borderColor: t.accent,
        borderRadius: 12,
        backgroundColor: t.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <NotebookPen color={t.accent} size={22} />
      <View style={{ flex: 1 }}>
        <Txt bold>Paste, type or say a case</Txt>
      </View>
    </Pressable>
  );
}

function WeekBars({ days }: { days: { letter: string; logged: number }[] }) {
  const t = useTheme();
  const most = Math.max(1, ...days.map((d) => d.logged));
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={{
        flexDirection: "row",
        alignItems: "flex-end",
        gap: 4,
        height: 28,
      }}
    >
      {days.map((d, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: Math.max(3, Math.round((d.logged / most) * 28)),
            backgroundColor: d.logged ? t.accent : t.line,
          }}
        />
      ))}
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
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 48,
        gap: 4,
        padding: 12,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: t.line,
        backgroundColor: t.surface,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}

/**
 * S-006: what is next. The capture bar, the next case as the hero (or one line pointing at the capture bar), the rest
 * folded behind one row, the end-of-day batch log (D-55), the filing strip, then pace and this week's bars.
 */
function YourCases() {
  const router = useRouter();
  const { data: log, loaded, error: logError } = useStore(acgmeCaseStore);
  const {
    data: work,
    loaded: workLoaded,
    error: workError,
  } = useStore(workspaceStore);
  const { data: filing } = useStore(filingStore);
  // U1.4 (S-074): the fields it reads, so recording a recent page does not re-render the cases.
  const prefs = {
    role: usePreference("role"),
    residencyStart: usePreference("residencyStart"),
    residencyYears: usePreference("residencyYears"),
  };
  const older = useStore(caseStore);
  const { data: targets } = useStore(targetStore);
  const today = useLocalDay();
  const acgme = logView(prefs.role).acgme;
  const view = todayView({ work, log, filing, today, acgme });
  const [open, setOpen] = React.useState(false);
  const residency: Residency | null = prefs.residencyStart
    ? {
        start: prefs.residencyStart,
        years: prefs.residencyYears === "4" ? 4 : 3,
      }
    : null;
  const pace =
    acgme && residency
      ? paceSummary(
          paceRows(
            applyTargets(deriveRequirements(older.data, log), targets),
            residency,
            today,
          ),
        )
      : null;
  const card = (c: TodayCase, size: "hero" | "compact") => (
    <CaseCard
      key={c.key}
      size={size}
      title={c.title}
      when={c.when}
      facts={c.facts}
      done={c.done}
      total={c.total}
      stage={c.stage}
      owed={c.owed}
      next={c.next}
      onPress={() => router.push(c.href as never)}
    />
  );
  return (
    <View style={{ gap: 12 }}>
      <CaptureBar />
      {/* B-20d: a store that cannot be read is named by the storage notice above; never "no case". */}
      {!loaded || !workLoaded ? (
        <Txt muted>Loading your cases…</Txt>
      ) : view.hero ? (
        <>
          <Txt muted bold size={13}>
            Next
          </Txt>
          {card(view.hero, "hero")}
        </>
      ) : workLoaded && !workError && !logError ? (
        <Txt muted>No case yet. Paste tomorrow&apos;s note above.</Txt>
      ) : null}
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
      <LogTodayButton min={2} />
      <FilingStrip />
      <View style={{ flexDirection: "row", gap: 8 }}>
        {acgme ? (
          <StatCard
            hint="Opens Log: progress against the ACGME minimums."
            onPress={() => router.push("/(tabs)/log")}
          >
            {/* S-044: the same title, value, caption roles as This week beside it. */}
            <Txt bold size={13}>
              Pace
            </Txt>
            {pace ? (
              <Txt bold size={20}>
                {`${pace.percent}%`}
              </Txt>
            ) : null}
            <Txt muted size={13}>
              {pace ? "of minimums on pace" : "Set your residency start"}
            </Txt>
          </StatCard>
        ) : null}
        <StatCard
          hint="Opens Weekly review."
          onPress={() => router.push("/weekly-review")}
        >
          <Txt bold size={13}>
            This week
          </Txt>
          <WeekBars days={view.week.days} />
          <Txt muted size={13}>
            {acgme
              ? `${view.week.logged} logged · ${view.week.filed} filed`
              : `${view.week.logged} logged`}
          </Txt>
        </StatCard>
      </View>
    </View>
  );
}

/**
 * W-09: Repeat last, under the search bar (S-006 keeps it on Today below the cases: tap to check the copy, press and
 * hold to log it at once).
 */
function RepeatLast() {
  const router = useRouter();
  const { data: log } = useStore(acgmeCaseStore);
  const countLine = useCountLine();
  const last = mostRecent(log);
  const [held, setHeld] = React.useState<{ id: string; text: string }>();
  // W-09: a hold logs a complete copy at once; an incomplete one opens the confirm card instead.
  const holdRepeat = async () => {
    const copy = quickRepeat(log, localDate());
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
  return (
    <View style={{ gap: 12 }}>
      {held ? (
        <>
          <Notice appear>{held.text}</Notice>
          <Button subtle title="Undo" onPress={() => void undoHeld(held.id)} />
        </>
      ) : null}
      {last ? (
        <Button
          subtle
          title={`Repeat last · ${summary(last)}`}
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
 * S-055 (owner feedback run 137): saved favorites at the foot of Today, for quick reference in the room. At most six,
 * as compact chips named by their titles; the rest stay in Library's Favorites.
 * S-041, D-74: the row always opens with the Crisis chip (the list of crisis scenarios), shown while locked too; the
 * favorites follow it only while unlocked, since they are the resident's own.
 */
function TodayTools() {
  const router = useRouter();
  const { locked } = useLock();
  const p = { favorites: usePreference("favorites") };
  const { shown, more } = todayFavorites(p.favorites, catalog);
  const favorites = locked ? [] : shown;
  return (
    <View style={{ gap: 8 }}>
      <Txt muted bold size={13}>
        {favorites.length ? "Tools and favorites" : "Tools"}
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <CrisisChip />
        {favorites.map((e) => (
          <Button
            key={e.id}
            subtle
            title={e.title}
            onPress={() => router.push(entryRoute(e))}
          />
        ))}
        {favorites.length && more ? (
          <Button
            subtle
            title={`All favorites (${shown.length + more})`}
            hint="Opens Library, where every saved favorite is listed."
            onPress={() => router.push("/(tabs)/library")}
          />
        ) : null}
      </View>
    </View>
  );
}

/** W-13: asked once; the answer only changes what comes first and the library's default depth. */
function UseQuestion() {
  const choose = (use: UseMode) =>
    void preferencesStore.update((v) => chooseUse(v, use));
  return (
    <Card tone="blue">
      {/* Z-02e: Skip sits beside the question, so at 375×667 every choice and Skip clear the tab bar. */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Txt bold size={17}>
            How will you use Gas?
          </Txt>
        </View>
        <Button
          subtle
          title="Skip"
          hint="Keeps the current order and default view."
          onPress={() =>
            void preferencesStore.update((v) => ({ ...v, use: "power" }))
          }
        />
      </View>
      <Txt muted size={15}>
        Only the order changes; nothing is hidden. Preferences changes it later.
      </Txt>
      {USE_MODES.map((m) => (
        <Button
          key={m.id}
          subtle
          title={`${m.label} · ${m.firsts}`}
          onPress={() => choose(m.id)}
        />
      ))}
    </Card>
  );
}

function SearchBar() {
  const router = useRouter();
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Search the whole library"
      onPress={() => router.push("/(tabs)/library")}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderWidth: 1,
        borderColor: t.line,
        borderRadius: 12,
        padding: 16,
        backgroundColor: t.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Search color={t.muted} size={22} />
      <View style={{ flex: 1 }}>
        <Txt muted>Search drugs, tools, labs…</Txt>
      </View>
      <ChevronRight size={18} color={t.muted} />
    </Pressable>
  );
}

/**
 * S-006 (packet 006): Today answers "what is next for me?". The tagline, template shortcuts, the preparation-session
 * card, the tile grid, favorites and recents left Today; each stays within two taps (Log, Plan, OR, Library), listed in
 * the S-006 ledger row. S-055 (owner feedback run 137) brings saved favorites back as a strip at the foot, below the
 * first screen.
 */
export default function Home() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("today-home");
  const router = useRouter();
  // U1.4 (S-074): only what Today's cards and order depend on, so recording a recent page does not re-render Today.
  const p = {
    use: usePreference("use"),
    demoSeen: usePreference("demoSeen"),
    trainingAsked: usePreference("trainingAsked"),
    residencyStart: usePreference("residencyStart"),
  };
  const error = useStoreSelect(preferencesStore, (s) => s.error);
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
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
  return (
    <Screen title={dayTitle(today)}>
      {/* K-35: the connected calendar's line for today, under the date; the resident's own record, so behind the lock. */}
      <Private fallback={null}>
        <TodayDayLine />
      </Private>
      <StoreHealth />
      <Private fallback={null}>
        <SiriInboxBanner />
      </Private>
      {/* S-010 (03 §6 rule 1): on a clean phone, the product working comes first. */}
      <WelcomeDemo />
      {storesLoaded && showUseQuestion(p, welcomeShowing) ? (
        <UseQuestion />
      ) : null}
      {loaded && showTrainingQuestion(p) ? <TrainingQuestion /> : null}
      {todayOrder(p.use).map((section) =>
        section === "cases" ? (
          <Private key="cases">
            <YourCases />
          </Private>
        ) : (
          <SearchBar key="search" />
        ),
      )}
      <Private fallback={null}>
        <RepeatLast />
      </Private>
      <TodayTools />
      {(error || cases.error) && <Notice error>{error || cases.error}</Notice>}
      <Button
        title="Preferences, backups & about"
        subtle
        onPress={() => router.push("/about")}
      />
    </Screen>
  );
}
