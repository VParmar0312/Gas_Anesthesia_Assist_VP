/**
 * U4.1 (S-085): the Plan tab's list of planned cases (features/plan/planModel.ts) and the screen's links. Synthetic
 * data only: procedures typed as a resident would, no identifier.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { cardWhen, hasPlans, hasRemovable, planSections } from "../features/plan/planModel";
import { createUndoDelete } from "../features/case/undoDelete";
import { startFromText, toggleCaseItem, type GasCase } from "../content/caseWorkspace";
import { checklistFor } from "../content/caseChecklists";
import { checklistsForLabel } from "../content/boardChecklists";
import { legacyRoute } from "../content/routes";
import { fileText, ROOT } from "./helpers/source";

const now = new Date("2026-12-07T18:00:00Z");
const today = "2026-12-07";
const mk = (text: string, date: string, id: string) =>
  startFromText(
    text,
    date,
    { yearInProgram: 1, site: "Main OR" },
    [],
    id,
    now,
    checklistFor,
    (s) => s,
    (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
const asSample = (c: GasCase): GasCase => ({ ...c, draft: { ...c.draft, sample: true } });

test("U4.1: Plan lists each day's planned cases in planGroups order, as case cards, and never the welcome sample", () => {
  const a = toggleCaseItem(mk("lap chole", "2026-12-08", "a"), 0, now);
  const b = mk("repeat C-section", today, "b");
  const later = mk("lap chole", "2026-12-20", "c");
  const sample = asSample(mk("lap chole", "2026-12-08", "sample"));
  const sections = planSections([a, sample, later, b], today);
  assert.deepEqual(
    sections.map((s) => [s.day, s.cards.map((c) => c.id)]),
    [
      ["Today", ["b"]],
      ["Tomorrow", ["a"]],
      ["Later", ["c"]],
    ],
  );
  const card = sections[1].cards[0];
  assert.equal(card.title, "lap chole", "the procedure as the case holds it");
  assert.equal(card.when, "Tue 8 Dec");
  assert.equal(card.href, "/case/a");
  assert.equal(card.done, 1);
  assert.ok(card.total > 1, String(card.total));
  assert.equal(card.stage, "preparing", "a line is ticked");
  assert.equal(sections[0].cards[0].stage, "room", "today's case");
  assert.equal(sections[2].cards[0].stage, "planned", "nothing ticked yet");
  // The sample alone is no plan: the empty state shows, not a sample card.
  assert.deepEqual(planSections([sample], today), []);
  assert.equal(hasPlans(planSections([sample], today)), false);
});

test("U4.1: Remove on Plan waits out the Undo window; Undo shows the same card again, exactly", async () => {
  const cases = [mk("lap chole", "2026-12-08", "a"), mk("knee arthroscopy", "2026-12-08", "b")];
  let store = cases;
  const timers: (() => void)[] = [];
  const deletes = createUndoDelete({
    setTimer: (fn) => {
      timers.push(fn);
      return () => timers.splice(timers.indexOf(fn), 1);
    },
    locked: () => false,
    onBackground: () => () => {},
  });
  const before = planSections(store, today, deletes.isPending);
  assert.equal(
    deletes.start("a", () => {
      store = store.filter((c) => c.id !== "a");
    }),
    true,
  );
  // In the window: the card is gone and its toast holds its place; nothing is written.
  const during = planSections(store, today, deletes.isPending);
  assert.deepEqual(
    during.map((s) => [s.day, s.cards.map((c) => c.id), s.waiting]),
    [["Tomorrow", ["b"], [{ id: "a", when: "Tue 8 Dec", removable: true }]]],
  );
  assert.equal(store, cases, "nothing is written during the window");
  // Undo: the list is the one before, deep-equal, card for card.
  assert.equal(deletes.undo("a"), true);
  assert.deepEqual(planSections(store, today, deletes.isPending), before);
  // Delete again and let the window end: the case is gone from the store and from the list.
  deletes.start("a", () => {
    store = store.filter((c) => c.id !== "a");
  });
  timers.splice(0).forEach((fn) => fn());
  for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  assert.deepEqual(
    store.map((c) => c.id),
    ["b"],
  );
  assert.deepEqual(
    planSections(store, today, deletes.isPending).map((s) => [s.day, s.cards.map((c) => c.id), s.waiting]),
    [["Tomorrow", ["b"], []]],
  );
});

test("U4.1 fix: a logged or filed case on Plan offers no Remove: one swipe must never delete its whole record", () => {
  const plan = mk("lap chole", "2026-12-08", "plan");
  const logged: GasCase = { ...mk("knee arthroscopy", "2026-12-06", "logged"), loggedAt: "2026-12-06T20:00:00Z" };
  const filed: GasCase = { ...mk("repeat C-section", "2026-12-05", "filed"), filedAt: "2026-12-05T20:00:00Z" };
  const sections = planSections([plan, logged, filed], today);
  assert.deepEqual(
    sections.map((s) => [s.day, s.cards.map((c) => [c.id, c.removable])]),
    [
      ["Tomorrow", [["plan", true]]],
      [
        "Logged",
        [
          ["logged", false],
          ["filed", false],
        ],
      ],
    ],
  );
  // With only logged or filed cases there is nothing to remove, so Edit plans does not show.
  assert.equal(hasRemovable(planSections([logged, filed], today)), false);
  assert.equal(hasRemovable(sections), true);
  // A logged case the case page is deleting keeps that page's words, never "Plan for ... removed.".
  assert.deepEqual(
    planSections([logged], today, (id) => id === "logged").map((s) => s.waiting),
    [[{ id: "logged", when: "Sun 6 Dec", removable: false }]],
  );
  // The screen gives a card that is not removable no swipe and no Remove button, and its remove() refuses one.
  const src = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  const plain = src.indexOf("if (!c.removable) return <View key={c.id}>{card}</View>;");
  assert.ok(plain > 0, "a card that is not removable is drawn without SwipeRow");
  assert.ok(plain < src.indexOf('<SwipeRow key={c.id} radius={22} left={{ label: "Remove"'));
  assert.match(src, /const remove = \(c: PlanCard\) => \{ \/\/ [^\n]*? if \(!c\.removable\) return;/);
  // C2.7 (T-C2.7), table procedure: was one expression; the sections are kept, so the screen also knows an empty Plan.
  assert.match(src, /const planned = planSections\(cases, today, caseDeletes\.isPending\); const anyPlan = loaded && hasRemovable\(planned\);/);
});

test("S-220: Edit plans / Done goes while the only plan waits out its Undo, and is back on Undo", () => {
  const cases = [
    mk("lap chole", "2026-12-08", "a"),
    { ...mk("knee arthroscopy", "2026-12-06", "logged"), loggedAt: "2026-12-06T20:00:00Z" },
  ];
  const deletes = createUndoDelete({ setTimer: () => () => {}, locked: () => false, onBackground: () => () => {} });
  const shown = () => hasRemovable(planSections(cases, today, deletes.isPending));
  assert.equal(shown(), true);
  deletes.start("a", () => {});
  assert.equal(shown(), false, "only a toast and a logged case are left");
  deletes.undo("a");
  assert.equal(shown(), true);
  // The screen asks the same question, and asks again whenever a delete starts, is undone or is written.
  const src = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  const screen = src.slice(src.indexOf("export default function Prepare()"));
  assert.match(
    screen,
    /useSyncExternalStore\(caseDeletes\.subscribe, caseDeletes\.snapshot, caseDeletes\.snapshot\); const planned = planSections\(cases, today, caseDeletes\.isPending\); const anyPlan = loaded && hasRemovable\(planned\);/,
  );
});

/** Every app route that only redirects (a file that renders <Redirect>), as its path. */
function redirectRoutes(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx$/.test(e.name) && /<Redirect\b/.test(fileText(relative(ROOT, p))))
        out.push(
          "/" +
            relative(join(ROOT, "app"), p)
              .split(sep)
              .join("/")
              .replace(/\.tsx$/, "")
              .replace(/(^|\/)index$/, "")
              .replace(/\([^)]*\)\//g, ""),
        );
    }
  };
  walk(join(ROOT, "app"));
  return out.map((r) => (r === "/" ? r : r.replace(/\/$/, "")));
}

