/** What S-353, S-354 and S-360 do together: a list read again after a name took ACGME's spelling, and the count line. */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import type { AcgmeCase } from "../content/acgme/caseModel";
import * as logListsModel from "../features/log/logListsModel";
import * as logView from "../features/log/logView";
import { confirmLogged, takeSpelling } from "../services/workspaceLog";
import { Disk } from "./helpers/iosStorage";
import { appStores, press, screen } from "./helpers/screen";

const open = async (t: TestContext) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  return data;
};
const list = (name: string, more: string[] = []) =>
  ["Date,Age,Procedure,Anesthesia,ASA,Site,Attending", ...["2026-12-01,45,Hernia repair", "2026-12-02,45,Lap chole", ...more].map((x) => `${x},General,2,Main OR,${name}`)].join("\n");

for (const [gas, acgme] of [["Mike Jones", "Jones, Michael"], ["Liz Chen", "Chen, Elizabeth A"], ["Dr Smith", "Smith, John"]])
  test(`S-360, S-390: a list read again after "${gas}" took ACGME's "${acgme}" adds only its new case`, async (t) => {
    const data = await open(t);
    const s = screen("features/CaseImport.tsx", data, { "features/QuickLog": { localDate: () => "2026-12-23" }, "features/log/logListsModel": logListsModel });
    const read = async (text: string) => {
      s.draw().find((n) => n.type === "Field")!.props.onChange(text);
      await press(s.draw(), "Read the list");
    };
    const add = () => s.draw().find((n) => n.type === "AsyncButton" && /^Add \d/.test(n.props.title))?.props;
    await read(list(gas));
    s.draw().find((n) => n.type === "OnAcgmeQuestion")!.props.onAnswer("No");
    await add()!.action();
    const log = () => data.acgmeCaseStore.snapshot().data;
    for (const c of log()) await confirmLogged(data.caseRecords, c, { ...c, reconcile: undefined } as AcgmeCase);
    const offer = { field: "attending", value: acgme, pair: { field: "attending", gas, acgme } } as const;
    for (const c of log()) assert.equal(await takeSpelling(data.caseRecords, data.acgmeSpellingStore, c, offer, data.maybeSent, new Date()), "remembered");
    await read(list(gas, ["2026-12-03,45,Knee scope"]));
    assert.equal(add()!.title, "Add 1");
    await press(s.draw(), "Discard");
    await read(list("Ana Garcia"));
    assert.equal(add()!.title, "Add 2", "another attending is still another case");
  });

test("S-531: a list that writes one attending two ways, read again after both took ACGME's word, adds nothing", async (t) => {
  const data = await open(t);
  const s = screen("features/CaseImport.tsx", data, { "features/QuickLog": { localDate: () => "2026-12-23" }, "features/log/logListsModel": logListsModel });
  const read = async (names: string[]) => {
    const text = ["Date,Age,Procedure,Anesthesia,ASA,Site,Attending", ...names.map((n, i) => `2026-12-0${i + 1},45,Lap chole,General,2,Main OR,"${n}"`)].join("\n");
    s.draw().find((n) => n.type === "Field")!.props.onChange(text);
    await press(s.draw(), "Read the list");
  };
  const add = () => s.draw().find((n) => n.type === "AsyncButton" && /^Add \d/.test(n.props.title))?.props;
  const both = ["Mike Jones", "Dr. Mike Jones"];
  await read(both);
  s.draw().find((n) => n.type === "OnAcgmeQuestion")!.props.onAnswer("No");
  await add()!.action();
  const log = () => data.acgmeCaseStore.snapshot().data;
  for (const c of log()) await confirmLogged(data.caseRecords, c, { ...c, reconcile: undefined } as AcgmeCase);
  assert.deepEqual(log().map((c) => c.attending).sort(), [...both].sort());
  // The second pair takes the place of the first (S-359), so only one of the two words is still remembered.
  for (const gas of both) {
    const c = log().find((x) => x.attending === gas)!;
    await takeSpelling(data.caseRecords, data.acgmeSpellingStore, c, { field: "attending", value: "Jones, Michael", pair: { field: "attending", gas, acgme: "Jones, Michael" } }, data.maybeSent, new Date());
  }
  assert.deepEqual(log().map((c) => c.attending), ["Jones, Michael", "Jones, Michael"]);
  assert.equal(data.acgmeSpellingStore.snapshot().data.length, 1);
  for (const names of [both, ["Jones, Mike", "M. Jones, MD"]]) {
    await read(names);
    assert.equal(add(), undefined, names.join(" and "));
    await press(s.draw(), "Discard");
  }
  await read(["Ann Jones", "Dr. Mike Garcia"]);
  assert.equal(add()!.title, "Add 2", "another attending is still another case");
});

test("S-354: the count line is right on a screen opened first from a link", async (t) => {
  const data = await open(t);
  const used: unknown[] = [];
  const useStore = (s: { snapshot(): unknown }) => (used.push(s), s.snapshot());
  screen("features/log/useCountLine.ts", { ...data }, { "features/log/logView": logView, "services/data": { ...data, useStore, usePreference: () => "resident" } }).module.useCountLine();
  assert.ok(used.includes(data.startingTotalsStore), "its store is loaded");
});
