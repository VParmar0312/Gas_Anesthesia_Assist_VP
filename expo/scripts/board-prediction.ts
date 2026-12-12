import { parseBoardLine, planFromLines } from "../content/acgme/board";
import type { PlanPrediction } from "../content/acgme/planEval";
import { checklistsForLabel } from "../content/boardChecklists";

/** What Start a case puts on the draft from one line; a field it asks about (ASA, age band) counts as not known. */
export function boardPrediction(text: string, staff: string[]): PlanPrediction {
  const line = parseBoardLine(text, staff);
  if (!line) return {};
  const [planned] = planFromLines([line], "2026-12-12", {
    yearInProgram: 1,
    site: "Main OR",
  });
  const d = planned.draft as unknown as Record<string, unknown>;
  const asks = new Set(planned.unconfirmed ?? []);
  const anesthesia = (d.anesthesia as string[] | undefined) ?? [];
  const setupIds = checklistsForLabel(line.label, 2, line.ageBand).map(
    (k) => k.setupId,
  );
  return {
    anesthesia: anesthesia.length ? anesthesia : undefined,
    ageBand: asks.has("ageBand") ? undefined : (d.ageBand as string),
    asa: asks.has("asa") ? undefined : (d.asa as number),
    emergency: d.emergency as boolean,
    category: (d.category as string) || undefined,
    setupIds: setupIds.length ? setupIds : undefined,
    attending: (d.attending as string) || undefined,
  };
}
