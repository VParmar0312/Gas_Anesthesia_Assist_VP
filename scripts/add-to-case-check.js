#!/usr/bin/env node
// S-054: with no open case a tool page shows no Add to case; after starting a synthetic case, Add to case puts the
// tool on it, the button turns into "On the case", and the case page's Open chip returns to the tool. Also a drug page,
// a dose line and the ABG worksheet's typed values into the notes, setup checklists in part, and the case page's own
// Library search. U4.6 fix 9: a tool opened from a case that is not the current one links to that case.
// S-478: a drug page opened from it too.
// Usage: node scripts/add-to-case-check.js expo/dist (exits 1 on a failure)
const { chromium } = require("../expo/node_modules/playwright");
const offlinePage = require("./offline-page");
const storage = require("./case-storage");
(async () => {
  const browser = await chromium.launch();
  const out = [];
  try {
    const { page, go, tap, errors } = await offlinePage(browser);
    const btn = (name) => page.getByRole("button", { name }).filter({ visible: true });
    await go("/tool/apfel"); await page.getByText("Apfel PONV risk").first().waitFor();
    await page.waitForTimeout(800);
    out.push(["no case: no Add to case", (await btn(/^Add to case/).count()) === 0]);
    // U4.6 (S-090): a tool opened on its own offers no Add result to notes, even once its result shows.
    for (const f of ["Female sex", "History of PONV or motion sickness", "Nonsmoker", "Postoperative opioids expected"])
      await page.getByLabel(`${f}: Yes`, { exact: true }).first().click();
    await page.waitForTimeout(400);
    out.push(["no case: result shows, no Add result to notes", (await page.getByText(/^Source: /).count()) === 1 && (await btn(/^Add result to notes/).count()) === 0 && (await btn(/^Result to case notes/).count()) === 0]);
    await go("/case/new");
    await page.getByRole("button", { name: "When: Today", exact: true }).click();
    await page.getByLabel("Note or board").fill("Lap chole");
    await tap("Start the case");
    await page.waitForURL(/case\/case-/);
    const caseUrl = new URL(page.url()).pathname;
    await go("/tool/apfel"); await page.waitForTimeout(1200);
    const add = btn(/^Add to case · /);
    out.push(["case open: Add to case shown", (await add.count()) === 1]);
    if (await add.count()) await add.first().click();
    await page.waitForTimeout(800);
    out.push(["after tap: On the case", (await btn(/^On the case · open /).count()) === 1]);
    const saved = (await storage.read(page, "pages"))[0].checklist.filter((i) => i.source === "library:apfel").length;
    out.push(["saved once on the case", saved === 1]);
    await go(caseUrl); await page.waitForTimeout(1200);
    // A reference item has no section of its own, so it sits under "Other", which starts folded.
    const other = btn(/^Other, /);
    if (await other.count()) await other.first().click();
    await page.waitForTimeout(400);
    await page.getByText("Apfel PONV risk", { exact: true }).first().scrollIntoViewIfNeeded().catch(() => {});
    const open = btn(/^Open Apfel PONV risk, opens calculator$/);
    out.push(["case page: item and Open chip", (await open.count()) === 1]);
    if (await open.count()) { await open.first().click(); await page.waitForTimeout(1000); }
    out.push(["Open returns to the tool", /\/tool\/apfel/.test(page.url())]);
    await go("/library/drug-1"); await page.waitForTimeout(1200);
    const addDrug = btn(/^Add to case · /);
    if (await addDrug.count()) await addDrug.first().click();
    await page.waitForTimeout(600);
    out.push(["drug page adds too", (await btn(/^On the case · open /).count()) === 1]);
    await go(caseUrl); await page.waitForTimeout(1200);
    // A drug page goes under Drugs (S-054); open it if it is folded.
    if ((await btn(/^Drugs, /).count()) && (await btn(/^Drugs, /).first().getAttribute("aria-expanded")) !== "true")
      await btn(/^Drugs, /).first().click();
    await page.waitForTimeout(400);
    out.push(["drug item opens page, not calculator", (await btn(/^Open .*, opens page$/).count()) === 1]);
    // S-054: the drug page's dose line into the case notes, word for word, once.
    await go("/library/drug-2"); await page.waitForTimeout(1200);
    const dose = btn(/^Dose to case notes · /);
    out.push(["drug page: Dose to case notes", (await dose.count()) === 1]);
    if (await dose.count()) await dose.first().click();
    await page.waitForTimeout(600);
    out.push(["after tap: Dose in case notes", (await btn(/^Dose in case notes · open /).count()) === 1]);
    const notes = (await storage.read(page, "pages"))[0].notes || "";
    out.push(["notes hold the dose line once", (notes.match(/\(Gas drug page\): /g) || []).length === 1]);
    // S-054: the ABG worksheet's typed values into the case notes, as typed; nothing offered before a value is typed.
    await go("/library/abg"); await page.waitForTimeout(1200);
    out.push(["ABG, nothing typed: no Values to case notes", (await btn(/^Values to case notes/).count()) === 0]);
    await page.getByLabel(/Arterial pH/).first().fill("7.31");
    await page.getByLabel(/Arterial CO₂/).first().fill("48");
    await page.waitForTimeout(400);
    const vals = btn(/^Values to case notes · /);
    out.push(["ABG typed: Values to case notes", (await vals.count()) === 1]);
    if (await vals.count()) await vals.first().click();
    await page.waitForTimeout(600);
    out.push(["after tap: Values in case notes", (await btn(/^Values in case notes · open /).count()) === 1]);
    const abgNotes = (await storage.read(page, "pages"))[0].notes || "";
    out.push(["notes hold the typed values once", abgNotes.split("ABG values (Gas worksheet): pH 7.31, PaCO₂ 48 mmHg").length === 2]);
    await go("/library/labs"); await page.waitForTimeout(1200);
    const addLabs = btn(/^Add to case · /);
    if (await addLabs.count()) await addLabs.first().click();
    await page.waitForTimeout(600);
    out.push(["Labs page adds too", (await btn(/^On the case · open /).count()) === 1]);
    // S-054: copy a setup checklist in part: tick two items, copy only those.
    await go("/library/setup-lap-chole"); await page.waitForTimeout(1500);
    out.push(["no ticks: no partial copy", (await btn(/^Copy the \d+ ticked/).count()) === 0]);
    const boxes = page.getByRole("checkbox").filter({ visible: true });
    await boxes.nth(0).click(); await boxes.nth(1).click(); await page.waitForTimeout(400);
    const part = btn("Copy the 2 ticked to my checklists");
    out.push(["two ticked: partial copy offered", (await part.count()) === 1]);
    if (await part.count()) { await part.first().click(); await page.waitForURL(/my-checklists\/my-/).catch(() => {}); }
    const mine = await page.evaluate(() => JSON.parse(localStorage.getItem("gas:my-checklists:v1") || '{"data":[]}').data[0]);
    out.push(["my checklist holds the two items", !!mine && mine.phases.reduce((n, p) => n + p.items.length, 0) === 2 && /\(part\)$/.test(mine.title)]);
    // S-054: the ticked part of another setup onto the open case.
    await go("/library/setup-cesarean"); await page.waitForTimeout(1500);
    const cb = page.getByRole("checkbox").filter({ visible: true });
    await cb.nth(0).click(); await cb.nth(2).click(); await page.waitForTimeout(400);
    const toCase = btn(/^Add the 2 ticked to case · /);
    out.push(["case open: Add the 2 ticked to case", (await toCase.count()) === 1]);
    if (await toCase.count()) await toCase.first().click();
    await page.waitForTimeout(800);
    const onCase = (await storage.read(page, "pages"))[0].checklist.filter((i) => i.source === "setup-cesarean").length;
    out.push(["two setup items on the case", onCase === 2]);
    // S-054: from the case page itself: the Library search in "Add to this case" adds a page without leaving the case.
    await go(caseUrl); await page.waitForTimeout(1200);
    await btn("Add to this case").first().click(); await page.waitForTimeout(300);
    await btn("Add from the Library").first().click(); await page.waitForTimeout(300);
    const search = page.getByLabel("Search drugs, tools, blocks, setups").first();
    await search.fill("apfel"); await page.waitForTimeout(400);
    out.push(["case page search: Apfel already on the case", (await page.getByText("On the case: Apfel PONV risk").count()) === 1]);
    await search.fill("pecs"); await page.waitForTimeout(400);
    const pecs = btn("Add Pecs I/II and serratus anterior plane blocks");
    out.push(["case page search: a result to add", (await pecs.count()) === 1]);
    if (await pecs.count()) await pecs.first().click();
    await page.waitForTimeout(800);
    const pecsOn = (await storage.read(page, "pages"))[0].checklist.filter((i) => i.source === "library:block-pecs-serratus").length;
    out.push(["added once, still on the case page", pecsOn === 1 && new URL(page.url()).pathname === caseUrl]);
    out.push(["then reads as on the case", (await page.getByText("On the case: Pecs I/II and serratus anterior plane blocks").count()) === 1]);
    // U4.6 fix 9: a second synthetic case started now is the current case; a tool opened from the first one
    // (?caseId=) names and links to the first one only.
    const firstId = caseUrl.split("/").pop();
    await go("/case/new");
    await page.getByRole("button", { name: "When: Today", exact: true }).click();
    await page.getByLabel("Note or board").fill("Synthetic second case");
    await tap("Start the case");
    await page.waitForURL((u) => /case\/case-/.test(u.pathname) && u.pathname !== caseUrl);
    const secondId = new URL(page.url()).pathname.split("/").pop();
    await go(`/tool/ebv?caseId=${firstId}`); await page.waitForTimeout(1200);
    const link = btn(/^Link this tool to case · /);
    const linkName = (await link.count()) ? await link.first().getAttribute("aria-label") || await link.first().innerText() : "";
    out.push(["from the first case: Link names it, not the current case", (await link.count()) === 1 && /Lap chole/i.test(linkName) && !/second/i.test(linkName)]);
    if (await link.count()) await link.first().click();
    await page.waitForTimeout(800);
    const all = await storage.read(page, "pages");
    const where = [firstId, secondId].map((id) => all.find((c) => c.id === id).checklist.filter((i) => i.source === "library:ebv").length);
    out.push(["the link lands on the first case, not the current one", where[0] === 1 && where[1] === 0]);
    // S-478: by taps from the first case's page to All tools, then a drug page of it: the buttons stay with it.
    await go(caseUrl); await page.waitForTimeout(1200);
    await btn(/^All tools/).first().click(); await page.waitForTimeout(1000);
    out.push(["All tools keeps the first case", new URL(page.url()).searchParams.get("caseId") === firstId]);
    await go("/library/drug-3?caseId=" + firstId); await page.waitForTimeout(1200);
    const mineOnly = btn(/^Add to case · /);
    out.push(["drug page from the first case: the button names it", (await mineOnly.count()) === 1 && /Lap chole/i.test(await mineOnly.first().innerText())]);
    if (await mineOnly.count()) await mineOnly.first().click();
    await btn(/^Dose to case notes · Lap chole/i).first().click().catch(() => {});
    await page.waitForTimeout(800);
    const both = await storage.read(page, "pages");
    const drugOn = [firstId, secondId].map((id) => both.find((c) => c.id === id).checklist.filter((i) => i.source === "library:drug-3").length);
    out.push(["the drug lands on the first case, not the current one", drugOn[0] === 1 && drugOn[1] === 0 && !both.find((c) => c.id === secondId).notes]);
    // S-242: a second lap chole today. The button for the current one and the one for the first case (?caseId=) read apart.
    await go("/case/new");
    await page.getByRole("button", { name: "When: Today", exact: true }).click();
    await page.getByLabel("Note or board").fill("Lap chole");
    await tap("Start the case");
    await page.waitForURL((u) => /case\/case-/.test(u.pathname) && ![firstId, secondId].some((id) => u.pathname.endsWith(id)));
    // S-241: the first case was worked on last, so it stays the current one until the new one is opened in the room.
    await go(new URL(page.url()).pathname + "?stage=room"); await page.waitForTimeout(1200);
    const words = [];
    for (const [route, name] of [["/tool/rcri", /^Add to case · /], [`/tool/rcri?caseId=${firstId}`, /^Link this tool to case · /]]) {
      await go(route); await page.waitForTimeout(1200);
      words.push((await btn(name).first().innerText()).replace(name, ""));
    }
    out.push([`two lap choles today read apart (${words.join(" / ")})`, words.every((w) => /^Lap chole · /i.test(w)) && words[0] !== words[1]]);
    // S-242: Wrap up lists both, and no two of its buttons have one spoken name.
    await go("/log?wrap=1"); await page.waitForTimeout(1200);
    const names = await page.evaluate(() => [...document.querySelectorAll("[aria-label]")].filter((e) => e.offsetParent).map((e) => e.getAttribute("aria-label")).filter((n) => /^(Log |Open )?Lap chole/i.test(n)));
    out.push([`Wrap up: ${names.length} buttons name a lap chole, each its own`, names.length > 2 && new Set(names).size === names.length]);
    out.push(["no page errors", errors.length === 0]);
  } finally {
    await browser.close();
  }
  for (const [k, v] of out) console.log(v ? "OK  " : "FAIL", k);
  process.exit(out.every(([, v]) => v) ? 0 : 1);
})();
