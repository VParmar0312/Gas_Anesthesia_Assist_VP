import { test } from "node:test";
import assert from "node:assert/strict";
import {
  contrastRatio,
  increasedContrast,
  orDim,
  palettes,
  roleNames,
  roleTone,
  roles,
  type Palette,
} from "../constants/theme";

// Packet 002 (ops/v3/fable/04-DESIGN-SYSTEM.md §2.1–2.3): roles over the existing tones, and the OR-dim scheme.
const AA = 4.5;
const schemes: [string, Palette][] = [
  ["light", palettes.light as Palette],
  ["dark", palettes.dark as Palette],
  ["orDim", orDim],
];

test("Z-03 roles: seven roles, each on its own tone; purple is Suggested and rose is danger, nothing else", () => {
  assert.equal(roleNames.length, 7);
  assert.equal(new Set(Object.values(roleTone)).size, 7);
  assert.equal(roleTone.suggested, "purple");
  assert.equal(roleTone.danger, "rose");
  assert.equal(roleTone.action, "teal");
});

test("Z-03 roles: every role ink meets 4.5:1 on its fill and on the surface, in light, dark and OR-dim", () => {
  for (const [name, p] of schemes)
    for (const r of roleNames) {
      const c = roles(p)[r];
      for (const [ground, hex] of [
        ["fill", c.fill],
        ["surface", p.surface],
      ] as const) {
        const ratio = contrastRatio(c.ink, hex);
        assert.ok(
          ratio >= AA,
          `${name} ${r} on ${ground}: ${ratio.toFixed(2)}`,
        );
      }
    }
});

test("Z-03 OR-dim: text, muted and the action label meet 4.5:1 on every ground", () => {
  for (const g of [orDim.bg, orDim.surface, orDim.raised]) {
    assert.ok(contrastRatio(orDim.text, g) >= 7, `text on ${g}`);
    assert.ok(contrastRatio(orDim.muted, g) >= AA, `muted on ${g}`);
    assert.ok(contrastRatio(orDim.danger, g) >= AA, `danger on ${g}`);
  }
  assert.ok(contrastRatio(orDim.onAccent, orDim.accent) >= 7);
});

test("Z-03 OR-dim: dimmer than dark mode, with no tinted fills", () => {
  const lum = (hex: string) => contrastRatio(hex, "#000000") * 0.05 - 0.05;
  assert.ok(
    lum(orDim.text) < 0.6 * lum(palettes.dark.text),
    "text luminance well under dark mode's",
  );
  assert.ok(lum(orDim.bg) < lum(palettes.dark.bg));
  for (const t of Object.values(orDim.tones)) {
    assert.equal(t.fill, orDim.raised);
    assert.equal(t.line, t.ink);
  }
});

test("Z-03 OR-dim: the increased-contrast variant reaches 7:1 for every role ink", () => {
  const p = increasedContrast(orDim);
  for (const r of roleNames)
    for (const g of [p.bg, p.surface, p.raised])
      assert.ok(contrastRatio(roles(p)[r].ink, g) >= 7, `${r} on ${g}`);
});
