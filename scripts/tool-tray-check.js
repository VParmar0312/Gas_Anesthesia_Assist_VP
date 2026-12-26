/**
 * S-207: the calculator's result tray at an accessibility text size, on the web export (synthetic inputs only).
 *   node scripts/tool-tray-check.js expo/dist [--scale 3.571] [--tools local-max,ebv] [--shots <dir>] [--port <n>]
 * Emulates the text size as scripts/screen-measures.js does, and the keyboard as a shorter window: 375x667 less 260 pt,
 * 440x956 less 510 pt (more than an iPhone's number pad and Done bar, so the hardest case). For each tool and state it
 * scrolls the tray and checks:
 *   rows    each row, its label and every line of its value, fits in the tray at one scroll offset, uncovered, and no text
 *           runs past the tray's sides; every line of the source line can be scrolled into view, uncovered;
 *   ratio   no drawn line ends or starts with a ratio's colon ("1 :" and then "2");
 *   size    in a tool with a known answer every other text is at most 0.75 of the answer's size;
 *   cue     "More below" shows exactly while content remains below, an opaque strip at the tray's foot and in the window;
 *           what lies under the strip counts as covered, so a row must scroll wholly clear of it;
 *   scroll  a wheel over the rows, and a wheel and a finger's drag that start on the "More below" line, move the tray; it
 *           stays there and keeps its height.
 * And the refused value's message (C2.3; --tools error runs it alone), on /tool/percent at 320x568 and 375x667, keyboard down
 * and up, whatever --scale is:
 *   error   at 1x its mark is beside the words; at 1.353, 2 and 3.571 no mark stands above them: the words start at the
 *           notice's own padding under the tray's top, as they did before errors had a mark.
 */
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const { serveExport, scaleText } = require("./screen-measures");
const PORT = require("./port-arg")(0);
const args = process.argv.slice(2);
const opt = (name, dflt) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : dflt);
const SCALE = Number(opt("scale", "3.571"));
const shots = opt("shots", null);

const SIZES = { se: [375, 667, 260], promax: [440, 956, 510] };
// Choices to tap, then fields to fill. `equals`: a tool whose rows are equals (content/toolLive.ts trayRowShare).
const TOOLS = {
  "local-max": { taps: ["Product: Lidocaine, plain"], fields: [[/^Measured weight/, "100"], [/^Concentration/, "1"]] },
  ebv: { taps: ["Table 51–5 line: Adult woman · 65 mL/kg"], fields: [[/^Measured weight/, "62"]] },
  drip: {
    taps: ["Drug: Norepinephrine", "Mix: Standard mix", "Input → output: mL/h → dose"],
    fields: [[/^Weight/, "80"], [/^Dose or pump rate/, "6"]],
  },
  "corrected-calcium": { taps: [], fields: [[/^Measured total calcium/, "8"], [/^Albumin/, "2.1"], [/^Reference/, "4"]] },
  "opioid-convert": {
    taps: ["Current opioid: Hydromorphone IV", "New opioid: Oxycodone oral"],
    fields: [[/^Current daily total/, "50"], [/^Reduction/, "50"]],
  },
  "cerebral-perfusion": { taps: [], fields: [[/^Mean arterial/, "80"], [/^Intracranial/, "15"], [/^Central/, "8"]] },
  "mtp-tally": { taps: [], fields: [[/^Red cell units/, "6"], [/^Plasma units/, "6"]] },
  "mac-age": { taps: [], fields: [[/^Reference MAC/, "2"], [/^Age the/, "40"], [/^Patient age/, "70"]] },
  body: { equals: true, taps: ["Sex coefficient used by the published formula: female"], fields: [[/^Confirmed measured weight/, "68"], [/^Measured height/, "165"]] },
  qtc: { equals: true, taps: ["Sex: Female"], fields: [[/^Measured QT/, "400"], [/^Heart rate/, "72"]] },
};
const only = opt("tools", null)?.split(",");

let failures = 0;
const say = (ok, what) => {
  if (!ok) failures++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};

/** Grows each text to min(scale, its cap), from its 1x size, so a cap that changed since is applied too. */
const grow = (page) =>
  page.evaluate((k) => {
    const texts = [...document.querySelectorAll("body *")].filter(
      (el) => el.matches("input") || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()),
    );
    const plan = texts.map((el) => {
      if (!el.dataset.at1x) {
        const s = getComputedStyle(el);
        el.dataset.at1x = `${parseFloat(s.fontSize)},${parseFloat(s.lineHeight) || 0}`;
      }
      const cap = el.closest("[data-fsrole],[data-fscap]")?.getAttribute("data-fscap");
      const fixed = el.closest('[role="heading"][aria-level="1"],a[role="tab"]');
      return [el, ...el.dataset.at1x.split(",").map(Number), fixed ? 1 : Math.min(k, cap ? Number(cap) : k)];
    });
    for (const [el, size, line, by] of plan) {
      el.style.setProperty("font-size", `${size * by}px`, "important");
      if (line) el.style.setProperty("line-height", `${line * by}px`, "important");
    }
  }, SCALE);

