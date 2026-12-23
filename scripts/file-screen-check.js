#!/usr/bin/env node
// S-058: a screen check for expo/app/file/[id].tsx, which had none (the filing logic is covered by the e2e suite on the
// mock ACGME pages). The web export has no native web view, so this checks the paths a browser can reach: a case
// logged from the Log tab opens its filing screen from "File now on ACGME", titled with its procedure and no numeric
// date (U3.4), the screen says filing needs the iPhone app and lists the case's own values to copy (site, attending, the
// case id) as rows with a Copy button, and an id that is not saved says so.
// Usage: node scripts/file-screen-check.js expo/dist (exits 1 on a failure). Synthetic site and attending only.
const http = require("http"), fs = require("fs"), path = require("path");
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
const answerStarter = require("./answer-starter");
const storage = require("./case-storage");
const dist = path.resolve(process.argv[2] || "expo/dist");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".ttf": "font/ttf", ".png": "image/png" };
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 393, height: 852 }, reducedMotion: "reduce" })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  const out = [];
  const go = async (r) => { await page.goto(base + r, { waitUntil: "networkidle" }); await page.waitForTimeout(500); };
  const text = () => page.evaluate(() => document.body.innerText);
  const tap = async (name) => {
    const el = ["button", "tab", "link"].map((role) => page.getByRole(role, { name, exact: true }))
      .concat([page.getByLabel(name, { exact: true }), page.getByText(name, { exact: true })])
      .reduce((a, b) => a.or(b)).filter({ visible: true }).first();
    await el.waitFor({ state: "visible", timeout: 8000 });
    await el.click(); await page.waitForTimeout(400);
  };
  try {
    // A clean phone: put away the welcome sample, then log one complete case from a template.
    await go("/today");
    const notNow = page.getByText("Not now", { exact: true }).filter({ visible: true }).first();
    if (await notNow.waitFor({ timeout: 5000 }).then(() => true, () => false)) await notNow.click();
    await tap("Log"); await tap("Labor epidural");
    await page.getByLabel("Site (as on your ACGME list)", { exact: true }).first().fill("Main OR");
    await page.getByLabel("Attending (as on your ACGME list)", { exact: true }).first().fill("Attending A");
    // U3.4: the case's private label (its procedure) is what the filing screen's title names.
    await page.getByText(/Change details$/).filter({ visible: true }).first().click(); await page.waitForTimeout(400);
    await page.getByLabel("Private label (never sent; no patient identifiers)", { exact: true }).first().fill("Labor epidural");
    await answerStarter(page);
    await tap("Save case");
    const saved = (await text()).match(/Saved (G-[A-Z0-9]+)/);
    out.push(["a complete case is saved from the Log tab", !!saved]);
    const id = saved && saved[1];

    await tap("File now on ACGME");
    await page.waitForTimeout(800);
    out.push(["File now on ACGME opens this case's filing screen", page.url().endsWith(`/file/${id}`)]);
    const screen = await text();
    // U3.4 (S-058): the title names the procedure, and neither the title nor the subtitle is a numeric date (rule 8).
    out.push(["the screen is titled with the procedure (File: Labor epidural)", /File: Labor epidural/.test(screen)]);
    const lineOf = async (re) => { const el = page.getByText(re).filter({ visible: true }).first(); return (await el.count()) ? el.innerText() : ""; };
    const title = await lineOf(/^File: /);
    const subtitle = id ? await lineOf(new RegExp(`^${id} · `)) : "";
    out.push(["the title and the subtitle have no YYYY-MM-DD date", !!title && !!subtitle && !/\d{4}-\d{2}-\d{2}/.test(title + " " + subtitle)]);
    out.push(["it names the case", screen.includes(id)]);
    out.push(["without the iPhone app it says so", /Filing inside Gas needs the iPhone app/.test(screen)]);
    out.push(["it lists this case's values to copy", /Main OR/.test(screen) && /Attending A/.test(screen)]);
    // U3.4: each value is a row whose Copy button reads "Copy" and is named for its value.
    const copyButtons = page.getByRole("button", { name: /^Copy / }).filter({ visible: true });
    const copyWords = await copyButtons.evaluateAll((els) => els.map((e) => e.innerText.trim()));
    out.push(["the copy rows show a Copy button named for each value", copyWords.length >= 3 && copyWords.every((w) => w === "Copy") && (await page.getByRole("button", { name: "Copy Site", exact: true }).count()) === 1]);
    out.push(["no Submit control without the iPhone app (D-13)", await page.getByRole("button", { name: /^Submit/ }).filter({ visible: true }).count() === 0]);

    // S-238: a held case (a backup, or a reset filing status) is looked up, never filed; its own tap moves it on.
    await storage.write(page, "filing", { [id]: { status: "held", heldAt: "2026-12-22T12:00:00.000Z", from: "restore" } });
    const onLog = async (re) => { await go("/log"); return re.test(await text()); };
    out.push(["a held case is under Check your ACGME list first, not Ready to file", await onLog(/Check your ACGME list first \(1\)/) && !/Ready to file \(/.test(await text())]);
    await go(`/file/${id}`);
    const heldScreen = await text();
    out.push(["its screen says to look for it, with no values to copy and no Submit", heldScreen.includes(`Look for ${id} on your list.`) && (await page.getByRole("button", { name: /^(Copy|Submit)/ }).filter({ visible: true }).count()) === 0]);
    // Gas has read no list here, so it asks first; No changes nothing.
    const asked = [];
    let yes = false;
    page.on("dialog", (d) => { asked.push(d.message()); return yes ? d.accept() : d.dismiss(); });
    await tap("Not on ACGME");
    await page.waitForTimeout(800);
    out.push(["Not on ACGME asks before any list was read, names no case, and No keeps it held", asked.length === 1 && /Did you check your ACGME list\?/.test(asked[0]) && !asked[0].includes(id) && page.url().endsWith(`/file/${id}`) && (await storage.read(page, "filing"))[id].status === "held"]);
    yes = true;
    await tap("Not on ACGME");
    await page.waitForTimeout(800);
    out.push(["Not on ACGME goes to the Log, where it is ready to file", new URL(page.url()).pathname === "/log" && /Ready to file \(1\)/.test(await text()) && !/Check your ACGME list first/.test(await text())]);

    // S-351: "Already on ACGME" takes the case out of filing; the same screen has the way back, and it asks first.
    const buttons = (name) => page.getByRole("button", { name }).filter({ visible: true }).count();
    await go(`/file/${id}`);
    await tap("Already on ACGME");
    await page.waitForTimeout(800);
    out.push(["Already on ACGME: the screen says so, with nothing to copy or submit", (await text()).includes("Gas has not read it there") && (await buttons(/^(Copy|Submit)/)) === 0 && (await storage.read(page, "filing"))[id].status === "byWord"]);
    out.push(["the Log has it under neither Ready to file nor Check your ACGME list first", await onLog(/Logged/) && !/Ready to file \(|Check your ACGME list first/.test(await text())]);
    await tap("Progress");
    out.push(["complete, it counts in Progress", /1 recorded case/.test(await text()) && !/count yet|not counted here/.test(await text())]);
    // D-119: without its attending it is in progress; one tap finishes it, and it is still not ready to file.
    const [whole] = await storage.read(page, "log");
    const other = { ...whole, caseId: "G-22222" };
    await storage.write(page, "log", [{ ...whole, attending: "", reconcile: ["Finish: Attending"] }, other]);
    await storage.write(page, "filing", { [id]: { status: "byWord", saidAt: "2026-12-22T12:00:00.000Z" }, "G-22222": { status: "byWord", saidAt: "2026-12-22T12:00:00.000Z" } });
    await go(`/file/${id}`);
    out.push(["without its attending the screen says what Gas needs", /Gas still needs: Attending\. It stays under To finish until then\./.test(await text())]);
    out.push(["and it is under To finish", await onLog(/To finish/)]);
    await tap("Attending A");
    await page.waitForTimeout(800);
    out.push(["one tap finishes it, still by the resident's word", new RegExp(`Finished ${id}: Attending A\\. On ACGME, by your word\\.`).test(await text()) && !/Ready to file/.test(await text())]);
    await storage.write(page, "log", [whole]);
    yes = false;
    await go(`/file/${id}`);
    await tap("Not on ACGME after all");
    await page.waitForTimeout(800);
    out.push(["Not on ACGME after all asks, and No keeps it", asked.length === 3 && (await storage.read(page, "filing"))[id].status === "byWord"]);
    yes = true;
    await tap("Not on ACGME after all");
    await page.waitForTimeout(800);
    out.push(["yes makes it ready to file again", new URL(page.url()).pathname === "/log" && /Ready to file \(1\)/.test(await text())]);

    // S-238: a held case whose label is not a Gas label keeps it until the list is checked; a new label would lose the hold.
    const at = "2026-12-22T12:00:00.000Z";
    const draft = { kind: "procedure", caseId: "case7", date: "2026-12-01", procedure: "Appendectomy", yearInProgram: 2, ageBand: "12 to <65 years", site: "Main OR", attending: "Attending A", asa: 2, emergency: false, anesthesia: ["General"], lifeThreatening: "None", difficultAirway: "None", airwayTechniques: [], vascularAccess: [], monitoring: [] };
    const page7 = { id: "case-7", createdAt: at, updatedAt: at, loggedAt: at, setupIds: [], draft, checklist: [], status: "planned", history: [{ at, input: "manual", added: "synthetic" }] };
    await storage.write(page, "log", [draft]);
    await storage.write(page, "pages", [page7]);
    await storage.write(page, "filing", { case7: { status: "held", heldAt: at, from: "restore" } });
    const button = (name) => page.getByRole("button", { name, exact: true }).filter({ visible: true });
    const sheet = async () => { await go("/case/case-7"); const line = await text(); await tap("Finish the log (1 to answer)"); await page.waitForTimeout(400); return line; };
    const line7 = await sheet();
    out.push(["the page of a held case with another label says to check the list first", /In your case log\. Check your ACGME list first, then make a new Gas label/.test(line7)]);
    out.push(["its log sheet offers the list check, not a new label", (await button("Make a new Gas label").count()) === 0 && (await button("Check ACGME list").count()) === 1]);
    await tap("Check ACGME list");
    await page.waitForTimeout(800);
    out.push(["that opens its filing screen", page.url().endsWith("/file/case7") && /Look for case7 on your list\.[^]*it stays under To finish\./.test(await text())]);
    await tap("Not on ACGME");
    await page.waitForTimeout(800);
    await sheet();
    out.push(["after Not on ACGME the new label is offered", (await button("Make a new Gas label").count()) === 1]);
    await tap("Make a new Gas label");
    out.push(["and the case takes it", /^G-/.test((await storage.read(page, "log"))[0].caseId)]);

    await go("/file/G-NOTSAVED");
    out.push(["an id that is not saved says so", /This case is no longer saved\./.test(await text())]);
    out.push(["no page errors", errors.length === 0]);
  } catch (e) {
    out.push([`script stopped: ${String(e.message || e).slice(0, 100)}`, false]);
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  if (errors.length) console.log("page errors:", errors.join(" | "));
  await browser.close(); server.close(); process.exit(out.every(([, v]) => v) ? 0 : 1);
});
