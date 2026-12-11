import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { typeScale, typeSizes, spaceSteps, radiusSteps, lineFor } from "../constants/theme";

// Y-09: every screen takes its text sizes, corner radii and spacing from the v2 tokens (constants/theme.ts); the v1
// App Store screens (app/appstore) joined with the re-skin (Y-13, style only under D-12).
const root = path.join(__dirname, "..");
function gas2Files(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(p);
      } else if (p.endsWith(".tsx") && !/legacy/i.test(e.name)) out.push(p);
    }
  };
  for (const d of ["app", "components", "features"]) walk(path.join(root, d));
  return out;
}
function offScale(pattern: RegExp, allowed: readonly number[]): string[] {
  const bad: string[] = [];
  for (const f of gas2Files()) {
    fs.readFileSync(f, "utf8")
      .split("\n")
      .forEach((line, i) => {
        for (const m of line.matchAll(pattern))
          for (const v of m.slice(1).filter(Boolean).map(Number))
            if (!allowed.includes(v)) bad.push(`${path.relative(root, f)}:${i + 1} ${m[0]}`);
      });
  }
  return bad;
}

test("the type scale is the iOS text styles at the default size (Apple HIG, Typography)", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(typeScale).map(([k, v]) => [k, v.size])),
    {
      caption2: 11, caption: 12, footnote: 13, subhead: 15, callout: 16, body: 17,
      title3: 20, title2: 22, title1: 28, largeTitle: 34,
    },
  );
  for (const v of Object.values(typeScale)) {
    assert.ok(v.line >= v.size * 1.15, `${v.size} pt leading ${v.line} too tight`);
    assert.equal(lineFor(v.size), v.line);
  }
});

test("screens use only scale font sizes", () => {
  assert.deepEqual(offScale(/fontSize: (?:glove \? )?(\d+)(?: : (\d+))?\b/g, typeSizes), []);
});

test("screens use only the four corner radii", () => {
  assert.deepEqual(offScale(/borderRadius: (?:small \? )?(\d+)(?: : (\d+))?\b/g, radiusSteps), []);
});

test("screens space on the 4 pt grid", () => {
  assert.deepEqual(
    offScale(
      /\b(?:padding|margin)(?:Vertical|Horizontal|Top|Bottom|Left|Right)?: (\d+)\b|\b(?:gap|rowGap|columnGap): (\d+)\b/g,
      spaceSteps,
    ),
    [],
  );
});

test("Y-13: v1 screens draw no alpha tints; each ink sits on its opaque tone fill", async () => {
  const { legacyColorsFor, fillBehind } = await import("../constants/legacyPalette");
  const { palettes } = await import("../constants/theme");
  for (const p of [palettes.light, palettes.dark]) {
    const c = legacyColorsFor(p);
    assert.equal(fillBehind(c.emergency, c), p.tones.rose.fill);
    assert.equal(fillBehind(c.orange, c), p.tones.amber.fill);
    assert.equal(fillBehind(c.blue, c), p.tones.blue.fill);
    assert.equal(fillBehind(c.success, c), p.tones.green.fill);
  }
  const tinted = gas2Files().filter((f) => /\+ ?['"][0-9A-Fa-f]{2}['"]/.test(fs.readFileSync(f, "utf8")));
  assert.deepEqual(tinted.map((f) => path.relative(root, f)), []);
});
