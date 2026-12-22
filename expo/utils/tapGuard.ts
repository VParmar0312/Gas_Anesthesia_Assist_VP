/**
 * S-313, S-315, S-319: a double tap (a bounce, a gloved finger) whose first tap changed what is under the finger. The second
 * tap would act on something nobody chose, so for this long, in ms, it does nothing.
 */
export const BOUNCE_MS = 500;

/** For one control: false for a tap less than BOUNCE_MS after the last one that counted. */
export function tapGuard(clock: () => number = () => Date.now()) {
  let last = -Infinity;
  return (): boolean => {
    const at = clock();
    if (at >= last && at - last < BOUNCE_MS) return false;
    last = at;
    return true;
  };
}

/**
 * For a list whose lines leave when tapped. Ask before acting on a tap: false when another line left less than
 * BOUNCE_MS ago, so this one has just moved under the finger. `leaves`: this tap takes its own line away.
 */
export function lineGuard(clock: () => number = () => Date.now()) {
  let last: { line: string; at: number } | null = null;
  return (line: string, leaves: boolean): boolean => {
    const at = clock();
    if (last && last.line !== line && at >= last.at && at - last.at < BOUNCE_MS) return false;
    last = leaves ? { line, at } : null;
    return true;
  };
}
