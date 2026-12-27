/**
 * C2.4 (T-C2.4, S-112, S-116, S-127 item 3, B-15): what a screen shows while it loads, when it is empty, when it failed and
 * after an action. Static drawings and shapes only: nothing here moves.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, relative } from "node:path";
import { AX1, metrics, tube } from "../constants/theme";
import { cardId } from "../content/attendingCard";
import { drawnArt } from "../content/imageCredits";
import { lastWordsTogether } from "../utils/lastWords";
import { OR_GLOVE_LOSS, OR_MESSAGE_HEIGHT, OR_MESSAGE_HEIGHT_BELOW, SHORT_WINDOW, toastFit } from "../utils/toastFit";
import { TOAST_MS, TOAST_UNDO_MS, toastLifeMs } from "../utils/toastLife";
import { createLeaveGuard, createUndoDelete, DELETED_MESSAGE, refusedText, UNDO_DELETE_MS } from "../features/case/undoDelete";
import { NOT_SAVED } from "../services/store";
import { SKELETON_AFTER_MS, SKELETON_LEAST_MS } from "../components/ui/useLoadingHold";
import { appStores, DRAWN, screen, textIn, textSize } from "./helpers/screen";
import { Disk } from "./helpers/iosStorage";
import { page as casePageOf } from "./helpers/cases";
import * as data from "../services/data";

const ROOT = join(__dirname, "..");
const read = (file: string) => readFileSync(join(ROOT, file), "utf8");
const flat = (file: string) => read(file).replace(/\s+/g, " ");
const walk = (dir: string): string[] =>
  readdirSync(join(ROOT, dir)).flatMap((f) => {
    const p = join(dir, f);
    return statSync(join(ROOT, p)).isDirectory() ? walk(p) : [p];
  });
/** The product's own screens: not the v1.0.0 pages (D-12) nor the catalogue of samples. */
const SCREENS = ["app", "features", "components"]
  .flatMap(walk)
  .filter((f) => f.endsWith(".tsx") && !f.startsWith(join("app", "appstore")) && f !== join("app", "catalogue.tsx"))
  .map((f) => relative("", f));

