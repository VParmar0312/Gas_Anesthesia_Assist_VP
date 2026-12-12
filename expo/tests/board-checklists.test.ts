/** M-15: planned board cases link to the matching setup checklists (synthetic labels). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";

test("common board labels find their setup checklist", () => {
  const cases: [string, string][] = [
    ["Lap chole", "setup-lap-chole"],
    ["Repeat C-section", "setup-cesarean"],
    ["TKA spinal", "setup-total-knee-arthroplasty"],
    ["VATS lobectomy", "setup-vats"],
    ["Right THA", "setup-total-hip-arthroplasty"],
    ["hip fracture ORIF", "setup-hip-fracture"],
    ["tonsillectomy", "setup-tonsillectomy"],
  ];
  for (const [label, id] of cases) {
    const found = checklistsForLabel(label);
    assert.equal(found[0]?.setupId, id, label);
    assert.ok(checklistFor(id), id);
    assert.doesNotMatch(found[0].title, /case setup/);
  }
});

test("no match gives no button, and at most two are offered", () => {
  assert.deepEqual(checklistsForLabel("unknown thing"), []);
  assert.ok(
    checklistsForLabel("laparoscopic cholecystectomy and appendectomy")
      .length <= 2,
  );
});

test("each planned card shows its checklist buttons", () => {
  const s = readFileSync(join(__dirname, "..", "app", "board.tsx"), "utf8");
  // W-03f: the card passes the line's age band, so an adult line does not also offer the pediatric page.
  assert.match(
    s,
    /checklistsForLabel\(c\.procedure \?\? "", 2, procedure\?\.ageBand\)/,
  );
  assert.match(s, /title=\{`Checklist: \$\{k\.title\}`\}/);
});

test("W-03h: short standalone board labels resolve, but an incidental mention never gains a setup", () => {
  for (const [label, setup] of [
    ["Total knee GA", "setup-total-knee-arthroplasty"],
    ["right total knee", "setup-total-knee-arthroplasty"],
    ["Left total hip spinal", "setup-total-hip-arthroplasty"],
    ["Cesarean spinal", "setup-cesarean"],
    ["Repeat cesarean", "setup-cesarean"],
  ])
    assert.deepEqual(
      checklistsForLabel(label).map((m) => m.setupId),
      [setup],
      label,
    );
  for (const label of [
    "no total knee",
    "history of cesarean",
    "prior total hip",
    "total knee evaluation",
    "total knee revision",
  ])
    assert.deepEqual(checklistsForLabel(label), [], label);
});

test("W-03i: only a short procedure with known board modifiers gains a setup", () => {
  const examples = [
    ["Shoulder scope with interscalene", "setup-shoulder-arthroscopy"],
    ["Hip fx spinal ASA 3", "setup-hip-fracture"],
    ["Crani for tumor", "setup-craniotomy-tumor"],
    ["ACL recon GA + adductor canal catheter", "setup-acl-reconstruction"],
    ["left shoulder scope", "setup-shoulder-arthroscopy"],
    ["right hip fx", "setup-hip-fracture"],
    ["crani for tumour GA", "setup-craniotomy-tumor"],
    ["ACL recon", "setup-acl-reconstruction"],
  ];
  for (const [label, id] of examples) {
    assert.deepEqual(
      checklistsForLabel(label).map((x) => x.setupId),
      [id],
      label,
    );
    assert.ok(checklistFor(id));
    assert.deepEqual(checklistsForLabel(label, 2, "1 to <3 years"), [], label);
  }
  for (const label of [
    "prior ACL recon",
    "shoulder scope revision",
    "hx hip fx",
    "crani for trauma",
    "no hip fx",
    "r/o hip fx",
    "hip fx vs dislocation",
    "crani",
    "ACL recon cancelled",
    "ACL tear",
    "Shoulder pain",
  ]) {
    assert.deepEqual(checklistsForLabel(label), [], label);
  }
});
