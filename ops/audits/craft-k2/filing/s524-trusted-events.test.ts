/**
 * S-524: only the resident's own finger brings "Use ACGME's spelling"; a value the page set does not. Here on Gas's own scripts in
 * a small page; the phone half is a run with mock-page-sets.ts. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap } from "../../../../expo/content/acgme/fieldmap";
import { row } from "../../../../expo/tests/helpers/cases";
import { PATHS } from "../../../../expo/tests/mock-acgme/pages";
import { otherLists, startMockAcgme } from "../../../../expo/tests/mock-acgme/server";
import { filer } from "./flow";
import { pageSets, serve } from "./mock-page-sets";
import { openForm } from "./page";

const c = row("G-7K3Q9", "2026-12-01", { vascularAccess: ["Arterial line"] } as never);
const ROWS = ["Site", "Attending", "Specialized vascular access"];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

test("S-524: what the page sets by itself is To check or To set, brings no offer and no reading; a finger's pick brings both", async (t) => {
  const mock = await startMockAcgme(0, fieldMap, otherLists);
  t.after(() => mock.close());
  const page = await openForm(mock);
  const f = filer(mock, page, c);
  f.read();
  const offers = () => ROWS.filter((l) => f.row(l)?.offer);
  assert.deepEqual([offers(), f.card().ready], [[], false]);
  const said = page.said.length;
  page.run(pageSets(0));
  await wait(700);
  assert.equal(page.field("Attending").selectedIndex, 1, "the page set it");
  assert.equal(page.box("Access A").checked, true, "and ticked it");
  assert.equal(page.said.length, said, "Gas is not told that the resident chose");
  f.read();
  assert.deepEqual([offers(), f.card().ready], [[], false]);
  assert.equal(await f.submit(), false);
  page.field("Attending").pick(2, true);
  page.field("Attending").pick(1, true);
  await wait(700);
  assert.match(page.said.at(-1)!, /"chose"/);
  f.read();
  assert.deepEqual(offers(), ["Attending"]);
  page.field("Site").pick(2, true);
  page.field("Site").pick(1, true);
  page.box("Access A").click(true);
  page.box("Access A").click(true);
  f.read();
  assert.deepEqual([offers(), mock.submits], [ROWS, 0]);
});

test("S-524: the host for the simulator signs in, serves the form with its script, and takes one entry", async (t) => {
  const s = await serve(0, 25_000);
  t.after(() => s.close());
  const url = `http://127.0.0.1:${s.port}`;
  const signIn = await fetch(url + PATHS.signIn, { method: "POST", body: "u=x&p=y", redirect: "manual" });
  assert.deepEqual([signIn.status, signIn.headers.get("location")], [303, PATHS.entry]);
  const html = await (await fetch(url + PATHS.entry, { headers: { cookie: signIn.headers.get("set-cookie")!.split(";")[0] } })).text();
  assert.ok(html.includes("THE PAGE SET") && html.includes("25000") && html.includes("A, Attending"));
  assert.deepEqual(await (await fetch(`${url}/mock/state`)).json(), { submits: 0, signIns: 1, entries: 0 });
});
