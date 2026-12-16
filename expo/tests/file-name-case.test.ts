/**
 * L-32: macOS and the EAS build machines use case-insensitive file systems; Linux (where the cloud checks run) does
 * not. Two files whose import names differ only in case (features/log/wrapUp.ts and WrapUp.tsx) passed every check
 * here and broke `tsc` on the owner's Mac. No two source files in one folder may share an import name, ignoring case.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
const SKIP = new Set(["node_modules", "dist", ".expo", "ios", "android", "web-build", ".git"]);
const importName = (file: string) => file.replace(/\.(d\.ts|tsx?|jsx?|mjs|cjs|json)$/, "").toLowerCase();

function clashes(dir: string, out: string[][] = []): string[][] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const byName = new Map<string, string[]>();
  for (const e of entries) {
    if (e.isDirectory()) {
      if (!SKIP.has(e.name)) clashes(join(dir, e.name), out);
    }
    // A folder and a file can clash too (./Foo resolving to Foo/index.ts or foo.ts).
    const key = e.isDirectory() ? e.name.toLowerCase() : importName(e.name);
    const shown = e.isDirectory() ? e.name : e.name.replace(/\.(d\.ts|tsx?|jsx?|mjs|cjs|json)$/, "");
    byName.set(key, [...(byName.get(key) ?? []), shown]);
  }
  for (const names of byName.values()) {
    if (new Set(names).size > 1) out.push(names.map((n) => join(dir.slice(root.length + 1), n)));
  }
  return out;
}

test("L-32: no two files in one folder differ only in letter case", () => {
  assert.deepEqual(clashes(root), []);
});
