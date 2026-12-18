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
 * Exit 0: no word split, no cut heading and the heading >= 16 * scale px. Exit 1: a word split, a cut heading or a
 * heading below body size. Exit 2: bad arguments or the heading was not found. Writes nothing to the app; uses the Playwright and Chromium the
 * image provides.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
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
// With --words all and no --text, only the page's words are checked.
const checkHeading = args.includes("--text") || !allWords;
// expo/constants/theme.ts: AX1, the title drop at AX1 and up (roleStyle) and the titles with no cap there (roleCap).
const none = Infinity; // no cap: iOS with no maxFontSizeMultiplier
const AX1 = 1.786;
const AX_DROP = {
  screenTitle: { size: 17, line: 25, cap: none },
  sectionTitle: { size: 17, line: 25, cap: none },
};
const AX_UNCAPPED = ["screenTitle","sectionTitle","cardTitle"];
if (!dist || !fs.existsSync(path.join(dist, "index.html")) || !(scale > 0) || !(width > 0) || !(height > 0)) {
  console.error(
    'usage: node scripts/dynamic-type-check.js expo/dist [--port <n>] [--route /log] [--width 375] [--height 667] [--scale 3.571] [--text "Resident case log"] [--scene demo] [--words all]',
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
const server = http.createServer((q, r) => {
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
    const ctx = await browser.newContext({ viewport: { width, height } });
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
    await page.waitForTimeout(400);
    const result = await page.evaluate(
      ({ scale, text, AX1, AX_DROP, AX_UNCAPPED, allWords, checkHeading }) => {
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
        if (!checkHeading) return { found: true, heading: false, scaled: plan.length, measured, splitWords };
        const heading = [...document.querySelectorAll("[role=heading], h1, h2, h3")].find(
          (el) => el.textContent.trim() === text,
        );
        if (!heading) return { found: false, scaled: plan.length, measured, splitWords };
        const node = [...heading.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(text.split(" ")[0]));
        const words = [];
        for (const m of node.textContent.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const tops = new Set([...range.getClientRects()].map((r) => Math.round(r.top)));
          words.push({ word: m[0], lines: tops.size });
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
          cut: heading.scrollWidth > heading.clientWidth + 1,
          words,
          heading: true,
          measured,
          splitWords,
        };
      },
      { scale, text, AX1, AX_DROP, AX_UNCAPPED, allWords, checkHeading },
    );
    console.log(
      `${route} at ${width}x${height}, text scale ${scale}${sceneName ? `, scene ${sceneName}` : ""}: ${result.scaled} text elements scaled`,
    );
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
        console.log(`FAIL: heading ${result.px}px is below body text ${body.toFixed(2)}px (16 * scale)`);
        code = 1;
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
