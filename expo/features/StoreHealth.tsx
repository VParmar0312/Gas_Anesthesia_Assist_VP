/**
 * B-20a: one notice, on Today and the Log tab, when any store on the phone could not be read. Before this only three
 * screens showed a store's error, and the Gas 2.0 stores (cases, case log, board) showed an empty screen instead.
 * Y-07b: a change the phone refused to save is a second, plain notice without the recovery button: the data is fine.
 */
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice, ScreenSkeleton, Txt } from "../components/ui";
import { allStores, useCaseProblems, useStore } from "../services/data";
import type { StoreView } from "../services/store";
import {
  notCopiedText,
  OLDER_UNREAD,
  olderUnreadText,
  storageText,
  storeProblemText,
  storeProblems,
  storeWriteProblems,
  storeWriteText,
} from "../content/storeHealth";

const states = () => allStores.map(({ name, store }) => ({ name, notCopied: store.notCopied, sound: store.sound, ...store.snapshot() }));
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
 * S-728: a page that keeps its work in one store says here that the store could not be read, by its name and with the way
 * out, never by the store's own `error`, which can be the phone's words ("Unexpected token } in JSON at position 1").
 */
export function StoreUnread({ store }: { store: StoreView<unknown> }) {
  const { loaded, error } = useStore(store);
  const own = loaded && error && !store.sound ? allStores.find((s) => Object.is(s.store, store)) : undefined;
  return own ? <Notice error>{own.store.notCopied ? OLDER_UNREAD : storeProblemText([own.name])}</Notice> : null;
}

/**
 * S-347: a screen opened for a case that is in no list: gone, or one that could not be read. `label`: the case's, when the
 * screen knows it. C2.4: until its store has loaded, the shape of a case; the screen passes `loaded` through useLoadingHold.
 */
export function CaseNotHere({ loaded, label }: { loaded: boolean; label?: string }) {
  const { unread } = useCaseProblems();
  if (unread.some((u) => !label || !u.labels || u.labels.includes(label))) return <StoreHealth />;
  return loaded ? <Txt>This case is no longer saved.</Txt> : <ScreenSkeleton shape="card" label="Loading the case" />;
}
