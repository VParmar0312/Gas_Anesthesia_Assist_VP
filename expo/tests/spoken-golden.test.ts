/**
 * B-29m (D-09): per-field accuracy of the spoken-case parser on the golden set in fixtures/spoken-cases.json (55
 * synthetic descriptions, labelled with what a clinician would record). The floors are the measured results on
 * 2026-12-03 (after the rules added that day): anesthesia 53/55, age band 55/55, ASA 55/55, emergency 55/55,
 * category 55/55. A change that lowers any of them fails here. The two anesthesia misses are deliberate: "CABG"
 * names no technique, and the parser does not infer general anesthesia from a procedure; the review card asks.
 * E-06g (15 Dec 2026): "general with caudal" was labelled General only on 3 Dec, before the caudal convention was
 * recorded (ops/ACGME-RULES.md §4, 9 Dec: a caudal is logged as Epidural); its label is now General and Epidural, and
 * the parser reads it so: still 53/55.
 * The set was also used to tune the rules, so it is not a held-out measure (see ledger B-29i, E-07).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseCaseText } from "../content/acgme/parseCaseText";

type Expected = {
  text: string;
  anesthesia: string[] | null;
  ageBand: string | null;
  asa: number | null;
  emergency: boolean;
  category: string | null;
};
const golden: { cases: Expected[] } = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "fixtures", "spoken-cases.json"),
    "utf8",
  ),
);
const keys = ["anesthesia", "ageBand", "asa", "emergency", "category"] as const;
const norm = (k: (typeof keys)[number], v: unknown) =>
  k === "anesthesia"
    ? v
      ? [...(v as string[])].sort().join("+")
      : null
    : k === "emergency"
      ? !!v
      : (v ?? null);

test("golden set has at least 50 synthetic descriptions", () => {
  assert.ok(golden.cases.length >= 50, String(golden.cases.length));
});

test("per-field accuracy does not fall below the measured floors", () => {
  const right: Record<string, number> = {};
  for (const c of golden.cases) {
    const fields = parseCaseText(c.text).fields as Record<string, unknown>;
    for (const k of keys)
      if (norm(k, fields[k]) === norm(k, c[k])) right[k] = (right[k] ?? 0) + 1;
  }
  const floors = {
    anesthesia: 53,
    ageBand: 55,
    asa: 55,
    emergency: 55,
    category: 55,
  };
  for (const k of keys)
    assert.ok(
      (right[k] ?? 0) >= floors[k],
      `${k}: ${right[k] ?? 0}/${golden.cases.length} (floor ${floors[k]})`,
    );
});
