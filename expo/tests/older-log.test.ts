// S-007: the older-log offer is a one-time banner, then an entry behind ⋯, always available (D-12).
import { test } from "node:test";
import assert from "node:assert/strict";
import { olderLogOffer } from "../features/log/olderLogModel";

test("S-007: the older-log banner shows once, then the offer lives behind ⋯", () => {
  const banner = olderLogOffer(12, false, "banner");
  assert.ok(banner);
  assert.equal(banner.action, "Bring 12 older cases in");
  assert.equal(banner.dismiss, "Not now");
  // U3.5 copy fix (rule 8): the promise is a sentence of its own, at the end of the offer.
  assert.match(banner.text!, /\. Nothing counts twice\.$/);
  assert.equal(olderLogOffer(12, false, "menu"), null, "not in two places at once");

  // After "Not now": the banner is gone and the same action sits behind ⋯.
  assert.equal(olderLogOffer(12, true, "banner"), null);
  const menu = olderLogOffer(12, true, "menu");
  assert.ok(menu);
  assert.equal(menu.action, "Bring 12 older cases in");
  assert.equal(menu.dismiss, null);

  // Nothing left to move: nothing shows anywhere.
  for (const hidden of [false, true])
    for (const place of ["banner", "menu"] as const)
      assert.equal(olderLogOffer(0, hidden, place), null);
  assert.equal(olderLogOffer(1, false, "banner")!.action, "Bring 1 older case in");
});
