import React, { useState } from "react";
import { Accordion, Txt, Button, AsyncButton, Notice } from "../components/ui";
import { acgmeCaseStore, allStores, filingStore, trashStore, workspaceStore } from "../services/data";
import { previousFilings, resetFilings } from "../services/filingRestore";

// S-238: a reset or an older filing record never makes a case look unsent.
const stores = { filing: filingStore, log: acgmeCaseStore, workspace: workspaceStore, trash: trashStore };
const previous = (store: (typeof allStores)[number]["store"]) =>
  Object.is(store, filingStore) ? () => previousFilings(stores) : store.recoverPrevious;
const reset = (store: (typeof allStores)[number]["store"]) =>
  Object.is(store, filingStore) ? () => resetFilings(stores) : store.startFresh;

export default function Recovery() {
  const [pending, setPending] = useState<{
      label: string;
      action: () => Promise<void>;
    } | null>(null),
    [message, setMessage] = useState("");
  return (
    <Accordion title="Recover or reset a local store">
      <Txt>
        Restore replaces current data with its previous saved version. Reset
        starts empty/default data. Both preserve the current raw data in a
        recovery copy included in raw export; Gas keeps the three newest
        different copies. Export first if you need an independent copy.
      </Txt>
      {/* B-20a: every store; one that could not be read comes first. */}
      {[
        ...allStores.filter(({ store }) => store.snapshot().error),
        ...allStores.filter(({ store }) => !store.snapshot().error),
      ].map(({ name, store }) => (
        <React.Fragment key={name}>
          <Button
            title={`Restore previous ${name}`}
            subtle
            onPress={() =>
              setPending({
                label: `Restore previous ${name}`,
                action: previous(store),
              })
            }
          />
          <Button
            title={`Reset ${name}`}
            subtle
            onPress={() =>
              setPending({ label: `Reset ${name}`, action: reset(store) })
            }
          />
        </React.Fragment>
      ))}
      {pending && (
        <>
          <Notice caution>
            {pending.label}? This replaces the active data and keeps a recovery
            copy.
          </Notice>
          <AsyncButton
            title="Confirm recovery action"
            action={async () => {
              await pending.action();
              setMessage(`${pending.label} completed.`);
              setPending(null);
            }}
          />
          <Button title="Cancel" subtle onPress={() => setPending(null)} />
        </>
      )}
      {message && <Notice>{message}</Notice>}
    </Accordion>
  );
}
