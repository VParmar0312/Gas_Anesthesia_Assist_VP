/**
 * S-004 (spec 05 §5 (b)): the calculator that serves one to-do item, shown as a chip on that item. Authored, not
 * matched: run 144 found that a text matcher puts tools on the wrong items ("last resort" read as LAST, "high BMI"
 * in a wound-infection line). Run 145 read every setup checklist item that names a Gas calculator (123 items, the
 * scan in tests/fixtures/item-tool-labels.json) and linked 92 of them by hand; the 31 left out name a tool in a
 * context it does not serve (the liver-transplant TEG tool on a cardiac or trauma bleeding line, "the full range of
 * tube sizes" as equipment, a pediatric Broselow line on the adult tube tool, maintenance fluid composition).
 * Keyed by the item's exact text, so an item the resident edits, or a line whose wording changes, loses its chip
 * instead of keeping a link it no longer earns (tests/item-tools.test.ts fails on a key no checklist holds).
 * Presentation only: no item text changes, and the chip opens Gas's own tested calculator (D-14).
 */
import type { CaseItem, GasCase } from "./caseWorkspace";
import {
  makeCaseTool,
  toolContext,
  type CaseTool,
  type ToolContext,
} from "./caseTools";

/** Spec 05 §5: never more than two chips on an item. */
export const ITEM_TOOLS_MAX = 2;

/** Tools whose own scope is adults ("Adult body size"; the tally's "Adults receiving blood products"). */
const ADULT_TOOLS = new Set(["body", "mtp-tally"]);

export const ITEM_TOOLS: ReadonlyMap<string, readonly string[]> = new Map<
  string,
  readonly string[]
