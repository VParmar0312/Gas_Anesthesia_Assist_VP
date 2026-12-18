// U2.7 (S-004): "Delete this case" waits out an Undo window instead of asking first. The fakes below stand in for
// setTimeout, the app lock (lockedNow) and AppState going to the background.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createLeaveGuard,
  createUndoDelete,
  DELETED_MESSAGE,
  UNDO_DELETE_MS,
} from "../features/case/undoDelete";
import { fileText, source } from "./helpers/source";

function rig() {
  const timers = new Map<number, { fn: () => void; ms: number }>();
  let nextTimer = 0;
  const background = new Set<() => void>();
  const state = { locked: false };
  const store = ["case-a", "case-b"];
  const done: string[] = [];
  const u = createUndoDelete({
    setTimer: (fn, ms) => {
      const id = nextTimer++;
      timers.set(id, { fn, ms });
      return () => timers.delete(id);
    },
    locked: () => state.locked,
    onBackground: (cb) => {
      background.add(cb);
      return () => background.delete(cb);
    },
  });
  const commit = (id: string) => async () => {
    const at = store.indexOf(id);
    if (at >= 0) store.splice(at, 1);
    done.push(id);
  };
  const fire = async () => {
    for (const [k, t] of [...timers]) {
      timers.delete(k);
      t.fn();
    }
    // Let the commit's promise chain settle.
    for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  };
  const leave = () => [...background].forEach((cb) => cb());
  return { u, timers, background, state, store, done, commit, fire, leave };
}

test("U2.7: Delete waits about 6 s, then the case is removed; Undo in the window keeps it", async () => {
  assert.equal(DELETED_MESSAGE, "Case deleted.");
  assert.ok(UNDO_DELETE_MS >= 5000 && UNDO_DELETE_MS <= 10000, String(UNDO_DELETE_MS));
  const r = rig();
  assert.equal(r.u.start("case-a", r.commit("case-a")), true);
  assert.equal(r.u.isPending("case-a"), true);
  assert.equal(r.u.isWaiting("case-a"), true);
  assert.deepEqual([...r.timers.values()].map((t) => t.ms), [UNDO_DELETE_MS]);
  assert.deepEqual(r.store, ["case-a", "case-b"], "nothing is removed during the window");
  // Restorable from the toast.
  assert.equal(r.u.undo("case-a"), true);
  assert.equal(r.u.isPending("case-a"), false);
  assert.equal(r.timers.size, 0, "the timer is cancelled");
  assert.equal(r.background.size, 0, "the background listener is removed");
  await r.fire();
  assert.deepEqual(r.store, ["case-a", "case-b"]);
  assert.deepEqual(r.done, []);

  // Without Undo, the window ends and the case goes; a second Delete while waiting starts nothing new.
  assert.equal(r.u.start("case-a", r.commit("case-a")), true);
  assert.equal(r.u.start("case-a", r.commit("case-a")), false);
  await r.fire();
  assert.deepEqual(r.store, ["case-b"]);
  assert.deepEqual(r.done, ["case-a"]);
  assert.equal(r.u.isPending("case-a"), false);
  assert.equal(r.u.undo("case-a"), false, "nothing left to undo");
});

test("U2.7: Delete pressed while Gas is locked does nothing", async () => {
  const r = rig();
  r.state.locked = true;
  assert.equal(r.u.start("case-a", r.commit("case-a")), false);
  assert.equal(r.u.isPending("case-a"), false);
  assert.equal(r.timers.size, 0);
  await r.fire();
  assert.deepEqual(r.store, ["case-a", "case-b"]);
});

test("U2.7: Undo while Gas is locked does nothing, and a commit that finds Gas locked keeps the case", async () => {
  const r = rig();
  assert.equal(r.u.start("case-a", r.commit("case-a")), true);
  r.state.locked = true;
  assert.equal(r.u.undo("case-a"), false, "Undo under the lock cover is a no-op");
  assert.equal(r.u.isPending("case-a"), true);
  await r.fire();
  assert.deepEqual(r.store, ["case-a", "case-b"], "the case is kept");
  assert.deepEqual(r.done, []);
  assert.equal(r.u.isPending("case-a"), false, "and shown again");
  assert.equal(r.background.size, 0);
});

test("U2.7: Gas going to the background during the window cancels the delete; the case stays", async () => {
  const r = rig();
  assert.equal(r.u.start("case-a", r.commit("case-a")), true);
  assert.equal(r.background.size, 1, "listening while the window is open");
  r.leave();
  assert.equal(r.u.isPending("case-a"), false);
  assert.equal(r.background.size, 0);
  assert.equal(r.timers.size, 0);
  await r.fire();
  assert.deepEqual(r.store, ["case-a", "case-b"]);
  assert.deepEqual(r.done, []);
});

