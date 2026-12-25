/**
 * S-165 (D-106, threat-model row T21): the mock ACGME origin is read in one place only, behind __DEV__
 * (content/acgme/devSite.ts), and a release export made with the variable set carries no trace of it.
 *
 * The guard walks expo/ on disk (not git ls-files), so a new, untracked file that reads the variable is caught too.
 * The release export itself is run by `npm run release:mock-check` (step 1 of `npm run release:check`); here its
 * search, mockOriginHits, is tested on planted folders.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { assetHashes, checkExport, mockOriginHits, portOccurrences } from "../scripts/release-mock-check";
import { fileText, ROOT } from "./helpers/source";

const NAME = "EXPO_PUBLIC_ACGME_MOCK_ORIGIN";
const SKIP_DIRS = new Set(["node_modules", "ios", "android", ".expo", "test-results", ".git"]);
const EXTENSIONS = /\.(ts|tsx|js|cjs|mjs|json)$/;
/** Files that may name the variable: the one guarded read, the scripts that start the mock or check the release. */
const ALLOWED = new Set([
  "content/acgme/devSite.ts",
  "scripts/mock-acgme-serve.ts",
  "scripts/release-mock-check.ts",
]);
/** package.json scripts that may name it: the one that starts the mock for a simulator, and the release check. */
const ALLOWED_SCRIPTS = ["sim:metro", "release:mock-check"];

function walk(dir: string, root: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (SKIP_DIRS.has(name) || name.startsWith("dist")) continue;
      walk(p, root, out);
    } else if (EXTENSIONS.test(name)) out.push(relative(root, p).split(sep).join("/"));
  }
}

/** Every file under root, outside the allowlist, that names the variable. */
function mockOriginReaders(root: string): string[] {
  const files: string[] = [];
  walk(root, root, files);
  const offenders: string[] = [];
  for (const f of files.sort()) {
    if (ALLOWED.has(f) || f.startsWith("tests/")) continue;
    const text = readFileSync(join(root, f), "utf8");
    if (!text.includes(NAME)) continue;
    if (f === "package.json") {
      const pkg = JSON.parse(text) as { scripts?: Record<string, string> };
      const scripts = { ...pkg.scripts };
      for (const s of ALLOWED_SCRIPTS) delete scripts[s];
      if (!JSON.stringify({ ...pkg, scripts }).includes(NAME)) continue;
    }
    offenders.push(f);
  }
  return offenders;
}

test("no file under expo/ but devSite.ts, the tests and the mock scripts names EXPO_PUBLIC_ACGME_MOCK_ORIGIN", () => {
  assert.deepEqual(mockOriginReaders(ROOT), []);
  // The one read the guard allows is still there, behind __DEV__.
  assert.match(fileText("content/acgme/devSite.ts"), /if \(__DEV__ && process\.env\.EXPO_PUBLIC_ACGME_MOCK_ORIGIN\)/);
});

