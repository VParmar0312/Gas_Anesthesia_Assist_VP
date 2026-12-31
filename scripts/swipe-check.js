#!/usr/bin/env node
// Y-11c / S-052: swipe rows on the web export, with touch input as an iPhone sends it (Chrome DevTools touch events).
// Checks: on /catalogue a swipe right and a swipe left each run their action and a swipe does not tick the item; on a
// synthetic case ("Lap chole, 80 kg, 175 cm") a swipe right opens the item's edit and a swipe left deletes it with
// Undo, and Undo brings it back; on a Log history row (Y-11c) a swipe left moves the case to the trash with Undo and
// a swipe right opens the quick log with the case copied. A desktop mouse drag selects text in the web preview instead and is not checked.
// C3.5 (T-C3.5): all of it twice, side by side, with motion on and with Reduce Motion; a drag the system takes away, and one a
// second finger joins, run nothing and leave the row in its place; and a message that is leaving takes no tap and no swipe
// (S-888 items 22 and 41): the tap on the Log's own message, the swipe on /catalogue, where a message holds a row. With Reduce
// Motion a message is gone at once, which is what is checked there.
// Also: a finger that starts on a swiped row and goes up scrolls the page and runs nothing; on Plan, with three synthetic plans, a
// second tap where a removed plan's swipe was let go opens nothing (a quick swipe and one of more than a second); and at the largest
// text (AX5) the sign on the panel is whole in the 72 pt that the row has moved when letting go acts.
// The export's engine must be GAS_MOTION_ENGINE (legacy when it is not set). The gate runs this inside its "flow" step.
// Usage: node scripts/swipe-check.js expo/dist [--motion on|off]   (exits 1 when a check fails)
const http = require("http");
const fs = require("fs");
const path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const answerStarter = require("./answer-starter");
const storage = require("./case-storage");
const { AX5, scaleText, serveExport } = require("./screen-measures");

