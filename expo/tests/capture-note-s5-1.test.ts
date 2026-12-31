/**
 * S-346 (D-118, D-07): the Start a case note kept for the day. A spy storage records every write; no written value may
 * hold an identifier. Synthetic text only.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { knownWord } from "../content/acgme/laterNames";
import { maskDates, maskUnknownWords } from "../content/acgme/maskNames";
import {
  heldCaptures,
  holdCapture,
  type OpenCapture,
  registerCapture,
  releaseAllCaptures,
  releaseCapture,
} from "../content/captureHold";
import { localDate } from "../content/serviceDay";
import { SAMPLE_NOTE } from "../content/welcomeDemo";
import { readCapture } from "../features/capture/readCapture";
import { erasePhoneData } from "../services/account";
import { CAPTURE_NOTE_KEY, CAPTURE_NOTE_MAX, CaptureNotes, noteToKeep, stillHolds } from "../services/captureNote";
import { fileText } from "./helpers/source";
import { cpuMs } from "./helpers/speed";

const fixture = (name: string) => JSON.parse(readFileSync(join(__dirname, "fixtures", name + ".json"), "utf8"));
const draft = (text: string, more: Partial<OpenCapture> = {}): OpenCapture => ({ into: "", text, saving: false, ...more });
const at = new Date(2026, 11, 22, 15, 29);
const today = localDate(at);

/** Phone storage that records each write. */
function spy(start: Record<string, string> = {}) {
  const map = new Map(Object.entries(start));
  const sets: [string, string][] = [];
  const removes: string[] = [];
  return {
    map,
    sets,
    removes,
    getItem: async (k: string) => map.get(k) ?? null,
    setItem: async (k: string, v: string) => (sets.push([k, v]), void map.set(k, v)),
    removeItem: async (k: string) => (removes.push(k), void map.delete(k)),
    getAllKeys: async () => [...map.keys()],
    multiRemove: async (ks: string[]) => ks.forEach((k) => map.delete(k)),
  };
}

/** A name joined to a digit ("Khan62M") counts as left. */
const has = (text: string, word: string) => {
  const edge = /\d/.test(word) ? "[\\p{L}\\d]" : "\\p{L}";
  return new RegExp(`(?<!${edge})${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!${edge})`, "iu").test(text);
};

/** Saves each text through a store of its own; the identifier words left in what was written. */
async function leaks(items: { text: string; words: string[]; staff: string[] }[]) {
  const left: { word: string; text: string }[] = [];
  for (const { text, words, staff } of items) {
    const kv = spy();
    const notes = new CaptureNotes(kv);
    await notes.save([draft(text)], staff, at);
    for (const [key, value] of kv.sets) {
      assert.equal(key, CAPTURE_NOTE_KEY);
      // The record's own key "day" is no name, so its values are searched.
      const written = Object.values(JSON.parse(value).notes).flatMap((n) => Object.values(n as object)).join("\n");
      for (const word of words) if (has(written, word)) left.push({ word, text });
    }
  }
  return left;
}

