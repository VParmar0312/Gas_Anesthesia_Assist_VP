import React, { useMemo, useState } from "react";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import {
  Screen,
  ScreenFooter,
  Txt,
  Field,
  Choice,
  Check,
  Heading,
  Accordion,
  AsyncButton,
  Button,
  Notice,
  Icon,
  PressableScale,
  useGlove,
  useTheme,
  ScreenSkeleton,
} from "../../../components/ui";
import { useLoadingHold } from "../../../components/ui/useLoadingHold";
import { View, useWindowDimensions } from "react-native";
import { metrics } from "../../../constants/theme";
import { acgmeCaseStore, caseStore, homeResidency, preferencesStore, useStore } from "../../../services/data";
import { yearByDate } from "../../../content/acgme/graduation";
import { fromCaseRecord, unmigrated } from "../../../content/acgme/migrate";
import { logView } from "../../../content/onboarding";
import { CaseRecord, creditOptions, isCases } from "../../../content/cases";
import { numberInput } from "../../../utils/calculations";
import { deidentify, describeFindings } from "../../../utils/deidentify";
import { Refused } from "../../../features/Refused";
import { StoreHealth } from "../../../features/StoreHealth";
import { caseMonths, monthTitle, monthTitleIn } from "../../../utils/dayTitle";
import { localDate } from "../../../content/serviceDay";

/** The month chips shown before Earlier: this month, last month and the month before. */
const RECENT = 3;
/** Months a row in the Earlier grid. */
const GRID = 4;

/** YYYY-MM months, newest first, grouped by their year in the same order: [["2026", ["2026-09", …]], …]. */
function byYear(months: string[]): [string, string[]][] {
  const out: [string, string[]][] = [];
  for (const m of months) {
    const year = m.slice(0, 4);
    const last = out[out.length - 1];
    if (last && last[0] === year) last[1].push(m);
    else out.push([year, [m]]);
  }
  return out;
}

/** `items` cut into rows of `size`; the last row may be shorter. */
function rowsOf<T>(items: T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));
}

/**
 * U3.8 fix (touch): Earlier opens the older months; it is not a month. So it is drawn unlike the month chips: no outline,
 * a disclosure chevron after its word (Icon: the SF Symbol chevron.down or chevron.up on the iPhone, the Lucide chevron
 * on the web), and a filled state while the grid is open. It reports expanded or collapsed (B-10).
 */
function EarlierToggle({ open, onPress }: { open: boolean; onPress: () => void }) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Case month: Earlier"
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      onPress={onPress}
      style={{
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        minWidth: metrics.target,
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 12,
        borderRadius: metrics.radius.pill,
        backgroundColor: open ? t.raised : "transparent",
      }}
    >
      <Txt bold>Earlier</Txt>
      <Icon name={open ? "chevron-up" : "chevron-down"} color={t.muted} scale={fontScale} />
    </PressableScale>
  );
}

/**
 * U3.8 fix (S-084, density): the case month on one row. This month and the two before it are chips named as the
 * month ("Dec", "Nov", "Oct"; the year only outside this one), then Earlier, which opens the older months under the row
 * as a compact grid, four months a row under their year's heading, so the rest of the form stays in view. An older
 * month once picked joins the row as a selected chip before Earlier, so the row always shows the month that is saved.
 */
