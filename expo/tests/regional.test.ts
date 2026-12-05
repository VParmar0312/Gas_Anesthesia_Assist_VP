/**
 * Phase H: block pages (content/regional.ts). Every block has every section, a known source and resolvable links,
 * and shows up in Library search under its common names.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blocks, BLOCK_SAFETY_LINKS } from "../content/regional";
import { catalog } from "../content/catalog";
import { sources } from "../content/sources";

test("every block has all sections, a registered source and links that resolve", () => {
  const ids = new Set(catalog.map((e) => e.id));
  for (const b of blocks) {
    for (const k of [
      "indications",
      "ultrasound",
      "volume",
      "anatomy",
      "cautions",
    ] as const)
      assert.ok(b[k].length > 80, `${b.id}.${k}`);
    for (const s of b.sources) assert.ok(sources[s], `${b.id}: source ${s}`);
    for (const r of b.related) assert.ok(ids.has(r), `${b.id}: related ${r}`);
    assert.ok(ids.has(b.id));
  }
});

test("interscalene and supraclavicular carry the source's key cautions and volumes", () => {
  const isb = blocks.find((b) => b.id === "block-interscalene")!;
  assert.match(
    isb.cautions,
    /bilateral interscalene blocks are contraindicated/,
  );
  assert.match(isb.volume, /10 mL.*20–30 mL/);
  const scb = blocks.find((b) => b.id === "block-supraclavicular")!;
  assert.match(scb.ultrasound, /corner pocket/);
  assert.match(scb.cautions, /Nearly half/);
});

test("common names find the blocks", () => {
  for (const [alias, id] of [
    ["ISB", "block-interscalene"],
    ["spinal of the arm", "block-supraclavicular"],
  ])
    assert.ok(catalog.find((e) => e.id === id)!.aliases.includes(alias), alias);
});

test("infraclavicular and axillary carry the source's targets and volumes", () => {
  const icb = blocks.find((b) => b.id === "block-infraclavicular")!;
  assert.match(icb.volume, /single 30 mL/);
  assert.match(icb.ultrasound, /posterior cord/);
  const axb = blocks.find((b) => b.id === "block-axillary")!;
  assert.match(axb.volume, /5–10 mL around each nerve/);
  assert.match(axb.indications, /musculocutaneous/);
});

test("lower-limb blocks carry the source's volumes and cautions", () => {
  const b = (id: string) => blocks.find((x) => x.id === id)!;
  assert.match(b("block-femoral").cautions, /buckles/);
  assert.match(b("block-fascia-iliaca").volume, /30–50 mL.*50–60 mL/);
  assert.match(
    b("block-fascia-iliaca").indications,
    /rarely, if ever, the obturator/,
  );
  assert.match(b("block-adductor-canal").volume, /^15–20 mL/);
  assert.match(b("block-popliteal-sciatic").indications, /saphenous/);
});

test("trunk blocks carry the source's volumes and key risks", () => {
  const b = (id: string) => blocks.find((x) => x.id === id)!;
  assert.match(b("block-paravertebral").indications, /T3 and T5/);
  assert.match(b("block-paravertebral").cautions, /Pneumothorax/);
  assert.match(b("block-erector-spinae").volume, /30–50 mL/);
  assert.match(b("block-pecs-serratus").cautions, /1–3 cm/);
  assert.match(b("block-tap").cautions, /peritoneum/);
  assert.match(b("block-rectus-sheath").indications, /no visceral analgesia/);
  assert.match(b("block-quadratus-lumborum").volume, /20–30 mL/);
});

test("ankle and cervical plexus carry the source's volumes and cautions", () => {
  const b = (id: string) => blocks.find((x) => x.id === id)!;
  assert.match(b("block-ankle").volume, /epinephrine/);
  assert.match(b("block-ankle").indications, /tourniquet/);
  assert.match(b("block-cervical-plexus").cautions, /vertebral artery/);
  assert.match(b("block-cervical-plexus").volume, /C2, C3 and C4/);
});

test("every block page links to the volume planner, the maximum and the LAST protocol (H-05, H-06)", () => {
  for (const b of blocks) {
    const entry = catalog.find((e) => e.id === b.id)!;
    for (const id of BLOCK_SAFETY_LINKS)
      assert.ok(entry.related.includes(id), `${b.id} → ${id}`);
    assert.equal(
      new Set(entry.related).size,
      entry.related.length,
      `${b.id}: duplicate link`,
    );
  }
  const last = catalog.find((e) => e.id === "last")!;
  assert.match(JSON.stringify(last), /[Ll]ipid/);
});

test("PENG and iPACK carry their sources' technique, volume and evidence", () => {
  const b = (id: string) => blocks.find((x) => x.id === id)!;
  assert.match(b("block-peng").ultrasound, /iliopubic eminence/);
  assert.match(b("block-peng").volume, /^20 mL/);
  assert.match(b("block-peng").indications, /62\.7% vs 38\.0%/);
  assert.match(b("block-ipack").volume, /20–25 mL/);
  assert.match(b("block-ipack").indications, /does not support routine use/);
});

test("neuraxial anatomy topic (H-20) carries the source's levels and landmarks", async () => {
  const t = JSON.stringify(catalog.find((e) => e.id === "neuraxial-anatomy"));
  for (const s of [
    "L1 in adults and L3 in children",
    "S2 in adults",
    "L4 body or the L4–L5 interspace",
    "2 cm lateral",
    "10–25°",
  ])
    assert.ok(t.includes(s), s);
});

test("ultrasound primer (H-21) carries the sources' key facts", () => {
  const t = JSON.stringify(catalog.find((e) => e.id === "ultrasound-basics"));
  for (const s of [
    "1–20 MHz",
    "anechoic",
    "curvilinear",
    "In-plane",
    "0.3–0.5 mA",
    "10–30 mL",
  ])
    assert.ok(t.includes(s), s);
});

test("H-41 caudal and ilioinguinal/iliohypogastric pages carry their sources' technique, doses and cautions", () => {
  const b = (id: string) => blocks.find((x) => x.id === id)!;
  const ii = b("block-ilioinguinal");
  assert.match(
    ii.ultrasound,
    /1–2 cm medial and 1–2 cm inferior to the anterior superior iliac spine/,
  );
  assert.match(ii.ultrasound, /more than 40%/);
  assert.match(ii.volume, /10–15 mL \(0\.3–0\.5 mL\/kg in children\)/);
  assert.match(ii.volume, /0\.075 mL\/kg/);
  assert.match(ii.cautions, /transient femoral nerve palsy/);
  assert.deepEqual(ii.sources, ["barash9-ch36"]);
  const c = b("block-caudal");
  assert.match(
    c.volume,
    /0\.5–1\.0 mL\/kg of bupivacaine or ropivacaine 0\.125–0\.25%/,
  );
  assert.match(c.volume, /15–20 mL of lidocaine 1\.5–2\.0%/);
  assert.match(c.anatomy, /S1 in adults but at about S3 in infants/);
  assert.match(c.ultrasound, /45° cephalad/);
  assert.match(c.indications, /T8–T10/);
  assert.match(c.cautions, /pilonidal/);
  const entry = catalog.find((e) => e.id === "block-ilioinguinal")!;
  assert.ok(entry.learn.some((l) => l.title === "Landmark technique"));
  assert.ok(
    !entry.learn.some((l) => l.title === "Technique (Morgan & Mikhail)"),
  );
  for (const setup of ["setup-pediatric-hernia", "setup-orchiopexy"])
    assert.ok(
      catalog.find((e) => e.id === setup)!.related.includes("block-caudal"),
      setup,
    );
});
