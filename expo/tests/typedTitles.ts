/** S-546: scores the readers of a typed title on tests/fixtures/typed-titles*.tsv (the convention is at the top of each). */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AnesthesiaType, ProcedureCategory } from "../content/acgme/caseModel";
import { parseBoardLine } from "../content/acgme/board";
import { parseCaseText } from "../content/acgme/parseCaseText";
import { readCapture } from "../features/capture/readCapture";

const ANESTHETIC: Record<string, AnesthesiaType> = {
  G: "General",
  M: "MAC / sedation",
  S: "Spinal",
  E: "Epidural",
  C: "Combined spinal-epidural",
  B: "Peripheral nerve block, single shot",
  K: "Peripheral nerve block, continuous",
};
const CATEGORY: Record<string, ProcedureCategory> = {
  CPB: "Cardiac with CPB",
  OFF: "Cardiac without CPB",
  CS: "Cesarean section",
  HCS: "High-risk cesarean section",
  VD: "Vaginal delivery",
  HVD: "High-risk vaginal delivery",
  IE: "Intracerebral, endovascular",
  IV: "Intracerebral, open vascular",
  IN: "Intracerebral, open nonvascular",
  TH: "Intrathoracic, non-cardiac",
  VO: "Major vessel, open",
  VE: "Major vessel, endovascular",
};

export type Title = { title: string; anesthesia: string; category: string; near: boolean };
export function titles(file: string): Title[] {
  return readFileSync(join(__dirname, "fixtures", file), "utf8")
    .split("\n")
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const [title, anesthesia, category, near] = l.split("\t");
      return {
        title,
        anesthesia: anesthesia === "-" ? "" : [...anesthesia].map((c) => ANESTHETIC[c]).sort().join(" + "),
        category: category === "-" ? "" : CATEGORY[category],
        near: near === "n",
      };
    });
}

type Read = { anesthesia?: AnesthesiaType[]; category?: ProcedureCategory } | null | undefined;
export const readers: Record<"note" | "board" | "typed line", (title: string) => Read> = {
  note: (t) => parseCaseText(t).fields,
  board: (t) => parseBoardLine(t, []),
  "typed line": (t) => readCapture(t, []).parsed.fields,
};

/** What each reader got wrong. A guess is an answer the title does not state, the fault that reaches the ACGME form. */
export function score(rows: Title[], read: (title: string) => Read) {
  const wrong: string[] = [];
  const n = { anesthesia: 0, category: 0, guesses: 0, nearBoth: 0 };
  for (const r of rows) {
    const got = read(r.title);
    const a = [...(got?.anesthesia ?? [])].sort().join(" + ");
    const c = got?.category ?? "";
    if (a === r.anesthesia) n.anesthesia++;
    if (c === r.category) n.category++;
    if (a === r.anesthesia && c === r.category && r.near) n.nearBoth++;
    const given = (got?.anesthesia ?? []).some((x) => !r.anesthesia.split(" + ").includes(x));
    if (given) n.guesses++;
    if (c && c !== r.category) n.guesses++;
    if (a !== r.anesthesia) wrong.push(`${r.title}: ${a || "not stated"}, not ${r.anesthesia || "not stated"}`);
    if (c !== r.category) wrong.push(`${r.title}: ${c || "not stated"}, not ${r.category || "not stated"}`);
  }
  return { ...n, wrong };
}
