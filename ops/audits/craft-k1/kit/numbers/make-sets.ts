/**
 * tsx make-sets.ts [lines] : writes sets/open.json (seed 101, OPEN) and sets/held.json (seed 90210, HELD). The truth is known because
 * the line is built from it. Where the words do not say whose or whether, the truth is null: blank or asked.
 */
import { writeFileSync } from "node:fs";
import { HELD, OPEN, type Book } from "./lists";
import type { Item, Shape, Truth } from "./types";
const COUNT = Number(process.argv[2] ?? 4200);
const LB = 0.45359237, r1 = (n: number) => Math.round(n * 10) / 10;
export const bandOf = (mo: number) => (mo < 3 ? "<3 months" : mo < 36 ? "3 months to <3 years" : mo < 144 ? "3 to <12 years" : mo < 780 ? "12 to <65 years" : "≥65 years");

function make(book: Book, seed: number, tag: string): Item[] {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = <X>(a: readonly X[]): X => a[Math.floor(rnd() * a.length)];
  const p = (x: number) => rnd() < x, int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const kgText = (kg: number) => (p(0.12) ? { t: `${Math.round(kg / LB)} lb`, kg: r1(Math.round(kg / LB) * LB) } : { t: pick([`${kg} kg`, `${kg} kg`, `${kg}kg`]), kg });
  const items: Item[] = [], seen = new Set<string>();

  while (items.length < COUNT) {
    const who = pick(["adult", "adult", "adult", "child", "child", "infant", "infant", "mother", "woman"] as const);
    const shape = pick(["typed", "typed", "typed", "typed", "board", "board", "note", "note", "note", "voice", "planform", "own"] as Shape[]);
    const op = pick(book[who]), names: string[] = [], truth: Truth = {};
    // The patient's age: its words and its months.
    let age: string, months: number;
    const sex = who === "mother" || who === "woman" ? "F" : /TURP|orchiopexy|circumcision/.test(op) ? "M" : pick(["M", "F"]);
    if (who === "infant") {
      [age, months] = pick([
        () => { const n = int(2, 11); return [pick([`${n} wk old`, `${n} week old`, `${n}wk old`]), Math.floor((n * 7) / 30.44)] as [string, number]; },
        () => { const n = int(1, 6); return [`${n} day old`, 0] as [string, number]; },
        () => { const n = int(2, 11); return [pick([`${n} mo`, `${n} mo old`, `${n}mo`, `${n} m/o`, `${n} month old`, `${n} mo ${sex}`]), n] as [string, number]; },
      ])();
    } else if (who === "child" && p(0.2)) { const n = int(12, 34); age = pick([`${n} mo`, `${n} mo old`, `${n} m/o ${sex}`, `${n} month old`]); months = n; }
    else if (who === "child" && p(0.1)) { const n = int(1, 6); age = pick([`${n}.5 yo`, `${n}.5yo`, `${n}.5 year old`, `${n}.5 y/o`]); months = n * 12 + 6; }
    else {
      const n = who === "child" ? int(3, 11) : who === "mother" ? int(19, 43) : who === "woman" ? int(28, /BTL|tubal/.test(op) ? 44 : 74) : int(19, 88);
      age = pick([`${n}${sex}`, `${n}${sex}`, `${n}${sex}`, `${n}yo ${sex}`, `${n} yo`, `${n}yo`, `${n} y/o ${sex}`, `${n} year old`]); months = n * 12;
    }
    const typical = who === "infant" ? r1(3 + months * 0.6 + rnd()) : who === "child" ? r1(9 + (months / 12) * 2.4 + rnd() * 3) : int(48, 124);
    const has = p(0.6), w = kgText(typical);
    const theirs = () => { const k = kgText(int(52, 118)); return k.t; };
    const fill = (t: string) => t.replace(/\{A\}/g, () => `${int(24, 71)}${pick(["F", "M"])}`.replace(/./g, (c) => c)).replace(/\{W\}/g, theirs).replace(/\{Y\}/g, () => String(/^(?:FHx|father|mother|brother|sister)/.test(t) ? int(22, 60) : int(5, Math.max(6, Math.min(40, years - 12))))).replace(/\{C\}/g, () => String(int(1, Math.max(1, Math.min(5, years - 1))))).replace(/\{N\}/g, () => { const n = pick(book.firsts); if (!/^(?:nurse|RN)/.test(t)) names.push(n); return n; });
    const years = Math.floor(months / 12);
    const small = who === "infant" || who === "child";
    const sexed = (t: string) => t.replace(/\{A\}/, `${int(24, 58)}${/mom|mother|wife|sister|grandma|aunt|daughter/.test(t) ? "F" : "M"}`);

    const parts: string[] = [];
    // One hazard on two lines of five: real lines are mostly plain.
    const extra = (): string => {
      const kinds = who === "mother" ? ["besideMother", "filler"] : small ? ["other", "other", "otherChildOnly", years >= 2 ? "longChild" : "other", who === "infant" ? "loadInfant" : "load"] : ["other", "otherAdultOnly", "long", "long", "kinIll", "load", "loadAdult"];
      return fill(sexed(pick(book[pick(kinds) as "other"] as string[])));
    };
    if (shape === "planform" || shape === "own") {
      // A line on a case that is there: the case says the age, the line the weight or somebody else's.
      const first = `${op} ${age}`, line = has ? pick([`wt ${w.t}`, w.t, `weight ${w.t}, ${pick(book.filler)}`]) : p(0.6) ? extra() : pick(book.filler);
      const both = has && p(0.35) ? `${line}, ${extra()}` : line;
      push(shape, both, { kg: has ? w.kg : null, months, band: bandOf(months) }, { first });
      continue;
    }
    // What the anesthetic is.
    const words: string[] = op.split(/[^A-Za-z]+/).filter((x) => x.length > 2);
    const chance = rnd();
    let said = "", dx = "";
    if (chance < 0.45 && who !== "mother") { const [t, tech, access] = pick(book.tech); said = t; truth.tech = tech; truth.access = access ?? []; }
    else if (chance < 0.65 && who !== "mother") { const [t, tech, access] = pick(book.hedged); said = t; truth.tech = tech; if (access) truth.access = access; }
    else if (chance < 0.72 && who === "adult") { dx = pick(book.diagnosis); truth.tech = []; }
    else truth.tech = [];
    const cls = p(0.3) ? pick(book.asa) : undefined;
    if (cls) { truth.asa = cls[1]; } else if (p(0.08)) { said += `${said ? ", " : ""}${pick(book.notAsa)}`; truth.asa = null; }
    truth.emergency = !!cls?.[2];
    let urgent = "";
    if (!truth.emergency && p(0.05)) { urgent = pick(book.stat); truth.emergency = true; } else if (p(0.05)) said += `${said ? ", " : ""}${pick(book.notStat)}`;
    Object.assign(truth, { months, band: bandOf(months), kg: has ? w.kg : null });
    const theOp = dx || op, sep = pick([", ", " ", ", "]);
    const wt = has ? pick([w.t, `wt ${w.t}`, w.t]) : "";
    const facts = pick([[theOp, age, wt], [age, theOp, wt], [age, wt, theOp], [theOp, age, wt]]).filter(Boolean);
    let text: string;
    if (shape === "voice") {
      const n = months / 12, spoken = months >= 36 && Number.isInteger(n) ? `a ${n} year old ${sex === "M" ? "male" : "female"}` : `a ${age.replace(/m\/o/, "month old").replace(/y\/o/, "year old")}`;
      text = `${pick(book.spoken)} ${spoken} for ${theOp}${has ? `, ${typical} kilos` : ""}${said ? `, ${said}` : ""}${cls ? `, ${cls[0]}` : ""}${p(0.4) ? `, ${extra()}` : ""}`;
      if (has) truth.kg = typical;
    } else if (shape === "board") {
      const last = pick(book.surnames), name = pick([last, last.toUpperCase(), `${last}, ${pick(book.firsts)}`]); names.push(...name.split(", "));
      const cells = [pick(["0730", "OR 4", "Rm 12", "1115"]), name, age, theOp, wt, cls?.[0] ?? "", said, p(0.25) ? extra() : ""].filter(Boolean);
      text = cells.join(pick([" ", " ", " | ", "\t"]));
    } else if (shape === "note") {
      const lines = [[urgent, ...facts].filter(Boolean).join(sep)];
      if (said) lines.push(said);
      if (cls) lines.push(cls[0]);
      if (p(0.7)) lines.push(pick(book.filler));
      if (p(0.4)) lines.splice(int(1, lines.length), 0, who === "mother" ? extra() : p(0.5) ? extra() : fill(sexed(pick(small ? book.apart : book.apartAdult))));
      if (p(0.12)) { const last = pick(book.surnames); names.push(last); lines[0] = `${last} ${lines[0]}`; }
      text = lines.join(pick(["\n", "\n", ". ", "\n\n"]));
    } else {
      const name = p(0.12) ? pick(book.surnames) : ""; if (name) names.push(name);
      const line = [urgent, name, ...facts].filter(Boolean).join(sep === ", " && name ? " " : sep);
      text = [line, cls?.[0], said].filter(Boolean).join(pick([", ", " "])) + (p(0.4) ? `, ${extra()}` : "");
    }
    if (shape === "voice" || shape === "board") { if (urgent) truth.emergency = false; }
    // A board has no lines of its own: they are asked after the case.
    if (shape === "board") delete truth.access; else words.push(...`${said} ${dx}`.split(/[^A-Za-z]+/).filter((x) => x.length > 2));
    // Typed in small letters, or a board in capitals. "3m" could be months, so those stay.
    if (shape === "typed" && p(0.15) && !/\d[MF]\b/.test(text)) text = text.toLowerCase();
    if (shape === "board" && p(0.15)) text = text.toUpperCase();
    push(shape, text, truth, { words: [...new Set(words)].filter((x) => new RegExp(`\\b${x}\\b`, "i").test(text)) });

    function push(sh: Shape, t: string, tr: Truth, more: Partial<Item>) {
      const key = `${sh}|${more.first ?? ""}|${t}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push({ id: `${tag}${items.length + 1}`, shape: sh, text: t, truth: tr, ...(names.length ? { names: [...new Set(names)] } : {}), ...more });
    }
  }
  return items;
}
const save = (name: string, about: string, items: Item[]) => { writeFileSync(`${__dirname}/sets/${name}.json`, JSON.stringify({ about, items }).replace(/\},\{"id"/g, '},\n{"id"')); console.log(name, items.length, JSON.stringify(items.reduce((n: Record<string, number>, i) => ({ ...n, [i.shape]: (n[i.shape] ?? 0) + 1 }), {}))); };
if (process.argv[1].endsWith("make-sets.ts")) {
  save("open", "Generated, seed 101, lists OPEN. Rules may be tried on this set. Invented.", make(OPEN, 101, "o"));
  save("held", "NEVER TUNE ON IT. Generated, seed 90210, lists HELD. Run once, at the end, by the reader; its lines are not read while a rule is made.", make(HELD, 90210, "h"));
}
