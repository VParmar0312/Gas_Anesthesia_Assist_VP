/**
 * S-934: whether everything on Today starts and ends on the page's two sides, on the web export (synthetic data only).
 *   node scripts/today-sides-check.js expo/dist [--shots <dir>] [--port <n>]
 * iPhone SE, 17 Pro and Pro Max (375, 402 and 440 wide), text at 1x and the largest, light and dark, with a case today, a case
 * logged and a favorite. Each line of controls (those that share a height on the page) must start and end within 1 px of the
 * capture bar's sides; favorites are chips, whose lines only start there. Crisis and its word must be in the middle of the page.
 * S-948: and, once at each width, the journey: today's case, pressed on Today and on Plan, opens on the OR tab, whose Back leads
 * to the tab it came from; the case has no second page behind it, also when OR was left on its tools. A case nobody has worked on
 * yet opens there on Prep and stays unmarked; worked on, it opens on In room. Exits 1 when anything above is not so.
 * The largest text is emulated as scripts/screen-measures.js says; the phone itself is looked at on a simulator.
 */
const path = require("path");
const { chromium } = require("playwright");
const { serveExport, scaleText, AX5 } = require("./screen-measures");
const storage = require("./case-storage");
const PORT = require("./port-arg")(0);
const args = process.argv.slice(2);
const shots = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : null;
const WIDTHS = { 375: 667, 402: 874, 440: 956 };

let failures = 0;
const say = (ok, what) => {
  if (!ok) failures++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};
const dismiss = async (page) => {
  for (const name of [/^Skip/, /^Not now$/]) {
    const b = page.getByRole("button", { name }).first();
    if (await b.isVisible().catch(() => false)) await b.click();
  }
};

/** The lines of controls on Today, top to bottom, and the Crisis chip's own word. */
const lines = (page) =>
  page.evaluate(() => {
    const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left < innerWidth && r.right > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
    const name = (el) => (el.getAttribute("aria-label") || el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 40);
    const all = [...document.querySelectorAll("[role=button],button,a[href],input")].filter((el) => shown(el) && !el.parentElement.closest("[role=button],button,a[href]") && !el.closest("[role=tablist]"));
    // S-084: a field's own frame is the box round it, with its search glass.
    const box = (el) => (el.matches("input") ? el.parentElement : el).getBoundingClientRect();
    const rows = [];
    for (const el of all.map((e) => ({ name: name(e), r: box(e) })).sort((a, b) => a.r.top - b.r.top)) {
      const row = rows.at(-1);
      if (row && el.r.top < row.bottom - 1) { row.names.push(el.name); row.left = Math.min(row.left, el.r.left); row.right = Math.max(row.right, el.r.right); row.bottom = Math.max(row.bottom, el.r.bottom); }
      else rows.push({ names: [el.name], left: el.r.left, right: el.r.right, bottom: el.r.bottom });
    }
    const chip = all.find((el) => el.getAttribute("aria-label") === "Crisis scenarios");
    const word = document.createRange();
    word.selectNodeContents(chip);
    const w = [...chip.querySelectorAll("*")].find((e) => e.children.length === 0 && e.textContent.trim() === "Crisis").getBoundingClientRect();
    return { rows: rows.map((r) => ({ names: r.names, left: r.left, right: innerWidth - r.right })), chip: box(chip).left + box(chip).width / 2 - innerWidth / 2, word: w.left + w.width / 2 - innerWidth / 2 };
  });