/** Puts the tray's scroll at `y` (undefined: leaves it), then reads the tray. */
async function readTray(page, y) {
  await page.evaluate((y) => {
    const tray = (window.__tray = [...document.querySelectorAll("body *")].find((el) => {
      const s = getComputedStyle(el);
      return /auto|scroll/.test(s.overflowY) && s.maxHeight !== "none" && el.checkVisibility();
    }));
    if (y !== undefined) tray.scrollTop = y;
  }, y);
  await page.waitForTimeout(150);
  await grow(page); // the cue is drawn anew each time it shows
  return page.evaluate(() => {
    const tray = window.__tray;
    // A cover that takes no touch must still be found by the hit test.
    const hit = document.head.appendChild(document.createElement("style"));
    hit.textContent = "*{pointer-events:auto!important}";
    const t = tray.getBoundingClientRect();
    const texts = (el) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const out = [];
      while (walk.nextNode()) if (walk.currentNode.textContent.trim()) out.push(walk.currentNode);
      return out;
    };
    // Words: each box, whether it is wholly in the tray, and whether anything is drawn over it.
    const lines = (el) =>
      texts(el).flatMap((node) => {
        // Word by word: a space at the end of a wrapped line hangs past the side with nothing drawn.
        const words = [...node.textContent.matchAll(/\S+/g)].flatMap((w) => {
          const range = document.createRange();
          range.setStart(node, w.index);
          range.setEnd(node, w.index + w[0].length);
          return [...range.getClientRects()];
        });
        return words.filter((r) => r.width > 1).map((r) => {
          const seen = r.top >= t.top - 1 && r.bottom <= t.bottom + 1;
          const points = [0.1, 0.5, 0.9].flatMap((x) => [0.1, 0.5, 0.9].map((v) => [r.left + r.width * x, Math.min(Math.max(r.top + r.height * v, t.top + 1), t.bottom - 1)]));
          const clear = points.every(([x, v]) => tray.contains(document.elementFromPoint(x, v)));
          return { seen: seen && clear, clear, inside: r.left >= t.left - 0.5 && r.right <= t.right + 0.5 };
        });
      });
    // The text of each drawn line, from where its words are.
    const drawn = (el) => {
      const out = new Map();
      for (const node of texts(el))
        for (const w of node.textContent.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, w.index);
          range.setEnd(node, w.index + w[0].length);
          const y = Math.round(range.getClientRects()[0].bottom);
          out.set(y, [...(out.get(y) ?? []), w[0]]);
        }
      return [...out.values()].map((words) => words.join(" "));
    };
    const size = (n) => parseFloat(getComputedStyle(n.parentElement).fontSize);
    const live = tray.querySelector('[aria-live="polite"]');
    // The rows: the content's children, or (S-207) those of the one block that holds them.
    const block = tray.firstElementChild.firstElementChild;
    const rows = block?.contains(live) && [...block.children].some((c) => /^Source/.test(c.innerText.trim())) ? block : tray.firstElementChild;
    const units = [...rows.children].filter((u) => u.getBoundingClientRect().height > 0).map((u) => {
      const r = u.getBoundingClientRect();
      return {
        text: u.innerText.replace(/\s+/g, " ").trim(),
        top: r.top - t.top + tray.scrollTop,
        height: r.height,
        source: /^Source/.test(u.innerText.trim()),
        answer: u.contains(live),
        sizes: texts(u).map(size),
        lines: lines(u),
        drawn: drawn(u),
      };
    });
    hit.remove();
    const cue = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && e.textContent === "More below" && e.checkVisibility());
    // The strip: the line's own box, with its ground.
    const c = cue?.parentElement.getBoundingClientRect();
    return {
      top: t.top, bottom: t.bottom, box: tray.clientHeight, content: tray.scrollHeight, at: tray.scrollTop, units,
      answer: live ? Math.max(...texts(live).map(size)) : 0,
      cue: c ? { left: c.left, right: c.right, top: c.top, bottom: c.bottom, opaque: /^rgb\(/.test(getComputedStyle(cue.parentElement).backgroundColor) } : null,
      window: innerHeight,
    };
  });
}

