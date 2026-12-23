import {
  type GasCase,
  type BuildPending,
  PENDING_MAX_ATTEMPTS,
  PENDING_MAX_DAYS,
  retireBuild,
} from "../content/caseWorkspace";
import { planFormLines } from "../content/planForm";
import type { BuildOutcome } from "../content/ai/caseBuildCall";
import type { StoreView } from "./store";

const open = (c: GasCase) =>
  !c.loggedAt &&
  !c.filedAt &&
  (c.status === "planned" || c.status === "prepared");

export function retryable(c: GasCase, now: number) {
  const p = c.buildPending;
  if (!p || !open(c)) return false;
  const age = now - Date.parse(p.since);
  return (
    Number.isInteger(p.attempts) &&
    p.attempts > 0 &&
    p.attempts < PENDING_MAX_ATTEMPTS &&
    age >= 0 &&
    age <= PENDING_MAX_DAYS * 86_400_000
  );
}

/** Prune before taking the batch, including when consent is off. Keep the local plan and its history. */
export async function retirePending(store: StoreView<GasCase[]>, now: number) {
  const stale = (c: GasCase) => c.buildPending && !retryable(c, now);
  if (!store.snapshot().data.some(stale)) return;
  await store.update((cases) =>
    cases.map((c) => (stale(c) ? retireBuild(c, new Date(now)) : c)),
  );
}

/** E-25a. Each foreground retry owns one saved request. A fresh plan can supersede it
 * while authorization, the network or the serialized workspace writer is busy. */
export class BuildQueue {
  private active = new Map<string, symbol>();

  constructor(
    private store: StoreView<GasCase[]>,
    private now = Date.now,
  ) {}

  busy(id: string) {
    return this.active.has(id);
  }

  async run(
    id: string,
    retry: BuildPending | undefined,
    authorize: () => Promise<string | undefined>,
    allowed: () => boolean,
    send: () => Promise<BuildOutcome>,
    apply: (c: GasCase, outcome: BuildOutcome) => GasCase,
  ) {
    const read = () => this.store.snapshot().data.find((c) => c.id === id);
    const start = read();
    if (
      !start ||
      !open(start) ||
      start.buildPending !== retry ||
      (retry && (this.busy(id) || !retryable(start, this.now())))
    )
      return;
    const lines = (c: GasCase) =>
      c.planForm ? JSON.stringify(planFormLines(c.planForm)) : "";
    const token = Symbol();
    this.active.set(id, token);
    const current = (c?: GasCase) =>
      c &&
      c.id === id &&
      open(c) &&
      c.createdAt === start.createdAt &&
      c.draft.caseId === start.draft.caseId &&
      c.planText === start.planText &&
      (c.planForm === start.planForm || lines(c) === lines(start)) &&
      c.buildPending === retry &&
      (!retry || retryable(c, this.now())) &&
      this.active.get(id) === token &&
      allowed();
    try {
      const user = await authorize();
      if (!user || !current(read())) return;
      const outcome = await send();
      if (!current(read()) || (await authorize()) !== user || !current(read()))
        return;
      await this.store.update((cases) =>
        cases.map((c) => (current(c) ? apply(c, outcome) : c)),
      );
    } finally {
      if (this.active.get(id) === token) this.active.delete(id);
    }
  }
}
