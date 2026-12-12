import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_LOCK, TIMEOUTS } from "../content/appLock";
import { LockSession } from "../services/lockSession";

function phone() {
  const session = new LockSession(true);
  session.start(DEFAULT_LOCK, true);
  let prompts = 0;
  let answer!: (success: boolean) => void;
  const check = () =>
    new Promise<boolean>((resolve) => {
      prompts++;
      answer = resolve;
    });
  return {
    session,
    count: () => prompts,
    answer: (success: boolean) => answer(success),
    change: (status: string) => session.onAppState(status, DEFAULT_LOCK, 100),
    ask: (purpose: "automatic" | "unlock" | "settings" = "automatic") =>
      session.authenticate(purpose, check),
  };
}

for (const activeFirst of [true, false]) {
  for (const success of [true, false]) {
    test(`B-14a: ${success ? "success" : "cancel"} ${activeFirst ? "after" : "before"} iOS becomes active prompts once`, async () => {
      const p = phone();
      const pending = p.ask();
      p.change("inactive");
      assert.ok(p.session.snapshot().hidden);
      if (activeFirst) {
        p.change("active");
        await p.ask();
      }
      p.answer(success);
      await pending;
      if (!activeFirst) assert.ok(p.session.snapshot().hidden);
      p.change("active");
      await p.ask();
      p.change("inactive");
      p.change("active");
      await p.ask();
      assert.equal(p.count(), 1);
      assert.equal(p.session.snapshot().locked, !success);
      assert.equal(p.session.snapshot().hidden, false);
      if (!success) {
        const retry = p.ask("unlock");
        p.answer(true);
        assert.ok(await retry);
        assert.equal(p.count(), 2);
        assert.equal(p.session.snapshot().locked, false);
      }
    });
  }
}

test("B-14a: a card tap, a second tap and the cover cannot open competing prompts", async () => {
  const p = phone();
  const first = p.ask("unlock");
  await p.ask("unlock");
  await p.ask("settings");
  p.change("inactive");
  p.answer(false);
  await first;
  p.change("active");
  await p.ask();
  assert.equal(p.count(), 1);
  assert.ok(p.session.snapshot().locked);
});

test("B-14a: a real exit invalidates an outstanding result even after returning", async () => {
  for (const purpose of ["automatic", "settings"] as const) {
    const p = phone();
    const pending = p.ask(purpose);
    p.change("background");
    p.change("inactive");
    p.change("active");
    p.answer(true);
    assert.equal(await pending, false);
    assert.ok(p.session.snapshot().locked);
    if (purpose === "automatic") {
      await p.ask();
      assert.equal(p.count(), 1);
    }
  }
});

test("B-14a: a short trip preserves access, each timeout locks and rearms one prompt", async () => {
  for (const timeoutMinutes of TIMEOUTS) {
    const p = phone();
    const setting = { enabled: true, timeoutMinutes };
    const limit = timeoutMinutes * 60_000;
    const first = p.ask();
    p.answer(true);
    await first;
    p.session.onAppState("background", setting, 0);
    assert.ok(p.session.snapshot().hidden);
    p.session.onAppState("active", setting, limit - 1);
    assert.equal(p.session.snapshot().locked, false);
    p.session.onAppState("background", setting, limit);
    p.session.onAppState("background", setting, limit + 10);
    p.session.onAppState("inactive", setting, limit * 2);
    p.session.onAppState("active", setting, limit * 2);
    assert.ok(p.session.snapshot().locked);
    const second = p.ask();
    p.answer(false);
    await second;
    await p.ask();
    assert.equal(p.count(), 2);
  }
});

test("B-14a: no early prompt or late cold-start relock, and settings auth never unlocks cases", async () => {
  const session = new LockSession(true);
  const unexpected = async () => assert.fail("unexpected prompt");
  await session.authenticate("automatic", unexpected);
  assert.ok(session.snapshot().locked);
  session.start(DEFAULT_LOCK, true);
  assert.ok(await session.authenticate("settings", async () => true));
  assert.ok(session.snapshot().locked);
  session.onAppState("inactive", DEFAULT_LOCK, 0);
  await session.authenticate("automatic", unexpected);
  session.onAppState("active", DEFAULT_LOCK, 1);
  assert.ok(await session.authenticate("automatic", async () => true));
  session.start(DEFAULT_LOCK, true);
  assert.equal(session.snapshot().locked, false);
  for (const canLock of [true, false]) {
    const other = new LockSession(true);
    other.start({ ...DEFAULT_LOCK, enabled: !canLock }, canLock);
    assert.equal(other.snapshot().locked, false);
    await other.authenticate("automatic", unexpected);
  }
});

test("L-30: a phone with no passcode, after a failed capability query, unlocks instead of staying locked", async () => {
  const session = new LockSession(true);
  // The capability query threw, so start() was told the phone can lock.
  session.start(DEFAULT_LOCK, true);
  assert.equal(session.snapshot().locked, true);
  assert.ok(await session.authenticate("automatic", async () => "no-lock"));
  assert.deepEqual(
    { ...session.snapshot() },
    { locked: false, hidden: false, canLock: false, ready: true },
  );
  // Leaving and coming back after the timeout does not lock again: there is nothing to check against.
  session.onAppState("background", DEFAULT_LOCK, 0);
  session.onAppState("active", DEFAULT_LOCK, 24 * 60 * 60 * 1000);
  assert.equal(session.snapshot().locked, false);
  assert.equal(session.snapshot().hidden, false);
  // Turning the lock off is allowed too.
  assert.ok(await session.authenticate("settings", async () => "no-lock"));
});

test("L-30: an ordinary failure still keeps the cases locked", async () => {
  const session = new LockSession(true);
  session.start(DEFAULT_LOCK, true);
  assert.equal(await session.authenticate("unlock", async () => false), false);
  assert.equal(session.snapshot().locked, true);
  assert.equal(session.snapshot().canLock, true);
});
