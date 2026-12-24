/**
 * S-318: the saved event of a crisis protocol that has only its v1.0.0 screen (content/crisisList.ts). Its ticks go to
 * the store the 2.0 protocol pages use (gas:crisis:v1), so they survive Back, with the same rules: the first tick starts
 * the event, a stray tick taken back within a few seconds leaves none (utils/crisisSteps.ts), and End or Reset clears
 * it after a second tap. A saved event stays until someone clears it, so a page opened on one says so above the steps,
 * with one tap to start a new one (EarlierV1Event).
 */
import React, { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AsyncButton, Button, Notice, Txt, useTheme } from "../components/ui";
import { isV1OnlyCrisis } from "../content/crisisList";
import { crisisStore, useStore, type CrisisSession } from "../services/data";
import { Store } from "../services/store";
import {
  dropStrayTick,
  isEarlierEvent,
  overEarlier,
  resumeEvent,
  startedTitle,
  tickStep,
  type StrayTick,
} from "../utils/crisisSteps";
import { StepsNotSaved } from "./StepsNotSaved";
import { useSeenAt } from "./useSeenAt";

/** A page's own events, forgotten with the page. */
const pageStore = () => {
  const kept = new Map<string, string>();
  return new Store<CrisisSession[]>(
    { getItem: async (k) => kept.get(k) ?? null, setItem: async (k, v) => void kept.set(k, v) },
    "page",
    [],
    (v): v is CrisisSession[] => Array.isArray(v),
  );
};

/**
 * The ticked steps and their toggle. The seven v1.0.0 cards whose 2.0 page keeps the event (different steps, another
 * id) keep their ticks on the screen only, as before. S-237: on both, an event left for hours is `earlier`: no ticks and
 * no start until Resume. `row` is the one named above the steps: the earlier event, also while the new one that took its
 * place is saved, so the first tick moves no step. `forget`: what else the page holds is an earlier patient's.
 */
export function useV1CrisisTicks(protocol: string, forget: () => void) {
  const saved = isV1OnlyCrisis(protocol);
  const [own] = useState(pageStore);
  const store = saved ? crisisStore : own;
  const { data } = useStore(store);
  // S-725: why each step's last tick was refused, by step, said until that step is saved, as on the 2.0 pages (S-463).
  const [failure, setFailure] = useState<Readonly<Record<string, string>>>({});
  const stray = useRef<StrayTick>(null);
  const replaced = useRef<CrisisSession | undefined>(undefined);
  const event = data.find((s) => s.protocol === protocol);
  const seenAt = useSeenAt(event, () => {
    setFailure({});
    forget();
  });
  const earlier = event && isEarlierEvent(event, seenAt) ? event : undefined;
  const session = earlier ? undefined : event;
  const [shown, setShown] = useState<CrisisSession>();
  const row = earlier ?? (session && session.startedAt !== shown?.startedAt ? shown : undefined);
  if (row !== shown) setShown(row);
  const toggle = useCallback(
    (step: string) => {
      store
        .update(overEarlier(protocol, earlier, replaced, (v) => {
          const at = Date.now();
          const next = dropStrayTick(tickStep(v, protocol, step, at), protocol, step, stray.current, at);
          if (!v.some((s) => s.protocol === protocol)) stray.current = { step, at };
          else if (next.some((s) => s.protocol === protocol)) stray.current = null;
          return next;
        }))
        .then(
          () => setFailure((f) => ({ ...f, [step]: "" })),
          (e: Error) => setFailure((f) => ({ ...f, [step]: e.message })),
        );
    },
    [store, protocol, earlier],
  );
  const resume = earlier && (() => {
    stray.current = null;
    return store.update((v) => resumeEvent(v, earlier, Date.now()));
  });
  return { ticked: session?.checked ?? [], startedAt: saved ? session?.startedAt : undefined, failure, forgetFailures: () => setFailure({}), toggle, row, resume };
}

/** S-347: for a saved event, under the scroll view: these pages have no footer. */
export function V1StepsNotSaved({ startedAt }: { startedAt?: number }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  if (startedAt === undefined) return null;
  return (
    <StepsNotSaved
      style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12 + bottom, borderTopWidth: 1, borderColor: theme.line, backgroundColor: theme.surface }}
    />
  );
}

