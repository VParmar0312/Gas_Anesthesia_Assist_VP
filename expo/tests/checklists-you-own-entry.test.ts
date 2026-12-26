/**
 * S-046a (packet 029 §1): My checklists is one entry everywhere a checklist is chosen: Plan's top row, the case page's
 * "Use one of mine" and Library setup pages' "Make it mine". Also the audits that measure /my-checklists. Synthetic
 * data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { join } from "node:path";
import { textOf, whereIs } from "./helpers/source";
import { isMyChecklists } from "../content/myChecklists";
import { findIdentifiers } from "../utils/deidentify";

const read = (...p: string[]) => textOf(join(...p));
const flat = (s: string) => s.replace(/\s+/g, " ");
const req = createRequire(__filename);

// U4.1 (S-085, spec 3): the board manager folds into one list under the plans, so My checklists moves from Plan's top
// row into that list, next to Tonight's board, below the plans (was: a row of two unfilled buttons above <Private>).
test("S-046a Plan: My checklists is one row in Plan's list beside Tonight's board, below the plans", () => {
  const plan = flat(read(whereIs('title="My checklists"', "plan")[0]));
  const group = plan.match(
    /<RowGroup> <Row title="Tonight's board" onPress=\{\(\) => router\.push\(\{ pathname: "\/capture", params: \{ mode: "board" \} \}\)\} \/> <Row title="Paste a plan" onPress=\{\(\) => router\.push\(\{ pathname: "\/capture", params: \{ mode: "plan" \} \}\)\} \/> <Row title="My checklists" onPress=\{\(\) => router\.push\("\/my-checklists"\)\} \/>/,
  );
  // Rows of one list, not filled buttons: Start a case stays Plan's one focal element (U1.6b rule 1).
  assert.ok(group, "one list: the board, a pasted plan, then My checklists");
  assert.equal(
    flat(read("plan")).match(/title="My checklists"/g)?.length,
    1,
    "one entry, not two",
  );
  assert.doesNotMatch(plan, /<Button title="My checklists"/);
  assert.ok(
    plan.indexOf('title="My checklists"') > plan.indexOf("</Private>"),
    "below the plans",
  );
  // Room preparation (was Room setup; U4.1 fix: named as its screen is, so it shares no word with Find a procedure) keeps
  // its place and hint below the plans.
  assert.ok(plan.indexOf('title="Room preparation"') > plan.indexOf("</Private>"));
  assert.match(plan, /title="Room preparation" hint="The preparation session checklist, saved on this phone\."/);
});

test("S-046a case page: Use one of mine shows even with no list, and then opens My checklists", () => {
  const page = flat(read("case"));
  assert.match(
    page,
    /<Button subtle title=\{picking \? "Hide my checklists" : "Use one of mine"\} expanded=\{picking\} onPress=\{\(\) => setPicking\(\(p\) => !p\)\} \/>/,
  );
  assert.doesNotMatch(page, /Add one of my checklists/);
  assert.doesNotMatch(
    page,
    /\{lists\.length \? \( <Button subtle title=\{picking/,
    "not hidden when the resident has no list yet",
  );
  assert.match(
    page,
    // C2.4 (T-C2.4), table procedure: was `<Txt muted role="body">`; the same words are the empty state's section form now.
    /\{picking && !lists\.length \? \( <> <EmptyState section>No checklists of your own yet\.<\/EmptyState> <Button subtle title="Open My checklists" onPress=\{\(\) => router\.push\("\/my-checklists"\)\} \/>/,
  );
  // With lists, each one is offered once, in the version that fits this case (S-047).
  assert.match(page, /\{picking && \/\/[^\n]*roots\(lists\)\.map/);
});

test("S-046a Library setup pages: Make it mine copies the setup and opens the copy", () => {
  const view = flat(read("features", "CaseChecklist.tsx"));
  assert.match(
    view,
    /<AsyncButton title="Make it mine" action=\{async \(\) => \{ const id = `my-\$\{Date\.now\(\)\}`; await myChecklistStore\.update\(\(v\) => \[ fromCaseChecklist\(list, title, id, new Date\(\)\), \.\.\.v, \]\); router\.push\(`\/my-checklists\/\$\{id\}`\); \}\} \/>/,
  );
  assert.doesNotMatch(view, /title="Copy to my checklists"/);
  // The empty My checklists page names the same button.
  assert.match(read("app", "my-checklists", "index.tsx"), /tap “Make it mine”/);
  // The setup page still draws this view.
  assert.match(read("entry"), /<CaseChecklistView/);
});

test("S-046a audits: the synthetic list is a valid saved list with no identifiers", () => {
  const { KEY, MY_LIST_ID, myLists, myListSeed } = req(
    "../../scripts/synthetic-lists.js",
  ) as {
    KEY: string;
    MY_LIST_ID: string;
    myLists: () => unknown[];
    myListSeed: () => Record<string, string>;
  };
  assert.equal(KEY, "gas:my-checklists:v1");
  const lists = myLists();
  assert.ok(isMyChecklists(lists));
  const stored = JSON.parse(myListSeed()[KEY]);
  assert.equal(stored.version, 1);
  assert.deepEqual(stored.data, lists);
  const [main, version] = lists as {
    id: string;
    versionOf?: string;
    title: string;
    phases: { phase: string; items: { text: string }[] }[];
  }[];
  assert.equal(main.id, MY_LIST_ID);
  assert.equal(
    version.versionOf,
    MY_LIST_ID,
    "a version, so the Versions view has content",
  );
  for (const l of lists as (typeof main)[])
    for (const t of [
      l.title,
      ...l.phases.flatMap((p) => [p.phase, ...p.items.map((i) => i.text)]),
    ])
      assert.deepEqual(findIdentifiers(t, []), [], t);
});

test("S-046a surface budget: /my-checklists and a saved list are measured and reported, with no budget invented", () => {
  const { BUDGETS, ENFORCED, REPORTED, check } = req(
    "../../scripts/surface-budget.js",
  ) as {
    BUDGETS: Record<string, [number, number]>;
    ENFORCED: Set<string>;
    REPORTED: string[];
    check: (
      m: Record<
        string,
        {
          controlsAboveFold: number;
          wordsAboveFold: number;
          primaryAboveFold?: number;
        }
      >,
    ) => {
      route: string;
      controls?: number;
      words?: number;
      missing?: boolean;
      over: string[];
      enforced: boolean;
      noBudget?: boolean;
    }[];
  };
  assert.deepEqual(REPORTED, ["/my-checklists", "/my-checklists/{mine}"]);
  for (const r of REPORTED) {
    assert.equal(BUDGETS[r], undefined, `${r}: packet 029 sets no budget`);
    assert.ok(!ENFORCED.has(r), r);
  }
  const rows = check({
    "/my-checklists": {
      controlsAboveFold: 5,
      wordsAboveFold: 94,
      primaryAboveFold: 1,
    },
  });
  const by = Object.fromEntries(rows.map((r) => [r.route, r]));
  assert.equal(by["/my-checklists"].controls, 5);
  assert.equal(by["/my-checklists"].words, 94);
  assert.deepEqual(by["/my-checklists"].over, []);
  assert.equal(by["/my-checklists"].noBudget, true);
  assert.equal(by["/my-checklists/{mine}"].missing, true);
  // The review pack opens the synthetic list so the budget run has numbers for it.
  const pack = read("..", "scripts", "review-pack.js");
  assert.match(pack, /"\/my-checklists", "\/my-checklists\/\{mine\}"/);
  assert.match(pack, /Object\.assign\(seed, myListSeed\(\)\);/);
  assert.match(pack, /\.replace\("\{mine\}", MY_LIST_ID\)/);
  // The a11y and contrast audits can store the same list first.
  for (const f of ["a11y-audit.js", "contrast-audit.js"])
    assert.match(read("..", "scripts", f), /process\.env\.SEED_LISTS/, f);
});
