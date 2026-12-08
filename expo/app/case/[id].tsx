/**
 * W-03, W-04, W-05: one case. Tool view first: what it is, what is still owed for ACGME, then the merged checklist
 * (setups, the resident's plan, attending preferences, their own items) grouped by phase in the M-10 colours, with
 * ticks saved on the case. W-07: the plan form opens from here (app/case-plan.tsx). "Add to this case" takes a pasted plan, a dictation, one of My checklists, the attending's
 * preferences or a typed item; each input says what it added and can be undone from "What was added".
 */
import { caseMeasures, caseToolLinks } from "../../content/caseSizing";
import React, { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AsyncButton,
  Button,
  Check,
  Choice,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
} from "../../components/ui";
import { Panel } from "../../components/ui/clinical";
import {
  acgmeCaseStore,
  attendingPrefsStore,
  myChecklistStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import {
  addAttendingPrefs,
  addMyChecklist,
  addPersonalItem,
  caseStaff,
  deriveStatus,
  owed,
  removeCaseItem,
  toggleCaseItem,
  undoable,
  undoEvent,
  GasCase,
} from "../../content/caseWorkspace";
import { prefsFor, savePref } from "../../content/attendingPrefs";
import { staffNames } from "../../content/acgme/quickLog";
import { sectionStyle } from "../../content/sectionStyle";
import { describeFindings } from "../../utils/deidentify";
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
  const { data: lists } = useStore(myChecklistStore);
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const [item, setItem] = useState("");
  const [alsoPref, setAlsoPref] = useState("Only this case");
  const [note, setNote] = useState("");
  const [picking, setPicking] = useState(false);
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
  const attending = c.draft.attending.trim();
  const theirs = prefsFor(prefs, attending);
  const prefsOnCase =
    !!theirs &&
    c.checklist.some(
      (i) => i.source === `attending:${theirs.name.toLowerCase()}`,
    );
  const staff = [...staffNames(logged, c.draft), ...caseStaff(cases, prefs)];
  const undo = undoable(c);
  return (
    <Screen
      title={c.draft.procedure ?? "Case"}
      subtitle={`${c.draft.date} · ${STATUS[deriveStatus(c)]}${attending ? ` · ${attending}` : ""}`}
      back
    >
      {note ? <Notice>{note}</Notice> : null}
      {missing.length ? (
        <Notice>{`Still owed for ACGME: ${missing.join(", ")}`}</Notice>
      ) : null}
      {theirs && !prefsOnCase ? (
        <AsyncButton
          title={`Add ${theirs.name}'s preferences (${theirs.items.length})`}
          action={async () => {
            let n = 0;
            await save((x) => {
              const r = addAttendingPrefs(x, theirs, new Date());
              n = r.added;
              return r.case;
            });
            setNote(`Added ${n} from ${theirs.name}'s preferences.`);
          }}
        />
      ) : null}
      <Heading>{`Checklist (${done}/${c.checklist.length})`}</Heading>
      {c.checklist.length ? (
        <Legend titles={phases} />
      ) : (
        <Txt muted>
          No setup matched yet. Add a plan or a checklist below, or open a case
          setup in the library.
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
                <React.Fragment key={k}>
                  <Check
                    label={it.text}
                    labelNode={<Highlighted text={it.text} tone={st.tone} />}
                    checked={it.done}
                    onPress={() =>
                      void save((x) => toggleCaseItem(x, k, new Date()))
                    }
                  />
                  {it.source === "mine" ? (
                    <Button
                      subtle
                      title={`Remove “${it.text.slice(0, 40)}”`}
                      onPress={() =>
                        void save((x) => removeCaseItem(x, k, new Date()))
                      }
                    />
                  ) : null}
                </React.Fragment>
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

      <CaseCalculators c={c} />

      <Heading>Add to this case</Heading>
      <Button
        title={c.planForm ? "Open the plan form" : "Write the plan (form)"}
        onPress={() =>
          router.push({ pathname: "/case-plan", params: { id: c.id } })
        }
      />
      <Field label="An item of your own" value={item} onChange={setItem} />
      {attending ? (
        <Choice
          label="Keep it for"
          options={["Only this case", `Every ${attending} case`]}
          value={alsoPref}
          onChange={setAlsoPref}
        />
      ) : null}
      <AsyncButton
        title="Add the item"
        action={async () => {
          if (!item.trim()) throw Error("Type an item first.");
          const now = new Date();
          let removed = "";
          await save((x) => {
            const r = addPersonalItem(x, item, staff, now);
            if (r.removed.length) removed = describeFindings(r.removed);
            return r.case;
          });
          let pref = "";
          if (attending && alsoPref !== "Only this case") {
            await attendingPrefsStore.update((all) => {
              const r = savePref(all, attending, item, staff, now);
              if (r.added) pref = ` Saved to ${attending}'s preferences.`;
              return r.all;
            });
          }
          setItem("");
          setNote(
            `Added.${pref}${removed ? ` Removed on this phone: ${removed}.` : ""}`,
          );
        }}
      />
      <Button
        subtle
        title="Add a pasted plan"
        onPress={() =>
          router.push({ pathname: "/paste-plan", params: { into: c.id } })
        }
      />
      <Button
        subtle
        title="Dictate into this case"
        onPress={() =>
          router.push({ pathname: "/pre-chart", params: { into: c.id } })
        }
      />
      {lists.length ? (
        <Button
          subtle
          title={picking ? "Hide my checklists" : "Add one of my checklists"}
          onPress={() => setPicking((p) => !p)}
        />
      ) : null}
      {picking &&
        lists.map((l) => (
          <AsyncButton
            key={l.id}
            title={l.title}
            action={async () => {
              let n = 0;
              await save((x) => {
                const r = addMyChecklist(x, l, new Date());
                n = r.added;
                return r.case;
              });
              setPicking(false);
              setNote(
                n
                  ? `Added ${n} items from “${l.title}”.`
                  : `Everything in “${l.title}” is already on the case.`,
              );
            }}
          />
        ))}

      <Heading>What was added</Heading>
      {c.history.map((h, k) => (
        <React.Fragment key={k}>
          <Txt
            muted
            size={13}
          >{`${h.at.slice(0, 16).replace("T", " ")} · ${h.added}${h.undone ? " (undone)" : ""}`}</Txt>
          {undo.includes(k) ? (
            <Button
              subtle
              title={`Undo: ${h.added}`}
              onPress={() => void save((x) => undoEvent(x, k, new Date()))}
            />
          ) : null}
        </React.Fragment>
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

/** W-06: calculators that take this case's weight or height, opened with them filled in. */
function CaseCalculators({ c }: { c: GasCase }) {
  const router = useRouter();
  const m = caseMeasures(c);
  const links = caseToolLinks(m);
  return (
    <>
      <Heading>Calculators for this case</Heading>
      {links.length ? (
        <>
          <Txt muted size={14}>
            {`From the plan: ${m.evidence.join(", ")}. Calculators that use these open with them filled in.`}
          </Txt>
          {links.map((l) => (
            <Button
              key={l.toolId}
              subtle
              title={l.title}
              onPress={() =>
                l.pathname
                  ? router.push({
                      pathname: l.pathname as never,
                      params: l.params,
                    })
                  : router.push({
                      pathname: "/tool/[id]",
                      params: { id: l.toolId, ...l.params },
                    })
              }
            />
          ))}
        </>
      ) : (
        <Txt muted size={14}>
          {
            "Add a weight (with kg or lb) or a height to the plan form’s patient note, and the calculators here open with it filled in."
          }
        </Txt>
      )}
    </>
  );
}
