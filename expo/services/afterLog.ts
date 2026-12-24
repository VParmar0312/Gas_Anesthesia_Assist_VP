/**
 * F-09 (U7.3): "Anything Dr A prefers?" after one case is logged. Held in memory only: which case, its attending and what
 * is being typed, so the lock (which takes the page away) loses nothing and nothing half typed is stored. Asked once for
 * a case, never for the sample, and not at all when it is switched off in Preferences. Only the two places that log a
 * single case offer it (features/LogFlow.tsx, features/log/quickLogState.ts), so no batch asks.
 */
import type { AcgmeCase } from "../content/acgme/caseModel";
import { isSample } from "../content/sample";
import { preferencesStore } from "./data";

export type AfterLog = { caseId: string; attending: string; text: string; open: boolean; said?: string };

/** Text left open this long after its case was logged no longer holds the question back for the next one. */
const HOLD = 12 * 3600e3;

let now: AfterLog | null = null;
let since = 0;
const asked = new Set<string>();
const listeners = new Set<() => void>();
const set = (next: AfterLog | null) => {
  if (next === now) return;
  now = next;
  for (const f of listeners) f();
};

export const afterLog = {
  subscribe: (f: () => void) => {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  snapshot: () => now,
  /** A single case was logged. What is typed for the one before it is not thrown away for this. */
  offer: (c: Pick<AcgmeCase, "caseId" | "attending" | "sample">) => {
    const attending = c.attending.trim();
    const typing = now?.open && now.text.trim() && Date.now() - since < HOLD;
    if (typing || !attending || isSample(c) || asked.has(c.caseId) || preferencesStore.snapshot().data.askPreferences === "off") return;
    asked.add(c.caseId);
    since = Date.now();
    set({ caseId: c.caseId, attending, text: "", open: false });
  },
  change: (patch: Partial<Pick<AfterLog, "text" | "open" | "said">>) => set(now && { ...now, ...patch }),
  /** The page that showed the line was left. An open field stays: it may be the lock that took the page. */
  leave: (caseId: string) => {
    if (now?.caseId === caseId && !now.open) set(null);
  },
  /** Erase everything (app/account.tsx): the name, the typed text and which cases were asked about. */
  forget: () => {
    asked.clear();
    set(null);
  },
};