const args = process.argv.slice(2);
const at = args.indexOf("--motion");
const only = at < 0 ? null : args[at + 1];
if (at >= 0 && !["on", "off"].includes(only)) {
  console.error("usage: node scripts/swipe-check.js expo/dist [--motion on|off]");
  process.exit(2);
}
const dist = path.resolve(args.find((a, i) => !a.startsWith("--") && (at < 0 || i !== at + 1)) || "expo/dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

/** The engine the export was built with, by the names Gas's own two engine files carry (scripts/engine-check.js). */
const engineOf = () => {
  const js = fs.readdirSync(dist, { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(path.join(dist, f), "utf8"));
  return ["legacy", "reanimated"].filter((e) => js.some((t) => t.includes(`gas motion engine: ${e}`))).join(" and ") || "none";
};

/** Every check under one motion setting: how many passed, how many there were. */
async function play(browser, base, largeBase, motion) {
  const results = [], lines = [];
  const check = (name, ok, got) => {
    results.push(ok);
    lines.push(`${ok ? "OK  " : "FAIL"} ${motion ? "motion on" : "Reduce Motion"}: ${name}${ok ? "" : ` (got ${got})`}`);
  };
  try {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, reducedMotion: motion ? "no-preference" : "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const cdp = await ctx.newCDPSession(page);
    const send = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    const middle = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
    /** `end`: how the drag is over: the finger lifts, the system takes the touch away, or a second finger comes down first. */
    const swipe = async (locator, dx, end = "lifts") => {
      const { y } = await middle(locator);
      const x = 187;
      await send("touchStart", [{ x, y, id: 0 }]);
      for (let i = 1; i <= 12; i++) {
        await send("touchMove", [{ x: x + (dx * i) / 12, y, id: 0 }]);
        await page.waitForTimeout(16);
      }
      if (end === "second finger") await send("touchStart", [{ x: x + dx, y, id: 0 }, { x: x + dx / 2, y, id: 1 }]);
      await send(end === "cancelled" ? "touchCancel" : "touchEnd", []);
      await page.waitForTimeout(600);
    };

    await page.goto(base + "/catalogue", { waitUntil: "networkidle" });
    const sample = page.getByRole("checkbox", { name: /Third sample item/ }).first();
    await sample.scrollIntoViewIfNeeded();
    await swipe(sample, 200);
    const right = await page.getByText(/^Swiped right: Edit/).count();
    check("catalogue: swipe right runs the right action", right === 1, right);
    await swipe(sample, -200);
    const left = await page.getByText(/^Swiped left: Delete/).count();
    check("catalogue: swipe left runs the left action", left === 1, left);
    const ticked = await sample.getAttribute("aria-checked");
    check("catalogue: a swipe does not tick the item", ticked === "false", ticked);
    await swipe(sample, 40);
    const short = await page.getByText(/^Swiped right/).count();
    check("catalogue: a short drag (40 px) runs nothing", short === 0, short);
    // The last action was the right one's opposite, so an action of either would change the words or say them again.
    await page.reload({ waitUntil: "networkidle" });
    await sample.scrollIntoViewIfNeeded();
    const place = (await sample.boundingBox()).x;
    for (const end of ["cancelled", "second finger"]) {
      for (const dx of [200, -200]) await swipe(sample, dx, end);
      const [ran, x] = [await page.getByText(/^Swiped /).count(), (await sample.boundingBox()).x];
      check(`catalogue: a drag past the threshold, ${end === "cancelled" ? "taken away by the system" : "joined by a second finger"}, runs nothing and the row is back`, ran === 0 && Math.abs(x - place) < 0.5, `${ran} ran, ${x - place} pt off`);
    }

    await page.goto(base + "/today", { waitUntil: "networkidle" });
    {
      // Z-02e: on a clean phone the welcome sample comes first and the use question waits behind it; put it away.
      const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
      if (await notNow.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
        await notNow.click();
        await notNow.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
      }
    }
    for (const [title, role] of [["How will you use Gas?", null], ["About your training", "button"]]) {
      const q = page.getByText(title).filter({ visible: true }).first();
      if (await q.waitFor({ timeout: 5000 }).then(() => true, () => false)) {
        await (role ? page.getByRole(role, { name: "Skip", exact: true }) : page.getByText("Skip", { exact: true })).filter({ visible: true }).first().click();
        await q.waitFor({ state: "hidden", timeout: 6000 }).catch(() => {});
      }
    }
    await page.goto(base + "/case/new", { waitUntil: "networkidle" });
    await page.getByLabel("Note or board").fill("Lap chole, 80 kg, 175 cm");
    await page.getByRole("button", { name: "Start the case", exact: true }).click();
    await page.waitForURL(/case\/case-/, { timeout: 12000 });
    // Let the new case page finish its first layout and scroll before touching it.
    await page.waitForTimeout(3000);
    const item = page.getByRole("checkbox").filter({ visible: true }).first();
    const name = await item.getAttribute("aria-label");
    // The case page's sticky action bar covers the bottom of the screen; touch the item where it can be seen.
    await item.scrollIntoViewIfNeeded();
    // A finger that drags the line and rests on it past the time of a long press, then comes back: the drag took the touch, so
    // the line's own hold (Edit) does not run, and its words are not drawn as pressed.
    {
      const { y } = await middle(item);
      await send("touchStart", [{ x: 187, y, id: 0 }]);
      for (const d of [14, 40, 60]) await send("touchMove", [{ x: 187 + d, y, id: 0 }]);
      await page.waitForTimeout(800);
      const clear = await item.evaluate((e) => { let o = 1; for (let n = e; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; });
      for (const d of [30, 10]) await send("touchMove", [{ x: 187 + d, y, id: 0 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(500);
      const opened = await page.getByLabel("Item text").filter({ visible: true }).count();
      check("case: a line held in the middle of a drag and brought back opens nothing, and is not drawn as pressed", opened === 0 && clear === 1, `editor ${opened}, opacity ${clear}`);
      if (opened) await page.getByRole("button", { name: "Cancel", exact: true }).first().click();
    }
    // Up and down is the page's: a finger that starts on the line scrolls, straight or a little aslant, and the line does nothing.
    for (const aslant of [0, 24]) {
      await item.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const { y: start } = await middle(item);
      const from = (await item.boundingBox()).y;
      const on = await item.evaluate((e, y) => e.contains(document.elementFromPoint(187, y)), start);
      await send("touchStart", [{ x: 187, y: start, id: 0 }]);
      for (let i = 1; i <= 12; i++) {
        await send("touchMove", [{ x: 187 + (aslant * i) / 12, y: start - 15 * i, id: 0 }]);
        await page.waitForTimeout(16);
      }
      await send("touchEnd", []);
      await page.waitForTimeout(500);
      const went = Math.round(from - (await item.boundingBox()).y);
      const did = `${await page.getByLabel("Item text").filter({ visible: true }).count()} editors, ${await page.getByRole("button", { name: "Undo delete" }).count()} deleted, ticked ${await item.getAttribute("aria-checked")}`;
      check(`case: a finger that starts on a line and goes up 180 pt${aslant ? ", a little aslant," : ""} scrolls the page and does nothing to the line`, on && went > 100 && did === "0 editors, 0 deleted, ticked false", `${on ? "" : "not on the line, "}${went} pt, ${did}`);
    }
    await item.evaluate((e) => { for (let s = e; s; s = s.parentElement) s.scrollTop = 0; });
    await item.scrollIntoViewIfNeeded();
    await swipe(item, 200);
    const edit = await page.getByLabel("Item text").filter({ visible: true }).count();
    check("case: swipe right opens the item's edit", edit === 1, edit);
    if (edit) await page.getByRole("button", { name: "Cancel", exact: true }).first().click();
    await page.waitForTimeout(400);
    await swipe(item, -200);
    const undo = await page.getByRole("button", { name: "Undo delete" }).count();
    const gone = await page.getByRole("checkbox", { name }).count();
    check("case: swipe left deletes the item and offers Undo", undo === 1 && gone === 0, `undo ${undo}, item ${gone}`);
    if (undo) {
      await page.getByRole("button", { name: "Undo delete" }).click();
      await page.waitForTimeout(800);
    }
    const back = await page.getByRole("checkbox", { name }).count();
    check("case: Undo puts the item back", back === 1, back);
    // S-893: the editor opens over the line, whose box is still under the lifted finger.
    {
      const line = page.getByRole("checkbox", { name }).first();
      await line.scrollIntoViewIfNeeded();
      const { y } = await middle(line);
      const under = await line.evaluate((e, y) => e.contains(document.elementFromPoint(290, y)), y);
      await send("touchStart", [{ x: 90, y, id: 0 }]);
      for (let i = 1; i <= 10; i++) {
        await send("touchMove", [{ x: 90 + 20 * i, y, id: 0 }]);
        await page.waitForTimeout(16);
      }
      await send("touchEnd", []);
      await page.waitForTimeout(120);
      await page.touchscreen.tap(290, y);
      await page.waitForTimeout(500);
      const [open, ticked] = [await page.getByLabel("Item text").filter({ visible: true }).count(), await line.getAttribute("aria-checked")];
      check("case: a second tap where a swipe to Edit let go leaves the line as it was", under && open === 1 && ticked === "false", `${under ? "" : "not on the line, "}editor ${open}, ticked ${ticked}`);
      if (open) await page.getByRole("button", { name: "Cancel", exact: true }).first().click();
      await page.waitForTimeout(400);
    }
    // Plan: three plans of one day, the first swiped away. The next one is under the finger by the time a bounce lands.
    for (const slow of [false, true]) {
      await page.goto(base + "/plan", { waitUntil: "networkidle" });
      await storage.evaluate(page, (s) => {
        const [one] = s.read("pages");
        s.write("pages", [1, 2, 3].map((n) => ({ ...one, id: `case-synthetic-${n}`, draft: { ...one.draft, caseId: `G-7K3Q${n}`, procedure: `Synthetic plan ${n}` } })));
      });
      await page.reload({ waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const card = page.getByText("Synthetic plan 1").filter({ visible: true }).first();
      await card.scrollIntoViewIfNeeded();
      const { y } = await middle(card);
      await send("touchStart", [{ x: 290, y, id: 0 }]);
      for (let i = 1; i <= 10; i++) {
        await send("touchMove", [{ x: 290 - 20 * i, y, id: 0 }]);
        await page.waitForTimeout(slow ? 130 : 16);
      }
      await send("touchEnd", []);
      await page.waitForTimeout(120);
      const under = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('[role="button"], a')?.textContent ?? "nothing", [90, y]);
      await page.touchscreen.tap(90, y);
      await page.waitForTimeout(700);
      const [path, undo] = [new URL(page.url()).pathname, await page.getByRole("button", { name: /^Undo: Plan for / }).filter({ visible: true }).count()];
      check(`plan: a second tap where the finger was let go${slow ? ", after a swipe of more than a second," : ""} opens nothing, and Undo is there`, path === "/plan" && undo === 1 && /Synthetic plan 2/.test(under), `${path}, undo ${undo}, under the finger ${under.slice(0, 40)}`);
    }
    // Y-11c: a Log history row. Log one synthetic case from a template, then swipe its row.
    await page.goto(base + "/log", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Labor epidural" }).filter({ visible: true }).first().click();
    await page.getByLabel("Site (as on your ACGME list)").fill("Main OR");
    await page.getByLabel("Attending (as on your ACGME list)").fill("Attending A");
    await answerStarter(page);
    await page.getByRole("button", { name: "Save case", exact: true }).click();
    await page.getByText(/^Saved G-/).first().waitFor({ timeout: 8000 });
    const id = (await page.getByText(/^Saved G-/).first().textContent()).match(/G-[\w-]+/)[0];
    await page.goto(base + "/log", { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: /Logged \(/ }).first().click();
    await page.waitForTimeout(500);
    const row = page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).first();
    await row.scrollIntoViewIfNeeded();
    await swipe(row, -200);
    const trashed = await page.getByText(new RegExp(`^Moved .*\\(${id}\\) to the trash \\(kept 30 days\\)\\.$`)).filter({ visible: true }).count();
    check("log: swipe left moves the case to the trash with Undo", trashed === 1, trashed);
    if (trashed) {
      await page.getByRole("button", { name: /^Undo: Moved / }).filter({ visible: true }).first().click();
      await page.waitForTimeout(800);
    }
    const restored = await page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).count();
    check("log: Undo puts the case back", restored === 1, restored);
    const row2 = page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).first();
    await row2.scrollIntoViewIfNeeded();
    await swipe(row2, 200);
    const sheet = await page.getByRole("button", { name: "Save case", exact: true }).filter({ visible: true }).count();
    check("log: swipe right opens a new case copied from this one", sheet === 1, sheet);

    // C3.5 (S-888 items 22 and 41): the message "Moved ... to the trash" is put away, and its Undo touched while it still fades.
    await page.goto(base + "/log", { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    const words = new RegExp(`^Moved .*\\(${id}\\) to the trash`);
    const message = page.getByText(words).filter({ visible: true });
    const inTrash = async () => (await storage.readOr(page, "trash", [])).some((e) => e.case.caseId === id);
    /** The log's row of the case swiped away, unless it is in the trash already; its message is up. */
    const sweep = async () => {
      if (await inTrash()) {
        await page.goto(base + "/log", { waitUntil: "networkidle" });
        await page.getByRole("button", { name: /^Trash \(/ }).first().click();
        await page.getByRole("button", { name: /^Restore/ }).first().click();
        await page.waitForTimeout(400);
      }
      await page.goto(base + "/log", { waitUntil: "networkidle" });
      await page.waitForTimeout(1000);
      await page.getByRole("button", { name: /Logged \(/ }).first().click();
      await page.waitForTimeout(500);
      const line = page.getByText(new RegExp(`· ${id}`)).filter({ visible: true }).first();
      await line.scrollIntoViewIfNeeded();
      await swipe(line, -200);
      await message.waitFor({ timeout: 4000 });
      return { cross: await middle(page.getByRole("button", { name: /^(Close|Dismiss)/ }).filter({ visible: true }).last()), undo: await middle(page.getByRole("button", { name: /^Undo: Moved / }).filter({ visible: true }).first()) };
    };
    await page.addInitScript(() => {
      window.downs = [];
      window.moves = [];
      addEventListener("touchmove", (e) => window.moves.push(e.touches[0].clientX), true);
      // Whether each touch came down on a thing that is on its way out: hidden from VoiceOver, still drawn.
      addEventListener("pointerdown", (e) => window.downs.push({ at: e.timeStamp, leaving: /to the trash|stops giving/.test(e.target.closest?.('[aria-hidden="true"]')?.textContent ?? "") }), true);
      addEventListener("pointerup", (e) => (window.up = e.timeStamp), true);
    });
    /**
     * A tap at `one`, and 25 to 40 ms later another touch at `two` that goes `dx` sideways: the gap in ms, or null when the
     * second was not down and up again on a thing that was leaving, in the 120 ms it takes (a busy Mac spreads the two).
     */
    const andThen = async (one, two, dx) => {
      await page.evaluate(() => { window.downs = []; window.moves = []; });
      const first = Promise.all([send("touchStart", [{ ...one, id: 0 }]), send("touchEnd", [])]);
      await new Promise((done) => setTimeout(done, dx ? 25 : 40));
      const second = [send("touchStart", [{ ...two, id: 0 }])];
      // A short move, which takes the row, then the way. The browser may make one of them, which the legacy engine takes for no
      // drag at all: with less than 110 pt after the first move it is done again.
      if (dx)
        for (const part of [0.15, 0.6, 1]) {
          second.push(send("touchMove", [{ x: two.x + dx * part, y: two.y, id: 0 }]));
          await new Promise((done) => setTimeout(done, 9));
        }
      second.push(send("touchEnd", []));
      await Promise.all([first, ...second]);
      await page.waitForTimeout(900);
      const { downs, up, moves } = await page.evaluate(() => ({ downs: window.downs, up: window.up, moves: window.moves }));
      return downs[1]?.leaving && up - downs[0].at < 115 && (!dx || Math.abs(moves.at(-1) - moves[0]) > 110) ? Math.round(downs[1].at - downs[0].at) : null;
    };
    if (!motion) {
      const { cross } = await sweep();
      const gone = page.evaluate((said) => new Promise((done) => {
        const there = () => [...document.querySelectorAll("#root *")].some((e) => e.childElementCount === 0 && new RegExp(said).test(e.textContent) && e.checkVisibility());
        // The press comes with the end of the touch; the page is drawn without it a frame or two later.
        addEventListener("touchend", () => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done(!there())))), 20), { once: true, capture: true });
        setTimeout(() => done("no press"), 3000);
      }), words.source);
      await page.waitForTimeout(100);
      await page.touchscreen.tap(cross.x, cross.y);
      const went = await gone;
      check("log: a message put away is gone at once, with nothing left of it to touch", went === true && (await inTrash()), `${went}, in the trash ${await inTrash()}`);
    } else {
      let hit = null;
      for (let i = 0; i < 8 && !hit; i++) {
        const { cross, undo } = await sweep();
        const landed = await andThen(cross, undo, 0);
        if (landed) hit = { gap: landed, kept: await inTrash(), up: await message.count(), at: new URL(page.url()).pathname };
      }
      check("log: a tap on the Undo of a message that is leaving does nothing", !!hit && hit.kept && hit.up === 0 && hit.at === "/log", hit ? JSON.stringify(hit) : "no tap landed on it in 8 tries");
    }
    // The same of a row that can be swiped: "Leave" on /catalogue, which the second press of "Play the motions" takes away.
    await page.goto(base + "/catalogue", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Named motions" }).click();
    const play = page.getByRole("button", { name: "Play the motions" });
    const leaver = page.locator('[data-testid="motion-leave"]');
    let swiped = null;
    // A busy Mac misses the 120 ms: 12 tries were once too few (gate r14). It ends with the first that lands.
    for (let i = 0; i < 30 && !swiped; i++) {
      await play.click();
      await page.waitForTimeout(700);
      await play.scrollIntoViewIfNeeded();
      // Here, while it stands, it does take one.
      if (!i) {
        await swipe(leaver, -200);
        check("catalogue: a row in a message takes a swipe while the message stands", (await page.getByText("Swipe left: 1").count()) === 1, await page.getByText(/^Swipe left: /).textContent());
      }
      const [press, on] = [await middle(play), await middle(leaver)];
      if (!motion) {
        await page.touchscreen.tap(press.x, press.y);
        await page.waitForTimeout(50);
        swiped = { gone: (await leaver.count()) === 0 };
      } else {
        const landed = await andThen(press, on, -160);
        if (landed) swiped = { gone: (await leaver.count()) === 0, gap: landed };
      }
    }
    const count = await page.getByText(/^Swipe left: /).textContent();
    check(`catalogue: ${motion ? "a swipe on a row that is leaving runs nothing" : "a row that goes is gone at once"}`, !!swiped?.gone && count === "Swipe left: 1", `${count}, ${JSON.stringify(swiped)}`);
    // The largest text: what the panel shows as it turns solid, read with the row held just past the threshold.
    await page.goto(largeBase + "/catalogue", { waitUntil: "networkidle" });
    await scaleText(page, AX5, true);
    await sample.scrollIntoViewIfNeeded();
    for (const dx of [74, -74]) {
      const { y } = await middle(sample);
      const rest = (await sample.boundingBox()).x;
      const at = Math.min(Math.max(y, 80), 560);
      await send("touchStart", [{ x: 187, y: at, id: 0 }]);
      const way = async (to, wait) => { await send("touchMove", [{ x: 187 + Math.sign(dx) * to, y: at, id: 0 }]); await page.waitForTimeout(wait); };
      const outBy = async () => Math.round(Math.abs((await sample.boundingBox()).x - rest));
      for (const to of [25, 50, 75]) await way(to, 60);
      // The row counts from where it was taken, 12 pt or more after the finger came down: the rest of the way, by what is seen.
      await way(75 + Math.abs(dx) - (await outBy()), 500);
      const out = await outBy();
      const sign = await sample.evaluate((e, right) => {
        const panel = (n) => [...(n.parentElement?.children ?? [])].find((s) => s !== n && s.getAttribute("aria-hidden") === "true" && getComputedStyle(s).position === "absolute" && s.querySelector("svg, [dir]"));
        let n = e;
        while (n && !panel(n)) n = n.parentElement;
        if (!n) return null;
        const p = panel(n), box = p.getBoundingClientRect();
        return [...p.querySelectorAll("svg, [dir]")].map((s) => {
          const b = s.getBoundingClientRect();
          return { what: s.textContent || "glyph", from: Math.round(right ? b.left - box.left : box.right - b.right), to: Math.round(right ? b.right - box.left : box.right - b.left), tall: b.top >= box.top && b.bottom <= box.bottom };
        });
      }, dx > 0);
      for (const part of [0.4, 0.1]) await send("touchMove", [{ x: 187 + dx * part, y: at, id: 0 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(600);
      check(`catalogue: at the largest text the sign ${dx > 0 ? "on the left" : "on the right"} is whole in the 72 pt that make the panel solid`, out >= 72 && out <= 75 && !!sign?.length && sign.every((s) => s.from >= 0 && s.to <= 72 && s.tall), `the row ${out} pt out, ${JSON.stringify(sign)}`);
    }
    check("no page errors", errors.length === 0, errors.join("; ").slice(0, 200));
    await ctx.close();
  } catch (e) {
    check("played to the end", false, e.message.split("\n")[0]);
  }
  const passed = results.filter(Boolean).length;
  console.log([...lines, `${motion ? "motion on" : "Reduce Motion"}: ${passed}/${results.length} swipe checks passed`].join("\n"));
  return [passed, results.length];
}

const largest = serveExport(dist, AX5);
largest.listen(0, () => server.listen(0, async () => {
  const wanted = process.env.GAS_MOTION_ENGINE || "legacy";
  const engine = engineOf();
  console.log(`${engine === wanted ? "OK  " : "FAIL"} the export's engine is ${wanted}${engine === wanted ? "" : ` (got ${engine})`}`);
  const browser = await chromium.launch();
  let all;
  try {
    all = await Promise.all([true, false].filter((m) => only === null || m === (only === "on")).map((m) => play(browser, `http://localhost:${server.address().port}`, `http://localhost:${largest.address().port}`, m)));
  } finally {
    await browser.close();
    server.close();
    largest.close();
  }
  const [passed, total] = [0, 1].map((k) => all.reduce((n, r) => n + r[k], 0));
  console.log(`${passed}/${total} swipe checks passed`);
  process.exit(passed === total && engine === wanted ? 0 : 1);
}));