test("the guard catches a planted read in any other file, untracked or not, and in other package.json scripts", () => {
  const root = mkdtempSync(join(tmpdir(), "gas-mock-origin-"));
  try {
    for (const d of ["content/acgme", "app/file", "features/x", "tests", "scripts", "node_modules/pkg", "dist-ios"])
      mkdirSync(join(root, d), { recursive: true });
    const read = "const o = process.env.EXPO_PUBLIC_ACGME_MOCK_ORIGIN;\n";
    writeFileSync(join(root, "content/acgme/devSite.ts"), read);
    writeFileSync(join(root, "scripts/mock-acgme-serve.ts"), read);
    writeFileSync(join(root, "tests/a.test.ts"), read);
    writeFileSync(join(root, "node_modules/pkg/index.js"), read);
    writeFileSync(join(root, "dist-ios/bundle.js"), read);
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({ scripts: { "sim:metro": `env ${NAME}=http://127.0.0.1:8137 x`, start: "expo start" } }),
    );
    assert.deepEqual(mockOriginReaders(root), []);

    writeFileSync(join(root, "app/file/[id].tsx"), read);
    writeFileSync(join(root, "features/x/y.js"), `module.exports = process.env["${NAME}"];\n`);
    writeFileSync(join(root, "app.config.ts"), `export default { extra: { o: process.env.${NAME} } };\n`);
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({ scripts: { "sim:metro": `env ${NAME}=x`, start: `env ${NAME}=x expo start` } }),
    );
    assert.deepEqual(mockOriginReaders(root), ["app.config.ts", "app/file/[id].tsx", "features/x/y.js", "package.json"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("mockOriginHits finds the origin or its port in a file's contents or name, and not in a content hash", () => {
  const dir = mkdtempSync(join(tmpdir(), "gas-release-hits-"));
  try {
    mkdirSync(join(dir, "_expo/static/js/ios"), { recursive: true });
    mkdirSync(join(dir, "assets"), { recursive: true });
    writeFileSync(join(dir, "_expo/static/js/ios/entry.js"), 'var a={hash:"dda28125b8bb81370fbe"},b=988137;');
    writeFileSync(join(dir, "assets/dda28125b8bb81370fbe5a94b5759731"), "binary");
    assert.deepEqual(mockOriginHits(dir), [], "a clean export");

    writeFileSync(join(dir, "_expo/static/js/ios/entry.js"), 'var o="http://127.0.0.1:8137";');
    assert.equal(mockOriginHits(dir).length, 2, "the origin and its port");
    assert.match(mockOriginHits(dir)[0], /^_expo\/static\/js\/ios\/entry\.js: .*127\.0\.0\.1:8137/);

    writeFileSync(join(dir, "_expo/static/js/ios/entry.js"), 'var o="http://localhost:8137";');
    assert.ok(mockOriginHits(dir).some((h) => /localhost:8137/.test(h)));

    writeFileSync(join(dir, "_expo/static/js/ios/entry.js"), "var p=8137;");
    assert.equal(mockOriginHits(dir).length, 1, "the port alone");

    writeFileSync(join(dir, "_expo/static/js/ios/entry.js"), "clean");
    writeFileSync(join(dir, "assets/mock-8137.txt"), "clean");
    assert.deepEqual(mockOriginHits(dir), ["assets/mock-8137.txt (name)"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("portOccurrences shows every raw 8137 with its context and kind; only a content hash or a longer number is explained", () => {
  const dir = mkdtempSync(join(tmpdir(), "gas-release-raw-"));
  try {
    mkdirSync(join(dir, "_expo/static/js/ios"), { recursive: true });
    mkdirSync(join(dir, "assets"), { recursive: true });
    // The shapes seen in the real iOS export: an icon code, an asset hash in the bundle, and the asset's file name.
    writeFileSync(
      join(dir, "_expo/static/js/ios/entry.js"),
      '"bell-minus":988137,"bell-minus-outline":988138;hash:"dda28125b8bb81370fbe5a94b5759731"',
    );
    writeFileSync(join(dir, "assets/dda28125b8bb81370fbe5a94b5759731"), "binary");
    const clean = portOccurrences(dir);
    assert.deepEqual(
      clean.map((o) => [o.where, o.kind]),
      [
        ["_expo/static/js/ios/entry.js", "longer number"],
        ["_expo/static/js/ios/entry.js", "content hash"],
        ["assets/dda28125b8bb81370fbe5a94b5759731 (name)", "content hash"],
      ],
    );
    assert.match(clean[0].context, /"bell-minus\\":988137,/, "the context is printed");

    for (const planted of ["port8137", "v=1.8137", "8137", "x8137y", "dda28125b8bb8137"]) {
      writeFileSync(join(dir, "_expo/static/js/ios/entry.js"), planted);
      assert.deepEqual(
        portOccurrences(dir).filter((o) => o.kind === "unexplained").map((o) => o.where),
        ["_expo/static/js/ios/entry.js"],
        planted,
      );
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const script = fileText("scripts/release-mock-check.ts");
  assert.match(script, /for \(const o of raw\) log\(`  \$\{o\.kind\}: \$\{o\.where\}: \$\{o\.context\}`\);/, "every raw 8137 is printed");
  assert.match(script, /if \(hits\.length \|\| unexplained\.length\) \{/, "an unexplained 8137 fails the run");
});

test("checkExport (--dir) reads a Hermes bytecode export: an asset hash fused between strings passes, the port never does", () => {
  // Craft program C0a step 3: scripts/testflight.py update runs this search on the very export it offers for
  // publishing. Bytecode has no separators, so an asset hash that holds 8137 is fused with its neighbours there
  // (seen on the real export: "…darkslatebluevenodda28125b8bb81370fbe5a94b5759731wduqc…").
  const HASH = "dda28125b8bb81370fbe5a94b5759731";
  const plant = (bytecode: string, assets: string[]) => {
    const dir = mkdtempSync(join(tmpdir(), "gas-hbc-"));
    mkdirSync(join(dir, "_expo/static/js/ios"), { recursive: true });
    mkdirSync(join(dir, "assets"));
    for (const a of assets) writeFileSync(join(dir, "assets", a), "jpg");
    writeFileSync(
      join(dir, "metadata.json"),
      JSON.stringify({ version: 0, bundler: "metro", fileMetadata: { ios: { bundle: "_expo/static/js/ios/entry.hbc", assets: assets.map((a) => ({ path: `assets/${a}`, ext: "jpg" })) } } }),
    );
    writeFileSync(join(dir, "_expo/static/js/ios/entry.hbc"), bytecode, "latin1");
    return dir;
  };
  const lines: string[] = [];
  const run = (dir: string) => {
    lines.length = 0;
    try {
      return checkExport(dir, (l) => lines.push(l));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
  // The export's own asset, fused between letters and digits: explained, PASS.
  assert.equal(run(plant(`\u0000\u0001edarkslatebluevenod${HASH}wduqc9\u0002`, [HASH])), 0, lines.join("\n"));
  assert.ok(lines.some((l) => /content hash: _expo\/static\/js\/ios\/entry\.hbc/.test(l)), "the occurrence is shown with its kind");
  // The same digits when the export names no such asset: unexplained, FAIL.
  assert.equal(run(plant(`edarkslatebluevenod${HASH}wduqc9`, [])), 1);
  assert.ok(lines.some((l) => /1 unexplained "8137"/.test(l)));
  // Only part of the hash over the digits (the neighbour differs): still unexplained.
  assert.equal(run(plant(`venod${HASH.slice(0, 20)}Xfbe5a94b5759731wduqc`, [HASH])), 1);
  // The mock origin fused between letters: a hit, FAIL, also beside a real asset hash.
  assert.equal(run(plant(`abchttp://127.0.0.1:8137xyz${HASH}`, [HASH])), 1);
  assert.ok(lines.some((l) => /hit: .*127\.0\.0\.1:8137/.test(l)));
  // The bare port fused between letters: no pattern hit, but it is an unexplained 8137, FAIL.
  assert.equal(run(plant("portis8137here", [HASH])), 1);
  // An export with no bundle is a failure, never a pass.
  const empty = mkdtempSync(join(tmpdir(), "gas-hbc-"));
  assert.equal(run(empty), 1);
  // assetHashes reads only hash-named assets from metadata.json and survives a missing file.
  assert.deepEqual(assetHashes(join(tmpdir(), "gas-no-such-export")), []);
});

test("npm run release:check runs the release export check as its own step and keeps both exit codes", () => {
  const pkg = JSON.parse(fileText("package.json")) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts["release:mock-check"], "tsx scripts/release-mock-check.ts");
  assert.equal(pkg.scripts["release:check"], "tsx scripts/release-check.ts");
  const check = fileText("scripts/release-check.ts");
  assert.match(check, /const mockCode = runReleaseMockCheck\(\);/);
  assert.match(check, /process\.exitCode = mockCode \|\| reviewCode \? 1 : 0;/);
  assert.ok(check.indexOf("runReleaseMockCheck()") < check.indexOf("releaseBlockers("), "before the review report");
  const script = fileText("scripts/release-mock-check.ts");
  assert.match(script, /\["expo", "export", "--platform", "ios", "--no-bytecode", "--clear", "--output-dir", out\]/);
  assert.match(script, /EXPO_PUBLIC_ACGME_MOCK_ORIGIN: MOCK_ORIGIN/);
  assert.match(script, /export const MOCK_ORIGIN = "http:\/\/127\.0\.0\.1:8137";/);
  assert.match(script, /Mock ACGME origin in release bundle: PASS/);
  assert.match(script, /Mock ACGME origin in release bundle: FAIL/);
  assert.doesNotMatch(script, /"--dev"/, "the export is a production one");
});
