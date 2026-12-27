/**
 * M-13, M-14: "My checklists": favourited setup checklists, the resident's own lists, and import by pasting text.
 * Pasted text is de-identified on the device before it is kept (D-07); the paste itself is not stored.
 * S-046: a new list from nothing, and each list's use on cases.
 * S-514: while Gas is locked the lists open and tick, so a checklist is at hand in the room; whose they are, their use on
 * cases, New checklist and Import wait for the unlock.
 */
import React, { useState } from "react";
import { useCaseRouter } from "../../features/case/usePageCase";
import {
  AsyncButton,
  Button,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
  EmptyState,
} from "../../components/ui";
import { catalog } from "../../content/catalog";
import { checklistFor } from "../../content/caseChecklists";
import {
  itemCount,
  listUsage,
  progressText,
  skippedText,
  newChecklist,
  parseChecklistText,
  usageLine,
} from "../../content/myChecklists";
import { lockedTitle, setupChanged, tagLine } from "../../content/checklistVersions";
import { describeTaken } from "../../content/planCheck";
import {
  myChecklistStore,
  preferencesStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { RelatedRow } from "../../features/Discovery";
import { Private, useLock } from "../../features/AppLock";
import { StoreHealth } from "../../features/StoreHealth";

/**
 * U2.3c (D-60): an import that removed identifiers is a caution (amber, with its icon); "Imported ..." is slate. S-872: so
 * is one that left lines out.
 */
const REMOVED = "Removed: ";
const count = (n: number) => `${n} item${n === 1 ? "" : "s"}`;

export default function MyChecklists() {
  const router = useCaseRouter();
  const { locked } = useLock();
  const { data: lists, loaded, error } = useStore(myChecklistStore);
  const { data: p } = useStore(preferencesStore);
  const [title, setTitle] = useState("");
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState("");
  const [cut, setCut] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newItems, setNewItems] = useState("");
  const { data: cases } = useStore(workspaceStore);
  const favorites = catalog.filter(
    (e) => p.favorites.includes(e.id) && checklistFor(e.id),
  );
  return (
    <Screen
      title="My checklists"
      back
    >
      <StoreHealth />
      {note ? <Notice caution={cut || note.includes(REMOVED)}>{note}</Notice> : null}
      <Private fallback={null}>
      <Button
        title="New checklist"
        subtle={creating}
        expanded={creating}
        onPress={() => setCreating((v) => !v)}
      />
      {creating ? (
        <>
          <Field
            label="Name"
            value={newTitle}
            onChange={(v) => setNewTitle(v.slice(0, 120))}
            autoFocus
          />
          <Field
            label="Items, one per line (optional)"
            value={newItems}
            onChange={setNewItems}
            multiline
          />
          <Txt muted role="secondary">
            A line ending in “:” starts a phase (“Before:”, “Induction:”).
            Names, dates and record numbers are removed on this phone before
            anything is saved.
          </Txt>
          <AsyncButton
            title="Create checklist"
            action={async () => {
              if (!loaded) throw Error("Your lists are still loading.");
              const id = `my-${Date.now()}`;
              const { list, removed, skipped } = newChecklist(
                newTitle,
                newItems,
                id,
                new Date(),
              );
              await myChecklistStore.update((v) => [list, ...v]);
              setNewTitle("");
              setNewItems("");
              setCreating(false);
              setNote("");
              // D-83: what was removed or left out is said on the list just opened, not left behind on this screen.
              // Categories only ("1 name"), never the removed text.
              const said = (
                (removed.length
                  ? `Removed before saving: ${describeTaken(removed)}.`
                  : "") + skippedText(skipped)
              ).trim();
              router.push({
                pathname: "/my-checklists/[id]",
                params: said ? { id: list.id, note: said } : { id: list.id },
              });
            }}
          />
        </>
      ) : null}
      </Private>
      <Heading>Your lists</Heading>
      {lists.length ? (
        lists.map((l) => {
          const n = itemCount(l);
          const d = l.phases.reduce(
            (k, ph) => k + ph.items.filter((i) => i.done).length,
            0,
          );
          const u = listUsage(l.id, cases);
          return (
            <React.Fragment key={l.id}>
              <Button
                subtle
                title={`${locked ? lockedTitle(lists, l) : l.title} · ${progressText(d, n)}`}
                onPress={() => router.push(`/my-checklists/${l.id}`)}
              />
              {locked ? null : <Txt muted role="secondary">
                {[
                  usageLine(u),
                  l.versionOf && tagLine(l) ? `Version for ${tagLine(l)}` : "",
                  l.from && setupChanged(l, checklistFor(l.from))
                    ? "Gas updated its setup"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Txt>}
            </React.Fragment>
          );
        })
      ) : loaded && !error ? (
        <EmptyState
          spot="clipboard"
          title="No lists yet"
          detail={
            locked
              ? "Unlock Gas to add one."
              : "Tap “New checklist”, open any case setup and tap “Make it mine”, or paste a list below."
          }
        />
      ) : null}
      <Private fallback={null}>
      <Heading>Favorite setup checklists</Heading>
      {favorites.length ? (
        favorites.map((e) => <RelatedRow key={e.id} entry={e} />)
      ) : (
        <EmptyState section>Tap the star at the top of a case setup to keep it here.</EmptyState>
      )}
      </Private>
      <Private>
      <Heading>Import a checklist</Heading>
      <Txt muted role="secondary">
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
          const { list, removed, skipped } = parseChecklistText(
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
              (removed.length
                ? ` ${REMOVED}${describeTaken(removed)}.`
                : "") +
              skippedText(skipped),
          );
          setCut(skipped > 0);
        }}
      />
      </Private>
    </Screen>
  );
}
