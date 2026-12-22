/**
 * S-318: the saved event of a crisis protocol that has only its v1.0.0 screen (content/crisisList.ts). Its ticks go to
 * the store the 2.0 protocol pages use (gas:crisis:v1), so they survive Back, with the same rules: the first tick starts
 * the event, a stray tick taken back within a few seconds leaves none (utils/crisisSteps.ts), and End or Reset clears
 * it after a second tap. A saved event stays until someone clears it, so a page opened on one says so above the steps,
 * with one tap to start a new one (EarlierV1Event).
 */
import React, { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { AsyncButton, Button, Notice, Txt } from "../components/ui";
import { isV1OnlyCrisis } from "../content/crisisList";
import { crisisStore, useStore, type CrisisSession } from "../services/data";
import { dropStrayTick, startedTitle, tickStep, type StrayTick } from "../utils/crisisSteps";

/**
 * The ticked steps and their toggle. The seven v1.0.0 cards whose 2.0 page keeps the event (different steps, another
 * id) keep their ticks on the screen only, as before.
 */
export function useV1CrisisTicks(protocol: string | undefined) {
  const saved = !!protocol && isV1OnlyCrisis(protocol);
  const { data } = useStore(crisisStore);
  const [local, setLocal] = useState<string[]>([]);
  const [failure, setFailure] = useState<{ step: string; reason: string } | null>(null);
  const stray = useRef<StrayTick>(null);
  const session = saved ? data.find((s) => s.protocol === protocol) : undefined;
  const toggle = useCallback(
    (step: string) => {
      if (!saved)
        return setLocal((v) => (v.includes(step) ? v.filter((x) => x !== step) : [...v, step]));
      crisisStore
        .update((v) => {
          const at = Date.now();
          const next = dropStrayTick(tickStep(v, protocol, step, at), protocol, step, stray.current, at);
          if (!v.some((s) => s.protocol === protocol)) stray.current = { step, at };
          else if (next.some((s) => s.protocol === protocol)) stray.current = null;
          return next;
        })
        .then(() => setFailure(null), (e: Error) => setFailure({ step, reason: e.message }));
    },
    [saved, protocol],
  );
  return { ticked: saved ? (session?.checked ?? []) : local, startedAt: session?.startedAt, failure, toggle };
}

/**
 * Above the steps, on a page opened on a saved event: whose ticks these are, and one tap to start a new event. Undo
 * brings the old event back until the new one has begun. `startedAt`: the start of the event the page opened on, while
 * it is still the saved one. Only that event can be closed in one tap: once the new one has a tick, only End and Reset
 * under the steps, which ask first, clear it. The box then keeps its height, so no step moves under the finger.
 */
export function EarlierV1Event({ protocol, startedAt }: { protocol: string; startedAt?: number }) {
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
      () => setFailure(""),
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

/** End and Reset, each confirmed, as on the 2.0 protocol pages. */
export function V1CrisisEvent({ protocol }: { protocol: string }) {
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
            action={() => crisisStore.update((v) => v.filter((s) => s.protocol !== protocol))}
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