/** A sentence about work under way, inside a running text; one busy line of a filing run is no page's loading state. */
const textOnly = (src: string) =>
  [...src.matchAll(/<(Txt|WholeTxt|Text)\b[^>]*>([\s\S]*?)<\/\1>/g)]
    .map((m) => m[2])
    .filter((body) => /(?:^|["'`>])\s*(Loading|Checking|Please wait)\b/.test(body) && !body.includes("Checking the form and filling it…"));
const loadingTitles = (src: string) => src.match(/<Screen\b[^>]*title="(Loading|Checking)[^"]*"/g) ?? [];

test("C2.4: no page is a line of text while it loads: 8 before, 0 now; and no page is called Loading or Checking: 3 before, 0 now", () => {
  // The counting itself, on the shapes that were there.
  assert.equal(textOnly("<Txt>Loading…</Txt>").length, 1);
  assert.equal(textOnly('<Txt>{loaded ? "This case is no longer saved." : "Loading…"}</Txt>').length, 1);
  assert.equal(textOnly("<Txt muted>Checking this phone…</Txt><Txt>\n  Please wait.\n</Txt>").length, 2);
  assert.equal(loadingTitles('<Screen title="Loading case log" back>').length, 1);
  assert.deepEqual(SCREENS.filter((f) => textOnly(read(f)).length), []);
  assert.deepEqual(SCREENS.filter((f) => loadingTitles(read(f)).length), []);
});

test("C2.4: the eight pages draw the shape of what is coming, under the title the page keeps", () => {
  const shapes: [file: string, shape: string, title: string][] = [
    ["app/(tabs)/today/about.tsx", "rows", 'title="Preferences & data"'],
    ["app/file/[id].tsx", "card", 'title="File to ACGME"'],
    ["app/(tabs)/log/new-case.tsx", "form", 'title={id ? "Edit case" : "Log a case"}'],
    ["app/(tabs)/today/pediatric-setup.tsx", "form", 'title="Pediatric preparation"'],
    ["app/attending/[id].tsx", "rows", 'title="Attending preferences"'],
    ["app/my-checklists/[id].tsx", "rows", 'title="Checklist"'],
    ["app/account.tsx", "form", 'title="Account"'],
    ["features/StoreHealth.tsx", "card", ""],
  ];
  for (const [file, shape, title] of shapes) {
    const src = flat(file);
    const at = src.indexOf(`<ScreenSkeleton shape="${shape}"`);
    assert.ok(at > 0, `${file}: ${shape}`);
    assert.match(src.slice(at, at + 120), /label="(Loading|Checking) [^"]+"/, file);
    if (title) assert.equal(src.slice(src.lastIndexOf("<Screen ", at), at).includes(title), true, `${file}: ${title}`);
  }
  // Whoever draws a skeleton for a page keeps it its time; the case that is not there gets its answer the same way.
  for (const file of [...shapes.map(([f]) => f).filter((f) => f !== "features/StoreHealth.tsx"), "app/case/[id].tsx", "app/case-plan.tsx"])
    assert.match(read(file), /useLoadingHold\(/, file);
  // Never on Today, Plan or a crisis page: their content is drawn the moment it is there, and Today's shapes at once.
  for (const file of SCREENS.filter((f) => /\(tabs\)\/(today\/index|plan\/|or\/)|[Cc]risis/.test(f)))
    assert.doesNotMatch(read(file), /ScreenSkeleton|useLoadingHold/, file);
  assert.doesNotMatch(read("components/ui/Skeleton.tsx"), /useAfter|useLoadingHold|setTimeout/);
});

type Clock = TestContext["mock"]["timers"];
const clock = (t: TestContext): Clock => (t.mock.timers.enable({ apis: ["setTimeout"] }), t.mock.timers);

test("C2.4: a shape is drawn 150 ms after the page opens, or at once in the catalogue, and is one spoken line", (t) => {
  const timers = clock(t);
  const s = screen("components/ui/ScreenSkeleton.tsx", data, { "components/ui/Skeleton": { bar: () => ({}) } }, () => {});
  const props = { shape: "rows", label: "Loading your preferences" };
  const drawn = () => s.draw("ScreenSkeleton", props);
  assert.deepEqual(drawn(), []);
  timers.tick(SKELETON_AFTER_MS - 1);
  assert.deepEqual(drawn(), []);
  timers.tick(1);
  const box = drawn()[0];
  assert.deepEqual([box.props.accessible, box.props.accessibilityRole, box.props.accessibilityLabel], [true, "progressbar", "Loading your preferences"]);
  for (const shape of ["rows", "card", "form"]) {
    const now = screen("components/ui/ScreenSkeleton.tsx", data, { "components/ui/Skeleton": { bar: () => ({}) } }).draw("ScreenSkeleton", { ...props, shape, now: true });
    assert.ok(now.length > 3, shape);
    assert.equal(now.filter((n) => n.type === "Txt").length, 0);
  }
});

/** app/case/[id].tsx for a case that is in no list, over a store that answers when told to. */
function missingCase(t: TestContext) {
  const timers = clock(t);
  let loaded = false;
  const s = screen("app/case/[id].tsx", data, { "services/data": { ...data, useStore: () => ({ data: [], loaded, error: undefined }) } }, () => {});
  const told = () => s.draw().find((n) => n.type === "CaseNotHere")!.props.loaded as boolean;
  return { timers, told, answer: () => void (loaded = true) };
}

test("C2.4: a store read already, or within 150 ms, shows its page at once", (t) => {
  const quick = missingCase(t);
  quick.answer();
  assert.equal(quick.told(), true, "read before the page opened");
  t.mock.timers.reset();
  const soon = missingCase(t);
  assert.equal(soon.told(), false);
  soon.timers.tick(SKELETON_AFTER_MS - 1);
  soon.answer();
  assert.equal(soon.told(), true, "no shape was drawn, so none has to stay");
  soon.timers.tick(5000);
  assert.equal(soon.told(), true);
});

test("C2.4: a shape that was drawn stays 400 ms, and no longer than the store needs", (t) => {
  const page = missingCase(t);
  assert.equal(page.told(), false);
  page.timers.tick(SKELETON_AFTER_MS);
  assert.equal(page.told(), false);
  page.answer();
  assert.equal(page.told(), false, "drawn just now");
  page.timers.tick(SKELETON_LEAST_MS - 1);
  assert.equal(page.told(), false);
  page.timers.tick(1);
  assert.equal(page.told(), true);
  t.mock.timers.reset();
  const slow = missingCase(t);
  slow.told();
  slow.timers.tick(SKELETON_AFTER_MS);
  slow.told();
  slow.timers.tick(3000);
  assert.equal(slow.told(), false);
  slow.answer();
  assert.equal(slow.told(), true, "its 400 ms are long over");
});

/**
 * Every list that can be empty. `page`: the list is what the screen is for, so a drawing, the words and at most one action.
 * `section`: its line of words alone. The others draw no EmptyState, for the reason given.
 */
const LISTS: [file: string, words: string, mode: "page" | "section"][] = [
  ["app/my-checklists/index.tsx", "No lists yet", "page"],
  ["app/my-checklists/index.tsx", "Tap the star at the top of a case setup to keep it here.", "section"],
  ["app/attending/index.tsx", "No attendings yet", "page"],
  ["app/attending/[id].tsx", "Nothing saved yet.", "section"],
  ["app/my-checklists/[id].tsx", "This list is empty.", "section"],
  ["features/Discovery.tsx", "No matching references", "page"],
  ["app/(tabs)/or/tools.tsx", "No matching tools", "page"],
  ["app/(tabs)/today/index.tsx", "No case yet. Paste tomorrow&apos;s note above.", "section"],
  ["features/CaseList.tsx", "Cases you log appear here, newest first.", "section"],
  ["features/CaseList.tsx", "No cases with this tag.", "section"],
  ["features/log/OlderHistory.tsx", "No matching cases.", "section"],
  ["features/log/YearInGas.tsx", "No case in Gas this academic year yet.", "section"],
  ["app/board.tsx", "Nothing planned. Paste a board above.", "section"],
  ["app/weekly-review.tsx", "Nothing owed.", "section"],
  ["app/weekly-review.tsx", "No cases planned yet.", "section"],
  ["app/(tabs)/log/rotations.tsx", "The rotations you add show here.", "section"],
  ["features/case/AddToThisCase.tsx", "No checklists of your own yet.", "section"],
  ["features/case/AddFromLibrary.tsx", "Nothing in the Library matches", "section"],
];
const OTHERS: [file: string, words: string, why: string][] = [
  // C2.7 (T-C2.7), table procedure: was a `page` above; the same words, on the screen's one instrument panel (plan-model.test.ts).
  ["app/(tabs)/plan/index.tsx", "Nothing planned yet", "an instrument panel, in Start a case's place and holding it"],
  ["features/log/WrapUp.tsx", "Nothing to wrap up", "the evening's result, said in the sheet's own line (wrap-up.test.ts)"],
  ["features/case/CasePage.tsx", "No setup matched yet", "a question about this case, with its own ways on (C5.2)"],
  ["features/filing/ReconcileView.tsx", "No cases were found on the ACGME list page.", "a warning: what ACGME shows was not found in Gas"],
  ["features/log/LogLists.tsx", "if (!cases.length) return null", "To finish, Ready to file, Waiting and Held are not drawn at all when they are empty"],
];
const forms = (file: string) =>
  [...flat(file).matchAll(/<EmptyState\b((?:[^>"]|"[^"]*"|=>)*?)(\/>|>(.*?)<\/EmptyState>)/g)].map((m) => ({
    mode: /^ section\b/.test(m[1]) ? ("section" as const) : ("page" as const),
    text: `${m[1]} ${m[3] ?? ""}`,
    spot: /\bspot="(\w+)"/.exec(m[1])?.[1],
  }));

test("C2.4: every list that can be empty has the component, in the form its place needs", () => {
  for (const [file, words, mode] of LISTS)
    assert.deepEqual(forms(file).filter((f) => f.text.includes(words)).map((f) => f.mode), [mode], `${file}: ${words}`);
  for (const [file, words] of OTHERS) {
    assert.doesNotMatch(read(file), /<EmptyState\b/, file);
    assert.ok(read(file).includes(words), `${file}: ${words}`);
  }
  // One that is not in the table is new: put it there. `app/+not-found.tsx` is no list.
  const known = new Set(LISTS.map(([f]) => f));
  assert.deepEqual(SCREENS.filter((f) => /<EmptyState\b/.test(read(f)) && !known.has(f)), ["app/+not-found.tsx"]);
  assert.equal([...known].reduce((n, f) => n + forms(f).length, 0), LISTS.length);
  // A page's form names its drawing.
  for (const [file, words, mode] of LISTS)
    if (mode === "page") assert.ok(forms(file).find((f) => f.text.includes(words))!.spot, `${file}: a drawing`);
});

test("C2.4: the page form is a drawing, the words and one action in the middle; at the largest text words alone, from the edge; the section form is words alone", (t) => {
  t.after(() => void (textSize.scale = 1));
  const s = screen("components/ui/EmptyState.tsx", data, { "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 } });
  const page = { spot: "clipboard", title: "Nothing planned yet", detail: "Cases you plan show here by day, with their checklists.", action: { title: "Paste", onPress() {} } };
  const types = (props: object) => s.draw("EmptyState", props).map((n) => n.type).filter((x) => x !== "View");
  assert.deepEqual(types(page), ["Spot", "Text", "Text", "Button"]);
  assert.deepEqual(types({ detail: "x y z" }), ["GasMark", "Text"], "without a drawing of its own, Gas's mark");
  const lines = () => s.draw("EmptyState", page).filter((n) => n.type === "Text");
  assert.equal(lines()[1].props.style.textAlign, "center");
  // S-866 item 3: "checklists." stood alone on its last line.
  assert.equal(textIn(lines()[1]), "Cases you plan show here by day, with their\u00a0checklists.");
  assert.equal(s.draw("EmptyState", page).find((n) => n.type === "Button")!.props.subtle, true, "a filled button only where it is the page's one");
  textSize.scale = 1.35;
  assert.deepEqual(types(page), ["Text", "Text", "Button"]);
  assert.equal(lines()[1].props.style.textAlign, "left");
  assert.equal(textIn(lines()[1]), page.detail, "the words as they are: two together could be wider than the screen");
  textSize.scale = 1;
  assert.deepEqual(types({ section: true, children: "Nothing owed." }), ["Txt"]);
  assert.deepEqual(s.draw("EmptyState", { section: true, title: "Logged", children: "Cases." }).filter((n) => n.type === "Txt").map((n) => [textIn(n), !!n.props.muted]), [["Logged", false], ["Cases.", true]]);
  assert.equal(lastWordsTogether("Word"), "Word");
});

test("C2.4: how long a message stays: 6 s with Undo, 3 s without, and until it is closed for an error, with VoiceOver or at the accessibility sizes", () => {
  assert.deepEqual([TOAST_UNDO_MS, TOAST_MS], [6000, 3000]);
  assert.equal(toastLifeMs({ undo: true }), 6000);
  assert.equal(toastLifeMs({}), 3000);
  for (const undo of [true, false]) {
    assert.equal(toastLifeMs({ undo, stays: true }), null);
    assert.equal(toastLifeMs({ undo, screenReader: true }), null);
    assert.equal(toastLifeMs({ undo, fontScale: AX1 }), null);
    assert.notEqual(toastLifeMs({ undo, fontScale: 1.353 }), null);
  }
  // These are lives, not movements: the motion tokens keep their own test.
  assert.ok(!Object.keys(metrics.motion).some((k) => /toast|skeleton/i.test(k)));
});

/** features/case/usePageState.ts useFeedback, as the case page and the Log tab use it. */
function feedback(t: TestContext, screenReader = false, or = false) {
  const timers = clock(t);
  const { data: app } = appStores(t, new Disk());
  const s = screen("features/case/usePageState.ts", app, { "components/ui/useScreenReader": { useScreenReader: () => screenReader }, "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 } }, () => {});
  let api!: ReturnType<typeof import("../features/case/usePageState")["useFeedback"]>;
  s.module.probe = () => void (api = s.module.useFeedback(true, or));
  return { timers, now: () => (s.draw("probe"), s.draw("probe"), api) };
}

test("C2.4: a plain message leaves after 3 s, one with Undo after 6, and a refusal waits for its cross", (t) => {
  t.after(() => void (textSize.scale = 1));
  const { timers, now } = feedback(t);
  now().say("Added.");
  assert.equal(now().shown.onClose, undefined, "one that leaves needs no cross");
  timers.tick(TOAST_MS - 1);
  assert.equal(now().text, "Added.");
  timers.tick(1);
  assert.equal(now().text, "");
  now().say("Ticked.", { title: "Undo", onPress() {} });
  now();
  timers.tick(TOAST_UNDO_MS - 1);
  assert.equal(now().text, "Ticked.");
  timers.tick(1);
  assert.equal(now().text, "");
  now().say("Not saved. Try again.", undefined, false, true);
  now();
  timers.tick(60_000);
  assert.equal(now().text, "Not saved. Try again.");
  now().shown.onClose!();
  assert.equal(now().text, "");
  textSize.scale = 3.571;
  now().say("Added.");
  now();
  timers.tick(60_000);
  assert.equal(now().text, "Added.", "the largest text");
  assert.ok(now().shown.onClose);
});

test("C2.4: with VoiceOver every message stays and has its cross", (t) => {
  const { timers, now } = feedback(t, true);
  now().say("Ticked.", { title: "Undo", onPress() {} });
  now();
  timers.tick(60_000);
  assert.equal(now().text, "Ticked.");
  now().shown.onClose!();
  assert.equal(now().text, "");
  // React Native web says that everyone uses a screen reader, so the web is never asked.
  assert.match(read("components/ui/useScreenReader.ts"), /if \(Platform\.OS === "web"\) return;/);
});

test("S-127 item 3: what was taken out, what is still owed and what was refused stay; nothing else asks to", () => {
  assert.match(flat("features/case/AddToThisCase.tsx"), /Removed on this phone: \$\{removed\}\.` : ""\}`, undefined, false, !!removed \|\| refused,/);
  assert.match(flat("features/case/FinishCase.tsx"), /message, undefined, false, message\.includes\("Still needs:"\)\)/);
  assert.match(flat("features/attending/AskAfterLog.tsx"), /say\(said, undefined, false, removed\.length > 0\);/);
  assert.match(flat("app/attending/[id].tsx"), /\(\) => setSaid\(\(s\) => s && \{ \.\.\.s, stays: true \}\)/, "an Undo the phone refused");
  // The words FinishCase looks for are the ones the log sheet sends.
  assert.match(read("content/logFlow.ts"), /return `Logged\. Still needs: \$\{/);
});

test("S-127 item 3: a mark that was not saved is said until its cross; the Undo beside it keeps its 6 s, or waits too with VoiceOver", async (t) => {
  const timers = clock(t);
  let refuse = false;
  const undoDelete = await import("../features/case/undoDelete");
  const modules = {
    "features/case/undoDelete": undoDelete,
    "services/workspaceLog": { setNotMine: async () => { if (refuse) throw Error("Synthetic refusal."); return true; } },
  };
  const marks = screen("features/log/useNotMine.ts", data, modules).module;
  const now = () => { const { ids, failed } = marks.useNotMine(); return [ids.length, failed]; };
  await marks.takeOut("a");
  refuse = true;
  await marks.takeOut("b");
  assert.deepEqual(now(), [1, "Synthetic refusal."]);
  timers.tick(UNDO_DELETE_MS);
  assert.deepEqual(now(), [0, "Synthetic refusal."]);
  timers.tick(60_000);
  assert.deepEqual(now(), [0, "Synthetic refusal."]);
  marks.closeNotMine("failed");
  assert.deepEqual(now(), [0, ""]);
  refuse = false;
  await marks.takeOut("c", true);
  timers.tick(60_000);
  assert.deepEqual(now(), [1, ""]);
  marks.closeNotMine("undo");
  assert.deepEqual(now(), [0, ""]);
});

test("C2.4: an Undo message never outlives its delete: Plan draws only what still waits, the last one at the end", () => {
  let end: () => void = () => {};
  const deletes = createUndoDelete({ setTimer: (fn, ms) => ((end = fn), assert.equal(ms, UNDO_DELETE_MS), () => {}), locked: () => false, onBackground: () => () => {} });
  deletes.start("a", () => new Promise(() => {}));
  const endA = end;
  deletes.start("b", () => new Promise(() => {}));
  assert.deepEqual(deletes.waiting(), ["a", "b"]);
  endA();
  assert.equal(deletes.isPending("a"), true, "its write still runs");
  assert.deepEqual(deletes.waiting(), ["b"]);
  deletes.undo("b");
  assert.deepEqual(deletes.waiting(), []);
  const plan = flat("app/(tabs)/plan/index.tsx");
  assert.match(plan, /const sections = planned\.filter\(\(s\) => s\.cards\.length\);/, "no day over nothing");
  assert.doesNotMatch(plan, /useToastLife|toastLifeMs/, "the delete's own clock, no second one");
});

test("D-74: on the OR tab a message leaves in its time at the largest text too, unless VoiceOver runs; a refusal waits for its cross, no higher than leaves the Crisis row whole", (t) => {
  t.after(() => void (textSize.scale = 1));
  textSize.scale = 3.571;
  const { timers, now } = feedback(t, false, true);
  now().say("Ticked.", { title: "Undo", onPress() {} });
  assert.equal(now().shown.onClose, undefined);
  assert.ok(now().shown.maxScale! < 3.571);
  timers.tick(TOAST_UNDO_MS - 1);
  assert.equal(now().text, "Ticked.");
  timers.tick(1);
  assert.equal(now().text, "");
  now().say("Added.");
  now();
  timers.tick(TOAST_MS);
  assert.equal(now().text, "");
  now().say("Not saved. Try again.", undefined, false, true);
  now();
  timers.tick(60_000);
  assert.equal(now().text, "Not saved. Try again.");
  assert.ok(now().shown.onClose);
  assert.ok(now().shown.maxScale! < 3.571);
  textSize.scale = 1;
  assert.equal(now().shown.maxScale, undefined, "as it was at the default size");
  textSize.scale = 3.571;
  t.mock.timers.reset();
  const heard = feedback(t, true, true);
  heard.now().say("Ticked.", { title: "Undo", onPress() {} });
  heard.now();
  heard.timers.tick(60_000);
  assert.equal(heard.now().text, "Ticked.", "VoiceOver");
  assert.match(flat("features/case/CasePage.tsx"), /useFeedback\(useIsFocused\(\), place === "or"\);/);
});

test("D-74: the cap of a message over the OR tab's log button: the largest that fits, never under the default size", () => {
  const at = (message: string, back?: string, cross = false, width = 375, fontScale = 3.571) => toastFit({ message, back, cross, width, fontScale });
  for (const [message, back, cross] of [["Ticked.", "Undo", false], ["Not saved. Try again.", undefined, true], ["Not saved. Try again.", "Undo", true], ["1 case taken off.", "Undo", false]] as const) {
    const cap = at(message, back, cross)!;
    assert.ok(cap >= 1.2 && cap < 3.571, `${message} ${cap}`);
    assert.ok(at(message, back, cross, 430)! >= cap, "more room, no smaller");
    assert.equal(at(message, back, cross, 375, 1), undefined);
  }
  assert.equal(at("", undefined), undefined);
  // Below the accessibility sizes the store's whole sentence is drawn: as it is alone, a little smaller beside an Undo.
  const below = (back?: string) => toastFit({ message: NOT_SAVED, back, cross: true, width: 375, fontScale: 1.235, height: OR_MESSAGE_HEIGHT_BELOW });
  assert.equal(below(), undefined);
  assert.ok(below("Undo")! >= 1 && below("Undo")! < 1.235);
  // Glove mode: the row and the buttons are taller, and so is the message's own cross; a short refusal still fits.
  const glove = (text: string, back?: string) => toastFit({ message: text, back, cross: true, width: 375, fontScale: 3.571, height: OR_MESSAGE_HEIGHT - OR_GLOVE_LOSS, target: 64 })!;
  assert.ok(glove("Not saved. Try again.", "Undo") >= 1 && glove("Not saved. Try again.", "Undo") <= at("Not saved. Try again.", "Undo", true)!);
  assert.equal(OR_GLOVE_LOSS, 37, "the row 13 lower, the button 16 higher, the footer's edge 8 above the message");
  // Round 2's reader: an SE with Display Zoom (320 x 568) has 99 less room, and one short line whole at every text size.
  assert.match(flat("features/useToastFit.ts"), /- \(glove \? OR_GLOVE_LOSS : 0\) - Math\.max\(0, OR_MEASURED_WINDOW - windowHeight\);/);
  assert.match(flat("features/useToastFit.ts"), /fontScale >= ACCESSIBILITY_SCALE \|\| height < SHORT_WINDOW;/);
  assert.ok(SHORT_WINDOW > 568 && SHORT_WINDOW < 667);
  for (const fontScale of [1, 1.118, 1.235]) assert.ok((toastFit({ message: "Not saved. Try again.", back: "Undo", cross: true, width: 320, fontScale, height: OR_MESSAGE_HEIGHT_BELOW - 99 }) ?? fontScale) >= 1);
  assert.match(flat("features/log/NotMine.tsx"), /const large = or \? shortMessage\(window\) : window\.fontScale >= ACCESSIBILITY_SCALE;/);
  assert.match(flat("features/case/usePageState.ts"), /say\(shortMessage\(window\) \? NOT_SAVED_SHORT : refusedText\(e\), back, false, true\);/);
  assert.equal(at("A line much longer than any that fits. ".repeat(9), "Undo", true), 1);
});

test("D-74: a case taken off, over the case on the OR tab at the largest text: its Undo leaves after 6 s, also when it was to wait for its cross; elsewhere it waits", async (t) => {
  t.after(() => void (textSize.scale = 1));
  textSize.scale = 3.571;
  const timers = clock(t);
  const undoDelete = await import("../features/case/undoDelete");
  let reader = false;
  const modules: Record<string, object> = {
    "features/case/undoDelete": undoDelete,
    "services/workspaceLog": { setNotMine: async () => true },
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "components/ui/useScreenReader": { useScreenReader: () => reader },
    "expo-router": { useIsFocused: () => true },
  };
  const marks = screen("features/log/useNotMine.ts", data, modules).module;
  const s = screen("features/log/NotMine.tsx", data, { ...modules, "features/log/useNotMine": marks }, () => {});
  const toasts = (props: object) => s.draw("NotMineUndo", props).filter((n) => n.type === "Toast").map((n) => n.props);
  await marks.takeOut("a", true);
  assert.equal(toasts({}).length, 1);
  timers.tick(60_000);
  assert.ok(toasts({})[0].onClose, "Today and Wrap up: until its cross");
  assert.equal(toasts({})[0].maxScale, undefined);
  s.close();
  const [over] = toasts({ or: true });
  assert.equal(over.onClose, undefined);
  assert.ok(over.maxScale < 3.571);
  timers.tick(UNDO_DELETE_MS - 1);
  assert.equal(toasts({ or: true }).length, 1);
  timers.tick(1);
  assert.deepEqual(toasts({ or: true }), []);
  reader = true;
  await marks.takeOut("b", true);
  toasts({ or: true });
  timers.tick(60_000);
  assert.ok(toasts({ or: true })[0].onClose, "VoiceOver");
});

/** The footer of the case on the OR tab, over the page's real messages and the real marks; `refuse` makes the phone save nothing. */
async function orFooter(t: TestContext, { reader = false, refuse = true } = {}) {
  const timers = clock(t);
  const { data: app } = appStores(t, new Disk());
  await Promise.all(app.allStores.map(({ store }) => store.load()));
  const answer = { refuse };
  const undoDelete = await import("../features/case/undoDelete");
  const given: Record<string, object> = {
    "features/case/undoDelete": undoDelete,
    "services/workspaceLog": { setNotMine: async () => { if (answer.refuse) throw Error(NOT_SAVED); return true; } },
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "components/ui/useScreenReader": { useScreenReader: () => reader },
    "expo-router": { useRouter: () => ({ push() {} }), useIsFocused: () => true, useNavigation: () => ({ isFocused: () => true }) },
  };
  const marks = screen("features/log/useNotMine.ts", app, given).module;
  const s = screen("features/case/CasePage.tsx", app, {
    ...given,
    "features/log/useNotMine": marks,
    "features/log/NotMine": DRAWN,
    "features/case/caseView": createRequire(__filename)("../features/case/caseView"),
    "features/case/CaseHistory": { caseDeletes: createUndoDelete({ setTimer: () => () => {}, locked: () => false, onBackground: () => () => {} }) },
    "features/case/FinishCase": { useLogStatus: () => ({ sent: false }) },
    "features/case/usePageSettled": { usePageSettled: (x: boolean) => x },
  }, () => {});
  const c = casePageOf("p1", "G-AAAA1");
  const draw = () => (s.draw("CasePage", { c, place: "or" }), s.draw("CasePage", { c, place: "or" }));
  const toasts = () => draw().filter((n) => n.type === "Toast").map((n) => n.props);
  const say = (...x: unknown[]) => draw().find((n) => n.type === "Provider" && typeof n.props.value === "function")!.props.value(...x);
  /** A tick the phone refused, in the words of useRefused. */
  const refusedTick = () => say(textSize.scale >= 1.35 ? "Not saved. Try again." : NOT_SAVED, undefined, false, true);
  return { timers, marks, toasts, say, refusedTick, answer };
}

test("D-74: a refused tick and a refused mark over the case on the OR tab are one message with one cross, in either order, at every text size and with VoiceOver", async (t) => {
  t.after(() => void (textSize.scale = 1));
  for (const reader of [false, true])
    for (const scale of [1, 1.235, 2.643, 3.571])
      for (const markLast of [true, false]) {
        textSize.scale = scale;
        const f = await orFooter(t, { reader });
        const what = `${scale}, ${markLast ? "tick, mark" : "mark, tick"}${reader ? ", VoiceOver" : ""}`;
        if (!markLast) await f.marks.takeOut("p2", reader);
        f.refusedTick();
        if (markLast) await f.marks.takeOut("p2", reader);
        assert.deepEqual(f.toasts().map((p) => p.message), [scale < 1.35 ? NOT_SAVED : "Not saved. Try again."], what);
        f.timers.tick(60_000);
        assert.equal(f.toasts().length, 1, `${what}: until its cross`);
        f.toasts()[0].onClose();
        assert.deepEqual(f.toasts(), [], `${what}: one cross for the same words`);
        t.mock.timers.reset();
      }
});

test("D-74: of two other messages over the case on the OR tab the newest shows; a refusal it took the place of is there again after it", async (t) => {
  for (const reader of [false, true]) {
    const f = await orFooter(t, { reader });
    await f.marks.takeOut("p2", reader);
    assert.deepEqual(f.toasts().map((p) => p.message), [NOT_SAVED]);
    f.say("Ticked.", { title: "Undo", onPress() {} });
    assert.deepEqual(f.toasts().map((p) => p.message), ["Ticked."]);
    if (reader) f.toasts()[0].onClose();
    else f.timers.tick(TOAST_UNDO_MS);
    assert.deepEqual(f.toasts().map((p) => p.message), [NOT_SAVED], "never lost to time");
    f.answer.refuse = false;
    await f.marks.takeOut("p2", reader);
    await f.marks.takeOut("p3", reader);
    f.answer.refuse = true;
    await f.marks.takeOut("p4", reader);
    const [one, ...more] = f.toasts();
    assert.equal(one.maxScale, undefined, "at the default size as large as ever");
    assert.deepEqual([one.message, more.length, !!one.onUndo, !!one.onClose], [NOT_SAVED, 0, true, true], "a refusal and the Undo of the marks before it: one line, at the default size too");
    one.onClose();
    assert.deepEqual(f.toasts(), []);
    t.mock.timers.reset();
  }
});

test("C2.4: one attending's page over a list that could not be read: the name and the page as before, no shape, and nothing said to be empty or gone", async (t) => {
  const timers = clock(t);
  const { data: app } = appStores(t, new Disk());
  await Promise.all(app.allStores.map(({ store }) => store.load()));
  await app.workspaceStore.update(() => [casePageOf("p1", "G-AAAA1")]);
  const name = app.workspaceStore.snapshot().data[0].draft.attending;
  let state = { loaded: true, error: "Synthetic: not JSON" as string | undefined };
  const services = { ...app, useStore: (s: { snapshot(): object }) => (s === app.attendingPrefsStore ? { ...s.snapshot(), ...state } : s.snapshot()) };
  const open = (id: string) => screen("app/attending/[id].tsx", app, { "services/data": services, "expo-router": { useRouter: () => ({}), useLocalSearchParams: () => ({ id }) } }, () => {});
  const words = (tree: ReturnType<ReturnType<typeof open>["draw"]>) => tree.map(textIn).join(" | ");
  for (const id of [cardId(name), "00000000"]) {
    const s = open(id);
    for (const wait of [0, SKELETON_AFTER_MS, 5000]) {
      timers.tick(wait);
      const tree = s.draw();
      assert.equal(tree.filter((n) => n.type === "ScreenSkeleton").length, 0, `${id} ${wait}`);
      assert.equal(tree.filter((n) => n.type === "StoreHealth").length, 1);
      assert.doesNotMatch(words(tree), /Nothing saved yet|no longer here/);
      assert.equal(tree.some((n) => n.type === "Heading" && textIn(n) === name), id !== "00000000");
    }
  }
  state = { loaded: true, error: undefined };
  assert.match(words(open(cardId(name)).draw()), /Nothing saved yet/);
  assert.match(words(open("00000000").draw()), /no longer here/);
  state = { loaded: false, error: undefined };
  assert.equal(open(cardId(name)).draw().filter((n) => n.type === "ScreenSkeleton").length, 1);
});

test("C2.4: the filing page says it checks the preparation only while the cases load; over cases that could not be read it says that alone", async (t) => {
  const { data: app } = appStores(t, new Disk());
  await Promise.all(app.allStores.map(({ store }) => store.load()));
  const c = { ...casePageOf("p1", "G-AAAA1").draft, caseId: "G-AAAA1" };
  await app.acgmeCaseStore.update(() => [c as never]);
  let state: { loaded: boolean; error?: string } = { loaded: true, error: "Synthetic: not JSON" };
  const services = { ...app, useStore: (s: { snapshot(): object }) => (s === app.workspaceStore ? { ...s.snapshot(), ...state } : s.snapshot()) };
  const kinds = () =>
    screen("app/file/[id].tsx", app, {
      "services/data": services,
      "expo-router": { useIsFocused: () => true, useRouter: () => ({}), useLocalSearchParams: () => ({ id: "G-AAAA1" }) },
      "features/filing/AcgmeTab": { __esModule: true, default: "AcgmeTab", webViewAvailable: () => true, ACGME_START: "" },
      "content/acgme/devSite": { acgmeHostMode: () => ({ kind: "live" }), mockListUrl: () => null },
      "features/AppLock": { lockedNow: () => false, useScreenCover: () => false },
    }).draw().map((n) => (n.type === "Screen" ? `Screen ${n.props.title}` : n.type)).filter((x) => /^Screen|^StoreHealth/.test(String(x)));
  assert.deepEqual(kinds(), ["Screen File to ACGME", "StoreHealth"]);
  state = { loaded: false, error: undefined };
  assert.deepEqual(kinds(), ["Screen File to ACGME", "StoreHealth", "ScreenSkeleton"]);
});

test("S-596, D-74: a refused delete is said short at the accessibility sizes, any other reason whole", (t) => {
  t.after(() => void (textSize.scale = 1));
  let fail: (id: string, e: unknown) => void = () => {};
  const deletes = { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false, onFailed: (f: typeof fail) => ((fail = f), () => {}) };
  const { data: app } = appStores(t, new Disk());
  const said: string[] = [];
  const s = screen("features/case/usePageState.ts", app, {
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "features/case/undoDelete": { createLeaveGuard, refusedText },
    "expo-router": { useIsFocused: () => true, useNavigation: () => ({ isFocused: () => true }) },
  }, () => {});
  s.module.probe = () => void s.module.usePendingDelete(deletes, "a", undefined, (text: string) => said.push(text));
  for (const scale of [1, 3.571]) {
    textSize.scale = scale;
    s.draw("probe");
    fail("a", new Error(NOT_SAVED));
    fail("a", new Error("It is on ACGME."));
  }
  assert.deepEqual(said, [NOT_SAVED, "It is on ACGME.", "Not saved. Try again.", "It is on ACGME."]);
});

/** The Log tab's footer and what is over its lists, over a Quick Log whose state the test gives. */
function logTab(t: TestContext, state: Record<string, unknown>) {
  const timers = clock(t);
  const { data: app } = appStores(t, new Disk());
  const s = screen("features/log/QuickLog.tsx", app, {
    "features/log/quickLogState": { useQuickLogState: () => ({ acgme: true, cases: [], savedAll: [], error: null, failure: "", note: "", saved: null, removed: null, draft: null, toConfirm: [], close: { saved() {}, removed() {}, note() {} }, ...state }) },
    "features/log/logListsModel": { cardTitle: () => "Hernia" },
    "features/log/receiptModel": { receiptUndo: () => true },
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "expo-router": { useFocusEffect() {} },
  }, () => {});
  const draw = () => {
    for (let i = 0; i < 2; i++) s.draw("QuickLogProvider", { children: null });
    const drawn = (part: string) => s.draw(part, { children: null }).filter((n) => /^(Receipt|Toast|Notice|ToFinishList)$/.test(String(n.type))).map((n) => `${String(n.type)} ${n.props.part ?? n.props.message ?? ""}`.trim());
    return { footer: drawn("LogFooter"), page: drawn("default") };
  };
  return { timers, draw, state };
}

test("C2.4: no row of the Log tab's lists moves by itself: a saved case's message stays in the footer until it is closed or the tab is left", (t) => {
  const saved = { caseId: "G-AAAA1" };
  const { timers, draw } = logTab(t, { saved, savedAll: [saved] });
  const first = draw();
  assert.deepEqual(first, { footer: ["Receipt message"], page: ["Receipt rest", "ToFinishList"] });
  timers.tick(60_000);
  assert.deepEqual(draw(), first);
});

test("C2.4: a note takes the footer from a saved case's message, which goes over the lists with its Undo; when the note's time is over no row moves", (t) => {
  const saved = { caseId: "G-AAAA1" };
  const { draw, state } = logTab(t, { saved, savedAll: [saved] });
  draw();
  state.note = "Finished.";
  const noted = draw();
  assert.deepEqual(noted, { footer: ["Toast Finished."], page: ["Receipt", "ToFinishList"] });
  state.note = "";
  const after = draw();
  assert.deepEqual(after.page, noted.page);
  assert.deepEqual(after.footer, []);
  const next = { caseId: "G-AAAA2" };
  Object.assign(state, { saved: next, savedAll: [next] });
  assert.deepEqual(draw().footer, ["Receipt message"], "the next save is said in the footer again");
});

test("C2.4: at the largest text two plans removed are one short line whose Undo brings both back, and when the first one's time is over the other keeps its own", (t) => {
  t.after(() => void (textSize.scale = 1));
  const ends: (() => void)[] = [];
  const caseDeletes = createUndoDelete({ setTimer: (fn) => (ends.push(fn), () => {}), locked: () => false, onBackground: () => () => {} });
  const waiting = [["a", "Tue 22 Dec", true], ["b", "Wed 23 Dec", true], ["c", "Mon 21 Dec", false]].map(([id, when, removable]) => ({ id, when, removable }));
  const s = screen("app/(tabs)/plan/index.tsx", data, {
    "components/ui/Row": { ACCESSIBILITY_SCALE: 1.35 },
    "features/case/CaseHistory": { caseDeletes },
    "features/case/undoDelete": { DELETED_MESSAGE, refusedText },
    // C2.7: the screen asks the lock itself, for its empty state.
    "features/AppLock": { Private: "Private", useLock: () => ({ locked: false }) },
    "features/plan/planModel": { hasRemovable: () => false, planSections: () => [{ day: "Later", cards: [], waiting }] },
    "services/data": { ...data, useStore: () => ({ data: [], loaded: true, error: undefined }) },
  }, () => {});
  t.after(() => s.close());
  const toasts = () => s.draw().filter((n) => n.type === "Toast").map((n) => n.props);
  const start = (...ids: string[]) => ids.forEach((id) => caseDeletes.start(id, () => new Promise(() => {})));
  start("a", "b");
  assert.deepEqual(toasts().map((p) => p.message), ["Plan for Tue 22 Dec removed.", "Plan for Wed 23 Dec removed."], "one each at the default size");
  textSize.scale = 1.36;
  const [both, ...more] = toasts();
  assert.deepEqual([both.message, both.spoken, more.length], ["2 plans removed.", "Plan for Tue 22 Dec removed. Plan for Wed 23 Dec removed. Undo brings them all back.", 0]);
  both.onUndo();
  assert.deepEqual([caseDeletes.isPending("a"), caseDeletes.isPending("b")], [false, false]);
  assert.deepEqual(toasts(), []);
  start("a", "b");
  ends.at(-2)!();
  assert.deepEqual(toasts().map((p) => p.message), ["Plan removed."]);
  toasts()[0].onUndo();
  assert.deepEqual([caseDeletes.isPending("a"), caseDeletes.isPending("b")], [true, false], "one is being written, the other is back");
  start("b", "c");
  assert.deepEqual(toasts().map((p) => p.message), ["2 cases deleted."], "one of them was no plan");
});

test("S-112: in one column a tile is as wide as the page and its title's longest word fits it; the picture check looks for text over text", () => {
  const kit = flat("components/ui/clinical.tsx");
  assert.match(kit, /flexWrap: gridStacked\(fontScale\) \? "nowrap" : "wrap",/);
  assert.match(kit, /const word = titleFitCap\(title, usePageWidth\(\) - 64, tileTitleSize\(title\)\); const fit = gridStacked\(fontScale\) && word && word < fontScale \? word : undefined;/);
  assert.match(kit, /<Txt bold size=\{tileTitleSize\(title\)\} maxScale=\{fit\}>/);
  const shots = read("../scripts/screenshots.js");
  assert.match(shots, /overlap: await textOverlaps\(page\)/);
  assert.match(shots, /withTextOverText: shots\.filter\(\(s\) => s\.overlap\.length\)\.length,/);
  // The planted faults it must find, and the pages it must leave alone, run in Chromium: text-overlap.js --self-test.
  assert.equal((read("../scripts/text-overlap.js").match(/^  \["[^"]+", `.*`, [01]\],$/gm) ?? []).length, 10);
});

test("C2.4: the flow tube is one geometry, and Gas's mark is drawn from it", () => {
  // C2.7 (T-C2.7), table procedure: `gap` is new, the space to the words beside a tube; the rest is as it was.
  assert.deepEqual(tube, { track: 6, radius: 3, float: 10, ring: 2, gap: 10, tick: { width: 2, height: 14 } });
  assert.equal(tube.radius * 2, tube.track, "round ends");
  const mark = screen("components/ui/GasMark.tsx", data, { "react-native-svg": { __esModule: true, default: "Svg", Circle: "Circle", Rect: "Rect" } }).draw("GasMark");
  const [track, fill] = mark.filter((n) => n.type === "Rect").map((n) => n.props);
  const [ring, float] = mark.filter((n) => n.type === "Circle").map((n) => n.props);
  assert.deepEqual([track.width, track.rx, fill.width, float.r * 2, ring.r - float.r], [tube.track, tube.radius, tube.track, tube.float, tube.ring]);
  assert.equal(float.cy, fill.y, "the float rides on the level");
});

test("H-02, B-15: every drawing made in code has its credit, is hidden from VoiceOver and names no gradient", () => {
  const spots = read("components/ui/spots.tsx");
  const names = [...spots.slice(0, spots.indexOf("as const")).matchAll(/"(\w+)"/g)].map((m) => m[1]).filter((n) => spots.includes(`    ${n}: (`));
  assert.deepEqual(names, ["clipboard", "logbook", "star", "person", "magnifier", "tray"]);
  assert.deepEqual(drawnArt.filter((d) => d.file.endsWith("spots.tsx")).map((d) => d.name as string), names);
  for (const d of drawnArt) {
    assert.ok(read(d.file).includes(d.name), d.name);
    assert.equal(d.licence, "Original (Gas)");
  }
  // Every drawing in the kit: a file that draws with react-native-svg's shapes and is no icon.
  const art = ["GasMark.tsx", "PlanArt.tsx", "spots.tsx"].map((f) => `components/ui/${f}`);
  assert.deepEqual([...new Set(drawnArt.map((d) => d.file as string))].sort(), art);
  for (const f of ["components/ui/GasMark.tsx", "components/ui/spots.tsx"]) {
    assert.match(read(f), /<View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">/, f);
    assert.doesNotMatch(read(f), /LinearGradient|RadialGradient|<Text|"#|reanimated|Animated/, f);
    assert.deepEqual([...new Set(read(f).match(/t\.tones\.(\w+)/g))], ["t.tones.slate"], f);
  }
});

test("S-116: the page that failed shows Crisis first, then Gas's mark, what happened, Try again and recovery; a drawing that fails is left out, and nothing is sent", () => {
  const net = flat("features/SafetyNet.tsx");
  const fallback = net.slice(net.indexOf("function Fallback("), net.indexOf("export function SafetyNet"));
  const order = ["<CrisisChip />", "<Quiet> <GasMark /> </Quiet>", "{FALLBACK_TITLE}", "{text}", "title={TRY_AGAIN}", "title={OPEN_RECOVERY}"].map((x) => fallback.indexOf(x));
  assert.ok(order.every((x) => x > 0), String(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(net, /class Quiet .{0,80}? \{ state = \{ failed: false \}; static getDerivedStateFromError\(\) \{ return \{ failed: true \}; \}/);
  assert.match(net, /import \{ GasMark \} from "\.\.\/components\/ui\/GasMark";/);
  // D-07: an error's words can hold a case's name.
  assert.doesNotMatch(fallback, /[Rr]eport|mailto|fetch\(|Share\b/);
});

test("C2.4 (lead, reviewer's rows): a note that asks for something stays; a refused Restore is short at the accessibility sizes; a session that cannot be read ends the wait", () => {
  assert.match(flat("features/log/quickLogState.ts"), /setNote\(finishedNote\([^;]*BY_WORD : CHECK_LIST\), undefined, false, true\);/);
  assert.match(flat("features/case/FinishCase.tsx"), /\.catch\(\(e: unknown\) => setMessage\(refusalAt\(window, e\), undefined, false, true\)\)/);
  assert.match(flat("features/useAccount.ts"), /currentEmail\(client\)\.then\( \(email\) => .*?, .*?\(\) => live && setState\(\(s\) => \(\{ \.\.\.s, loaded: true \}\)\), \);/);
});

test("C2.4 (round 2's reader): a message with a cross fits itself: at the largest text a long one takes at most 40% of the window, at the default size nothing changes", (t) => {
  t.after(() => void (textSize.scale = 1));
  const native = { Animated: { Value: class { setValue() {} }, View: "AnimatedView" }, Platform: { OS: "ios" }, AccessibilityInfo: { announceForAccessibility() {} }, Text: "Text", View: "View", useWindowDimensions: () => ({ width: 375, height: 667, fontScale: textSize.scale }) };
  const toast = (props: object) => screen("components/ui/Toast.tsx", data, { "react-native": native, "components/ui/Txt": { capAt: (n?: number) => (n === undefined ? {} : { maxFontSizeMultiplier: n }), largeContent: () => ({}) } }).draw("Toast", props);
  const cap = (props: object) => toast(props).filter((n) => n.type === "Text").map((n) => n.props.maxFontSizeMultiplier as number | undefined);
  const long = "Added 14 checklist items from Pyeloplasty and open pyelolithotomy or ureterolithotomy.";
  textSize.scale = 3.571;
  const [words] = cap({ message: long, onClose() {} });
  assert.ok(Number(words) >= 1 && Number(words) < 3.571, String(words));
  assert.equal(cap({ message: long })[0], undefined, "one that leaves by itself keeps the phone's size");
  assert.equal(cap({ message: long, onClose() {}, maxScale: 1.2 })[0], 1.2, "its owner's cap wins");
  assert.equal(cap({ message: long, onClose() {}, inPage: true })[0], undefined, "one drawn in the page scrolls with it");
  // An action too wide to stand beside the words goes under them; it is no reason for the smallest text.
  textSize.scale = 1.235;
  assert.equal(cap({ message: "Saved G-8M4R2.", action: { title: "File now on ACGME", onPress() {} }, onClose() {} })[0], undefined);
  textSize.scale = 1;
  assert.equal(cap({ message: long, onClose() {} })[0], undefined);
});
