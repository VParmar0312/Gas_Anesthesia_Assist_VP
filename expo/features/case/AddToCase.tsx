import React, { useContext, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice } from "../../components/ui";
import { useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { caseName } from "../../content/caseName";
import { caseForPage, currentCase } from "../../content/caseNow";
import {
  addChecklist,
  addLibraryRef,
  onCase,
} from "../../content/caseWorkspace";
import type { CaseChecklist } from "../../content/caseChecklists";
import { partOfCaseChecklist } from "../../content/myChecklists";
import { feel } from "../../services/haptics";
import { Private } from "../AppLock";
import { markRoom } from "./saveCase";
import { InRoom } from "./usePageState";

/**
 * S-054 (owner feedback run 137; IA §4 "contextual Add to case when a case is open"): on a Library, drug or tool page,
 * one button puts the page on today's case (or tomorrow's, the evening before) as an item of the resident's own,
 * linked back here. Shown only while such a case is open; nothing is added without this tap (D-51). Once added, the
 * button opens the case instead.
 */
export function AddToCase({
  entry,
  title = "Add to case",
  caseId,
}: {
  entry: { id: string; title: string; kind?: string };
  /**
   * U4.6 fix 7 (copy): the button's words before the case's name. A calculator opened from a case says what it
   * attaches ("Link this tool to case"), so it reads unlike the result's "Add result to notes".
   */
  title?: string;
  /**
   * U4.6 fix 9: the case the page was opened from. Given, the button names and writes to that case only (the same
   * case as "Add result to notes"), never the current one; without it, the current case (W-17).
   */
  caseId?: string;
}) {
  return (
    <Private fallback={null}>
      <AddToCaseButton entry={entry} title={title} caseId={caseId} />
    </Private>
  );
}

function AddToCaseButton({
  entry,
  title,
  caseId,
}: {
  entry: { id: string; title: string; kind?: string };
  title: string;
  caseId?: string;
}) {
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const today = useLocalDay();
  const [failed, setFailed] = useState(false);
  const c = caseForPage(cases, today, caseId);
  const inRoom = useContext(InRoom);
  if (!loaded || error || !c) return null;
  const name = caseName(c, cases, today);
  if (onCase(c, entry.id))
    return (
      // S-416: keyed, so it is another button than the one just tapped and a bounce on that one does not open the case.
      <Button
        key="open"
        subtle
        title={`On the case · open ${name}`}
        onPress={() => router.push(`/case/${c.id}`)}
      />
    );
  const add = async () => {
    void markRoom(c.id, inRoom);
    try {
      await workspaceStore.update((all) =>
        all.map((x) =>
          x.id === c.id ? addLibraryRef(x, entry, new Date()).case : x,
        ),
      );
      setFailed(false);
      feel("draftSaved");
    } catch {
      setFailed(true);
      feel("saveFailed");
    }
  };
  return (
    <>
      <Button
        subtle
        title={`${title} · ${name}`}
        hint="Puts this page on the case as your own item, with a link back here."
        onPress={() => void add()}
      />
      {failed ? (
        <Notice error>
          Not added: the case could not be saved. Try again.
        </Notice>
      ) : null}
    </>
  );
}

/**
 * S-054 (owner, run 137: "copy a procedure checklist … in part to this case"): on a setup page, the items ticked there
 * go onto the open case as setup items (one source, so the case page's undo removes them together). Shown only while a
 * case is open and something is ticked; nothing is added without the tap (D-51).
 */
export function AddPartToCase({
  list,
  keys,
  label,
}: {
  list: CaseChecklist;
  keys: string[];
  label: string;
}) {
  return (
    <Private fallback={null}>
      <AddPartButton list={list} keys={keys} label={label} />
    </Private>
  );
}

function AddPartButton({
  list,
  keys,
  label,
}: {
  list: CaseChecklist;
  keys: string[];
  label: string;
}) {
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const today = useLocalDay();
  const [said, setSaid] = useState("");
  const c = currentCase(cases, today).current;
  if (!loaded || error || !c || !keys.length) return null;
  const name = caseName(c, cases, today);
  const add = async () => {
    let added = 0;
    void markRoom(c.id, false);
    try {
      await workspaceStore.update((all) =>
        all.map((x) => {
          if (x.id !== c.id) return x;
          const r = addChecklist(
            x,
            partOfCaseChecklist(list, keys),
            `${label} (part)`,
            new Date(),
          );
          added = r.added;
          return r.case;
        }),
      );
      setSaid(added ? `Added ${added} to ${name}.` : `Already on ${name}.`);
      feel("draftSaved");
    } catch {
      setSaid("Not added: the case could not be saved. Try again.");
      feel("saveFailed");
    }
  };
  return (
    <>
      <Button
        subtle
        title={`Add the ${keys.length} ticked to case · ${name}`}
        hint="Puts only the items you ticked here on the case's to-do."
        onPress={() => void add()}
      />
      {said ? <Notice>{said}</Notice> : null}
    </>
  );
}
