/**
 * Surface budgets (ops/v3/fable/03-VISION-AND-IA.md §4.4; packet 002): how many controls and words a screen may show
 * above the fold at iPhone SE size (375x667, light, default text), measured on the web export by
 * scripts/review-pack.js --metrics-only (same counting as the Z-02 review pack).
 *
 * A screen is ENFORCED once it is within budget (D-77, S-020): an enforced screen over budget, or not measured, makes
 * the run exit 1. Screens still over budget (the tab roots, D-61) are report-only: printed with their numbers, never
 * failing the run. Add the route to ENFORCED in the commit that brings the screen under budget (the run lists such
 * screens as "within budget, not yet enforced"); never raise a budget to pass, never drop a route from ENFORCED.
 * Needs a browser (Playwright, via review-pack.js), so it is not part of `npm run check`; it runs with the browser
 * audits in ops/HANDOFF.md "Starting checks".
 *
 * Run from the repo root after `cd expo && npx expo export --platform web`:
 *   node scripts/surface-budget.js expo/dist [--json out.json]
 *   node scripts/surface-budget.js --from metrics.json        (a JSON already written by review-pack.js --json)
 *   node scripts/surface-budget.js expo/dist --ax5 [--json out.json]
 *
 * --ax5 (U5.1; 04 §8, item 4) measures the largest accessibility text instead, at iPhone SE and Pro Max
 * (scripts/screen-measures.js): it prints the first content, the first control and the main action against the fold and
 * the words broken inside themselves. It exits 1 when Today, Plan, Log, Library or the case page has no main action
 * whole above the fold; when any measured screen (but those in DOSES_AX5) breaks a word in view; when any breaks a
 * dose unit inside "mcg", "kg" or "min" anywhere; when any, or a setup page in NUMBER_SCREENS (S-335, S-340; In-depth, at
 * NUMBER_SIZES; its units are read too), cuts a number inside itself or parts it from its comparison sign; or when a refused save on
 * the detailed log form leaves the form, its reason or Save out of reach on an iPhone SE. Other words broken further down are counted, not failed.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { ax5Table } = require("./screen-measures");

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
// Screens within budget and enforced (D-77). Capture includes all four entry routes. Measured run 140, 375x667:
// every other budgeted screen was over (tab roots, case page, three library pages). S-135: the set-up page
// /library/setup-lap-chole now measures within its budget (6 of 6 controls: at the limit) and joins; the tab roots,
// the case page and the other two library pages stay report-only. The set only grows.
const ENFORCED = new Set([
  "/capture",
  "/case/new",
  "/board",
  "/paste-plan",
  "/pre-chart",
  "/library/setup-lap-chole",
]);
// S-046a: screens measured and printed with no budget, because no packet sets one (packet 029 asks only that
// /my-checklists be measured before and after). {mine} is the synthetic list in scripts/synthetic-lists.js.
const REPORTED = ["/my-checklists", "/my-checklists/{mine}"];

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
  for (const route of REPORTED) {
    const m = metrics[route];
    rows.push(
      m
        ? { route, controls: m.controlsAboveFold, words: m.wordsAboveFold, primary: m.primaryAboveFold, over: [], enforced: false, noBudget: true }
        : { route, missing: true, enforced: false, noBudget: true },
    );
  }
  return rows;
}

// D-77: budgeted screens measured within budget that are not yet in ENFORCED; each should be added.
function notYetEnforced(rows) {
  return rows.filter((r) => !r.noBudget && !r.missing && !r.enforced && r.over.length === 0).map((r) => r.route);
}

function main() {
  const args = process.argv.slice(2);
  const opt = (k) => {
    const i = args.indexOf(`--${k}`);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const ax5 = args.includes("--ax5");
  let file = opt("from");
  if (!file) {
    const dist = args[0];
    if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
      console.error("usage: node scripts/surface-budget.js expo/dist [--ax5] [--json out.json] | --from metrics.json");
      process.exit(2);
    }
    file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "gas-budget-")), "metrics.json");
    const run = spawnSync(
      process.execPath,
      [path.join(__dirname, "review-pack.js"), dist, ax5 ? "--ax5" : "--metrics-only", "--json", file],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
    if (run.status !== 0 || !fs.existsSync(file)) {
      console.error(`review-pack.js ${ax5 ? "--ax5" : "--metrics-only"} failed`);
      process.exit(2);
    }
  }
  const read = JSON.parse(fs.readFileSync(file, "utf8"));
  if (ax5) {
    if (!read.ax5?.length) {
      console.error("no --ax5 rows in the JSON");
      process.exit(2);
    }
    console.log(ax5Table(read.ax5));
    if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify(read.ax5, null, 2));
    process.exit(read.ax5.some((r) => r.fail.length) ? 1 : 0);
  }
  const { metrics } = read;
  const rows = check(metrics);
  console.log("Surface budgets at 375x667, light (controls and words above the fold)");
  for (const r of rows) {
    const tag = r.missing ? "not measured" : r.noBudget ? "no budget set" : r.over.length ? "OVER " + r.over.join(", ") : "within budget";
    const nums = r.missing
      ? ""
      : r.noBudget
        ? `controls ${r.controls} words ${r.words} primary ${r.primary ?? "?"}`
        : `controls ${r.controls}/${r.maxControls} words ${r.words}/${r.maxWords} primary ${r.primary ?? "?"}/1`;
    console.log(`${r.enforced ? "enforced" : "report  "} ${r.route.padEnd(30)} ${nums.padEnd(46)} ${tag}`);
  }
  const budgeted = rows.filter((r) => !r.noBudget);
  const over = budgeted.filter((r) => !r.missing && r.over.length);
  const failed = budgeted.filter((r) => r.enforced && (r.missing || r.over.length));
  console.log(
    `${budgeted.length} screens: ${budgeted.length - over.length - budgeted.filter((r) => r.missing).length} within budget, ` +
      `${over.length} over, ${failed.length} enforced failures; ${rows.length - budgeted.length} reported with no budget`,
  );
  const join = notYetEnforced(rows);
  console.log(
    `Exit code counts enforced screens only (${budgeted.filter((r) => r.enforced).length} enforced); ` +
      `${over.filter((r) => !r.enforced).length} over budget are report-only` +
      (join.length ? `; within budget, not yet enforced (add to ENFORCED): ${join.join(", ")}` : ""),
  );
  const out = opt("json");
  if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 2));
  process.exit(failed.length ? 1 : 0);
}

module.exports = { BUDGETS, ENFORCED, REPORTED, check, notYetEnforced };
if (require.main === module) main();