(async () => {
  const dist = args[0] || path.join(__dirname, "..", "expo", "dist");
  const browser = await chromium.launch();
  const servers = [];
  const serve = async (scale) => {
    const s = serveExport(dist, scale);
    await new Promise((done) => s.listen(servers.length ? 0 : PORT, done));
    servers.push(s);
    return `http://localhost:${s.address().port}`;
  };
  try {
    const [plain, large] = [await serve(1), await serve(AX5)];
    const first = await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" });
    const page = await first.newPage();
    await page.goto(plain + "/today", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    await dismiss(page);
    for (const text of ["Lap chole", "Right hip arthroplasty"]) {
      await page.goto(plain + "/capture", { waitUntil: "networkidle" });
      await page.getByRole("radio", { name: "When: Today" }).or(page.getByRole("button", { name: "When: Today" })).first().click();
      await page.getByLabel("Note or board").fill(text);
      await page.getByRole("button", { name: "Start the case", exact: true }).click();
      await page.waitForURL(/case\/case-/, { timeout: 12000 });
    }
    // One of the two is logged, for Repeat last.
    await page.goto(plain + "/log", { waitUntil: "networkidle" });
    await page.getByText("Labor epidural", { exact: true }).filter({ visible: true }).last().click();
    for (const [label, value] of [["Site", "Main OR"], ["Attending", "Attending A"]])
      await page.getByLabel(label + " (as on your ACGME list)", { exact: true }).pressSequentially(value);
    await require("./answer-starter")(page);
    await page.getByText("Save case", { exact: true }).filter({ visible: true }).last().click();
    await page.getByText(/^Saved G-/).first().waitFor({ timeout: 8000 });
    await page.goto(plain + "/library/drug-1", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /favorite/i }).first().click().catch(() => {});
    await page.waitForTimeout(500);
    const cases = await storage.read(page, "pages");
    const seed = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
    await first.close();
    const open = async (width, base, colorScheme) => {
      const ctx = await browser.newContext({ viewport: { width, height: WIDTHS[width] }, reducedMotion: "reduce", colorScheme });
      await ctx.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { for (const [k, x] of Object.entries(s)) localStorage.setItem(k, x); sessionStorage.setItem("seeded", "1"); } }, seed);
      const p = await ctx.newPage();
      await p.goto(base + "/today", { waitUntil: "networkidle" });
      await p.getByRole("button", { name: "Crisis scenarios" }).first().waitFor({ timeout: 10000 });
      await p.waitForTimeout(500);
      return p;
    };
    for (const width of Object.keys(WIDTHS).map(Number))
      for (const [text, base] of [["1x", plain], ["largest", large]])
        for (const scheme of ["light", "dark"]) {
          const p = await open(width, base, scheme);
          if (text !== "1x") { await scaleText(p, AX5); await p.waitForTimeout(400); }
          const { rows, chip, word } = await lines(p);
          const at = `${width} ${text} ${scheme}`;
          const bar = rows.find((r) => r.names.some((n) => /Paste or type a case/.test(n)));
          // Skip and Not my case are words in a line of words, inside their card's sides.
          const measured = rows.filter((r) => !r.names.every((n) => /^Skip$|^Not my case/.test(n)));
          const off = measured.filter((r) => Math.abs(r.left - bar.left) > 1 || (!r.names.some((n) => /^All favorites|, saved|Propofol/i.test(n)) && Math.abs(r.right - bar.right) > 1));
          say(Math.abs(bar.left - bar.right) <= 1 && !off.length, `${at}: ${measured.length} lines on the capture bar's sides, ${bar.left} and ${bar.right}${off.length ? `; not: ${off.map((r) => `${r.names.join(" + ")} (${r.left.toFixed(1)}, ${r.right.toFixed(1)})`).join("; ")}` : ""}`);
          say(Math.abs(chip) <= 1 && Math.abs(word) <= 1, `${at}: Crisis is ${chip.toFixed(1)} from the middle, its word ${word.toFixed(1)}`);
          if (shots) await p.screenshot({ path: path.join(shots, `today-${width}-${text}-${scheme}.png`), fullPage: false });
          await p.context().close();
        }
    const room = cases[0].draft.procedure;
    for (const width of Object.keys(WIDTHS).map(Number)) {
      const p = await open(width, plain, "light");
      p.setDefaultTimeout(6000);
      const url = () => new URL(p.url()).pathname + new URL(p.url()).search;
      const step = async (what, act, want) => {
        await act();
        await p.waitForTimeout(900);
        say(want.test(url()), `${width}: ${what}: ${url()}`);
      };
      /** The one in front: a tab that was left stays drawn under the next one. */
      const inFront = async (name, role = "button") => {
        const all = p.getByRole(role, { name, exact: true }).filter({ visible: true });
        for (let i = 0; i < (await all.count()); i++)
          if (await all.nth(i).evaluate((el) => { el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && el.contains(hit); })) return all.nth(i);
        return null;
      };
      const press = async (name) => {
        const at = await inFront(name);
        if (!at) throw new Error(`${name} is not in front`);
        await at.click();
      };
      /** The stage OR is on, and whether the case was ever worked on. */
      const stageIs = async (want, worked) => {
        const on = (await inFront(want, "tab"))?.getAttribute("aria-selected");
        const at = (await storage.read(p, "pages")).find((c) => c.id === cases[0].id).roomAt;
        say((await on) === "true" && !!at === worked, `${width}: OR is on ${want}, the case ${at ? "worked on" : "not worked on"}`);
      };
      const card = () => press(new RegExp(room, "i"));
      const back = () => press("Back");
      const tab = (name) => p.getByRole("tab", { name: new RegExp(`^${name}`) }).click();
      try {
        await step("the card on Today", card, /^\/or\?from=/);
        say(!!(await inFront("Case done · log it")), `${width}: it is the case's page`);
        await stageIs("Prep", false);
        await step("Back", back, /^\/today$/);
        await step("Plan", () => tab("Plan"), /^\/plan$/);
        await step("the card on Plan", card, /^\/or\?from=/);
        await step("Back", back, /^\/plan$/);
        await step("OR by its tab", () => tab("OR"), /^\/or$/);
        await stageIs("In room", false);
        say((await inFront("Back")) === null, `${width}: no Back on OR opened by its own tab`);
        await step("OR's tools", () => press(/^All tools/), /^\/or\/tools/);
        await step("Plan", () => tab("Plan"), /^\/plan$/);
        await step("the card on Plan, OR left on its tools", card, /^\/or\?from=/);
        const pages = await p.evaluate(() => [...document.querySelectorAll("[role=button]")].filter((b) => /^Case done · log it/.test(b.textContent.trim())).length);
        say(pages === 1, `${width}: the case has ${pages} page${pages === 1 ? "" : "s"} in all`);
        await stageIs("Prep", false);
        await (await inFront("In room", "tab")).click();
        await p.waitForTimeout(900);
        await stageIs("In room", true);
        // Left by a tab and not by Back, so what the card said last time is still there.
        await step("Today", () => tab("Today"), /^\/today$/);
        await step("the card of a case worked on", card, /^\/or\?from=[^&]*$/);
        await stageIs("In room", true);
        await step("Plan", () => tab("Plan"), /^\/plan$/);
        await step("its card on Plan", card, /^\/or\?from=[^&]*$/);
        await step("Back", back, /^\/plan$/);
      } catch (e) {
        if (shots) await p.screenshot({ path: path.join(shots, `journey-${width}.png`) });
        say(false, `${width}: the journey stopped at ${url()}: ${String(e).split("\n")[0]}`);
      }
      await p.context().close();
    }
  } finally {
    await browser.close();
    for (const s of servers) s.close();
  }
  console.log(failures ? `${failures} FAILED` : "today-sides-check: all OK");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