test("U4.1: Plan is its own screen and every link on it opens its final route, not an old path or a redirect", () => {
  const plan = fileText("app/(tabs)/plan/index.tsx");
  assert.doesNotMatch(plan, /features\/Discovery/, "the library browser is one row, not embedded");
  assert.match(plan, /<Screen title="Plan">/);
  const targets = [
    ...plan.matchAll(/router\.push\("([^"]+)"\)/g),
    ...plan.matchAll(/pathname: "([^"]+)"/g),
  ].map((m) => m[1].split("?")[0]);
  assert.ok(targets.length >= 6, targets.join(", "));
  const redirects = redirectRoutes();
  assert.ok(redirects.includes("/case/new") && redirects.includes("/preflight") && redirects.includes("/board"));
  for (const to of targets) {
    assert.ok(!redirects.includes(to), `${to} only redirects`);
    assert.equal(legacyRoute(to), to, `${to} is an old path`);
  }
  // The setup search is the Library's procedure list (features/Discovery.tsx honours ?kind=procedure).
  // S-880, table procedure: was `params: { kind: "procedure" }`, the same link at each tap, so a second trip changed nothing
  // in a Library already opened by it. `trip` makes each a new one (drawn in tests/set-while-drawing.test.ts).
  assert.match(plan, /title="Find a procedure"[\s\S]*?pathname: "\/library", params: \{ kind: "procedure", trip: String\(Date\.now\(\)\) \}/);
  assert.match(fileText("features/Discovery.tsx"), /params\.kind === "procedure"/);
});

