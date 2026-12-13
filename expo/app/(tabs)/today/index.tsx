import React from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "expo-router";
import {
  Search,
  ChevronRight,
  ShieldAlert,
} from "../../../components/ui/icons";
import {
  Screen,
  Txt,
  Card,
  Heading,
  Button,
  Notice,
  useTheme,
} from "../../../components/ui";
import {
  Grid,
  Tile,
  Progress,
  Badge,
  EmptyState,
} from "../../../components/ui/clinical";
import {
  acgmeCaseStore,
  caseStore,
  checklistStore,
  preferencesStore,
  filingStore,
  rotationStore,
  templateStore,
  useStore,
  workspaceStore,
} from "../../../services/data";
import { deriveRequirements } from "../../../content/cases";
import { checklistProgress } from "../../../content/preparation";
import { catalog } from "../../../content/catalog";
import { EntryRow } from "../../../features/Discovery";
import { SiriInboxBanner } from "../../../features/SiriInbox";
import { StoreHealth } from "../../../features/StoreHealth";
import {
  loggedThisWeek,
  toFinish,
  upcoming,
} from "../../../content/todayCases";
import {
  canSave,
  mostRecent,
  starterTemplates,
  todayTemplates,
} from "../../../content/acgme/quickLog";
import { rotationOn, templatesForService } from "../../../content/rotations";
import type { AcgmeCase } from "../../../content/acgme/caseModel";
import { readyToFile, needsReview } from "../../../content/acgme/batch";
import { useFilingReviews } from "../../../features/filing/useFilingReviews";
import { repeatOnHold, undoQuickSave } from "../../../services/quickActions";
import { feel } from "../../../services/haptics";
import { useLocalDay } from "../../../services/useServiceDay";
import { localDate, summary } from "../../../features/QuickLog";
import { LogTodayButton } from "../../../features/CaseWorkspace";
import { ReadyToFileCard } from "../../../features/FilingReminder";
import { TrainingQuestion } from "../../../features/TrainingSetup";
import { logView, showTrainingQuestion } from "../../../content/onboarding";
import { Private } from "../../../features/AppLock";
import {
  casesOrder,
  chooseUse,
  todayOrder,
  USE_MODES,
  type UseMode,
} from "../../../content/useModes";

/**
 * W-09 (first part): the resident's cases at the top of Today — log or repeat the last case in one tap, start a case,
 * today's and tomorrow's cases with checklist progress, and "To finish" with the owed fields named.
 */
