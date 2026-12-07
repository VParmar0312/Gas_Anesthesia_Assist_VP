/**
 * W-03, W-05 (first part): one case. Tool view first: what it is, what is still owed for ACGME, then the merged
 * checklist grouped by phase in the M-10 colours, with ticks saved on the case.
 */
import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Check,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../../components/ui";
import { Panel } from "../../components/ui/clinical";
import { useStore, workspaceStore } from "../../services/data";
import {
  deriveStatus,
  owed,
  toggleCaseItem,
  GasCase,
} from "../../content/caseWorkspace";
import { sectionStyle } from "../../content/sectionStyle";
import { Highlighted, Legend } from "../../features/CaseChecklist";

const STATUS: Record<string, string> = {
  planned: "Planned",
  prepared: "Prepared",
  done: "Done · fields owed",
  ready: "Ready to file",
  filed: "Filed",
};

export default function CaseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: cases, loaded } = useStore(workspaceStore);
  const c = cases.find((x) => x.id === id);
  if (!c)
    return (
      <Screen title="Case" back>
        <Txt>{loaded ? "This case is no longer saved." : "Loading…"}</Txt>
      </Screen>
    );
  const save = (f: (x: GasCase) => GasCase) =>
    workspaceStore.update((v) => v.map((x) => (x.id === c.id ? f(x) : x)));
  const phases = [...new Set(c.checklist.map((i) => i.phase))];
  const done = c.checklist.filter((i) => i.done).length;
  const missing = owed(c);
  return (
    <Screen
      title={c.draft.procedure ?? "Case"}
      subtitle={`${c.draft.date} · ${STATUS[deriveStatus(c)]}${c.draft.attending ? ` · ${c.draft.attending}` : ""}`}
      back
    >
      {missing.length ? (
        <Notice>{`Still owed for ACGME: ${missing.join(", ")}`}</Notice>
      ) : null}
      <Heading>{`Checklist (${done}/${c.checklist.length})`}</Heading>
      {c.checklist.length ? (
        <Legend titles={phases} />
      ) : (
        <Txt muted>
          No setup matched yet. Open a case setup in the library to add its
          checklist.
        </Txt>
      )}
      {phases.map((ph) => {
        const st = sectionStyle(ph);
        return (
          <Panel
            key={ph}
            title={ph}
            subtitle={st.tag}
            tone={st.tone}
            icon={st.icon}
          >
            {c.checklist.map((it, k) =>
              it.phase !== ph ? null : (
                <Check
                  key={k}
                  label={it.text}
                  labelNode={<Highlighted text={it.text} tone={st.tone} />}
                  checked={it.done}
                  onPress={() =>
                    void save((x) => toggleCaseItem(x, k, new Date()))
                  }
                />
              ),
            )}
          </Panel>
        );
      })}
      {c.setupIds.map((s) => (
        <Button
          key={s}
          subtle
          title="Open the full case setup"
          onPress={() => router.push(`/library/${s}`)}
        />
      ))}
      <Heading>History</Heading>
      {c.history.map((h, k) => (
        <Txt
          key={k}
          muted
          size={13}
        >{`${h.at.slice(0, 16).replace("T", " ")} · ${h.added}`}</Txt>
      ))}
      <AsyncButton
        danger
        title="Delete this case"
        action={async () => {
          await workspaceStore.update((v) => v.filter((x) => x.id !== c.id));
          router.back();
        }}
      />
    </Screen>
  );
}
