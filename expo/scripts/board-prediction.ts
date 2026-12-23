import { plannedForLog } from "../content/acgme/planToCase";
import type { PlanPrediction } from "../content/acgme/planEval";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { confirmAsks, startFromPlan, startFromText, withTyped, type GasCase } from "../content/caseWorkspace";
import { readCapture } from "../features/capture/readCapture";

const DATE = "2026-12-12";
const defaults = { yearInProgram: 1 as const, site: "Main OR", attending: "" };
const same = (id: string) => id;

/** The case "Start the case" saves for one typed text: the same steps as CaptureSheet's capture(). */
function startedCase(text: string, staff: string[]): GasCase {
  const now = new Date(DATE + "T12:00:00Z");
  const r = readCapture(text, staff);
  if (r.kind === "detail" && r.rows.length && !r.several) {
    const detail = startFromText(r.parsed.clean, DATE, defaults, staff, "c1", now, checklistFor, same, (label, band) =>
      checklistsForLabel(label, 2, band).map((k) => k.setupId),
    );
    if (detail) return withTyped(detail.case, r.parsed.fields);
  }
  const planned = plannedForLog(r.parsed, {}, { today: DATE, ...defaults }, DATE, new Set());
  const c = startFromPlan(planned.draft, r.parsed, "plan", "c1", now, checklistFor, same);
  return planned.unconfirmed ? { ...c, asks: confirmAsks(planned.unconfirmed) } : c;
}

/** What Start a case puts on the draft; a field the case still asks about (ASA, age band) counts as not known. */
export function startPrediction(text: string, staff: string[]): PlanPrediction {
  const c = startedCase(text, staff);
  const d = c.draft as unknown as Record<string, unknown>;
  const asks = new Set<string>((c.asks ?? []).map((a) => a.field));
  const anesthesia = (d.anesthesia as string[] | undefined) ?? [];
  return {
    anesthesia: anesthesia.length ? anesthesia : undefined,
    ageBand: asks.has("ageBand") ? undefined : (d.ageBand as string),
    asa: asks.has("asa") ? undefined : (d.asa as number),
    emergency: d.emergency as boolean,
    category: (d.category as string) || undefined,
    setupIds: c.setupIds.length ? c.setupIds : undefined,
    attending: (d.attending as string) || undefined,
  };
}
