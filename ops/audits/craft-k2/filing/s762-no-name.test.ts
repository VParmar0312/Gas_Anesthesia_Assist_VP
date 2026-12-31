/** S-762: a field with no name on ACGME's form. A browser sends a form by the names of its fields. Synthetic data only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { row } from "../../../../expo/tests/helpers/cases";
import { startMockAcgme } from "../../../../expo/tests/mock-acgme/server";
import { filer } from "./flow";
import { openForm } from "./page";

const c = row("G-7K3Q9", "2026-12-01", { vascularAccess: ["Access A"], difficultAirway: "Anticipated" } as never);
for (const [label, strip] of [
  ["Attending", (p: any) => p.field("Attending").removeAttribute("name")],
  ["Case Date", (p: any) => p.field("Case Date").removeAttribute("name")],
  ["Specialized vascular access", (p: any) => p.box("Access A").removeAttribute("name")],
] as const)
  test(`S-762: ${label} with no name is To check with the reason, and Submit stays shut`, async (t) => {
    const mock = await startMockAcgme();
    t.after(() => mock.close());
    const page = await openForm(mock, strip);
    const f = filer(mock, page, c);
    f.read();
    const card = [f.row(label)?.status, f.card().summary, f.card().ready];
    await f.submit();
    if (mock.submits) f.list();
    console.log(`  ${label}: card ${JSON.stringify(card)}; submits ${mock.submits}; ACGME got ${JSON.stringify(mock.entries[0]?.values[label])}; Gas says ${f.status()}`);
    assert.deepEqual([card[0], card[2], mock.submits, f.status()], ["check", false, 0, "ready"]);
    assert.match(f.row(label)!.why!, /no name|not send/i);
  });

test("S-762: a whole form with names is filled and filed as before", async (t) => {
  const mock = await startMockAcgme();
  t.after(() => mock.close());
  const f = filer(mock, await openForm(mock), c);
  f.read();
  assert.equal(f.card().ready, true, f.card().summary);
  await f.submit();
  f.list();
  assert.deepEqual([mock.submits, mock.entries[0].values.Attending, f.status()], [1, "Attending A", "filed"]);
});

test("S-762: a form with no names at all is one its page sends by itself: Gas cannot tell, and does not shut it out", async (t) => {
  const mock = await startMockAcgme();
  t.after(() => mock.close());
  const page = await openForm(mock, (p) => p.doc.querySelectorAll("input, select").forEach((x) => x.removeAttribute("name")));
  const f = filer(mock, page, c);
  f.read();
  assert.equal(f.card().ready, true, f.card().summary);
});

test("S-762: a field the resident set there, one that loses its name after the card was read, and one that stands outside the form", async (t) => {
  const mock = await startMockAcgme();
  t.after(() => mock.close());
  const theirs = filer(mock, await openForm(mock, (p) => p.field("Attending").removeAttribute("name")), { ...c, attending: "" });
  const page = await openForm(mock);
  const f = filer(mock, page, c);
  f.read();
  assert.equal(f.card().ready, true);
  page.field("Attending").removeAttribute("name");
  await f.submit();
  assert.deepEqual([mock.submits, f.status()], [0, "ready"], "the press stops");
  assert.match(f.note()!, /pressed nothing/);
  theirs.read();
  assert.equal(theirs.card().ready, false);
  const out = await openForm(mock, (p) => {
    const div = p.field("Attending").parentElement!, was = div.parentElement!;
    was.kids = was.kids.filter((k) => k !== div);
    div.parentElement = p.doc.querySelector("body");
    div.parentElement!.kids.push(div);
  });
  const g = filer(mock, out, c);
  g.read();
  assert.deepEqual([g.row("Attending")?.status, g.card().ready], ["check", false], "outside the form");
});
