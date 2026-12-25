/**
 * S-165 (D-106, threat-model row T21): a store build never carries the mock ACGME origin, even when the variable is set
 * on the machine that builds it.
 *
 * Runs a production iOS export (`expo export` bundles with __DEV__ false) with EXPO_PUBLIC_ACGME_MOCK_ORIGIN set to
 * the mock's origin, then searches every exported file's name and contents for the origin and its port. Prints
 * `Mock ACGME origin in release bundle: PASS` or `FAIL` with each hit, and exits 1 on a hit or a failed export.
 *
 *   npm run release:mock-check        (also the first step of npm run release:check)
 *
 * The port is matched as a whole number: asset file names are content hashes, and a hash can hold the digits 8137
 * (one asset's does), as can an icon code (988137), and neither is the origin. Every raw "8137" is still printed with
 * its context and kind, and one that is neither in a content hash nor in a longer number fails the run.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

export const MOCK_ORIGIN = "http://127.0.0.1:8137";

/** What counts as the mock origin in a bundle: the host and port together, or the port as a whole number. */
export const HIT_PATTERNS: RegExp[] = [/127\.0\.0\.1:8137/g, /localhost:8137/gi, /(?<![0-9A-Za-z])8137(?![0-9A-Za-z])/g];

function filesUnder(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...filesUnder(p));
    else out.push(p);
  }
  return out;
}

function hitsIn(text: string): string[] {
  const found: string[] = [];
  for (const re of HIT_PATTERNS) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      const i = m.index ?? 0;
      found.push(JSON.stringify(text.slice(Math.max(0, i - 30), i + m[0].length + 30)));
    }
  }
  return found;
}

/** Every hit in the folder, as "path: context" for contents and "path (name)" for a file name. */
export function mockOriginHits(dir: string): string[] {
  const hits: string[] = [];
  for (const file of filesUnder(dir)) {
    const rel = relative(dir, file);
    if (hitsIn(rel).length) hits.push(`${rel} (name)`);
    for (const h of hitsIn(readFileSync(file, "latin1"))) hits.push(`${rel}: ${h}`);
  }
  return hits;
}

export type PortOccurrence = {
  /** The file, with " (name)" when the digits are in its path. */
  where: string;
  /** Up to 30 characters either side, JSON-quoted. */
  context: string;
  /** "content hash": inside a hex token of 32 or more characters (an asset or bundle hash); "longer number": inside a
   * run of digits longer than four (an icon code such as 988137); "unexplained": anything else, the port included. */
  kind: "content hash" | "longer number" | "unexplained";
};

/** The letters-and-digits token around text[i, i + len). */
function tokenAround(text: string, i: number, len: number): string {
  let a = i;
  let b = i + len;
  while (a > 0 && /[0-9A-Za-z]/.test(text[a - 1])) a--;
  while (b < text.length && /[0-9A-Za-z]/.test(text[b])) b++;
  return text.slice(a, b);
}

export function classifyPort(text: string, i: number, known: readonly string[] = []): PortOccurrence["kind"] {
  const token = tokenAround(text, i, 4);
  if (token.length >= 32 && /^[0-9a-f]+$/i.test(token)) return "content hash";
  // Hermes bytecode packs its strings with no separator, so an asset's hash sits fused between other strings there and
  // is no longer a token of its own. It is still that hash when the export's own asset list names it and the whole
  // hash lies over these digits.
  for (const hash of known)
    for (let k = hash.indexOf("8137"); k >= 0; k = hash.indexOf("8137", k + 1))
      if (i - k >= 0 && text.startsWith(hash, i - k)) return "content hash";
  if (token.length > 4 && /^[0-9]+$/.test(token)) return "longer number";
  return "unexplained";
}

function occurrencesIn(text: string, where: string, known: readonly string[]): PortOccurrence[] {
  const out: PortOccurrence[] = [];
  for (let i = text.indexOf("8137"); i >= 0; i = text.indexOf("8137", i + 1))
    out.push({ where, context: JSON.stringify(text.slice(Math.max(0, i - 30), i + 34)), kind: classifyPort(text, i, known) });
  return out;
}

