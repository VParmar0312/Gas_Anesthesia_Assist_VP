import React, { useState } from "react";
import { Accordion, Txt, Button, AsyncButton, Notice } from "../components/ui";
import { allStores } from "../services/data";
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
                action: store.recoverPrevious,
              })
            }
          />
          <Button
            title={`Reset ${name}`}
            subtle
            onPress={() =>
              setPending({ label: `Reset ${name}`, action: store.startFresh })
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