function YourCases({ use }: { use?: UseMode }) {
  const router = useRouter();
  const { data: log, loaded } = useStore(acgmeCaseStore);
  const { data: work } = useStore(workspaceStore);
  const today = useLocalDay();
  const last = mostRecent(log);
  const next = upcoming(work, today);
  const receipts = useStore(filingStore);
  const filing = receipts.data;
  const { data: prefs } = useStore(preferencesStore);
  const finish = logView(prefs.role).acgme
    ? toFinish(work, log, filing).slice(0, 5)
    : [];
  const week = loggedThisWeek(log, today);
  const { data: own } = useStore(templateStore);
  const rotation = rotationOn(useStore(rotationStore).data, today);
  const shortcuts = last
    ? todayTemplates(
        own,
        starterTemplates,
        rotation ? templatesForService[rotation.service] : [],
        2,
      )
    : [];
  const [held, setHeld] = React.useState<AcgmeCase>();
  const reviews = useFilingReviews();
  const writing = React.useRef(false);
  const receipt = held && log.includes(held) ? held : undefined;
  const canUndo =
    receipt &&
    reviews &&
    receipts.loaded &&
    !receipts.error &&
    readyToFile([receipt], filing, reviews).length === 1;
  const checkCopy = () =>
    router.push({ pathname: "/(tabs)/log", params: { repeat: "last" } });
  const holdRepeat = async () => {
    if (writing.current || !last) return;
    if (!reviews || needsReview(last, reviews) || !canSave(last))
      return checkCopy();
    writing.current = true;
    try {
      const copy = await repeatOnHold(
        acgmeCaseStore,
        workspaceStore,
        last,
        localDate(),
      );
      // The source changed while the write was queued. Never open
      // another screen over Crisis or repeat a different case.
      if (!copy) return;
      feel("caseSaved");
      setHeld(copy);
    } catch {
      feel("saveFailed");
    } finally {
      writing.current = false;
    }
  };
  const undoHeld = async (selected: AcgmeCase) => {
    if (writing.current) return;
    writing.current = true;
    try {
      if (
        await undoQuickSave(
          acgmeCaseStore,
          workspaceStore,
          filingStore,
          selected,
        )
      )
        feel("caseUndone");
      setHeld(undefined);
    } catch {
      feel("saveFailed");
    } finally {
      writing.current = false;
    }
  };
  return (
    <Card tone="green">
      <Txt bold size={20}>
        {loaded ? `${week} logged this week` : "Loading your cases…"}
      </Txt>
      {casesOrder(use).map((g) =>
        g === "log" ? (
          <React.Fragment key="log">
            <Button
              subtle={g !== casesOrder(use)[0]}
              title="Log a case"
              onPress={() => router.push("/(tabs)/log")}
            />
            <Button
              subtle
              title={`Weekly review · ${week} this week`}
              onPress={() => router.push("/weekly-review")}
            />
            {last ? (
              <Button
                subtle
                title={`Repeat last · ${summary(last)}`}
                hint="Tap to review a copy. Hold to log it now if all details are confirmed."
                onPress={checkCopy}
                onLongPress={() => void holdRepeat()}
              />
            ) : null}
            {/* Y-04a: a routine case in 2 taps from Today (IA §4): the shortcut drafts it, Save case is tap 2. Shown
                once a case is logged, so site and attending are already known. */}
            {shortcuts.length > 0 && (
              // Two side by side keep the card one row taller, so Start a case stays above the fold on an SE.
              <View style={{ flexDirection: "row", gap: 8 }}>
                {shortcuts.map((t) => (
                  <View key={t.id} style={{ flex: 1 }}>
                    <Button
                      subtle
                      fill
                      title={`Log ${t.title}`}
                      hint="Opens the case ready to check; Save case logs it."
                      onPress={() =>
                        router.push({
                          pathname: "/(tabs)/log",
                          params: { template: t.id },
                        })
                      }
                    />
                  </View>
                ))}
              </View>
            )}
            {receipt ? (
              <>
                <Notice
                  appear
                >{`Logged ${receipt.caseId} · ${summary(receipt)}`}</Notice>
                {canUndo && (
                  <Button
                    subtle
                    title="Undo"
                    onPress={() => void undoHeld(receipt)}
                  />
                )}
              </>
            ) : null}
          </React.Fragment>
        ) : (
          <React.Fragment key="plan">
            <Button
              subtle={g !== casesOrder(use)[0]}
              title="Start a case (plan, checklist, log)"
              onPress={() => router.push("/case/new")}
            />
            {next.map((c) => (
              <Button
                key={c.id}
                subtle
                title={`${c.date === today ? "Today" : "Tomorrow"} · ${c.title}${c.total ? ` · ${c.done}/${c.total} checked` : ""}`}
                onPress={() => router.push(`/case/${c.id}`)}
              />
            ))}
          </React.Fragment>
        ),
      )}
      <LogTodayButton min={2} />
      {finish.length ? (
        <>
          <Txt bold>To finish</Txt>
          {finish.map((f) => (
            <Button
              key={`${f.kind}-${f.id}`}
              subtle
              title={`${f.title} · ${f.owed.join(", ").toLowerCase()} still owed`}
              onPress={() =>
                router.push(f.kind === "case" ? `/case/${f.id}` : "/(tabs)/log")
              }
            />
          ))}
        </>
      ) : null}
    </Card>
  );
}
/** W-13: asked once; the answer only changes what comes first and the library's default depth. */
function UseQuestion() {
  const choose = (use: UseMode) =>
    void preferencesStore.update((v) => chooseUse(v, use));
  return (
    <Card tone="blue">
      <Txt bold size={17}>
        How will you use Gas?
      </Txt>
      <Txt muted size={15}>
        This only changes what comes first. Everything stays one tap away, and
        Preferences changes it later.
      </Txt>
      {USE_MODES.map((m) => (
        <Button
          key={m.id}
          subtle
          title={`${m.label} · ${m.firsts}`}
          onPress={() => choose(m.id)}
        />
      ))}
      <Button
        subtle
        title="Skip"
        hint="Keeps the current order and default view."
        onPress={() =>
          void preferencesStore.update((v) => ({ ...v, use: "power" }))
        }
      />
    </Card>
  );
}