test("U2.7: the page re-renders on every change, and a refused write brings the case back", async () => {
  const r = rig();
  let calls = 0;
  const off = r.u.subscribe(() => calls++);
  const v0 = r.u.snapshot();
  r.u.start("case-a", async () => {
    throw new Error("write refused");
  });
  assert.equal(calls, 1);
  assert.notEqual(r.u.snapshot(), v0);
  await r.fire();
  assert.equal(r.u.isPending("case-a"), false);
  assert.ok(calls >= 3, String(calls));
  off();
  r.u.start("case-b", r.commit("case-b"));
  assert.ok(calls >= 3);
});

test("U2.7: the module is pure, and the case page wires it to the lock, the background and the S-113 order", () => {
  const lib = fileText("features/case/undoDelete.ts");
  assert.doesNotMatch(lib, /from "react-native"/, "pure module");
  const src = source("case");
  // The one instance: lockedNow, AppState background, setTimeout.
  assert.match(
    src,
    /export const caseDeletes = createUndoDelete\(\{[\s\S]*?locked: lockedNow,[\s\S]*?AppState\.addEventListener\(\s*"change",\s*\(s\) => s === "background" && cb\(\),\s*\);/,
  );
  // The page shows only the Undo toast with generic words while a delete is pending (B-14b).
  assert.match(
    src,
    /if \(deleting\)[\s\S]{0,120}return \(\s*<Toast message=\{DELETED_MESSAGE\} onUndo=\{\(\) => caseDeletes\.undo\(c\.id\)\} \/>\s*\);/,
  );
});

// Fix pass 2: router.back() after the window popped whatever screen was in front. The header Crisis button stays live
// while the toast shows; pushing the crisis list blurs the case page without unmounting it.
test("U2.7: after the Undo window a blurred case page never navigates; one that stayed focused does", async () => {
  const run = async (script: (g: ReturnType<typeof createLeaveGuard>, r: ReturnType<typeof rig>) => Promise<boolean>) => {
    const r = rig();
    const g = createLeaveGuard();
    return { navigated: await script(g, r), r };
  };
  const deleteWith = (g: ReturnType<typeof createLeaveGuard>, r: ReturnType<typeof rig>, focusedAt: () => boolean) => {
    let back = 0;
    r.u.start("case-a", async () => {
      await r.commit("case-a")();
      if (g.mayNavigate(focusedAt())) back++;
    });
    return () => back;
  };

  // Stayed in front for the whole window: the page goes back once.
  const stayed = await run(async (g, r) => {
    const back = deleteWith(g, r, () => true);
    await r.fire();
    return back() === 1;
  });
  assert.equal(stayed.navigated, true);
  assert.deepEqual(stayed.r.store, ["case-b"]);

  // The crisis list pushed during the window: blurred at commit, no navigation, and the delete still lands.
  let focused = true;
  const crisis = await run(async (g, r) => {
    const back = deleteWith(g, r, () => focused);
    focused = false;
    g.leave(r.u.isPending("case-a"));
    await r.fire();
    return back() > 0;
  });
  assert.equal(crisis.navigated, false, "the crisis list is never popped");
  assert.deepEqual(crisis.r.store, ["case-b"]);

  // Left and come back inside the window: in front again at commit, but it was left, so still no navigation.
  const returned = await run(async (g, r) => {
    let f = true;
    const back = deleteWith(g, r, () => f);
    f = false;
    g.leave(r.u.isPending("case-a"));
    f = true;
    await r.fire();
    return back() > 0;
  });
  assert.equal(returned.navigated, false);

  // Left during the write (committing) rather than the window: also caught.
  const committing = await run(async (g, r) => {
    let release = () => {};
    const gate = new Promise<void>((res) => (release = res));
    let f = true;
    let back = 0;
    r.u.start("case-a", async () => {
      await gate;
      if (g.mayNavigate(f)) back++;
    });
    for (const [k, t] of [...r.timers]) {
      r.timers.delete(k);
      t.fn();
    }
    assert.equal(r.u.isWaiting("case-a"), false);
    assert.equal(r.u.isPending("case-a"), true, "the write is running");
    f = false;
    g.leave(r.u.isPending("case-a"));
    release();
    for (let i = 0; i < 5; i++) await new Promise((res) => setImmediate(res));
    return back > 0;
  });
  assert.equal(committing.navigated, false);

  // A blur while nothing was pending does not count, and reset starts the next delete afresh.
  const g = createLeaveGuard();
  g.leave(false);
  assert.equal(g.mayNavigate(true), true);
  g.leave(true);
  assert.equal(g.mayNavigate(true), false);
  g.reset();
  assert.equal(g.mayNavigate(true), true);
  assert.equal(g.mayNavigate(false), false, "never navigates when not the focused screen");
});

test("U2.7: the case page wires the leave guard to focus, blur and unmount through the whole pending delete", () => {
  const hook = fileText("features/case/usePageState.ts");
  assert.match(hook, /const focused = useIsFocused\(\);/);
  assert.match(hook, /if \(!deleting\) guard\.reset\(\);\s*else if \(!focused\) guard\.leave\(true\);/);
  assert.match(hook, /\(\) => \(\) => guard\.leave\(deletes\.isPending\(latest\.current\.id\)\)/, "unmount, window or write");
  assert.match(hook, /guard\.mayNavigate\(latest\.current\.focused && navigation\.isFocused\(\)\)/);
  assert.doesNotMatch(hook, /isWaiting/, "the write phase counts as well as the window");
  assert.match(fileText("app/case/[id].tsx"), /onDeleted=\{\(\) => router\.back\(\)\}/);
});

// U2.7b: the store write itself re-renders /case/[id] without the case, which unmounts CasePage; its cleanup marks
// the guard left. Deciding after the write therefore never went back. The commit now decides before the write
// (mayGoBack), and after it goes back only if the route is still the focused screen.
test("U2.7b: the decision to go back is made before the write, so the unmount the write causes does not cancel it", async () => {
  const deleteDecidingFirst = (
    g: ReturnType<typeof createLeaveGuard>,
    r: ReturnType<typeof rig>,
    focused: { page: boolean; route: boolean },
  ) => {
    let back = 0;
    r.u.start("case-a", async () => {
      const go = g.mayNavigate(focused.page && focused.route);
      await r.commit("case-a")();
      // The write unmounts the page: its cleanup sees the delete still pending.
      g.leave(r.u.isPending("case-a"));
      if (go && focused.route) back++;
    });
    return () => back;
  };

  // Stayed in front: exactly one back, even though the write unmounted the page.
  {
    const r = rig();
    const g = createLeaveGuard();
    const back = deleteDecidingFirst(g, r, { page: true, route: true });
    await r.fire();
    assert.equal(back(), 1);
    assert.deepEqual(r.store, ["case-b"]);
    assert.equal(g.mayNavigate(true), false, "the unmount did mark the page left");
  }

  // The old order (decide after the write) is what failed: the same unmount leaves it at zero.
  {
    const r = rig();
    const g = createLeaveGuard();
    let back = 0;
    r.u.start("case-a", async () => {
      await r.commit("case-a")();
      g.leave(r.u.isPending("case-a"));
      if (g.mayNavigate(true)) back++;
    });
    await r.fire();
    assert.equal(back, 0);
  }
});

test("U2.7b: a blur during the write (the crisis list pushed then) gives no back", async () => {
  const r = rig();
  const g = createLeaveGuard();
  const focused = { route: true };
  let release = () => {};
  const gate = new Promise<void>((res) => (release = res));
  let back = 0;
  r.u.start("case-a", async () => {
    const go = g.mayNavigate(focused.route);
    await gate;
    await r.commit("case-a")();
    g.leave(r.u.isPending("case-a"));
    if (go && focused.route) back++;
  });
  for (const [k, t] of [...r.timers]) {
    r.timers.delete(k);
    t.fn();
  }
  for (let i = 0; i < 3; i++) await new Promise((res) => setImmediate(res));
  assert.equal(r.u.isWaiting("case-a"), false);
  assert.equal(r.u.isPending("case-a"), true, "the write is running");
  focused.route = false;
  release();
  for (let i = 0; i < 5; i++) await new Promise((res) => setImmediate(res));
  assert.equal(back, 0, "the crisis list is never popped");
  assert.deepEqual(r.store, ["case-b"], "the delete still lands");
});

test("U2.7b: CaseHistory asks mayGoBack before the store write and goes back only after it", () => {
  const history = fileText("features/case/CaseHistory.tsx");
  const ask = history.indexOf("const go = mayGoBack?.() ?? false;");
  const write = history.indexOf("await workspaceStore.update");
  const notes = history.indexOf("unsavedNotes.delete(c.id);");
  const back = history.indexOf("if (go) onDeleted?.();");
  assert.ok(ask > 0, "the decision is made in the commit");
  assert.ok(ask < write, "before the write, which unmounts the page");
  assert.ok(write < notes && notes < back, "write, then the unsaved notes, then back");
  const hook = fileText("features/case/usePageState.ts");
  assert.match(
    hook,
    /mayGoBack: \(\) =>\s*guard\.mayNavigate\(latest\.current\.focused && navigation\.isFocused\(\)\)/,
  );
  assert.match(
    hook,
    /deleted: \(\) => \{\s*if \(navigation\.isFocused\(\)\) latest\.current\.onDeleted\?\.\(\);\s*\}/,
    "after the write, only while the route is still in front",
  );
  assert.match(
    fileText("features/case/CasePage.tsx"),
    /onDeleted=\{deleted\}\s*mayGoBack=\{mayGoBack\}/,
  );
});
