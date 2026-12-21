import { useLocalDay } from "../../../services/useServiceDay";
import { useCurrentFilings } from "../../../features/filing/useCurrentFilings";
import { Grid, Panel, Tile } from "../../../components/ui/clinical";
import { useRouter } from "expo-router";
import React from "react";
import { useWindowDimensions } from "react-native";
import { Accordion, Button, Notice, Screen, Txt } from "../../../components/ui";
import { catalog, crisisEntries } from "../../../content/catalog";
import { logView } from "../../../content/onboarding";
import {
  displayStatus,
  currentCase,
  loggedToday,
} from "../../../content/caseNow";
import { owed } from "../../../content/caseWorkspace";
import { EntryRow } from "../../../features/Discovery";
import { CrisisChip } from "../../../features/CrisisChip";
import { crisisFirst } from "../../../content/crisisOrder";
import { crashProbe } from "../../../features/dev/crashProbe";
import { CasePage } from "../../../features/case/CasePage";
import { caseSubtitle, statusWord } from "../../../features/case/caseStatus";
import { LogTodayButton } from "../../../features/log/LogTodayButton";
import { UnlockCard, useLock } from "../../../features/AppLock";
import { GLOVE_TAB_BAR_NOTICE } from "../../../content/shell";
import { useNativeShellPossible } from "../../../services/shell";
import {
  crisisStore,
  preferencesStore,
  useStore,
  workspaceStore,
} from "../../../services/data";

/** S-009: the App Store crisis set (13 protocols with dose helpers) as one row in the OR tab's crisis list. */
const appstoreCrisis = catalog.find((e) => e.id === "gas-crisis");

/**
 * B-16 and D-55: the middle tab. When the resident has a case today (or tomorrow, the evening before), the tab is
 * that case: checklist, drugs, calculators, notes and "Case done · log it" (W-17). D-74: one Crisis chip at the top
 * opens the list of crisis protocols (each one tap from it). With no case, the tab is the OR toolkit:
 * the Crisis chip, Start a case, the tools used in the room, then the full crisis list in one fold (S-056). Glove mode keeps its one-tap switch
 * (B-28), beside the tools in both views (Y-03a).
 */
