import { useLocalDay } from "../../../services/useServiceDay";
import { Progress, Panel } from "../../../components/ui/clinical";
import React, {
  memo,
  useCallback,
  useDeferredValue,
  useMemo,
  useState,
} from "react";
import { useRouter } from "expo-router";
import { View } from "react-native";
import { StoreHealth } from "../../../features/StoreHealth";
import { usePagedCount } from "../../../components/ui/usePagedCount";
import {
  Screen,
  Txt,
  Card,
  Heading,
  Button,
  AsyncButton,
  Notice,
  Accordion,
  Field,
  Choice,
  sentence,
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
  paceRows,
  PaceRow,
  Residency,
  residencyEnd,
} from "../../../content/acgme/pace";
import { rules } from "../../../content/acgme/rules";
import QuickLog from "../../../features/QuickLog";
import { WrapUp } from "../../../features/log/WrapUp";
import { OlderLog } from "../../../features/log/OlderLog";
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
import { independence } from "../../../content/acgme/independence";
import {
  CaseRecord,
  deriveRequirements,
  notCountedLine,
  notCountedYet,
} from "../../../content/cases";
export default function Cases() {
  const router = useRouter();
  const { data, loaded, error } = useStore(caseStore);
  const [query, setQuery] = useState(""),
    [pending, setPending] = useState(""),
    [deleted, setDeleted] = useState<CaseRecord | null>(null);
  const [filter, setFilter] = useState("all");
  const { data: acgmeCases } = useStore(acgmeCaseStore);
  const { data: targets } = useStore(targetStore);
  // D-18: the resident's own targets (never below the ACGME minimum) drive progress and pace.
  const requirements = useMemo(
    () => applyTargets(deriveRequirements(data, acgmeCases), targets),
    [data, acgmeCases, targets],
  );
  const [editing, setEditing] = useState("");
  const [targetInput, setTargetInput] = useState("");
  // S-007 (04 §6.4): the tab opens on Cases; Progress holds the minimums, deficits first. Board, rotations, the detailed
  // form, import and export sit behind ⋯ so the fold keeps the logging actions.
  const [segment, setSegment] = useState<"cases" | "progress">("cases");
  const [more, setMore] = useState(false);
  // D-16: pace, forecast and this academic year's count for each minimum.
  const { data: prefs } = useStore(preferencesStore);
  // B-18a: a student sees a personal log only (IA §6).
  const view = logView(prefs.role);
  const today = useLocalDay();
  const residency: Residency | null = prefs.residencyStart
    ? {
        start: prefs.residencyStart,
        years: prefs.residencyYears === "4" ? 4 : 3,
      }
    : null;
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
  // B-38: the filter text is deferred so typing stays responsive, and the history shows HISTORY_PAGE cases at a time,
  // so rendering is bound by the page, not by a residency's thousand-odd cases. Screen is a ScrollView, where a nested
  // FlatList would not virtualize, hence pages.
  const deferredQuery = useDeferredValue(query);
  const filtered = useMemo(() => {
    const q = deferredQuery.toLowerCase();
    return data
      .filter(
        (c) =>
          filter === "all" ||
          (filter === "emergency"
            ? c.emergency
            : filter === "imported"
              ? c.legacy
              : c.techniques.includes(filter)),
      )
      .filter((c) =>
        `${c.month} ${c.procedure} ${c.techniques.join(" ")}`
          .toLowerCase()
          .includes(q),
      )
      .sort((a, b) => b.month.localeCompare(a.month));
  }, [data, filter, deferredQuery]);
  const [shown, showMore] = usePagedCount(
    `${filter}\n${deferredQuery}`,
    HISTORY_PAGE,
  );
  const onEdit = useCallback(
    (id: string) =>
      router.push({ pathname: "/(tabs)/log/new-case", params: { id } }),
    [router],
  );
  const onDelete = useCallback(async (c: CaseRecord) => {
    await caseStore.update((v) => v.filter((x) => x.id !== c.id));
    setDeleted(c);
    setPending("");
  }, []);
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
        <>
          <LogNotices />
          <SiriInbox />
          {view.acgme && <WrapUp />}
          <QuickLog acgme={view.acgme} />
          <CaseList acgme={view.acgme} />
        </>
      )}
      {view.acgme && (
        <>
          {segment === "progress" && (
            <>
              <Panel
                title={`${loaded && !error ? data.length : "—"} recorded cases`}
                subtitle="Personal experience · not an official program log"
                tone="green"
                icon="progress"
              >
                <Txt muted>
                  {"Counts are Gas's own until ACGME reads them back."}
                </Txt>
              </Panel>
              {/* S-059 (owner feedback run 137): the standing notice folds behind one line; its words are unchanged. */}
              <Accordion
                title="What these counts are, and are not"
                tone="amber"
              >
                <Notice>
                  {`US ACGME minimum experiences, effective July 2026. Program verification is required. This is not the official ACGME log or a competency score. ${independence} No “600 total cases” requirement is asserted. Intracerebral experience must also meet the majority-open condition; months of ICU training are tracked by your program.`}
                </Notice>
              </Accordion>
              <Heading>Experience progress & requirements</Heading>
              {/* D-88 (GAS2-R12-1 (a)): Progress counts only cases that could be filed; name the ones left out. */}
              {notCountedLine(notCountedYet(acgmeCases)) !== "" && (
                <Notice>{notCountedLine(notCountedYet(acgmeCases))}</Notice>
              )}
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
                >{`Residency ${residency.start} to ${residencyEnd(residency)} · ${Math.round(elapsed(residency, today) * 100)}% through · deficits first`}</Txt>
              )}
              {rows.map((r) => (
                <Card key={r.id}>
                  <Progress
                    label={r.title}
                    value={r.completed}
                    total={r.minimum}
                    tone="purple"
                  />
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
                Open intracerebral procedures:{" "}
                {
                  data.filter(
                    (c) => c.credits.includes("brain") && c.intracerebralOpen,
                  ).length
                }{" "}
                / {data.filter((c) => c.credits.includes("brain")).length}.
                Confirm the majority-open requirement and any unclassified
                imported cases with your program.
              </Txt>
              <CitationPanel ids={["acgme"]} />
              <HowCasesCount />
            </>
          )}
        </>
      )}
      {segment === "cases" && (
        <>
          <Heading>History ({data.length})</Heading>
          <Field
            label="Filter by month, procedure or technique"
            value={query}
            onChange={setQuery}
          />
          <Choice
            label="History filter"
            display={sentence}
            value={filter}
            onChange={setFilter}
            options={[
              "all",
              "general",
              "sedation",
              "spinal",
              "epidural",
              "block",
              "emergency",
              "imported",
            ]}
          />
          {deleted && (
            <Card>
              <Txt>Record deleted.</Txt>
              <AsyncButton
                title="Undo deletion"
                action={async () => {
                  const record = deleted;
                  await caseStore.update((v) =>
                    v.some((c) => c.id === record.id) ? v : [record, ...v],
                  );
                  setDeleted(null);
                }}
              />
            </Card>
          )}
          {loaded && !error && !filtered.length && (
            <Txt muted>
              {data.length
                ? "No matching cases."
                : "No cases recorded yet. Add your first case to begin."}
            </Txt>
          )}
          {filtered.slice(0, shown).map((c) => (
            <CaseCard
              key={c.id}
              c={c}
              confirming={pending === c.id}
              onEdit={onEdit}
              onAsk={setPending}
              onDelete={onDelete}
            />
          ))}
          {filtered.length > shown && (
            <Button
              title={`Show ${Math.min(HISTORY_PAGE, filtered.length - shown)} more (${shown} of ${filtered.length} shown)`}
              subtle
              onPress={showMore}
            />
          )}
        </>
      )}
    </Screen>
  );
}

