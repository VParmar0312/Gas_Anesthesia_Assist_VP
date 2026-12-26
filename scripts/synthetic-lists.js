/**
 * S-046a: one synthetic list the resident owns, plus one version of it, so the audits can measure /my-checklists with
 * content and /my-checklists/<id> at all (a clean phone has no list to open). Made-up text only; no patient facts.
 *
 *   const { MY_LIST_ID, myListSeed } = require("./synthetic-lists");
 *   await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, myListSeed());
 *
 * Used by scripts/review-pack.js (and so scripts/surface-budget.js), and by scripts/a11y-audit.js and
 * scripts/contrast-audit.js when SEED_LISTS=1 is set.
 *
 * U1.2 (S-072): sceneSeed("demo" | "v1" | "empty") returns a whole synthetic scene (expo/content/devScenes.ts) the same way, for
 * scripts/screenshots.js --scene. It runs expo/scripts/dev-scene.ts with the app's own tsx, only when called.
 */
const MY_LIST_ID = "my-audit-1";
const KEY = "gas:my-checklists:v1";
const at = "2026-12-14T12:00:00.000Z";

function myLists() {
  const phases = [
    { phase: "Before", items: [{ text: "Suction on and tested", done: true }, { text: "Warmer on", done: false }, { text: "Video laryngoscope in the room", done: false }] },
    { phase: "Induction", items: [{ text: "Preoxygenate", done: false }, { text: "OGT after intubation", done: false }] },
    { phase: "Emergence", items: [{ text: "PONV plan given", done: false }], collapsed: true },
  ];
  return [
    { id: MY_LIST_ID, title: "Synthetic lap list", phases, updatedAt: at },
    {
      id: `${MY_LIST_ID}-a`,
      title: "Synthetic lap list",
      versionOf: MY_LIST_ID,
      attending: "Attending A",
      phases: phases.map((p) => ({ ...p, items: p.items.map((i) => ({ ...i, done: false })) })),
      updatedAt: at,
    },
  ];
}

/** localStorage keys and values to set before the app starts. */
const myListSeed = () => ({ [KEY]: JSON.stringify({ version: 1, data: myLists() }) });

/** S-347: the same for two case records (ADR-007), of which the first cannot be read. */
function unreadCaseSeed() {
  const { KEYS } = require("./case-storage");
  const row = {
    kind: "procedure", caseId: "G-AUDT2", date: "2026-12-01", yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR",
    attending: "Attending A", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None", difficultAirway: "None",
    airwayTechniques: [], vascularAccess: [], monitoring: [], procedure: "Synthetic hernia repair",
  };
  return {
    [KEYS.marker]: JSON.stringify({ version: 1, state: "done" }),
    [`${KEYS.record}000001`]: "{not json",
    [`${KEYS.record}000002`]: JSON.stringify({ version: 1, log: { at: 1, value: row } }).padEnd(1200, " "),
  };
}

/** localStorage keys and values for a synthetic scene (today's local date unless `today` is given as YYYY-MM-DD). */
function sceneSeed(name, today) {
  const { execFileSync } = require("child_process");
  const path = require("path");
  const expo = path.join(__dirname, "..", "expo");
  const out = execFileSync(
    path.join(expo, "node_modules", ".bin", "tsx"),
    [path.join("scripts", "dev-scene.ts"), name, ...(today ? [today] : [])],
    { cwd: expo, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  return JSON.parse(out);
}

module.exports = { MY_LIST_ID, KEY, myLists, myListSeed, unreadCaseSeed, sceneSeed };