test("U4.1 fix: one verb, Remove; Edit plans is not a row of the Get ready list; no standing swipe instruction", () => {
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  // The swipe and its tap path say Remove, and so does the toast that holds the card's place. U4.1 fix: the toast
  // names the plan by its day, never by its procedure (B-14b).
  assert.match(plan, /left=\{\{ label: "Remove", onAction: \(\) => remove\(c\) \}\}/);
  // U4.1 polish (native feel): in Edit the tap path is a Remove row of the card's own surface, under a hairline and in
  // the destructive colour (D-60), not an outlined button hung under the card. It still names the plan and its day and
  // calls the same remove(c) as the swipe.
  // C2.2 (T-C2.2), table procedure: the hairline was `t\.line`; inside a fill it is the separator token.
  assert.match(
    plan,
    /<View style=\{\{ backgroundColor: t\.surface, borderRadius: 22, overflow: "hidden" \}\}> \{card\} \{editing \? \( <> <View accessible=\{false\} style=\{\{ height: StyleSheet\.hairlineWidth, marginLeft: CARD_TEXT_INSET, backgroundColor: t\.separator \}\} \/> <PressableScale accessibilityRole="button" accessibilityLabel=\{`Remove \$\{c\.title\}, \$\{c\.when\}\$\{c\.mark \? `, \$\{c\.mark\}` : ""\}`\} onPress=\{\(\) => remove\(c\)\} highlight style=\{\{ minHeight: metrics\.target,[^}]*\}\} > <Text style=\{\{ \.\.\.textRoles\.body, color: t\.danger \}\}>Remove<\/Text> <\/PressableScale> <\/> \) : null\} <\/View> <\/SwipeRow>/,
  );
  assert.doesNotMatch(plan, /<Button subtle title="Remove"/, "no outlined Remove button under the card");
  assert.match(plan, /const removedMessage = \(when: string\) => `Plan for \$\{when\} removed\.`;/);
  // C2.4 (T-C2.4), table procedure: was one Toast per waiting plan in its day's list. They are pinned above the tab bar
  // now, only while the delete waits for its Undo (caseDeletes.waiting), and at the largest text one short line stands
  // for all of them, with one Undo (drawn in tests/state-kit.test.ts).
  assert.match(plan, /const gone = caseDeletes\.waiting\(\)\.flatMap\(\(id\) => waiting\.filter\(\(w\) => w\.id === id\)\); const said = \(w: \(typeof gone\)\[number\]\) => \(w\.removable \? removedMessage\(w\.when\) : DELETED_MESSAGE\);/);
  // Round 2's reader: from the third on, one for all at every size (five stacked over half of a small phone).
  assert.match(plan, /const together = large \|\| gone\.length > 2;/);
  assert.match(plan, /const lines = together && gone\.length \? \[gone\] : gone\.map\(\(w\) => \[w\]\);/);
  assert.match(plan, /message=\{together \? short\(of\) : said\(of\[0\]\)\} .{0,120}onUndo=\{\(\) => of\.forEach\(\(w\) => caseDeletes\.undo\(w\.id\)\)\} \/>/);
  assert.equal((plan.match(/<Toast\b/g) ?? []).length, 1);
  assert.doesNotMatch(plan, /message=\{[^}]*(title|procedure)/, "no procedure in the toast (B-14b)");
  assert.doesNotMatch(plan, /title="Delete"|"Delete plans"|Done deleting|label: "Delete"/);
  // No footer line telling the resident how to swipe (word budget; the web has no swipe).
  assert.doesNotMatch(plan, /Swipe left/);
  // Edit plans / Done is a text button at the foot of the screen, outside the Get ready list (which only navigates):
  // beside the plans it would be a third content control in a 375 x 667 first screen (surface budget).
  assert.match(
    plan,
    /<Button plain title=\{editing \? "Done" : "Edit plans"\} label=\{editing \? "Done removing plans" : undefined\} onPress=\{\(\) => setEditing\(\(e\) => !e\)\} \/>/,
  );
  const group = plan.slice(plan.indexOf("<RowGroup>"), plan.indexOf("</RowGroup>"));
  assert.ok(group.length > 0);
  assert.doesNotMatch(group, /chevron=\{false\}|editing|deleting|Remove|Delete/);
  assert.ok(plan.indexOf('title={editing ? "Done" : "Edit plans"}') > plan.indexOf("</RowGroup>"));
  assert.ok(plan.indexOf('title={editing ? "Done" : "Edit plans"}') > plan.indexOf("</Private>"));
});

