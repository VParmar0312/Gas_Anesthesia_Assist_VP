import React, { useState } from "react";
import { Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { caseMeasures, caseToolLinks, pediatricPrefill } from "../../../content/caseSizing";
import { assessmentEntries } from "../../../content/catalog";
import {
  Screen,
  Txt,
  Notice,
  Field,
  Check,
  AsyncButton,
  Button,
  Chip,
  CitationPanel,
  useTheme,
  ScreenSkeleton,
} from "../../../components/ui";
import { AnyFinger } from "../../../components/ui/Pressable";
import { StaticScope } from "../../../components/ui/StaticScope";
import { useLoadingHold } from "../../../components/ui/useLoadingHold";
import { textRoles } from "../../../constants/theme";
import { NBSP, whenWords } from "../../../content/sharedValues";
import { localDate } from "../../../content/serviceDay";
import { useLocalDay } from "../../../services/useServiceDay";
import { Panel, Badge, Progress } from "../../../components/ui/clinical";
import { pediatricStore, useStore, workspaceStore, asRead } from "../../../services/data";
import { Revealed } from "../../../features/Refused";
import { Private } from "../../../features/AppLock";
import { StoreUnread } from "../../../features/StoreHealth";
import { caseName } from "../../../content/caseName";
import {
  parsePediatricContext,
  ageContext,
  childOfCase,
  childWords,
  pediatricChecks,
  pediatricModules,
  newPediatricSession,
  PediatricSession,
} from "../../../content/pediatric";
import {
  pediatricV1,
  pediatricV1Formulas,
  PediatricV1,
} from "../../../utils/pediatricV1";
import {
  airwayRowLabel,
  infantAirwayBand,
  OUTSIDE_BAND,
} from "../../../content/pediatricAirway";

const PEDIATRIC_SOURCES =
  assessmentEntries.find((e) => e.id === "pediatric")?.sources ?? [];

/** B-35: the v1.0.0 sizes and doses for the measurements entered here, each with its formula (D-12, D-14). */
const sizeRows: { key: keyof PediatricV1; label: string; unit: string }[][] = [
  [
    { key: "ettCuffed", label: "ETT, cuffed", unit: "mm ID" },
    { key: "ettUncuffed", label: "ETT, uncuffed", unit: "mm ID" },
    { key: "ettDepth", label: "ETT depth", unit: "cm" },
    { key: "bladeRec", label: "Laryngoscope blade", unit: "" },
    { key: "lmaSize", label: "LMA size", unit: "" },
    { key: "circuitType", label: "Breathing circuit", unit: "" },
    { key: "maintenanceFluid", label: "Maintenance fluid", unit: "mL/h" },
  ],
  [
    { key: "atropine", label: "Atropine", unit: "mg" },
    { key: "succinylcholine", label: "Succinylcholine", unit: "mg" },
    { key: "propofol", label: "Propofol", unit: "mg" },
    { key: "ketamine", label: "Ketamine", unit: "mg" },
    { key: "fentanyl", label: "Fentanyl", unit: "mcg" },
    { key: "rocuronium", label: "Rocuronium", unit: "mg" },
    { key: "morphine", label: "Morphine", unit: "mg" },
  ],
  [
    { key: "defibInitial", label: "Defibrillation, first shock", unit: "J" },
    {
      key: "defibSubsequent",
      label: "Defibrillation, later shocks",
      unit: "J",
    },
    { key: "epiACLS", label: "Epinephrine (arrest)", unit: "mg" },
    { key: "fluidBolus10", label: "Fluid bolus 10 mL/kg", unit: "mL" },
    { key: "fluidBolus20", label: "Fluid bolus 20 mL/kg", unit: "mL" },
  ],
];
const monthsOf = (n: number | null) => (n === 1 ? "month" : "months");
const sizeHeadings = ["Airway and fluids", "Drug doses", "Resuscitation"];

function SizesAndDoses({ age, weight }: { age: string; weight: string }) {
  let parsed: { ageMonths: number; weightKg: number } | null = null;
  try {
    parsed = parsePediatricContext(age, weight);
  } catch (error) {
    // B35: with both boxes filled, say what is wrong with them.
    if (age.trim() && weight.trim()) return <Txt>{(error as Error).message}</Txt>;
  }
  if (!parsed)
    return (
      <Txt muted>
        Enter age in completed months and the measured weight to see sizes and
        doses.
      </Txt>
    );
  const out = pediatricV1(parsed.ageMonths / 12, parsed.weightKg);
  // B24: under 1 year Table 42-6 comes first; the app's own tube, blade and LMA numbers stay below it, named as such.
  const band = infantAirwayBand(parsed.ageMonths / 12, parsed.weightKg);
  return (
    <>
      {band && (
        <>
          <Txt bold>{band.title}</Txt>
          {band.rows.map((r) => (
            <Txt key={r.label}>
              {r.label}: <Txt bold>{r.value}</Txt>
            </Txt>
          ))}
          {band.outside && <Txt muted>{OUTSIDE_BAND}</Txt>}
          <CitationPanel ids={["mm7-ch42"]} />
        </>
      )}
      {sizeRows.map((rows, i) => (
        <React.Fragment key={sizeHeadings[i]}>
          <Txt bold>{sizeHeadings[i]}</Txt>
          {rows.map((row) => (
            <Txt key={row.key}>
              {airwayRowLabel(row.label, row.key, band)}:{" "}
              <Txt
                bold
              >{`${out[row.key]}${row.unit ? ` ${row.unit}` : ""}`}</Txt>
              {"\n"}
              <Txt muted role="secondary">
                {pediatricV1Formulas[row.key]}
              </Txt>
            </Txt>
          ))}
        </React.Fragment>
      ))}
    </>
  );
}
/** The chip's words in their roles, as in features/SharedValueChips.tsx: numbers in the numeral role, the time muted. */
function EarlierRuns({ age, months, weight, when }: { age: number | null; months: string; weight: number | null; when: string }) {
  const t = useTheme();
  const numeral = { ...textRoles.numeral, color: t.text },
    unit = { ...textRoles.body, color: t.text };
  return (
    <>
      <Text style={numeral}>{age}</Text>
      <Text style={unit}>{` ${months}, `}</Text>
      <Text style={numeral}>{weight}</Text>
      <Text style={unit}>{`${NBSP}kg`}</Text>
      <Text style={{ ...textRoles.body, color: t.muted }}>{`${NBSP}· ${when}`}</Text>
    </>
  );
}
function PediatricForm({
  session,
  stale,
  prefill,
  caseId,
}: {
  session: PediatricSession;
  /** Started on another day. */
  stale: boolean;
  prefill: { age?: string; weight?: string };
  /** The case that opened the page. */
  caseId?: string;
}) {
  const router = useRouter(),
    { data } = useStore(pediatricStore),
    cases = useStore(workspaceStore),
    today = useLocalDay();
  const its = caseId ? cases.data.find((c) => c.id === caseId) : undefined;
  const fromCase = !!(caseId || prefill.age || prefill.weight);
  // S-484: what was saved for this case comes back, a corrected weight too.
  const child = childOfCase(session, caseId, prefill);
  const caseWords = childWords(child, prefill, whenWords);
  // S-473: the session's own numbers fill a page no case opened: beside a case's age they may be another child's.
  const own = (n: number | null) => (stale || fromCase ? "" : String(n ?? ""));
  // The day's ticks show on a case's page only when that case saved them, with both its numbers (S-484).
  const sameChild =
    !fromCase ||
    (session.caseId === caseId && Number(child.age) === session.ageMonths && Number(child.weight) === session.weightKg);
  // Only what was typed is state, so a new day never puts another value over it.
  const [typedAge, setAge] = useState<string>(),
    [typedWeight, setWeight] = useState<string>(),
    [ticks, setTicks] = useState({ of: `${session.startedAt} ${child.age ?? own(session.ageMonths)} ${child.weight ?? own(session.weightKg)}`, list: sameChild ? session.checked : [] }),
    [reset, setReset] = useState(false),
    [dirty, setDirty] = useState(!!child.link && !child.saved),
    [saved, setSaved] = useState(false);
  const age = typedAge ?? child.age ?? own(session.ageMonths),
    weight = typedWeight ?? child.weight ?? own(session.weightKg),
    of = `${session.startedAt} ${age} ${weight}`,
    checks = stale || ticks.of !== of ? [] : ticks.list;
  // Ticks belong to one session: one started in another copy of this page shows none of them here.
  const setChecks = (list: string[]) => setTicks({ of, list });
  const change = (set: (s: string) => void) => (value: string) => {
    set(value);
    setChecks([]);
    setDirty(true);
    setSaved(false);
  };
  // S-243: another day's measurements wait in a chip; never beside a case's own.
  const { savedAt } = session;
  const earlier = stale && !fromCase && savedAt !== null;
  const months = monthsOf(session.ageMonths),
    when = earlier ? `saved ${whenWords(Date.parse(savedAt))}` : "";
  // S-484: on a case's page, when this case was saved; the session may be another child's.
  const shownSavedAt = caseId ? child.saved?.savedAt : savedAt;
  const startWords = fromCase
    ? "Start a new session with the age and weight above? Checkmarks are cleared."
    : "Clear saved age, weight and checkmarks for a new session?";
  return (
    <Screen
      title="Pediatric preparation"
      subtitle="Age and measured weight for one case; sizes, doses and checks follow."
      back
    >
      <Notice>
        This workspace records the measurements for one case and shows the sizes
        and doses for them below. The pediatric sizing screen adds normal vital
        signs by age.
      </Notice>
      <Button
        title="Open pediatric sizing and doses"
        onPress={() => router.push("/appstore/pediatric")}
      />
      <StoreUnread store={pediatricStore} />
      {/* S-478: the page says which case its numbers belong to. */}
      {caseId && cases.loaded && !cases.error ? (
        <Private fallback={null}>
          <Txt muted>
            {its ? `Opened from ${caseName(its, cases.data, today)}.` : "The case this page was opened from is no longer on this phone."}
          </Txt>
        </Private>
      ) : null}
      {caseWords ? (
        <Private fallback={null}>
          <Notice caution>{caseWords}</Notice>
        </Private>
      ) : null}
      {stale && (
        <Notice caution>
          {`Session from another day. Start a new session before preparing for another case.${earlier ? " The saved age and weight are filled in only if you tap them." : ""}`}
        </Notice>
      )}
      {/* S-502: an age and a weight are one child's; the sizing page above opens without them while Gas is locked. */}
      <Private>
        <Panel
          title="Preparation context"
          subtitle={
            shownSavedAt
              ? `Saved ${new Date(shownSavedAt).toLocaleString()}`
              : child.kept
                ? "Not saved since the case changed"
                : "No saved measurements"
          }
          tone="slate"
          icon="baby"
        >
          {earlier && !age && !weight && (
            <>
              <Chip
                label={`${session.ageMonths} ${months}, ${session.weightKg} kg · ${when}`}
                runs={<EarlierRuns age={session.ageMonths} months={months} weight={session.weightKg} when={when} />}
                onPress={() => {
                  change(setAge)(String(session.ageMonths));
                  change(setWeight)(String(session.weightKg));
                }}
              />
              <Txt muted role="secondary">
                Check against the chart
              </Txt>
            </>
          )}
          <Field
            label="Age"
            unit="completed months"
            keyboard="decimal-pad"
            value={age}
            onChange={change(setAge)}
          />
          <Field
            label="Confirmed measured weight"
            unit="kg"
            keyboard="decimal-pad"
            value={weight}
            onChange={change(setWeight)}
          />
          <Txt muted role="secondary">
            Zero months is valid. No patient identifiers. Values remain on this
            device until the session is reset; those saved for a case stay with
            that case. Verify before reuse.
          </Txt>
          {!dirty && !stale && data.savedAt && age !== "" && (
            <Badge label={ageContext(Number(age))} />
          )}
        </Panel>
        <Panel
          title="Sizes and doses"
          // S-886 (10): none until both are typed; the panel's own line asks for them.
          subtitle={age.trim() && weight.trim() ? `For ${age} ${monthsOf(Number(age))} and ${weight} kg` : undefined}
          tone="slate"
          icon="baby"
        >
          <SizesAndDoses age={age} weight={weight} />
        </Panel>
        <Panel title="Preparation review" tone="slate" icon="check">
          <Progress
            label="Checks acknowledged"
            value={checks.length}
            total={pediatricChecks.length}
          />
          {pediatricChecks.map((label) => (
            <Check
              key={label}
              label={label}
              checked={checks.includes(label)}
              disabled={stale}
              onPress={() => {
                setTicks((v) => {
                  const list = v.of === of ? v.list : [];
                  return { of, list: list.includes(label) ? list.filter((x) => x !== label) : [...list, label] };
                });
                setDirty(true);
                setSaved(false);
              }}
            />
          ))}
          <AsyncButton
            title="Save preparation session"
            action={async () => {
              if (stale)
                throw Error(
                  "Start a new session before saving current preparation.",
                );
              const parsed = parsePediatricContext(age, weight),
                at = new Date().toISOString(),
                work = asRead(workspaceStore);
              // S-484: kept for each case still on this phone. A road that gives no numbers keeps those the case gave last,
              // so a case corrected later is still seen to have changed.
              const here = ([id]: [string, unknown]) => !work.loaded || !!work.error || work.data.some((c) => c.id === id);
              await pediatricStore.update((v) => ({
                ...v,
                ...parsed,
                savedAt: at,
                checked: checks,
                caseId,
                ...(caseId && {
                  cases: Object.fromEntries(
                    Object.entries({ ...v.cases, [caseId]: { ...parsed, savedAt: at, link: child.link || (child.kept?.link ?? "") } }).filter(here),
                  ),
                }),
              }));
              setDirty(false);
              setSaved(true);
            }}
          />
          {dirty && (
            <Txt muted>
              Unsaved changes. Context edits clear prior checkmarks.
            </Txt>
          )}
          {saved && <Txt>Preparation saved on this device.</Txt>}
        </Panel>
      </Private>
      {pediatricModules.map((m) => (
        <Panel key={m.title} title={m.title} tone={m.tone} icon={m.icon}>
          <Txt>{m.text}</Txt>
        </Panel>
      ))}
      <Panel title="Crisis preparation" tone="rose" icon="crisis">
        <Txt>
          Locate the institution’s pediatric emergency resources and agree on
          escalation. The bundled crisis collection has its own population
          limits and must not be assumed to supply pediatric regimens.
        </Txt>
        <StaticScope>
          <AnyFinger.Provider value>
            <Button
              title="Open crisis references and check scope"
              danger
              // S-041 (D-74): the crisis list itself (one tap fewer than the OR tab and its Crisis chip).
              onPress={() => router.push("/(tabs)/or/crisis")}
            />
          </AnyFinger.Provider>
        </StaticScope>
      </Panel>
      <Private fallback={null}>
        <Button
          title="Start new pediatric session"
          subtle
          onPress={() => setReset(true)}
        />
        {/* S-484: the button may be at the foot of the screen, so the question is brought into view whole. */}
        {reset && (
          <Revealed say={startWords}>
            <Notice caution>
              <Txt>{startWords}</Txt>
              <AsyncButton
                title="Confirm new pediatric session"
                action={async () => {
                  await pediatricStore.update((v) => ({ ...newPediatricSession(), ...(v.cases && { cases: v.cases }) }));
                  // S-472: a case's page keeps what its boxes show, a correction too; the link never fills them again.
                  setAge(fromCase ? age : "");
                  setWeight(fromCase ? weight : "");
                  setChecks([]);
                  setDirty(fromCase);
                  setSaved(false);
                  setReset(false);
                }}
              />
              <Button
                title="Keep pediatric session"
                subtle
                onPress={() => setReset(false)}
              />
            </Notice>
          </Revealed>
        )}
      </Private>
      {/* L-10a: the same sources as the Library entry (the v1 formulas and what they were checked against). */}
      <CitationPanel ids={PEDIATRIC_SOURCES} />
    </Screen>
  );
}
export default function Pediatrics() {
  const { data, loaded } = useStore(pediatricStore);
  const params = useLocalSearchParams<{ age?: string; weight?: string; caseId?: string }>();
  const caseId = typeof params.caseId === "string" ? params.caseId : undefined;
  const today = useLocalDay();
  const work = useStore(workspaceStore);
  const linked = pediatricPrefill(params);
  // S-634: a road that carries only the case (a setup page's row) shows the numbers the case page's own chip gives.
  const bare = caseId && !linked.age && !linked.weight ? work.data.find((c) => c.id === caseId) : undefined;
  const prefill = bare ? pediatricPrefill(caseToolLinks(caseMeasures(bare)).find((l) => l.toolId === "pediatric-setup")?.params ?? {}) : linked;
  const fromCase = !!(caseId || linked.age || linked.weight);
  const ready = useLoadingHold(loaded && (!caseId || work.loaded));
  return ready ? (
    <PediatricForm
      // A page left open past midnight starts over, unless a case opened it: that keeps its numbers and any correction.
      // Opened again from another case, with other case values or none, it starts over too: two children of four years have
      // the same link but for the case (S-484). A new session, started here or in another copy of
      // this page, starts over only a page no case opened (S-472).
      key={fromCase ? `${caseId} ${linked.age} ${linked.weight}` : `${data.startedAt} ${today}`}
      session={data}
      stale={localDate(new Date(data.startedAt)) !== today}
      prefill={prefill}
      caseId={caseId}
    />
  ) : (
    <Screen title="Pediatric preparation" back>
      <ScreenSkeleton shape="form" label="Loading your preparation session" />
    </Screen>
  );
}
