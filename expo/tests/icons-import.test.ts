/**
 * B-37 (P-04): lucide icons come one module at a time through components/ui/icons.ts. Importing a value from
 * "lucide-react-native" itself puts all of its icons (about 1.4 MB of source) in the app bundle.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..");
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return sources(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });
}

test("B-37: no file imports a value from the lucide package root", () => {
  const offenders: string[] = [];
  for (const dir of [
    "app",
    "components",
    "features",
    "services",
    "content",
    "utils",
  ])
    for (const f of sources(join(root, dir))) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(
        /(import|export)\s+(type\s+)?[^;]*?from\s+["']lucide-react-native["']/g,
      ))
        if (!m[2]) offenders.push(f.slice(root.length + 1));
    }
  assert.deepEqual(offenders, []);
});

test("B-37: every icon in components/ui/icons.ts names a module that exists", () => {
  const src = readFileSync(join(root, "components", "ui", "icons.ts"), "utf8");
  const paths = [
    ...src.matchAll(/from "(lucide-react-native\/dist\/esm\/icons\/[\w-]+)"/g),
  ].map((m) => m[1]);
  assert.ok(paths.length >= 30);
  for (const p of paths)
    assert.ok(existsSync(join(root, "node_modules", `${p}.js`)), p);
});