test("U4.1 fix: Plan's case cards wrap their facts and next lines instead of cutting them; the card's default is unchanged", () => {
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  assert.match(plan, /next=\{c\.next\} wrap grouped onPress=/);
  const card = fileText("components/flow/CaseCard.tsx").replace(/\s+/g, " ");
  assert.match(card, /size = "row", wrap = false, grouped = false, onPress,/);
  assert.match(card, /\) : next && !compact && wrap \? \( \/\/ [^<]* <Text style=\{\{ \.\.\.textRoles\.secondary, color: t\.muted \}\}>Next: \{next\}<\/Text> \) : next && !compact \? \(/);
  // C1.3 (T-C1.3), table procedure: the line height was `lineHeight: typeScale\.subhead\.line`. The facts line takes the
  // iOS leading below the first accessibility size (15/20) and the reading leading (15/22) from AX1 up (useLeading).
  // C2.R (S-852 item 6, S-863 item 10), table procedure: was `wrap ? undefined : 1` and the joined facts; the hero wraps
  // too, and a wrapped line breaks between facts. A plain row still keeps one line.
  assert.match(card, /const wraps = wrap \|\| hero;/);
  // The hero alone may move the attending beside the day (liftFact, papercuts-c2r.test.ts); every other card joins all four.
  assert.match(card, /const allFacts = facts\.slice\(0, 4\);/);
  assert.match(card, /const split = hero && !large \? liftFact\(/);
  assert.match(card, /const factLine = split\?\.line \?\? allFacts\.join\(" · "\);/);
  assert.match(card, /<Text numberOfLines=\{wraps \? undefined : 1\} style=\{\{ color: t\.muted, fontSize: typeScale\.subhead\.size, lineHeight: glanceLine \}\} > \{wraps \? factLines\(factLine\) : factLine\}/);
  assert.match(card, /const glanceLine = useLeading\(typeScale\.subhead\.size\);/);
});

test("U4.1 fix: Plan's case cards have a fill and no border, as the Get ready list beside them; other screens keep theirs", () => {
  const card = fileText("components/flow/CaseCard.tsx").replace(/\s+/g, " ");
  // Program rule 2: a border or a fill, never both. The border goes only where `grouped` is set.
  // C1.2 (T-C1.2), table procedure: was `{ borderWidth: 1, borderColor: t.line }`. Every case card is now a fill in
  // light and dark; the line is the palette's edge (0 there, 1 in increased contrast and OR-dim) and a grouped card
  // still never draws one.
  assert.match(card, /borderRadius: 22, \.\.\.\(grouped \? null : \{ borderWidth: t\.containerEdge, borderColor: t\.line \}\), backgroundColor: t\.surface,/);
  assert.doesNotMatch(card, /borderWidth: \d/);
  assert.doesNotMatch(card, /borderRadius: 22, borderWidth: 1,/);
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  assert.match(plan, / wrap grouped onPress=/);
});

test("U4.1 fix (fold words): Plan's case card shows the bare count, as the Log tab's, and its day only once", () => {
  // The unit word after the count ("0/19 checklist") went for the 375 x 667 fold's word budget; CaseCard's count is
  // the one the Log tab draws, with no extra prop.
  const card = fileText("components/flow/CaseCard.tsx").replace(/\s+/g, " ");
  // C2.7 (T-C2.7), table procedure: was `{done}/{total} </Text>`; the one count component, given the two numbers alone.
  assert.match(card, /\{total && !countUnder \? \( <Fraction done=\{done\} total=\{total\} \/> \) : null\}/);
  assert.doesNotMatch(card, /countUnit/);
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  assert.doesNotMatch(plan, /countUnit/);
  // A card under "Today" or "Tomorrow" does not repeat its day; under Later, Earlier or Logged it keeps it.
  assert.match(plan, /when=\{cardWhen\(section\.day, c\.when\)\}/);
  assert.equal(cardWhen("Today", "Mon 7 Dec"), undefined);
  assert.equal(cardWhen("Tomorrow", "Tue 8 Dec"), undefined);
  assert.equal(cardWhen("Later", "Sun 20 Dec"), "Sun 20 Dec");
  assert.equal(cardWhen("Earlier", "Fri 4 Dec"), "Fri 4 Dec");
  assert.equal(cardWhen("Logged", "Sun 6 Dec"), "Sun 6 Dec");
  // The day stays in the card's data: Remove's label and the Undo toast still name it. U4.1 polish: Remove is the
  // card's own row (a Pressable), so its spoken name is accessibilityLabel.
  assert.match(plan, /accessibilityLabel=\{`Remove \$\{c\.title\}, \$\{c\.when\}\$\{c\.mark \? `, \$\{c\.mark\}` : ""\}`\}/);
});

test("U4.1 fix (lock): Edit plans / Done draws only when unlocked; nothing stands in its place while locked", () => {
  // Plan is not a covered route (content/appLock.ts PRIVATE): only <Private> hides its personal parts. Edit plans
  // toggles the plans' Remove buttons, so it is one of them; drawn outside <Private> it showed under the unlock card.
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  const edit = plan.indexOf('title={editing ? "Done" : "Edit plans"}');
  assert.ok(edit > 0);
  const open = plan.lastIndexOf("<Private fallback={null}>", edit);
  assert.ok(open > 0, "inside a <Private fallback={null}>");
  assert.ok(plan.indexOf("</Private>", open) > edit, "closed after the button");
  assert.ok(!plan.slice(open, edit).includes("</Private>"), "the same <Private>");
  assert.equal(
    (plan.match(/title=\{editing \? "Done" : "Edit plans"\}/g) ?? []).length,
    1,
    "one Edit plans, no second copy outside",
  );
});

test("U4.1 fix: Start a case shows the chevron the rows draw, not a typed glyph; the room and procedure rows are not near-synonyms", () => {
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  assert.doesNotMatch(plan, /›/, "no typed chevron");
  assert.match(plan, /> Start a case <\/Text> \{width >= 365 && fontScale <= 1\.3 && <PlanArt \/>\} <Icon name="chevron-right" color=\{t\.onHero\} scale=\{fontScale\} \/> <\/PressableScale>/);
  // Room preparation (the preflight checklist, named as its screen's title) and Find a procedure (the Library's
  // procedure setups) are different places, so their labels share no word. U4.1 fix 3: and they are not the near-synonym
  // pair "preparation" and "setup": the room checklist keeps one noun, and no Plan row is titled with "setup".
  assert.match(plan, /<Row title="Room preparation" hint="The preparation session checklist, saved on this phone\." onPress=\{\(\) => router\.push\("\/\(tabs\)\/today\/preflight"\)\} \/>/);
  assert.match(fileText("app/(tabs)/today/preflight.tsx"), /title="Room preparation"/);
  assert.doesNotMatch(plan, /title="Room setup"/);
  const words = (t: string) => new Set(t.toLowerCase().split(/\s+/));
  const shared = [...words("Room preparation")].filter((w) => words("Find a procedure").has(w));
  assert.deepEqual(shared, []);
  const rowTitles = [...plan.matchAll(/<Row title="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(rowTitles.includes("Find a procedure"), rowTitles.join(", "));
  assert.deepEqual(rowTitles.filter((r) => /\bsetups?\b/i.test(r)), [], "no row titled with setup beside Room preparation");
});

test("U4.1 fix: with nothing planned, Plan shows one empty state with one filled action and the board, after the store loads", () => {
  const plan = fileText("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  // C2.7 (T-C2.7, S-870 item 10), table procedure: was an EmptyState under Start a case, with the board as its action. The
  // one instrument panel stands in Start a case's place and holds it; the board is the quieter button under the panel.
  const empty = /function EmptyPlan\(\) \{([\s\S]*?) \} export default/.exec(plan);
  assert.ok(empty, "one component when no day holds a plan");
  const [inside, under] = empty[1].split("</InstrumentPanel>");
  assert.match(inside, /<Button title="Start a case" onPress=\{\(\) => router\.push\("\/capture"\)\} \/>/);
  assert.match(under, /<Button subtle title="Paste tonight's board" onPress=\{\(\) => router\.push\(\{ pathname: "\/capture", params: \{ mode: "board" \} \}\)\} \/>/);
  assert.deepEqual([inside, under].map((x) => (x.match(/<Button\b/g) ?? []).length), [1, 1]);
  // U3.8: it never shows before the store has loaded, nor when it cannot be read (nor while Gas is locked): Start a case is
  // then the button it always was, and it is one or the other.
  assert.match(plan, /const empty = loaded && !error && !locked && !planned\.some\(\(s\) => s\.cards\.length\);/);
  assert.match(plan, /\{empty \? <EmptyPlan \/> : \( <PressableScale accessibilityRole="button" onPress=\{\(\) => router\.push\("\/capture"\)\} scale/);
  assert.equal((plan.match(/<EmptyPlan \/>/g) ?? []).length, 1);
});

test("U4.1 fix 3 and 4: day sections are spaced as the title and the hero are; Get ready, a list of places, sits twice as far", () => {
  const plan = fileText("app/(tabs)/plan/index.tsx");
  const flatPlan = plan.replace(/\s+/g, " ");
  const gap = /const SECTION_GAP = (\d+);/.exec(plan);
  assert.ok(gap, "one named section gap");
  const value = Number(gap[1]);
  assert.ok(value >= 28 && value <= 32, `section gap ${value} pt, expected 28 to 32 (about the title-to-hero space)`);
  // Fix 4: the plans and the Get ready list are two groups, so the list's header takes twice the day gap (with one plan
  // at 375 x 667 that keeps its first row out from under the tab bar: scripts/surface-budget.js, /plan 9 controls).
  assert.match(plan, /const GET_READY_GAP = 2 \* SECTION_GAP;/);
  assert.match(flatPlan, /function GroupHeader\(\{ children, gap = SECTION_GAP \}: \{ children: string; gap\?: number \}\)/);
  assert.match(flatPlan, /style=\{\{ \.\.\.textRoles\.secondary, color: t\.muted, marginTop: gap \}\}/);
  // C2.7 (T-C2.7), table procedure: was `gap={GET_READY_GAP}` alone; with nothing planned the header itself gives back what
  // the empty state's `tuck` did (S-860 item 1), and with a plan it is as it was.
  assert.match(flatPlan, /<GroupHeader gap=\{empty \? GET_READY_GAP - EMPTY_TUCK : GET_READY_GAP\}>Get ready<\/GroupHeader>/);
  // Each day's header keeps the day gap.
  assert.match(flatPlan, /<GroupHeader>\{section\.day\}<\/GroupHeader>/);
  assert.equal((flatPlan.match(/<GroupHeader gap=/g) ?? []).length, 1, "only Get ready takes the wider gap");
});
