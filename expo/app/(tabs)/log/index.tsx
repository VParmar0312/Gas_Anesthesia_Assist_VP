import { useLocalDay } from "../../../services/useServiceDay";
import { dateTitle } from "../../../utils/dayTitle";
import { Progress, Panel } from "../../../components/ui/clinical";
import React, { useMemo, useState } from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { StoreHealth } from "../../../features/StoreHealth";
import {
  Screen,
  Txt,
  Card,
  Heading,
  Button,
  Notice,
  Appear,
  Row,
  RowGroup,
  CitationPanel,
  Segmented,
} from "../../../components/ui";
import {
  acgmeCaseStore,
  caseStore,
  preferencesStore,
  targetStore,
  useStore,
} from "../../../services/data";
import {
  academicYear,
  elapsed,
  majorityShort,
  openNotKnown,
  paceRows,
  PaceRow,
  paceStart,
  Residency,
  residencyLastDay,
} from "../../../content/acgme/pace";
import { rules } from "../../../content/acgme/rules";
import QuickLog, {
  LogFooter,
  QuickLogProvider,
  QuickLogShortcuts,
} from "../../../features/log/QuickLog";
import { StartingTotalsEntry } from "../../../features/log/StartingTotalsSheet";
import { useProgressLog, useStart } from "../../../features/log/useProgressLog";
import { OlderHistory } from "../../../features/log/OlderHistory";
import { WrapUp } from "../../../features/log/WrapUp";
import { OlderLog } from "../../../features/log/OlderLog";
import { BackupNudge } from "../../../features/log/BackupNudge";
import CaseList from "../../../features/CaseList";
import HowCasesCount from "../../../features/HowCasesCount";
import ExportCases from "../../../features/ExportCases";
import CaseImport from "../../../features/CaseImport";
import LogNotices from "../../../features/LogNotices";
import SiriInbox from "../../../features/SiriInbox";
import TargetControl from "../../../features/TargetControl";
import { ResidencyForm } from "../../../features/TrainingSetup";
import { logView } from "../../../content/onboarding";
import { applyTargets } from "../../../content/acgme/targets";
import { joinsLine, startLine } from "../../../content/acgme/startingTotals";
import { independence } from "../../../content/acgme/independence";
import {
  countedCases,
  deriveRequirements,
  intracerebralSplit,
  joiningCases,
  notCountedLine,
  notCountedYet,
} from "../../../content/cases";
export default function Cases() {
  const router = useRouter();
  const { data, loaded, error } = useStore(caseStore);
  // S-343: with only the answers each case was given, so one that still owes a required answer is not counted yet.
  const acgmeCases = useProgressLog();
  // S-354: ACGME's own totals, if the resident typed them.
  const start = useStart();
  const { loaded: logLoaded, error: logError } = useStore(acgmeCaseStore);
  const { data: targets } = useStore(targetStore);
  // D-18: the resident's own targets (never below the ACGME minimum) drive progress and pace.
  // D-16: pace, forecast and this academic year's count for each minimum.
  const { data: prefs } = useStore(preferencesStore);
  const residency: Residency | null = prefs.residencyStart
    ? {
        start: prefs.residencyStart,
        years: prefs.residencyYears === "4" ? 4 : 3,
      }
    : null;
  const { residencyStart, residencyYears } = prefs;
  const requirements = useMemo(() => {
    const from = residencyStart ? paceStart({ start: residencyStart, years: residencyYears === "4" ? 4 : 3 }) : undefined;
    return applyTargets(deriveRequirements(data, acgmeCases, from, start), targets);
  }, [data, acgmeCases, start, targets, residencyStart, residencyYears]);
  // S-240: the header and the intracerebral line read the same cases as the bars.
  const which = useMemo(() => countedCases(data, acgmeCases), [data, acgmeCases]);
  const brain = intracerebralSplit(which);
  const recorded = loaded && !error && logLoaded && !logError ? which.older.length + which.counted.length : null;
  const [editing, setEditing] = useState("");
  const [targetInput, setTargetInput] = useState("");
  // S-007 (04 §6.4): the tab opens on Cases; Progress holds the minimums, deficits first. Board, rotations, the detailed
  // form, import and export sit behind ⋯ so the fold keeps the logging actions.
  const [segment, setSegment] = useState<"cases" | "progress">("cases");
  const [more, setMore] = useState(false);
  // S-059 / S-172 fix: the note on what Progress counts, folded behind one chevron row.
  const [countsOpen, setCountsOpen] = useState(false);
  // B-18a: a student sees a personal log only (IA §6).
  const view = logView(prefs.role);
  const today = useLocalDay();
  const thisYear = useMemo(() => {
    const year = academicYear(today);
    return Object.fromEntries(
      deriveRequirements(
        data.filter(
          (c) =>
            c.month >= year.start.slice(0, 7) &&
            c.month <= year.end.slice(0, 7),
        ),
        acgmeCases.filter((c) => c.date >= year.start && c.date <= year.end),
      ).map((r) => [r.id, r.completed]),
    );
  }, [data, acgmeCases, today]);
  const rows: (PaceRow | (typeof requirements)[number])[] = residency
    ? paceRows(requirements, residency, today)
    : requirements;
  const { totals } = start;
  const joining = joiningCases(acgmeCases, start).length;
  return (
    <Screen title={view.title} subtitle={view.subtitle}>
      <StoreHealth />
      {error && <Notice error>{error}</Notice>}
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
        {/* U1.6b (rule 6): Cases and Progress are one segmented control (one track, a selected thumb), not two
            buttons that look like every other control. */}
        <View style={{ flex: 1 }}>
          {view.acgme && (
            <Segmented
              label="Show"
              options={["cases", "progress"] as const}
              value={segment}
              onChange={setSegment}
              display={(k) => (k === "cases" ? "Cases" : "Progress")}
            />
          )}
        </View>
        <Button
          title="⋯"
          label="More: board, rotations, detailed form, import, export and older cases"
          subtle
          expanded={more}
          onPress={() => setMore((m) => !m)}
        />
      </View>
      {more && (
        <Card>
          <Button
            title="Tonight's board"
            subtle
            onPress={() => router.push("/board")}
          />
          <Button
            title="Rotation schedule"
            subtle
            onPress={() => router.push("/(tabs)/log/rotations")}
          />
          <Button
            title="Log a case (detailed form)"
            subtle
            disabled={!loaded || !!error}
            onPress={() => router.push("/(tabs)/log/new-case")}
          />
          <Button
            title="Export, import & backups"
            subtle
            onPress={() => router.push("/about")}
          />
          <OlderLog place="menu" />
          <ExportCases />
          <CaseImport />
        </Card>
      )}
      {segment === "cases" && (
        // U3.5 (S-007): Log a case is the tab's one filled button; the lists follow (To finish, Ready to file, then
        // every logged case), the one-time older-log offer, then the shortcuts; the older log sits at the end.
        <QuickLogProvider acgme={view.acgme}>
          {/* s5-a (U5.2, B-11): pinned above the tab bar, in reach of the thumb, as the case page's Case done is. */}
          <LogFooter>
            <Button
              title="Log a case"
              hint="Opens a sheet to type or paste the case."
              onPress={() =>
                router.push({ pathname: "/capture", params: { mode: "log" } })
              }
            />
          </LogFooter>
          <LogNotices />
          <SiriInbox />
          {view.acgme && <WrapUp />}
          <QuickLog acgme={view.acgme} />
          <CaseList acgme={view.acgme} />
          {/* U3.5 design fix (rule 9): the one-time offer of the older cases sits right under the lists they would
              fill, above the shortcuts, so it is on the first screen while those lists are empty. */}
          <OlderLog place="banner" />
          <BackupNudge />
          <QuickLogShortcuts />
        </QuickLogProvider>
      )}
      {view.acgme && (
        <>
          {segment === "progress" && (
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
                <Txt muted>
                  {totals
                    ? "A minimum you gave an ACGME total starts from it. The others count your cases in Gas."
                    : "Counts are Gas's own until ACGME reads them back."}
                </Txt>
              </Panel>
              {/* S-059 (owner feedback run 137): the standing notice folds behind one line; its words are unchanged.
                  S-172 fix (native feel): the line is the chevron row Logged and Older log use (a fill, no +/− glyph);
                  the notice inside keeps its caution icon. */}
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
                    <Notice caution>
                      {`US ACGME minimum experiences, effective July 2026. Program verification is required. This is not the official ACGME log or a competency score. ${independence} No “600 total cases” requirement is asserted. Intracerebral experience must also meet the majority-open condition; months of ICU training are tracked by your program.`}
                    </Notice>
                  </Appear>
                ) : null}
              </View>
              <Heading>Experience progress & requirements</Heading>
              {/* D-88 (GAS2-R12-1 (a)): Progress counts only cases that could be filed; name the ones left out. */}
              {notCountedLine(notCountedYet(acgmeCases)) !== "" && (
                <Notice caution>{notCountedLine(notCountedYet(acgmeCases))}</Notice>
              )}
              <StartingTotalsEntry />
              {totals && joining > 0 && <Txt muted>{joinsLine(joining, totals.asOf, today)}</Txt>}
              {!residency && (
                <Card>
                  <Txt bold>Pace and forecast</Txt>
                  <Txt muted>
                    Set when your residency started to see whether each minimum
                    is on pace.
                  </Txt>
                  <ResidencyForm />
                </Card>
              )}
              {residency && (
                <Txt
                  muted
                >{`Residency ${dateTitle(residency.start)} to ${dateTitle(residencyLastDay(residency))} · ${Math.round(elapsed(residency, today) * 100)}% through · deficits first${residency.years === 4 ? " · Pace starts at CA-1" : ""}`}</Txt>
              )}
              {rows.map((r) => (
                <Card key={r.id}>
                  <Progress
                    label={r.title}
                    value={r.completed}
                    total={r.minimum}
                  />
                  {r.fromAcgme && <Txt size={13}>{startLine(r.fromAcgme, r.completed, today)}</Txt>}
                  <Txt muted size={13}>
                    {paceLine(r, thisYear[r.id] ?? 0)}
                  </Txt>
                  <TargetControl
                    row={requirements.find((x) => x.id === r.id)!}
                    editing={editing === r.ruleId}
                    input={targetInput}
                    onInput={setTargetInput}
                    onEdit={() => {
                      setEditing(r.ruleId);
                      setTargetInput(String(r.minimum));
                    }}
                    onDone={() => setEditing("")}
                  />
                </Card>
              ))}
              <Txt muted>
                {`Open intracerebral procedures${totals?.counts.intracerebral === undefined ? "" : " in Gas"}: ${brain.open} / ${brain.total}${brain.unclassified ? `, ${brain.unclassified} unclassified` : ""}. `}
                Confirm the majority-open requirement and any unclassified
                imported cases with your program.
              </Txt>
              <CitationPanel ids={["acgme"]} />
              <HowCasesCount />
            </>
          )}
        </>
      )}
      {segment === "cases" && <OlderHistory />}
    </Screen>
  );
}

