/** right, blank or wrong of each field of one result, against the truth of its line. */
import type { Item, Truth } from "./types";
export type Grade = "right" | "blank" | "wrong";
export const FIELDS = ["kg", "months", "band", "asa", "tech", "access", "emergency", "category", "site", "title"] as const;
const list = (v: unknown) => [...((v as string[]) ?? [])].sort();
export function grade(x: Item, r: any): Partial<Record<(typeof FIELDS)[number], Grade>> {
  const out: Partial<Record<(typeof FIELDS)[number], Grade>> = {};
  for (const k of FIELDS) {
    const want = x.truth[k as keyof Truth];
    if (want === undefined || (r[k] === undefined && !r.error && !r.none)) continue;
    // A board has no class or emergency of its own: "Confirm ASA" is asked.
    if (x.shape === "board" && (k === "asa" || k === "emergency")) continue;
    const got = r[k];
    if (Array.isArray(want)) {
      const [w, g] = [list(want), list(got)];
      out[k] = w.join() === g.join() ? "right" : g.every((v) => w.includes(v)) ? "blank" : "wrong";
    } else if (k === "emergency") out[k] = !!got === want ? "right" : want ? "blank" : "wrong";
    else if (got === null || got === undefined) out[k] = want === null ? "right" : "blank";
    else if (want === null) out[k] = "wrong";
    // Pounds are rounded to a tenth of a kg.
    else out[k] = (k === "kg" ? Math.abs(got - (want as number)) <= 0.11 : got === want) ? "right" : "wrong";
  }
  return out;
}