>([
  // airway-assessment: the item asks for the airway examination the tool records.
  [
    "Airway: neck circumference (40 cm or more predicts difficulty), Mallampati and old anesthetic records.",
    ["airway-assessment"],
  ],
  [
    "Local anesthesia with or without monitored sedation, or general anesthesia planned as for a selective neck dissection (airway assessment and backup plan agreed with the surgeon)",
    ["airway-assessment"],
  ],
  // stop-bang: the item quotes the STOP-Bang score.
  [
    "OSA is often undiagnosed: STOP-Bang 5–8 suggests moderate or severe OSA; patients bring their CPAP.",
    ["stop-bang"],
  ],
  // lung-protective: the item sets tidal volume by predicted body weight.
  [
    "Lung-protective ventilation (tidal volume ≤6 mL/kg); avoid high mean airway pressure, which raises ICP.",
    ["lung-protective"],
  ],
  [
    "Protective one-lung ventilation: tidal volume under 6 mL/kg, plateau under 25 and peak under 35 cm H₂O, PEEP and recruitment; accept hypercapnia if saturation is good.",
    ["lung-protective"],
  ],
  [
    "Tidal volume 6–8 mL/kg predicted body weight; PEEP with recruitment maneuvers prevents atelectasis (see differences).",
    ["lung-protective"],
  ],
  // teg-liver: TEG during liver transplantation, the only setting the tool covers.
  [
    "Serial LFTs, PT, ammonia, lactate, TEG and bile output: lactate should clear and PT improve",
    ["teg-liver"],
  ],
  // body: the item doses by lean or ideal body weight, which the tool computes.
  ["Induction hypnotics and opioids by lean body weight", ["body"]],
  [
    "OSA: plan for aspiration risk (PPI, antacid or H2 blocker if indicated), dose by ideal body weight and bring the patient's CPAP.",
    ["body"],
  ],
  [
    "Rapid-sequence induction with cricoid pressure: propofol 2–2.5 mg/kg lean body weight and succinylcholine 1 mg/kg total body weight",
    ["body"],
  ],
  // cerebral-perfusion: the item holds or reads cerebral perfusion pressure.
  [
    "Arterial line zeroed at the head (external auditory meatus) to read CPP; ABGs to set the PaCO₂, because end-tidal CO₂ alone misleads.",
    ["cerebral-perfusion"],
  ],
  ["Ephedrine or phenylephrine boluses to hold CPP", ["cerebral-perfusion"]],
  // mtp-tally: the item calls a massive transfusion, whose ratio and rate the tool tallies.
  ["Blood in the room for possible massive transfusion", ["mtp-tally"]],
  ["Continued massive transfusion for ongoing bleeding", ["mtp-tally"]],
  ["Massive transfusion protocol if uncontrolled", ["mtp-tally"]],
  [
    "Ongoing bleeding: tranexamic acid, massive transfusion (RBC:FFP 1:1), fibrinogen by labs and viscoelastic testing.",
    ["mtp-tally"],
  ],
  [
    "Two 14–16 gauge IVs, massive transfusion protocol, crossmatched blood (uncrossmatched or O-negative until available), rapid infuser and warmer, cell saver",
    ["mtp-tally"],
  ],
  // fire-risk: the item names fire risk or an oxygen limit near cautery, which the tool scores and computes.
  [
    "A sudden leak spoils the field and creates a fire risk with laser or cautery",
    ["fire-risk"],
  ],
  ["Airway fire", ["fire-risk"]],
  ["Airway fire with laser", ["fire-risk"]],
  ["Airway fire with laser or cautery", ["fire-risk"]],
  [
    "Oxygen by nasal prongs or mask, FiO₂ under 0.3 if cautery may be used (fire risk)",
    ["fire-risk"],
  ],
  [
    "Oxygen under the drape, FiO₂ under 0.3 if cautery may be used (fire risk).",
    ["fire-risk"],
  ],
  // cylinder: the item depends on a full oxygen cylinder, whose time the tool computes.
  [
    "NORA (ASA out-of-OR guideline, Jaffe 13.1): primary and backup O₂ (piped plus a full E cylinder), reliable suction, scavenging for volatiles, a self-inflating bag delivering at least 90% O₂",
    ["cylinder"],
  ],
  [
    "Operating-room standards: piped oxygen with a full backup E-cylinder, reliable suction, a self-inflating bag delivering at least 90% oxygen, and a checked machine.",
    ["cylinder"],
  ],
  [
    "Out-of-OR standards: piped oxygen and a full E-cylinder, suction, a self-inflating bag, standard monitors with capnography, and an emergency cart with defibrillator.",
    ["cylinder"],
  ],
  [
    "Transport with ECG, arterial line and pulse oximetry, full O₂ cylinder and bag, spare tube, laryngoscope, succinylcholine and resuscitation drugs; structured ICU handoff.",
    ["cylinder"],
  ],
  // peds-fluids: the item sets maintenance by 4-2-1 (or the fasting deficit), which the tool computes.
  ["4-2-1 maintenance", ["peds-fluids"]],
  [
    "4-2-1 maintenance (e.g., 25 kg = 65 mL/h), warmed fluids for long cases",
    ["peds-fluids"],
  ],
  [
    "Balanced salt 4-2-1 plus half the fasting deficit in hour 1 and the rest over 1–2 h, third-space 0–10 mL/kg/h",
    ["peds-fluids"],
  ],
  ["Balanced salt by the 4-2-1 rule", ["peds-fluids"]],
  [
    "Maintenance balanced salt by 4-2-1 (4 mL/kg/h for 1–10 kg, +2 for 11–20 kg, +1 over 20 kg)",
    ["peds-fluids"],
  ],
  ["Maintenance by 4-2-1. Caudal kit", ["peds-fluids"]],
]);

/** The tool ids an item earns: only a setup's own line, as the setup wrote it, never a suggestion or an edit. */
export function itemToolIds(it: CaseItem): string[] {
  if (it.from !== "setup" || it.edited || it.suggested) return [];
  return [...(ITEM_TOOLS.get(it.text) ?? [])].slice(0, ITEM_TOOLS_MAX);
}

/**
 * The chips for every item of a case that earns one, by the item's index in `c.checklist` (the case page's `k`), so
 * a resident's own line that happens to share a setup line's words never borrows its chip. One chip per tool is
 * built once per case and shared by the lines that name it.
 */
export function caseItemTools(
  c: GasCase,
  ctx?: ToolContext,
): Map<number, CaseTool[]> {
  const out = new Map<number, CaseTool[]>();
  const built = new Map<string, CaseTool | undefined>();
  c.checklist.forEach((it, k) => {
    const ids = itemToolIds(it);
    if (!ids.length) return;
    ctx ??= toolContext(c);
    const tools: CaseTool[] = [];
    for (const id of ids) {
      if (ctx.child && ADULT_TOOLS.has(id)) continue;
      if (!built.has(id)) built.set(id, makeCaseTool(ctx, id, "item"));
      const t = built.get(id);
      if (t) tools.push(t);
    }
    if (tools.length) out.set(k, tools);
  });
  return out;
}
