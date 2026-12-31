/** Gas's own filing steps (content/acgme) on the page of page.ts, from the form to the list read back. */
import { fieldMap, intendedValues } from "../../../../expo/content/acgme/fieldmap";
import type { AcgmeCase } from "../../../../expo/content/acgme/caseModel";
import { onTabMessage, readAgain, startFlow, type Flow, type FlowContext } from "../../../../expo/content/acgme/filingFlow";
import { applyFilingEvents, type FilingState } from "../../../../expo/content/acgme/filingStatus";
import { buildSubmitScript, confirmationFor } from "../../../../expo/content/acgme/submitGate";
import type { MockAcgme } from "../../../../expo/tests/mock-acgme/server";
import { siteOf, type FormPage } from "./page";

export function filer(mock: MockAcgme, page: FormPage, c: AcgmeCase) {
  const intended = intendedValues(c);
  const site = siteOf(mock);
  const ctx: FlowContext = { map: fieldMap, c, intended, learned: {} as FlowContext["learned"], now: new Date(2026, 11, 22, 12), base: site };
  let flow: Flow = startFlow();
  let state: FilingState = { status: "ready" };
  const take = (r: { flow: Flow; effects: any[] }) => {
    flow = r.flow;
    for (const e of r.effects) {
      if (e.type === "inject") take(onTabMessage(ctx, flow, page.run(e.script)));
      if (e.type === "filing") state = applyFilingEvents(state, [e.event]);
    }
  };
  return {
    card: () => flow.card!,
    row: (label: string) => flow.card!.rows.find((r) => r.label === label),
    note: () => flow.note,
    status: () => state.status,
    /** Checks the form, fills it and reads it back, as after "Read the page again". */
    read: () => take(readAgain(ctx, flow)),
    /** The resident's tap on Submit in Gas; false when Gas gives no script for it. */
    submit: async () => {
      const script = buildSubmitScript(fieldMap, c.caseId, intended, flow.card!, confirmationFor(c.caseId, intended, flow.card!), site);
      if (!script) return false;
      take(onTabMessage(ctx, flow, page.run(script)));
      await page.arrived();
      return true;
    },
    /** ACGME's list, read back. */
    list: () => {
      const { caseIdColumn, dateColumn, caseNumberColumn } = fieldMap.list;
      const rows = mock.entries.map((e) => ({ caseNumber: e.caseNumber, cells: { [caseNumberColumn]: e.caseNumber, [caseIdColumn]: String(e.values[caseIdColumn] ?? ""), ...(dateColumn ? { [dateColumn]: String(e.values[dateColumn] ?? "") } : {}) } }));
      take(onTabMessage(ctx, flow, JSON.stringify({ type: "list", mapVersion: fieldMap.version, rows, tableFound: true })));
    },
  };
}
