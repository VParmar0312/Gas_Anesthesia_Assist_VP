// S-075 (U1.5): two ways a case lost work. "Delete this case" deleted at once, and typed notes were lost unless
// "Save notes" was tapped. The fakes below stand in for Alert.alert and the browser's confirm().
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  browserConfirm,
  confirmDelete,
  DELETE_MESSAGE,
  DELETE_TITLE,
  type ConfirmButton,
} from "../features/case/confirmDelete";
import {
  EARLIER_NOTES_NOT_SAVED,
  followSavedNotes,
  notesToPersist,
  notesToSave,
  startingNotes,
  stillEdited,
  type UnsavedNotes,
} from "../features/case/notesToSave";
import { fileText, source } from "./helpers/source";

/** The CasePage action, as written there: ask, return early on no, else delete. */
async function deleteAction(ask: () => Promise<boolean>, store: string[], id: string) {
  const sure = await ask();
  if (!sure) return store;
  return store.filter((x) => x !== id);
}

function fakeAlert() {
  const calls: { title: string; message: string; buttons: ConfirmButton[] }[] = [];
  return {
    calls,
    alert: (title: string, message: string, buttons: ConfirmButton[]) => {
      calls.push({ title, message, buttons });
    },
    press(text: string) {
      const b = calls.at(-1)!.buttons.find((x) => x.text === text);
      assert.ok(b, `button ${text}`);
      b.onPress?.();
    },
  };
}

test("S-075: on iOS nothing is deleted until Delete is pressed; Cancel keeps the case", async () => {
  const cases = ["case-a", "case-b"];
  const a = fakeAlert();
  let confirmed = 0;
  const pending = deleteAction(
    () => confirmDelete({ os: "ios", alert: a.alert, confirm: () => (confirmed++, true) }),
    cases,
    "case-a",
  );
  let done: string[] | undefined;
  void pending.then((v) => (done = v));
  await new Promise((r) => setImmediate(r));
  assert.equal(done, undefined, "still waiting on the alert");
  assert.equal(confirmed, 0, "iOS uses the alert, not confirm()");
  assert.equal(a.calls.length, 1);
  assert.deepEqual(
    a.calls[0].buttons.map((b) => [b.text, b.style]),
    [
      ["Cancel", "cancel"],
      ["Delete", "destructive"],
    ],
  );
  a.press("Delete");
  assert.deepEqual(await pending, ["case-b"]);

  const b = fakeAlert();
  const kept = deleteAction(() => confirmDelete({ os: "ios", alert: b.alert }), cases, "case-a");
  b.press("Cancel");
  assert.deepEqual(await kept, cases);
});

test("S-075: on the web confirm() decides; false keeps the case", async () => {
  const cases = ["case-a"];
  const a = fakeAlert();
  const asked: string[] = [];
  const no = (m: string) => (asked.push(m), false);
  assert.deepEqual(await deleteAction(() => confirmDelete({ os: "web", alert: a.alert, confirm: no }), cases, "case-a"), cases);
  assert.equal(a.calls.length, 0, "the web does not use Alert");
  assert.deepEqual(asked, [`${DELETE_TITLE} ${DELETE_MESSAGE}`]);
  const yes = () => true;
  assert.deepEqual(await deleteAction(() => confirmDelete({ os: "web", alert: a.alert, confirm: yes }), cases, "case-a"), []);
  // No confirm() on a native platform other than iOS: the alert asks rather than deleting unasked.
  const c = fakeAlert();
  const android = confirmDelete({ os: "android", alert: c.alert });
  c.press("Cancel");
  assert.equal(await android, false);
});

test("S-075: the delete question is generic, since the iOS alert can show over the lock (B-14b)", () => {
  assert.equal(DELETE_TITLE, "Delete this case?");
  assert.equal(DELETE_MESSAGE, "This cannot be undone.");
  const lib = fileText("features/case/confirmDelete.ts");
  assert.doesNotMatch(lib, /from "react-native"/, "pure module");
  assert.doesNotMatch(lib, /\bc\.(draft|notes|title|procedure)\b/);
  // browserConfirm binds confirm() to its scope and is absent where there is none.
  const scope = {
    confirm(this: unknown, m: string) {
      return this === scope && m === "x";
    },
  };
  assert.equal(browserConfirm(scope)!("x"), true);
  assert.equal(browserConfirm({}), undefined);
});

