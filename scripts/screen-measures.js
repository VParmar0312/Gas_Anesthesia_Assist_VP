/**
 * s5-a: two measures read by scripts/review-pack.js from the web export, and the rules that judge them.
 *
 * Largest text (U5.1; review-pack.js --ax5, scripts/surface-budget.js --ax5): is there something to tap, whole, on the
 * first screen at AX5, and does any word break inside itself? AX5 is React Native's iOS multiplier 3.571
 * (RCTAccessibilityManager.mm). React Native web reports font scale 1 and drops maxFontSizeMultiplier, so two things
 * are emulated: serveExport() hands the app font scale 3.571, so it draws its own accessibility layouts; scaleText()
 * then multiplies each text by min(3.571, its cap), the cap being the data-fscap the kit writes (components/ui/Txt.tsx).
 * Bar titles and tab labels keep their size, as on iOS.
 *
 * Reach (U5.2; review-pack.js --reach): where each screen's primary action sits, and whether its centre is in the
 * bottom third of the screen above the tab bar.
 *
 * Neither is the phone: the web bar is 64 px (iPhone SE: 20 pt status bar and 44 pt bar), Today has no bar, and the web
 * has no status bar or home indicator space.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const AX5 = 3.571;
const AX5_SIZES = { se: { w: 375, h: 667 }, promax: { w: 440, h: 956 } };
const REACH_SIZES = { "390x844": { w: 390, h: 844 }, "440x956": { w: 440, h: 956 } };
// The screens --ax5 measures: rx-esmolol and setup-asd-repair hold infusion doses in mcg/kg/min, the longest common dose
// unit, wider than a line on its own (a drug page's title and a case checklist's rows). ENFORCED_AX5 are the ones that need an action whole above the fold (04 §8, item 4).
const AX5_SCREENS = ["/today", "/plan", "/log", "/library", "/or", "/or/tools", "/case/{id}", "/library/drug-1", "/library/rx-esmolol", "/library/setup-asd-repair", "/library/rx-gabapentin", "/appstore/crisis/bronchospasm-severe", "/tool/apfel"];
const ENFORCED_AX5 = new Set(["/today", "/plan", "/log", "/library", "/case/{id}"]);
// Measured for their doses: a chip with a route, and a v1.0.0 crisis step with an infusion rate. Esmolol's class line, "Antihypertensive", is one word wider than an iPhone's whole text column at AX5
// and body text has no cap (the lead's decision, s5-a), so a word broken in its first view is printed, not failed.
const DOSES_AX5 = new Set(["/library/rx-esmolol", "/library/rx-gabapentin", "/appstore/crisis/bronchospasm-severe"]);

/**
 * S-335, S-340: the setup pages --ax5 reads for cut numbers and broken units, in In-depth, at the two narrowest iPhone
 * screens (320x568 is an iPhone SE with Display Zoom) and at 402x874, where "5/8–1 inch" is just too long (trabeculectomy,
 * for its unit). Each other page cut a number before the fix: a ratio (1:200,000), a bracketed range or percentage
 * ("(10–40%)"), a comparison sign before a bare number ("INR ≤ 1.5"), a citation's volume and
 * pages ("2026;51:1233–1261"), or a number wider than its line ("10,000", "1,000,000", "0.125%").
 */
const NUMBER_SIZES = { "320x568": { w: 320, h: 568 }, "375x667": { w: 375, h: 667 }, "402x874": { w: 402, h: 874 } };
const NUMBER_SCREENS = ["inguinal-hernia", "femoral-hernia", "varicose-veins", "corneal-transplant", "thyroidectomy", "esophagostomy", "cataract", "lap-appendectomy", "fecal-incontinence", "kidney-pancreas-transplant", "labor-epidural", "splenectomy", "colectomy", "trabeculectomy"].map((s) => `/library/setup-${s}`);

