/**
 * B-20a: one notice, on Today and the Log tab, when any store on the phone could not be read. Before this only three
 * screens showed a store's error, and the Gas 2.0 stores (cases, case log, board) showed an empty screen instead.
 * Y-07b: a change the phone refused to save is a second, plain notice without the recovery button: the data is fine.
 */
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice, Txt } from "../components/ui";
import { allStores, useCaseProblems } from "../services/data";
import {
  notCopiedText,
  olderUnreadText,
  storageText,
  storeProblems,
  storeWriteProblems,
  storeWriteText,
} from "../content/storeHealth";

const states = () => allStores.map(({ name, store }) => ({ name, notCopied: store.notCopied, ...store.snapshot() }));
const read = () => storeProblems(states());
const written = () => {
  const all = states();
  return [storeWriteText(storeWriteProblems(all)), notCopiedText(all)].filter(Boolean).join(" ");
};

export function StoreHealth() {
  const router = useRouter();
  const [names, setNames] = useState<string[]>(read);
  const [unsaved, setUnsaved] = useState(written);
  useEffect(() => {
    const update = () => {
      setNames(read());
      setUnsaved(written());
    };
    const offs = allStores.map(({ store }) => store.subscribe(update));
    for (const { store } of allStores) void store.load();
    update();
    return () => offs.forEach((off) => off());
  }, []);
  const problems = useCaseProblems();
  const text = [storageText(names, problems), olderUnreadText(states())].filter(Boolean).join(" ");
  // With too many unreadable cases Gas saves nothing: `text` says so, and more space would not help.
  const notSaved = problems.tooMany ? "" : unsaved;
  if (!text && !notSaved) return null;
  return (
    <>
      {notSaved ? <Notice error>{notSaved}</Notice> : null}
      {text ? (
        <>
          <Notice error>{text}</Notice>
          <Button title="Open storage recovery" subtle onPress={() => router.push("/about")} />
        </>
      ) : null}
    </>
  );
}

/**
 * S-347: a screen opened for a case that is in no list: gone, or one that could not be read. `label`: the case's, when the
 * screen knows it.
 */
export function CaseNotHere({ loaded, label }: { loaded: boolean; label?: string }) {
  const { unread } = useCaseProblems();
  if (unread.some((u) => !label || !u.labels || u.labels.includes(label))) return <StoreHealth />;
  return <Txt>{loaded ? "This case is no longer saved." : "Loading…"}</Txt>;
}