// U2.7 (S-004): the case page now deletes through the Undo window (features/case/undoDelete.ts, its own tests in
// case-undo-delete.test.ts) instead of the question; confirmDelete and its tests above stay as the module they were.
test("U2.7: the CasePage delete action removes nothing at once; the store write runs only as the Undo window's commit", () => {
  const src = source("case");
  const at = src.indexOf('title="Delete this case"');
  assert.ok(at > 0);
  const action = src.slice(at, src.indexOf("onDeleted?.()", at));
  const start = action.indexOf("caseDeletes.start(c.id, async () => {");
  const remove = action.indexOf("removePage(c.id, workspaceStore, acgmeCaseStore, trashStore, maybeSent)");
  assert.ok(start > 0 && remove > start, "start the window, then delete inside its commit");
  assert.equal(action.split(/removePage\(|workspaceStore\.update\(/).length - 1, 1, "one store write, inside the commit");
  assert.doesNotMatch(src, /await confirmDelete\(/, "no question before the window");
});

test("S-111: a Delete pressed after the lock engages under the open alert deletes nothing", async () => {
  const cases = ["case-a", "case-b"];
  let locked = false;
  const a = fakeAlert();
  const pending = deleteAction(
    () => confirmDelete({ os: "ios", alert: a.alert, locked: () => locked }),
    cases,
    "case-a",
  );
  // The alert is open; Gas times out and locks (or is covered) before Delete is pressed.
  locked = true;
  a.press("Delete");
  assert.deepEqual(await pending, cases, "the case survives");

  // Unlocked, the same press deletes, as before.
  locked = false;
  const b = fakeAlert();
  const gone = deleteAction(() => confirmDelete({ os: "ios", alert: b.alert, locked: () => locked }), cases, "case-a");
  b.press("Delete");
  assert.deepEqual(await gone, ["case-b"]);

  // The web asks with confirm(); a lock read after it still says no (the web has no lock, so lockedNow is false there).
  assert.equal(await confirmDelete({ os: "web", alert: a.alert, confirm: () => true, locked: () => true }), false);
  assert.equal(await confirmDelete({ os: "web", alert: a.alert, confirm: () => true, locked: () => false }), true);
});

test("S-111: Gas going to the background while the alert is open answers no; a later Delete changes nothing", async () => {
  const cases = ["case-a", "case-b"];
  const listeners = new Set<() => void>();
  let subscribed = 0;
  const onBackground = (cb: () => void) => {
    subscribed++;
    listeners.add(cb);
    return () => listeners.delete(cb);
  };
  const a = fakeAlert();
  let done: string[] | undefined;
  const pending = deleteAction(() => confirmDelete({ os: "ios", alert: a.alert, onBackground }), cases, "case-a");
  void pending.then((v) => (done = v));
  await new Promise((r) => setImmediate(r));
  assert.equal(subscribed, 1, "subscribed while the alert is open");
  assert.equal(listeners.size, 1);
  for (const cb of [...listeners]) cb();
  assert.equal(listeners.size, 0, "unsubscribed once answered");
  a.press("Delete");
  assert.deepEqual(await pending, cases, "the case survives");
  assert.deepEqual(done, cases);

  // Either button also removes the subscription.
  for (const text of ["Cancel", "Delete"]) {
    const b = fakeAlert();
    const p = confirmDelete({ os: "ios", alert: b.alert, onBackground });
    assert.equal(listeners.size, 1);
    b.press(text);
    assert.equal(await p, text === "Delete");
    assert.equal(listeners.size, 0, text);
  }
});

test("U2.7 (S-111): the case page's delete window reads the lock and the background; the commit checks the lock", () => {
  const src = source("case");
  const at = src.indexOf("export const caseDeletes = createUndoDelete({");
  assert.ok(at > 0);
  const deps = src.slice(at, src.indexOf("});", at));
  assert.match(deps, /locked: lockedNow,/);
  assert.match(
    deps,
    /onBackground: \(cb\) => \{\s*const sub = AppState\.addEventListener\(\s*"change",\s*\(s\) => s === "background" && cb\(\),\s*\);\s*return \(\) => sub\.remove\(\);\s*\}/,
  );
  // The window itself: Delete refused while locked; the commit keeps the case when it finds Gas locked.
  const lib = fileText("features/case/undoDelete.ts");
  assert.match(lib, /start\(id: string, commit: \(\) => unknown\): boolean \{\s*if \(locked\(\) \|\| pending\.has\(id\)\) return false;/);
  assert.match(lib, /if \(locked\(\)\) \{\s*keep\(id\);\s*return;\s*\}\s*entry\.state = "committing";/);
  assert.match(src, /import \{ lockedNow \} from "\.\.\/AppLock";/);
  // lockedNow reads the lock session outside a render: locked, or covered while Gas is not in front.
  assert.match(
    fileText("features/AppLock.tsx"),
    /export const lockedNow = \(\) => \{\s*const s = session\.snapshot\(\);\s*return s\.locked \|\| s\.hidden;\s*\};/,
  );
});

test("S-075: notesToSave saves only text that differs from the saved notes and from the last text sent", () => {
  assert.equal(notesToSave("", undefined), null);
  assert.equal(notesToSave("same", "same"), null);
  assert.equal(notesToSave("new text", "old"), "new text");
  assert.equal(notesToSave("typed", undefined), "typed");
  assert.equal(notesToSave("", "old"), "", "clearing the notes is a save");
  // Leaving the page after a blur save does not save the same typed text twice.
  assert.equal(notesToSave("typed with a name", "typed with a", "typed with a name"), null);
  assert.equal(notesToSave("typed again", "typed with a", "typed with a name"), "typed again");
});

test("S-075: a field that was not edited never saves on its own, so notes added elsewhere stay", () => {
  // The OR tab stays mounted with the field holding "Synthetic plan". A drug page then adds a dose line to the saved
  // notes (S-054). Leaving the page must not save the old copy over it.
  const old = "Synthetic plan";
  const withDose = "Synthetic plan\nSynthetic dose line";
  assert.equal(notesToPersist({ edited: false, text: old, saved: withDose }), null);
  assert.equal(notesToPersist({ edited: false, text: old, saved: withDose, lastSent: undefined }), null);
  // The field then follows the saved notes, so the dose line shows and the button does not.
  assert.equal(followSavedNotes(false, old, withDose), withDose);
  assert.equal(followSavedNotes(false, old, undefined), "");
  // Typing is kept and saved.
  assert.equal(followSavedNotes(true, "Synthetic plan, typed", withDose), "Synthetic plan, typed");
  assert.equal(notesToPersist({ edited: true, text: "Synthetic plan, typed", saved: withDose }), "Synthetic plan, typed");
  // Edited but nothing new to send: no save.
  assert.equal(notesToPersist({ edited: true, text: withDose, saved: withDose }), null);
  assert.equal(notesToPersist({ edited: true, text: "x", saved: "y", lastSent: "x" }), null);
});

test("S-075: case notes save on blur, when the page loses focus, and on unmount, through one persist", () => {
  const src = source("case");
  const notes = src.slice(src.indexOf("function CaseNotes("), src.indexOf("function FinishCase("));
  assert.match(notes, /const persist = useCallback\(/);
  assert.match(notes, /onBlur=\{\(\) => void persist\(text\)\}/);
  assert.match(notes, /navigation\.addListener\("blur", \(\) => \{\s*void persist\(\);/);
  // Unmount flush: the effect's cleanup saves what the ref holds.
  assert.match(notes, /return \(\) => \{\s*off\(\);\s*mounted\.current = false;[\s\S]*?void persist\(\);\s*\};/);
  assert.match(notes, /latest\.current = \{ text, staff, notes: c\.notes \}/);
  // Only typing since the last save is saved; an unedited field follows the saved notes instead.
  assert.match(notes, /const typed = notesToPersist\(\{\s*edited: edited\.current,/);
  assert.match(notes, /lastSent\.current = typed;\s*edited\.current = false;/);
  assert.match(notes, /onChange=\{\(v\) => \{[\s\S]*?edited\.current = true;[\s\S]*?setSaid\(""\);[\s\S]*?setText\(v\);/);
  assert.match(
    notes,
    /const before = shownNotes\.current;\s*shownNotes\.current = c\.notes;\s*setText\(\(now\) => followSavedNotes\(edited\.current, now, c\.notes, before\)\);\s*\}, \[c\.notes\]\);/,
  );
  // A save that finds nothing to send clears "edited" unless typing to save remains.
  assert.match(
    notes,
    /if \(typed === null\) \{[\s\S]*?edited\.current = stillEdited\(\{ edited: edited\.current, \.\.\.field \}\);\s*return;\s*\}/,
  );
  // De-identification stays on every path (D-07), and the button and its message stay.
  assert.equal((notes.match(/setCaseNotes\(/g) ?? []).length, 1);
  assert.match(notes, /title="Save notes" action=\{\(\) => persist\(text\)\}/);
  assert.match(notes, /"Saved\."/);
  assert.doesNotMatch(notes, /usePreventRemove|preventDefault/, "leaving is never blocked");
});

/**
 * The CaseNotes field as CasePage runs it (persist, the onChange handler and the saved-notes effect), with the store
 * reduced to one string. The source pins above hold CasePage to these steps.
 */
function caseNotesField(saved: string, unsaved: Map<string, UnsavedNotes> = new Map(), id = "case-a") {
  // S-111: the field starts from text a refused save left in memory, still edited, only while the saved notes are the
  // ones it was typed over; the entry is then cleared.
  const start = startingNotes(unsaved.get(id), saved);
  unsaved.delete(id);
  const s = {
    saved,
    shown: saved as string | undefined,
    text: start.text,
    edited: start.edited,
    earlierNotSaved: start.dropped,
    lastSent: undefined as string | undefined,
    writes: [] as string[],
    /** S-111: the phone refuses writes (full disk, storage unavailable). */
    refuse: false,
    mounted: true,
    notSaved: false,
  };
  return {
    s,
    type(v: string) {
      s.lastSent = undefined;
      s.edited = true;
      s.text = v;
    },
    /** Blur of the field, blur of the page, or the unmount flush. */
    persist() {
      const field = { text: s.text, saved: s.saved, lastSent: s.lastSent };
      const typed = notesToPersist({ edited: s.edited, ...field });
      if (typed === null) {
        s.edited = stillEdited({ edited: s.edited, ...field });
        return;
      }
      s.lastSent = typed;
      s.edited = false;
      if (s.refuse) {
        // S-111: the refusal is caught, never thrown; the typing stays edited for the next save.
        s.edited = true;
        s.lastSent = undefined;
        if (s.mounted) s.notSaved = true;
        else unsaved.set(id, { typed, base: field.saved });
        return;
      }
      s.writes.push(typed);
      s.saved = typed;
      s.text = typed;
      unsaved.delete(id);
      if (s.mounted) {
        s.notSaved = false;
        s.earlierNotSaved = false;
      }
    },
    /** The page goes: the cleanup marks it unmounted, then flushes. */
    unmount() {
      s.mounted = false;
      this.persist();
    },
    /** Notes changed elsewhere, such as a dose line added from a drug page (S-054). */
    savedChanged(v: string) {
      const before = s.shown;
      s.shown = v;
      s.saved = v;
      s.text = followSavedNotes(s.edited, s.text, v, before);
    },
  };
}

test("S-075: typing reverted to the saved notes never writes over notes added elsewhere", () => {
  const plan = "Synthetic plan";
  const withDose = "Synthetic plan\nSynthetic dose line";

  // Typed one character and deleted it; the field blurs (leaving for the drug page), the dose line is added there,
  // and the case page is left again (page blur, then unmount).
  const a = caseNotesField(plan);
  a.type(plan + "x");
  a.type(plan);
  a.persist();
  assert.equal(a.s.edited, false, "a save with nothing to send clears edited");
  a.savedChanged(withDose);
  assert.equal(a.s.text, withDose, "the field shows the dose line");
  a.persist();
  a.persist();
  assert.deepEqual(a.s.writes, [], "nothing is persisted");
  assert.equal(a.s.saved, withDose);

  // The same with no save between the revert and the change elsewhere: the field still equals the notes it showed.
  const b = caseNotesField(plan);
  b.type(plan + "x");
  b.type(plan);
  b.savedChanged(withDose);
  assert.equal(b.s.text, withDose);
  b.persist();
  assert.deepEqual(b.s.writes, [], "nothing is persisted");
  assert.equal(b.s.saved, withDose);
  assert.equal(b.s.edited, false);

  // Real typing is still kept and saved (the resident's text wins, as before).
  const c = caseNotesField(plan);
  c.type(plan + ", typed");
  c.savedChanged(withDose);
  assert.equal(c.s.text, plan + ", typed");
  c.persist();
  assert.deepEqual(c.s.writes, [plan + ", typed"]);
});

test("S-111: a refused automatic save keeps the typed text, edited, on the page and after it has gone", () => {
  const plan = "Synthetic plan";
  const typed = "Synthetic plan, typed before leaving";
  const unsaved = new Map<string, UnsavedNotes>();

  // On the page: the refusal shows, the text stays and stays edited, and the next save writes it.
  const a = caseNotesField(plan, unsaved);
  a.type(typed);
  a.s.refuse = true;
  a.persist();
  assert.equal(a.s.notSaved, true, "the refusal shows next to the field");
  assert.equal(a.s.text, typed);
  assert.equal(a.s.edited, true);
  assert.deepEqual(a.s.writes, []);
  a.s.refuse = false;
  a.persist();
  assert.deepEqual(a.s.writes, [typed]);
  assert.equal(a.s.notSaved, false);
  assert.equal(unsaved.size, 0, "nothing waits in memory while the page is open");

  // Leaving: the unmount flush is refused, so the text waits in memory and the page starts from it on its return.
  const b = caseNotesField(plan, unsaved);
  b.type(typed);
  b.s.refuse = true;
  b.unmount();
  assert.deepEqual(unsaved.get("case-a"), { typed, base: plan });
  const back = caseNotesField(plan, unsaved);
  assert.equal(back.s.text, typed, "the typed text is back in the field");
  assert.equal(back.s.edited, true, "and still edited, so it saves");
  assert.equal(unsaved.size, 0, "the field holds it now");
  back.persist();
  assert.deepEqual(back.s.writes, [typed]);
});

test("S-111: typing left in memory by a refused save never writes over notes saved since", () => {
  const plan = "Synthetic plan";
  const typed = "Synthetic plan, typed before leaving";
  const withDose = "Synthetic plan\nSynthetic dose line";

  // The case page's unmount flush is refused; then a dose line is added from a drug page (S-054); then the case page
  // opens again. The newer notes win, the field says the earlier typing was not saved, and no save drops the dose line.
  const unsaved = new Map<string, UnsavedNotes>();
  const a = caseNotesField(plan, unsaved);
  a.type(typed);
  a.s.refuse = true;
  a.unmount();
  assert.deepEqual(unsaved.get("case-a"), { typed, base: plan });
  const back = caseNotesField(withDose, unsaved);
  assert.equal(back.s.text, withDose, "the field shows the notes saved since");
  assert.equal(back.s.edited, false, "and holds no typing of its own");
  assert.equal(back.s.earlierNotSaved, true, "the earlier typing shows as not saved");
  assert.equal(unsaved.size, 0, "the stale copy is gone");
  back.persist();
  back.unmount();
  assert.deepEqual(back.s.writes, [], "nothing is written over the dose line");
  assert.equal(back.s.saved, withDose);

  // Newer notes saved for the same case from the case on another tab (CasePage mounts on the OR tab too) clear the
  // waiting copy at once, so it can never come back over them.
  const unsaved2 = new Map<string, UnsavedNotes>();
  const orTab = caseNotesField(plan, unsaved2);
  const page = caseNotesField(plan, unsaved2);
  page.type(typed);
  page.s.refuse = true;
  page.unmount();
  assert.equal(unsaved2.size, 1);
  const newer = "Synthetic plan, newer notes";
  orTab.type(newer);
  orTab.persist();
  assert.deepEqual(orTab.s.writes, [newer]);
  assert.equal(unsaved2.size, 0, "a successful save clears the waiting copy");
  const again = caseNotesField(newer, unsaved2);
  assert.equal(again.s.text, newer);
  assert.equal(again.s.earlierNotSaved, false);
  again.unmount();
  assert.deepEqual(again.s.writes, []);

  // The pure rule itself.
  assert.deepEqual(startingNotes({ typed, base: plan }, plan), { text: typed, edited: true, dropped: false });
  assert.deepEqual(startingNotes({ typed, base: undefined }, ""), { text: typed, edited: true, dropped: false });
  assert.deepEqual(startingNotes({ typed, base: plan }, withDose), { text: withDose, edited: false, dropped: true });
  assert.deepEqual(startingNotes(undefined, plan), { text: plan, edited: false, dropped: false });
});

test("S-111: CaseNotes catches a refused save instead of throwing, and keeps the text in memory only", () => {
  const src = source("case");
  const notes = src.slice(src.indexOf("function CaseNotes("), src.indexOf("function FinishCase("));
  const caught = notes.slice(notes.indexOf("} catch {"), notes.indexOf("if (!mounted.current) return;"));
  assert.ok(caught.length > 0, "the catch block");
  assert.doesNotMatch(caught, /\bthrow\b/, "no save path throws (they are called with void)");
  assert.match(caught, /edited\.current = true;\s*lastSent\.current = undefined;/);
  assert.match(
    caught,
    /if \(mounted\.current\) \{\s*setNotSaved\(true\);\s*feel\("saveFailed"\);\s*\} else unsavedNotes\.set\(id, \{ typed, base: field\.saved \}\);\s*return;/,
  );
  assert.match(notes, /<Notice error>\{storeWriteText\(\["cases"\]\)\}<\/Notice>/);
  // The page starts from the waiting text only while the saved notes are the ones it was typed over (startingNotes),
  // and takes it out of memory once mounted; any successful save clears it too.
  assert.match(notes, /const \[start\] = useState\(\(\) => startingNotes\(unsavedNotes\.get\(c\.id\), c\.notes\)\);/);
  assert.match(notes, /const \[text, setText\] = useState\(start\.text\);/);
  assert.match(notes, /const edited = useRef\(start\.edited\);/);
  assert.match(notes, /useState\(start\.dropped\)/);
  assert.match(notes, /mounted\.current = true;[\s\S]{0,200}?unsavedNotes\.delete\(id\);/);
  const afterSave = notes.slice(notes.indexOf("} catch {"));
  assert.match(afterSave, /return;\s*\}\s*\/\/[^\n]*\n\s*unsavedNotes\.delete\(id\);\s*if \(!mounted\.current\) return;/);
  // Memory only: the text is not yet de-identified (D-07), so it never goes to storage.
  assert.match(src, /const unsavedNotes = new Map<string, UnsavedNotes>\(\);/);
  const uses = src.match(/unsavedNotes\.\w+/g) ?? [];
  assert.deepEqual([...new Set(uses)].sort(), ["unsavedNotes.delete", "unsavedNotes.get", "unsavedNotes.set"]);
  assert.match(fileText("app/case/[id].tsx"), /<StoreHealth \/>/, "the store's own notice stays");
});

test("S-113: dropped earlier typing has its own notice; the refused-write notice shows only for a refused save", () => {
  const src = source("case");
  const notes = src.slice(src.indexOf("function CaseNotes("), src.indexOf("function FinishCase("));
  const refused = notes.indexOf('<Notice error>{storeWriteText(["cases"])}</Notice>');
  assert.ok(refused > 0, "the refused-write notice");
  // Its condition: from the last "{" that opens the JSX expression to the notice itself.
  const condition = notes.slice(notes.lastIndexOf("\n      {", refused), refused);
  assert.match(condition, /notSaved && text !== \(c\.notes \?\? ""\)/);
  assert.doesNotMatch(condition, /earlierNotSaved/, "dropped earlier typing is not a refused write");
  assert.match(notes, /\{earlierNotSaved \? <Notice error>\{EARLIER_NOTES_NOT_SAVED\}<\/Notice> : null\}/);
  assert.equal((notes.match(/storeWriteText\(/g) ?? []).length, 1, "one refused-write notice");
  // The words say the earlier typing was not kept and the newer notes are shown; they never ask to retry or free space.
  assert.doesNotMatch(EARLIER_NOTES_NOT_SAVED, /storage|try again/i);
  assert.match(EARLIER_NOTES_NOT_SAVED, /could not be saved/);
  assert.match(EARLIER_NOTES_NOT_SAVED, /saved since are shown/);
});

test("S-113: deleting a case also drops typed notes a refused save left in memory for it", () => {
  const src = source("case");
  const at = src.indexOf('title="Delete this case"');
  assert.ok(at > 0);
  const action = src.slice(at, src.indexOf("onDeleted?.()", at) + "onDeleted?.()".length);
  const remove = action.indexOf("await removePage(c.id, workspaceStore, acgmeCaseStore, trashStore, maybeSent);");
  const forget = action.indexOf("unsavedNotes.delete(c.id);");
  const done = action.indexOf("onDeleted?.()");
  assert.ok(remove > 0 && forget > remove && done > forget, "delete the case, forget its waiting notes, then leave");
  // U2.7: nothing is forgotten when the delete is undone, locked or left: all three live in the window, and this runs
  // only as its commit.
  const start = action.indexOf("caseDeletes.start(c.id, async () => {");
  assert.ok(start > 0 && start < remove, "inside the Undo window's commit");

  // The model: a refused unmount flush leaves typing in memory; the case is deleted; a new case that reuses the
  // page (or the same id, as a restore would) never starts from the deleted case's text.
  const unsaved = new Map<string, UnsavedNotes>();
  const a = caseNotesField("Synthetic plan", unsaved);
  a.type("Synthetic plan, typed before deleting");
  a.s.refuse = true;
  a.unmount();
  assert.equal(unsaved.size, 1);
  unsaved.delete("case-a"); // the delete action
  const again = caseNotesField("", unsaved);
  assert.equal(again.s.text, "");
  assert.equal(again.s.edited, false);
  assert.equal(again.s.earlierNotSaved, false);
});

test("S-111: case notes also save when Gas goes to the background or turns inactive, and stop listening on unmount", () => {
  const src = source("case");
  const notes = src.slice(src.indexOf("function CaseNotes("), src.indexOf("function FinishCase("));
  assert.match(
    notes,
    /const sub = AppState\.addEventListener\("change", \(s\) => \{\s*if \(s === "background" \|\| s === "inactive"\) void persist\(\);\s*\}\);/,
  );
  assert.match(notes, /return \(\) => \{\s*off\(\);\s*mounted\.current = false;\s*sub\.remove\(\);[\s\S]*?void persist\(\);\s*\};/);
  assert.equal((notes.match(/setCaseNotes\(/g) ?? []).length, 1, "the same persist, so de-identification stays");
});

test("S-075: edited never stays set while the text equals what was last saved or sent", () => {
  // Reverted to the saved notes.
  assert.equal(stillEdited({ edited: true, text: "Synthetic plan", saved: "Synthetic plan" }), false);
  assert.equal(stillEdited({ edited: true, text: "", saved: undefined }), false);
  // Already sent (de-identification made the saved notes differ from the typed text).
  assert.equal(stillEdited({ edited: true, text: "typed", saved: "typ", lastSent: "typed" }), false);
  // Typing to save remains, or nothing was edited.
  assert.equal(stillEdited({ edited: true, text: "new", saved: "old" }), true);
  assert.equal(stillEdited({ edited: false, text: "new", saved: "old" }), false);
  // Follow when the text still equals the notes shown before the change; keep real typing.
  assert.equal(followSavedNotes(true, "Synthetic plan", "Synthetic plan\nline", "Synthetic plan"), "Synthetic plan\nline");
  assert.equal(followSavedNotes(true, "Synthetic plan, typed", "Synthetic plan\nline", "Synthetic plan"), "Synthetic plan, typed");
  assert.equal(followSavedNotes(true, "", "line", undefined), "line", "an emptied field that had no notes follows");
});
