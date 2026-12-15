/**
 * S-046a: one synthetic list the resident owns, plus one version of it, so the audits can measure /my-checklists with
 * content and /my-checklists/<id> at all (a clean phone has no list to open). Made-up text only; no patient facts.
 *
 *   const { MY_LIST_ID, myListSeed } = require("./synthetic-lists");
 *   await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, myListSeed());
 *
 * Used by scripts/review-pack.js (and so scripts/surface-budget.js), and by scripts/a11y-audit.js and
 * scripts/contrast-audit.js when SEED_LISTS=1 is set.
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

module.exports = { MY_LIST_ID, KEY, myLists, myListSeed };