export default function Home() {
  const router = useRouter(),
    t = useTheme();
  const { data: p, error, loaded } = useStore(preferencesStore),
    cases = useStore(caseStore),
    acgmeCases = useStore(acgmeCaseStore),
    setup = useStore(checklistStore);
  const progress = checklistProgress(setup.data);
  const gaps = deriveRequirements(cases.data, acgmeCases.data)
    .filter((r) => r.completed < r.minimum)
    .slice(0, 3);
  return (
    <Screen
      title="Your day, prepared."
      // Y-03f: the tagline introduces Gas on a clean phone; once the first question is answered it would only push
      // the cases card down on every visit.
      subtitle={
        loaded && !p.use
          ? "Anesthesia reference, thoughtfully within reach."
          : undefined
      }
    >
      <StoreHealth />
      <Private fallback={null}>
        <SiriInboxBanner />
        <ReadyToFileCard />
      </Private>
      {loaded && !p.use ? <UseQuestion /> : null}
      {loaded && showTrainingQuestion(p) ? <TrainingQuestion /> : null}
      {todayOrder(p.use).map((section) =>
        section === "cases" ? (
          <Private key="cases">
            <YourCases use={p.use} />
          </Private>
        ) : (
          <Pressable
            key="search"
            accessibilityRole="button"
            accessibilityLabel="Search the whole library"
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
        ),
      )}
      <View
        style={{
          padding: 20,
          gap: 16,
          borderRadius: 22,
          backgroundColor: t.hero,
        }}
      >
        <Text
          style={{
            color: t.heroMuted,
            fontWeight: "700",
            fontSize: 12,
            letterSpacing: 2,
          }}
        >
          PREPARATION SESSION
        </Text>
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <View style={{ flex: 1, minWidth: 170, gap: 8 }}>
            <Text
              style={{
                color: t.onHero,
                fontWeight: "700",
                fontSize: 22,
                lineHeight: 28,
              }}
            >
              {!setup.loaded
                ? "Loading your checklist…"
                : setup.error
                  ? "Checklist needs recovery"
                  : progress.stale
                    ? "A fresh start for today"
                    : progress.done === progress.total
                      ? "Your checks are complete"
                      : "Make room for a good start"}
            </Text>
            <Text style={{ color: t.heroMuted, fontSize: 15, lineHeight: 22 }}>
              {setup.loaded && !setup.error
                ? `${progress.done} of ${progress.total} checks · ${new Date(setup.data.startedAt).toLocaleDateString()}`
                : "Stored locally on this device"}
            </Text>
          </View>
          <Button
            title={progress.stale ? "Review session" : "Open checklist"}
            onPress={() => router.push("/preflight")}
          />
        </View>
        <Text style={{ color: t.heroMuted, fontSize: 12, lineHeight: 17 }}>
          Checklist completion records your checks; it does not certify
          readiness.
        </Text>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Badge label="BUNDLED OFFLINE" tone="teal" />
      </View>
      {(error || cases.error || setup.error) && (
        <Notice error>{error || cases.error || setup.error}</Notice>
      )}
      <Heading>Go straight to what matters</Heading>
      <Grid>
        <Tile
          title="Pediatric setup"
          subtitle="Age-aware preparation"
          icon="baby"
          tone="blue"
          onPress={() => router.push("/appstore/pediatric")}
        />
        <Tile
          title="Airway"
          subtitle="Observations & OSA"
          icon="airway"
          tone="amber"
          onPress={() => router.push("/airway-assessment")}
        />
        <Tile
          title="Tools"
          subtitle="Transparent arithmetic"
          icon="calculator"
          tone="purple"
          onPress={() => router.push("/(tabs)/or/tools")}
        />
        <Tile
          title="Drug library"
          subtitle="Classes, context & sources"
          icon="pill"
          tone="teal"
          onPress={() =>
            router.push({
              pathname: "/(tabs)/library",
              params: { kind: "drug" },
            })
          }
        />
        <Tile
          title="Labs & ABG"
          subtitle="A stepwise perspective"
          icon="lab"
          tone="blue"
          onPress={() => router.push("/library/labs")}
        />
        <Tile
          title="Detailed log"
          subtitle="Month, techniques and credits"
          icon="progress"
          tone="green"
          onPress={() => router.push("/new-case")}
        />
      </Grid>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open crisis references"
        onPress={() => router.push("/(tabs)/or")}
        style={({ pressed }) => ({
          backgroundColor: t.tones.rose.fill,
          borderColor: t.tones.rose.line,
          borderWidth: 1,
          padding: 16,
          borderRadius: 22,
          flexDirection: "row",
          alignItems: "center",
          gap: 16,
          opacity: pressed ? 0.75 : 1,
        })}
      >
        <ShieldAlert color={t.danger} size={27} />
        <View style={{ flex: 1 }}>
          <Txt bold size={20}>
            Crisis references
          </Txt>
          <Txt muted size={13}>
            Open at once · pick up where you left off
          </Txt>
        </View>
        <ChevronRight color={t.danger} size={20} />
      </Pressable>
      <Heading>
        {p.role === "resident"
          ? "Your resident workspace"
          : "Your case workspace"}
      </Heading>
      <Card tone="green">
        <Txt bold size={22}>
          {!cases.loaded
            ? "Loading records…"
            : cases.error
              ? "Records unavailable"
              : `${cases.data.length} cases logged`}
        </Txt>
        <Txt muted size={13}>
          Saved on this phone · for your own tracking
        </Txt>
        {cases.loaded &&
          !cases.error &&
          p.role === "resident" &&
          gaps.map((r, i) => (
            <Progress
              key={r.id}
              label={r.title}
              value={r.completed}
              total={r.minimum}
              tone={(["blue", "purple", "teal"] as const)[i]}
            />
          ))}
        <Button
          title="Case history & requirements"
          subtle
          onPress={() => router.push("/(tabs)/log")}
        />
        <Txt muted size={12}>
          Program verification required. Counts overlap across experience
          categories and are not a competency score.
        </Txt>
      </Card>
      <Heading>Keep close</Heading>
      <Button
        title="My checklists (favourites, your own, import)"
        onPress={() => router.push("/my-checklists")}
      />
      {p.favorites.length ? (
        catalog
          .filter((e) => p.favorites.includes(e.id))
          .map((e) => <EntryRow entry={e} key={e.id} />)
      ) : loaded && !error ? (
        <EmptyState
          title="Your favorites belong here"
          detail="Save a reference from its detail page to reach it faster next time."
        />
      ) : null}
      {!!p.recents.length && <Heading>Recently opened</Heading>}
      {p.recents
        .slice(0, 4)
        .map((id) => catalog.find((e) => e.id === id))
        .filter((e) => !!e)
        .map((e) => (
          <EntryRow entry={e} key={e.id} />
        ))}
      <Button
        title="Explore procedure preparation"
        subtle
        onPress={() => router.push("/(tabs)/plan")}
      />
      <Button
        title="Preferences, backups & about"
        subtle
        onPress={() => router.push("/about")}
      />
    </Screen>
  );
}
