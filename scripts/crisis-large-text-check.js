#!/usr/bin/env node
/**
 * S-192, S-200: two checks of the crisis screens on the web export.
 *
 *   node scripts/crisis-large-text-check.js expo/dist [--port 0] [--check fold|sources|all] [--shot <dir>]
 *
 * fold (S-192): /or/crisis at 375 x 667 (an SE) at the largest text (AX5, 3.571), as scripts/screen-measures.js serves and
 * grows it: the app is told its text size, so it draws its own layouts for it (S-732: before, it drew the default ones):
 * the safety sentence under the title reads word for word "Call for help. Use the locally adopted emergency pathway."
 * (D-74), and the first line of the first protocol row ("Malignant hyperthermia") ends above the fold: the top of the
 * tab bar, or the bottom of the window where no tab bar shows.
 * sources (S-200): /or/crisis/mh at 375 x 667 and the default text size, light and dark, with Sources opened: every
 * text that opening Sources adds (each source's title, version, checked date and its link row) is checked up its
 * ancestors, and none may sit in a block with both a border and a fill (04 §2.5: a fill or a border, never both). At
 * least one source title and one "Open authoritative source" must show, or the check did not run. Each link must also
 * be drawn in a colour no other added text has (it is the group's only action: teal, not body ink) and sit on a
 * pressable at least 48 px tall.
 * --shot <dir> saves crisis-list-3571.png (fold) and mh-sources-<scheme>.png (sources).
 * Exit 0: every check passed. Exit 1: a check failed. Exit 2: bad arguments, or a screen or control was not found.
 * Writes nothing to the app; uses the Playwright and Chromium the image provides.
 */
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { AX5, serveExport, scaleText } = require("./screen-measures");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8098); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const check = opt("check", "all");
const shot = opt("shot", "");
const SAFETY = "Call for help. Use the locally adopted emergency pathway.";
const FIRST_ROW = "Malignant hyperthermia";
if (!dist || !fs.existsSync(path.join(dist, "index.html")) || !["fold", "sources", "all"].includes(check)) {
  console.error("usage: node scripts/crisis-large-text-check.js expo/dist [--port <n>] [--check fold|sources|all] [--shot <dir>]");
  process.exit(2);
}
if (shot) fs.mkdirSync(shot, { recursive: true });

