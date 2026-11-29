import { Panel, Badge, Grid, Tile } from "../../../components/ui/clinical";
import { useRouter } from "expo-router";
import React from "react";
import { Screen, Notice, Txt, Button } from "../../../components/ui";
import { crisisEntries } from "../../../content/catalog";
import { EntryRow } from "../../../features/Discovery";
import {
  preferencesStore,
  crisisStore,
  useStore,
} from "../../../services/data";
/**
 * B-16: the OR tab (ops/design/IA.md). Crisis protocols come first; the tools used in the room follow; glove mode
 * has a one-tap switch here (B-28).
 */
export default function OperatingRoom() {
  const router = useRouter();
  const { data: p } = useStore(preferencesStore);
  const { data: events, error } = useStore(crisisStore);
  return (
    <Screen
      title="In the OR"
      subtitle="Crisis references first. Call for help. Use the locally adopted emergency pathway."
    >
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
      <Badge label="CRISIS WORKSPACE" tone="rose" />
      {!!events.length && (
        <Panel title="Active events" tone="rose" icon="clock">
          <Txt>
            Resume progress below. Elapsed time is not a medication alarm.
          </Txt>
          {events.map((event) => {
            const entry = crisisEntries.find((e) => e.id === event.protocol);
            return entry ? <EntryRow key={entry.id} entry={entry} /> : null;
          })}
        </Panel>
      )}
      {error && <Notice error>{error}</Notice>}
      <Notice>
        Source-reconciled summaries are not a substitute for complete
        algorithms, training or the emergency team.
      </Notice>
      {p.emergencyContact && (
        <Txt bold>Local emergency contact: {p.emergencyContact}</Txt>
      )}
      {crisisEntries.map((entry) => (
        <EntryRow entry={entry} key={entry.id} />
      ))}
      <Txt bold>Tools in the room</Txt>
      <Grid>
        <Tile
          title="Calculators"
          subtitle="Weight, fluids, blood, local, MAC, PONV, drips, antibiotics"
          icon="calculator"
          tone="teal"
          onPress={() => router.push("/appstore/calculators")}
        />
        <Tile
          title="Pediatric sizing"
          subtitle="ETT, LMA, blade, doses, vitals"
          icon="baby"
          tone="purple"
          onPress={() => router.push("/appstore/pediatric")}
        />
        <Tile
          title="Airway assessment"
          subtitle="Mallampati, LEMON, STOP-Bang"
          icon="airway"
          tone="blue"
          onPress={() => router.push("/appstore/airway")}
        />
        <Tile
          title="Crisis protocols (v1)"
          subtitle="Step-by-step protocols with dose helpers"
          icon="crisis"
          tone="rose"
          onPress={() => router.push("/appstore/crisis")}
        />
        <Tile
          title="All tools"
          subtitle="Dilutions, infusions, acid–base and more"
          icon="layers"
          tone="amber"
          onPress={() => router.push("/(tabs)/or/tools")}
        />
      </Grid>
    </Screen>
  );
}
