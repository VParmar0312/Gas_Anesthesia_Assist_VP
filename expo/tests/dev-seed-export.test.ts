/**
 * U1.2 (S-072): the development scene loader never ships. app/dev/seed.tsx requires features/dev/SeedLoader inside its
 * `__DEV__` branch; Metro folds `__DEV__` to false in production and drops the branch with its dependency, so the iOS
 * production bundle holds neither the loader's label nor the scene builder (a v1-scene string stands for it). The same
 * export with --dev must hold both, so this test can fail.
 *
 * Two iOS exports, about 7 s each with a warm Metro cache on the owner's Mac (measured 17 Dec 2026); a cold cache takes
 * longer, hence the generous timeout.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { V1_NOTE } from "../content/devScenes";

const root = join(__dirname, "..");
/** features/dev/SeedLoader.tsx SEED_LABEL (not imported: the screen needs React Native; the last test ties them). */
const SEED_LABEL_TEXT = "Loading synthetic scene";

/** Export the iOS bundle and return each JavaScript or Hermes bundle file's bytes. */
function iosBundles(dev: boolean): { name: string; bytes: Buffer }[] {
  const out = mkdtempSync(join(tmpdir(), `gas-ios-${dev ? "dev" : "prod"}-`));
  try {
    execFileSync(
      join(root, "node_modules", ".bin", "expo"),
      ["export", "--platform", "ios", "--output-dir", out, ...(dev ? ["--dev"] : [])],
      {
        cwd: root,
        env: { ...process.env, NODE_ENV: dev ? "development" : "production", CI: "1" },
        stdio: "pipe",
      },
    );
    const dir = join(out, "_expo", "static", "js", "ios");
    return readdirSync(dir)
      .filter((f) => /\.(hbc|js)$/.test(f))
      .map((name) => ({ name, bytes: readFileSync(join(dir, name)) }));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

test("production iOS export: no scene loader label and no scene builder", { timeout: 600_000 }, () => {
  const bundles = iosBundles(false);
  assert.ok(bundles.some((b) => b.name.endsWith(".hbc")), "a Hermes bundle was produced");
  for (const b of bundles) {
    assert.equal(b.bytes.includes(SEED_LABEL_TEXT), false, `${b.name} holds the loader label`);
    assert.equal(b.bytes.includes(V1_NOTE), false, `${b.name} holds the scene builder`);
  }
});

test("positive control: the --dev iOS export holds both", { timeout: 600_000 }, () => {
  const bundles = iosBundles(true);
  assert.ok(bundles.length > 0);
  assert.ok(bundles.some((b) => b.bytes.includes(SEED_LABEL_TEXT)), "dev bundle holds the loader label");
  assert.ok(bundles.some((b) => b.bytes.includes(V1_NOTE)), "dev bundle holds the scene builder");
});

test("the label the test looks for is the one the loader shows", () => {
  const loader = readFileSync(join(root, "features", "dev", "SeedLoader.tsx"), "utf8");
  assert.ok(loader.includes(`export const SEED_LABEL = "${SEED_LABEL_TEXT}";`));
  // The route requires the loader only inside the __DEV__ branch; a static import would ship it.
  const route = readFileSync(join(root, "app", "dev", "seed.tsx"), "utf8");
  assert.doesNotMatch(route, /^import .*SeedLoader/m);
  assert.match(route, /if \(__DEV__\) \{\s*const \{ SeedLoader \} =[\s\S]*?require\("\.\.\/\.\.\/features\/dev\/SeedLoader"\)/);
});
