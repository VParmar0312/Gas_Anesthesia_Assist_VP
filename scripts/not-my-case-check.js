#!/usr/bin/env node
/**
 * S-244: "Not my case" on Today, OR and Wrap up, on the web export with synthetic cases and no network.
 *
 *   node scripts/not-my-case-check.js expo/dist [--shot <dir>]
 *
 * One line per check; exit 1 when one fails.
 */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const storage = require("./case-storage");
const { AX5, scaleText, serveExport } = require("./screen-measures");
const at = process.argv.indexOf("--shot");
const shots = at > 0 ? process.argv[at + 1] : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

const two = (n) => String(n).padStart(2, "0");
const day = (back) => {
  const d = new Date();
  d.setDate(d.getDate() - back);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
const mk = (n, procedure, back = 0) => {
  const t = new Date(Date.now() - 3_600_000 + n).toISOString();
  return {
    id: `p${n}`, createdAt: t, updatedAt: t, setupIds: [], checklist: [], status: "planned", history: [],
    draft: {
      kind: "procedure", caseId: `G-8M4R${n + 1}`, date: day(back), yearInProgram: 2, ageBand: "12 to <65 years",
      site: "Main OR", attending: "Attending A", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None",
      difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [], procedure,
    },
  };
};
// p3 was touched last, so the OR tab shows it.
const CASES = [mk(1, "Lap chole"), mk(2, "TKA"), mk(3, "Hernia repair"), mk(4, "Cesarean", 3)];
const UNDO = /^Undo: \d cases? taken off\./;
let failed = 0;

(async () => {
  const browser = await chromium.launch();
  /** The export as the largest text size has it. */
  const large = serveExport(path.resolve(process.argv[2]), AX5);
  await new Promise((done) => large.listen(0, done));
  const largePage = async () => {
    const page = await browser.newPage({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(12000);
    return { page, errors, go: (route) => page.goto(`http://localhost:${large.address().port}${route}`) };
  };
  const check = async (name, route, cases, run, open = offlinePage) => {
    const { page, go, errors } = await open(browser);
    try {
      await go("/today");
      await page.waitForTimeout(1200);
      await storage.write(page, "pages", cases);
      await go(route);
      const seen = (role, title) => page.getByRole(role, { name: title }).filter({ visible: true });
      const x = {
        page, go,
        button: (title) => seen("button", title).first(),
        gone: (title) => page.waitForFunction((t) => ![...document.querySelectorAll('[role="button"]')].some((b) => b.getAttribute("aria-label") === t && b.getClientRects().length), title),
        pages: () => storage.read(page, "pages"),
        marked: async () => (await storage.read(page, "pages")).filter((c) => c.notMine).map((c) => c.id),
        /** Wholly on the screen, with nothing over it. */
        inView: (what) => what.evaluate((e) => {
          const b = e.getBoundingClientRect();
          return b.top >= 0 && b.bottom <= innerHeight && e.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2));
        }),
        shot: (n) => shots && page.screenshot({ path: path.join(shots, `${n}.png`) }),
      };
      await run(x);
      assert.deepEqual(errors, []);
      console.log("OK  ", name);
    } catch (e) {
      failed++;
      console.log("FAIL", name, "\n", e.message.slice(0, 600));
      if (shots) await page.screenshot({ path: path.join(shots, `fail-${failed}.png`) });
    }
    await page.close();
  };

  for (const route of ["/today", "/or"])
    await check(`${route}: the batch logs its three cases with 1 tap; the case of three days ago stays`, route, CASES, async (x) => {
      for (const c of ["Lap chole", "TKA", "Hernia repair"]) await x.button(`Not my case: ${c}`).waitFor();
      await x.button("Log all of today's cases (3)").click();
      await storage.waitFor(x.page, (s) => s.read("pages").filter((c) => c.loggedAt).length === 3);
      assert.equal((await storage.read(x.page, "log")).length, 3);
    });

  await check("/today: marked, off the batch; Undo in view brings back the same bytes; the mark outlives a reload", "/today", CASES, async (x) => {
    const was = JSON.stringify(await x.pages());
    await x.button("Not my case: TKA").click();
    await x.button("Log all of today's cases (2)").waitFor();
    assert.deepEqual(await x.marked(), ["p2"]);
    assert.ok(await x.inView(x.button(UNDO)), "Undo is in view");
    await x.shot("today-undo");
    await x.button(UNDO).click();
    await x.button("Log all of today's cases (3)").waitFor();
    assert.equal(JSON.stringify(await x.pages()), was);
    await x.button("Not my case: TKA").click();
    await x.button("Log all of today's cases (2)").waitFor();
    await x.go("/today");
    await x.button("Log all of today's cases (2)").waitFor();
    await x.go("/plan");
    await x.page.getByText("Not my case", { exact: true }).filter({ visible: true }).first().waitFor();
    await x.shot("plan");
  });

  await check("/today: with two cases, marking one takes the batch away and leaves its Undo", "/today", CASES.slice(0, 2), async (x) => {
    await x.button("Not my case: TKA").click();
    await x.button(UNDO).waitFor();
    assert.equal(await x.button(/^Log all of today/).count(), 0);
    await x.button(UNDO).click();
    await x.button("Log all of today's cases (2)").waitFor();
  });

  for (const [what, title, next] of [["the case it shows", "Hernia repair", "TKA"], ["another case", "Lap chole", "Hernia repair"]])
    await check(`/or: marking ${what}, Undo is in view`, "/or", CASES, async (x) => {
      await x.button(`Not my case: ${title}`).click();
      await x.button(UNDO).waitFor();
      await x.page.waitForTimeout(700); // past BOUNCE_MS: a tap where the last one was is refused until then
      assert.equal(await x.page.getByRole("button", { name: UNDO }).filter({ visible: true }).count(), 1);
      assert.ok(await x.inView(x.button(UNDO)), "Undo is in view");
      await x.page.getByText(next, { exact: true }).filter({ visible: true }).first().waitFor();
      await x.shot(`or-undo-${title.split(" ")[0].toLowerCase()}`);
      await x.button(UNDO).click();
      await x.button("Log all of today's cases (3)").waitFor();
      assert.deepEqual(await x.marked(), []);
    });

  // The earlier batch is under the batch of today: none and 3, 3 and 3, then 5 and 3 with every title of today shown.
  const EARLIER = ["Cesarean", "Craniotomy", "Tonsillectomy"].map((title, i) => mk(6 + i, title, 2 + i));
  const MANY = [...CASES.slice(0, 3), mk(4, "Cystoscopy"), mk(5, "Thyroidectomy")];
  for (const route of ["/today", "/or"])
    for (const today of [[], CASES.slice(0, 3), MANY])
      await check(`${route}, ${today.length} today and 3 earlier: each earlier case marked near the top of the view has its Undo in view, and so has a refusal`, route, [...today, ...EARLIER], async (x) => {
        await x.button(/^Not my case: Cesarean/).waitFor();
        if (today.length > 3) await x.button(/^Show more cases/).click();
        const mark = async (title) => {
          const b = x.button(new RegExp(`^Not my case: ${title}`));
          await b.evaluate((e) => e.scrollIntoView({ block: "start" }));
          await x.page.waitForTimeout(700);
          await b.click();
        };
        for (const c of EARLIER) {
          await mark(c.draft.procedure);
          await x.button(UNDO).waitFor();
          assert.ok(await x.inView(x.button(UNDO)), `${c.draft.procedure}: Undo is in view`);
          assert.deepEqual(await x.marked(), [c.id]);
          await x.shot(`${route.slice(1)}-${today.length}-${c.id}`);
          await x.page.waitForTimeout(700); // past BOUNCE_MS, as above
          await x.button(UNDO).click();
          await x.button(UNDO).waitFor({ state: "hidden" });
          await x.button(new RegExp(`^Not my case: ${c.draft.procedure}`)).waitFor();
          assert.deepEqual(await x.marked(), []);
        }
        await storage.refuseNextWrite(x.page, "pages");
        await mark("Tonsillectomy");
        const said = x.page.getByText(/This phone did not save/).filter({ visible: true }).first();
        await said.waitFor();
        assert.ok(await x.inView(said), "the refusal is in view");
      });

  for (const [route, what, name] of [["/today", "Today", "Cesarean"], ["/or", "OR", "Cesarean"], ["/log?wrap=1", "Wrap up", "Lap chole"]])
    await check(`${what} at the largest text: Undo is in view${route === "/or" ? ", and so is its button" : ""}`, route, CASES, async (x) => {
      const b = x.button(new RegExp(`^Not my case: ${name}`));
      await b.waitFor();
      await x.page.waitForTimeout(700);
      await scaleText(x.page, AX5, true);
      await b.click();
      await x.button(UNDO).waitFor();
      await x.page.waitForTimeout(700);
      assert.ok(await x.inView(x.button(UNDO)), "Undo is in view");
      if (route === "/or") assert.ok(await x.inView(x.button("Case done · log it")), "Case done · log it is in view");
      await x.shot(`largest-${what}`);
      await x.button(UNDO).click();
      await x.button(UNDO).waitFor({ state: "hidden" });
      assert.deepEqual(await x.marked(), []);
    }, largePage);

  for (const [width, height] of [[375, 667], [430, 932]])
    for (const [route, what] of [["/today", "Today"], ["/or", "OR"], ["/log?wrap=1", "Wrap up"]])
      await check(`${what} at the largest text, ${width}x${height}: a refused mark and a refused Undo are in view whole`, route, CASES, async (x) => {
        await x.page.setViewportSize({ width, height });
        const b = x.button(/^Not my case: Lap chole/);
        await b.waitFor();
        await x.page.waitForTimeout(700);
        await scaleText(x.page, AX5, true);
        const said = x.page.getByText(/^(Not saved|This phone did not save)/).filter({ visible: true }).first();
        const inView = async (when) => {
          await said.waitFor();
          await x.page.waitForTimeout(700);
          assert.ok(await x.inView(said), `${when}: the message is in view`);
          if (route === "/or") assert.ok(await x.inView(x.button("Case done · log it")), `${when}: Case done · log it is in view`);
        };
        await storage.refuseNextWrite(x.page, "pages");
        await b.click();
        await inView("mark");
        await x.shot(`largest-refused-${what}-${width}`);
        assert.deepEqual(await x.marked(), []);
        await b.click();
        await x.button(UNDO).waitFor();
        await said.waitFor({ state: "hidden" });
        await x.page.waitForTimeout(700);
        await storage.refuseNextWrite(x.page, "pages");
        await x.button(UNDO).click();
        await inView("Undo");
        assert.ok(await x.inView(x.button(/^Undo: /)), "Undo is in view");
        await x.shot(`largest-refused-undo-${what}-${width}`);
        assert.deepEqual(await x.marked(), ["p1"]);
      }, largePage);

  await check("/or: while the case it shows is being deleted, a mark still has its Undo in view", "/or", CASES, async (x) => {
    await x.button("History and delete").click();
    await x.button("Delete this case").click();
    await x.button(/^Undo: Case deleted/).waitFor();
    await x.button(/^Not my case: Cesarean/).click();
    await x.button(UNDO).waitFor();
    assert.ok(await x.inView(x.button(UNDO)), "Undo is in view");
  });

  await check("/today: a double tap marks one case, not the one that moves under the finger", "/today", CASES, async (x) => {
    const b = x.button("Not my case: Lap chole");
    await b.scrollIntoViewIfNeeded();
    const { x: left, y, width, height } = await b.boundingBox();
    await x.page.mouse.click(left + width / 2, y + height / 2);
    await x.page.waitForTimeout(120);
    await x.page.mouse.click(left + width / 2, y + height / 2);
    await x.page.waitForTimeout(700);
    assert.deepEqual(await x.marked(), ["p1"]);
  });

  await check("/today: a refused mark keeps the case and says so", "/today", CASES, async (x) => {
    const refused = await storage.refuseNextWrite(x.page, "pages");
    await x.button("Not my case: TKA").click();
    await x.page.getByText(/This phone did not save/).filter({ visible: true }).first().waitFor();
    assert.ok(await refused());
    await x.button("Not my case: TKA").waitFor();
    assert.deepEqual(await x.marked(), []);
  });

  await check("Wrap up: marked in the sheet, Undo there; what is left is logged; nothing is left to discard", "/log?wrap=1", CASES, async (x) => {
    const boxes = () => x.page.getByRole("checkbox").filter({ visible: true });
    await boxes().first().waitFor();
    assert.equal(await boxes().count(), 4);
    await x.page.waitForTimeout(700);
    await boxes().first().click();
    await x.button("Not my case: Lap chole").click();
    await x.gone("Not my case: Lap chole");
    await x.shot("wrap-undo");
    await x.button(UNDO).click();
    await x.button("Not my case: Lap chole").waitFor();
    assert.equal(await boxes().first().isChecked(), false, "it waits for its check again");
    for (const c of ["Lap chole", "TKA", "Hernia repair", "Cesarean"]) {
      await x.button(`Not my case: ${c}`).click();
      await x.gone(`Not my case: ${c}`);
      await x.page.waitForTimeout(600);
    }
    await x.page.getByText(/^Nothing to wrap up/).waitFor();
    assert.deepEqual((await x.marked()).sort(), ["p1", "p2", "p3", "p4"]);
    await x.button("Close").click();
    await x.page.getByText(/^Nothing to wrap up/).waitFor({ state: "hidden" });
  });

  await browser.close();
  large.close();
  process.exitCode = failed ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
