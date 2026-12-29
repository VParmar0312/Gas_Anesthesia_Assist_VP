/**
 * C3.1 (T-C3.1, spike S12): how long Gas took to open, kept on this phone and shown to testers only. Launch is the time from
 * the start of the process to the first frame after Today's first layout; the layout's own time is kept beside it.
 * Times are compared only between launches of one bundle, one motion engine and one lock state.
 */
export type Launch = {
  /** When, as an ISO time. */
  at: string;
  /** The update's id, or "built-in". */
  bundle: string;
  /** "legacy", "reanimated" or "none". */
  engine: string;
  /** App lock covered the resident's own record when Today was first drawn. */
  locked: boolean;
  /** Process start to Today's first layout, ms; null when it was not measured. */
  layoutMs: number | null;
  /** Process start to the first frame after it, ms. */
  frameMs: number | null;
  /** Memory five seconds later, MB. */
  memoryMB: number | null;
};

/** Launches kept of each kind. */
export const LAUNCHES_KEPT = 10;
/** Launches kept in all. */
const KEPT_IN_ALL = 60;
/** iOS can start the process long before the resident opens Gas (prewarming): a longer time is no launch. */
export const LONGEST_LAUNCH_MS = 20_000;

/** From the start of the process to `now`, both in ms since 1970; null without a real start (-1 is a failed read). */
export function sinceStart(startMs: number | null | undefined, now: number): number | null {
  if (typeof startMs !== "number" || !(startMs > 0)) return null;
  const ms = Math.round(now - startMs);
  return ms >= 0 && ms <= LONGEST_LAUNCH_MS ? ms : null;
}
/** Bytes as MB with one decimal; null for a failed read. */
export const megabytes = (bytes: number | null | undefined): number | null =>
  typeof bytes === "number" && bytes > 0 ? Math.round((bytes / 1_048_576) * 10) / 10 : null;

const kind = (l: Launch) => `${l.bundle}|${l.engine}|${l.locked}`;
const num = (v: unknown) => v === null || (typeof v === "number" && Number.isFinite(v));
/** What was stored, without anything that is not a launch. */
export function launchesIn(text: string | null): Launch[] {
  try {
    const all: unknown = JSON.parse(text ?? "[]");
    if (!Array.isArray(all)) return [];
    return all.filter(
      (l): l is Launch =>
        !!l && typeof l.at === "string" && typeof l.bundle === "string" && typeof l.engine === "string" &&
        typeof l.locked === "boolean" && num(l.layoutMs) && num(l.frameMs) && num(l.memoryMB),
    );
  } catch {
    return [];
  }
}
/** Newest first, with the last LAUNCHES_KEPT of each kind. */
export function withLaunch(all: readonly Launch[], launch: Launch): Launch[] {
  const seen = new Map<string, number>();
  return [launch, ...all]
    .filter((l) => {
      const n = (seen.get(kind(l)) ?? 0) + 1;
      seen.set(kind(l), n);
      return n <= LAUNCHES_KEPT;
    })
    .slice(0, KEPT_IN_ALL);
}
export function median(values: readonly (number | null)[]): number | null {
  const known = values.filter((v): v is number => v !== null).sort((a, b) => a - b);
  if (!known.length) return null;
  const mid = Math.floor(known.length / 2);
  return known.length % 2 ? known[mid] : Math.round(((known[mid - 1] + known[mid]) / 2) * 10) / 10;
}
export type LaunchKind = Pick<Launch, "bundle" | "engine" | "locked" | "layoutMs" | "frameMs" | "memoryMB"> & { launches: number };
/** One line per kind, the newest kind first, each number the median of its measured launches. */
export function launchKinds(all: readonly Launch[]): LaunchKind[] {
  const kinds = new Map<string, Launch[]>();
  for (const l of all) kinds.set(kind(l), [...(kinds.get(kind(l)) ?? []), l]);
  return [...kinds.values()].map((of) => ({
    bundle: of[0].bundle,
    engine: of[0].engine,
    locked: of[0].locked,
    launches: of.length,
    layoutMs: median(of.map((l) => l.layoutMs)),
    frameMs: median(of.map((l) => l.frameMs)),
    memoryMB: median(of.map((l) => l.memoryMB)),
  }));
}
/** "built-in bundle", or the first eight characters of an update's id. */
export const bundleName = (bundle: string): string => (bundle === "built-in" ? "built-in bundle" : `update ${bundle.slice(0, 8)}`);
/** A kind in words. */
export function launchLine(k: LaunchKind): string {
  const ms = (v: number | null) => (v === null ? "not measured" : `${Math.round(v)} ms`);
  return [
    `${bundleName(k.bundle)}, ${k.engine} motion, ${k.locked ? "locked" : "unlocked"}`,
    `${k.launches} ${k.launches === 1 ? "launch" : "launches"}`,
    `first frame ${ms(k.frameMs)}`,
    `layout ${ms(k.layoutMs)}`,
    `memory ${k.memoryMB === null ? "not measured" : `${k.memoryMB} MB`}`,
  ].join(" · ");
}