/** One line under each progress bar: pace when the residency dates are set, and always this year and the PR section. */
function paceLine(
  r: Pick<PaceRow, "ruleId" | "minimum" | "completed" | "open" | "unclassified" | "fromAcgme"> & Partial<PaceRow>,
  yearCount: number,
): string {
  const pr = r.pr || rules.minimums.find((m) => m.id === r.ruleId)?.pr || "";
  const parts: string[] = [];
  const short = majorityShort(r);
  if (short)
    parts.push(
      `${r.completed} of ${r.minimum}, ${r.open} open${r.unclassified ? `, ${r.unclassified} unclassified` : ""}: a majority must be open`,
    );
  else if (r.status === "met") parts.push("Met");
  else if (r.status === "on pace")
    parts.push(`On pace (expected ${r.expected} by today)`);
  else if (r.status === "behind")
    parts.push(`Behind by ${r.behindBy} (expected ${r.expected} by today)`);
  else if (r.status === "unsure")
    parts.push(`Expected ${r.undated ? "at least " : ""}${r.expected} by today`);
  if (openNotKnown(r)) parts.push("check on ACGME that more than half were open");
  if (r.undated && r.status !== "met") parts.push("no forecast: ACGME's number has no dates");
  if (r.status && r.status !== "met" && !short) {
    if (r.forecast !== null && r.forecast !== undefined)
      parts.push(`forecast ${r.forecast} at this rate`);
    if (r.perMonth) parts.push(`${r.perMonth} a month to reach the minimum`);
  }
  parts.push(`${r.fromAcgme ? "in Gas " : ""}this year ${yearCount}`);
  parts.push(`ACGME PR ${pr}`);
  return parts.join(" · ");
}
