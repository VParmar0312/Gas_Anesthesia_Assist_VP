import React, { useContext, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Button, Notice, Txt } from "../../components/ui";
import { useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { caseName } from "../../content/caseName";
import { caseForPage } from "../../content/caseNow";
import {
  addChecklist,
  addLibraryRef,
  onCase,
} from "../../content/caseWorkspace";
import type { CaseChecklist } from "../../content/caseChecklists";
import { partOfCaseChecklist } from "../../content/myChecklists";
import { feel } from "../../services/haptics";
import { Private, useLock } from "../AppLock";
import { markRoom } from "./saveCase";
import { useKeptCases } from "./useKeptCases";
import { usePageCase } from "./usePageCase";
import { InRoom } from "./usePageState";

/**
 * S-054 (owner feedback run 137; IA §4 "contextual Add to case when a case is open"): on a Library, drug or tool page,
 * one button puts the page on today's case (or tomorrow's, the evening before) as an item of the resident's own,
 * linked back here. Shown only while such a case is open; nothing is added without this tap (D-51). Once added, the
 * button opens the case instead. S-478: on a page opened from a case it is that case, open or not.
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
   * case as "Add result to notes"), never the current one; without it, the case the page's own link names (S-478), else
   * the current case (W-17).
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
  caseId: given,
}: {
  entry: { id: string; title: string; kind?: string };
  title: string;
  caseId?: string;
}) {
  const router = useRouter();
  const own = usePageCase();
  const caseId = given ?? own;
  const { data: saved, loaded, error } = useStore(workspaceStore);
  const cases = useKeptCases(saved);
  const today = useLocalDay();
  const [failed, setFailed] = useState(false);
  const c = caseForPage(cases, today, caseId);
  const inRoom = useContext(InRoom);
  // S-478: said, and no other case is offered in its place.
  if (loaded && !error && caseId && !saved.some((x) => x.id === caseId))
    return <Txt muted>The case this page was opened from is no longer on this phone.</Txt>;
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
    let there = false;
    try {
      await workspaceStore.update((all) => {
        there = all.some((x) => x.id === c.id);
        return all.map((x) =>
          x.id === c.id ? addLibraryRef(x, entry, new Date()).case : x,
        );
      });
      setFailed(false);
      // The case was deleted since this was drawn: nothing was added.
      feel(there ? "draftSaved" : "saveFailed");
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
 * C2.3: what follows AddToCase on a page. When that draws anything (its button, or that the page's case is gone), this
 * stands 12 pt further down than the page's own gap; else it adds none, and what is over it brings its own.
 */
export function AfterAddToCase({ children }: React.PropsWithChildren) {
  const { locked } = useLock();
  const caseId = usePageCase();
  const { data: saved, loaded, error } = useStore(workspaceStore);
  const cases = useKeptCases(saved);
  const today = useLocalDay();
  const gone = !!caseId && !saved.some((x) => x.id === caseId);
  const drawn = !locked && loaded && !error && (gone || !!caseForPage(cases, today, caseId));
  return <View style={{ marginTop: drawn ? 12 : 0 }}>{children}</View>;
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
  const { data: saved, loaded, error } = useStore(workspaceStore);
  const cases = useKeptCases(saved);
  const today = useLocalDay();
  const [said, setSaid] = useState("");
  /** S-872: `said` is a failure, so it is drawn as an error; what was added is a note. */
  const [failed, setFailed] = useState(false);
  const c = caseForPage(cases, today, usePageCase());
  if (!loaded || error || !c || !keys.length) return null;
  const name = caseName(c, cases, today);
  const add = async () => {
    let there = false;
    let added = 0;
    void markRoom(c.id, false);
    try {
      await workspaceStore.update((all) =>
        all.map((x) => {
          if (x.id !== c.id) return x;
          there = true;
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
      setSaid(
        !there
          ? "Not added: the case is no longer on this phone."
          : added
            ? `Added ${added} to ${name}.`
            : `Already on ${name}.`,
      );
      setFailed(!there);
      feel(there ? "draftSaved" : "saveFailed");
    } catch {
      setSaid("Not added: the case could not be saved. Try again.");
      setFailed(true);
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
      {said && failed ? <Notice error>{said}</Notice> : null}
      {said && !failed ? <Notice>{said}</Notice> : null}
    </>
  );
}
