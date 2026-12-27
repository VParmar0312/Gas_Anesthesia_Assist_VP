#!/usr/bin/env node
/**
 * U1.6 (S-013): emulate an iOS text size on the web export and check one heading: it breaks only between words
 * (04 §2.4: "Reside / nt case / log" was the fault), and it renders at least as large as body text at that size
 * (16 * scale px, GAS2-U16-1 (a)).
 *
 *   node scripts/dynamic-type-check.js expo/dist [--port 0] [--route /log] [--width 375] [--height 667]
 *        [--scale 3.571] [--text "Resident case log"] [--scene demo] [--words all]
 *
 * React Native web ignores maxFontSizeMultiplier and reports fontScale 1, so this script does what iOS does: every
 * element with its own text gets its font size and line height multiplied by min(scale, cap). The cap comes from the
 * nearest element marked with a text role or a cap (components/ui/Txt.tsx roleProps writes data-fsrole always and
 * data-fscap when the role has a cap); no cap means no limit, as on iOS a Text without maxFontSizeMultiplier grows
 * without limit. The web export is built at fontScale 1, so it never takes the accessibility-size rules of
 * expo/constants/theme.ts; at --scale >= AX1 (1.786) this script applies them:
 *   - AX_DROP: screenTitle and sectionTitle start from the cardTitle size and leading 17/25 (roleStyle), for the
 *     marked element and any text inside it that inherits its size;
 *   - AX_UNCAPPED: screenTitle, sectionTitle and cardTitle take no cap (roleCap), although the web wrote their
 *     fontScale-1 caps 1.5, 1.6 and 1.8.
 * expo/tests/text-roles.test.ts pins AX1, AX_DROP and AX_UNCAPPED below against the app. Sizes are all read before
 * any is written, so a nested text is scaled once. The scales are React Native's iOS multipliers
 * (node_modules/react-native/React/CoreModules/RCTAccessibilityManager.mm): 1.353 XXXL, 1.786 AX1, 2.143 AX2,
 * 2.643 AX3, 3.571 AX5. Each word of the heading with the given text is measured with Range.getClientRects(): boxes
 * on more than one line (distinct tops) mean the word was split. Chromium returns two boxes on the same line for a
 * word that a one-line text cuts with an ellipsis (numberOfLines={1}); that is a cut, reported as "cut", not a split. The default role is resident (expo/services/data.ts), so /log shows
 * "Resident case log".
 * U1.6c: a heading cut with an ellipsis fails too (a title must wrap, never be cut). --scene <name> seeds a synthetic
 * scene (scripts/synthetic-lists.js sceneSeed, as scripts/screenshots.js --scene does; "demo" has a lap chole planned
 * for tomorrow) before the app starts. --words all also measures every word of every rendered text on the page (words
 * are split at spaces, and after a hyphen, dash or slash, where a line may break) and fails on any word on more than one
 * line; without --text it checks only that.
 * Exit 0: no word split, no cut heading and the heading >= 16 * scale px (or held to its longest word, S-131 below).
 * Exit 1: a word split, a cut heading or a heading below body size. Exit 2: bad arguments or the heading was not found. Writes nothing to the app; uses the Playwright and Chromium the
 * image provides.
 * --app-scale also gives the app the text size (screen-measures.js serveExport), so the page is laid out as the phone lays
 * it out at that size: buttons one under the other, no rails beside a title. Without it the layout is the default size's.
 * S-182: --scheme light|dark sets the page's colour scheme. --shot <png> saves a screenshot after the text is scaled.
 * Overlap mode, --below <regex> --chart <regex>: after scaling, the bottom of the element whose own text matches
 * --below is compared with the smallest top of any visible descendant of the element whose aria-label matches --chart
 * (not the chart's own box: a too-tall column spills upward out of a fixed-height row while the row's box stays put).
 * Exit 1 when that top is above the text's bottom; exit 2 when either is missing. The heading check is skipped in this
 * mode. Weekly review: --route /weekly-review --scene demo --below "^\d+ last week" --chart "^Monday \d+, Tuesday \d+"
 * (S-190: the chart speaks full day names).
 * S-182 fix: the stack bar's title (react-navigation's HeaderTitle, the one element marked role heading with
 * aria-level 1) is drawn on iOS by react-native-screens with a fixed font (RNSScreenStackHeaderConfig.mm: RCTFont
 * scaleMultiplier 1.0, or boldSystemFontOfSize), so it is never scaled here (BAR_TITLE). --bar checks the bar after
 * scaling: the page is scrolled so the bar shows the title, then Back, the Crisis chip and the title must each
 * sit inside the bar (top and bottom), the chip and Back must not overlap the title's drawn text, and the title must
 * not be cut. Exit 1 on a failure; exit 2 when the bar or its title is missing. The heading check is skipped.
 * U4.6 fix: --bar also checks every other button in the bar (a page action such as the favourite star) against the
 * title's drawn text.
 * C2.5 (S-122), changed by the table procedure (ULTRACODE-PROGRAM.md 4.4): --bar scrolled 120 px before the text was
 * scaled, which no longer shows the title of a page whose own title is taller than that. It now scrolls by the page
 * title's measured foot, after scaling: 2 px short of it the bar must be without a title (exit 1: the title would stand
 * twice), 2 px past it the title must be there (exit 2 when it is not). --title <words> draws the page's title with
 * those words first, to force a long one.
 * U4.6 fix (accessibility) --chips: after scaling, every visible choice chip (a button with a pressed state,
 * components/ui/Choice.tsx) must fit its row: its text not wider than the chip, the chip not past its row's right
 * edge, the row not wider than its box. At AX5 a chip that does not wrap ran off the screen, so "Chloroprocaine,
 * plain" and "Chloroprocaine with epinephrine" both read "Chloroprocaine". Exit 1 on a chip that does not fit, 2 when
 * the page has no chip. The heading check is skipped. /tool/local-max: --route /tool/local-max --chips
 * C1.3 (S-131), changed by the table procedure (craft program section 5, step 8): a heading below body size (16 * scale)
 * was always a failure. From AX1 a screen title now takes the cap at which its longest word still fits the page
 * (components/ui/Txt.tsx useTitleFit, screenTitleFitCap in expo/content/toolLive.ts; the S-623 precedent for a case
 * card's title: "a title may be smaller than the text under it, never under 1.786 times its own size"), so "Components"
 * on an iPhone SE is one line where it drew "Component / s". The heading check passes a heading below body size only
 * when all three hold, each measured here: the scale is AX1 or more; it is no smaller than AX_TITLE_FLOOR px (the
 * cardTitle size times AX1); and its widest word, drawn at body size in the heading's own font and letter spacing, does
 * not fit the heading's room with the app's margin (the room is the larger of its parent's content width and the page
 * less its 20 px sides; never its own box, which hugs the text of a heading in a row). S-858: the rule is
 * scripts/screen-measures.js titleHold, the app's own share of the room (0.95) less the 4 px its glyph table reads wide;
 * it was a flat 0.91 of the room, and it called a word that fits "held". The line printed says which it is: the word is
 * wider than the room ("held to its longest word"), or it fits by less than the margin the app keeps for a phone's own
 * font ("held for the app's margin"). A heading below body size whose words fit at body size with that margin fails.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { titleHold, TITLE_ROOM_SHARE } = require("./screen-measures");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8097); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};
const route = opt("route", "/log");
const width = Number(opt("width", "375"));
const height = Number(opt("height", "667"));
const scale = Number(opt("scale", "3.571"));
const text = opt("text", "Resident case log");
const sceneName = opt("scene", "");
const allWords = opt("words", "") === "all";
const scheme = opt("scheme", "");
const shot = opt("shot", "");
const below = opt("below", "");
const chart = opt("chart", "");
const overlap = !!(below || chart);
const bar = args.includes("--bar");
const forced = opt("title", "");
const chips = args.includes("--chips");
// The stack bar's title (see above): a fixed font on iOS, so cap 1.
const BAR_TITLE = '[role="heading"][aria-level="1"]';
// With --words all and no --text, only the page's words are checked.
const checkHeading = !overlap && !bar && !chips && (args.includes("--text") || !allWords);
// expo/constants/theme.ts: AX1, the title drop at AX1 and up (roleStyle) and the titles with no cap there (roleCap).
const none = Infinity; // no cap: iOS with no maxFontSizeMultiplier
const AX1 = 1.786;
const AX_DROP = {
  screenTitle: { size: 17, line: 25, cap: none },
  sectionTitle: { size: 17, line: 25, cap: none },
};
const AX_UNCAPPED = ["screenTitle","sectionTitle","cardTitle"];
// S-131: the smallest a title held to its longest word may be drawn (titleFitCap's floor: the cardTitle size at AX1).
const AX_TITLE_FLOOR = AX_DROP.screenTitle.size * AX1;
if (
  !dist ||
  !fs.existsSync(path.join(dist, "index.html")) ||
  !(scale > 0) ||
  !(width > 0) ||
  !(height > 0) ||
  (scheme && !["light", "dark"].includes(scheme)) ||
  (overlap && !(below && chart))
) {
  console.error(
    'usage: node scripts/dynamic-type-check.js expo/dist [--port <n>] [--route /log] [--width 375] [--height 667] [--scale 3.571] [--text "Resident case log"] [--scene demo] [--words all] [--scheme light|dark] [--shot out.png] [--below <regex> --chart <regex>] [--bar [--title "a long one"]] [--chips] [--app-scale]',
  );
  process.exit(2);
}

const types = {
  ".js": "application/javascript",
  ".html": "text/html",
  ".css": "text/css",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ttf": "font/ttf",
  ".json": "application/json",
};
// --app-scale: with the app told the text size as well, so it takes the layouts it has for it.
const server = args.includes("--app-scale") ? require("./screen-measures").serveExport(dist, scale) : http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    const h = f.endsWith("/") ? f + "index.html" : f + ".html";
    f = fs.existsSync(h) ? h : path.join(dist, "index.html");
  }
  r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
  fs.createReadStream(f).pipe(r);
});

server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  let code = 0;
  try {
    const ctx = await browser.newContext({ viewport: { width, height }, ...(scheme ? { colorScheme: scheme } : {}) });
    if (sceneName) {
      // Storage keys and values set once, before the app starts (as scripts/screenshots.js does).
      const seed = require("./synthetic-lists").sceneSeed(sceneName);
      await ctx.addInitScript((s) => {
        if (!sessionStorage.getItem("dtc-seeded")) {
          for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
          sessionStorage.setItem("dtc-seeded", "1");
        }
      }, seed);
    }
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: "networkidle" });
    await waitForScreen(page, route);
    if (bar && forced)
      await page.evaluate((words) => {
        const el = [...document.querySelectorAll('[data-fsrole="screenTitle"]')].find((e) => e.checkVisibility());
        if (el) el.firstChild.nodeValue = words;
      }, forced);
    if (overlap) {
      // The text to stay below may wait for a store (the weekly review's counts wait for the case log).
      await page
        .waitForFunction(
          (src) => {
            const re = new RegExp(src);
            return [...document.querySelectorAll("body *")].some(
              (el) =>
                [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && re.test(el.textContent.trim()),
            );
          },
          below,
          { timeout: 15000 },
        )
        .catch(() => {});
    }
    await page.waitForTimeout(400);
    const result = await page.evaluate(
      ({ scale, text, AX1, AX_DROP, AX_UNCAPPED, allWords, checkHeading, below, chart, BAR_TITLE }) => {
        const own = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        const plan = [];
        for (const el of document.querySelectorAll("body *")) {
          if (!own(el)) continue;
          const s = getComputedStyle(el);
          // The nearest element marked with a role or a cap decides the cap, as a nested iOS Text inherits it.
          const marked = el.closest("[data-fsrole], [data-fscap]");
          const role = marked?.getAttribute("data-fsrole") ?? null;
          let cap = marked?.hasAttribute("data-fscap") ? Number(marked.getAttribute("data-fscap")) : Infinity;
          if (scale >= AX1 && AX_UNCAPPED.includes(role)) cap = Infinity;
          if (el.closest(BAR_TITLE)) cap = 1;
          let size = parseFloat(s.fontSize);
          let line = s.lineHeight;
          const drop = scale >= AX1 && role ? AX_DROP[role] : undefined;
          // A nested text with its own size keeps it; one that inherits the title's size drops with the title.
          const dropped = !!drop && (el === marked || getComputedStyle(marked).fontSize === s.fontSize);
          if (dropped) {
            size = drop.size;
            line = `${drop.line}px`;
            cap = drop.cap;
          }
          plan.push({ el, size, line, factor: Math.min(scale, cap), drop: dropped, cap, role });
        }
        for (const p of plan) {
          p.el.style.fontSize = `${p.size * p.factor}px`;
          if (p.line !== "normal") p.el.style.lineHeight = `${parseFloat(p.line) * p.factor}px`;
        }
        // U1.6c --words all: every word of every rendered text, split where a line may break (a space, or after a
        // hyphen, dash or slash); a piece whose boxes sit on more than one line was broken mid-word.
        const splitWords = [];
        let measured = 0;
        // A word wider than the screen's text column (the viewport less 16 px each side) breaks under any layout, as
        // on iOS; such a split is reported as "wider than the column", the others as fixable by layout.
        const column = window.innerWidth - 32;
        const ctx = document.createElement("canvas").getContext("2d");
        if (allWords) {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            for (const m of node.textContent.matchAll(/[^\s\-–—/]+[\-–—/]?/g)) {
              if (m[0].replace(/[\-–—/\u2060\u00A0]/g, "").length < 2) continue;
              const range = document.createRange();
              range.setStart(node, m.index);
              range.setEnd(node, m.index + m[0].length);
              const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
              if (!rects.length) continue;
              measured++;
              const tops = new Set(rects.map((r) => Math.round(r.top)));
              if (tops.size > 1) {
                const st = getComputedStyle(node.parentElement);
                ctx.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
                const wide = Math.round(ctx.measureText(m[0]).width);
                splitWords.push({ word: m[0], lines: tops.size, wide, column, in: node.textContent.trim().slice(0, 60) });
              }
            }
          }
        }
        // S-182 overlap mode: the highest visible descendant of the chart against the bottom of the text above it.
        let over = null;
        if (below) {
          const re = new RegExp(below);
          const textEl = [...document.querySelectorAll("body *")].find((el) => own(el) && re.test(el.textContent.trim()));
          const cre = new RegExp(chart);
          const chartEl = [...document.querySelectorAll("[aria-label]")].find((el) => cre.test(el.getAttribute("aria-label")));
          const tops = chartEl
            ? [...chartEl.querySelectorAll("*")]
                .map((el) => el.getBoundingClientRect())
                .filter((r) => r.width > 0 && r.height > 0)
                .map((r) => r.top)
            : [];
          over = {
            text: textEl ? textEl.textContent.trim() : null,
            textBottom: textEl ? textEl.getBoundingClientRect().bottom : null,
            label: chartEl ? chartEl.getAttribute("aria-label") : null,
            boxTop: chartEl ? chartEl.getBoundingClientRect().top : null,
            minTop: tops.length ? Math.min(...tops) : null,
          };
          // The screenshot shows the chart and the line above it.
          if (chartEl) chartEl.scrollIntoView({ block: "center" });
        }
        if (!checkHeading) return { found: true, heading: false, scaled: plan.length, measured, splitWords, over };
        const heading = [...document.querySelectorAll("[role=heading], h1, h2, h3")].find(
          (el) => el.textContent.trim() === text,
        );
        if (!heading) return { found: false, scaled: plan.length, measured, splitWords };
        const node = [...heading.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(text.split(" ")[0]));
        const words = [];
        // S-131: each word's width in the heading's own font at its drawn size (canvas, so a split word is whole).
        const hs = getComputedStyle(heading);
        ctx.font = `${hs.fontStyle} ${hs.fontWeight} ${hs.fontSize} ${hs.fontFamily}`;
        if ("letterSpacing" in ctx) ctx.letterSpacing = hs.letterSpacing === "normal" ? "0px" : hs.letterSpacing;
        for (const m of node.textContent.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
          words.push({ word: m[0], lines: tops.size, wide: ctx.measureText(m[0]).width });
        }
        const hp = plan.find((p) => p.el === heading);
        return {
          found: true,
          scaled: plan.length,
          px: parseFloat(getComputedStyle(heading).fontSize),
          role: hp?.role ?? "none",
          base: hp ? `${hp.size}px${hp.drop ? " (AX1 title drop)" : ""}` : "?",
          cap: hp && hp.cap !== Infinity ? String(hp.cap) : "none",
          width: Math.round(heading.getBoundingClientRect().width),
          // S-131: the room the heading has, not its own box (a heading in a row hugs its text, and one word at body
          // size is always wider than 0.91 of a box that hugs it): the larger of its parent's content width and the
          // page less its 20 px sides, which is the room the app's own rule gives a screen title (useTitleFit).
          room: (() => {
            const parent = heading.parentElement;
            const ps = parent ? getComputedStyle(parent) : null;
            const inner = parent && ps ? parent.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight) : 0;
            return Math.round(Math.max(inner, window.innerWidth - 40));
          })(),
          cut: heading.scrollWidth > heading.clientWidth + 1,
          words,
          heading: true,
          measured,
          splitWords,
        };
      },
      { scale, text, AX1, AX_DROP, AX_UNCAPPED, allWords, checkHeading, below, chart, BAR_TITLE },
    );
    console.log(
      `${route} at ${width}x${height}, text scale ${scale}${sceneName ? `, scene ${sceneName}` : ""}${scheme ? `, ${scheme}` : ""}: ${result.scaled} text elements scaled`,
    );
    let barResult = null;
    let early = null;
    let was = 0;
    if (bar) {
      await page.waitForTimeout(300);
      // The bar shows the title only once the last line of the page's own has scrolled away (useTitleOnScroll).
      const scrollTo = (past) =>
        page.evaluate((by) => {
          const title = [...document.querySelectorAll('[data-fsrole="screenTitle"]')].find((e) => e.checkVisibility());
          let box = title?.parentElement;
          while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
          if (!title || !box) return null;
          const at = box.scrollTop, rect = title.getBoundingClientRect();
          const foot = rect.bottom - box.getBoundingClientRect().top + at;
          if (by === null) return { at, foot, lines: Math.round(rect.height / parseFloat(getComputedStyle(title).lineHeight)) };
          box.scrollTop = foot + by;
          return { at, foot };
        }, past);
      const inBar = () =>
        page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility() && e.textContent.trim()), BAR_TITLE);
      const title = await scrollTo(null);
      was = title?.at ?? 0;
      if (title) {
        await scrollTo(-2);
        await page.waitForTimeout(500);
        early = { ...title, shown: await inBar() };
        await scrollTo(2);
        await page
          .waitForFunction((sel) => [...document.querySelectorAll(sel)].some((e) => e.checkVisibility() && e.textContent.trim()), BAR_TITLE, {
            timeout: 5000,
          })
          .catch(() => {});
      }
      barResult = await page.evaluate((sel) => {
        const shown = (e) => e.checkVisibility() && e.getBoundingClientRect().width > 0;
        const title = [...document.querySelectorAll(sel)].find((e) => shown(e) && e.textContent.trim());
        const crisis = [...document.querySelectorAll("[role=button]")].find((e) => shown(e) && e.textContent.trim() === "Crisis");
        const back = [...document.querySelectorAll('[aria-label="Back"]')].find(shown);
        const items = [back, title, crisis].filter(Boolean);
        if (!title || items.length < 2) return { missing: !title ? "title (a page too short to scroll keeps it hidden)" : "Back or Crisis" };
        // The bar: the nearest element holding all of them.
        let box = items[0];
        while (box && !items.every((i) => box.contains(i))) box = box.parentElement;
        const b = box.getBoundingClientRect();
        // An item's drawn extent: its own box and every descendant's (text can spill out of a fixed-height button).
        const extent = (e) => {
          const rs = [e, ...e.querySelectorAll("*")].map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
          return {
            top: Math.min(...rs.map((r) => r.top)),
            bottom: Math.max(...rs.map((r) => r.bottom)),
            left: Math.min(...rs.map((r) => r.left)),
            right: Math.max(...rs.map((r) => r.right)),
          };
        };
        // The title's drawn text: its text's boxes clipped to its own box (a one-line title ends in an ellipsis).
        const tr = title.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(title);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        const titleText = {
          top: Math.max(tr.top, Math.min(...rects.map((r) => r.top))),
          bottom: Math.min(tr.bottom, Math.max(...rects.map((r) => r.bottom))),
          left: Math.max(tr.left, Math.min(...rects.map((r) => r.left))),
          right: Math.min(tr.right, Math.max(...rects.map((r) => r.right))),
        };
        const cross = (a, c) => a.left < c.right - 0.01 && c.left < a.right - 0.01 && a.top < c.bottom - 0.01 && c.top < a.bottom - 0.01;
        const out = { bar: { top: b.top, bottom: b.bottom }, title: title.textContent.trim(), cut: title.scrollWidth > title.clientWidth + 1, items: [] };
        // U4.6 fix: every other button in the bar (a page action, the favourite star) is checked as Back and Crisis are.
        const actions = [...box.querySelectorAll("[role=button]")]
          .filter((e) => shown(e) && e !== back && e !== crisis && !e.contains(title) && !e.contains(back) && !e.contains(crisis))
          .map((e) => [e.getAttribute("aria-label") || e.textContent.trim() || "action", e]);
        for (const [name, el] of [["Back", back], ["Crisis", crisis], ...actions, ["title", title]]) {
          if (!el) continue;
          const x = name === "title" ? titleText : extent(el);
          out.items.push({ name, ...x, overTitle: name !== "title" && cross(x, titleText) });
        }
        return out;
      }, BAR_TITLE);
      // The overlap mode's screenshot is of the chart it scrolled to.
      if (overlap)
        await page.evaluate((y) => {
          let box = [...document.querySelectorAll('[data-fsrole="screenTitle"]')].find((e) => e.checkVisibility())?.parentElement;
          while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
          if (box) box.scrollTop = y;
        }, was);
    }
    let chipResult = null;
    if (chips) {
      await page.waitForTimeout(300);
      chipResult = await page.evaluate(() => {
        const over = [];
        let n = 0;
        for (const el of document.querySelectorAll('[role="button"][aria-pressed]')) {
          if (!el.checkVisibility()) continue;
          n++;
          const rowEl = el.parentElement;
          const r = el.getBoundingClientRect();
          const row = rowEl.getBoundingClientRect();
          if (el.scrollWidth > el.clientWidth + 1 || r.right > row.right + 1 || row.width < rowEl.scrollWidth - 1)
            over.push({
              chip: el.getAttribute("aria-label") || el.textContent.trim(),
              text: el.textContent.trim(),
              width: Math.round(r.width),
              right: Math.round(r.right),
              rowRight: Math.round(row.right),
            });
        }
        return { n, over };
      });
    }
    if (shot) {
      await page.waitForTimeout(200);
      fs.mkdirSync(path.dirname(path.resolve(shot)), { recursive: true });
      await page.screenshot({ path: shot });
      console.log(`screenshot: ${shot}`);
    }
    if (overlap) {
      const o = result.over;
      if (o.textBottom == null || o.minTop == null) {
        console.log(`FAIL: ${o.textBottom == null ? `no text matching /${below}/` : `no chart with an aria-label matching /${chart}/`}`);
        code = 2;
      } else {
        const gap = o.minTop - o.textBottom;
        console.log(
          `overlap: "${o.text}" bottom ${o.textBottom.toFixed(1)} px; chart [${o.label}] box top ${o.boxTop.toFixed(1)} px, ` +
            `highest descendant top ${o.minTop.toFixed(1)} px; overlap ${(-gap).toFixed(1)} px`,
        );
        // Rounding: Chromium keeps fractional px; allow 0.01 px.
        if (gap < -0.01) {
          console.log(`FAIL: the chart rises ${(-gap).toFixed(1)} px over "${o.text}"`);
          code = 1;
        } else console.log(`OK: the chart starts ${gap.toFixed(1)} px below "${o.text}"`);
      }
    }
    if (bar) {
      const r = barResult;
      if (early?.shown) {
        console.log(`FAIL: the bar shows the title while the last of the page title's ${early.lines} lines, which ends at ${early.foot.toFixed(1)} px, is still on the page`);
        code = Math.max(code, 1);
      } else if (early) console.log(`OK: the bar has no title 2 px short of the page title's foot (${early.lines} lines, ${early.foot.toFixed(1)} px)`);
      else {
        // C2.5: a check that found nothing to look at is not a pass.
        console.log("NOT RUN: whether the bar shows the title too early: no page title on screen, or its page does not scroll");
        code = 2;
      }
      if (r.missing) {
        console.log(`FAIL: the bar shows no ${r.missing}`);
        code = 2;
      } else {
        console.log(
          `bar: ${r.bar.top.toFixed(1)} to ${r.bar.bottom.toFixed(1)} px; title "${r.title}"${r.cut ? " (cut)" : ""}; ` +
            r.items.map((i) => `${i.name} ${i.top.toFixed(1)} to ${i.bottom.toFixed(1)} px, x ${i.left.toFixed(1)} to ${i.right.toFixed(1)}`).join("; "),
        );
        let ok = true;
        for (const i of r.items) {
          // Rounding: Chromium keeps fractional px; allow 0.01 px.
          if (i.bottom > r.bar.bottom + 0.01 || i.top < r.bar.top - 0.01) {
            console.log(`FAIL: ${i.name} runs out of the bar (${i.top.toFixed(1)} to ${i.bottom.toFixed(1)} px)`);
            ok = false;
          }
          if (i.overTitle) {
            console.log(`FAIL: ${i.name} is drawn over the bar title`);
            ok = false;
          }
        }
        if (r.cut) {
          console.log(`FAIL: the bar title "${r.title}" is cut`);
          ok = false;
        }
        if (ok) console.log("OK: Back, Crisis and the title fit the bar, apart, and the title is whole");
        else code = Math.max(code, 1);
      }
    }
    if (chips) {
      const c = chipResult;
      if (!c.n) {
        console.log("FAIL: no choice chip on the page");
        code = Math.max(code, 2);
      } else if (c.over.length) {
        console.log(
          `FAIL: ${c.over.length} of ${c.n} choice chips do not fit their row: ` +
            c.over.map((o) => `"${o.chip}" (${o.width} px wide, right edge ${o.right} px, row ends ${o.rowRight} px)`).join("; "),
        );
        code = Math.max(code, 1);
      } else console.log(`OK: all ${c.n} choice chips fit their row (text wraps inside the chip)`);
    }
    if (allWords) {
      if (result.splitWords.length) {
        console.log(
          `FAIL: ${result.splitWords.length} of ${result.measured} words split mid-word ` +
            `(${result.splitWords.filter((w) => w.wide > w.column).length} wider than the ${result.splitWords[0].column} px text column): ` +
            result.splitWords
              .map((w) => `"${w.word}" (${w.lines} lines, ${w.wide} px${w.wide > w.column ? ", wider than the column" : ""}, in "${w.in}")`)
              .join("; "),
        );
        code = 1;
      } else console.log(`OK: all ${result.measured} words on the page on one line each`);
    }
    if (!result.heading && result.found) {
      // --words all without --text: no heading to check.
    } else if (!result.found) {
      console.log(`FAIL: no heading reading "${text}"`);
      code = 2;
    } else {
      const split = result.words.filter((w) => w.lines > 1);
      const body = 16 * scale;
      console.log(
        `heading "${text}": ${result.px}px (role ${result.role}, base ${result.base}), cap ${result.cap}, box ${result.width} px wide; ` +
          result.words.map((w) => `${w.word} ${w.lines} line${w.lines === 1 ? "" : "s"}`).join(", ") +
          (result.cut ? "; cut with an ellipsis on one line" : ""),
      );
      if (split.length) {
        console.log(`FAIL: split mid-word: ${split.map((w) => w.word).join(", ")}`);
        code = 1;
      } else console.log("OK: every word on one line");
      if (result.cut) {
        console.log(`FAIL: heading "${text}" is cut with an ellipsis; a title wraps, it is never cut`);
        code = 1;
      } else console.log("OK: heading not cut");
      // Rounding: Chromium keeps fractional px; allow 0.01 px.
      if (result.px + 0.01 < body) {
        // S-131: below body size only for a title whose widest word would split at body size, and never under the floor.
        const widest = result.words.reduce((a, w) => (w.wide > a.wide ? w : a));
        const { atBody, least, hold } = titleHold({ px: result.px, wide: widest.wide, room: result.room, body, scale, ax1: AX1, floor: AX_TITLE_FLOOR });
        const words = `"${widest.word}" is ${atBody.toFixed(1)} px wide at body size, `;
        const room = `its room ${result.room} px (box ${result.width} px)`;
        if (hold !== "none")
          console.log(
            `OK: heading ${result.px}px is below body text ${body.toFixed(2)}px (16 * scale), ` +
              (hold === "wide"
                ? `held to its longest word: ${words}wider than ${room}; `
                : `held for the app's margin: ${words}and fits ${room} by ${(result.room - atBody).toFixed(1)} px, less than the margin the app keeps (${TITLE_ROOM_SHARE} of the room, up to ${least.toFixed(1)} px measured here); `) +
              `not under the floor ${AX_TITLE_FLOOR.toFixed(2)}px (17 * ${AX1})`,
          );
        else {
          console.log(
            `FAIL: heading ${result.px}px is below body text ${body.toFixed(2)}px (16 * scale)` +
              (scale >= AX1 ? `; ${words}${room}; it fits there up to ${least.toFixed(1)} px; floor ${AX_TITLE_FLOOR.toFixed(2)}px` : ""),
          );
          code = 1;
        }
      } else console.log(`OK: heading ${result.px}px >= body text ${body.toFixed(2)}px (16 * scale)`);
    }
  } catch (e) {
    console.error(e.message);
    code = 2;
  } finally {
    await browser.close();
    server.close();
  }
  process.exit(code);
});