function checkCue(tag, m) {
  const more = m.at + m.box < m.content - 1;
  const placed = !m.cue || (m.cue.opaque && Math.abs(m.cue.bottom - m.bottom) <= 0.5 && m.cue.bottom - m.cue.top <= 28.5 && m.cue.bottom <= m.window + 0.5);
  say(more === !!m.cue && placed, `${tag} at ${m.at}: ${more ? "more" : "nothing"} below (${m.at}+${m.box} of ${m.content}), "More below" ${m.cue ? `${m.cue.top.toFixed(0)}-${m.cue.bottom.toFixed(0)}, tray to ${m.bottom.toFixed(0)}, window ${m.window}` : "not shown"}`);
}

async function checkTray(page, touch, tag, equals) {
  const first = await readTray(page, 0);
  if (!first.answer) return say(false, `${tag}: no answer in the tray`);
  checkCue(tag, first);
  const end = Math.max(0, first.content - first.box);
  for (const [i, u] of first.units.entries()) {
    // A row: one offset shows all of it. The source line: each of its lines at some offset.
    const stops = u.source ? [] : [Math.min(u.top, end)];
    if (u.source) for (let y = Math.min(u.top, end); ; y = Math.min(y + 20, end)) { stops.push(y); if (y >= end) break; }
    const seen = u.lines.map(() => false);
    let clear = true;
    for (const y of stops) {
      const now = (await readTray(page, Math.floor(y))).units[i];
      now.lines.forEach((l, n) => { seen[n] ||= l.seen; if (!u.source) clear &&= l.clear; });
    }
    say(seen.every(Boolean) && clear && u.lines.every((l) => l.inside), `${tag}: ${u.source ? "every source line" : "the whole row"} "${u.text}" (${u.height.toFixed(0)} pt in ${first.box}) scrolls into view${u.lines.every((l) => l.inside) ? "" : ", RUNS PAST THE SIDE"}`);
  }
  const split = first.units.flatMap((u) => u.drawn).filter((l) => /(^| ):$|^:( |$)/.test(l));
  if (first.units.some((u) => /\d : \d/.test(u.text)))
    say(!split.length, `${tag}: every ratio on one line, drawn ${JSON.stringify(first.units.filter((u) => /\d : \d/.test(u.text)).flatMap((u) => u.drawn))}`);
  else if (split.length) say(false, `${tag}: a line ends or starts at a colon: ${JSON.stringify(split)}`);
  const rest = Math.max(...first.units.filter((u) => !u.answer).flatMap((u) => u.sizes));
  const share = rest / first.answer;
  say(share <= (equals ? 1 : 0.75) + 0.005, `${tag}: answer ${first.answer.toFixed(1)} pt, largest other text ${rest.toFixed(1)} pt (${share.toFixed(2)})`);
  // A free scroll: 30 pt by wheel is 30 pt, and it stays.
  if (end > 30) {
    await readTray(page, 0);
    await page.mouse.move(150, (first.top + first.bottom) / 2);
    await page.mouse.wheel(0, 30);
    await page.waitForTimeout(500);
    const m = await readTray(page);
    say(m.at === 30 && m.box === first.box, `${tag}: a 30 pt scroll rests at ${m.at}; tray ${m.box} pt, was ${first.box}`);
    checkCue(tag, m);
  }
  // The "More below" line is not a dead zone: a wheel and a finger's drag that start on it scroll the tray.
  if (first.cue)
    // Near its top at the left, in its middle, near its bottom at the right.
    for (const [across, down] of [[0.1, 0.15], [0.5, 0.5], [0.9, 0.85]])
      for (const [kind, by] of [["wheel", 40], ["drag", 60]]) {
        const x = first.cue.left + (first.cue.right - first.cue.left) * across;
        const y = first.cue.top + (first.cue.bottom - first.cue.top) * down;
        await readTray(page, 0);
        if (kind === "wheel") await page.mouse.move(x, y), await page.mouse.wheel(0, by);
        else await touch.send("Input.synthesizeScrollGesture", { x, y, yDistance: -by, gestureSourceType: "touch", speed: 600, preventFling: true });
        await page.waitForTimeout(300);
        const { at } = await readTray(page);
        // A drag's length varies by a few points; one that never moved the tray is the fault.
        say(Math.abs(at - Math.min(by, end)) <= (kind === "wheel" ? 1 : 6), `${tag}: a ${by} pt ${kind} on "More below" at ${x.toFixed(0)},${y.toFixed(0)} scrolls ${at.toFixed(0)} of ${end}`);
      }
  const last = await readTray(page, first.content);
  say(last.box === first.box, `${tag}: at the end the tray is ${last.box} pt, was ${first.box}`);
  checkCue(tag, last);
}

