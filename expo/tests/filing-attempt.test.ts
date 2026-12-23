import assert from "node:assert/strict";
import { test } from "node:test";
import { fieldMap, intendedValues } from "../content/acgme/fieldmap";
import { readyToFile } from "../content/acgme/batch";
import { startFlow } from "../content/acgme/filingFlow";
import {
  isFilingStates,
  nextFiling,
  type FilingState,
} from "../content/acgme/filingStatus";
import { matchCard } from "../content/acgme/matchCard";
import { draftFromTemplate } from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";
import { recordTap, settleTap, type Attempt } from "../services/filingAttempt";
import { Store } from "../services/store";

const c = draftFromTemplate(
  starterTemplates[0],
  {
    today: "2027-03-04",
    yearInProgram: 2,
    site: "Main OR",
    attending: "Attending A",
  },
  () => 0.4,
);
const id = c.caseId;
const intended = intendedValues(c);
const card = matchCard(intended, {
  type: "filled",
  mapVersion: fieldMap.version,
  readBack: Object.fromEntries(intended.map((f) => [f.id, f.value])),
  notFound: [],
  notOffered: {},
});
const at = new Date("2027-03-04T16:15:00Z");
const clicked = {
  type: "submitClicked",
  mapVersion: fieldMap.version,
} as const;
const stopped = {
  type: "submitStopped",
  reason: "changed",
  differs: ["site"],
} as const;
function fixture() {
  const disk = new Map<string, string>();
  let refuse = "";
  const store = () =>
    new Store<Record<string, FilingState>>(
      {
        getItem: async (k) => disk.get(k) ?? null,
        setItem: async (k, v) => {
          if (k === refuse) throw Error("synthetic refusal");
          disk.set(k, v);
        },
      },
      "status",
      {},
      isFilingStates,
    );
  const log = store();
  const calls: Attempt[] = [];
  const tap = (active = () => true) =>
    recordTap(log, id, card, at, active, (a) => calls.push(a));
  const restart = async () => {
    const fresh = store();
    await fresh.load();
    return fresh.snapshot().data;
  };
  return {
    disk,
    log,
    calls,
    tap,
    restart,
    fail: (key: string) => {
      refuse = key;
    },
  };
}
test("D-31f: one durable tap across two callers, restart, missing reply and later edit", async () => {
  const t = fixture();
  assert.deepEqual(await Promise.all([t.tap(), t.tap()]), ["sent", "pending"]);
  assert.equal(t.calls.length, 1);
  const loaded = await t.restart();
  assert.deepEqual(startFlow(loaded[id]), {
    step: "submitted",
    caseDate: c.date,
  });
  assert.deepEqual(readyToFile([{ ...c, date: "2027-03-05" }], loaded, undefined, "2027-03-05"), []);
  assert.doesNotMatch(
    t.disk.get("status")!,
    /Main OR|Attending A|reviewed|onPage/,
  );
  assert.ok(isFilingStates(loaded));
  assert.ok(
    !isFilingStates({ [id]: { ...loaded[id], awaitingReply: "true" } }),
  );
  assert.ok(!isFilingStates({ [id]: { ...loaded[id], caseDate: undefined } }));
});
test("D-31f: neither a refused write nor leaving before dispatch can send", async () => {
  for (const key of ["status", "status:previous"]) {
    const t = fixture();
    await t.log.update(() => ({ [id]: { status: "ready" } }));
    t.fail(key);
    assert.equal(await t.tap(), "unsaved");
    assert.equal(t.calls.length, 0);
    t.fail("");
    assert.equal(await t.tap(() => false), "stale");
    assert.equal(t.calls.length, 0);
    assert.equal((await t.restart())[id].status, "ready");
    assert.equal(await t.tap(), "sent");
  }
});
test("D-31f: a confirmed refusal can reopen only its own attempt", async () => {
  const t = fixture();
  await t.tap();
  await settleTap(t.log, t.calls[0], { ...stopped, differs: ["site"] });
  assert.deepEqual(await t.restart(), {});
  await t.tap();
  await settleTap(t.log, t.calls[0], { type: "refused", reason: "path" });
  assert.equal(t.log.snapshot().data[id], t.calls[1].receipt);
  await settleTap(t.log, t.calls[1], clicked);
  assert.ok(!("awaitingReply" in (await t.restart())[id]));
  assert.equal(await t.tap(), "pending");
});
test("D-31f: a failed acknowledgement write stays pending and only list confirmation files", async () => {
  const t = fixture();
  await t.tap();
  t.fail("status");
  await assert.rejects(settleTap(t.log, t.calls[0], clicked));
  assert.equal(startFlow((await t.restart())[id]).step, "submitted");
  t.fail("");
  await t.log.update((s) => ({
    [id]: nextFiling(s[id], {
      type: "listRead",
      at: at.toISOString(),
      found: "M-1",
      mapVersion: 1,
    }),
  }));
  await settleTap(t.log, t.calls[0], { type: "refused", reason: "path" });
  assert.equal((await t.restart())[id].status, "filed");
  assert.equal(await t.tap(), "pending");
});
test("D-31f: a bridge exception is ambiguous, a different card or date cannot authorize a tap", async () => {
  const t = fixture();
  const send = (key: string, review = card) =>
    recordTap(
      t.log,
      key,
      review,
      at,
      () => true,
      () => {
        throw Error("lost acknowledgement");
      },
    );
  assert.equal(await send("G-AAAA2"), "stale");
  assert.equal(
    await send(id, {
      ...card,
      rows: card.rows.filter((r) => r.id !== "caseDate"),
    }),
    "stale",
  );
  assert.equal(await send(id), "uncertain");
  assert.deepEqual(readyToFile([c], await t.restart(), undefined, "2027-03-04"), []);
});