async function foldCheck(browser, base) {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 } })).newPage();
  await page.goto(base + "/or/crisis", { waitUntil: "networkidle" });
  await waitForScreen(page, "/or/crisis");
  await page.waitForTimeout(400);
  await scaleText(page, AX5);
  await page.waitForTimeout(300);
  const r = await page.evaluate(({ SAFETY, FIRST_ROW }) => {
    const vis = (e) => e.checkVisibility() && e.getBoundingClientRect().height > 0;
    const ownText = (e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
    const find = (t) => [...document.querySelectorAll("body *")].find((e) => vis(e) && ownText(e) === t);
    const safety = find(SAFETY);
    const row = find(FIRST_ROW);
    let firstLine = null;
    if (row) {
      const node = [...row.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((x) => x.height > 0);
      if (rects.length) firstLine = { top: Math.round(rects[0].top), bottom: Math.round(rects[0].bottom) };
    }
    const tabs = [...document.querySelectorAll('[role="tablist"]')].find(vis);
    const fold = tabs ? Math.round(tabs.getBoundingClientRect().top) : innerHeight;
    return { safety: !!safety, firstLine, fold, foldIs: tabs ? "tab bar top" : "window bottom" };
  }, { SAFETY, FIRST_ROW });
  if (shot) await page.screenshot({ path: path.join(shot, "crisis-list-3571.png") });
  await page.context().close();
  console.log(`/or/crisis at 375x667, text scale ${AX5}`);
  let code = 0;
  if (!r.firstLine) {
    console.log(`FAIL: no row reading "${FIRST_ROW}"`);
    return 2;
  }
  if (r.safety) console.log(`OK: the safety sentence reads "${SAFETY}"`);
  else {
    console.log(`FAIL: no text reading "${SAFETY}" word for word`);
    code = 1;
  }
  const line = `first row's first line ${r.firstLine.top}-${r.firstLine.bottom} px, fold ${r.fold} px (${r.foldIs})`;
  if (r.firstLine.bottom <= r.fold) console.log(`OK: ${line}`);
  else {
    console.log(`FAIL: ${line}: no protocol row on the first screen`);
    code = 1;
  }
  return code;
}

async function sourcesCheck(browser, base) {
  let code = 0;
  for (const scheme of ["light", "dark"]) {
    const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: scheme, reducedMotion: "reduce" })).newPage();
    await page.goto(base + "/or/crisis/mh", { waitUntil: "networkidle" });
    await waitForScreen(page, "/or/crisis/mh");
    await page.waitForTimeout(400);
    const textsBefore = () =>
      page.evaluate(() => {
        // Mark every element that has its own text now, so the texts that opening Sources adds can be told apart.
        for (const e of document.querySelectorAll("body *"))
          if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) e.setAttribute("data-cltc-before", "");
      });
    await textsBefore();
    const sources = page.getByRole("button", { name: /Sources$/ }).filter({ visible: true }).last();
    if (!(await sources.count())) {
      console.log(`FAIL (${scheme}): no Sources control on /or/crisis/mh`);
      code = 2;
      await page.context().close();
      continue;
    }
    await sources.scrollIntoViewIfNeeded();
    await sources.click();
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => {
      const added = [...document.querySelectorAll("body *")].filter(
        (e) =>
          !e.hasAttribute("data-cltc-before") &&
          e.checkVisibility() &&
          [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
      );
      const both = [];
      for (const t of added) {
        for (let e = t; e && e !== document.body; e = e.parentElement) {
          const s = getComputedStyle(e);
          const border = ["Top", "Right", "Bottom", "Left"].some(
            (k) =>
              parseFloat(s[`border${k}Width`]) > 0 &&
              s[`border${k}Style`] !== "none" &&
              !/rgba\(\d+, \d+, \d+, 0\)/.test(s[`border${k}Color`]),
          );
          const fill = s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent";
          if (border && fill) {
            both.push({ text: t.textContent.trim().slice(0, 50), bg: s.backgroundColor, border: `${s.borderTopWidth} ${s.borderTopColor}` });
            break;
          }
        }
      }
      // S-200 fix: the link's colour against every other added text's, and its pressable's height.
      const isLink = (e) => /^Open authoritative source/.test(e.textContent.trim());
      const others = new Set(added.filter((e) => !isLink(e)).map((e) => getComputedStyle(e).color));
      const linkRows = added.filter(isLink).map((e) => {
        const color = getComputedStyle(e).color;
        const button = e.closest('[role="button"]');
        return { color, sameAsText: others.has(color), height: button ? Math.round(button.getBoundingClientRect().height) : 0 };
      });
      return {
        added: added.map((e) => e.textContent.trim()),
        both,
        linkRows,
      };
    });
    const links = r.added.filter((t) => /^Open authoritative source/.test(t)).length;
    const titles = r.added.filter((t) => !/^Open authoritative source/.test(t)).length;
    console.log(`/or/crisis/mh, ${scheme}, Sources open: ${r.added.length} texts added (${links} link row${links === 1 ? "" : "s"})`);
    if (!links || !titles) {
      console.log(`FAIL (${scheme}): Sources did not open (no source text or no "Open authoritative source")`);
      code = Math.max(code, 2);
    } else if (r.both.length) {
      for (const b of r.both) console.log(`FAIL (${scheme}): "${b.text}" sits in a block with a border (${b.border}) and a fill (${b.bg})`);
      code = Math.max(code, 1);
    } else console.log(`OK (${scheme}): no source text sits in a block with both a border and a fill`);
    for (const l of r.linkRows) {
      const ok = !l.sameAsText && l.height >= 48;
      console.log(
        `${ok ? "OK" : "FAIL"} (${scheme}): link drawn in ${l.color}${l.sameAsText ? ", the same colour as the source text" : ", a colour no source text has"}; pressable ${l.height} px tall`,
      );
      if (!ok) code = Math.max(code, 1);
    }
    if (shot) {
      // The whole opened group: the page scrolled to its end, where Sources is the last block.
      await page.evaluate(() => {
        for (const el of document.querySelectorAll("body *"))
          if (/(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight;
      });
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(shot, `mh-sources-${scheme}.png`) });
    }
    await page.context().close();
  }
  return code;
}

/** Runs one check on the export served at a text size. */
async function at(fontScale, run) {
  const server = serveExport(dist, fontScale);
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch();
  try {
    return await run(browser, `http://localhost:${server.address().port}`);
  } finally {
    await browser.close();
    await new Promise((r) => server.close(r));
  }
}

(async () => {
  try {
    const codes = [];
    if (check !== "sources") codes.push(await at(AX5, foldCheck));
    if (check !== "fold") codes.push(await at(1, sourcesCheck));
    process.exit(Math.max(...codes));
  } catch (e) {
    console.error(e.message);
    process.exit(2);
  }
})();
