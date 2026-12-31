/**
 * K1 kit, numbers half: runs the lines of one or more sets through the readers of one checkout and prints one JSON result a line.
 *   <checkout>/expo/node_modules/.bin/tsx score.ts <checkout> <set.json>[,<set.json>…] [shard/of]
 * No I/O but reading; the checkout is never written. All lines are invented.
 */
import { readFileSync } from "node:fs";
import type { Item } from "./types";

const [root, sets, shard = "0/1"] = process.argv.slice(2);
const [part, of] = shard.split("/").map(Number);
const im = (p: string) => import(`${root}/expo/${p}`).then((m) => ({ ...(m.default ?? {}), ...m }));

(async () => {
  const [B, P, S, W, C, F, Q, I] = await Promise.all(
    ["content/acgme/board.ts", "content/acgme/planToCase.ts", "content/caseSizing.ts", "content/caseWorkspace.ts", "features/capture/readCapture.ts", "content/firstDetail.ts", "content/acgme/siriInbox.ts", "content/acgme/caseImport.ts"].map(im),
  );
  const DAY = "2026-12-01", NOW = new Date(0), none = () => undefined, same = (x: string) => x;
  const CTX = { today: DAY, yearInProgram: 1, site: "Main OR", attending: "Usual" };
  const reads = new Map<string, any>();
  const read = (t: string, o: any = {}) => { const k = JSON.stringify([t, o]); if (!reads.has(k)) reads.set(k, C.readCapture(t, [], o)); return structuredClone(reads.get(k)); };
  /** A case page as each door makes it (as in tests/joint-s760.test.ts). */
  const start: Record<string, (t: string) => any> = {
    typed(t) { const { parsed } = read(t); const s = W.startFromText(parsed.clean, DAY, { yearInProgram: 1, site: "" }, [], "c", NOW, none, same, () => [], t); return s && W.withTyped(s.case, parsed.fields); },
    note(t) { const { parsed } = read(t, { kind: "note" }); const p = P.plannedForLog(parsed, {}, CTX, DAY, new Set()); return { ...W.fromPlanned(p, NOW), ...W.startFromPlan(p.draft, parsed, "plan", "c", NOW, none, same) }; },
    voice(t) { const { parsed } = read(t, { dictation: true }); const p = P.plannedForLog(parsed, {}, CTX, DAY, new Set()); return { ...W.fromPlanned(p, NOW), ...W.startFromPlan(p.draft, parsed, "dictation", "c", NOW, none, same) }; },
    board(t) { const p = B.planFromLines(read(t, { kind: "board" }).rows, DAY, { yearInProgram: 1, site: "" })[0]; return p && W.fromPlanned(p, NOW); },
  };
  const add = (c: any, t: string) => W.enrichFromPlan(c, C.readOnto(c, read(t, { kind: "note" }), t), "plan", NOW, none, same).case;
  /** An older Gas's Undo: it takes the plan's unticked lines off and marks the event; the fields it does not know stay. */
  const olderUndo = (c: any) => { const k = c.history.map((e: any) => !!e.plan && !e.undone).lastIndexOf(true), s = c.history[k]?.source; return { ...c, checklist: c.checklist.filter((i: any) => i.source !== s || i.done), history: c.history.map((e: any, i: number) => (i === k ? { ...e, undone: true } : e)) }; };

  function run(x: Item): Record<string, unknown> {
    const from = x.door ?? "typed";
    if (x.shape === "csv") {
      const r = I.readCaseList(x.text, [], { yearInProgram: 1, site: "Last Site", attending: "", today: DAY }).rows[0];
      const asks = (w: string) => (r?.draft?.reconcile ?? []).join(" ").includes(w);
      return { site: r?.draft?.site || null, band: asks("age band") ? null : (r?.draft?.ageBand ?? null), title: r?.draft?.procedure ?? null };
    }
    if (x.shape === "siri") {
      const i = Q.toInboxItems([{ id: "1", text: x.text, capturedAt: NOW.toISOString(), capturedOn: DAY }], new Set())[0], f = i?.fields ?? {};
      return { kg: null, months: null, band: f.ageBand ?? null, asa: f.asa ?? null, tech: f.anesthesia ?? [], access: f.vascularAccess ?? [], emergency: !!f.emergency, clean: i?.clean ?? "", kept: i?.clean ?? "" };
    }
    if (x.shape === "build") { const b = F.firstDetailBuildText(x.text, []); return { band: b?.parsed.fields.ageBand ?? null, asa: b?.parsed.fields.asa ?? null, tech: b?.parsed.fields.anesthesia ?? [], clean: b?.clean ?? "", kept: b?.clean ?? "" }; }
    let c: any, clean: string | undefined, f: any;
    if (x.shape in start) { c = start[x.shape](x.text); const r = read(x.text, x.shape === "typed" ? {} : x.shape === "voice" ? { dictation: true } : { kind: x.shape }); clean = r.parsed.clean; f = x.shape === "board" ? undefined : r.parsed.fields; }
    else {
      const page = start[from](x.first ?? "");
      if (x.shape === "add") c = add(page, x.text);
      if (x.shape === "own") c = W.addPersonalItem(page, x.text, [], NOW).case;
      if (x.shape === "planform") c = { ...page, planForm: { notes: { patient: x.text } } };
      if (x.shape === "edit") c = W.editCaseItem(page, page.checklist.findIndex((i: any) => i.text === x.from), x.text, [], NOW).case;
      if (x.shape === "remove") c = W.removeCaseItem(page, page.checklist.findIndex((i: any) => i.text === x.text), NOW);
      if (x.shape === "undo") { const a = add(page, x.text); c = W.undoEvent(a, W.undoable(a).find((k: number) => /^plan-/.test(a.history[k].source ?? "")), NOW); }
      if (x.shape === "olderundo") c = olderUndo(add(page, x.text));
      // An older Gas adds the text and an event without `plan`, and leaves the fields it does not know (planRead, typed) alone.
      if (x.shape === "olderadd") { const a = W.addPlanText(page, read(x.text, { kind: "note" }).parsed.clean, "plan", NOW, "").case, n = page.history.length; c = { ...a, typed: page.typed, history: a.history.map((e: any, i: number) => { const { plan: _, ...o } = e; return i < n ? e : o; }) }; if (page.planRead === undefined) delete c.planRead; else c.planRead = page.planRead; }
    }
    if (!c) return { none: true };
    const m = S.caseMeasures(c), owed = (c.asks ?? []).some((a: any) => a.field === "ageBand") || (c.unconfirmed ?? []).includes("ageBand");
    const d = c.draft ?? {};
    return {
      kg: m.weightKg ?? null, months: m.ageMonths ?? null, band: owed ? null : (d.ageBand ?? null),
      asa: f?.asa ?? null, emergency: !!(f?.emergency ?? d.emergency), tech: f ? (f.anesthesia ?? []) : (d.anesthesia ?? []), access: f ? (f.vascularAccess ?? []) : (d.vascularAccess ?? []), category: d.category ?? null,
      title: d.procedure ?? null, clean: x.shape === "board" ? (d.procedure ?? "") : (clean ?? c.checklist.map((i: any) => i.text).join("\n")),
      // Everything the page keeps, for a name that stayed.
      kept: JSON.stringify([d, c.planText, c.typed, c.checklist, c.history]),
    };
  }
  const items: Item[] = sets.split(",").flatMap((s) => JSON.parse(readFileSync(s, "utf8")).items);
  const out: string[] = [];
  items.forEach((x, i) => {
    if (i % of !== part) return;
    let r: any;
    try { r = run(x); } catch (e) { r = { error: String((e as Error).message).slice(0, 200) }; }
    const { kept, clean, ...rest } = r;
    const has = (t: string, w: string) => new RegExp(`(?<!\\p{L})${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "iu").test(t);
    const names = (x.names ?? []).filter((n) => kept && has(kept, n));
    const words = x.words ?? [], lost = clean === undefined ? [] : words.filter((w) => !has(clean, w));
    out.push(JSON.stringify({ n: i, id: x.id, ...rest, ...(x.names ? { names } : {}), ...(words.length ? { lost } : {}), clean }));
  });
  process.stdout.write(out.join("\n") + "\n");
})();
