import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { stampTitle } from "../utils/dayTitle";
import { nestedRadius, radius } from "../constants/theme";

// U2.3c fix pass (design critic, rules 2 and 8). Room preparation wrote its session start as a numeric date with
// seconds ("12/18/2026, 3:29:48 PM") and drew each checklist item as a bordered box inside its panel; the lap chole
// page drew each tool as a bordered card inside "Calculators and tools for this case".
const root = path.join(__dirname, "..");
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8").replace(/\s+/g, " ");

test("rule 8: a session start reads as Today writes a day, then the time to the minute", () => {
  assert.equal(stampTitle(new Date(2026, 11, 18, 15, 29, 48).toISOString()), "Fri 18 Dec, 3:29 PM");
  assert.equal(stampTitle(new Date(2027, 0, 1, 0, 5, 0).toISOString()), "Fri 1 Jan, 12:05 AM");
  assert.equal(stampTitle(new Date(2026, 11, 19, 12, 0, 0).toISOString()), "Sat 19 Dec, 12:00 PM");
  assert.equal(stampTitle("not a time"), "not a time");
  const prep = read("app/(tabs)/today/preflight.tsx");
  assert.match(prep, /Session started \{stampTitle\(s\.startedAt\)\}/);
  assert.doesNotMatch(prep, /toLocaleString\(/);
});

test("rule 2: Room preparation's checks are rows in their panel, not boxes inside it", () => {
  const prep = read("app/(tabs)/today/preflight.tsx");
  const checks = prep.match(/<Check\b/g)?.length ?? 0;
  assert.equal(checks, 4, "the group, checkout, case-type and local checks");
  assert.equal(prep.match(/<Check (?:key=\{[^}]*\} )?flat\b/g)?.length, checks, "every check is a flat row");
  // C2.1 (T-C2.1), table procedure: was `<PanelRows>`; the hairline runs to the panel's edge, as RowGroup's (S-863 item 3).
  assert.equal(prep.match(/<PanelRows bleed=\{16\}>/g)?.length, checks, "each set of rows sits in PanelRows");
});

test("rule 2: a case setup's tools are rows in their panel, not cards inside it", () => {
  const page = read("app/library/[id].tsx");
  const at = page.indexOf('title="Calculators and tools for this case"');
  const section = page.slice(at, page.indexOf("</Panel>", at));
  // C2.1 (T-C2.1), table procedure: was `<PanelRows>`; the hairline runs to the panel's edge, as RowGroup's (S-863 item 3).
  assert.match(section, /<PanelRows bleed=\{16\}> \{tools\.map\(\(e\) => \( <EntryRow key=\{e\.id\} entry=\{e\} flat \/> \)\)\} <\/PanelRows>/);
  // The flat row draws no border and no radius of its own; the boxed row elsewhere is unchanged.
  const discovery = read("features/Discovery.tsx");
  // C1.2 (T-C1.2), table procedure: was `: { borderWidth: 1,` (followed by a 4 pt tone bar). The boxed row is a fill:
  // its line is the palette's edge (0 in light and dark) and it draws no leading bar. The flat row is as it was.
  // C1.3 (T-C1.3), table procedure: the edge's colour was `t\.tones\[tone\]\.line`; it is the palette's line.
  // C1.4 (S-854), table procedure: the ground was `pressed \? t\.tones\[tone\]\.fill : t\.surface, borderRadius: 22,`.
  // Inside a Card or a Panel the boxed row is `raised` with the nested radius; on the page it is the surface and 22.
  // C3.2 (T-C3.2), table procedure (program §4.4): both held a `pressed` look. A flat row in a panel turns its
  // ground `raised` to the panel's sides, a boxed one presses as a card, both by the kit's press.
  assert.match(discovery, /scale=\{!flat\} highlight=\{flat \? bleed : undefined\}/);
  assert.match(discovery, /\.\.\.\(flat \? \{ paddingVertical: 12, minHeight: 64 \} : \{ borderWidth: t\.containerEdge, borderColor: t\.line, backgroundColor: nested \? t\.raised : t\.surface, borderRadius: nested \? nestedRadius\(16\) : radius\.card,/);
  // C2.2 (T-C2.2), table procedure: was `nested \? radius\.badge`; the same 8, by the one rule (22 less the inset of 16).
  assert.equal(nestedRadius(16), 8);
  assert.equal(radius.card, 22);
  const boxed = discovery.slice(discovery.indexOf("export function EntryRow("), discovery.indexOf("export function RelatedRow("));
  assert.doesNotMatch(boxed, /borderLeftWidth|borderWidth: \d/);
  // PanelRows: a hairline between rows and no fill or border of its own.
  const panel = read("components/ui/clinical.tsx");
  const rows = panel.slice(panel.indexOf("export function PanelRows"), panel.indexOf("export function Tile"));
  assert.match(rows, /height: StyleSheet\.hairlineWidth, backgroundColor: t\.separator/);
  // C2.2 (T-C2.2), table procedure: was `backgroundColor: t\.line`; a row inside a fill is parted by the separator token.
  assert.doesNotMatch(rows, /borderWidth|borderRadius|backgroundColor: t\.surface/);
});