const TYPES = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".json": "application/json" };
// React Native web's Dimensions module, as the export writes it.
const FONT_SCALE_1 = /\.window=\{fontScale:1,/g;

/** The export over HTTP. With fontScale, the app reads that text size from useWindowDimensions(). */
function serveExport(dist, fontScale = 1) {
  if (fontScale !== 1) {
    const dir = path.join(dist, "_expo/static/js/web");
    if (!fs.readdirSync(dir).some((f) => fs.readFileSync(path.join(dir, f), "utf8").search(FONT_SCALE_1) >= 0))
      throw new Error("the export's font scale was not found, so the largest text cannot be emulated");
  }
  return http.createServer((q, r) => {
    let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      const h = f + ".html";
      f = fs.existsSync(h) ? h : path.join(dist, "index.html");
    }
    r.setHeader("content-type", TYPES[path.extname(f)] || "application/octet-stream");
    if (fontScale !== 1 && f.endsWith(".js"))
      r.end(fs.readFileSync(f, "utf8").replace(FONT_SCALE_1, `.window={fontScale:${fontScale},`));
    else fs.createReadStream(f).pipe(r);
  });
}

/**
 * Grows every text as iOS does at `scale`. Sizes are all read before any is written, so nested text grows once. With
 * `watch`, text that appears later (the reason a save was refused) grows as it is added, before the app lays it out.
 */
const scaleText = (page, scale, watch = false) =>
  page.evaluate(([k, watch]) => {
    const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    // Each text once, and again when its cap changes: a message already drawn can get one with its next words (C2.4).
    const grown = new WeakMap();
    const capOf = (el) => el.closest("[data-fsrole],[data-fscap]")?.getAttribute("data-fscap") ?? null;
    const grow = () => {
      const todo = [...document.querySelectorAll("body *")]
        .filter((el) => (!grown.has(el) || grown.get(el).cap !== capOf(el)) && (own(el) || el.matches("input,textarea")))
        .map((el) => {
          const was = grown.get(el);
          const s = was ? { fontSize: was.size, lineHeight: was.line } : getComputedStyle(el);
          const cap = capOf(el);
          const fixed = el.closest('[role="heading"][aria-level="1"],a[role="tab"]');
          return [el, parseFloat(s.fontSize), parseFloat(s.lineHeight), fixed ? 1 : Math.min(k, cap ? Number(cap) : k), cap];
        });
      for (const [el, size, line, by, cap] of todo) {
        grown.set(el, { size, line, cap });
        el.style.setProperty("font-size", `${size * by}px`, "important");
        if (line) el.style.setProperty("line-height", `${line * by}px`, "important");
      }
    };
    grow();
    if (watch) new MutationObserver(grow).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-fscap"] });
  }, [scale, watch]);

/**
 * Reads the screen in front: its title, its first content, every control in the page and in the pinned footer (not the
 * bar's or the tab bar's), the fold (the bottom of the scroll view, so above the tab bar and any pinned footer),
 * every word broken inside itself, and every number cut or parted from its sign.
 */
