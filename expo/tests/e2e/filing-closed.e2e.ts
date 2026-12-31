/**
 * S-246: the system ends the ACGME page's own process (iOS onContentProcessDidTerminate, Android onRenderProcessGone).
 * The filing screen's own code runs here with a Playwright page as its tab; `die` crashes that page for real and then
 * tells the screen, as the web view does. The mock host counts every form it is sent. Synthetic cases only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PAGE_CLOSED } from "../../content/acgme/filingFlow";
import { PATHS } from "../mock-acgme/pages";
import { phone, until } from "../helpers/filingPhone";

const ID = "G-7K3Q9";
const SECOND = "G-AAAA2";
const THIRD = "G-AAAA3";

test("S-246: closed before Submit: the start page opens again with the sentence, and nothing is sent", async (t) => {
  const { mock, status, file } = await phone(t, [ID]);
  const f = file(ID);
  await f.mount();
  await f.signIn();
  await f.ready();
  const ran = f.ran.length;
  await f.die();
  assert.ok(f.said().includes(PAGE_CLOSED));
  assert.equal(f.card(), undefined, "the dead page's card is gone");
  await f.mount();
  f.loaded();
  assert.ok(f.said().includes(PAGE_CLOSED), "it stays on the sign-in page");
  assert.equal(f.ran.length, ran, "nothing runs on the sign-in page");
  assert.equal(status(), undefined);
  await f.signIn();
  await f.ready(); // filled anew, waiting for the resident's tap
  assert.equal(mock.submits, 0);
});

test("S-246: closed while Gas saves the tap: Submit is not pressed", async (t) => {
  const { mock, status, file } = await phone(t, [ID]);
  const f = file(ID);
  await f.mount();
  await f.signIn();
  await f.ready();
  const ran = f.ran.length;
  const tapped = f.card().onSubmit();
  f.tab().props.onClosed();
  await tapped;
  assert.equal(f.ran.length, ran);
  assert.equal(status(), undefined, "no receipt for a form never sent");
  assert.match(f.said(), /Gas did not press Submit/);
  assert.equal(mock.submits, 0);
});

for (const [name, how] of [
  ["ACGME moved on to the list", {}],
  ["ACGME answered on the form's address", { direct: true }],
  ["the page's reply was lost", { lost: "submitClicked" }],
] as const)
  test(`S-246: closed after Submit, ${name}: the list check, never refilled, never sent again`, async (t) => {
    const { mock, context, status, file } = await phone(t, [ID], how);
    const f = file(ID);
    await f.mount();
    await f.signIn();
    await f.ready();
    void f.card().onSubmit();
    await until("the form arrives", () => mock.submits === 1);
    // The answer is there before the page closes: the browser does not tell of a page that ends on its way to another.
    await ("direct" in how ? f.page().getByText("Saved.", { exact: true }).waitFor() : f.page().waitForURL(`**${PATHS.list}`));
    const ran = f.ran.length;
    await f.die();
    assert.ok(f.said().includes(PAGE_CLOSED));
    assert.equal(f.tab().props.start, mock.url + PATHS.list);
    await f.mount();
    await f.signIn(); // ends on an empty entry form, which stays empty
    assert.ok(f.said().includes(PAGE_CLOSED));
    assert.equal(f.ran.length, ran, "nothing runs on the form");
    assert.equal(f.card(), undefined);
    assert.equal(status()?.status, "submitted");
    assert.equal((status() as { awaitingReply?: true }).awaitingReply, "lost" in how ? true : undefined);
    assert.equal(mock.submits, 1);
    await f.go(PATHS.list);
    await until("filed from the list", () => status()?.status === "filed");
    assert.equal(mock.submits, 1);
    assert.equal(mock.entries.length, 1);
    if ("direct" in how) {
      // The count would have caught a reload: on this host, reloading the answer sends the form a second time.
      const other = await context.newPage();
      await other.goto(mock.url + PATHS.entry);
      // The answer has the form's own address, so only the navigation itself tells the new page from the old one.
      await Promise.all([other.waitForNavigation({ waitUntil: "load" }), other.evaluate(() => document.forms[0].submit())]);
      assert.equal(mock.submits, 2, "sent by hand");
      await other.reload();
      assert.equal(mock.submits, 3);
    }
  });

test("S-246: Submit all stops when the page closes after Submit, and the case waits on its list check", async (t) => {
  const { mock, status, replaced, file } = await phone(t, [ID, SECOND, THIRD]);
  const f = file(ID);
  await f.mount();
  await f.signIn();
  await f.ready();
  f.card().onSubmitAll();
  f.said();
  await until("the form arrives", () => mock.submits === 1);
  await f.page().waitForURL(`**${PATHS.list}`);
  await f.die();
  f.said(); // the signal goes out after this draw
  assert.ok(f.said().includes(`Submit all stopped at ${ID}: ${PAGE_CLOSED} 0 of 3 filed.`), f.said());
  await f.mount();
  await f.signIn();
  assert.equal(f.card(), undefined);
  assert.equal(status()?.status, "submitted");
  assert.deepEqual([status(SECOND), status(THIRD)], [undefined, undefined]);
  assert.deepEqual(replaced, [], "no other case opens");
  assert.equal(mock.submits, 1);
});

test("S-246: Submit all stops when the page closes while the next case's form fills, and does not send it", async (t) => {
  const { mock, status, replaced, file, lose } = await phone(t, [ID, SECOND, THIRD]);
  const first = file(ID);
  await first.mount();
  await first.signIn();
  await first.ready();
  first.card().onSubmitAll();
  first.said();
  await until("the form arrives", () => mock.submits === 1);
  await first.page().waitForURL(`**${PATHS.list}`);
  first.loaded();
  await until("the next case opens", () => (first.said(), replaced.length));
  const to = new URL(replaced[0], mock.url);
  assert.equal(to.pathname, `/file/${SECOND}`);

  const f = file(SECOND, Object.fromEntries(to.searchParams));
  await f.mount();
  lose("filled"); // the page dies before it can say the form is filled
  f.loaded();
  await until("the form is being filled", () => f.ran.length === 2);
  assert.match(f.said(), /Filing 2 of 3…/);
  await f.die();
  f.said();
  assert.ok(f.said().includes(`Submit all stopped at ${SECOND}: ${PAGE_CLOSED} 1 of 3 filed.`), f.said());
  lose("");
  await f.mount();
  await f.signIn();
  await f.ready(); // filled anew, but only a tap submits it now
  f.said();
  assert.equal(status(SECOND), undefined);
  assert.equal(mock.submits, 1);
});
