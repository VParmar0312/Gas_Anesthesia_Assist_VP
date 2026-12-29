import type { AcgmeCase } from "../../content/acgme/caseModel";
import { starterTemplates } from "../../content/acgme/quickLog";
import { rotationOn, templatesForService, usualCase } from "../../content/rotations";
import { dayService } from "../../content/scheduleFeeds";
import { rotationStore, scheduleStore, useStore } from "../../services/data";

/** The Quick Log's starter templates in the order today's work asks for, and the rotation's usual case (quickLogState.ts). */
export function useTemplateOrder(given: AcgmeCase[], today: string) {
  // D-10, D-11: today's rotation puts its templates first and, after 3 cases, offers the usual case.
  const rotation = rotationOn(useStore(rotationStore).data, today);
  const usual = rotation ? usualCase(given, rotation) : undefined;
  // K-35: with no rotation covering today, the connected calendar's service for the day orders the templates.
  const schedule = useStore(scheduleStore);
  const service = rotation?.service ?? dayService(schedule.data.shifts, today);
  const first = service ? templatesForService[service] : [];
  const orderedTemplates = [
    ...starterTemplates.filter((t) => first.includes(t.id)),
    ...starterTemplates.filter((t) => !first.includes(t.id)),
  ];
  return { rotation, usual, orderedTemplates };
}