const readScreen = (page) =>
  page.evaluate(() => {
    const H = window.innerHeight, W = window.innerWidth;
    const CONTROL = "button,a[href],input,textarea,select,[role=button],[role=link],[role=tab],[role=switch],[role=checkbox],[role=radio]";
    const visible = (el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    };
    const over = (el, x, y) => { const hit = document.elementFromPoint(x, y); return !!hit && el.contains(hit); };
    // The page's own scroll view: the largest one in front. Screens left behind in the stack fail the hit test.
    const scroll = [...document.querySelectorAll("body *")]
      .filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && visible(el))
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ el, r }) => r.height > 60 && over(el, r.left + r.width / 2, (Math.max(r.top, 0) + Math.min(r.bottom, H)) / 2))
      .sort((a, b) => b.r.width * b.r.height - a.r.width * a.r.height)[0];
    if (!scroll) return null;
    const tabs = [...document.querySelectorAll('[role="tablist"]')].find((el) => visible(el) && el.querySelector("a[role=tab]"));
    let bar = tabs;
    while (bar && bar.parentElement.getBoundingClientRect().height < 160) bar = bar.parentElement;
    const tabTop = bar ? bar.getBoundingClientRect().top : H;
    const top = Math.max(scroll.r.top, 0), fold = Math.min(scroll.r.bottom, tabTop);
    const inFooter = (el) => !scroll.el.contains(el) && !bar?.contains(el) && el.getBoundingClientRect().top >= fold - 1;
    const title = [...scroll.el.querySelectorAll('[role="heading"],h1')].find(visible);
    const titleBottom = title ? title.getBoundingClientRect().bottom : top;
    const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const name = (el) => (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || "").replace(/\s+/g, " ").trim().slice(0, 80);
    const controls = [...document.querySelectorAll(CONTROL)]
      .filter((el) => (scroll.el.contains(el) || inFooter(el)) && visible(el) && !el.parentElement.closest(CONTROL))
      .map((el) => {
        const r = el.getBoundingClientRect();
        const footer = inFooter(el);
        const limit = footer ? tabTop : fold;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const whole =
          r.top >= (footer ? fold : top) - 0.5 && r.bottom <= limit + 0.5 && r.left >= -0.5 && r.right <= W + 0.5 &&
          [[cx, cy], [cx, r.top + 2], [cx, r.bottom - 2], [r.left + 2, cy], [r.right - 2, cy]].every(([x, y]) => over(el, x, y));
        return {
          name: name(el), role: el.getAttribute("role") || el.tagName.toLowerCase(), footer, whole,
          top: Math.round(r.top), bottom: Math.round(r.bottom), centre: Math.round(cy),
          disabled: el.getAttribute("aria-disabled") === "true" || el.disabled === true,
          // S-002: a filled button in the light palette's action colour (#006D66).
          filled: el.matches("button,[role=button]") && getComputedStyle(el).backgroundColor === "rgb(0, 109, 102)",
        };
      });
    const below = [...scroll.el.querySelectorAll("*")]
      .filter((el) => (own(el) || el.matches(CONTROL)) && visible(el) && el !== title)
      .map((el) => el.getBoundingClientRect().top)
      .filter((y) => y >= titleBottom - 1);
    // A word's pieces: a line may break at a space, or after a hyphen, dash or slash. A piece on two lines is broken.
    const broken = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const p = n.parentElement;
      if (!p || !(scroll.el.contains(p) || inFooter(p)) || !visible(p)) continue;
      for (const m of n.textContent.matchAll(/[^\s\-–—/]+[\-–—/]?/g)) {
        const range = document.createRange();
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
        if (new Set(rects.map((r) => Math.round(r.top))).size < 2) continue;
        broken.push({ word: m[0], width: Math.round(rects.reduce((a, r) => a + r.width, 0)), y: Math.round(rects[0].top), px: Math.round(parseFloat(getComputedStyle(p).fontSize)), in: n.textContent.trim().slice(0, 60) });
      }
    }
    // S-335, S-340: a number and its sign may sit in separate text nodes of one line, so each block's text is read whole.
    const blocks = new Map();
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = texts.nextNode(); n; n = texts.nextNode()) {
      let el = n.parentElement;
      if (!el || !(scroll.el.contains(el) || inFooter(el)) || !visible(el)) continue;
      while (getComputedStyle(el).display === "inline") el = el.parentElement;
      if (!blocks.has(el)) blocks.set(el, []);
      for (let i = 0; i < n.length; i++) blocks.get(el).push([n, i]);
    }
    const cutNumbers = [];
    for (const [el, chars] of blocks) {
      const text = chars.map(([n, i]) => n.data[i]).join("");
      const half = parseFloat(getComputedStyle(el).fontSize) / 2;
      const rects = (from, to) => chars.slice(from, to).map(([n, i]) => {
        const range = document.createRange();
        range.setStart(n, i);
        range.setEnd(n, i + 1);
        return range.getBoundingClientRect();
      }).filter((r) => r.width > 0);
      const note = (kind, from, to, whole) => {
        const at = rects(from, to), mid = at.map((r) => r.top + r.height / 2);
        if (Math.max(...mid) - Math.min(...mid) <= half) return;
        const width = rects(whole.index, whole.index + whole[0].length).reduce((a, r) => a + r.width, 0);
        cutNumbers.push({ kind, text: text.slice(from, to), width: Math.round(width), column: Math.round(el.getBoundingClientRect().width), y: Math.round(at[0].top), in: text.slice(Math.max(0, from - 24), to + 12) });
      };
      // A number with its % or °. Its width counts the bracket or stop written against it, which no line can part from it.
      for (const m of text.matchAll(/([([]?)(\d+(?:[.,]\d+)*[\u2060\u200B]*[%°]?)[)\].,;:]*/g))
        if (m[2].length > 1) note("cut", m.index + m[1].length, m.index + m[1].length + m[2].length, m);
      for (const m of text.matchAll(/[≤≥<>~±≈]\s[−-]?\d/g)) note("sign", m.index, m.index + m[0].length, m);
    }
    return {
      title: title ? title.textContent.trim() : "", titleBottom: Math.round(titleBottom),
      firstContent: below.length ? Math.round(Math.min(...below)) : null,
      fold: Math.round(fold), tabTop: Math.round(tabTop), column: W - 40, controls, broken, cutNumbers,
    };
  });

