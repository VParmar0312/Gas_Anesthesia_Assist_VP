import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { contrastRatio, increasedContrast, palettes } from "../constants/theme";

// Y-06a: with Contrast: increased, every ink reaches 7:1 (WCAG AAA 1.4.6) on every surface it can sit on.
test("Y-06a: increased contrast inks reach 7:1 on every surface, in both schemes", () => {
  for (const k of ["light", "dark"] as const) {
    const base = palettes[k];
    const p = increasedContrast(base);
    const grounds = [p.bg, p.surface, p.raised, p.chrome, ...Object.values(p.tones).map((t) => t.fill)];
    const inks = { accent: p.accent, danger: p.danger, warning: p.warning, text: p.text, muted: p.muted };
    for (const [name, t] of Object.entries(p.tones)) Object.assign(inks, { [`tone ${name}`]: t.ink });
    for (const [name, ink] of Object.entries(inks))
      for (const g of grounds)
        assert.ok(contrastRatio(ink, g) >= 7, `${k} ${name} ${ink} on ${g}: ${contrastRatio(ink, g).toFixed(2)}`);
    assert.ok(contrastRatio(p.onAccent, p.accent) >= 7, `${k} text on accent buttons`);
    assert.equal(p.muted, base.text, "muted text takes the body colour");
    assert.equal(increasedContrast(base), p, "cached per palette");
  }
  assert.equal(palettes.light.accent, "#006D66", "the standard palette is unchanged");
});

test("Y-06a: the theme hook and the v1 colours follow the increased palette", () => {
  const ui = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "index.tsx"), "utf8");
  assert.match(ui, /data\.contrast === "increased" \? increasedContrast\(palette\) : palette/);
  const legacy = fs.readFileSync(path.join(__dirname, "..", "components", "ui", "legacyPalette.ts"), "utf8");
  assert.match(legacy, /\$\{t\.accent\}\|\$\{t\.danger\}/, "v1 colours recompute when the inks change");
});
