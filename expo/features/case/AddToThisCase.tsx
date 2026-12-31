import React, { useState } from "react";
import { useCaseRouter } from "./usePageCase";
import { AsyncButton, Button, Choice, EmptyState, Field } from "../../components/ui";
import {
  addMyChecklist,
  addPersonalItem,
  type GasCase,
} from "../../content/caseWorkspace";
import { pickVersion, roots } from "../../content/checklistVersions";
import { DICTATION_ENABLED } from "../../content/dictation";
import { isSample } from "../../content/sample";
import {
  acgmeSpellingStore,
  myChecklistStore,
  useStore,
} from "../../services/data";
import { addPreference, prefProblem } from "../../services/attendingNotes";
import { describeTaken } from "../../content/planCheck";
import { AddFromLibrary } from "./AddFromLibrary";
import type { Say } from "./usePageState";
import { counted } from "../../utils/counted";

/**
 * U2.1 (S-076): the case page's "Add to this case" fold: the plan form, an item of the resident's own, a pasted plan,
 * the Library and My checklists. CasePage keeps the <Details> row; this is its body, moved as it was.
 */
export function AddToThisCase({
  c,
  save,
  staff,
  setNote,
}: {
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
  staff: string[];
  setNote: Say;
}) {
  const router = useCaseRouter();
  const { data: lists } = useStore(myChecklistStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [item, setItem] = useState("");
  const [alsoPref, setAlsoPref] = useState("Only this case");
  const [picking, setPicking] = useState(false);
  // U7.3: the welcome sample's attending is made up; nothing is kept under it.
  const attending = isSample(c.draft) ? "" : c.draft.attending.trim();
  return (
    <>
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
          const forAll = !!attending && alsoPref !== "Only this case";
          // U7.3: a note about the person is refused, with the reason, before anything is kept.
          const problem = forAll && prefProblem(attending, item);
          if (problem) throw Error(problem);
          let removed = "";
          await save((x) => {
            const r = addPersonalItem(x, item, staff, now);
            if (r.removed.length) removed = describeTaken(r.removed);
            return r.case;
          });
          let pref = "";
          let refused = false;
          if (forAll) {
            pref = await addPreference(attending, item).then(
              () => ` Saved to ${attending}'s preferences.`,
              (e: Error) => ((refused = true), ` ${e.message}`),
            );
          }
          // S-654: words typed while it saved are the next item.
          setItem((now) => (now === item ? "" : now));
          setNote(
            `Added.${pref}${removed ? ` Removed on this phone: ${removed}.` : ""}`,
            undefined,
            false,
            !!removed || refused,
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
      {/* D-82: dictated pre-charting moves to 3.0-1; in 2.0 a plan is pasted. */}
      {DICTATION_ENABLED ? (
        <Button
          subtle
          title="Dictate into this case"
          onPress={() =>
            router.push({ pathname: "/pre-chart", params: { into: c.id } })
          }
        />
      ) : null}
      <AddFromLibrary c={c} save={save} setNote={setNote} />
      {/* S-046a (packet 029 §1): "Use one of mine" is the case page's entry to My checklists. It shows even with no
          list saved yet, and then opens My checklists to make one. */}
      <Button
        subtle
        title={picking ? "Hide my checklists" : "Use one of mine"}
        expanded={picking}
        onPress={() => setPicking((p) => !p)}
      />
      {picking && !lists.length ? (
        <>
          <EmptyState section>No checklists of your own yet.</EmptyState>
          <Button
            subtle
            title="Open My checklists"
            onPress={() => router.push("/my-checklists")}
          />
        </>
      ) : null}
      {picking &&
        // S-047: one entry per list; the version that matches this case's attending or site is offered.
        roots(lists).map((root) => {
          const pick = pickVersion(lists, root, c.draft, pairs);
          const l = pick.list;
          return (
            <AsyncButton
              key={root.id}
              title={
                pick.why === "default"
                  ? l.title
                  : `${l.title} (this case's ${pick.why})`
              }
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
                    ? `Added ${counted(n, "item")} from “${l.title}”.`
                    : `Everything in “${l.title}” is already on the case.`,
                );
              }}
            />
          );
        })}
    </>
  );
}
