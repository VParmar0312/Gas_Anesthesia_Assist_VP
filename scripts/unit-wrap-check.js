/**
 * C1.3 (T-C1.3): no line starts with a unit at the largest text.
 *
 * A dose is a number and its unit ("25–75 mcg/kg/min"). The app holds the two on one line with a no-break space, and
 * lets the unit go to the next line only when the two together are too long for a line (expo/utils/highlight.ts
 * openTooLong). This script opens the dose-bearing screens of the web export at the largest accessibility text (AX5,
 * 3.571, emulated as scripts/screen-measures.js does: the app is told the size and each text is then grown as iOS
 * grows it), at iPhone SE and Pro Max widths, and reads where every number and its unit were drawn:
 *
 *   miss    the unit starts a line and the number plus its unit, measured, fit the text column with room to spare
 *           (NEAR, below): a real fault. Exit 1.
 *   exempt  the unit starts a line and the number plus its unit, measured, are wider than the column: nothing can
 *           hold them on one line, so the break before the unit is the best one (the shipped openTooLong behaviour).
 *           Listed, never failed.
 *   near    the unit starts a line and the two, measured, fit the column by less than NEAR (12%). The app cannot
 *           measure text before it draws it: it decides on an estimate that errs wide on purpose (a dose held on a
 *           line too short for it is cut inside its unit, "mcg/kg/mi" / "n", which is the worse fault), and fonts
 *           differ between this browser and a phone by a few percent. Listed with its measure, never failed.
 *
 * The text column is the width the text's parent gives it (S-861), not the text's own box, which hugs its longest line.
 *
 * "Measured" is the browser's own boxes (Range.getClientRects), not the app's estimate, so the check does not repeat
 * the app's arithmetic. A dose is measured with what no line can part from it: a bracket before it, a comma or a
 * bracket after it. It reads every text on the page, whichever component drew it, so it needs no mark in the app.
 * A screen that does not render is a failure, never a pass. Synthetic data only (the demo scene).
 *
 * REPORT_ONLY: the crisis pages are read and their lines printed, but they do not fail the run. No unit of craft
 * session C1 edits a file under a crisis route, and a crisis screen's dose room keeps the width estimate it had before
 * C1.3 (expo/utils/highlight.ts EARLIER_EM, set by useDoseRoom from the screen's own route), with no width read back:
 * a crisis dose leaves its unit exactly where it did. So the three misses this prints for the crisis pages are old
 * ones, the same before and after C1.3; they are findings for the crisis units (C9), which move crisis break points
 * under their own rendered pins.
 *
 * Run from the repository root after `cd expo && npx expo export --platform web`:
 *   node scripts/unit-wrap-check.js expo/dist [--port <n>] [--routes /a,/b] [--json out.json] [--shots <dir>]
 *
 * It is not the phone: line breaks on an iPhone can differ, and the lead's native check is the proof.
 */
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { AX5, AX5_SIZES, serveExport, scaleText } = require("./screen-measures");

const PORT = require("./port-arg")(8098); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
// Every kind of screen that draws a dose: drug pages (a hero, a chip, an infusion rate in mcg/kg/min, a ceiling, a
// count of puffs), setup pages, the case page's checklist, a 2.0 crisis page and a v1.0.0 one, a calculator, and the
// five tab roots.
const ROUTES = [
  "/library/drug-1",
  "/library/rx-esmolol",
  "/library/rx-gabapentin",
  "/library/rx-albuterol-salbutamol",
  "/library/rx-dexmedetomidine",
  "/library/setup-asd-repair",
  "/library/setup-lap-chole",
  "/case/case-demo-lap-chole",
  "/or/crisis/malignant-hyperthermia",
  "/appstore/crisis/bronchospasm-severe",
  "/tool/apfel",
  "/today",
  "/plan",
  "/or",
  "/log",
  "/library",
];
// Read and printed, never failed (see the header).
const REPORT_ONLY = /^\/(or|appstore)\/crisis\//;
/** How close to its column a dose may be, measured, before a unit that starts a line counts as a miss. */
const NEAR = 0.12;
const routes = opt("routes", ROUTES.join(",")).split(",");
const jsonOut = opt("json", null);
const shots = opt("shots", null);
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/unit-wrap-check.js expo/dist [--port <n>] [--routes /a,/b] [--json out.json] [--shots <dir>]");
  process.exit(2);
}

/**
 * Runs in the page. Every number followed by a unit, read across the spans of one text, with where each was drawn.
 * Zero-width marks (U+200B, U+2060) and no-break spaces are the app's; they are skipped when the text is matched.
 */
