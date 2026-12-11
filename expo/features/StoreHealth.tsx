/**
 * B-20a: one notice, on Today and the Log tab, when any store on the phone could not be read. Before this only three
 * screens showed a store's error, and the Gas 2.0 stores (cases, case log, board) showed an empty screen instead.
 */
import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import { Button, Notice } from "../components/ui";
import { allStores } from "../services/data";
import { storeProblemText, storeProblems } from "../content/storeHealth";

const read = () =>
  storeProblems(allStores.map(({ name, store }) => ({ name, ...store.snapshot() })));

export function StoreHealth() {
  const router = useRouter();
  const [names, setNames] = useState<string[]>(read);
  useEffect(() => {
    const update = () => setNames(read());
    const offs = allStores.map(({ store }) => store.subscribe(update));
    for (const { store } of allStores) void store.load();
    update();
    return () => offs.forEach((off) => off());
  }, []);
  const text = storeProblemText(names);
  if (!text) return null;
  return (
    <>
      <Notice error>{text}</Notice>
      <Button title="Open storage recovery" subtle onPress={() => router.push("/about")} />
    </>
  );
}
