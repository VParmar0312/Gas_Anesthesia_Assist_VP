import { readFileSync } from "node:fs";
import type { Line, Out } from "./types";
export const load = (set: string, tag: string): [Line, Out][] => {
  const outs = new Map(readFileSync(`out/${set}.${tag}.jsonl`, "utf8").split("\n").filter(Boolean).map((x) => JSON.parse(x) as Out).map((o) => [o.id, o]));
  return (JSON.parse(readFileSync(`sets/${set}.json`, "utf8")) as Line[]).map((l) => [l, outs.get(l.id)!]);
};
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const tagless = (t: string) => t.replace(/\[(?:NAME|ID|DATE|PLACE|AGE>89|CONTACT)\]/g, " ");
/** How often a word stands in a text, whole; a name also joined to the age ("62MAli"). */
const times = (t: string, w: string, joined = false) => (tagless(t).match(new RegExp(`(?:(?<![\\p{L}\\d])${joined ? "|(?<=\\d[MF])" : ""})${esc(w)}(?![\\p{L}\\d])`, "giu")) ?? []).length;
/** The readers whose text is kept or leaves; `kept` masks every word Gas does not know, so its lost words are its own count. */
export const TEXTS = ["sheet", "note", "form", "message", "own", "siri", "paste"] as const;
export const NAMED = [...TEXTS, "label", "board", "kept"] as const;
export type Verdict = {
  /** reader -> parts of a name still in it */ left: Record<string, string[]>;
  /** reader -> clinical words gone from it */ lost: Record<string, string[]>;
  rooms: Record<string, string[]>; att?: string; attBoard?: string; age?: string; ageBoard?: string; again: string[]; imp?: string;
};
const said = (want: string, got: string) => (got === want ? "right" : got === "" ? "blank" : "wrong");
export function judge(l: Line, o: Out): Verdict {
  const v: Verdict = { left: {}, lost: {}, rooms: {}, again: l.again ? (o.again ?? []) : [] };
  if (l.cell) { v.imp = l.whole ? (o.imp === l.text ? "right" : o.impSaid ? "blank" : "wrong") : l.asked ? (o.imp ? "wrong" : "right") : undefined; return v; }
  const missing = (want: string[], t: string) => { const need = new Map<string, number>(); for (const w of want) need.set(w.toLowerCase(), (need.get(w.toLowerCase()) ?? 0) + 1); return [...need].flatMap(([w, n]) => Array(Math.max(0, Math.min(n, times(l.text, w)) - times(t, w))).fill(w) as string[]); };
  for (const r of NAMED) { const left = (l.gone ?? []).filter((w) => times(o[r], w, true)); if (left.length) v.left[r] = left; }
  // The message drops the patient's age by design (planCheck.ts withoutAge).
  const aged = l.age ? (l.keep ?? []).filter((w) => !/^\d{1,3}[mf]$|^(?:day|old)$/i.test(w) && !new RegExp(`\\b${esc(w)} day old`).test(l.text)) : l.keep;
  for (const r of TEXTS) { const gone = missing((r === "message" ? aged : l.keep) ?? [], o[r]); if (gone.length) v.lost[r] = gone; }
  if (l.label) for (const r of ["label", "board"] as const) { const gone = missing(l.label, o[r]); if (gone.length) v.lost[r] = gone; }
  for (const r of ["note", "form", "message"] as const) { const left = (l.rooms ?? []).filter((w) => times(o[r], w)); if (left.length) v.rooms[r] = left; }
  if (l.att !== undefined) { v.att = said(l.att, o.att); v.attBoard = o.board ? said(l.att, o.attBoard) : undefined; }
  if (l.age !== undefined) { v.age = said(l.age, o.age); v.ageBoard = o.board ? said(l.age, o.ageBoard) : undefined; }
  return v;
}
/** Every test of the line met, in every reader but `paste`: there the resident checks the text before it is kept. */
export const meets = (v: Verdict, l: Line) => ![v.left, v.lost, v.rooms].some((x) => Object.keys(x).some((r) => r !== "paste")) && !v.again.length && (v.imp ?? "right") === "right" && [v.att, v.attBoard, v.age, v.ageBoard].every((x) => (x ?? "right") === "right") && !!l;
export const show = (x: Record<string, string[]>) => { const by = new Map<string, string[]>(); for (const [r, w] of Object.entries(x)) { const k = w.join(" "); by.set(k, [...(by.get(k) ?? []), r]); } return [...by].map(([w, r]) => `"${w}" ${r.join(",")}`).join("; "); };
