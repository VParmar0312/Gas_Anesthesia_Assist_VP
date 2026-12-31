/** npx tsx score.ts <checkout> <set.json> [shard/of] : one JSON result for each line, from the readers of that checkout. Reads only. */
import { readFileSync } from "node:fs";
import type { Line, Out } from "./types";
const [root, file, shard = "0/1"] = process.argv.slice(2);
const im = async (p: string) => { const m: any = await import(`${root}/${p}`); return { ...(m.default ?? {}), ...m }; };
const NOW = new Date("2026-12-30T12:00:00Z"), DAY = "2026-12-30", BAND = "12 to <65 years", none = () => undefined;
(async () => {
  const [C, W, N, F, P, Q, S, K, I, D, U, M, V, X] = await Promise.all([
    "expo/features/capture/readCapture.ts", "expo/content/caseWorkspace.ts", "expo/content/caseNow.ts", "expo/content/planForm.ts", "expo/content/planCheck.ts", "expo/content/acgme/quickLog.ts",
    "expo/content/acgme/siriInbox.ts", "expo/services/captureNote.ts", "expo/content/acgme/caseImport.ts", "supabase/functions/_shared/deidentify.ts", "expo/content/acgme/maskNames.ts", "expo/content/acgme/listCells.ts", "expo/utils/deidReview.ts", "expo/content/acgme/parsePlan.ts"].map(im));
  const [k, of] = shard.split("/").map(Number);
  const lines: Line[] = JSON.parse(readFileSync(file, "utf8"));
  const safe = <T,>(f: () => T, or: T): T => { try { return f(); } catch (e) { return (typeof or === "string" ? `ERROR ${(e as Error).message}` : or) as T; } };
  const base = { id: "c", draft: { kind: "procedure" }, checklist: [], history: [], notes: "" };
  const out: string[] = [];
  lines.forEach((l, i) => {
    if (i % of !== k) return;
    const { text, staff } = l;
    if (l.cell === "site" || l.cell === "attending") {
      const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
      const csv = `Date,Site,Attending,Procedure,Age,ASA\n12/14/2026,${q(l.cell === "site" ? text : "Main OR")},${q(l.cell === "attending" ? text : "Lee")},lap chole,45,2`;
      const row = safe(() => I.readCaseList(csv, [], { yearInProgram: 1, site: "", attending: "", today: DAY }).rows[0], undefined as any);
      out.push(JSON.stringify({ id: l.id, imp: row?.draft[l.cell] ?? "", impSaid: row ? [row.lost?.length ? `not kept: ${row.lost.join(", ")}` : "", M.describeRemoved(row.findings)].filter(Boolean).join("; ") : "no row" }));
      return;
    }
    const r = C.readCapture(text, staff), sheet = r.parsed.clean as string;
    // readCapture reads the board's rows whatever the kind is, so one call gives both the sheet and the rows.
    const started = safe(() => W.startFromText(sheet, DAY, { yearInProgram: 1, site: "" }, staff, "c", NOW, none, (x: string) => x, () => [], text), null as any);
    const typed = started ? W.withTyped(started.case, r.parsed.fields) : undefined;
    const planned = r.kind === "detail" ? undefined : r.parsed.plan.procedure?.text;
    const form = (t: string) => { const f = F.setNote(F.emptyPlanForm(NOW), "patient", t, staff, NOW).form; return (f.notes.patient ?? "") as string; };
    const notes = (t: string) => (N.setCaseNotes(base, t, staff, NOW).case.notes ?? "") as string;
    const own = (t: string) => (Q.cleanPrivateFields({ note: t }, staff).case.note ?? "") as string;
    const siriItem = safe(() => S.toInboxItems([{ id: "a", text, capturedAt: NOW.toISOString(), capturedOn: DAY }], new Set(), staff)[0], undefined as any);
    const o: Out = {
      id: l.id, sheet, label: planned ?? typed?.draft.procedure ?? "", board: r.rows.map((x: any) => x.label).join(" // "),
      note: safe(() => notes(text), ""), form: safe(() => form(text), ""), message: safe(() => P.cleanMessage(text, l.age || BAND, staff).text, ""), own: safe(() => own(text), ""), siri: siriItem?.clean ?? "",
      // The detailed Paste a plan screen: the review's text, before the resident's own taps on it, then the plan reader.
      paste: safe(() => X.parsePlanText(V.applyReview(text, staff, V.noChoices).clean, staff, text).clean, ""),
      kept: safe(() => (l.row ? K.noteToKeep({ into: "", text, saving: false }, staff) : U.maskUnknownWords(sheet, staff)), ""),
      att: r.parsed.plan.attending ?? "", asked: !!r.parsed.asked, offers: safe(() => C.attendingCandidates(text, staff), []), attBoard: r.rows.map((x: any) => x.attending ?? "").filter(Boolean).join(" // "),
      age: r.parsed.fields.ageBand ?? typed?.draft.ageBand ?? "", ageBoard: r.rows.map((x: any) => x.ageBand ?? "").filter(Boolean).join(" // "), ageSiri: siriItem?.fields.ageBand ?? "", again: [], refused: 0,
    };
    // A case started with no age has a placeholder band, which the case asks for.
    if (!r.parsed.fields.ageBand && typed?.asks?.some((a: any) => a.field === "ageBand")) o.age = "";
    if (!r.parsed.fields.ageBand && !typed) o.age = "";
    const second: [string, string, (t: string) => string][] = [["note", o.note, notes], ["form", o.form, form], ["own", o.own, own]];
    o.again = second.filter(([, t, f]) => safe(() => f(t).trim() !== t.trim(), false)).map(([n]) => n);
    o.refused = safe(() => D.findIdentifiers(sheet, staff).length, -1);
    out.push(JSON.stringify(o));
  });
  console.log(out.join("\n"));
})();
