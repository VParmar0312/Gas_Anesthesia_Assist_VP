import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AppState } from "react-native";
import { useNavigation } from "expo-router";
import type { CrisisSession } from "../services/data";
import { CRISIS_EVENT_LIMIT_MS, isPastEvent } from "../utils/crisisSteps";
import { spot } from "../utils/tapGuard";

/**
 * S-237: when a page with crisis events was last looked at: opened, come back to (from another page, or from outside the
 * app), or left untouched for CRISIS_EVENT_LIMIT_MS. An event's age is judged at that time and not by the running clock,
 * so its ticks never go while someone is working on, or reading, the page. Notification Center or a call banner is not leaving.
 * `forget` runs when `session` has become an earlier event, when another page replaced, ended or resumed it meanwhile, or when
 * this page was left that long: what else the page holds (a weight, a dose) is then an earlier patient's too.
 */
export function useSeenAt(session?: CrisisSession, forget?: () => void): number {
  const navigation = useNavigation();
  const [seenAt, setSeenAt] = useState(Date.now);
  const left = useRef<{ at: number; session?: CrisisSession } | null>(null);
  /** The last look or tick, on the clock the touches use. */
  const looked = useRef(-Infinity);
  const leave = useEffectEvent(() => {
    left.current ??= { at: Date.now(), session };
  });
  const look = useEffectEvent((away: number) => {
    const at = Date.now();
    const was = left.current ? left.current.session : session;
    if (isPastEvent(was, session, seenAt, at) || away >= CRISIS_EVENT_LIMIT_MS) forget?.();
    setSeenAt(at);
    looked.current = performance.now();
  });
  // The phone's clock was set back while the page is open: an event started since must not be judged from the time before.
  const clockBack = useEffectEvent(() => {
    if (Date.now() < seenAt) setSeenAt(Date.now());
  });
  useEffect(() => {
    const back = () => {
      if (!navigation.isFocused()) return;
      look(left.current ? Date.now() - left.current.at : 0);
      left.current = null;
    };
    const app = AppState.addEventListener("change", (state) => {
      if (state === "background") leave();
      else if (state === "active" && left.current) back();
    });
    const offs = [navigation.addListener("blur", () => leave()), navigation.addListener("focus", back)];
    return () => {
      app.remove();
      offs.forEach((off) => off());
    };
  }, [navigation]);
  // A page left open on a phone that never sleeps. Every touch, every look and every tick (VoiceOver makes no touch) starts
  // it over.
  useEffect(() => {
    const clock = setTimeout(clockBack);
    looked.current = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const wait = (ms: number) => {
      timer = setTimeout(() => {
        const idle = performance.now() - Math.max(spot.last()?.at ?? -Infinity, looked.current);
        if (idle >= CRISIS_EVENT_LIMIT_MS) look(idle);
        wait(idle >= CRISIS_EVENT_LIMIT_MS ? CRISIS_EVENT_LIMIT_MS : CRISIS_EVENT_LIMIT_MS - idle);
      }, ms);
    };
    wait(CRISIS_EVENT_LIMIT_MS);
    return () => {
      clearTimeout(clock);
      clearTimeout(timer);
    };
  }, [session]);
  return seenAt;
}