const nameWords = (text: string) => text.match(/\p{L}[\p{L}\p{M}'’-]+/gu) ?? [];

test("S-346: no identifier of the 12 de-identification sets and the 3 board sets is in anything written", async () => {
  const deid = readdirSync(join(__dirname, "fixtures")).filter((f) => /^deid-.*\.json$/.test(f));
  assert.equal(deid.length, 12);
  const items = deid.flatMap((f) => {
    const { snippets, keepNames = [] } = fixture(f.replace(".json", ""));
    return snippets.map((s: { text: string; identifiers: { type: string; text: string }[] }) => ({
      text: s.text,
      words: s.identifiers.flatMap((x) => (x.type === "NAME" ? nameWords(x.text) : [x.text])),
      staff: keepNames,
    }));
  });
  for (const f of ["board-golden", "board-heldout", "board-heldout3"]) {
    const { lines, attendings } = fixture(f);
    for (const x of lines) items.push({ text: x.line, words: (x.ids ?? []).flatMap((id: string) => (/\d/.test(id) ? [id] : nameWords(id))), staff: attendings });
  }
  assert.equal(items.length, 655);
  assert.equal(items.flatMap((x) => x.words).length, 723);
  assert.deepEqual(await leaks(items), []);
});

test("S-346: the blind set, scored once: no name that no list knows is kept; the surnames that are also words are counted", async () => {
  const { snippets } = fixture("capture-note-heldout");
  const items = snippets.map((s: { text: string; names: string[]; staff?: string[] }) => ({
    text: s.text,
    words: s.names,
    staff: s.staff ?? [],
  }));
  const all: string[] = items.flatMap((x: { words: string[] }) => x.words);
  const left = (await leaks(items)).map((x) => x.word);
  assert.equal(all.length, 108);
  assert.deepEqual(left.filter((w) => !knownWord(w)), []);
  // The known miss (THREAT-MODEL T22): 4 of the 42 name words (6 before S-426) in the 40 lines whose surname is also a word.
  assert.deepEqual(left, ["sharp", "Major", "Major", "Cotton"]);
  // The mask does this, not the reader before it: readCapture alone leaves 36 (60 before S-572, 58 before S-627, 44 before S-661, 43 before S-426, 40 before S-780, 39 before S-771).
  const before = items.flatMap((x: { text: string; words: string[]; staff: string[] }) => {
    const { clean } = readCapture(x.text, x.staff).parsed;
    return x.words.filter((w) => has(clean, w));
  });
  assert.equal(before.length, 36);
});

test("S-346: what the mask costs over the golden notes", () => {
  const facts = (r: ReturnType<typeof readCapture>) =>
    JSON.stringify([r.parsed.fields, r.parsed.plan.procedure?.setupIds ?? r.parsed.plan.procedure?.text]);
  const tags = (t: string) => t.split("[NAME]").length;
  let notes = 0;
  let lost = 0;
  let changed = 0;
  for (const name of ["plan-golden", "plan-heldout", "plan-heldout2", "plan-heldout3", "plan-heldout4", "first-detail-golden", "spoken-cases"]) {
    const set = fixture(name);
    for (const c of set.cases ?? set) {
      if (!c.text) continue;
      const staff = c.staff ?? set.staff ?? [];
      const typed = readCapture(c.text, staff);
      const kept = noteToKeep(draft(c.text), staff);
      notes++;
      lost += tags(kept) - tags(typed.parsed.clean);
      if (facts(readCapture(kept, staff)) !== facts(typed)) changed++;
      assert.equal(noteToKeep(draft(kept), staff), kept, "cleaning a kept note again changes nothing");
    }
  }
  assert.deepEqual({ notes, lost, changed }, { notes: 227, lost: 17, changed: 1 });
});

test("S-346: the mask keeps staff, ages, setup names and short forms, and takes the rest", () => {
  const mask = (t: string, staff: string[] = []) => maskUnknownWords(t, staff);
  assert.equal(mask("62M quillen lap chole"), "62M [NAME] lap chole");
  assert.equal(mask("FENN-62M-TKA"), "[NAME]-62M-TKA");
  assert.equal(mask("okafor62M TKA"), "[NAME]62M TKA");
  assert.equal(mask("62M Ross TKA"), "62M [NAME] TKA");
  assert.equal(mask("8 mo Ross procedure"), "8 mo Ross procedure");
  assert.equal(mask("TKA with Feldstein", ["Feldstein"]), "TKA with Feldstein");
  assert.equal(mask("Thirty-eight year old, eighteen gauge IV"), "Thirty-eight year old, eighteen gauge IV");
  assert.equal(mask("[AGE>89] [NAME] TKA, etco2 35, roc50"), "[AGE>89] [NAME] TKA, etco2 35, roc50");
  assert.equal(noteToKeep(draft(SAMPLE_NOTE), []), SAMPLE_NOTE);
});

test("S-346: a short name joined to an age, a sex or another digit is taken out, and the units there stay", async () => {
  const names = "Khan Kim Diaz Doe Wu Ali Lee Cole Reed Ruiz Shah Cruz Ward Hall Ray Kaur Xu Feng".split(" ");
  const forms = [
    (n: string) => `${n}62M TKA spinal`,
    (n: string) => `${n.toLowerCase()}62m tka spinal`,
    (n: string) => `62M${n} TKA spinal`,
    (n: string) => `62M-${n} TKA spinal`,
    (n: string) => `62${n.toLowerCase()} tka spinal`,
    (n: string) => `${n}3 62M TKA spinal`,
    (n: string) => `${n} 62M TKA spinal`,
  ];
  const kept = names.flatMap((n) => forms.map((f) => [n, noteToKeep(draft(f(n)), [])]));
  assert.equal(kept.length, 126);
  assert.deepEqual(kept.filter(([n, text]) => !text || text.toLowerCase().includes(n.toLowerCase())), []);
  const mask = (t: string) => maskUnknownWords(t, []);
  assert.equal(mask("62MAli TKA"), "62M[NAME] TKA");
  assert.equal(mask("Khan62M TKA"), "[NAME]62M TKA");
  assert.equal(mask("TKA 李 62M"), "TKA [NAME] 62M");
  assert.equal(mask("Ward-TKA, x-ray, post-op"), "[NAME], x-ray, post-op");
  const units = "30yoM T&A, HCO3 22, A&Ox3, ket50, prop200, BMI40, L4-S1, 30min";
  assert.equal(mask(units), units);
});

test("S-346: an age over 89, a date and a number spoken in words are taken out; other spoken numbers stay", () => {
  const keeps = (t: string) => noteToKeep(draft(t), []);
  assert.equal(keeps("ninety four year old hip fx spinal"), "[AGE>89] hip fx spinal");
  assert.equal(keeps("ninety-four yo hip fx"), "[AGE>89] hip fx");
  assert.equal(keeps("one hundred and two year old hip fx"), "[AGE>89] hip fx");
  assert.doesNotMatch(keeps("she turned ninety four, hip fx spinal"), /ninety/);
  assert.equal(keeps("62M TKA born march fourth nineteen sixty two"), "62M TKA [DATE]");
  assert.equal(keeps("TKA dob three four sixty two"), "TKA [DATE]");
  assert.equal(keeps("62M TKA mrn four five five two zero nine one"), "62M TKA [ID] [ID]");
  for (const same of ["seventy two year old TKA spinal", "TKA with one or two IVs and an eighteen gauge"])
    assert.equal(keeps(same), same);
  assert.equal(keeps("surgery 12/21 two IVs"), "surgery [DATE] two IVs");
  assert.equal(keeps("surgery on 12/21 sixty two year old TKA"), "surgery on [DATE] sixty two year old TKA");
});

test("S-346: a list of cases without ages is a board too; one patient's note with a year or a volume is not", () => {
  const names = ["Stone", "Power", "Burns", "Lee", "Khan", "Quillen"];
  const cases = ["TKA", "colonoscopy", "hip ORIF", "EGD", "lap chole", "thyroidectomy"];
  const times = ["1100", "7:30", "1230", "0915", "1400", "0730"];
  const rows: ((i: number, at: number) => string)[] = [
    (i, at) => `${names[i]} ${cases[at]}`,
    (i, at) => `${times[at]} ${names[i]} ${cases[at]}`,
    (i, at) => `${names[i]} ${5520913 + i} ${cases[at]}`,
    (i, at) => `OR ${i + 1} ${names[i]} ${cases[at]}`,
    (_, at) => cases[at],
  ];
  const kept: string[] = [];
  for (const row of rows)
    for (const n of [2, 3, 6])
      for (const sep of ["\n", "\n\n", "; ", " | "])
        for (let turn = 0; turn < 6; turn++) {
          const text = Array.from({ length: n }, (_, i) => row(i, (i + turn) % 6)).join(sep);
          for (const into of ["", "case-1"]) if (noteToKeep(draft(text, { into }), [])) kept.push(text);
        }
  assert.deepEqual(kept, []);
  assert.equal(noteToKeep(draft("1100 Stone TKA 1230 Power colonoscopy"), []), "");
  for (const one of ["hernia repair 2012, lap chole 2019, now TKA 62M spinal", "lap chole 45F\n1000 ml LR\nGETA", "EGD, colonoscopy 50M MAC"])
    assert.equal(noteToKeep(draft(one), []), one);
});

test("S-346: a list of cases is not kept however its cases open and whatever the operations are called", async () => {
  const typed = [
    "7:30a Stone knee scope\n8:30a Power L shoulder\n9:30a Major hernia",
    "7:30am Stone knee scope\n8:30am Power L shoulder",
    "7am Stone 41 knee scope\n8am Power 42 L shoulder",
    "1. Stone LTKA\n2. Power RTHA",
    "0730\nStone\nport\n0830\nPower\nback",
    "Stone 41F knee scope\nPower 41F port",
    "Bishop IVC filter 41F\nFox TIPS",
  ];
  const kv = spy();
  const notes = new CaptureNotes(kv);
  for (const text of typed) for (const into of ["", "case-1"]) await notes.save([draft(text, { into })], [], at);
  assert.deepEqual([kv.sets, kv.removes], [[], []]);

  const names = ["Stone", "Power", "Burns", "Major", "Quillen", "Okafor"];
  const operations = [
    ["TKA", "colonoscopy", "hip ORIF", "EGD", "lap chole", "thyroidectomy"],
    ["knee scope", "L shoulder", "back", "hernia", "toe amp", "port"],
    ["LTKA", "RTHA", "TLIF", "C/S", "LHC", "I&D"],
  ];
  const rows: ((n: string, o: string, i: number) => string)[] = [
    (n, o) => `${n} ${o}`,
    (n, o) => `${o} ${n}`,
    (n, o) => `${n}\t${o}`,
    (n, o, i) => `${i + 1}. ${n} ${o}`,
    (n, o, i) => `${i + 1}) ${n} ${o}`,
    (n, o, i) => `${7 + i}am ${n} ${o}`,
    (n, o, i) => `${7 + i}:30a ${n} ${o}`,
    (n, o, i) => `${n} ${o} ${7 + i}-${8 + i}`,
    (n, o, i) => `rm${i + 1} ${n} ${o}`,
    (n, o, i) => `${n} ${40 + i} ${o}`,
  ];
  let count = 0;
  const kept: string[] = [];
  for (const ops of operations)
    for (const row of rows)
      for (const sep of ["\n", "; ", " / ", " then ", " and ", ". ", " - ", " & ", " + ", " > "])
        for (const [n, turn] of [[2, 0], [2, 3], [3, 1], [5, 4]]) {
          count++;
          const text = Array.from({ length: n }, (_, i) => row(names[(i + turn) % 6], ops[(i + turn) % 6], i)).join(sep);
          if (noteToKeep(draft(text), [])) kept.push(text);
        }
  assert.equal(count, 1200);
  assert.deepEqual(kept, []);
});

test("S-346: the two sets of written lists: none is kept as lines; one patient's note over lines mostly is", () => {
  const set = fixture("capture-note-lists");
  const boards: string[] = [...set.boards, ...set.second.boards];
  const own: string[] = [...set.notes, ...set.second.notes];
  const keeps = (t: string) => !!noteToKeep(draft(t), []);
  assert.deepEqual([boards.length, own.length], [70, 70]);
  const kept = (join: string) => boards.map((t) => t.replace(/\n/g, join)).filter(keeps).length;
  assert.deepEqual(["\n", "; ", " / "].map(kept), [0, 0, 0]);
  // The known miss (THREAT-MODEL T22): the same lists on one line, joined by a comma, a full stop, a dash or a space.
  assert.deepEqual([", ", ". ", " - ", " "].map(kept), [10, 7, 8, 35]);
  // The cost: these are not kept, as before the unit.
  assert.deepEqual(own.filter((t) => !keeps(t)).length, 5);
});

test("S-346: every kind of line break parts the lines of a list, and an arrow parts two cases", () => {
  const set = fixture("capture-note-lists");
  const lists: string[] = [...set.boards, ...set.second.boards];
  for (const sep of ["\r\n", "\r", "\v", "\f", "\u0085", "\u2028", "\u2029", " \u2028 "]) {
    assert.equal(noteToKeep(draft(["Stone TKA", "Power colonoscopy", "Burns hip ORIF"].join(sep)), []), "", JSON.stringify(sep));
    assert.equal(lists.filter((l) => noteToKeep(draft(l.replace(/\n/g, sep)), [])).length, 0, JSON.stringify(sep));
  }
  assert.equal(noteToKeep(draft("Stone TKA → Power EGD"), []), "");
  // One patient's note keeps its lines.
  assert.equal(noteToKeep(draft("62M lap chole\u2028GETA asa 2"), []), "62M lap chole\nGETA asa 2");
});

test("S-346: inactive then background cleans the text once; other staff or other text cleans it again", async () => {
  const kv = spy();
  const notes = new CaptureNotes(kv);
  const text = "62M lap chole w Feldstein";
  await notes.save([draft(text)], [], at);
  await notes.save([draft(text)], [], at);
  assert.equal(kv.sets.length, 1);
  assert.doesNotMatch(notes.get("", today)!.text, /Feldstein/);
  await notes.save([draft(text)], ["Feldstein"], at);
  assert.match(notes.get("", today)!.text, /Feldstein/);
  await notes.save([draft(text, { board: true })], ["Feldstein"], at);
  assert.equal(notes.get("", today), undefined, "chosen as a board since");
});

test("S-346: a date in figures is taken out in any letter case and order; a dose or an age beside a month word stays", () => {
  const keeps = (t: string) => noteToKeep(draft(t), []);
  const dates =
    "4 March 1962|4 march 1962|march 4 1962|march 4, 1962|march 4th 1962|4th of march 1962|march the 4th 1962|MARCH 4 1962|" +
    "mar 4 1962|4 mar 62|04mar1962|04-mar-1962|4/mar/1962|1962-mar-04|dec 3 1971|sept 9 1950|9 sept 1950|june 12 1958|may 4 1962|" +
    "4th of may|march 1962|march 4|september ninth 1950|september 9 nineteen fifty|march 4 twenty eighteen|25/12/1962|4.3.62|" +
    "dob 4 march 1962|born 4 march 62|born march 4 1962";
  for (const date of dates.split("|"))
    for (const [a, b] of [["TKA 62M ", " spinal"], ["", ", TKA 62M spinal"], ["TKA 62M spinal ", ""]])
      assert.equal(keeps(a + date + b), `${a}[DATE]${b}`, date);
  for (const same of ["TKA 62M may 2 units be ready", "TKA 62M dec 8 mg", "L3-4-5 fusion 62M", "asa 3 62M march in at noon", "roc 50 ett 7.5 rate 12-14"])
    assert.equal(maskDates(same), same);
  assert.equal(maskDates("march 4 62M TKA"), "[DATE] 62M TKA");
});

test("S-346: a kept note that is emptied or typed over is let go; an edited one stays", () => {
  const kept = "62M [NAME] lap chole GETA asa 2";
  assert.ok(stillHolds(kept, kept));
  assert.ok(stillHolds("62M lap chole GETA asa 3, wants regional", kept));
  for (const text of ["", "  ", "4", "45F TKA spinal"]) assert.equal(stillHolds(text, kept), false, text);
  const sheet = fileText("features/capture/CaptureSheet.tsx").replace(/\s+/g, " ");
  const change = /const change = .*? \};/.exec(sheet)![0];
  assert.match(change, /if \(kept && sample !== "1" && !stillHolds\(v, kept\.text\)\) void captureNote\.forget\(into \?\? ""\);/);
  assert.match(change, /if \(note && !stillHolds\(v, note\.text\)\) setNote\(undefined\);/);
  assert.match(sheet, /void captureNote\.forget\(into\); setNote\(undefined\); setText\(""\);/);
  assert.match(sheet, /\.test\(text\) \? " Names, dates and words Gas does not know were taken out. Check it first\."/);
});

test("S-346: a board is never written, whether it was chosen, guessed or pasted on a case's page", async () => {
  const kv = spy();
  const notes = new CaptureNotes(kv);
  for (const f of ["board-golden", "board-heldout", "board-heldout3"]) {
    const { lines, attendings } = fixture(f);
    const typed: string[] = lines.map((x: { line: string }) => x.line);
    for (const text of typed) await notes.save([draft(text, { board: true })], attendings, at);
    for (let i = 0; i < typed.length; i += 5)
      for (const into of ["", "case-1"])
        await notes.save([draft(typed.slice(i, i + 5).join("\n"), { into })], attendings, at);
  }
  await notes.save([draft("lap chole 45F GETA; TURP 71M spinal")], [], at);
  assert.deepEqual([kv.sets, kv.removes], [[], []]);
  // A note that becomes a board: the note kept before it goes.
  await notes.save([draft("lap chole 45F GETA")], [], at);
  await notes.save([draft("lap chole 45F GETA", { board: true })], [], at);
  assert.equal(kv.map.size, 0);
});

test("S-346: nothing is written or removed while a save runs, for the sample, or for a page opened before the read", async () => {
  const kv = spy();
  const notes = new CaptureNotes(kv);
  await notes.save([draft("lap chole 45F", { saving: true }), draft(SAMPLE_NOTE, { sample: "1" })], [], at);
  assert.deepEqual([kv.sets, kv.removes], [[], []]);
  await notes.save([draft("lap chole 45F")], [], at);
  assert.equal(kv.sets.length, 1);
  await notes.save([draft("", { saving: true }), draft(SAMPLE_NOTE, { sample: "1" })], [], at);
  assert.deepEqual([kv.sets.length, kv.removes.length], [1, 0]);
  const relaunched = new CaptureNotes(kv);
  await relaunched.save([draft("")], [], at);
  await relaunched.load();
  assert.equal(relaunched.get("", today)?.text, "lap chole 45F");
  // Once it was offered, an emptied field forgets it.
  await relaunched.save([draft("  ")], [], at);
  assert.equal(kv.map.size, 0);
});

test("S-346: a restart gives the note back the same day; the next local day it is gone and so is the key", async () => {
  const kv = spy();
  const first = new CaptureNotes(kv);
  await first.save(
    [draft("62M quillen lap chole", { date: "2026-12-23" }), draft("add an arterial line", { into: "case-1" })],
    [],
    at,
  );
  // The same text again writes nothing and keeps the time it was first kept.
  await first.save([draft("62M quillen lap chole", { date: "2026-12-23" })], [], new Date(at.getTime() + 60_000));
  assert.equal(kv.sets.length, 1);

  const second = new CaptureNotes(kv);
  let told = 0;
  second.subscribe(() => told++);
  assert.equal(second.get("", today), undefined);
  await second.dropOldDays(today);
  assert.ok(told > 0);
  assert.deepEqual(second.get("", today), { text: "62M [NAME] lap chole", date: "2026-12-23", day: today, at: at.getTime() });
  assert.equal(second.get("case-1", today)?.text, "add an arterial line");
  assert.equal(second.get("case-2", today), undefined);
  assert.equal(second.get("", "2026-12-23"), undefined, "not offered on another day, dropped yet or not");

  const nextDay = new CaptureNotes(kv);
  await nextDay.dropOldDays("2026-12-23");
  assert.equal(nextDay.get("", today), undefined);
  assert.equal(kv.map.size, 0);
});

test("S-346: starting, cancelling or discarding forgets that page's note, also when a write is still waiting", async () => {
  const kv = spy();
  const notes = new CaptureNotes(kv);
  await notes.load();
  const waiting = notes.save([draft("lap chole 45F"), draft("add an arterial line", { into: "case-1" })], [], at);
  const gone = notes.forget("");
  assert.equal(notes.get("", today), undefined, "at once, so the next page opens empty");
  await Promise.all([waiting, gone]);
  assert.deepEqual(Object.keys(JSON.parse(kv.map.get(CAPTURE_NOTE_KEY)!).notes), ["case-1"]);
  await notes.forget("case-1");
  assert.equal(kv.map.size, 0);
  const removes = kv.removes.length;
  await notes.forget("");
  assert.equal(kv.removes.length, removes, "nothing kept, nothing to remove");
});

test("S-346: Erase leaves no note, and neither a waiting write, a held draft nor an open page brings one back", async () => {
  releaseAllCaptures();
  const kv = spy({ "other-app": "1" });
  const notes = new CaptureNotes(kv);
  holdCapture({ into: "case-1", text: "add an arterial line" });
  const close = registerCapture(() => draft("lap chole 45F"));
  assert.deepEqual(heldCaptures().map((d) => d.into), ["case-1", ""]);
  void notes.save(heldCaptures(), [], at);
  await erasePhoneData({ stores: [notes], keys: kv, links: null, notifications: null });
  await notes.save(heldCaptures(), [], at);
  assert.deepEqual([...kv.map.keys()], ["other-app"]);
  assert.equal(notes.get("", today), undefined);
  close();
});

test("S-346: a held board stays a board, and a lapsed held draft is not kept", () => {
  releaseAllCaptures();
  const close = registerCapture(() => draft("lap chole 45F", { board: true }));
  holdCapture({ into: "", text: "lap chole 45F" });
  close();
  assert.deepEqual(heldCaptures().map((d) => d.board), [true]);
  assert.deepEqual(heldCaptures(Date.now() + 31 * 60_000), []);
  releaseCapture("");
});

test("S-346: long and damaged values, and no second copy under any other key", async () => {
  assert.equal(noteToKeep(draft("lap chole " + "GETA ".repeat(CAPTURE_NOTE_MAX / 5)), []), "");
  const took = cpuMs(() => assert.equal(noteToKeep(draft("lap" + " ".repeat(20_000) + "chole 45F"), []), "lap chole 45F"));
  assert.ok(took < 2000, "a run of spaces is not read as it stands (S-460)");
  for (const bad of ["{", "null", '{"version":2,"notes":{}}', '{"version":1,"notes":{"":{"text":1}}}']) {
    const kv = spy({ [CAPTURE_NOTE_KEY]: bad });
    const notes = new CaptureNotes(kv);
    await notes.load();
    assert.equal(notes.get("", today), undefined);
    assert.equal(kv.map.size, 0, bad);
  }
  const kv = spy();
  const notes = new CaptureNotes(kv);
  for (const text of ["lap chole", "lap chole 45F", "TKA 60M spinal"]) await notes.save([draft(text)], [], at);
  assert.deepEqual([...new Set(kv.sets.map(([k]) => k))], [CAPTURE_NOTE_KEY]);
  assert.doesNotMatch(fileText("services/captureNote.ts"), /from "\.\/store"/);
});

test("S-346: one writer at the root; the page takes the note back only into an untouched field and forgets it after the save", () => {
  const flat = (f: string) => fileText(f).replace(/\s+/g, " ");
  assert.match(flat("app/_layout.tsx"), /useSiriImport\(\);.*?useCaptureNote\(\);/);
  const hook = flat("features/useCaptureNote.ts");
  assert.equal((hook.match(/addEventListener\(/g) ?? []).length, 1);
  assert.match(hook, /if \(state === "active"\) return; const drafts = heldCaptures\(\);/);
  const sheet = flat("features/capture/CaptureSheet.tsx");
  assert.doesNotMatch(sheet, /captureNote\.save|AppState/);
  assert.match(sheet, /useState\(!held && sample !== "1"\)/);
  assert.match(sheet, /if \(awaitsNote && kept\) \{ setAwaitsNote\(false\);/);
  // Its "Kept from" line is under the field: the keyboard stays down so that line shows, however late the note comes.
  assert.match(sheet, /useEffect\(\(\) => \{ if \(note\) Keyboard\.dismiss\(\); \}, \[note\]\);/);
  assert.match(sheet, /multiline autoFocus=\{!note\}/);
  assert.match(sheet, /const change = \(v: string\) => \{ revision\.current\+\+; retain\(\); setAwaitsNote\(false\);/);
  assert.match(sheet, /return \[\.\.\.items, \.\.\.current\]; \}\); forgetNote\(\);/);
  // The sample shows none of the resident's own note, so closing or building it leaves that note alone.
  assert.match(sheet, /const forgetNote = \(\) => \{ if \(!isSampleBuild\(sample \?\? held\?\.sample, text\)\) void captureNote\.forget\(into \?\? ""\); \};/);
  assert.match(sheet, /return result\.case; \}\); \}\); void captureNote\.forget\(into\);/);
  assert.match(sheet, /closed\.current = true; forgetNote\(\); if \(router\.canGoBack/);
  assert.match(sheet, /saving: starting\.current \|\| closed\.current/);
});
