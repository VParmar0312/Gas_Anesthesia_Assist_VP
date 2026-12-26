/**
 * S-007, S-095, S-096: Log's Progress. How many minimums are met, then every minimum with the deficits first, what fills
 * each, and the academic year by day. Private like the rest of the Log: it is drawn on the tab, under the app lock's cover.
 */
import React, { useCallback, useMemo, useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { Panel } from "../../components/ui/clinical";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { Appear, Card, CitationPanel, Heading, Notice, Row, RowGroup, Txt, usePageWidth, useTheme } from "../../components/ui";
import { rowFill } from "../../constants/theme";
import {
  academicYear,
  byStanding,
  elapsed,
  majorityShort,
  paceStart,
  type Residency,
  residencyLastDay,
} from "../../content/acgme/pace";
import { knownRotations, plannedLine, rotationLine } from "../../content/acgme/guidance";
import { independence } from "../../content/acgme/independence";
import { starterTemplates } from "../../content/acgme/quickLog";
import { joinsLine } from "../../content/acgme/startingTotals";
import { type PlacedRow, placedRows } from "../../content/acgme/targets";
import { caseYear } from "../../content/caseYear";
import {
  countedCases,
  deriveRequirements,
  intracerebralSplit,
  joiningCases,
  notCountedLine,
  notCountedYet,
} from "../../content/cases";
import { NOT_COUNTED, OLDER_NOT_COUNTED, TARGETS_UNREAD } from "../../content/storeHealth";
import { wordFitCap } from "../../content/toolLive";
import { workdaysLine, workdaysWithoutCase } from "../../content/workdays";
import {
  acgmeCaseStore,
  caseStore,
  preferencesStore,
  rotationStore,
  scheduleStore,
  startingTotalsStore,
  targetStore,
  templateStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { dateTitle } from "../../utils/dayTitle";
import HowCasesCount from "../HowCasesCount";
import { PaceRing } from "../today/TodayCharts";
import { ResidencyForm } from "../TrainingSetup";
import { CARD_SIDES, MinimumCard, type TargetDraft } from "./MinimumCard";
import { StartingTotalsEntry } from "./StartingTotalsSheet";
import { useProgressLog, useStart, useUnread } from "./useProgressLog";
import { YearInGas } from "./YearInGas";

const HEADING = "Experience progress & requirements";
/** The minimum's name in its bar. */
const TITLE_SIZE = 15;

export function ProgressView({
  target,
  onTarget,
  onStarter,
}: {
  target: TargetDraft;
  onTarget: (next: TargetDraft) => void;
  /** Opens a starter as a new case, on Cases. */
  onStarter: (id: string) => void;
}) {
  const { fontScale } = useWindowDimensions();
  const width = usePageWidth();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const today = useLocalDay();
  const { data, loaded } = useStore(caseStore);
  // S-343: with only the answers each case was given, so one that still owes a required answer is not counted yet.
  const acgmeCases = useProgressLog();
  // S-354: ACGME's own totals, if the resident typed them.
  const start = useStart();
  const { totals } = start;
  const { loaded: totalsLoaded } = useStore(startingTotalsStore);
  const { loaded: logLoaded } = useStore(acgmeCaseStore);
  const unread = useUnread();
  // D-18: the resident's own targets (never below the ACGME minimum) drive progress and pace.
  const { data: targets, loaded: targetsLoaded } = useStore(targetStore);
  const { data: prefs, error: prefsError } = useStore(preferencesStore);
  const { residencyStart, residencyYears } = prefs;
  // D-16: pace, forecast and this academic year's count for each minimum.
  const residency = useMemo<Residency | null>(
    () => (residencyStart ? { start: residencyStart, years: residencyYears === "4" ? 4 : 3 } : null),
    [residencyStart, residencyYears],
  );
  const rows = useMemo(
    () => placedRows(deriveRequirements(data, acgmeCases, residency ? paceStart(residency) : undefined, start), targets, residency, today),
    [data, acgmeCases, start, targets, residency, today],
  );
  // S-392: the panel counts ACGME's minimums; a row short of the resident's own target alone has a group of its own.
  const minimums = useMemo(() => byStanding(rows.map((r) => ({ status: r.atMinimum }))), [rows]);
  const at = useMemo(() => byStanding(rows), [rows]);
  const behind = at.short.filter((r) => !r.ownOnly);
  const own = at.short.filter((r) => r.ownOnly);
  // Behind is a word for pace: with no residency start the target is only not reached yet.
  const ownTitle = residency ? "Behind your own target" : "Not at your own target yet";
  // A met minimum with a higher target stands in a group below that the minimums' own counts leave out.
  const metOf = (of: PlacedRow[]) => of.filter((r) => r.atMinimum === "met").length;
  const [ownOnPace, ownUnsure] = [metOf(at.onPace), metOf(at.unsure)];
  // S-240: the header and the intracerebral line read the same cases as the bars.
  const which = useMemo(() => countedCases(data, acgmeCases), [data, acgmeCases]);
  const brain = useMemo(() => intracerebralSplit(which), [which]);
  const recorded = loaded && logLoaded && !unread.logs ? which.older.length + which.counted.length : null;
  const known = recorded !== null && targetsLoaded && totalsLoaded && !unread.minimums;
  const thisYear = useMemo(() => {
    const year = academicYear(today);
    return Object.fromEntries(
      deriveRequirements(
        data.filter((c) => c.month >= year.start.slice(0, 7) && c.month <= year.end.slice(0, 7)),
        acgmeCases.filter((c) => c.date >= year.start && c.date <= year.end),
      ).map((r) => [r.id, r.completed]),
    );
  }, [data, acgmeCases, today]);
  const year = useMemo(() => caseYear(data, acgmeCases, today), [data, acgmeCases, today]);
  // S-095: what Gas already knows is coming.
  const { data: pages } = useStore(workspaceStore);
  const { data: ownRotations } = useStore(rotationStore);
  const { data: schedule } = useStore(scheduleStore);
  const { data: ownTemplates } = useStore(templateStore);
  const rotations = useMemo(() => knownRotations(ownRotations, schedule.shifts), [ownRotations, schedule]);
  const templates = useMemo(() => [...[...ownTemplates].reverse(), ...starterTemplates], [ownTemplates]);
  const workdays = useMemo(
    () => workdaysLine(workdaysWithoutCase(schedule, ownRotations, acgmeCases, today, data)),
    [schedule, ownRotations, acgmeCases, today, data],
  );
  const gap = recorded === null || unread.short ? "" : workdays;
  // S-059 / S-172 fix: the note on what Progress counts, folded behind one chevron row.
  const [countsOpen, setCountsOpen] = useState(false);
  const [metOpen, setMetOpen] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const onOpen = useCallback((id: string) => setOpened((was) => (was === id ? null : id)), []);
  const joining = joiningCases(acgmeCases, start).length;
  const card = (r: PlacedRow) => (
    <MinimumCard
      key={r.id}
      row={r}
      yearCount={thisYear[r.id] ?? 0}
      today={today}
      // S-521: a long word ("Cardiopulmonary") stays whole at the largest text.
      titleScale={wordFitCap([r.title], width - CARD_SIDES, TITLE_SIZE)}
      large={large}
      target={target?.ruleId === r.ruleId ? target : null}
      onTarget={onTarget}
      planned={r.status === "met" ? "" : plannedLine(r.ruleId, pages, today, majorityShort(r), r.fromAcgme?.asOf)}
      rotation={r.status === "met" ? "" : rotationLine(r.ruleId, rotations, today)}
      templates={templates}
      open={opened === r.id}
      onOpen={onOpen}
      onStarter={onStarter}
    />
  );
  const group = (title: string, of: PlacedRow[]) =>
    of.length ? (
      <>
        <View accessibilityRole="header">
          <Txt role="cardTitle">{`${title} · ${of.length}`}</Txt>
        </View>
        {of.map(card)}
      </>
    ) : null;
  return (
    <>
      <Panel
        title={
          // S-172 critic (copy): one case reads "1 recorded case".
          recorded === 1
            ? `1 recorded case${totals ? " in Gas" : ""}`
            : `${recorded ?? "—"} recorded cases${totals ? " in Gas" : ""}`
        }
        subtitle="Personal experience · not an official program log"
        tone="slate"
        icon="progress"
      >
        {known ? (
          <View style={large ? { gap: 8 } : { flexDirection: "row", alignItems: "center", gap: 12 }}>
            <PaceRing percent={(minimums.met.length / rows.length) * 100} />
            <View style={{ ...(large ? null : rowFill), gap: 2 }}>
              <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 }}>
                <Txt role="numeral">{`${minimums.met.length} of ${rows.length}`}</Txt>
                <Txt>minimums met</Txt>
              </View>
              <Txt muted role="secondary">
                {[
                  minimums.short.length && `${minimums.short.length} ${residency ? "behind" : "not met yet"}`,
                  minimums.onPace.length && `${minimums.onPace.length} on pace`,
                  minimums.unsure.length && `${minimums.unsure.length} not known`,
                  own.length && `${own.length} ${ownTitle.toLowerCase()}`,
                  ownOnPace && `${ownOnPace} on pace for your own target`,
                  ownUnsure && `${ownUnsure} not known for your own target`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Txt>
            </View>
          </View>
        ) : null}
        {unread.short ? <Txt muted role="secondary">{unread.short}</Txt> : null}
        {/* The deficits' names on the first screen; the rows below are in the same order. */}
        {known && residency && behind.length ? (
          <Txt role="secondary">{`Furthest behind: ${behind.slice(0, 3).map((r) => r.title).join(", ")}.`}</Txt>
        ) : null}
        {/* K-36a: only with a connected calendar. */}
        {gap ? <Txt role="secondary">{gap}</Txt> : null}
        <Txt muted role="secondary">
          {totals
            ? "A minimum you gave an ACGME total starts from it. The others count your cases in Gas."
            : "Counts are Gas's own, not ACGME's."}
        </Txt>
      </Panel>
      {/* S-059 (owner feedback run 137): the standing notice folds behind one line; its words are unchanged.
          S-172 fix (native feel): the line is the chevron row Logged and Older log use (a fill, no +/− glyph);
          the notice inside is a note (C2.3): what the counts cover is scope, not something to check first. */}
      <View style={{ gap: 8 }}>
        <RowGroup>
          <Row
            title="What these counts are, and are not"
            expanded={countsOpen}
            hint={countsOpen ? "Hides the note on these counts." : "Shows what these counts are, and are not."}
            onPress={() => setCountsOpen((o) => !o)}
          />
        </RowGroup>
        {countsOpen ? (
          <Appear>
            <Notice>
              {`US ACGME minimum experiences, effective July 2026. Program verification is required. This is not the official ACGME log or a competency score. ${independence} No “600 total cases” requirement is asserted. Intracerebral experience must also meet the majority-open condition; months of ICU training are tracked by your program.`}
            </Notice>
          </Appear>
        ) : null}
      </View>
      <StartingTotalsEntry />
      {totals && joining > 0 && <Txt muted>{joinsLine(joining, totals.asOf, today)}</Txt>}
      <Heading maxScale={wordFitCap([HEADING], width - 40, TITLE_SIZE + 2)}>Experience progress & requirements</Heading>
      {/* D-88 (GAS2-R12-1 (a)): Progress counts only cases that could be filed; name the ones left out. */}
      {notCountedLine(notCountedYet(acgmeCases)) !== "" && (
        <Notice caution>{notCountedLine(notCountedYet(acgmeCases))}</Notice>
      )}
      {unread.minimums ? (
        <Txt muted>{NOT_COUNTED}</Txt>
      ) : (
        <>
          {unread.targets ? <Txt muted>{TARGETS_UNREAD}</Txt> : null}
          {!residency && (
            <Card>
              <Txt bold>Pace and forecast</Txt>
              {/* S-738: a start that is saved and could not be read is not asked for again. */}
              {prefsError ? (
                <Txt muted>{NOT_COUNTED}</Txt>
              ) : (
                <>
                  <Txt muted>Set when your residency started to see whether each minimum is on pace.</Txt>
                  <ResidencyForm />
                </>
              )}
            </Card>
          )}
          {residency && (
            <Txt
              muted
              role="secondary"
            >{`Residency ${dateTitle(residency.start)} to ${dateTitle(residencyLastDay(residency))} · ${Math.round(elapsed(residency, today) * 100)}% through · deficits first${residency.years === 4 ? " · Pace starts at CA-1" : ""}`}</Txt>
          )}
          {totals ? <BarKey /> : null}
          {group(residency ? "Behind" : "Not met yet", behind)}
          {group(ownTitle, own)}
          {group("Not known", at.unsure)}
          {group("On pace", at.onPace)}
          {at.met.length ? (
            <RowGroup>
              <Row
                title={`${at.met.length} met`}
                expanded={metOpen}
                hint={metOpen ? "Hides the minimums you have met." : "Shows the minimums you have met."}
                onPress={() => setMetOpen((o) => !o)}
              />
            </RowGroup>
          ) : null}
          {metOpen ? at.met.map(card) : null}
        </>
      )}
      <Heading>Your year in Gas</Heading>
      {/* With the older log alone unreadable the case log's own days are shown; that it has none is not said. */}
      {unread.log || (unread.older && !year.days.length) ? (
        <Txt muted>{NOT_COUNTED}</Txt>
      ) : (
        <>
          {unread.older ? <Txt muted role="secondary">{OLDER_NOT_COUNTED}</Txt> : null}
          <YearInGas year={year} today={today} />
          <Txt muted>
            {`Open intracerebral procedures${totals?.counts.intracerebral === undefined ? "" : " in Gas"}: ${brain.open} / ${brain.total}${brain.unclassified ? `, ${brain.unclassified} unclassified` : ""}. `}
            Confirm the majority-open requirement and any unclassified imported cases with your program.
          </Txt>
        </>
      )}
      <CitationPanel ids={["acgme"]} />
      <HowCasesCount />
    </>
  );
}

/** What the two parts of a bar are, while a total from ACGME is there. */
function BarKey() {
  const t = useTheme();
  const swatch = { width: 24, height: 8, borderRadius: 8, borderWidth: 2, borderColor: t.tones.slate.ink };
  const part = (words: string, solid: boolean) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={[swatch, solid && { backgroundColor: t.tones.slate.ink }]} />
      <Txt muted role="secondary">
        {words}
      </Txt>
    </View>
  );
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4 }}>
      {part("From ACGME", false)}
      {part("In Gas", true)}
    </View>
  );
}