function MonthChoice({
  months,
  today,
  value,
  onChange,
}: {
  months: string[];
  today: string;
  value: string;
  onChange: (month: string) => void;
}) {
  const recent = months.slice(0, RECENT);
  const older = months.slice(RECENT);
  const [open, setOpen] = useState(false);
  const shown = older.includes(value) ? [...recent, value] : recent;
  const name = (m: string) => monthTitleIn(m, today);
  return (
    <>
      <Choice
        label="Case month"
        options={shown}
        value={value}
        onChange={(m) => {
          onChange(m);
          setOpen(false);
        }}
        display={name}
        trailing={<EarlierToggle open={open} onPress={() => setOpen((o) => !o)} />}
      />
      {open ? (
        <View style={{ gap: 12 }}>
          {byYear(older).map(([year, ms]) => (
            <View key={year} style={{ gap: 8 }}>
              <Txt muted bold>
                {year}
              </Txt>
              {rowsOf(ms, GRID).map((row) => (
                <View key={row[0]} style={{ flexDirection: "row", gap: 8 }}>
                  {Array.from({ length: GRID }, (_, i) => row[i]).map((m, i) => (
                    <View key={m ?? `gap-${i}`} style={{ flex: 1 }}>
                      {m ? (
                        <Button
                          title={monthTitle(m).slice(0, 3)}
                          label={`Case month: ${monthTitle(m)}`}
                          subtle
                          selected={value === m}
                          onPress={() => {
                            onChange(m);
                            setOpen(false);
                          }}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
}

function Form({ existing }: { existing?: CaseRecord }) {
  const router = useRouter();
  // U3.8 (S-084): the month is picked from this month back to the residency start (48 months with none set; plus an
  // edited record's own), shown as "Dec 2026"; the stored value stays YYYY-MM (content/cases.ts).
  const [today] = useState(localDate);
  const { data: prefs } = useStore(preferencesStore);
  const months = useMemo(
    () => caseMonths(today, existing?.month, prefs.residencyStart),
    [today, existing?.month, prefs.residencyStart],
  );
  const [month, setMonth] = useState(existing?.month ?? months[0]),
    [age, setAge] = useState(existing ? String(existing.ageMonths) : ""),
    [asa, setAsa] = useState(existing ? String(existing.asa) : ""),
    [procedure, setProcedure] = useState(existing?.procedure ?? ""),
    [note, setNote] = useState(existing?.note ?? ""),
    [emergency, setEmergency] = useState(existing?.emergency ?? false),
    [techniques, setTechniques] = useState(existing?.techniques ?? []),
    [credits, setCredits] = useState(existing?.credits ?? []),
    [reviewed, setReviewed] = useState(false),
    // s5-a: why the last Save was refused, and which try it was, so the same reason twice shows twice.
    [refused, setRefused] = useState({ reason: "", tries: 0 });
  const [counts, setCounts] = useState<Record<string, string>>(
    Object.fromEntries(
      Object.entries(existing?.procedureCounts ?? {}).map(([k, n]) => [
        k,
        String(n),
      ]),
    ),
  );
  const [openBrain, setOpenBrain] = useState(
    existing?.intracerebralOpen === undefined
      ? ""
      : existing.intracerebralOpen
        ? "Yes"
        : "No",
  );
  // S-391: the form writes to the older log, so a new case is offered into the log it can be filed from once saved.
  const { acgme } = logView(prefs.role);
  const [saved, setSaved] = useState<CaseRecord | null>(null);
  const navigation = useNavigation();
  const toLog = () => router.replace("/(tabs)/log");
  if (saved)
    return (
      // Its own key: a new page, read from its top, not the form scrolled to its end.
      <Screen key="saved" title="Saved to your older log" back>
        <Txt>
          {acgme
            ? "It cannot be filed on ACGME from there. Bring it into your log to finish and file it."
            : "Bring it into your log to see it with your other cases."}
        </Txt>
        <ScreenFooter>
          <AsyncButton
            title="Bring it into your log"
            action={async () => {
              // Checked inside the update, so a second tap cannot add the same record twice.
              await acgmeCaseStore.update((v) => [...v, ...unmigrated([saved], v).map((r) => fromCaseRecord(r)).map((c) => yearByDate(c, homeResidency()))]);
              toLog();
            }}
          />
          <Button title="Not now" subtle onPress={toLog} />
        </ScreenFooter>
      </Screen>
    );
  const toggle = (v: string, list: string[], set: (v: string[]) => void) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Screen title={existing ? "Edit case" : "Log a case"} back>
      {existing ? null : (
        <Txt>
          {acgme
            ? "This form saves to your older log. After you save, bring the case into your log to file it on ACGME."
            : "This form saves to your older log. After you save, you can bring the case into your log."}
        </Txt>
      )}
      <Notice caution>
        Do not enter patient names, MRNs, dates of birth or identifying clinical
        narratives. Month-level dates reduce detail but do not guarantee
        de-identification.
      </Notice>
      {existing?.legacy && (
        <Notice caution>
          Legacy record: confirm age, techniques and qualifying experiences
          before saving. Old counter values are not imported as official credit.
        </Notice>
      )}
      <MonthChoice
        months={months}
        today={today}
        value={month}
        onChange={setMonth}
      />
      <Field
        label="Age at procedure"
        unit="completed months; 0 is valid"
        value={age}
        onChange={setAge}
        keyboard="decimal-pad"
      />
      <Choice
        label="ASA physical status"
        value={asa}
        options={["1", "2", "3", "4", "5", "6"]}
        onChange={setAsa}
      />
      <Check
        label="Emergency case"
        checked={emergency}
        onPress={() => setEmergency(!emergency)}
      />
      <Field
        label="Procedure category (no identifying details)"
        value={procedure}
        onChange={setProcedure}
      />
      <Heading>Techniques</Heading>
      {["general", "sedation", "epidural", "spinal", "block"].map((t) => (
        <Check
          key={t}
          label={t}
          checked={techniques.includes(t)}
          onPress={() => toggle(t, techniques, setTechniques)}
        />
      ))}
      {["epidural", "spinal", "block"]
        .filter((t) => techniques.includes(t))
        .map((t) => (
          <Field
            key={t}
            label={`Number of distinct ${t} procedures`}
            unit="procedures, not attempts"
            keyboard="decimal-pad"
            value={counts[t] ?? "1"}
            onChange={(v) => setCounts((c) => ({ ...c, [t]: v }))}
          />
        ))}
      <Accordion title="Specialty experiences (optional)">
        <Txt muted>
          Select only what this record represents. Pediatric and technique
          credits are derived automatically. Each case category is counted once;
          technique procedure counts are entered separately.
        </Txt>
        {creditOptions.map(([id, title]) => (
          <Check
            key={id}
            label={title}
            checked={credits.includes(id)}
            onPress={() => toggle(id, credits, setCredits)}
          />
        ))}
        {credits.includes("brain") && (
          <Choice
            label="Was the intracerebral procedure open?"
            options={["Yes", "No"]}
            value={openBrain}
            onChange={setOpenBrain}
          />
        )}
      </Accordion>
      <Accordion title="Personal learning note (optional)">
        <Field
          label="Optional learning note (no patient details)"
          value={note}
          onChange={setNote}
          multiline
        />
      </Accordion>
      {(() => {
        const found = deidentify(`${procedure}\n${note}`).findings;
        return found.length ? (
          <Notice caution>{`Possible patient identifiers (${describeFindings(found)}) will be replaced before saving.`}</Notice>
        ) : null;
      })()}
      <Check
        label="I verified these facts and removed identifying details."
        checked={reviewed}
        onPress={() => setReviewed(!reviewed)}
      />
      {refused.reason ? <Refused key={refused.tries} reason={refused.reason} /> : null}
      {/* s5-a (U5.2, B-11): Save stays in reach at the foot of the form. What stops a save shows at the form's end, in the
          scrolling content: in the footer, at the largest text sizes, it covered the form and pushed Save off the screen. */}
      <ScreenFooter>
        <AsyncButton
          title="Save case"
          onError={(reason) => setRefused((r) => ({ reason, tries: r.tries + 1 }))}
          action={async () => {
            if (!reviewed) throw Error("Confirm the record before saving.");
            const ageMonths = numberInput(age, "Age in months", 0, 1440, true);
            if (!Number.isInteger(ageMonths))
              throw Error("Enter whole completed months.");
            const procedureCounts: CaseRecord["procedureCounts"] = {};
            for (const t of ["epidural", "spinal", "block"] as const)
              if (techniques.includes(t)) {
                const n = numberInput(
                  counts[t] ?? "1",
                  `${t} procedure count`,
                  0,
                  20,
                  true,
                );
                if (!Number.isInteger(n))
                  throw Error("Procedure counts must be whole numbers.");
                procedureCounts[t] = n;
              }
            if (credits.includes("brain") && !openBrain)
              throw Error(
                "Confirm whether the intracerebral procedure was open.",
              );
            const record: CaseRecord = {
              id:
                existing?.id ??
                `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
              month,
              ageMonths,
              asa: Number(asa),
              // D-12: identifiers in the label or note are replaced before storing (ADR-002 §4).
              procedure: deidentify(procedure.trim()).clean,
              note: deidentify(note.trim()).clean,
              emergency,
              techniques,
              credits,
              procedureCounts,
              ...(credits.includes("brain")
                ? { intracerebralOpen: openBrain === "Yes" }
                : {}),
              // S-258: what the v1.0.0 app saved stays with the record.
              ...(existing?.v1 ? { v1: existing.v1 } : {}),
            };
            if (!isCases([record]))
              throw Error(
                "Check month, ASA, procedure and note length (maximum 1,000 characters).",
              );
            await caseStore.update((current) =>
              existing
                ? current.map((c) => (c.id === record.id ? record : c))
                : [record, ...current],
            );
            if (existing) return toLog();
            // The form was scrolled to its end, so the bar holds its title; the page that follows has its own.
            navigation.setOptions({ headerTitle: "" });
            setSaved(record);
          }}
        />
      </ScreenFooter>
    </Screen>
  );
}
export default function NewCase() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, loaded, error } = useStore(caseStore);
  const ready = useLoadingHold(loaded);
  if (!ready)
    return (
      <Screen title={id ? "Edit case" : "Log a case"} back>
        <ScreenSkeleton shape="form" label="Loading your older log" />
      </Screen>
    );
  if (error)
    return (
      <Screen title="Case log needs recovery" back>
        <StoreHealth />
      </Screen>
    );
  const existing = data.find((c) => c.id === id);
  if (id && !existing)
    return (
      <Screen title="Case not found" back>
        <Txt>The record may have been removed.</Txt>
      </Screen>
    );
  return <Form key={id ?? "new"} existing={existing} />;
}