/** A notice's padding, and the palette's edge where it has one (components/ui/Appear.tsx). */
const WORDS_START = 16 + 1;
const ERROR_SIZES = [[320, 568], [375, 667]];
async function checkError(browser, dist) {
  for (const scale of [1, 1.353, 2, 3.571]) {
    const server = serveExport(dist, scale);
    await new Promise((r) => server.listen(0, r));
    try {
      for (const [width, height] of ERROR_SIZES) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: "reduce" });
        await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
        await page.goto(`http://localhost:${server.address().port}/tool/percent`, { waitUntil: "networkidle" });
        const field = page.getByLabel(/^Concentration/).first();
        await field.fill("500");
        await field.blur();
        await page.getByRole("alert").first().waitFor();
        if (scale !== 1) await scaleText(page, scale, true);
        for (const state of ["keyboard down", "keyboard up"]) {
          if (state === "keyboard up") await page.setViewportSize({ width, height: height - 260 });
          await page.waitForTimeout(500);
          const m = await page.evaluate(() => {
            const alert = document.querySelector('[role="alert"]');
            let tray = alert.parentElement;
            while (tray && !(/auto|scroll/.test(getComputedStyle(tray).overflowY) && getComputedStyle(tray).maxHeight !== "none")) tray = tray.parentElement;
            if (!tray) return null;
            tray.scrollTop = 0;
            const words = [...alert.querySelectorAll('[dir="auto"]')].find((el) => el.innerText.trim());
            const [t, w, mark] = [tray, words, alert.querySelector("svg")].map((el) => el?.getBoundingClientRect());
            const cue = [...document.querySelectorAll("body *")].find((e) => e.childElementCount === 0 && e.textContent === "More below" && e.checkVisibility());
            const line = parseFloat(getComputedStyle(words).lineHeight);
            const end = cue ? cue.parentElement.getBoundingClientRect().top : t.bottom;
            return { text: words.innerText, start: w.top - t.top, lines: Math.round(w.height / line), seen: Math.min(Math.round(w.height / line), Math.floor((end - w.top + 1) / line)), tray: t.height, mark: mark ? (mark.right <= w.left ? "beside" : "above") : "none" };
          });
          const tag = `error percent ${width}x${height} at ${scale}x ${state}`;
          if (!m) { say(false, `${tag}: no tray`); continue; }
          say(m.start <= WORDS_START && m.mark === (scale === 1 ? "beside" : "none"), `${tag}: "${m.text}" starts ${m.start.toFixed(0)} pt down the ${m.tray.toFixed(0)} pt tray, mark ${m.mark}, ${m.seen} of ${m.lines} lines in view`);
          if (shots) await page.screenshot({ path: path.join(shots, `error-${width}-${scale}-${state.replace(" ", "-")}.png`) });
        }
        await page.close();
      }
    } finally {
      server.close();
    }
  }
}

(async () => {
  const dist = args[0];
  if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
    console.error("usage: node scripts/tool-tray-check.js expo/dist [--scale 3.571] [--tools a,b] [--shots <dir>] [--port <n>]");
    process.exit(2);
  }
  if (shots) fs.mkdirSync(shots, { recursive: true });
  const server = serveExport(dist, SCALE);
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch();
  try {
    for (const [id, tool] of Object.entries(TOOLS).filter(([k]) => !only || only.includes(k)))
      for (const [size, [width, height, keyboard]] of Object.entries(SIZES)) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: "reduce", hasTouch: true });
        const touch = await page.context().newCDPSession(page);
        await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
        await page.goto(`http://localhost:${server.address().port}/tool/${id}`, { waitUntil: "networkidle" });
        for (const name of tool.taps) await page.getByRole("button", { name, exact: true }).first().click();
        let field;
        for (const [label, value] of tool.fields) await (field = page.getByLabel(label).first()).fill(value);
        for (const state of ["keyboard down", "keyboard up"]) {
          if (state === "keyboard up") {
            await page.setViewportSize({ width, height: height - keyboard });
            await field.focus();
          } else await field.blur();
          // Again: the app sizes the tray's text again once the grown text is laid out.
          for (let i = 0; i < 3; i++) await grow(page), await page.waitForTimeout(400);
          const tag = `${id} ${width}x${height} ${state}`;
          await checkTray(page, touch, tag, tool.equals);
          for (const [name, y] of [["top", 0], ["end", 1e6]])
            if (shots) await readTray(page, y), await page.screenshot({ path: path.join(shots, `${id}-${size}-${state.replace(" ", "-")}-${name}.png`) });
        }
        await page.close();
      }
    if (!only || only.includes("error")) await checkError(browser, dist);
  } catch (e) {
    say(false, `stopped: ${e.stack}`);
  }
  await browser.close();
  server.close();
  console.log(`tool-tray-check: ${failures} failure(s)`);
  process.exit(failures ? 1 : 0);
})();
