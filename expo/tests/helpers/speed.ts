/**
 * S-826: whether the app reads something fast enough, asked in a way that no slow or busy machine answers for it. The processor's own
 * time is taken, never the clock: a clock counts the waiting for a processor that other work holds. No I/O.
 */
import "./assertGuard.cjs";

const cpu = () => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1000;
};
/** The processor's milliseconds for `work`, which must do it all before it returns. */
export function cpuMs(work: () => unknown): number {
  const from = cpu();
  work();
  return cpu() - from;
}

const SAID = "craniotomy aneurysm lobectomy epidural cesarean arthroplasty fistula thyroidectomy fusion laparoscopic endarterectomy hernia".split(" ");
const LINES = ["left hip arthroplasty revision with spinal and block", "no prior laparoscopic hernia repair, epidural offered", "cervical fusion C4-6, then thyroidectomy and neck exploration"];
let turn = 0;
/**
 * A fixed job of the kind that Gas does with a list, about 50 ms on an M4: long patterns made and looked for in a line, words looked
 * up, and every row held against every case. Nothing of the app is in it, so a change to the app never makes it slower or faster.
 * It takes as much room as the app's readers do: a small job is not held up by a full processor cache as they are.
 */
export function yardstick(): number {
  turn++;
  let found = 0;
  const kept: string[][] = [];
  const patterns = Array.from({ length: 30 }, (_, i) => {
    // New words each time: the engine keeps a pattern that it has made before.
    const words = [0, 1, 2, 3].flatMap((n) => SAID.map((w) => `${w.slice(0, 3 + n)}${n}${i}${turn}(?:s|ies)?|${w}(?=\\s+x${n})`)).join("|");
    return new RegExp(`(?<!\\b(?:no|prior|h\\/o)\\s+(?:\\w+\\s+)?)\\b(?:${words})\\b`, "gi");
  });
  for (const pattern of patterns)
    for (const line of LINES) {
      for (const m of line.matchAll(pattern)) found += m.index;
      kept.push(JSON.parse(JSON.stringify(line.replace(/[^\p{L}\d ]/gu, "").toLowerCase().split(/\s+/))));
    }
  for (const a of kept) {
    const near = kept.flatMap((b, at) => {
      let off = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) off++;
      return off < 9 ? [{ at, off }] : [];
    });
    found += near.sort((x, y) => x.off - y.off).length;
  }
  return found;
}

/**
 * How many yardsticks `work` takes. Each run is held against the quickest of those right before and right after it, and the best of
 * twelve runs at most is the answer: other work on the computer slows some runs, and a yardstick beside a run is slowed with it. It
 * stops as soon as the answer is under `limit`. The first yardsticks count for nothing, for the engine is slow at what it does for
 * the first time, and beside a slow yardstick everything looks fast.
 */
export function yardsticks(work: () => unknown, limit: number): number {
  const some = () => Math.min(...[1, 2, 3].map(() => cpuMs(yardstick)));
  for (let i = 0; i < 3; i++) some();
  let best = Infinity;
  for (let i = 0, before = some(); i < 12 && !(best < limit); i++) {
    const took = cpuMs(work);
    const after = some();
    best = Math.min(best, took / Math.min(before, after));
    before = after;
  }
  return best;
}