/** The content hashes an export names as its own asset files (metadata.json: fileMetadata.<platform>.assets[].path). */
export function assetHashes(dir: string): string[] {
  try {
    const meta = JSON.parse(readFileSync(join(dir, "metadata.json"), "utf8")) as {
      fileMetadata?: Record<string, { assets?: { path?: string }[] }>;
    };
    const out = new Set<string>();
    for (const platform of Object.values(meta.fileMetadata ?? {}))
      for (const asset of platform.assets ?? []) {
        const name = (asset.path ?? "").split("/").pop() ?? "";
        if (/^[0-9a-f]{32,}$/i.test(name)) out.add(name);
      }
    return [...out];
  } catch {
    return [];
  }
}

/**
 * Every occurrence of the digits 8137 anywhere (names and contents), each with its context and kind, so the PASS line
 * rests on what was shown: the run fails on any "unexplained" one, as well as on a mockOriginHits hit.
 */
export function portOccurrences(dir: string): PortOccurrence[] {
  const out: PortOccurrence[] = [];
  const known = assetHashes(dir);
  for (const file of filesUnder(dir)) {
    const rel = relative(dir, file);
    out.push(...occurrencesIn(rel, `${rel} (name)`, known), ...occurrencesIn(readFileSync(file, "latin1"), rel, known));
  }
  return out;
}

/** Exports, checks and prints; returns the exit code (0 pass, 1 fail). Removes its temporary folder. */
export function runReleaseMockCheck(log: (line: string) => void = console.log): number {
  const root = resolve(__dirname, "..");
  const out = mkdtempSync(join(tmpdir(), "gas-release-mock-"));
  try {
    log(`Release export with EXPO_PUBLIC_ACGME_MOCK_ORIGIN=${MOCK_ORIGIN}: npx expo export --platform ios --no-bytecode --clear --output-dir ${out}`);
    const r = spawnSync(
      "npx",
      ["expo", "export", "--platform", "ios", "--no-bytecode", "--clear", "--output-dir", out],
      {
        cwd: root,
        env: { ...process.env, EXPO_PUBLIC_ACGME_MOCK_ORIGIN: MOCK_ORIGIN, NODE_ENV: "production" },
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
      },
    );
    if (r.status !== 0) {
      log(`${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-20).join("\n"));
      log(`Mock ACGME origin in release bundle: FAIL (the export exited ${r.status ?? r.signal})`);
      return 1;
    }
    return checkExport(out, log);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

/**
 * The search itself, over an export that already exists: `npm run release:mock-check -- --dir <export>` (craft program
 * C0a step 3). scripts/testflight.py update runs it on the very export it then offers for publishing, so the check and
 * the published bundle are the same files. An ASCII string is stored as plain bytes in Hermes bytecode too, so the
 * search holds for a .hbc bundle; the full check above (variable set, no bytecode) stays the proof that a release
 * build folds the mock branch away.
 */
export function checkExport(dir: string, log: (line: string) => void = console.log): number {
  const files = filesUnder(dir);
  const js = files.filter((f) => f.endsWith(".js") || f.endsWith(".hbc"));
  if (!js.length) {
    log("Mock ACGME origin in release bundle: FAIL (the export holds no bundle)");
    return 1;
  }
  const raw = portOccurrences(dir);
  log(`Searched ${files.length} files (${js.length} bundle). Raw "8137" occurrences: ${raw.length}`);
  for (const o of raw) log(`  ${o.kind}: ${o.where}: ${o.context}`);
  const hits = mockOriginHits(dir);
  const unexplained = raw.filter((o) => o.kind === "unexplained");
  if (hits.length || unexplained.length) {
    log(`Mock ACGME origin in release bundle: FAIL (${hits.length} hits, ${unexplained.length} unexplained "8137")`);
    for (const h of hits) log(`  hit: ${h}`);
    return 1;
  }
  log(
    `Mock ACGME origin in release bundle: PASS (no 127.0.0.1:8137, no localhost:8137, no 8137 as a number; ` +
      `all ${raw.length} raw "8137" sit inside a content hash or a longer number, shown above)`,
  );
  return 0;
}

if (require.main === module) {
  // No argument: the full check. "--dir <export>": the search over that export. Anything else is refused, so a
  // mistyped option can never print PASS about a different export.
  const args = process.argv.slice(2);
  if (args.length === 0) process.exitCode = runReleaseMockCheck();
  else if (args.length === 2 && args[0] === "--dir" && args[1]) process.exitCode = checkExport(resolve(args[1]));
  else {
    console.error("usage: tsx scripts/release-mock-check.ts [--dir <an existing export>]");
    process.exitCode = 2;
  }
}
