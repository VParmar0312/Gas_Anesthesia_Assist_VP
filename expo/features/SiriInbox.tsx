/**
 * B-29l (D-39): the review queue for cases spoken to Siri. One card per case, filled in from what was said; the
 * resident can change any field on the card, and "Yes, log it" saves the case to the Gas log (the same as Save case in
 * two-tap entry). Filing to ACGME stays the usual Submit in Gas per case (D-13), because ACGME's Submit needs the
 * match card read back from the live page. Nothing here is sent anywhere.
 */
import React, { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Card,
  Check,
  Choice,
  Notice,
  Txt,
} from "../components/ui";
import { Panel } from "../components/ui/clinical";
import { acgmeCaseStore, homeAttending, homeResidency, homeSite, calendarSite, siriInboxStore, useStore } from "../services/data";
import { feel } from "../services/haptics";
import { importSpoken, nativeSpokenSource } from "../services/siriBridge";
import {
  AgeBand,
  ageBands,
  AnesthesiaType,
  ProcedureCase,
  procedureCategories,
  ProcedureCategory,
} from "../content/acgme/caseModel";
import {
  caseFromInboxItem,
  InboxAnswers,
  InboxItem,
} from "../content/acgme/siriInbox";
import { defaultsFrom, staffNames } from "../content/acgme/quickLog";
import TechniqueChips from "./TechniqueChips";
import { localDate } from "./QuickLog";
import { useCountLine, withCount } from "./log/useCountLine";
import { dayTitleIn } from "../utils/dayTitle";

const NO_CATEGORY = "No listed category";
const ASA = ["1", "2", "3", "4", "5", "6"] as const;

/** Imports waiting Siri entries when Gas opens and each time it comes back to the foreground. */
export function useSiriImport() {
  const { data: cases } = useStore(acgmeCaseStore);
  useEffect(() => {
    const run = () =>
      void importSpoken(
        nativeSpokenSource,
        siriInboxStore,
        staffNames(cases),
      ).catch(() => undefined);
    run();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") run();
    });
    return () => sub.remove();
  }, [cases]);
}

/** "3 cases from Siri" with a link to the queue; nothing when the inbox is empty. */
export function SiriInboxBanner() {
  const router = useRouter();
  const { data } = useStore(siriInboxStore);
  if (!data.length) return null;
  return (
    <Button
      title={`${data.length} ${data.length === 1 ? "case" : "cases"} from Siri: review and log`}
      onPress={() => router.push("/(tabs)/log")}
    />
  );
}

function InboxCard({
  item,
  onLogged,
}: {
  item: InboxItem;
  onLogged: (message: string) => void;
}) {
  const { data: cases } = useStore(acgmeCaseStore);
  const countLine = useCountLine();
  const [anesthesia, setAnesthesia] = useState<AnesthesiaType[]>(
    item.fields.anesthesia ?? [],
  );
  const [ageBand, setAgeBand] = useState<string>(item.fields.ageBand ?? "");
  const [asa, setAsa] = useState<string>(
    item.fields.asa ? String(item.fields.asa) : "",
  );
  const [category, setCategory] = useState<string>(
    item.fields.category ?? NO_CATEGORY,
  );
  const [emergency, setEmergency] = useState(item.fields.emergency ?? false);
  const answers: InboxAnswers = {
    anesthesia,
    ageBand: (ageBand || undefined) as AgeBand | undefined,
    asa: asa ? (Number(asa) as ProcedureCase["asa"]) : undefined,
    category: category === NO_CATEGORY ? null : (category as ProcedureCategory),
    emergency,
  };
  const still = (
    [
      !anesthesia.length && "anesthesia type",
      !ageBand && "age band",
      !asa && "ASA class",
    ].filter(Boolean) as string[]
  ).join(", ");
  return (
    <Card>
      <Txt muted size={13}>
        Said to Siri on {dayTitleIn(item.capturedOn, localDate())}
      </Txt>
      <Txt>“{item.clean}”</Txt>
      {!!item.removed && (
        <Notice caution>Removed before saving: {item.removed}.</Notice>
      )}
      <TechniqueChips value={anesthesia} onChange={setAnesthesia} />
      <Choice
        label="Patient age band"
        options={ageBands}
        value={ageBand}
        onChange={setAgeBand}
      />
      <Choice label="ASA class" options={ASA} value={asa} onChange={setAsa} />
      <Check
        label="Emergency (E)"
        checked={emergency}
        onPress={() => setEmergency((e) => !e)}
      />
      <Choice
        label="Procedure category"
        options={[NO_CATEGORY, ...procedureCategories]}
        value={category}
        onChange={setCategory}
      />
      {!!still && <Txt muted>Still needed: {still}.</Txt>}
      {/* U3.5 (S-007): the card sits on the Log tab, whose one filled button is Log a case. */}
      <AsyncButton
        title="Yes, log it"
        subtle
        action={async () => {
          const r = caseFromInboxItem(
            item,
            defaultsFrom(cases, item.capturedOn, homeSite(), calendarSite(cases, localDate()), homeAttending(), homeResidency()),
            answers,
            new Set(cases.map((c) => c.caseId)),
          );
          if ("problems" in r)
            throw new Error(
              `Before logging, add: ${r.problems.join(", ")}. Site and attending come from your last logged case.`,
            );
          let before: typeof cases = [];
          await acgmeCaseStore.update((v) => {
            before = v;
            return [...v, r.case];
          });
          await siriInboxStore.update((v) => v.filter((i) => i.id !== item.id));
          feel("caseSaved");
          // S-007: the card goes once logged, so the list above it says what was logged and what it moved.
          onLogged(
            withCount(
              `Logged ${r.case.caseId}.`,
              countLine(before, [...before, r.case]),
            ),
          );
        }}
      />
      <AsyncButton
        title="Discard"
        subtle
        action={() =>
          siriInboxStore.update((v) => v.filter((i) => i.id !== item.id))
        }
      />
    </Card>
  );
}

/** The queue itself, shown on the Log tab. */
export default function SiriInbox() {
  const { data, error } = useStore(siriInboxStore);
  const [said, setSaid] = useState("");
  // The "Logged …" notice belongs to the card that just went; a new Siri case clears it (stranger review, run 144).
  const ids = data.map((i) => i.id).join(",");
  const [shownFor, setShownFor] = useState(ids);
  if (shownFor !== ids) {
    if (
      data.length > 0 &&
      !data.every((i) => shownFor.split(",").includes(i.id))
    )
      setSaid("");
    setShownFor(ids);
  }
  if (error) return <Notice error>{error}</Notice>;
  if (!data.length) return said ? <Notice appear>{said}</Notice> : null;
  return (
    <Panel
      title={`${data.length} ${data.length === 1 ? "case" : "cases"} from Siri`}
      subtitle="Check each one and tap Yes to log it. Filing to ACGME stays Submit in Gas."
      tone="slate"
      icon="progress"
    >
      {said ? <Notice appear>{said}</Notice> : null}
      {data.map((item) => (
        <InboxCard key={item.id} item={item} onLogged={setSaid} />
      ))}
    </Panel>
  );
}
