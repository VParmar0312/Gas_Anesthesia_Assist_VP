#!/usr/bin/env node
/**
 * s4-w2 close check (S-219, S-220), on the web export. Synthetic storage only.
 *   node scripts/s4-w2-check.js expo/dist   (exits 1 on a failure)
 *
 * 1. S-219: Preferences open, Main site and Usual attending typed and saved. After "Reset preferences" both fields are
 *    empty, and leaving a field writes nothing back; after "Restore previous preferences" they show the restored
 *    names. Text being typed stays while another preference is saved.
 * 2. S-220: with one plan, Edit plans then Remove: no "Edit plans" or "Done" while its Undo shows; Undo brings it back.
 */
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const dist = path.resolve(process.argv[2] || "expo/dist");
let failed = 0;
const check = (ok, what) => {
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};
const server = http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fs.existsSync(f + ".html") ? f + ".html" : path.join(dist, "index.html");
  r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

const PREFS = "gas:preferences:v1";
const demo = require("./synthetic-lists").sceneSeed("demo");
const storage = require("./case-storage");
const withPrefs = (extra) => {
  const p = JSON.parse(demo[PREFS]);
  return { ...demo, [PREFS]: JSON.stringify({ ...p, data: { ...p.data, ...extra } }) };
};

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const open = async (seed, route) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" });
    await ctx.addInitScript((s) => {
      if (sessionStorage.getItem("s4w2-seeded")) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      sessionStorage.setItem("s4w2-seeded", "1");
    }, seed);
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    await page.goto(base + route, { waitUntil: "networkidle" });
    await page.waitForTimeout(900);
    return { ctx, page };
  };
  const button = (page, name) => page.getByRole("button", { name }).filter({ visible: true });
  const tap = async (page, name) => {
    await button(page, name).first().click();
    await page.waitForTimeout(500);
  };

  try {
    {
      const { ctx, page } = await open(withPrefs({ homeSite: "Synthetic General", homeAttending: "Attending A" }), "/today/about");
      const site = page.getByLabel("Main site", { exact: true }), attending = page.getByLabel("Usual attending", { exact: true });
      const fields = async () => [await site.inputValue(), await attending.inputValue()].join(" | ");
      const stored = () => page.evaluate((k) => {
        const d = JSON.parse(localStorage.getItem(k)).data;
        return [d.homeSite ?? "", d.homeAttending ?? ""].join(" | ");
      }, PREFS);
      const type = async (field, text, leave) => {
        await field.fill(text);
        if (leave) await field.blur();
        await page.waitForTimeout(400);
      };
      const recover = async (name) => {
        await tap(page, name);
        await tap(page, "Confirm recovery action");
      };
      await tap(page, /You: role/);
      await tap(page, /Data: export/);
      await tap(page, /Recover or reset a local store/);
      await type(site, "Synthetic Children's", true);
      check((await stored()) === "Synthetic Children's | Attending A", `S-219 control, saved on blur: ${await stored()}`);

      // Another preference saved while the field is being typed in (a click that does not move the focus).
      await type(attending, "Attending Exam", false);
      await page.evaluate(() => [...document.querySelectorAll('[role="radio"],[role="button"]')].find((e) => e.textContent.trim() === "In-depth").click());
      await page.waitForTimeout(500);
      const mode = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).data.mode, PREFS);
      check(mode === "learn" && (await attending.inputValue()) === "Attending Exam", `S-219 text being typed stays while another preference is saved (mode ${mode}): ${await attending.inputValue()}`);
      await type(attending, "Attending B", true);

      await recover("Reset preferences");
      check((await fields()) === " | ", `S-219 fields after Reset preferences: "${await fields()}"`);
      for (const f of [site, attending]) {
        await f.focus();
        await f.blur();
        await page.waitForTimeout(300);
      }
      check((await stored()) === " | ", `S-219 stored after leaving both fields: "${await stored()}"`);

      await type(site, "Synthetic North", true);
      await type(site, "Synthetic South", true);
      await recover("Restore previous preferences");
      check((await fields()).startsWith("Synthetic North | "), `S-219 fields after Restore previous preferences: "${await fields()}"`);
      await site.focus();
      await site.blur();
      await page.waitForTimeout(300);
      check((await stored()).startsWith("Synthetic North | "), `S-219 stored after leaving Main site: "${await stored()}"`);
      await ctx.close();
    }
    {
      const seed = { ...demo }, cases = storage.seed(seed);
      const one = cases.read("pages").filter((c) => !c.loggedAt && !c.filedAt && !c.draft.sample).slice(0, 1);
      cases.write("pages", one);
      const { ctx, page } = await open(seed, "/plan");
      const toggles = async () => (await button(page, "Edit plans").count()) + (await button(page, "Done removing plans").count());
      check(one.length === 1 && (await toggles()) === 1, `S-220 control, one plan: Edit plans shown ${await toggles()}`);
      await tap(page, "Edit plans");
      await tap(page, /^Remove /);
      const undo = await button(page, /^Undo/).count();
      check(undo === 1 && (await toggles()) === 0, `S-220 while Undo shows (${undo}): Edit plans or Done shown ${await toggles()}`);
      await tap(page, /^Undo/);
      check((await toggles()) === 1 && (await button(page, /^Remove /).count()) === 1, `S-220 after Undo: Edit plans or Done shown ${await toggles()}`);
      await ctx.close();
    }
  } catch (e) {
    failed++;
    console.log(`FAIL stopped: ${e.message.split("\n").slice(0, 4).join(" / ")}`);
  }
  await browser.close();
  server.close();
  console.log(failed ? `s4-w2 check: ${failed} failed` : "s4-w2 check: all OK");
  process.exitCode = failed ? 1 : 0;
});
