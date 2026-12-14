import React, { useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice } from "../../components/ui";
import { useStore, workspaceStore } from "../../services/data";
import { useLocalDay } from "../../services/useServiceDay";
import { currentCase } from "../../content/caseNow";
import { addLibraryRef, onCase } from "../../content/caseWorkspace";
import { feel } from "../../services/haptics";
import { Private } from "../AppLock";

/**
 * S-054 (owner feedback run 137; IA §4 "contextual Add to case when a case is open"): on a Library, drug or tool page,
 * one button puts the page on today's case (or tomorrow's, the evening before) as an item of the resident's own,
 * linked back here. Shown only while such a case is open; nothing is added without this tap (D-51). Once added, the
 * button opens the case instead.
 */
export function AddToCase({
  entry,
}: {
  entry: { id: string; title: string; kind?: string };
}) {
  return (
    <Private fallback={null}>
      <AddToCaseButton entry={entry} />
    </Private>
  );
}

function AddToCaseButton({
  entry,
}: {
  entry: { id: string; title: string; kind?: string };
}) {
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const today = useLocalDay();
  const [failed, setFailed] = useState(false);
  const c = currentCase(cases, today).current;
  if (!loaded || error || !c) return null;
  const name = c.draft.procedure ?? "your case";
  if (onCase(c, entry.id))
    return (
      <Button
        subtle
        title={`On the case · open ${name}`}
        onPress={() => router.push(`/case/${c.id}`)}
      />
    );
  const add = async () => {
    try {
      await workspaceStore.update((all) =>
        all.map((x) => (x.id === c.id ? addLibraryRef(x, entry, new Date()).case : x)),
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
        title={`Add to case · ${name}`}
        hint="Puts this page on the case as your own item, with a link back here."
        onPress={() => void add()}
      />
      {failed ? <Notice error>Not added: the case could not be saved. Try again.</Notice> : null}
    </>
  );
}
