/**
 * L-22 in a real browser on the mock ACGME pages: stamped scripts still run and their replies pass the guard; a
 * message posted by the page's own script (no nonce) and a replay of a real reply are dropped. Run: npm run test:e2e
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { chromium, Browser } from "playwright";
import { fieldMap } from "../../content/acgme/fieldmap";
import {
  buildListReadScript,
  buildStructureScript,
  FillSite,
  parseListMessage,
  parseStructureMessage,
} from "../../content/acgme/fillScript";
import {
  acceptMessage,
  expectReply,
  newNonce,
  stampScript,
} from "../../content/acgme/messageGuard";
import { startMockAcgme, MockAcgme } from "../mock-acgme/server";
import { PATHS } from "../mock-acgme/pages";

let browser: Browser;
let mock: MockAcgme;
const site = (): FillSite => ({
  hosts: ["127.0.0.1"],
  entryPaths: [PATHS.entry],
  listPaths: [PATHS.list],
  allowHttp: true,
});

before(async () => {
  mock = await startMockAcgme();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await mock?.close();
});

test("L-22: stamped structure and list scripts reply through the guard; page forgeries and replays are dropped", async () => {
  const page = await browser.newPage();
  const inbox: string[] = [];
  await page.exposeFunction("__gasBridge", (s: string) => void inbox.push(s));
  await page.goto(mock.url + PATHS.signIn);
  await page.fill("#u", "synthetic-resident");
  await page.fill("#p", "synthetic-password");
  await page.click("button[type=submit]");
  await page.waitForURL("**" + PATHS.entry);

  // A script on the page posts a well-formed submitClicked, as a hostile or buggy page script could.
  await page.evaluate(() =>
    (window as unknown as { __gasBridge: (s: string) => void }).__gasBridge(
      JSON.stringify({ type: "submitClicked", mapVersion: 1 }),
    ),
  );
  // Gas's own structure check, stamped.
  const n1 = newNonce();
  let waiting = expectReply([], n1);
  await page.evaluate(stampScript(buildStructureScript(fieldMap, site()), n1));
  for (let i = 0; i < 50 && inbox.length < 2; i++)
    await page.waitForTimeout(20);
  assert.equal(inbox.length, 2, "the forgery and Gas's reply both arrived");

  const heard: string[] = [];
  for (const m of inbox) {
    const r = acceptMessage(waiting, m);
    waiting = r.outstanding;
    if (r.data) heard.push(r.data);
  }
  assert.equal(heard.length, 1, "only Gas's reply is heard");
  const structure = parseStructureMessage(heard[0]);
  assert.ok(
    structure && structure.type === "structure",
    "the stamped script ran and replied",
  );
  assert.equal(
    acceptMessage(waiting, inbox[1]).data,
    null,
    "the same reply again is dropped",
  );

  // The list read, stamped, on the list page.
  inbox.length = 0;
  await page.goto(mock.url + PATHS.list);
  const n2 = newNonce();
  waiting = expectReply(waiting, n2);
  await page.evaluate(stampScript(buildListReadScript(fieldMap, site()), n2));
  for (let i = 0; i < 50 && inbox.length < 1; i++)
    await page.waitForTimeout(20);
  const r = acceptMessage(waiting, inbox[0]);
  assert.ok(r.data, "list reply heard");
  const list = parseListMessage(r.data!);
  assert.ok(list && list.type === "list" && list.tableFound);
  await page.close();
});