function readDoses() {
  // The app's dose units (expo/utils/highlight.ts UNIT), longest first. A counted word or an age ("4 puffs", "6 y",
  // "120 compressions/min") is not one: at the largest text sizes the app lets those wrap on purpose (keepPlain,
  // S-148: held, they were cut inside the word), so they are not read here.
  const UNIT =
    "(?:mcg\\/kg\\/min|mcg\\/kg\\/h|ng\\/kg\\/min|mg\\/kg\\/h|mL\\/kg\\/h|mL\\/kg\\/min|L\\/min\\/m²|mcg\\/mL|µg\\/mL|mg\\/mL|units?\\/mL|mEq\\/L|mmol\\/L|mg\\/dL|beats\\/min|µg\\/kg|mcg\\/kg|mg\\/kg|mcg\\/min|mg\\/min|mg\\/h|units?\\/min|units?\\/h|mL\\/kg|mL\\/h|mL\\/min|L\\/min|mEq|mmol|mcg|µg|ng|mg|mL|units?|kg|g|L|U|J)";
  const TOKEN = new RegExp(`(\\d[\\d.,]*(?:\\s?[–-]\\s?\\d[\\d.,]*)?)([ \\u00A0]?)(${UNIT})(?![\\w/])`, "g");
  const ZERO = /[\u200B\u2060]/;
  const roots = [...document.querySelectorAll('[dir="auto"]')].filter((el) => !el.parentElement.closest('[dir="auto"]'));
  const out = [];
  for (const root of roots) {
    if (!root.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // The text as written, without the zero-width marks, and where each kept character lives.
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let text = "";
    const at = [];
    // opens[i]: a zero-width space follows kept character i, so a line may break there.
    const opens = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode())
      for (let i = 0; i < node.data.length; i++) {
        if (node.data[i] === "\u200B" && at.length) opens[at.length - 1] = true;
        if (ZERO.test(node.data[i])) continue;
        text += node.data[i];
        at.push([node, i]);
      }
    if (!/\d/.test(text)) continue;
    const boxes = (from, to) => {
      const rects = [];
      for (let i = from; i < to; i++) {
        const range = document.createRange();
        range.setStart(at[i][0], at[i][1]);
        range.setEnd(at[i][0], at[i][1] + 1);
        for (const r of range.getClientRects()) if (r.width > 0) rects.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      }
      return rects;
    };
    const width = (rects) => rects.reduce((sum, r) => sum + (r.right - r.left), 0);
    const inner = (el) => {
      const pad = getComputedStyle(el);
      return el.getBoundingClientRect().width - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
    };
    // The column is what the text's parent gives it, not the text's own box: a text that hugs its content (a row's child)
    // is only as wide as its longest line, so a short dose split as "2" / "g" always read as wider than its column and
    // was exempt (S-861). It is measured, not worked out: a long run of words is added to the text for this one read, so
    // the text takes all the width its parent has beside whatever else stands there, and is taken out again at once.
    const own = inner(root);
    const filler = document.createElement("span");
    filler.textContent = " wide".repeat(200);
    root.append(filler);
    const room = Math.max(own, Math.min(inner(root), inner(root.parentElement)));
    filler.remove();
    TOKEN.lastIndex = 0;
    for (let m = TOKEN.exec(text); m; m = TOKEN.exec(text)) {
      const numberEnd = m.index + m[1].length;
      const unitStart = numberEnd + m[2].length;
      const number = boxes(m.index, numberEnd);
      const unit = boxes(unitStart, unitStart + m[3].length);
      if (!number.length || !unit.length) continue;
      const last = number[number.length - 1];
      const first = unit[0];
      const size = parseFloat(getComputedStyle(at[unitStart][0].parentElement).fontSize);
      // The unit starts a line when its first letter sits below the number's last digit's line.
      const below = first.top >= last.bottom - 0.25 * (first.bottom - first.top);
      // The gap between the two, as drawn in the unit's font (a space is about a quarter of an em).
      const gap = m[2] ? 0.25 * size : 0;
      // What no line can part from the dose: the characters before it back to a space or a dash, and after it up to
      // a space, a dash or a place the app opened.
      let from = m.index;
      while (from > 0 && !/[\s–—-]/.test(text[from - 1]) && !opens[from - 1]) from--;
      let to = unitStart + m[3].length;
      while (to < text.length && !/[\s–—-]/.test(text[to]) && !opens[to - 1]) to++;
      const needs = width(boxes(from, m.index)) + width(number) + gap + width(unit) + width(boxes(unitStart + m[3].length, to));
      const around = text.slice(Math.max(0, m.index - 24), m.index + m[0].length + 12).replace(/\u00A0/g, " ");
      out.push({ token: m[0].replace(/\u00A0/g, " "), around, held: m[2] === "\u00A0", size, below, needs: Math.round(needs * 10) / 10, column: Math.round(room * 10) / 10, y: Math.round(first.top + window.scrollY) });
    }
  }
  return out;
}

