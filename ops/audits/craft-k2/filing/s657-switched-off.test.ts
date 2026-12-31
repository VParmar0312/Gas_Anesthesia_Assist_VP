/** S-657: Attending switched off on ACGME's form. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { row } from "../../../../expo/tests/helpers/cases";
import { startMockAcgme } from "../../../../expo/tests/mock-acgme/server";
import { filer } from "./flow";
import { openForm } from "./page";

for (const [how, off] of [
  ["the list itself", (p: any, on: boolean) => (p.field("Attending").disabled = on)],
  ["its one option", (p: any, on: boolean) => (p.field("Attending").options[1].disabled = on)],
] as const)
  test(`S-657: Attending switched off (${how}): the card says so and nothing is sent; switched on, it is sent with its value`, async (t) => {
    const mock = await startMockAcgme();
    t.after(() => mock.close());
    const page = await openForm(mock, (p) => off(p, true));
    const f = filer(mock, page, row("G-7K3Q9"));
    f.read();
    assert.deepEqual([f.row("Attending")?.status, f.card().ready], ["check", false]);
    assert.match(f.row("Attending")!.why!, /switched off, so ACGME would not get Attending A/);
    assert.deepEqual([await f.submit(), mock.submits, f.status()], [false, 0, "ready"]);
    off(page, false);
    f.read();
    assert.deepEqual([f.card().summary, f.card().ready], ["All 9 match", true]);
    // Switched off after the card was read: the press stops.
    off(page, true);
    await f.submit();
    assert.deepEqual([mock.submits, f.status()], [0, "ready"]);
    off(page, false);
    f.read();
    assert.equal(await f.submit(), true);
    assert.equal(mock.entries[0].values.Attending, "Attending A");
    assert.equal(f.status(), "submitted");
    f.list();
    assert.equal(f.status(), "filed");
  });

test("S-657, left over, as built (S-698): ACGME's own value in a switched-off list, the same as Gas's, is a match and is not in what the form sends", async (t) => {
  const mock = await startMockAcgme();
  t.after(() => mock.close());
  const page = await openForm(mock, (p) => { p.field("Attending").selectedIndex = 1; p.field("Attending").disabled = true; });
  const f = filer(mock, page, row("G-7K3Q9"));
  f.read();
  assert.deepEqual([f.row("Attending")?.status, f.row("Attending")?.why, f.card().summary], ["match", undefined, "All 9 match"]);
  await f.submit();
  f.list();
  assert.deepEqual([mock.entries[0].values.Attending, f.status()], [undefined, "filed"]);
});