/**
 * s5-a (U5.2): a refused save on the detailed log form, whose Save is pinned. Its reason was once drawn in the pinned
 * footer: at AX5 on an iPhone SE the footer covered the form and pushed Save under the tab bar, so the form could be
 * neither read nor saved. `confirmed` ticks the form's confirm box first, so the empty age is what stops the save. The
 * page must already be at the largest text with scaleText(page, scale, true).
 */
const REFUSED_ROUTE = "/log/new-case";
async function readRefusedSave(page, confirmed) {
  if (confirmed) await page.getByRole("checkbox", { name: /^I verified these facts/ }).filter({ visible: true }).click();
  await page.getByRole("button", { name: "Save case", exact: true }).filter({ visible: true }).click();
  await page.getByRole("alert").filter({ visible: true }).first().waitFor({ state: "attached", timeout: 5000 });
  await page.waitForTimeout(700);
  return page.evaluate(() => {
    const seen = (list) => [...list].filter((el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
    const alert = seen(document.querySelectorAll('[role="alert"]')).filter((el) => el.textContent.trim()).pop();
    const save = seen(document.querySelectorAll("button,[role=button]")).filter((el) => /^Save case$/.test(el.innerText.trim())).pop();
    const box = seen(document.querySelectorAll('[role="checkbox"]')).pop();
    let form = box?.parentElement;
    while (form && !/auto|scroll/.test(getComputedStyle(form).overflowY)) form = form.parentElement;
    const tabs = seen(document.querySelectorAll('[role="tablist"]')).find((el) => el.querySelector("a[role=tab]"));
    const f = form.getBoundingClientRect(), a = alert.getBoundingClientRect(), s = save.getBoundingClientRect();
    const tabTop = Math.round(tabs ? tabs.getBoundingClientRect().top : window.innerHeight);
    const hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
    return {
      reason: alert.innerText.trim(), inForm: form.contains(alert), top: Math.round(f.top), formHeight: Math.round(f.height), tabTop,
      reasonTop: Math.round(a.top), reasonBottom: Math.round(a.bottom), saveTop: Math.round(s.top), saveBottom: Math.round(s.bottom),
      saveOnTop: !!hit && save.contains(hit),
    };
  });
}

/** What fails: Save not whole above the tab bar, the form left with under half its space, or its reason out of view. */
function refusedSaveRow({ size, read, error }) {
  const row = { route: REFUSED_ROUTE, size, enforced: false, refused: read ?? null };
  if (!read) return { ...row, missing: error ?? "no refused save", fail: ["not measured"] };
  const fail = [];
  if (!read.saveOnTop || read.saveBottom > read.tabTop) fail.push("Save is not whole above the tab bar");
  if (read.formHeight < (read.tabTop - read.top) / 2) fail.push(`the form keeps only ${read.formHeight} px`);
  const fold = read.top + read.formHeight;
  // A reason longer than the form's space shows from its first line; a shorter one shows whole.
  const shown = read.reasonTop >= read.top && (read.reasonBottom <= fold || read.reasonTop <= read.top + 16);
  if (!read.inForm || !shown) fail.push("the reason is not in view in the form");
  return { ...row, fail };
}

/**
 * The seed --ax5 reads, with a second logged case first in Ready to file whose title is one long word: the seeded
 * "Labor epidural" is two short ones, so Log passed while "Tonsillectomy" broke in its first view. Synthetic. Only
 * --ax5 uses it, so the surface budgets count the same screens as before.
 */
const LONG_WORD = "Tonsillectomy";
function longWordSeed(seed) {
  const next = { ...seed };
  const cases = require("./case-storage").seed(next);
  const log = cases.read("log");
  const [saved] = log;
  const long = { ...saved, caseId: `${saved.caseId.slice(0, -1)}${saved.caseId.endsWith("2") ? "3" : "2"}`, procedure: LONG_WORD, kind: "procedure" };
  cases.write("log", [long, ...log]);
  return next;
}

/** The seed with the In-depth view chosen, which shows every section of a setup page. Only the number read uses it. */
function inDepthSeed(seed) {
  const key = "gas:preferences:v1";
  const saved = JSON.parse(seed[key]);
  return { ...seed, [key]: JSON.stringify({ ...saved, data: { ...saved.data, mode: "learn" } }) };
}

// Each screen's main action, by its name on screen: the one --ax5 looks for, and the one --reach measures where no
// button is filled. `why` is the one-line reason the action stays in the content when it is not in the bottom third.
const V1 = "a version 1.0 screen, kept as it was (D-12)";
const ACTIONS = {
  "/today": { main: /^Paste or type a case/, why: "the capture bar leads the page, above the next case (S-006)" },
  "/today/about": { main: /You: role/, why: "a list of settings; each row is its own action" },
  "/today/airway-assessment": { main: /Unassessed$/, why: "a form of choices; each answer is its own action" },
  "/today/pediatric-setup": { why: "a link to the sizing screen, under the notice that names it" },
  "/today/preflight": { why: "adds the item typed in the field right above it" },
  "/plan": { main: /^Start a case/, why: "the page's first card, above the plans it adds to (U4.1)" },
  "/capture": { why: "follows the choices it saves; on the iPhone sheet it sits in the pinned footer (U3.2)" },
  "/case-plan?id={id}": { why: "one of four sections that each save their own part" },
  "/or/tools": { main: /^Search tools/, why: "a search field heads its list" },
  "/or/block-checklist": { why: "ends the note fields it reads; the checklist above is the page" },
  "/or/crisis/malignant-hyperthermia": { why: "a dose step inside the protocol, in the protocol's order" },
  "/log/rotations": { why: "adds the blocks for the date typed right above it" },
  "/file/{log}": { main: /^Copy Case ID/, why: "a list of fields to copy; on the iPhone Submit sits in the pinned footer (U3.4)" },
  "/weekly-review": { why: "follows the count of ready cases it files" },
  "/library": { main: /^Search names/, why: "a search field heads its list" },
  "/library/setup-lap-chole": { why: "copies the checklist it heads; pinned, it would put the page over its control budget" },
  "/library/drug-1": { main: /^Add to case/, why: "a reading page; the dose comes first" },
  "/library/block-interscalene": { main: /^Add to case/, why: "a reading page; the action heads it" },
  "/tool/apfel": { main: /^Female sex/, why: "a form of choices; the result is what is pinned" },
  "/my-checklists": { why: "opens its form in place, right under it" },
  "/my-checklists/{mine}": { main: /^Suction on/, why: "a checklist; ticking a row is the action" },
  "/account": { why: "nothing to tap: accounts are off in this build" },
  "/catalogue": { why: "the component gallery, not a screen residents use" },
  "/appstore/calculators": { why: V1 }, "/appstore/pediatric": { main: /./, why: V1 }, "/appstore/airway": { why: V1 },
  "/appstore/references": { main: /./, why: V1 }, "/appstore/crisis": { main: /./, why: V1 },
  "/appstore/crisis/malignant-hyperthermia": { main: /./, why: V1 },
  "/log": {}, "/case/{id}": {}, "/or": { main: /^Case done|^Start a case/ }, "/log/new-case": {},
};
for (const same of ["/case/new", "/paste-plan", "/pre-chart", "/board"]) ACTIONS[same] = ACTIONS["/capture"];
// The capture sheet draws its primary once there is a note, so --reach types this synthetic one first.
const TYPED = { label: "Note or board", text: "Lap chole", routes: ["/capture", "/case/new", "/paste-plan", "/pre-chart", "/board"] };

/** The primary action: the filled button (a pinned one first), else the action named for the route in ACTIONS. */
function primaryOf(route, controls) {
  const filled = controls.filter((c) => c.filled);
  const main = ACTIONS[route]?.main;
  return filled.find((c) => c.footer) ?? filled[0] ?? (main ? controls.find((c) => main.test(c.name)) : undefined) ?? null;
}

/** In the bottom third of the screen above the tab bar (`tabTop`), and not under it. */
const inBottomThird = (centre, tabTop) => centre >= (tabTop * 2) / 3 && centre <= tabTop;

function reachRows(read) {
  return read.map(({ route, size, screen, error }) => {
    if (!screen) return { route, size, missing: error ?? "no page scroll view", ok: false };
    const a = primaryOf(route, screen.controls);
    const reached = !!a && inBottomThird(a.centre, screen.tabTop);
    const why = reached ? "" : (ACTIONS[route]?.why ?? "");
    return { route, size, action: a?.name ?? "", filled: !!a?.filled, pinned: !!a?.footer, centre: a?.centre ?? null, from: Math.round((screen.tabTop * 2) / 3), tabTop: screen.tabTop, reached, why, ok: reached || !!why };
  });
}

function reachTable(rows) {
  const n = (f) => rows.filter(f).length;
  return [
    "Reach: the primary action's centre, and the bottom third of the screen above the tab bar",
    ...rows.map((r) =>
      r.missing
        ? `FAIL ${r.route.padEnd(41)} ${r.size} not measured: ${r.missing}`
        : `${r.reached ? "ok  " : r.ok ? "kept" : "FAIL"} ${r.route.padEnd(41)} ${r.size} y ${String(r.centre ?? "-").padStart(4)} (third ${r.from}-${r.tabTop}) ` +
          `${r.pinned ? "pinned " : ""}${r.filled ? "filled" : "main"} "${r.action.slice(0, 40)}"${r.reached ? "" : `: ${r.why || "no reason given in ACTIONS"}`}`,
    ),
    `${n((r) => r.reached)} of ${rows.length} in the bottom third; ${n((r) => r.ok && !r.reached)} kept in the content for the reason given; ${n((r) => !r.ok)} failures`,
  ].join("\n");
}

// A dose or length unit cut inside itself reads as another unit ("25–75 mc" then "g/kg/min"), so it fails anywhere on a page.
const UNIT = /^\(?(?:mcg|µg|ng|mg|kg|mL|mEq|mmol|units?|min|hr|inch(?:es)?)[/,.;:)]*$/i;
// A word as it reads: the app marks where a dose may break with a zero-width space, and where not with a word joiner.
const bare = (word) => word.replace(/[\u200B\u2060]/g, "");
const brokenOf = (screen) => screen.broken.map((b) => ({ ...b, word: bare(b.word) }));
const unitsFail = (units) => (units.length ? [`dose units broken: ${units.map((b) => b.word).join(", ")}`] : []);

/**
 * S-335, S-340: a number cut inside itself or parted from its comparison sign, anywhere on a page. "1:200,00" then "0" reads
 * as another strength, so each fails. One wider than its own line ("200,000" at 320 px) fails too and is named so: no
 * break can hold it, only smaller type could.
 */
function numbersOf(screen) {
  const all = (screen.cutNumbers ?? []).map((c) => ({ ...c, text: bare(c.text) }));
  return { cut: all.filter((c) => c.width <= c.column), wide: all.filter((c) => c.width > c.column) };
}
const numbersFail = ({ cut, wide }) => [
  ...(cut.length ? [`numbers cut: ${cut.map((c) => c.text).join(", ")}`] : []),
  ...(wide.length ? [`numbers cut, wider than their line: ${wide.map((c) => c.text).join(", ")}`] : []),
];

/** A setup page read for its numbers and units only: long words wrap there at this size. */
function numberRows(read) {
  return read.map(({ route, size, screen, error }) => {
    const row = { route, size, enforced: false, numbers: true };
    if (!screen) return { ...row, missing: error ?? "no page scroll view", fail: ["not measured"] };
    const numbers = numbersOf(screen);
    const units = brokenOf(screen).filter((b) => UNIT.test(b.word));
    return { ...row, ...numbers, units, fail: [...unitsFail(units), ...numbersFail(numbers)] };
  });
}

/** One row per screen: what fails is no main action whole in view, a word broken in view, a dose unit broken or a number cut anywhere. */
function ax5Rows(read) {
  return read.map(({ route, size, screen, error }) => {
    const enforced = ENFORCED_AX5.has(route);
    if (!screen) return { route, size, enforced, missing: error ?? "no page scroll view", fail: ["not measured"] };
    const first = screen.controls.find((c) => !c.footer && c.role !== "tab" && !c.disabled) ?? null;
    const action = primaryOf(route, screen.controls);
    const broken = brokenOf(screen);
    const inView = broken.filter((b) => b.y < screen.fold);
    const units = broken.filter((b) => UNIT.test(b.word));
    const below = broken.filter((b) => !inView.includes(b) && !units.includes(b));
    const words = (list) => list.map((b) => b.word).join(", ");
    const fail = [];
    if (enforced && !action?.whole) fail.push(`no main action whole above the fold`);
    if (inView.length && !DOSES_AX5.has(route)) fail.push(`broken in view: ${words(inView)}`);
    const { cut, wide } = numbersOf(screen);
    fail.push(...unitsFail(units), ...numbersFail({ cut, wide }));
    return {
      route, size, enforced, fold: screen.fold, firstContent: screen.firstContent, first, action,
      inView, units, below, cut, wide, tooWide: below.filter((b) => b.width > screen.column).length, fail,
    };
  });
}

function ax5Table(rows) {
  const at = (c) => (c ? `"${c.name.slice(0, 28)}" y ${c.top}-${c.bottom}${c.footer ? " pinned" : ""}, ${c.whole ? "whole" : "NOT whole"}` : "none");
  return [
    `Largest text (AX5, x${AX5}): first content, first control and main action, against the fold`,
    ...rows.map((r) =>
      r.missing
        ? `FAIL ${r.route.padEnd(25)} ${r.size.padEnd(6)} not measured: ${r.missing}`
        : r.numbers
          ? `${r.fail.length ? "FAIL" : "ok  "} ${r.route.padEnd(41)} ${r.size} cut numbers ${r.cut.length + r.wide.length}, broken dose units ${r.units.length}${r.fail.length ? `  <- ${r.fail.join("; ")}` : ""}`
        : r.refused
          ? `${r.fail.length ? "FAIL" : "ok  "} ${r.route.padEnd(25)} ${r.size.padEnd(6)} refused save "${r.refused.reason.slice(0, 40)}": form ${r.refused.formHeight} px of ${r.refused.tabTop - r.refused.top}, reason y ${r.refused.reasonTop}-${r.refused.reasonBottom}, Save y ${r.refused.saveTop}-${r.refused.saveBottom}, tab bar ${r.refused.tabTop}${r.fail.length ? `  <- ${r.fail.join("; ")}` : ""}`
        : `${r.fail.length ? "FAIL" : "ok  "} ${r.route.padEnd(25)} ${r.size.padEnd(6)} fold ${r.fold}, content ${r.firstContent}; first control ${at(r.first)}; main action ${at(r.action)}; ` +
          `broken words ${r.inView.length} in view${DOSES_AX5.has(r.route) && r.inView.length ? ` (${r.inView.map((b) => b.word).join(", ")}; not failed here, see DOSES_AX5)` : ""}, ${r.units.length} dose units, ${r.below.length} more further down (${r.tooWide} wider than the text column), ${r.cut.length + r.wide.length} cut numbers${r.fail.length ? `  <- ${r.fail.join("; ")}` : ""}`,
    ),
    `${rows.length} screens: ${rows.filter((r) => r.enforced && !r.action?.whole).length} of ${rows.filter((r) => r.enforced).length} enforced have no main action whole above the fold; ${rows.filter((r) => r.fail.length).length} fail`,
    `Cut numbers: ${rows.reduce((a, r) => a + (r.cut?.length ?? 0) + (r.wide?.length ?? 0), 0)}, of which ${rows.reduce((a, r) => a + (r.wide?.length ?? 0), 0)} are wider than their line`,
  ].join("\n");
}

/**
 * S-858 (5): whether a screen title drawn under body size is held there by its longest word. From AX1 the app draws a
 * title no larger than the size at which its longest word fills TITLE_ROOM_SHARE of its room (expo/content/toolLive.ts
 * screenTitleFitCap), by a glyph table that read up to TITLE_TABLE_OVER px wider than a browser over the 665 catalogue
 * titles. `wide` is that word's width as drawn at `px`; `room` is what the title has; `body` is the body text's size.
 *   wide    at body size the word is wider than the room: it would split.
 *   margin  at body size it fits the room, by less than the margin the app keeps for a phone's own font. The title is
 *           smaller for that margin, not because the word cannot fit, and the check says so ("Components" is 332.6 px
 *           in 335 px on an iPhone SE).
 *   none    it fits at body size with the margin to spare, or the scale is under AX1, or the title is under the floor:
 *           nothing holds it down, so it is a fault.
 */
const TITLE_ROOM_SHARE = 0.95;
const TITLE_TABLE_OVER = 4;
function titleHold({ px, wide, room, body, scale, ax1, floor }) {
  const atBody = (wide * body) / px;
  const least = room * TITLE_ROOM_SHARE - TITLE_TABLE_OVER;
  const allowed = scale >= ax1 && px + 0.01 >= floor;
  return { atBody, least, hold: !allowed || atBody <= least ? "none" : atBody > room ? "wide" : "margin" };
}

module.exports = { titleHold, TITLE_ROOM_SHARE, LONG_WORD, longWordSeed, AX5, AX5_SIZES, REACH_SIZES, AX5_SCREENS, ENFORCED_AX5, DOSES_AX5, ACTIONS, TYPED, serveExport, scaleText, readScreen, REFUSED_ROUTE, readRefusedSave, refusedSaveRow, primaryOf, inBottomThird, reachRows, reachTable, ax5Rows, ax5Table, NUMBER_SIZES, NUMBER_SCREENS, inDepthSeed, numberRows };
