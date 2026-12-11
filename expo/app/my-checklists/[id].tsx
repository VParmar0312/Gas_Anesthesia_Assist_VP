/** M-14: one of the resident's own checklists: tick (saved), add, remove, reset, delete. */
import React, { useState } from "react";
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
  MyChecklist,
  removeItem,
  resetTicks,
  toggleItem,
} from "../../content/myChecklists";
import { describeFindings } from "../../utils/deidentify";
import { myChecklistStore, useStore } from "../../services/data";
import { Highlighted, Legend } from "../../features/CaseChecklist";
import { catalog } from "../../content/catalog";
import { StoreHealth } from "../../features/StoreHealth";

export default function MyChecklistScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: lists, loaded, error } = useStore(myChecklistStore);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const list = lists.find((l) => l.id === id);
  if (!list)
    return (
      <Screen title="Checklist" back>
        {error ? (
          <StoreHealth />
        ) : (
          <Txt>{loaded ? "This checklist is no longer saved." : "Loading…"}</Txt>
        )}
      </Screen>
    );
  const save = (f: (l: MyChecklist) => MyChecklist) =>
    myChecklistStore.update((v) => v.map((l) => (l.id === list.id ? f(l) : l)));
  const n = list.phases.reduce((k, ph) => k + ph.items.length, 0);
  const d = list.phases.reduce(
    (k, ph) => k + ph.items.filter((i) => i.done).length,
    0,
  );
  const source = list.from
    ? catalog.find((e) => e.id === list.from)
    : undefined;
  return (
    <Screen title={list.title} subtitle={`${d} of ${n} done`} back>
      {note ? <Notice>{note}</Notice> : null}
      {source ? (
        <Button
          subtle
          title={`Copied from: ${source.title}`}
          onPress={() => router.push(`/library/${source.id}`)}
        />
      ) : null}
      <Legend titles={list.phases.map((ph) => ph.phase)} />
      <Button
        subtle
        title={editing ? "Done editing" : "Edit items"}
        onPress={() => setEditing((v) => !v)}
      />
      {list.phases.map((ph, pi) => {
        const st = sectionStyle(ph.phase);
        return (
          <Panel
            key={`${ph.phase}-${pi}`}
            title={ph.phase}
            subtitle={st.tag}
            tone={st.tone}
            icon={st.icon}
          >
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
                {editing ? (
                  <Button
                    subtle
                    danger
                    title="Remove this item"
                    onPress={() =>
                      void save((l) => removeItem(l, pi, ii, new Date()))
                    }
                  />
                ) : null}
              </React.Fragment>
            ))}
            {editing ? (
              <>
                <Field
                  label={`Add to ${ph.phase}`}
                  value={draft[pi] ?? ""}
                  onChange={(v) => setDraft((x) => ({ ...x, [pi]: v }))}
                />
                <AsyncButton
                  title="Add item"
                  action={async () => {
                    let removed: ReturnType<typeof addItem>["removed"] = [];
                    await save((l) => {
                      const r = addItem(l, pi, draft[pi] ?? "", new Date());
                      removed = r.removed;
                      return r.list;
                    });
                    setDraft((x) => ({ ...x, [pi]: "" }));
                    setNote(
                      removed.length
                        ? `Removed before saving: ${describeFindings(removed)}.`
                        : "",
                    );
                  }}
                />
              </>
            ) : null}
          </Panel>
        );
      })}
      <Heading>List</Heading>
      <AsyncButton
        title="Untick everything"
        action={() => save((l) => resetTicks(l, new Date()))}
      />
      <AsyncButton
        danger
        title="Delete this checklist"
        action={async () => {
          await myChecklistStore.update((v) =>
            v.filter((l) => l.id !== list.id),
          );
          router.back();
        }}
      />
    </Screen>
  );
}
