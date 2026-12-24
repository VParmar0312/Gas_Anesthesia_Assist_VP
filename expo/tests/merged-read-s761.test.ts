/**
 * S-761: what a read of the merged units found on the screens: a list with a step left that may apply does not say "all
 * done", a case being deleted is not one of today's cases, a calculator lets go of a choice once it is answered, and a
 * message held back waits for its page. Synthetic only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { casePrep } from "../content/casePrep";
import { newCase, type GasCase } from "../content/caseWorkspace";
import { localDate } from "../content/serviceDay";
import * as logBatch from "../features/log/logBatch";
import { createUndoDelete } from "../features/case/undoDelete";
import { row } from "./helpers/cases";
import { Disk } from "./helpers/iosStorage";
import { appStores, screen } from "./helpers/screen";

const NOW = new Date(2026, 11, 24, 12);
const mk = (id: string, procedure = "Lap chole"): GasCase => newCase(id, row(`G-7K3Q${id}`, localDate(NOW), { procedure }), "name", "synthetic", NOW);

test("S-761: a checklist whose only open steps hold on a condition says how many there are", () => {
  const step = (id: string, text: string, done: boolean) => ({ id, phase: "Induction", text, done, from: "setup" as const, source: "Setup" });
  const line = (...checklist: object[]) => casePrep({ ...mk("a"), checklist } as unknown as GasCase, []).find((l) => l.id === "checklist")!;
  const sure = step("1", "Set the room to 21 °C", true);
  const one = step("2", "If not already intubated, titrate FiO₂ for induction", false);
  assert.deepEqual([line(sure, one).text, line(sure, one).done], ["Checklist: all 1 done, 1 more if it applies.", true]);
  assert.equal(line(sure, one, step("3", "If septic, resuscitate first", false)).text, "Checklist: all 1 done, 2 more if they apply.");
  assert.equal(line(sure, { ...one, done: true }).text, "Checklist: all 2 done.");
  assert.equal(line(sure).text, "Checklist: all 1 done.");
});

test("S-761: Log today's cases leaves out the case being deleted, on the button and at the write; after Undo it is back", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  await data.workspaceStore.update(() => [mk("a"), mk("b", "TKA"), mk("c", "Hernia repair")]);
  const caseDeletes = createUndoDelete({ setTimer: () => () => {}, locked: () => false, onBackground: () => () => {} });
  const today = screen("features/log/LogTodayButton.tsx", data, {
    "features/case/CaseHistory": { caseDeletes },
    "features/log/logBatch": logBatch,
    "features/log/useCountLine": { useCountLine: () => () => null, withCount: (text: string) => text },
    "services/useServiceDay": { useLocalDay: () => localDate(NOW) },
  });
  const drawn = () => {
    const tree = today.draw("LogTodayButton");
    return { rows: tree.find((n) => n.type === "BatchTitles")!.props.rows.map((c: GasCase) => c.id), button: tree.find((n) => n.type === "AsyncButton")!.props };
  };
  const logged = () => data.workspaceStore.snapshot().data.filter((c) => c.loggedAt).map((c) => c.id);
  caseDeletes.start("a", () => {});
  assert.deepEqual(drawn().rows, ["b", "c"]);
  caseDeletes.undo("a");
  const { rows, button } = drawn();
  assert.deepEqual(rows, ["a", "b", "c"]);
  // Deleted after the button was drawn.
  caseDeletes.start("b", () => {});
  await button.action();
  assert.deepEqual(logged(), ["a", "c"]);
  const said = today.draw("LogTodayButton").find((n) => n.type === "Notice")!.props.children;
  assert.match(said, /\b2\b/);
  assert.doesNotMatch(said, /to check/);
});

test("S-761: a calculator lets go of the choice just answered, and the field typed in takes its place again", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { data } = appStores(t, new Disk());
  const told: any[] = [];
  const colours: any = new Proxy({}, { get: () => colours });
  const kit = { useRevealInScreen: () => (node: unknown) => told.push(node), useScreenPlace: () => ({ toTop: () => {} }), useTheme: () => colours, useRoleStyle: () => ({}) };
  const s = screen("features/ToolPanel.tsx", data, {
    "components/ui": new Proxy(kit, { get: (o: any, k) => o[k] ?? k }),
    "features/KeyboardDone": { useKeyboardHeight: () => 0 },
  });
  const draw = () => s.draw("ToolPanel", { id: "infusion", prefill: {}, answered: {}, pin: true });
  const first = draw();
  first.filter((n) => n.type === "View" && n.props.children?.props?.fold !== undefined).forEach((n) => n.props.ref({ measureInWindow() {} }));
  const field = () => draw().find((n) => n.type === "Field")!.props;
  const input = { name: "the field" };
  field().inputRef(input);
  field().onFocus();
  draw().find((n) => n.type === "Choice" || n.type === "ToolChoice")!.props.onChange("mg/kg/h");
  assert.equal(typeof told.at(-1)?.measureInWindow, "function");
  t.mock.timers.tick(600);
  assert.equal(told.at(-1), null);
  field().onChange("7");
  assert.equal(told.at(-1), input);
  t.mock.timers.tick(600);
  assert.equal(told.at(-1), input);
});

test("S-761: a message held back while lines are ticked is not said over another page; it comes on the way back", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const s = screen("features/case/usePageState.ts", appStores(t, new Disk()).data, {}, () => {});
  let api!: ReturnType<typeof import("../features/case/usePageState")["useFeedback"]>;
  let focused = true;
  s.module.probe = () => void (api = s.module.useFeedback(focused));
  const now = () => (s.draw("probe"), api);
  now().say("Ticked one.", undefined, true);
  t.mock.timers.tick(700);
  focused = false;
  now();
  t.mock.timers.tick(5000);
  assert.equal(now().text, "");
  focused = true;
  now();
  t.mock.timers.tick(1600);
  assert.equal(now().text, "Ticked one.");
});
