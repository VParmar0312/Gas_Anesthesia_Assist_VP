import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { typeScale, typeSizes, spaceSteps, radiusSteps, lineFor } from "../constants/theme";

// Y-09: the Gas 2.0 screens take every text size, corner radius and spacing value from the v2 tokens
// (constants/theme.ts). v1 App Store screens (app/appstore) move with the re-skin (Y-13) and are not scanned here.
const root = path.join(__dirname, "..");
function gas2Files(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (e.name !== "appstore") walk(p);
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

test("Gas 2.0 screens use only scale font sizes", () => {
  assert.deepEqual(offScale(/fontSize: (?:glove \? )?(\d+)(?: : (\d+))?\b/g, typeSizes), []);
});

test("Gas 2.0 screens use only the four corner radii", () => {
  assert.deepEqual(offScale(/borderRadius: (?:small \? )?(\d+)(?: : (\d+))?\b/g, radiusSteps), []);
});

test("Gas 2.0 screens space on the 4 pt grid", () => {
  assert.deepEqual(
    offScale(
      /\b(?:padding|margin)(?:Vertical|Horizontal|Top|Bottom|Left|Right)?: (\d+)\b|\b(?:gap|rowGap|columnGap): (\d+)\b/g,
      spaceSteps,
    ),
    [],
  );
});
