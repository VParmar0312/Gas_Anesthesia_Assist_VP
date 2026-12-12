import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHECKOUT_SOURCES,
  checkoutFor,
  checkoutSession,
  resetCaseCheckout,
  checkoutItems,
} from "../content/machineCheckout";
import { sources } from "../content/sources";
import { catalog } from "../content/catalog";
import { searchEntries } from "../services/search";

test("J-K07: 15 daily items in Table 32-1 order, 8 before each case", () => {
  assert.equal(checkoutItems.length, 15);
  assert.deepEqual(
    checkoutItems.map((i) => i.item),
    Array.from({ length: 15 }, (_, i) => i + 1),
  );
  assert.equal(new Set(checkoutItems.map((i) => i.id)).size, 15);
  // Ehrenwerth 2e Table 32-1, "To be completed before each procedure": daily items 2, 4, 7, 11, 12, 13, 14, 15.
  assert.deepEqual(
    checkoutFor("case").map((i) => i.item),
    [2, 4, 7, 11, 12, 13, 14, 15],
  );
  assert.equal(checkoutFor("daily").length, 15);
});

test("J-K07: responsible parties as in Table 32-1", () => {
  const who = (n: number) => checkoutItems.find((i) => i.item === n)?.who;
  assert.equal(who(7), "Provider");
  assert.equal(who(15), "Provider");
  for (const n of [1, 2, 5, 6, 12, 13, 14])
    assert.equal(who(n), "Provider and technician", `item ${n}`);
  for (const n of [3, 4, 8, 9, 10, 11])
    assert.equal(who(n), "Provider or technician", `item ${n}`);
});

test("J-K07: numbers on the list match the chapter", () => {
  const how = (n: number) => checkoutItems.find((i) => i.item === n)!.how;
  assert.match(checkoutItems[5].task, /50 psig/);
  assert.match(how(6), /50–55 psig \(345–380 kPa\)/);
  assert.match(how(12), /30 cm H₂O and hold at least 10 seconds/);
  assert.match(how(10), /21% in room air and over 90%/);
  assert.match(how(8), /over 10 seconds/);
  assert.match(how(5), /about 30 minutes/);
});

test("J-K07: cited, short and findable", () => {
  for (const id of CHECKOUT_SOURCES) assert.ok(sources[id], id);
  for (const i of checkoutItems) {
    assert.ok(i.task.split(/\s+/).length <= 12, `${i.id} task is long`);
    assert.ok(i.how.split(/\s+/).length <= 40, `${i.id} how is long`);
  }
  for (const q of ["machine checkout", "leak test"])
    assert.equal(searchEntries(catalog, q, "all")[0]?.id, "preflight", q);
});

test("J-K07a: daily marks never complete the next case or get erased by a case reset", () => {
  const daily = checkoutSession("daily").map((i) => i.id);
  const each = checkoutSession("case").map((i) => i.id);
  assert.equal(each.length, 8);
  assert.deepEqual(
    daily,
    checkoutFor("daily").map((i) => i.id),
  );
  assert.ok(each.every((id) => !daily.includes(id)));
  const other = [...daily, "custom-0", "room"];
  assert.deepEqual(resetCaseCheckout([...other, ...each]), other);
});
