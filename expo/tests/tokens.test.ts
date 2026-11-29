/**
 * B-08: every text colour pair in the design tokens meets WCAG 2.2 AA (4.5:1 for normal text) in
 * light and dark, and the evidence scale (N-08) never depends on colour alone.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { evidenceLevels, palettes } from "../constants/theme";
import { legacyColorsFor } from "../constants/legacyPalette";

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("contrast helper matches WCAG reference values", () => {
  assert.equal(contrast("#000000", "#FFFFFF").toFixed(2), "21.00");
  assert.equal(contrast("#777777", "#FFFFFF").toFixed(2), "4.48");
});

for (const [mode, p] of Object.entries(palettes)) {
  test(`${mode}: every text pair is at least 4.5:1`, () => {
    const pairs: [string, string, string][] = [];
    for (const fg of ["text", "muted", "accent", "danger", "warning"] as const)
      for (const bg of ["bg", "surface", "raised", "chrome"] as const) pairs.push([`${fg}/${bg}`, p[fg], p[bg]]);
    pairs.push(["onAccent/accent", p.onAccent, p.accent], ["onHero/hero", p.onHero, p.hero], ["heroMuted/hero", p.heroMuted, p.hero]);
    for (const [name, t] of Object.entries(p.tones))
      for (const [bgName, bg] of [["fill", t.fill], ["surface", p.surface], ["bg", p.bg], ["raised", p.raised]])
        pairs.push([`${name}.ink/${bgName}`, t.ink, bg]);
    const failing = pairs.filter(([, f, b]) => contrast(f, b) < 4.5).map(([n, f, b]) => `${n} ${contrast(f, b).toFixed(2)}`);
    assert.deepEqual(failing, []);
  });
}

test("evidence levels have distinct words, tones and spoken labels, and never use rose", () => {
  const levels = Object.values(evidenceLevels);
  for (const key of ["label", "tone", "spoken"] as const)
    assert.equal(new Set(levels.map((l) => l[key])).size, levels.length, key);
  assert.ok(levels.every((l) => l.tone !== "rose"));
  assert.deepEqual(levels.map((l) => l.bars), [0, 3, 2, 1]);
});

test("v1 screens' legacy colour names resolve to pairs that pass 4.5:1 in light and dark", () => {
  for (const [mode, p] of Object.entries(palettes)) {
    const c = legacyColorsFor(p);
    const pairs: [string, string, string][] = [];
    for (const fg of ["textPrimary", "textSecondary", "textTertiary", "accent", "emergency", "warning", "orange", "blue", "purple", "success"] as const)
      for (const bg of ["background", "card", "cardElevated"] as const) pairs.push([`${fg}/${bg}`, c[fg], c[bg]]);
    for (const [ink, fill] of [["accent", "accentMuted"], ["emergency", "emergencyMuted"], ["warning", "warningMuted"], ["orange", "orangeMuted"], ["blue", "blueMuted"], ["purple", "purpleMuted"], ["success", "successMuted"]] as const)
      pairs.push([`${ink}/${fill}`, c[ink], c[fill]]);
    for (const solid of ["accent", "emergency", "warning", "orange", "blue", "purple", "success"] as const)
      pairs.push([`textInverse/${solid}`, c.textInverse, c[solid]]);
    const failing = pairs.filter(([, f, b]) => contrast(f, b) < 4.5).map(([n, f, b]) => `${mode} ${n} ${contrast(f, b).toFixed(2)}`);
    assert.deepEqual(failing, []);
  }
});

test("every colour in the v1 crisis content resolves to a token, never the fallback", async () => {
  const { v1HexToLegacy } = await import("../constants/legacyPalette");
  const { crisisProtocols } = await import("../content/appstore/crisisProtocols.v1");
  const unmapped = crisisProtocols.map((p) => p.color.toUpperCase()).filter((hex) => !(hex in v1HexToLegacy));
  assert.deepEqual(unmapped, []);
});

test("no screen or component imports the fixed v1 palette (B-27)", async () => {
  const { readdirSync, readFileSync, statSync } = await import("node:fs");
  const { join, relative } = await import("node:path");
  const root = join(__dirname, "..");
  const walk = (d: string): string[] =>
    readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : /\.tsx?$/.test(n) ? [join(d, n)] : []));
  const offenders = ["app", "components", "features"]
    .flatMap((d) => walk(join(root, d)))
    .filter((f) => /from ['"]@\/constants\/colors['"]|constants\/colors['"]/.test(readFileSync(f, "utf8")))
    .map((f) => relative(root, f));
  assert.deepEqual(offenders, []);
});
