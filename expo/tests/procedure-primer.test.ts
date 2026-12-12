/**
 * E-19 (J-K01): every case setup gives the case a procedure primer from its "Procedure at a glance" (Jaffe 6e).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { procedurePrimer } from "../content/setupEntries";

test("E-19: every setup has a primer with a title and its Jaffe section", () => {
  for (const s of caseSetupIndex) {
    const p = procedurePrimer(s.id);
    assert.ok(p && p.text.trim().length > 40, s.id);
    assert.doesNotMatch(p.title, /case setup/i, s.id);
    if (s.jaffeSection)
      assert.equal(p.section, `Jaffe 6e, section ${s.jaffeSection}`);
    else assert.equal(p.section, "");
  }
  assert.equal(procedurePrimer("no-such-setup"), undefined);
  // Position lives in the procedure text or the Positioning section; every setup states one of them.
  const withPosition = caseSetupIndex.filter((s) => {
    const p = procedurePrimer(s.id)!;
    return /supine|prone|lateral|lithotomy|sitting|beach|trendelenburg|decubitus|position|head raised|shoulder roll|table turned/i.test(
      `${p.text} ${p.positioning}`,
    );
  }).length;
  assert.equal(withPosition, caseSetupIndex.length);
});

test("E-19: the lap chole primer carries the primer fields (indication, position, duration, blood loss)", () => {
  const p = procedurePrimer("setup-lap-chole")!;
  assert.equal(p.title, "Laparoscopic cholecystectomy");
  assert.match(p.text, /gallstones/);
  assert.match(p.text, /Supine/);
  assert.match(p.text, /0\.5–2 h/);
  assert.match(p.text, /blood loss minimal/);
});
