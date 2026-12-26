/**
 * M-14: one of the resident's own checklists: tick (saved), add, remove, reset, delete.
 * S-046 (packet 029 §1): rename, edit an item, add a phase, Move up / Move down for items and phases, collapse each
 * phase (remembered with the list), duplicate, and delete with Undo. Typed text is de-identified first (D-07).
 * S-047: what Gas changed in the setup it was copied from, and versions per attending or site
 * (features/ChecklistVersions.tsx).
 * D-83 quality pass: rename and delete a phase; Undo for Remove, Delete phase and Untick everything (pinned at the
 * bottom); empty or over-limit typing says why instead of doing nothing; each phase and item is a memoised row, so a
 * tick re-renders one row, not every row of a 200-item list.
 * S-514: while Gas is locked the list opens, folds and ticks; editing, versions, Duplicate and Delete wait for the unlock.
 */
import React, { useCallback, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useCaseRouter } from "../../features/case/usePageCase";
import {
  AsyncButton,
  Button,
  Check,
  Field,
  Notice,
  Screen,
  ScreenFooter,
  Txt,
  EmptyState,
  ScreenSkeleton,
} from "../../components/ui";
import { useLoadingHold } from "../../components/ui/useLoadingHold";
import { Panel } from "../../components/ui/clinical";
import { sectionStyle } from "../../content/sectionStyle";
import {
  addItem,
  addPhase,
  DeletedList,
  deleteList,
  duplicateList,
  editItem,
  itemCount,
  listUsage,
  ListUndo,
  MAX_ITEMS,
  moveItem,
  movePhase,
  MyChecklist,
  MyItem,
  MyPhase,
  removeItem,
  removePhase,
  renameList,
  renamePhase,
  resetTicks,
  restoreList,
  setAllCollapsed,
  setPhaseCollapsed,
  toggleItem,
  undoEdit,
  usageLine,
  withUndo,
} from "../../content/myChecklists";
import { describeTaken, type Taken } from "../../content/planCheck";
import {
  myChecklistStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { Highlighted, Legend } from "../../features/CaseChecklist";
import { catalog } from "../../content/catalog";
import { StoreHealth } from "../../features/StoreHealth";
import { GasUpdates, ListVersions } from "../../features/ChecklistVersions";
import { Private, useLock } from "../../features/AppLock";
import { lockedTitle } from "../../content/checklistVersions";

const row = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;
/** S-596: round a button in a row, so that the reason it gives when a save is refused is no wider than the screen. */
const whole = { gap: 8, maxWidth: "100%" } as const;
const removedNote = (removed: Taken[]) =>
  removed.length ? `Removed before saving: ${describeTaken(removed)}.` : "";
const short = (t: string) => (t.length > 40 ? `${t.slice(0, 39)}…` : t);
const doneCount = (l: MyChecklist) =>
  l.phases.reduce((k, ph) => k + ph.items.filter((i) => i.done).length, 0);

type Save = (f: (l: MyChecklist) => MyChecklist) => Promise<void>;
type SaveTyped = (
  f: (l: MyChecklist) => { list: MyChecklist; removed: Taken[] },
) => Promise<void>;
type Undoable = (f: (l: MyChecklist) => MyChecklist, what: string) => void;
type ItemEditor = { p: number; i: number; text: string } | null;

/** One item: its tick and, while editing, Edit / Move up / Move down / Remove or the open editor. */
const ItemRow = React.memo(function ItemRow({
  it,
  pi,
  ii,
  last,
  tone,
  editing,
  editorText,
  save,
  saveTyped,
  setItem,
  setDraft,
  undoable,
  onlyItem,
}: {
  it: MyItem;
  pi: number;
  ii: number;
  last: boolean;
  tone: ReturnType<typeof sectionStyle>["tone"];
  editing: boolean;
  /** The open editor's text when this item is being edited, else null. */
  editorText: string | null;
  save: Save;
  saveTyped: SaveTyped;
  setItem: React.Dispatch<React.SetStateAction<ItemEditor>>;
  setDraft: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  undoable: Undoable;
  onlyItem: boolean;
}) {
  return (
    <>
      <Check
        label={it.text}
        labelNode={<Highlighted text={it.text} tone={tone} />}
        checked={it.done}
        onPress={() => void save((l) => toggleItem(l, pi, ii, new Date()))}
      />
      {editing && editorText !== null ? (
        <>
          <Field
            label="Item text"
            value={editorText}
            onChange={(v) => setItem({ p: pi, i: ii, text: v })}
            autoFocus
          />
          <View style={row}>
            <View style={whole}>
              <AsyncButton
                title="Save item"
                action={async () => {
                  if (!editorText.trim())
                    throw Error("An item needs words. To delete it, tap Remove.");
                  await saveTyped((l) =>
                    editItem(l, pi, ii, editorText, new Date()),
                  );
                  setItem(null);
                }}
              />
            </View>
            <Button
              plain
              title="Cancel"
              label="Cancel editing this item"
              onPress={() => setItem(null)}
            />
          </View>
        </>
      ) : editing ? (
        <View style={row}>
          <Button
            subtle
            title="Edit"
            label={`Edit: ${it.text}`}
            onPress={() => setItem({ p: pi, i: ii, text: it.text })}
          />
          <Button
            subtle
            title="Move up"
            label={`Move up: ${it.text}`}
            disabled={ii === 0}
            onPress={() => {
              setItem(null);
              void save((l) => moveItem(l, pi, ii, -1, new Date()));
            }}
          />
          <Button
            subtle
            title="Move down"
            label={`Move down: ${it.text}`}
            disabled={last}
            onPress={() => {
              setItem(null);
              void save((l) => moveItem(l, pi, ii, 1, new Date()));
            }}
          />
          <Button
            subtle
            danger
            title="Remove"
            label={`Remove: ${it.text}`}
            onPress={() => {
              setItem(null);
              // The last item's removal drops its phase, which moves the phases after it.
              if (onlyItem) setDraft({});
              undoable(
                (l) => removeItem(l, pi, ii, new Date()),
                `Removed “${short(it.text)}”.`,
              );
            }}
          />
        </View>
      ) : null}
    </>
  );
});

/** One phase: header (tap to fold), phase actions while editing, its items and its add field. */
const PhaseBlock = React.memo(function PhaseBlock({
  ph,
  pi,
  first,
  lastPhase,
  several,
  editing,
  locked,
  editor,
  draft,
  renaming,
  save,
  saveTyped,
  setItem,
  setDraft,
  setRenaming,
  undoable,
  addTo,
  setNote,
}: {
  ph: MyPhase;
  pi: number;
  first: boolean;
  lastPhase: boolean;
  several: boolean;
  editing: boolean;
  locked: boolean;
  /** The open item editor if it is in this phase. */
  editor: ItemEditor;
  draft: string;
  /** The phase-name editor's text when this phase is being renamed, else null. */
  renaming: string | null;
  save: Save;
  saveTyped: SaveTyped;
  setItem: React.Dispatch<React.SetStateAction<ItemEditor>>;
  setDraft: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  setRenaming: React.Dispatch<
    React.SetStateAction<{ p: number; text: string } | null>
  >;
  undoable: Undoable;
  addTo: (pi: number, text: string) => Promise<void>;
  setNote: (note: string) => void;
}) {
  const st = sectionStyle(ph.phase);
  const done = ph.items.filter((i) => i.done).length;
  return (
    <Panel
      title={ph.phase}
      subtitle={`${st.tag} · ${done}/${ph.items.length}`}
      tone={st.tone}
      icon={st.icon}
      collapsible
      glance={ph.items[0]?.text}
      open={!ph.collapsed}
      onToggle={(open) => void save((l) => setPhaseCollapsed(l, pi, !open))}
    >
      {editing && renaming !== null ? (
        <>
          <Field
            label="Phase name"
            value={renaming}
            onChange={(v) => setRenaming({ p: pi, text: v.slice(0, 60) })}
            autoFocus
          />
          <View style={row}>
            <View style={whole}>
              <AsyncButton
                title="Save phase name"
                action={async () => {
                  if (!renaming.trim()) throw Error("Type a phase name first.");
                  await saveTyped((l) =>
                    renamePhase(l, pi, renaming, new Date()),
                  );
                  setRenaming(null);
                }}
              />
            </View>
            <Button
              plain
              title="Cancel"
              label="Cancel renaming this phase"
              onPress={() => setRenaming(null)}
            />
          </View>
        </>
      ) : editing ? (
        <View style={row}>
          <Button
            subtle
            title="Rename phase"
            label={`Rename phase: ${ph.phase}`}
            onPress={() => {
              setItem(null);
              setRenaming({ p: pi, text: ph.phase });
            }}
          />
          {several ? (
            <>
              <Button
                subtle
                title="Move phase up"
                label={`Move phase up: ${ph.phase}`}
                disabled={first}
                onPress={() => {
                  // S-046 review: editors and add fields are tracked by position, so a move closes them.
                  setItem(null);
                  setDraft({});
                  void save((l) => movePhase(l, pi, -1, new Date()));
                }}
              />
              <Button
                subtle
                title="Move phase down"
                label={`Move phase down: ${ph.phase}`}
                disabled={lastPhase}
                onPress={() => {
                  // S-046 review: editors and add fields are tracked by position, so a move closes them.
                  setItem(null);
                  setDraft({});
                  void save((l) => movePhase(l, pi, 1, new Date()));
                }}
              />
            </>
          ) : null}
          <Button
            subtle
            danger
            title="Delete phase"
            label={`Delete phase: ${ph.phase}`}
            onPress={() => {
              setItem(null);
              setDraft({});
              undoable(
                (l) => removePhase(l, pi, new Date()),
                `Deleted the phase “${short(ph.phase)}”${ph.items.length ? ` and its ${ph.items.length} item${ph.items.length === 1 ? "" : "s"}` : ""}.`,
              );
            }}
          />
        </View>
      ) : null}
      {ph.items.map((it, ii) => (
        <ItemRow
          key={ii}
          it={it}
          pi={pi}
          ii={ii}
          last={ii === ph.items.length - 1}
          tone={st.tone}
          editing={editing}
          editorText={editor && editor.i === ii ? editor.text : null}
          save={save}
          saveTyped={saveTyped}
          setItem={setItem}
          setDraft={setDraft}
          undoable={undoable}
          onlyItem={ph.items.length === 1}
        />
      ))}
      {editing || (ph.items.length === 0 && !locked) ? (
        <AddField
          pi={pi}
          phase={ph.phase}
          draft={draft}
          setDraft={setDraft}
          addTo={addTo}
          setNote={setNote}
        />
      ) : null}
    </Panel>
  );
});

/** "Add to <phase>": the button or Return adds the typed item. */
function AddField({
  pi,
  phase,
  draft,
  setDraft,
  addTo,
  setNote,
}: {
  pi: number;
  phase: string;
  draft: string;
  setDraft: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  addTo: (pi: number, text: string) => Promise<void>;
  setNote: (note: string) => void;
}) {
  return (
    <>
      <Field
        label={`Add to ${phase}`}
        value={draft}
        onChange={(v) => setDraft((x) => ({ ...x, [pi]: v }))}
        onSubmit={() => {
          if (draft.trim())
            void addTo(pi, draft).catch((e: Error) => setNote(e.message));
        }}
      />
      <AsyncButton
        title="Add item"
        label={`Add item to ${phase}`}
        action={() => addTo(pi, draft)}
      />
    </>
  );
}

export default function MyChecklistScreen() {
  const { id, note: arrived } = useLocalSearchParams<{
    id: string;
    /** D-83: what the de-identifier removed while the list was made on My checklists (categories only). */
    note?: string;
  }>();
  const router = useCaseRouter();
  const { data: lists, loaded, error } = useStore(myChecklistStore);
  const ready = useLoadingHold(loaded);
  const { data: cases } = useStore(workspaceStore);
  const { locked } = useLock();
  const [edit, setEditing] = useState(false);
  const editing = edit && !locked;
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [note, setNote] = useState(arrived ?? "");
  const [name, setName] = useState<string | null>(null);
  const [phaseName, setPhaseName] = useState("");
  const [item, setItem] = useState<ItemEditor>(null);
  const [renaming, setRenaming] = useState<{ p: number; text: string } | null>(
    null,
  );
  const [deleted, setDeleted] = useState<DeletedList | null>(null);
  const [undo, setUndo] = useState<ListUndo | null>(null);
  // Stable across renders (they read the list from the store, not from this render), so memoised rows stay put.
  const write = useCallback<Save>(
    async (f) => {
      await myChecklistStore.update((v) =>
        v.map((l) => (l.id === id ? f(l) : l)),
      );
      setUndo(null);
    },
    [id],
  );
  /** A tick, a move or a fold: StoreHealth at the top of the page says when the phone refused it (S-596). */
  const save = useCallback<Save>((f) => write(f).catch(() => undefined), [write]);
  /** Runs an edit that de-identifies typed text, then says what was removed (or clears the note). */
  const saveTyped = useCallback<SaveTyped>(
    async (f) => {
      let removed: Taken[] = [];
      await write((l) => {
        const r = f(l);
        removed = r.removed;
        return r.list;
      });
      setNote(removedNote(removed));
    },
    [write],
  );
  /** An edit that can lose work (Remove, Delete phase, Untick everything) offers Undo at the bottom of the screen. */
  const undoable = useCallback<Undoable>(
    (f, what) => {
      let u: ListUndo | null = null;
      void myChecklistStore
        .update((v) =>
          v.map((l) => {
            if (l.id !== id) return l;
            const r = withUndo(l, f, what);
            u = r.undo;
            return r.list;
          }),
        )
        .then(() => setUndo(u))
        // A refused write is reported by StoreHealth (Y-07b), and the Undo of the edit before it stays.
        .catch(() => undefined);
    },
    [id],
  );
  const addTo = useCallback(
    async (pi: number, text: string) => {
      if (!text.trim()) throw Error("Type the item first.");
      const now = myChecklistStore.snapshot().data.find((l) => l.id === id);
      if (now && itemCount(now) >= MAX_ITEMS)
        throw Error(`A list holds up to ${MAX_ITEMS} items.`);
      await saveTyped((l) => addItem(l, pi, text, new Date()));
      setDraft((x) => ({ ...x, [pi]: "" }));
    },
    [id, saveTyped],
  );
  const titleOf = (l: MyChecklist) => (locked ? lockedTitle(lists, l) : l.title);
  const list = lists.find((l) => l.id === id);
  if (!list || !ready)
    return (
      <Screen title="Checklist" back>
        {error ? (
          <StoreHealth />
        ) : deleted ? (
          <>
            <StoreHealth />
            <Notice appear>
              {`Deleted “${titleOf(deleted.list)}”.` +
                (() => {
                  const k = lists.filter(
                    (l) => l.versionOf === deleted.list.id,
                  ).length;
                  return k
                    ? ` Its ${k} version${k === 1 ? " stays" : "s stay"} in My checklists.`
                    : "";
                })()}
            </Notice>
            <Button
              title="Undo delete"
              label={`Undo delete: ${titleOf(deleted.list)}`}
              // S-595: a write the phone refuses is reported by StoreHealth, and the Undo stays.
              onPress={() => {
                const d = deleted;
                void myChecklistStore.update((v) => restoreList(v, d)).then(
                  () => setDeleted(null),
                  () => undefined,
                );
              }}
            />
            <Button
              subtle
              title="Back to My checklists"
              onPress={() => router.replace("/my-checklists")}
            />
          </>
        ) : ready ? (
          <Txt>This checklist is no longer saved.</Txt>
        ) : (
          <ScreenSkeleton shape="rows" label="Loading your checklist" />
        )}
      </Screen>
    );
  const n = itemCount(list);
  const d = doneCount(list);
  const source = list.from
    ? catalog.find((e) => e.id === list.from)
    : undefined;
  const allCollapsed =
    list.phases.length > 0 && list.phases.every((ph) => ph.collapsed);
  return (
    <Screen
      title={titleOf(list)}
      subtitle={[n ? `${d} of ${n} done` : "No items yet", locked ? "" : usageLine(listUsage(list.id, cases))].filter(Boolean).join(" · ")}
      back
    >
      <StoreHealth />
      {note ? <Notice caution>{note}</Notice> : null}
      {source ? (
        <Button
          subtle
          title={`Copied from: ${source.title}`}
          onPress={() => router.push(`/library/${source.id}`)}
        />
      ) : null}
      <Private fallback={null}><GasUpdates list={list} /></Private>
      {list.phases.length ? (
        <Legend titles={list.phases.map((ph) => ph.phase)} />
      ) : null}
      <View style={row}>
        {locked ? null : <Button
          subtle
          title={editing ? "Done editing" : "Edit list"}
          expanded={editing}
          onPress={() => {
            setEditing((v) => !v);
            setItem(null);
            setName(null);
            setRenaming(null);
          }}
        />}
        {list.phases.length ? (
          <Button
            subtle
            title={allCollapsed ? "Expand all" : "Collapse all"}
            expanded={!allCollapsed}
            onPress={() => void save((l) => setAllCollapsed(l, !allCollapsed))}
          />
        ) : null}
      </View>
      {editing ? (
        <>
          <Field
            label="Checklist name"
            value={name ?? list.title}
            onChange={(v) => setName(v.slice(0, 120))}
          />
          <AsyncButton
            title="Save name"
            action={async () => {
              if (!(name ?? list.title).trim())
                throw Error("Type a name first.");
              await saveTyped((l) =>
                renameList(l, name ?? l.title, new Date()),
              );
              setName(null);
            }}
          />
        </>
      ) : null}
      {list.phases.length === 0 ? (
        <>
          <EmptyState section>
            {locked
              ? "This list is empty."
              : editing
              ? "This list is empty. Add the first item, or add a phase below."
              : "This list is empty. Add the first item; add phases with Edit list."}
          </EmptyState>
          {locked ? null : <AddField
            pi={0}
            phase="Checklist"
            draft={draft[0] ?? ""}
            setDraft={setDraft}
            addTo={addTo}
            setNote={setNote}
          />}
        </>
      ) : null}
      {list.phases.map((ph, pi) => (
        <PhaseBlock
          key={`${ph.phase}-${pi}`}
          ph={ph}
          pi={pi}
          first={pi === 0}
          lastPhase={pi === list.phases.length - 1}
          several={list.phases.length > 1}
          editing={editing}
          locked={locked}
          editor={item && item.p === pi ? item : null}
          draft={draft[pi] ?? ""}
          renaming={renaming && renaming.p === pi ? renaming.text : null}
          save={save}
          saveTyped={saveTyped}
          setItem={setItem}
          setDraft={setDraft}
          setRenaming={setRenaming}
          undoable={undoable}
          addTo={addTo}
          setNote={setNote}
        />
      ))}
      {editing ? (
        <>
          <Field
            label="New phase"
            value={phaseName}
            onChange={(v) => setPhaseName(v.slice(0, 60))}
          />
          <AsyncButton
            title="Add phase"
            action={async () => {
              if (!phaseName.trim()) throw Error("Type a phase name first.");
              await saveTyped((l) => addPhase(l, phaseName, new Date()));
              setPhaseName("");
            }}
          />
        </>
      ) : null}
      <ListVersions key={list.id} list={list} />
      {d > 0 ? (
        <Button
          subtle
          title="Untick everything"
          label={`Untick everything: ${d} ticked`}
          onPress={() =>
            undoable(
              (l) => resetTicks(l, new Date()),
              `Unticked ${d} item${d === 1 ? "" : "s"}.`,
            )
          }
        />
      ) : null}
      <Private fallback={null}>
      <AsyncButton
        subtle
        title="Duplicate this checklist"
        action={async () => {
          const copy = duplicateList(list, `my-${Date.now()}`, new Date());
          await myChecklistStore.update((v) => [copy, ...v]);
          router.push(`/my-checklists/${copy.id}`);
        }}
      />
      <AsyncButton
        danger
        title="Delete this checklist"
        action={async () => {
          let gone: DeletedList | null = null;
          await myChecklistStore.update((v) => {
            const r = deleteList(v, list.id);
            gone = r.deleted;
            return r.lists;
          });
          setEditing(false);
          setUndo(null);
          setDeleted(gone);
        }}
      />
      </Private>
      {undo ? (
        <ScreenFooter>
          <Notice appear glyph={false}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View style={{ flex: 1 }}>
                <Txt>{undo.what}</Txt>
              </View>
              <Button
                subtle
                title="Undo"
                label={`Undo: ${undo.what}`}
                onPress={() => {
                  const u = undo;
                  setUndo(null);
                  // Phases and items are tracked by position; Undo puts positions back, so editors close.
                  setItem(null);
                  setRenaming(null);
                  setDraft({});
                  let undone = false;
                  void myChecklistStore
                    .update((v) => {
                      const r = undoEdit(v, u);
                      undone = r !== v;
                      return r;
                    })
                    .then(() =>
                      setNote(
                        undone
                          ? ""
                          : "The list changed since, so it was not undone.",
                      ),
                    )
                    // S-595: refused, the Undo comes back.
                    .catch(() => setUndo(u));
                }}
              />
            </View>
          </Notice>
        </ScreenFooter>
      ) : null}
    </Screen>
  );
}
