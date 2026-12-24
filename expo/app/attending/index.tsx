/**
 * F-09 (U7.3): the attendings Gas knows on this phone, those with preferences first; each row opens that person's page.
 * The route is covered while Gas is locked (content/appLock.ts), and its address holds no name.
 */
import React from "react";
import { useRouter } from "expo-router";
import { Choice, Row, RowGroup, Screen, sentence, Txt } from "../../components/ui";
import { EmptyState } from "../../components/ui/clinical";
import { cardId, itemsOf } from "../../content/attendingCard";
import { usePeople } from "../../features/attending/usePeople";
import { StoreHealth } from "../../features/StoreHealth";
import { preferencesStore, usePreference } from "../../services/data";

export default function Attendings() {
  const router = useRouter();
  const { prefs, pairs, loaded, people } = usePeople();
  const ask = usePreference("askPreferences") ?? "on";
  return (
    <Screen title="Attending preferences" back>
      <StoreHealth />
      {people.length ? (
        <>
          <Txt muted>What each attending asks for. Your own notes, kept on this phone.</Txt>
          <RowGroup>
            {people.map((name) => {
              const n = itemsOf(prefs, name, pairs).length;
              return (
                <Row
                  key={cardId(name)}
                  title={name}
                  value={n ? String(n) : undefined}
                  label={`${name}, ${n || "no"} preference${n === 1 ? "" : "s"}`}
                  onPress={() => router.push(`/attending/${cardId(name)}`)}
                />
              );
            })}
          </RowGroup>
        </>
      ) : loaded ? (
        <EmptyState title="No attendings yet" detail="An attending shows here once a case of yours has their name." icon="you" />
      ) : null}
      {/* S-570: the same switch as in Preferences, where a search for these ends. */}
      <Choice
        label="Ask for the attending's preferences after a case"
        display={sentence}
        options={["on", "off"]}
        value={ask}
        onChange={(v) => void preferencesStore.update((p) => ({ ...p, askPreferences: v as typeof ask })).catch(() => {})}
      />
    </Screen>
  );
}
