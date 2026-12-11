/**
 * M-13, M-14: "My checklists": favourited setup checklists, the resident's own lists, and import by pasting text.
 * Pasted text is de-identified on the device before it is kept (D-07); the paste itself is not stored.
 */
import React, { useState } from "react";
import { useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../../components/ui";
import { EmptyState } from "../../components/ui/clinical";
import { catalog } from "../../content/catalog";
import { checklistFor } from "../../content/caseChecklists";
import { parseChecklistText } from "../../content/myChecklists";
import { describeFindings } from "../../utils/deidentify";
import {
  myChecklistStore,
  preferencesStore,
  useStore,
} from "../../services/data";
import { EntryRow } from "../../features/Discovery";
import { StoreHealth } from "../../features/StoreHealth";

const count = (n: number) => `${n} item${n === 1 ? "" : "s"}`;

export default function MyChecklists() {
  const router = useRouter();
  const { data: lists, loaded, error } = useStore(myChecklistStore);
  const { data: p } = useStore(preferencesStore);
  const [title, setTitle] = useState("");
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");
  const favorites = catalog.filter(
    (e) => p.favorites.includes(e.id) && checklistFor(e.id),
  );
  return (
    <Screen
      title="My checklists"
      subtitle="Favourites, your own lists and imports"
      back
    >
      <StoreHealth />
      {note ? <Notice>{note}</Notice> : null}
      <Heading>Your lists</Heading>
      {lists.length ? (
        lists.map((l) => {
          const n = l.phases.reduce((k, ph) => k + ph.items.length, 0);
          const d = l.phases.reduce(
            (k, ph) => k + ph.items.filter((i) => i.done).length,
            0,
          );
          return (
            <Button
              key={l.id}
              subtle
              title={`${l.title} · ${d}/${count(n)}`}
              onPress={() => router.push(`/my-checklists/${l.id}`)}
            />
          );
        })
      ) : loaded && !error ? (
        <EmptyState
          title="No lists yet"
          detail="Open any case setup and tap “Copy to my checklists”, or paste a list below."
          icon="check"
        />
      ) : null}
      <Heading>Favourite setup checklists</Heading>
      {favorites.length ? (
        favorites.map((e) => <EntryRow key={e.id} entry={e} />)
      ) : (
        <Txt muted size={13}>
          Tap “☆ Favorite checklist” on a case setup to keep it here.
        </Txt>
      )}
      <Heading>Import a checklist</Heading>
      <Txt muted size={13}>
        Paste one item per line. A line ending in “:” starts a section (“Room:”,
        “Drugs:”). Bullets, numbers and checkboxes are removed. Names, dates and
        record numbers are removed on this phone before anything is saved.
      </Txt>
      <Field
        label="Title"
        value={title}
        onChange={(v) => setTitle(v.slice(0, 120))}
      />
      <Field
        label="Checklist text"
        value={pasted}
        onChange={setPasted}
        multiline
      />
      <AsyncButton
        title="Import"
        action={async () => {
          if (!loaded) throw Error("Your lists are still loading.");
          if (!pasted.trim()) throw Error("Paste a checklist first.");
          const id = `my-${Date.now()}`;
          const { list, removed } = parseChecklistText(
            pasted,
            title,
            id,
            new Date(),
          );
          if (!list.phases.length)
            throw Error("No items found in the pasted text.");
          await myChecklistStore.update((v) => [list, ...v]);
          setPasted("");
          setTitle("");
          setNote(
            `Imported “${list.title}” with ${count(list.phases.reduce((k, ph) => k + ph.items.length, 0))}.` +
              (removed.length ? ` Removed: ${describeFindings(removed)}.` : ""),
          );
        }}
      />
    </Screen>
  );
}