/** How many history cases render at a time (B-38). */
const HISTORY_PAGE = 50;

/** One history case; memoized so a filter change or a delete prompt re-renders only the cards that changed. */
const CaseCard = memo(function CaseCard({
  c,
  confirming,
  onEdit,
  onAsk,
  onDelete,
}: {
  c: CaseRecord;
  confirming: boolean;
  onEdit: (id: string) => void;
  onAsk: (id: string) => void;
  onDelete: (c: CaseRecord) => Promise<void>;
}) {
  return (
    <Card>
      <Txt bold>{c.procedure}</Txt>
      <Txt>
        {c.month} • {c.ageMonths} months • ASA {c.asa}
        {c.emergency ? " E" : ""}
      </Txt>
      <Txt muted>{c.techniques.join(", ") || "No techniques recorded"}</Txt>
      {c.legacy && (
        <Notice>
          Legacy record needs reconciliation before credits are assigned.
        </Notice>
      )}
      {c.note && <Txt>{c.note}</Txt>}
      <Button title="Edit record" subtle onPress={() => onEdit(c.id)} />
      {!confirming ? (
        <Button title="Delete record" subtle onPress={() => onAsk(c.id)} />
      ) : (
        <>
          <Txt>Delete this record and recompute its credits?</Txt>
          <AsyncButton
            title="Confirm deletion"
            danger
            action={() => onDelete(c)}
          />
          <Button title="Cancel" subtle onPress={() => onAsk("")} />
        </>
      )}
    </Card>
  );
});

/** One line under each progress bar: pace when the residency dates are set, and always this year and the PR section. */
function paceLine(
  r: { ruleId: string } & Partial<PaceRow>,
  yearCount: number,
): string {
  const pr = r.pr || rules.minimums.find((m) => m.id === r.ruleId)?.pr || "";
  const parts: string[] = [];
  if (r.status === "met") parts.push("Met");
  else if (r.status === "on pace")
    parts.push(`On pace (expected ${r.expected} by today)`);
  else if (r.status === "behind")
    parts.push(`Behind by ${r.behindBy} (expected ${r.expected} by today)`);
  if (r.status && r.status !== "met") {
    if (r.forecast !== null && r.forecast !== undefined)
      parts.push(`forecast ${r.forecast} at this rate`);
    if (r.perMonth) parts.push(`${r.perMonth} a month to reach the minimum`);
  }
  parts.push(`this year ${yearCount}`);
  parts.push(`ACGME PR ${pr}`);
  return parts.join(" · ");
}
