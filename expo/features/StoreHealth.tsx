/**
 * B-20a: one notice, on Today and the Log tab, when any store on the phone could not be read. Before this only three
 * screens showed a store's error, and the Gas 2.0 stores (cases, case log, board) showed an empty screen instead.
 * Y-07b: a change the phone refused to save is a second, plain notice without the recovery button: the data is fine.
 */
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice } from "../components/ui";
import { allStores, useCaseProblems } from "../services/data";
import {
  storageText,
  storeProblems,
  storeWriteProblems,
  storeWriteText,
} from "../content/storeHealth";

const states = () => allStores.map(({ name, store }) => ({ name, ...store.snapshot() }));
const read = () => storeProblems(states());
const written = () => storeWriteProblems(states());

export function StoreHealth() {
  const router = useRouter();
  const [names, setNames] = useState<string[]>(read);
  const [unsaved, setUnsaved] = useState<string[]>(written);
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
  const text = storageText(names, useCaseProblems());
  const notSaved = storeWriteText(unsaved);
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