export default function OperatingRoom() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("or-home");
  const router = useRouter();
  const { data: p } = useStore(preferencesStore);
  const { data: events, error } = useStore(crisisStore);
  const { data: cases } = useStore(workspaceStore);
  const { data: filing } = useCurrentFilings();
  const today = useLocalDay();
  // B-14: while locked the OR tab shows crisis-first, with no case details; protocols and tools stay open.
  const { locked } = useLock();
  const { fontScale } = useWindowDimensions();
  const cc = currentCase(cases, today);
  // U1.8: the native tab bar keeps its size until Gas reopens; the JavaScript bar resizes at once.
  const nativeShell = useNativeShellPossible();
  const current = locked ? undefined : cc.current;
  const others = cc.others;
  const doneToday = locked ? [] : loggedToday(cases, today);
  const loggedList = doneToday.length ? (
    <>
      <Txt bold>{`Logged today (${doneToday.length})`}</Txt>
      {doneToday.map((c) => {
        const o = owed(c);
        const status = displayStatus(c, filing[c.draft.caseId]?.status);
        return (
          <Button
            key={c.id}
            subtle
            title={`${c.draft.procedure ?? "Case"} · ${!logView(p.role).acgme ? "Logged" : status === "done" && o.length ? `${o.join(", ").toLowerCase()} still owed` : statusWord(c, filing[c.draft.caseId]?.status)}`}
            onPress={() => router.push(`/case/${c.id}`)}
          />
        );
      })}
    </>
  ) : null;
  const glove = (
    <>
      <Button
        title={
          p.glove === "on"
            ? "Glove mode on · tap to turn off"
            : "Glove mode off · tap to turn on"
        }
        subtle
        selected={p.glove === "on"}
        onPress={() =>
          void preferencesStore.update((v) => ({
            ...v,
            glove: v.glove === "on" ? "off" : "on",
          }))
        }
      />
      {nativeShell ? (
        <Txt muted size={13}>
          {GLOVE_TAB_BAR_NOTICE}
        </Txt>
      ) : null}
    </>
  );
  const activeEvents = events.length ? (
    <Panel title="Active events" tone="rose" icon="clock">
      <Txt>Resume progress below. Elapsed time is not a medication alarm.</Txt>
      {events.map((event) => {
        const entry = crisisEntries.find((e) => e.id === event.protocol);
        return entry ? <EntryRow key={entry.id} entry={entry} /> : null;
      })}
    </Panel>
  ) : null;
  const tools = (
    <>
      <Txt bold>Tools in the room</Txt>
      {/* U2.3b fix 4 (S-077, D-60): the four tiles are slate and told apart by their icons, as on Library and Tools. */}
      <Grid>
        <Tile
          title="Calculators"
          subtitle="Weight, fluids, blood, local, MAC, PONV, drips, antibiotics"
          icon="calculator"
          tone="slate"
          onPress={() => router.push("/appstore/calculators")}
        />
        <Tile
          title="Pediatric sizing"
          subtitle="ETT, LMA, blade, doses, vitals"
          icon="baby"
          tone="slate"
          onPress={() => router.push("/appstore/pediatric")}
        />
        <Tile
          title="Airway assessment"
          subtitle="Mallampati, LEMON, STOP-Bang"
          icon="airway"
          tone="slate"
          onPress={() => router.push("/appstore/airway")}
        />
        <Tile
          title="All tools"
          subtitle="Dilutions, infusions, acid–base and more"
          icon="layers"
          tone="slate"
          onPress={() => router.push("/(tabs)/or/tools")}
        />
      </Grid>
    </>
  );

  // S-145 (GAS2-S2-13 (a)): at the accessibility text sizes the Crisis chip comes first, under the title, and the
  // subtitle follows it; below AX1 Screen draws the subtitle as before (the same <Txt muted> above the chip).
  const early = crisisFirst(fontScale);

  if (current) {
    // S-170: the meta line reads the case's filing status as the case page does (caseSubtitle with the status), and
    // is built from its parts, so it never ends in "Today · ".
    const meta = [
      current.draft.date === today ? "Today" : "Tomorrow",
      ...caseSubtitle(
        current,
        filing[current.draft.caseId]?.status,
        logView(p.role).acgme,
      )
        .split(" · ")
        .slice(1),
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <Screen
        title={current.draft.procedure ?? "Your case"}
        subtitle={early ? undefined : meta}
      >
        <CrisisChip />
        {early ? <Txt muted>{meta}</Txt> : null}
        {activeEvents}
        {error && <Notice error>{error}</Notice>}
        {others.map((c) => (
          <Button
            key={c.id}
            subtle
            title={`Switch to ${c.draft.date === today ? "today" : "tomorrow"} · ${c.draft.procedure ?? "Case"}`}
            onPress={() => router.push(`/case/${c.id}?stage=room`)}
          />
        ))}
        <LogTodayButton min={2} />
        <CasePage
          initialStage="room"
          place="or"
          key={current.id}
          c={current}
        />
        {loggedList}
        <Button
          subtle
          title="Start another case"
          onPress={() => router.push("/case/new")}
        />
        {glove}
        {tools}
      </Screen>
    );
  }

  const meta =
    "Crisis references first. Call for help. Use the locally adopted emergency pathway.";
  return (
    <Screen title="In the OR" subtitle={early ? undefined : meta}>
      {/* Y-03a, D-74: the Crisis chip opens the tab, as in the case view, so the crisis list is one tap from the top on
          an iPhone SE; the glove switch moves down beside the tools. */}
      <CrisisChip />
      {early ? <Txt muted>{meta}</Txt> : null}
      <Button
        title="Start a case (plan, checklist, log)"
        hint="Your case opens here: checklist, drugs, calculators, notes and logging."
        onPress={() => router.push("/case/new")}
      />
      {locked ? <UnlockCard /> : <LogTodayButton />}
      {loggedList}
      {activeEvents}
      {error && <Notice error>{error}</Notice>}
      {p.emergencyContact && (
        <Txt bold>Local emergency contact: {p.emergencyContact}</Txt>
      )}
      {tools}
      {/* S-056: the full crisis list repeats the Crisis chip's list, so it folds into one line; the source notice travels
          with it unchanged (D-12). Every protocol stays two taps from the top through the chip (D-74). */}
      <Accordion title={`All crisis protocols (${crisisEntries.length})`} tone="rose">
        <Notice caution>
          These summaries are checked against their sources. They do not replace
          the full algorithms, your training or the emergency team.
        </Notice>
        {crisisEntries.map((entry) => (
          <EntryRow entry={entry} key={entry.id} />
        ))}
        {/* S-009 (packet 009: one crisis entry): the App Store set, with its dose helpers, is listed here instead of a
            second tile marked v1; same route, unchanged screens (D-12). */}
        {/* Review: shown as a crisis row (icon, tag, tone) among the crisis rows; the route comes from its id. */}
        {appstoreCrisis && <EntryRow entry={{ ...appstoreCrisis, kind: "crisis" }} />}
      </Accordion>
      {glove}
    </Screen>
  );
}
