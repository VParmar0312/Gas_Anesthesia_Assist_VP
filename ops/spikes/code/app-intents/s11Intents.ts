import { useRouter } from "expo-router";
import {
  getPendingInvocationsAsync,
  isAvailable,
  removePendingInvocationAsync,
  useAppIntents,
  type AppIntentInvocation,
} from "expo-app-intents";

export type S11Seen = {
  /** "pending": found in the queue when JavaScript started. "live": arrived while JavaScript was running. */
  phase: "pending" | "live";
  seenAt: number;
  invocation: AppIntentInvocation;
  leftInQueue: number;
};

/** Module state on purpose: the spike page reads what the root handler saw before the page existed. */
export const s11Seen: S11Seen[] = [];
export const s11Available = isAvailable;

export function useS11Intents(): void {
  const router = useRouter();
  useAppIntents(async (pending, newIntent) => {
    const list = newIntent ? [newIntent] : pending;
    for (const invocation of list) {
      if (s11Seen.some((s) => s.invocation.id === invocation.id)) continue;
      const entry: S11Seen = { phase: newIntent ? "live" : "pending", seenAt: Date.now(), invocation, leftInQueue: -1 };
      s11Seen.push(entry);
      // Open only. An invocation never changes data.
      if (invocation.name === "openRoute" && invocation.params.route === "spike/s11") {
        router.push("/spike/s11" as never);
      }
      await removePendingInvocationAsync(invocation.id);
      entry.leftInQueue = (await getPendingInvocationsAsync()).length;
    }
  });
}
