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
  followSavedNotes,
  notesToPersist,
  notesToSave,
  stillEdited,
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

test("S-075: the CasePage delete action goes through confirmDelete and returns early on no", () => {
  const src = source("case");
  const at = src.indexOf('title="Delete this case"');
  assert.ok(at > 0);
  const action = src.slice(at, src.indexOf("onDeleted?.()", at));
  const ask = action.indexOf("await confirmDelete(");
  const early = action.indexOf("if (!sure) return;");
  const remove = action.indexOf("workspaceStore.update((v) => v.filter((x) => x.id !== c.id))");
  assert.ok(ask > 0 && early > ask && remove > early, "ask, return early, then delete");
  assert.match(action, /os: Platform\.OS/);
  assert.match(action, /Alert\.alert\(title, message, buttons\)/);
  assert.match(action, /confirm: browserConfirm\(\)/);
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
function caseNotesField(saved: string) {
  const s = {
    saved,
    shown: saved as string | undefined,
    text: saved,
    edited: false,
    lastSent: undefined as string | undefined,
    writes: [] as string[],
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
      s.writes.push(typed);
      s.saved = typed;
      s.text = typed;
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
