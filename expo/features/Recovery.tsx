import React, { useState } from "react";
import { Accordion, Txt, Button, AsyncButton, Notice } from "../components/ui";
import { caseText, restoreAsk, removeAsk, unreadName } from "../content/storeHealth";
import { UNREAD_LIMIT, type Unread } from "../content/storedCase";
import { acgmeCaseStore, allStores, appLockStore, caseRecords, filingStore, trashStore, useCaseProblems, workspaceStore } from "../services/data";
import { previousFilings, resetFilings } from "../services/filingRestore";
import { afterCheck } from "./AppLock";
import { Revealed } from "./Refused";

// S-238: a reset or an older filing record never makes a case look unsent.
const stores = { filing: filingStore, log: acgmeCaseStore, workspace: workspaceStore, trash: trashStore };
const previous = (store: (typeof allStores)[number]["store"]) =>
  Object.is(store, filingStore) ? () => previousFilings(stores) : store.recoverPrevious;
const reset = (store: (typeof allStores)[number]["store"]) =>
  Object.is(store, filingStore) ? () => resetFilings(stores) : store.startFresh;

// ADR-007 §2.1: a list of the case records has no previous copy of its own; each case has one.
const onRecords = (store: (typeof allStores)[number]["store"]) =>
  !caseRecords.onOld && Object.values<unknown>(stores).includes(store);

type Pending = {
  label: string;
  action: () => Promise<void>;
  /** What an action on unreadable cases asks, and says when it is done. */
  ask?: string;
  done?: string;
  danger?: boolean;
  /** S-499: it changes the app lock, so Face ID or the passcode comes first, as in the lock's own settings. */
  lock?: boolean;
};
/** Where a question and its answer are drawn: under the buttons of case `n`, of Remove all, or after the stores. */
const ALL = Infinity;
const STORES = -1;

export default function Recovery() {
  const [pending, setPending] = useState<Pending | null>(null),
    [at, setAt] = useState(STORES),
    [message, setMessage] = useState("");
  const problems = useCaseProblems();
  const { unread, tooMany, closed, notMoved, olderBuild } = problems;
  const ask = (place: number, next: Pending) => {
    setMessage("");
    setAt(place);
    setPending(next);
  };
  const remove = (place: number, gone: readonly Unread[], label: string) => {
    const numbers = gone.map((u) => u.n);
    ask(place, {
      label,
      ask: removeAsk(gone, caseRecords.holdsAllUntil(numbers)),
      action: () => caseRecords.remove(numbers),
      done: "Removed.",
      danger: true,
    });
  };
  const answer = (
    <>
      {pending && (
        <>
          {pending.ask ? (
            <Notice caution>{pending.ask}</Notice>
          ) : (
            <Notice caution>
              {pending.label}? This replaces the active data and keeps a recovery
              copy.
            </Notice>
          )}
          <AsyncButton
            title="Confirm recovery action"
            danger={pending.danger}
            action={async () => {
              await (pending.lock ? afterCheck(pending.action) : pending.action());
              setMessage(pending.done ?? `${pending.label} completed.`);
              setPending(null);
            }}
          />
          <Button title="Cancel" subtle onPress={() => setPending(null)} />
        </>
      )}
      {message && <Notice>{message}</Notice>}
    </>
  );
  /** Scrolled into view, as the button can be at the edge of the screen. */
  const answerAt = (place: number) =>
    at === place && (pending || message) ? (
      <Revealed key={pending?.label ?? message} say={pending?.ask ?? message}>
        {answer}
      </Revealed>
    ) : null;
  const removeAll = (
    <>
      {unread.length > 1 ? (
        <Button
          title={`Remove all ${unread.length}`}
          subtle
          onPress={() => remove(ALL, unread, `Remove all ${unread.length}`)}
        />
      ) : null}
      {answerAt(ALL)}
    </>
  );
  const shown = unread.slice(0, UNREAD_LIMIT);
  // The answer stays where the case was after it is restored or removed.
  const rows: { n: number; u?: Unread }[] = shown.map((u) => ({ n: u.n, u }));
  if (at !== STORES && at !== ALL && !shown.some((u) => u.n === at)) rows.push({ n: at });
  return (
    <Accordion title="Recover or reset a local store">
      <Txt>
        Restore replaces current data with its previous saved version. Reset
        starts empty/default data. Both preserve the current raw data in a
        recovery copy included in raw export; Gas keeps the three newest
        different copies. Export first if you need an independent copy.
      </Txt>
      {notMoved === "full" ? (
        <Notice caution>
          Gas could not move your cases to its new storage yet. They are safe where they are. Free some space, then open
          Gas again.
        </Notice>
      ) : null}
      {olderBuild ? (
        <Notice caution>
          An older version of Gas saved cases on this phone, and this version does not show them. Export the raw data to
          keep a copy.
        </Notice>
      ) : null}
      {tooMany || closed ? <Notice caution>{caseText(problems)}</Notice> : null}
      {/* With more than 40, the way out the notice names is above their long list. */}
      {tooMany ? removeAll : null}
      {/* ADR-007 §7: each case that could not be read, by its label. */}
      {rows
        .sort((a, b) => a.n - b.n)
        .map(({ n, u }) => (
          <React.Fragment key={n}>
            {u?.restorable && !tooMany ? (
              <Button
                title={`Restore ${unreadName(u)}`}
                subtle
                onPress={() =>
                  ask(n, {
                    label: `Restore ${unreadName(u)}`,
                    ask: restoreAsk(u),
                    action: () => caseRecords.restore(n),
                  })
                }
              />
            ) : null}
            {u ? <Button title={`Remove ${unreadName(u)}`} subtle onPress={() => remove(n, [u], `Remove ${unreadName(u)}`)} /> : null}
            {answerAt(n)}
          </React.Fragment>
        ))}
      {tooMany ? null : removeAll}
      {/* B-20a: every store; one that could not be read comes first. Not those whose reset would be refused (§6.2). */}
      {[
        ...allStores.filter(({ store }) => store.snapshot().error),
        ...allStores.filter(({ store }) => !store.snapshot().error),
      ]
        .filter(({ store }) => !tooMany && !(closed && onRecords(store)))
        .map(({ name, store }) => (
          <React.Fragment key={name}>
            {onRecords(store) ? null : (
              <Button
                title={`Restore previous ${name}`}
                subtle
                onPress={() =>
                  ask(STORES, {
                    label: `Restore previous ${name}`,
                    action: previous(store),
                    lock: Object.is(store, appLockStore),
                  })
                }
              />
            )}
            {store.notCopied ? null : (
              <Button
                title={`Reset ${name}`}
                subtle
                onPress={() =>
                  ask(STORES, { label: `Reset ${name}`, action: reset(store), lock: Object.is(store, appLockStore) })
                }
              />
            )}
          </React.Fragment>
        ))}
      {at === STORES ? answer : null}
    </Accordion>
  );
}
