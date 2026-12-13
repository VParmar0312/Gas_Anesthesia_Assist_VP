/**
 * Surface budgets (ops/v3/fable/03-VISION-AND-IA.md §4.4; packet 002): how many controls and words a screen may show
 * above the fold at iPhone SE size (375x667, light, default text), measured on the web export by
 * scripts/review-pack.js --metrics-only (same counting as the Z-02 review pack).
 *
 * A screen is ENFORCED once its redesign packet has landed; until then it is reported, and the run still exits 0.
 * Add the route to ENFORCED in the commit that brings the screen under budget; never raise a budget to pass.
 *
 * Run from the repo root after `cd expo && npx expo export --platform web`:
 *   node scripts/surface-budget.js expo/dist [--json out.json]
 *   node scripts/surface-budget.js --from metrics.json        (a JSON already written by review-pack.js --json)
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

// route: [max controls above the fold, max words above the fold]
const BUDGETS = {
  "/today": [7, 40],
  "/plan": [7, 40],
  "/case/{id}": [7, 40],
  "/or": [10, 30],
  "/log": [7, 40],
  "/library": [8, 30],
  "/library/drug-1": [6, 60],
  "/library/setup-lap-chole": [6, 60],
  "/library/block-interscalene": [6, 60],
  "/capture": [9, 30],
  "/case/new": [9, 30],
  "/paste-plan": [9, 30],
  "/pre-chart": [9, 30],
  "/board": [9, 30],
};
// Screens whose packet has landed. Capture includes all four entry routes.
const ENFORCED = new Set(["/capture", "/case/new", "/board", "/paste-plan", "/pre-chart"]);

function check(metrics) {
  const rows = [];
  for (const [route, [maxControls, maxWords]] of Object.entries(BUDGETS)) {
    const m = metrics[route];
    if (!m) {
      rows.push({ route, missing: true, enforced: ENFORCED.has(route) });
      continue;
    }
    const over = [];
    if (m.controlsAboveFold > maxControls) over.push(`controls ${m.controlsAboveFold} > ${maxControls}`);
    if (m.wordsAboveFold > maxWords) over.push(`words ${m.wordsAboveFold} > ${maxWords}`);
    // One primary action per screen (04 §1): more than one filled action button in view is over budget.
    if (m.primaryAboveFold > 1) over.push(`primary buttons ${m.primaryAboveFold} > 1`);
    rows.push({
      route,
      controls: m.controlsAboveFold,
      maxControls,
      words: m.wordsAboveFold,
      maxWords,
      primary: m.primaryAboveFold,
      over,
      enforced: ENFORCED.has(route),
    });
  }
  return rows;
}

function main() {
  const args = process.argv.slice(2);
  const opt = (k) => {
    const i = args.indexOf(`--${k}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  let file = opt("from");
  if (!file) {
    const dist = args[0];
    if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
      console.error("usage: node scripts/surface-budget.js expo/dist [--json out.json] | --from metrics.json");
      process.exit(2);
    }
    file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "gas-budget-")), "metrics.json");
    const run = spawnSync(
      process.execPath,
      [path.join(__dirname, "review-pack.js"), dist, "--metrics-only", "--json", file],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
    if (run.status !== 0 || !fs.existsSync(file)) {
      console.error("review-pack.js --metrics-only failed");
      process.exit(2);
    }
  }
  const { metrics } = JSON.parse(fs.readFileSync(file, "utf8"));
  const rows = check(metrics);
  console.log("Surface budgets at 375x667, light (controls and words above the fold)");
  for (const r of rows) {
    const tag = r.missing ? "not measured" : r.over.length ? "OVER " + r.over.join(", ") : "within budget";
    const nums = r.missing ? "" : `controls ${r.controls}/${r.maxControls} words ${r.words}/${r.maxWords} primary ${r.primary ?? "?"}/1`;
    console.log(`${r.enforced ? "enforced" : "report  "} ${r.route.padEnd(30)} ${nums.padEnd(46)} ${tag}`);
  }
  const over = rows.filter((r) => !r.missing && r.over.length);
  const failed = rows.filter((r) => r.enforced && (r.missing || r.over.length));
  console.log(
    `${rows.length} screens: ${rows.length - over.length - rows.filter((r) => r.missing).length} within budget, ` +
      `${over.length} over, ${failed.length} enforced failures`,
  );
  const out = opt("json");
  if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 2));
  process.exit(failed.length ? 1 : 0);
}

module.exports = { BUDGETS, ENFORCED, check };
if (require.main === module) main();
