/** S-797: a refused "Restore previous" on data that reads well does not make it unreadable. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { NOW, oldPhone, page, row } from "../../../../expo/tests/helpers/cases";
import { progressScreen, textIn } from "../../../../expo/tests/helpers/screen";
import { at, open } from "./app";

type App = Awaited<ReturnType<typeof open>>;
const stripDate = (json: string) => {
  const { exportedAt: _, log, plans, ...rest } = JSON.parse(json);
  return JSON.stringify({ ...rest, log: { ...log, exportedAt: 0 }, plans: { ...plans, exportedAt: 0 } });
};
const words = (a: App) => progressScreen(a.data, { "services/useServiceDay": { useLocalDay: () => "2026-12-22" } }).draw().map((n) => (typeof n.type === "string" && ["Txt", "Heading", "Notice"].includes(n.type) ? textIn(n) : "")).join(" | ");
const refuseAll = async (a: App) => {
  const said: string[] = [];
  for (const { name, store } of a.data.allStores)
    await store.recoverPrevious().then(() => said.push(`${name}: restored`), () => {});
  return said;
};
/** A phone with a case, a phrase and an older case; no store has a previous copy. */
async function phone(t: Parameters<typeof open>[0], old: boolean): Promise<App> {
  at(t, NOW);
  const disk = await oldPhone({ log: [row("G-AAAA2")], pages: [page("p1", "G-AAAA2")], trash: [], filing: {} });
  delete disk.manifest["gas:preferences:v1"];
  const a = await open(t, disk, old);
  await a.data.caseStore.update(() => [{ id: "o1", month: "2026-11", ageMonths: 480, asa: 2, emergency: false, procedure: "Lap chole", techniques: ["spinal"], credits: [], note: "" }] as never);
  for (const k of Object.keys(disk.manifest)) if (/:previous$/.test(k) && !k.startsWith("gas:case:v1")) { delete disk.manifest[k]; disk.files.delete(k); }
  const b = await open(t, disk, old); // the next launch
  assert.equal(b.data.caseRecords.onOld, old);
  return b;
}

for (const old of [false, true]) {
  const name = old ? "old stores" : "case records";
  test(`S-797, ${name}: the backup after a refused restore of every store is the one before it, and says nothing is missing`, async (t) => {
    const a = await phone(t, old);
    const before = await a.backUp();
    const restored = await refuseAll(a);
    t.diagnostic(`restored: ${restored.join(", ")}`);
    const wrong = a.data.allStores.filter(({ store }) => store.snapshot().error && store.sound).map((s) => s.name);
    t.diagnostic(`sound with an error: ${wrong.join(", ")}`);
    const after = await a.backUp().catch((e: Error) => e.message);
    const left = /Gas could not read your[^|]*this backup leaves that out\./.exec(a.said())?.[0] ?? "";
    assert.equal(left, "", "what the page says was left out");
    assert.equal(after.startsWith("{") ? stripDate(after) : after, stripDate(before));
  });
  test(`S-797, ${name}: after a refused restore a full restore is taken and Progress counts`, async (t) => {
    const a = await phone(t, old);
    const file = await a.backUp();
    const was = words(a);
    assert.doesNotMatch(was, /Cannot be counted|not counted/);
    await refuseAll(a);
    const said = await a.choose(file).catch((e: Error) => `threw: ${e.message}`);
    const now = words(a);
    assert.deepEqual([/could not read|threw|unavailable/i.test(said) ? said : "taken", /Cannot be counted|not counted/.test(now) ? "Cannot be counted" : "counted"], ["taken", "counted"]);
  });
}
