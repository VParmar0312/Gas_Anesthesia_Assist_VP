/**
 * F-09, K-24 (U7.3): what one attending asks for: the few that matter most on top, a field to add one, the whole list
 * (tap an item to change or remove it, with Undo) and the list's name. The resident's own notes, on this phone only.
 * The address holds a short mark of the name (content/attendingCard.ts cardId), the title no name; the whole route is
 * covered while Gas is locked and stays mounted under it, so what is half typed is there after the unlock.
 */
import React, { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AsyncButton, Button, EmptyState, Field, Heading, MessageFooter, Row, RowGroup, Screen, ScreenSkeleton, Toast, Txt } from "../../components/ui";
import { useLoadingHold } from "../../components/ui/useLoadingHold";
import { cardId, digest, itemsOf, putBack, renameList, takeOut, type Gone } from "../../content/attendingCard";
import { MAX_PREFS } from "../../content/attendingPrefs";
import { homeName } from "../../content/onboarding";
import { usePeople } from "../../features/attending/usePeople";
import { StoreHealth } from "../../features/StoreHealth";
import { useToastLife } from "../../features/useToastLife";
import { addPreference, PREF_HINT, rewritePreference, takenOut } from "../../services/attendingNotes";
import { attendingPrefsStore } from "../../services/data";

const row = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;
/** S-596: round a button in a row, so that the reason it gives when a save is refused is no wider than the screen. */
const whole = { gap: 8, maxWidth: "100%" } as const;

export default function AttendingCard() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { prefs, pairs, cases, loaded, answered, find } = usePeople();
  const ready = useLoadingHold(answered);
  // The name once found: removing the last item can take the only place that knows it, and Undo still needs it. Neither
  // outlives Erase or a restore (services/store.ts `recoveries`).
  const { recoveries } = attendingPrefsStore;
  const [kept, setKept] = useState<{ id: string; name: string; recoveries: number }>();
  const found = find(id);
  if (found && (kept?.id !== id || kept.name !== found || kept.recoveries !== recoveries)) setKept({ id, name: found, recoveries });
  const name = found ?? (kept?.id === id && kept.recoveries === recoveries ? kept.name : undefined);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<{ item: string; text: string } | null>(null);
  const [rename, setRename] = useState<string | null>(null);
  const [said, setSaid] = useState<{ message: string; gone?: Gone[]; recoveries?: number; stays?: boolean } | null>(null);
  const stays = useToastLife(said, { undo: !!said?.gone, stays: said?.stays }, () => setSaid(null));
  if (!name || !ready)
    return (
      <Screen title="Attending preferences" back>
        <StoreHealth />
        {ready ? null : <ScreenSkeleton shape="rows" label="Loading preferences" />}
        {ready && loaded ? <Txt>This list is no longer here.</Txt> : null}
        {ready ? <Button subtle title="All attendings" onPress={() => router.replace("/attending")} /> : null}
      </Screen>
    );
  const items = itemsOf(prefs, name, pairs);
  const top = digest(prefs, name, pairs, cases);
  const remove = async (item: string) => {
    let gone: Gone[] = [];
    await attendingPrefsStore.update((all) => {
      const r = takeOut(all, name, item, pairs, new Date());
      gone = r.gone;
      return r.all;
    });
    setEditing(null);
    setSaid({ message: "Removed.", gone, recoveries: attendingPrefsStore.recoveries });
  };
  // A write the phone refuses is reported by StoreHealth, and the Undo stays until it is closed.
  const undo = async (gone: Gone[]) => {
    if (attendingPrefsStore.recoveries === recoveries)
      await attendingPrefsStore.update((all) => putBack(all, gone, new Date())).then(() => setSaid(null), () => setSaid((s) => s && { ...s, stays: true }));
  };
  return (
    <Screen title="Attending preferences" back>
      <StoreHealth />
      <Heading>{name}</Heading>
      {top.length ? (
        <View style={{ gap: 8 }}>
          <RowGroup>{top.map((t) => <Row key={t} title={t} />)}</RowGroup>
          <Txt muted role="secondary">Ticked on the most cases, then the newest.</Txt>
        </View>
      ) : null}
      <Field label="Add a preference" value={text} onChange={setText} multiline />
      <Txt muted role="secondary">{PREF_HINT}</Txt>
      <AsyncButton
        title="Save preference"
        disabled={!text.trim()}
        action={async () => {
          const removed = await addPreference(name, text);
          setText("");
          setSaid({ message: `Saved.${takenOut(removed)}`, stays: removed.length > 0 });
        }}
      />
      {items.length ? (
        <>
          <Txt bold>{`All preferences (${items.length})`}</Txt>
          <RowGroup>
            {items.map((item) => {
              const open = editing?.item === item;
              return (
                <View key={item}>
                  <Row title={item} hint="Change or remove it" expanded={open} onPress={() => setEditing(open ? null : { item, text: item })} />
                  {open ? (
                    <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
                      <Field label="Preference" value={editing.text} onChange={(v) => setEditing({ item, text: v })} multiline />
                      <View style={row}>
                        <View style={whole}>
                          <AsyncButton
                            title="Save change"
                            action={async () => {
                              const removed = await rewritePreference(name, item, editing.text);
                              setEditing(null);
                              setSaid({ message: `Changed.${takenOut(removed)}`, stays: removed.length > 0 });
                            }}
                          />
                        </View>
                        <View style={whole}>
                          <AsyncButton subtle danger title="Remove" label={`Remove: ${item}`} busyTitle="Removing…" action={() => remove(item)} />
                        </View>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </RowGroup>
          <Button subtle title="Rename this list" expanded={rename !== null} onPress={() => setRename(rename === null ? name : null)} />
          {rename !== null ? (
            <>
              <Field label="Attending" value={rename} onChange={setRename} />
              <Txt muted role="secondary">Only this list changes. It shows on cases with the new name; a list of that name is joined to it.</Txt>
              <AsyncButton
                title="Save name"
                action={async () => {
                  const to = homeName(rename);
                  if (to.problem) throw Error(to.problem);
                  if (!to.value) throw Error("Type a name first.");
                  let full = false;
                  await attendingPrefsStore.update((all) => {
                    const next = renameList(all, name, to.value!, pairs, new Date());
                    full = !next;
                    return next ?? all;
                  });
                  if (full) throw Error(`Together the two lists have more than ${MAX_PREFS}. Remove some first.`);
                  setRename(null);
                  setEditing(null);
                  setSaid({ message: "Renamed." });
                  router.setParams({ id: cardId(to.value) });
                }}
              />
            </>
          ) : null}
        </>
      ) : loaded ? (
        <EmptyState section>Nothing saved yet.</EmptyState>
      ) : null}
      <MessageFooter>
        {said ? (
          <Toast message={said.message} onUndo={said.gone && said.recoveries === recoveries ? () => undo(said.gone!) : undefined} onClose={stays ? () => setSaid(null) : undefined} />
        ) : null}
      </MessageFooter>
    </Screen>
  );
}
