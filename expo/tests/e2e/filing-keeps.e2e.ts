/**
 * S-496, S-495, S-322: what the case keeps from ACGME's page, on the filing screen's own code and the mock host: the answers the
 * resident gave there, and for a held case found on the list, what a later edit is compared with. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { currentFilings } from "../../content/acgme/currentFilings";
import { countsTowardProgress, migrateCases, progressLog } from "../../content/cases";
import type { GasCase } from "../../content/caseWorkspace";
import { heldBy, page } from "../helpers/cases";
import { DAY, phone, until } from "../helpers/filingPhone";
import { PATHS } from "../mock-acgme/pages";

const ID = "G-7K3Q9";
type Phone = Awaited<ReturnType<typeof phone>>;
const read = <T,>(data: T) => ({ data, loaded: true, error: null });
const row = (p: Phone) => p.data.acgmeCaseStore.snapshot().data[0];
const edit = (p: Phone, more: object) => p.data.acgmeCaseStore.update((l) => l.map((c) => ({ ...c, ...more }) as typeof c));
const says = (p: Phone) => currentFilings(p.data.acgmeCaseStore.snapshot().data, p.data.filingStore.snapshot().data)[ID]?.status;
const counted = (p: Phone) =>
  progressLog(p.data.acgmeCaseStore.snapshot().data, read(p.data.workspaceStore.snapshot().data), read(p.data.filingStore.snapshot().data)).filter(countsTowardProgress).length;
const open = async (p: Phone) => {
  const f = p.file(ID);
  await f.mount();
  await f.signIn();
  await until("a card", () => f.card());
  return f;
};

for (const paged of [true, false])
  test(`S-496: an attending set only on ACGME's page is kept on the case${paged ? " and its page" : ""} with the receipt, and the case counts on Progress`, async (t) => {
    const p = await phone(t, [ID]);
    await edit(p, { attending: "" });
    if (paged) {
      const c = page("p1", ID, true, DAY);
      const asks = [{ field: "attending", question: "Who is the attending?", options: ["Attending A", "Attending C"] }, { field: "category", question: "Category?", options: ["Cardiac with CPB"] }] as GasCase["asks"];
      await p.data.workspaceStore.update(() => [{ ...c, draft: { ...c.draft, attending: "" }, asks }]);
    }
    assert.equal(counted(p), 0);
    const f = await open(p);
    await f.pick("Attending", 2);
    await f.ready();
    assert.deepEqual([row(p).attending, counted(p)], ["", 0], "nothing is kept before Submit");
    void f.card().onSubmit();
    await until("sent", () => p.mock.submits === 1);
    assert.equal(p.mock.entries[0].values.Attending, "Attending B");
    assert.deepEqual([row(p).attending, p.status()?.status, counted(p)], ["Attending B", "submitted", 1]);
    const c = p.data.workspaceStore.snapshot().data[0];
    if (paged) assert.deepEqual([c.draft.attending, c.asks?.map((a) => a.field), c.history.some((h) => /this page had/.test(h.added))], ["Attending B", ["category"], false]);
    await f.page().waitForURL(`**${PATHS.list}`);
    f.loaded();
    await until("filed", () => p.status()?.status === "filed");
    assert.equal(says(p), "filed", "what ACGME has is what Gas has");
    await edit(p, { attending: "Attending A" });
    assert.equal(says(p), "changed");
  });

test("S-496 (D-13): ACGME's own value in a field Gas left blank, and a case edited as Submit is tapped, are not taken", async (t) => {
  const p = await phone(t, [ID], {
    form: (h) =>
      h.replace("</body>", `<script>[].forEach.call(document.querySelectorAll("fieldset"), function (x) { if (/Difficult airway/.test(x.textContent)) { x.querySelectorAll("input")[1].checked = true; x.disabled = true; } });</script></body>`),
  });
  await edit(p, { attending: "" });
  const f = await open(p);
  await f.pick("Attending", 2);
  await f.ready();
  const { card, onSubmit } = f.card();
  assert.equal(card.rows.find((r: { label: string }) => r.label === "Difficult airway").by, "page");
  const late = edit(p, { site: "Ambulatory" });
  await onSubmit();
  await late;
  assert.deepEqual([row(p).attending, row(p).site, p.mock.submits, p.status()], ["", "Ambulatory", 0, undefined]);
  await edit(p, { site: "Main OR" });
  await f.press("Check the form again");
  await until("a card", () => f.card());
  if (!f.card().card.ready) await f.pick("Attending", 2);
  await f.ready();
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.deepEqual([row(p).attending, (row(p) as unknown as { difficultAirway: string }).difficultAirway], ["Attending B", "None"]);
});

test("S-495: a held case found on ACGME's list: a later edit reads Changed since filing, and so does what already differs there", async (t) => {
  for (const [band, now] of [["12 to <65 years", "filed"], ["≥65 years", "changed"]] as const) {
    const p = await phone(t, [ID], { filing: { [ID]: heldBy } });
    p.mock.entries.push({ caseNumber: "M-0009", values: { "Case ID": ID, "Case Date": DAY, "Patient Age": band } });
    const f = p.file(ID);
    await f.mount();
    await f.signIn();
    await f.go(PATHS.list);
    await until("found", () => p.status()?.status === "filed");
    assert.equal(says(p), now, band);
    await edit(p, { attending: "Attending B" });
    assert.equal(says(p), "changed");
    await edit(p, { attending: "Attending A", ageBand: band });
    assert.equal(says(p), "filed", "Gas has what ACGME's list has");
    f.leave();
  }
});

test("S-322: the filing screen of a case from the older log names its lines as something to set by hand; ticked in Gas, they go through the card", async (t) => {
  const p = await phone(t, [ID]);
  await p.data.caseStore.load();
  await p.data.caseStore.update(() => migrateCases(JSON.stringify([{ id: "1700000000000", date: DAY, patientAge: 44, asaClass: 2, procedureType: "Synthetic label", acgmeCategory: "Orthopedic", anesthesiaType: "General", procedures: ["Arterial Line"], notes: "", isEmergency: false }])));
  const { id } = p.data.caseStore.snapshot().data[0];
  await edit(p, { legacyId: id });
  const f = await open(p);
  assert.match(f.said(), /Your older log has Arterial Line, and Gas does not fill it in\./);
  await edit(p, { vascularAccess: ["Arterial line"] });
  assert.doesNotMatch(f.said(), /Your older log has/);
  await f.press("Update form");
  await until("to set", () => f.card()?.card.toSet === 1);
});
