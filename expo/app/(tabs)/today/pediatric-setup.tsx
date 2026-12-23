import React, { useState } from "react";
import { Text } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { pediatricPrefill } from "../../../content/caseSizing";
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
} from "../../../components/ui";
import { textRoles } from "../../../constants/theme";
import { NBSP, whenWords } from "../../../content/sharedValues";
import { localDate } from "../../../content/serviceDay";
import { useLocalDay } from "../../../services/useServiceDay";
import { Panel, Badge, Progress } from "../../../components/ui/clinical";
import { pediatricStore, useStore } from "../../../services/data";
import {
  parsePediatricContext,
  ageContext,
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
              <Txt muted size={13}>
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
    { data, error } = useStore(pediatricStore);
  const fromCase = !!(prefill.age || prefill.weight);
  // S-473: the session's own numbers fill a page no case opened: beside a case's age they may be another child's.
  const own = (n: number | null) => (stale || fromCase ? "" : String(n ?? ""));
  // The day's ticks show on a case's page only when that case saved them, with both its numbers (S-484).
  const sameChild =
    !fromCase ||
    (session.caseId === caseId && Number(prefill.age) === session.ageMonths && Number(prefill.weight) === session.weightKg);
  // Only what was typed is state, so a new day never puts another value over it.
  const [typedAge, setAge] = useState<string>(),
    [typedWeight, setWeight] = useState<string>(),
    [ticks, setTicks] = useState({ of: `${session.startedAt} ${prefill.age ?? own(session.ageMonths)} ${prefill.weight ?? own(session.weightKg)}`, list: sameChild ? session.checked : [] }),
    [reset, setReset] = useState(false),
    [dirty, setDirty] = useState(fromCase),
    [saved, setSaved] = useState(false);
  const age = typedAge ?? prefill.age ?? own(session.ageMonths),
    weight = typedWeight ?? prefill.weight ?? own(session.weightKg),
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
  const months = session.ageMonths === 1 ? "month" : "months",
    when = earlier ? `saved ${whenWords(Date.parse(savedAt))}` : "";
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
      {error && <Notice error>{error}</Notice>}
      {fromCase && (
        <Notice caution>
          {`From the case: ${[prefill.age && `age ${prefill.age} months`, prefill.weight && `weight ${prefill.weight} kg`].filter(Boolean).join(", ")}. Check them against the chart; they are kept only when you save.`}
        </Notice>
      )}
      {stale && (
        <Notice caution>
          {`Session from another day. Start a new session before preparing for another case.${earlier ? " The saved age and weight are filled in only if you tap them." : ""}`}
        </Notice>
      )}
      <Panel
        title="Preparation context"
        subtitle={
          session.savedAt
            ? `Saved ${new Date(session.savedAt).toLocaleString()}`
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
            <Txt muted size={13}>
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
        <Txt muted size={13}>
          Zero months is valid. No patient identifiers. Values remain on this
          device until the session is reset; verify before reuse.
        </Txt>
        {!dirty && !stale && data.savedAt && (
          <Badge label={ageContext(data.ageMonths)} />
        )}
      </Panel>
      <Panel
        title="Sizes and doses"
        subtitle={`For ${age || "?"} months and ${weight || "?"} kg`}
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
            const parsed = parsePediatricContext(age, weight);
            await pediatricStore.update((v) => ({
              ...v,
              ...parsed,
              savedAt: new Date().toISOString(),
              checked: checks,
              caseId: fromCase ? caseId : undefined,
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
        <Button
          title="Open crisis references and check scope"
          danger
          // S-041 (D-74): the crisis list itself (one tap fewer than the OR tab and its Crisis chip).
          onPress={() => router.push("/(tabs)/or/crisis")}
        />
      </Panel>
      <Button
        title="Start new pediatric session"
        subtle
        onPress={() => setReset(true)}
      />
      {reset && (
        <Notice caution>
          <Txt>
            {fromCase
              ? "Start a new session with the age and weight above? Checkmarks are cleared."
              : "Clear saved age, weight and checkmarks for a new session?"}
          </Txt>
          <AsyncButton
            title="Confirm new pediatric session"
            action={async () => {
              await pediatricStore.update(() => newPediatricSession());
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
      )}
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
  const prefill = pediatricPrefill(params);
  const fromCase = !!(prefill.age || prefill.weight);
  return loaded ? (
    <PediatricForm
      // A page left open past midnight starts over, unless a case opened it: that keeps its numbers and any correction.
      // Opened again from another case, with other case values or none, it starts over too: two children of four years have
      // the same link but for the case (S-484). A new session, started here or in another copy of
      // this page, starts over only a page no case opened (S-472).
      key={fromCase ? `${caseId} ${prefill.age} ${prefill.weight}` : `${data.startedAt} ${today}`}
      session={data}
      stale={localDate(new Date(data.startedAt)) !== today}
      prefill={prefill}
      caseId={caseId}
    />
  ) : (
    <Screen title="Pediatric preparation" back>
      <Txt>Loading local preparation session…</Txt>
    </Screen>
  );
}
