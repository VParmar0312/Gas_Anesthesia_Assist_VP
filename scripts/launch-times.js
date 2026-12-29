#!/usr/bin/env node
// C3.1 (T-C3.1, spike S1's re-measurement): cold launches of Gas on a booted simulator, read from Gas's own launch readout
// (expo/services/launchReadout.ts). Each round stops Gas, starts it, waits until the readout has
// kept the launch (it writes 5 s after the first frame), and reads it from the app's storage. Prints each launch and the
// medians per bundle, motion engine and lock state, which are never mixed.
//
// The build must be a Release build whose profile (extra.buildProfile, app.config.ts) is simulator, development, preview or
// testflight (content/flags.ts flagSwitchesShown), with the GasSystem module. To compare engines, build it twice, once
// with GAS_MOTION_ENGINE=legacy and once with GAS_MOTION_ENGINE=reanimated, and alternate them: install one, run this,
// install the other, run this, and again. An install over the other keeps the storage, so the last run shows both.
// Leave the app lock in one state for all of them.
//
// Usage: node scripts/launch-times.js <simulator udid> <bundle id> [rounds, default 10; at most 10 are kept of each kind]
//        node scripts/launch-times.js <simulator udid> <bundle id> 0     (reads what is kept, starts nothing)
// It stops and starts only the app named, only on the simulator named.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { createHash } = require("crypto");

const [udid, app, roundsText = "10"] = process.argv.slice(2);
const rounds = Number(roundsText);
if (!udid || !app || !Number.isInteger(rounds) || rounds < 0) {
  console.error("usage: node scripts/launch-times.js <simulator udid> <bundle id> [rounds]");
  process.exit(2);
}
const simctl = (...args) => execFileSync("xcrun", ["simctl", ...args], { encoding: "utf8" }).trim();
const KEY = "gas:launches:v1";
/** AsyncStorage on iOS: a manifest, and a file named by the key's MD5 for a value over 1024 characters. */
function kept() {
  const home = path.join(simctl("get_app_container", udid, app, "data"), "Library", "Application Support", app, "RCTAsyncLocalStorage_V1");
  const manifest = path.join(home, "manifest.json");
  if (!fs.existsSync(manifest)) return [];
  const all = JSON.parse(fs.readFileSync(manifest, "utf8"));
  if (!(KEY in all)) return [];
  return JSON.parse(all[KEY] ?? fs.readFileSync(path.join(home, createHash("md5").update(KEY).digest("hex")), "utf8"));
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const median = (values) => {
  const known = values.filter((v) => typeof v === "number").sort((a, b) => a - b);
  const mid = known.length >> 1;
  return !known.length ? "not measured" : known.length % 2 ? known[mid] : (known[mid - 1] + known[mid]) / 2;
};

async function main() {
  for (let i = 1; i <= rounds; i++) {
    const before = kept()[0]?.at;
    try {
      simctl("terminate", udid, app);
    } catch {
      // It was not running.
    }
    await sleep(2000);
    simctl("launch", udid, app);
    let launch;
    for (let s = 0; s < 30 && !launch; s++) {
      await sleep(1000);
      const newest = kept()[0];
      if (newest && newest.at !== before) launch = newest;
    }
    if (!launch) {
      console.error(`launch ${i}: nothing was kept within 30 s. Is Today the first page, and is this a tester build with GasSystem?`);
      process.exit(1);
    }
    console.log(`${i}\t${launch.engine}\t${launch.locked ? "locked" : "unlocked"}\tlayout ${launch.layoutMs} ms\tfirst frame ${launch.frameMs} ms\t${launch.memoryMB} MB`);
  }
  const kinds = new Map();
  for (const l of kept()) {
    const kind = `${l.bundle} | ${l.engine} | ${l.locked ? "locked" : "unlocked"}`;
    kinds.set(kind, [...(kinds.get(kind) ?? []), l]);
  }
  console.log("\nmedians (bundle | engine | lock)");
  for (const [kind, of] of kinds)
    console.log(`${kind}: ${of.length} launches, layout ${median(of.map((l) => l.layoutMs))} ms, first frame ${median(of.map((l) => l.frameMs))} ms, memory ${median(of.map((l) => l.memoryMB))} MB`);
}
main();