(async () => {
  const { chromium } = require("playwright");
  const server = serveExport(dist, AX5);
  await new Promise((done) => server.listen(PORT, done));
  const base = `http://localhost:${server.address().port}`;
  const seed = require("./synthetic-lists").sceneSeed("demo");
  const browser = await chromium.launch();
  const rows = [];
  try {
    for (const [size, { w, h }] of Object.entries(AX5_SIZES)) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
      await ctx.addInitScript((s) => {
        if (!sessionStorage.getItem("unit-wrap-seeded")) {
          for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
          sessionStorage.setItem("unit-wrap-seeded", "1");
        }
      }, seed);
      const page = await ctx.newPage();
      for (const route of routes) {
        try {
          await page.goto(base + route, { waitUntil: "networkidle" });
          await waitForScreen(page, route);
          await scaleText(page, AX5);
          await page.waitForTimeout(300);
          const doses = await page.evaluate(readDoses);
          const starts = doses.filter((d) => d.below);
          rows.push({
            route, size, doses: doses.length,
            // Half a point of slack: the boxes are rounded to a tenth.
            report: REPORT_ONLY.test(route),
            misses: starts.filter((d) => d.needs <= d.column * (1 - NEAR)),
            near: starts.filter((d) => d.needs > d.column * (1 - NEAR) && d.needs <= d.column + 0.5),
            exempt: starts.filter((d) => d.needs > d.column + 0.5),
          });
          if (shots && starts.length) {
            fs.mkdirSync(shots, { recursive: true });
            await page.evaluate((y) => [...document.querySelectorAll("body *")].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY)).forEach((el) => el.scrollTo(0, Math.max(0, y - 200))), starts[0].y);
            await page.screenshot({ path: path.join(shots, `unit-wrap${route.replace(/[^a-z0-9]+/gi, "-")}__${size}.png`) });
          }
        } catch (e) {
          rows.push({ route, size, error: e.message.split("\n")[0] });
        }
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`Unit wraps at the largest text (AX5 ${AX5}), ${Object.entries(AX5_SIZES).map(([k, v]) => `${k} ${v.w}x${v.h}`).join(" and ")}`);
  const show = (d) => `"${d.token}" needs ${d.needs} pt, column ${d.column} pt  (in "${d.around}")`;
  for (const r of rows) {
    if (r.error) {
      console.log(`FAIL   ${r.route.padEnd(40)} ${r.size.padEnd(6)} not measured: ${r.error}`);
      continue;
    }
    const mark = r.report ? "report" : r.misses.length ? "FAIL  " : "ok    ";
    console.log(`${mark} ${r.route.padEnd(40)} ${r.size.padEnd(6)} doses ${String(r.doses).padStart(3)}, lines starting with a unit: ${r.misses.length} that fit (miss), ${r.near.length} within ${NEAR * 100}% of the column (near), ${r.exempt.length} wider than the column (exempt)`);
    for (const d of r.misses) console.log(`         miss   ${show(d)}`);
    for (const d of r.near) console.log(`         near   ${show(d)}`);
    for (const d of r.exempt) console.log(`         exempt ${show(d)}`);
  }
  const unmeasured = rows.filter((r) => r.error).length;
  const total = (k, report = false) => rows.filter((r) => !!r.report === report).reduce((n, r) => n + (r[k]?.length ?? 0), 0);
  const read = rows.reduce((n, r) => n + (r.doses ?? 0), 0);
  console.log(`${rows.length} screens, ${read} doses read: ${total("misses")} lines start with a unit that fits its column (enforced screens), ${total("near")} near, ${total("exempt")} exempt (number plus unit wider than the column), ${unmeasured} not measured`);
  console.log(`Crisis pages (report only): ${total("misses", true)} that fit, ${total("near", true)} near, ${total("exempt", true)} exempt`);
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(rows, null, 2));
  // A run that read no dose at all measured nothing.
  process.exit(total("misses") || unmeasured || !read ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
