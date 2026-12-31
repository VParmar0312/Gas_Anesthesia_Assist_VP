/** npx tsx oldform.ts <checkout> : S-775, fifth part. A ticked "Your plan" item written by an older form still holds a name after the form is saved again (applyPlanForm keeps ticked items as they are). */
const root = process.argv[2];
const im = async (p: string) => { const m: any = await import(`${root}/expo/${p}`); return { ...(m.default ?? {}), ...m }; };
(async () => {
  const [W, F, N] = [await im("content/caseWorkspace.ts"), await im("content/planForm.ts"), await im("content/planNote.ts")], NOW = new Date(0);
  const old = { ...F.emptyPlanForm(NOW), notes: { patient: "John Zebra, difficult airway" }, chips: {} };
  const c0 = W.newCase("c", { kind: "procedure", caseId: "x", procedure: "TKA", anesthesia: [], airwayTechniques: [], vascularAccess: [], monitoring: [], difficultAirway: "None" }, "manual", "synthetic", NOW), saved = W.applyPlanForm(c0, old, NOW).case;
  const ticked = { ...saved, checklist: saved.checklist.map((i: any) => ({ ...i, done: true })) };
  const again = W.applyPlanForm(ticked, F.cleanForm(old, [], NOW).form, NOW).case;
  const kept = again.checklist.filter((i: any) => /Zebra/.test(i.text)).map((i: any) => i.text);
  console.log("items after the form is saved again:", JSON.stringify(again.checklist.map((i: any) => [i.text, i.done])));
  console.log("form holds the name:", /Zebra/.test(JSON.stringify(again.planForm)), "| plan note:", /Zebra/.test(N.planNote(N.cleanPlan(again, []).c)), "| old ticked item keeps the name:", kept.length > 0);
})();