/**
 * Above the steps, on a page opened on a saved event: whose ticks these are, and one tap to start a new event. Undo
 * brings the old event back until the new one has begun. `startedAt`: the start of the event the page opened on, while
 * it is still the saved one. Only that event can be closed in one tap: once the new one has a tick, only End and Reset
 * under the steps, which ask first, clear it. The box then keeps its height, so no step moves under the finger.
 * `onCleared`: what the page said about the ticks of the event that goes, goes with it.
 */
export function EarlierV1Event({ protocol, startedAt, onCleared }: { protocol: string; startedAt?: number; onCleared: () => void }) {
  const { data } = useStore(crisisStore);
  const [closed, setClosed] = useState<CrisisSession | null>(null);
  const [failure, setFailure] = useState("");
  const now = data.find((s) => s.protocol === protocol);
  const start = startedAt ?? closed?.startedAt;
  if (start === undefined) return null;
  const earlier = startedAt !== undefined;
  const begun = !earlier && !!now;
  /** `closed` is set before the write, so the box never leaves; it is empty again whenever the event is the saved one. */
  const startNew = () => {
    setClosed(now ?? null);
    crisisStore.update((v) => v.filter((s) => s.protocol !== protocol)).then(
      () => {
        onCleared();
        setFailure("");
      },
      (e: Error) => {
        setClosed(null);
        setFailure(e.message);
      },
    );
  };
  const undo = () => {
    if (!closed) return;
    crisisStore.update((v) => (v.some((s) => s.protocol === protocol) ? v : [...v, closed])).then(
      () => {
        setClosed(null);
        onCleared();
        setFailure("");
      },
      (e: Error) => setFailure(e.message),
    );
  };
  return (
    <View style={{ gap: 12, marginBottom: 16 }}>
      <Notice caution>
        <Txt bold>
          {earlier ? "Earlier event, started" : "Closed the event started"} {startedTitle(start)}
        </Txt>
        <Txt>{earlier ? "The ticks below are from it." : "Ticks below are from the new event."}</Txt>
      </Notice>
      {failure ? <Notice error>{failure}</Notice> : null}
      <View
        style={begun && { opacity: 0 }}
        aria-hidden={begun || undefined}
        accessibilityElementsHidden={begun}
        importantForAccessibility={begun ? "no-hide-descendants" : "auto"}
      >
        <Button
          title={earlier ? "Start a new event" : "Undo new event"}
          subtle
          once
          disabled={begun}
          onPress={earlier ? startNew : undo}
        />
      </View>
    </View>
  );
}

/** End and Reset, each confirmed, as on the 2.0 protocol pages. `onCleared` as above. */
export function V1CrisisEvent({ protocol, onCleared }: { protocol: string; onCleared: () => void }) {
  const [ask, setAsk] = useState<"end" | "reset" | null>(null);
  return (
    <View style={{ gap: 12, marginBottom: 16 }}>
      {ask === "end" ? (
        <>
          <Notice caution>
            End this event and clear its active progress? The previous saved state remains in local recovery data.
          </Notice>
          <AsyncButton
            title="Confirm end event"
            action={async () => {
              await crisisStore.update((v) => v.filter((s) => s.protocol !== protocol));
              onCleared();
            }}
          />
          <Button title="Continue event" subtle onPress={() => setAsk(null)} />
        </>
      ) : ask === "reset" ? (
        <>
          <Notice caution>Clear saved progress and restart elapsed time for this protocol?</Notice>
          <AsyncButton
            title="Confirm new event"
            action={async () => {
              await crisisStore.update((v) => [
                ...v.filter((s) => s.protocol !== protocol),
                { protocol, startedAt: Date.now(), checked: [] },
              ]);
              onCleared();
              setAsk(null);
            }}
          />
          <Button title="Keep event" subtle onPress={() => setAsk(null)} />
        </>
      ) : (
        <>
          <Button title="End this event" subtle onPress={() => setAsk("end")} />
          <Button title="Reset / start a different event" subtle onPress={() => setAsk("reset")} />
        </>
      )}
    </View>
  );
}
