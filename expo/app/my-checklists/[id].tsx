/**
 * M-14: one of the resident's own checklists: tick (saved), add, remove, reset, delete.
 * S-046 (packet 029 §1): rename, edit an item, add a phase, Move up / Move down for items and phases, collapse each
 * phase (remembered with the list), duplicate, and delete with Undo. Typed text is de-identified first (D-07).
 * S-047: what Gas changed in the setup it was copied from, and versions per attending or site
 * (features/ChecklistVersions.tsx).
 */
import React, { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Check,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../../components/ui";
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
  moveItem,
  movePhase,
  MyChecklist,
  removeItem,
  renameList,
  resetTicks,
  restoreList,
  setAllCollapsed,
  setPhaseCollapsed,
  toggleItem,
  usageLine,
} from "../../content/myChecklists";
import { describeFindings, Finding } from "../../utils/deidentify";
import {
  myChecklistStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { Highlighted, Legend } from "../../features/CaseChecklist";
import { catalog } from "../../content/catalog";
import { StoreHealth } from "../../features/StoreHealth";
import { GasUpdates, ListVersions } from "../../features/ChecklistVersions";

const row = { flexDirection: "row", flexWrap: "wrap", gap: 8 } as const;
const removedNote = (removed: Finding[]) =>
  removed.length ? `Removed before saving: ${describeFindings(removed)}.` : "";

export default function MyChecklistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: lists, loaded, error } = useStore(myChecklistStore);
  const { data: cases } = useStore(workspaceStore);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [phaseName, setPhaseName] = useState("");
  const [item, setItem] = useState<{
    p: number;
    i: number;
    text: string;
  } | null>(null);
  const [deleted, setDeleted] = useState<DeletedList | null>(null);
  const list = lists.find((l) => l.id === id);
  if (!list)
    return (
      <Screen title="Checklist" back>
        {error ? (
          <StoreHealth />
        ) : deleted ? (
          <>
            <Notice appear>{`Deleted “${deleted.list.title}”.`}</Notice>
            <Button
              title="Undo delete"
              label={`Undo delete: ${deleted.list.title}`}
              onPress={() => {
                const d = deleted;
                setDeleted(null);
                void myChecklistStore.update((v) => restoreList(v, d));
              }}
            />
            <Button
              subtle
              title="Back to My checklists"
              onPress={() => router.replace("/my-checklists")}
            />
          </>
        ) : (
          <Txt>
            {loaded ? "This checklist is no longer saved." : "Loading…"}
          </Txt>
        )}
      </Screen>
    );
  const save = (f: (l: MyChecklist) => MyChecklist) =>
    myChecklistStore.update((v) => v.map((l) => (l.id === list.id ? f(l) : l)));
  /** Runs an edit that de-identifies typed text, then says what was removed (or clears the note). */
  const saveTyped = async (
    f: (l: MyChecklist) => { list: MyChecklist; removed: Finding[] },
  ) => {
    let removed: Finding[] = [];
    await save((l) => {
      const r = f(l);
      removed = r.removed;
      return r.list;
    });
    setNote(removedNote(removed));
  };
  const n = itemCount(list);
  const d = list.phases.reduce(
    (k, ph) => k + ph.items.filter((i) => i.done).length,
    0,
  );
  const source = list.from
    ? catalog.find((e) => e.id === list.from)
    : undefined;
  const allCollapsed =
    list.phases.length > 0 && list.phases.every((ph) => ph.collapsed);
  const addField = (pi: number, phase: string) => (
    <>
      <Field
        label={`Add to ${phase}`}
        value={draft[pi] ?? ""}
        onChange={(v) => setDraft((x) => ({ ...x, [pi]: v }))}
      />
      <AsyncButton
        title="Add item"
        action={async () => {
          await saveTyped((l) => addItem(l, pi, draft[pi] ?? "", new Date()));
          setDraft((x) => ({ ...x, [pi]: "" }));
        }}
      />
    </>
  );
  return (
    <Screen
      title={list.title}
      subtitle={`${d} of ${n} done · ${usageLine(listUsage(list.id, cases))}`}
      back
    >
      {note ? <Notice>{note}</Notice> : null}
      {source ? (
        <Button
          subtle
          title={`Copied from: ${source.title}`}
          onPress={() => router.push(`/library/${source.id}`)}
        />
      ) : null}
      <GasUpdates list={list} />
      <Legend titles={list.phases.map((ph) => ph.phase)} />
      <View style={row}>
        <Button
          subtle
          title={editing ? "Done editing" : "Edit items"}
          onPress={() => {
            setEditing((v) => !v);
            setItem(null);
            setName(null);
          }}
        />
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
          <Txt muted>
            This list is empty. Add the first item; add phases while editing.
          </Txt>
          {addField(0, "Checklist")}
        </>
      ) : null}
      {list.phases.map((ph, pi) => {
        const st = sectionStyle(ph.phase);
        return (
          <Panel
            key={`${ph.phase}-${pi}`}
            title={ph.phase}
            subtitle={`${st.tag} · ${ph.items.filter((i) => i.done).length}/${ph.items.length}`}
            tone={st.tone}
            icon={st.icon}
            collapsible
            glance={ph.items[0]?.text}
            open={!ph.collapsed}
            onToggle={(open) =>
              void save((l) => setPhaseCollapsed(l, pi, !open))
            }
          >
            {editing ? (
              <View style={row}>
                <Button
                  subtle
                  title="Move phase up"
                  label={`Move phase up: ${ph.phase}`}
                  disabled={pi === 0}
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
                  disabled={pi === list.phases.length - 1}
                  onPress={() => {
                    // S-046 review: editors and add fields are tracked by position, so a move closes them.
                    setItem(null);
                    setDraft({});
                    void save((l) => movePhase(l, pi, 1, new Date()));
                  }}
                />
              </View>
            ) : null}
            {ph.items.map((it, ii) => (
              <React.Fragment key={ii}>
                <Check
                  label={it.text}
                  labelNode={<Highlighted text={it.text} tone={st.tone} />}
                  checked={it.done}
                  onPress={() =>
                    void save((l) => toggleItem(l, pi, ii, new Date()))
                  }
                />
                {editing && item?.p === pi && item.i === ii ? (
                  <>
                    <Field
                      label="Item text"
                      value={item.text}
                      onChange={(v) => setItem({ ...item, text: v })}
                      autoFocus
                    />
                    <View style={row}>
                      <AsyncButton
                        title="Save item"
                        action={async () => {
                          await saveTyped((l) =>
                            editItem(l, pi, ii, item.text, new Date()),
                          );
                          setItem(null);
                        }}
                      />
                      <Button
                        subtle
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
                      disabled={ii === ph.items.length - 1}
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
                        if (ph.items.length === 1) setDraft({});
                        void save((l) => removeItem(l, pi, ii, new Date()));
                      }}
                    />
                  </View>
                ) : null}
              </React.Fragment>
            ))}
            {editing || ph.items.length === 0 ? addField(pi, ph.phase) : null}
          </Panel>
        );
      })}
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
      <Heading>List</Heading>
      <ListVersions key={list.id} list={list} />
      <AsyncButton
        title="Untick everything"
        action={() => save((l) => resetTicks(l, new Date()))}
      />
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
          setDeleted(gone);
        }}
      />
    </Screen>
  );
}
