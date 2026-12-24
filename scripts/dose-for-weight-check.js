#!/usr/bin/env node
/**
 * S-098: the case-weight dose lines (flag doseForWeight) on the web export. Synthetic values only, no network.
 *
 *   node scripts/dose-for-weight-check.js expo/dist [--port 0]
 *     The shipped export: with the flag stored as on, shared values on and one open case of "45 yo, 82 kg", every drug page and
 *     every crisis screen shows 0 weight fields and 0 computed doses.
 *   node scripts/dose-for-weight-check.js <dist> --on [--shot <dir>] [--port 0]
 *     An export whose flag default is true (a scratch copy, never committed: the web ignores stored flags). The same
 *     count finds the field on the two mapped pages only and still nothing on a crisis screen. Then, on iPhone SE and
 *     Pro Max, light and dark: nothing is filled before a tap, the lines for 70 kg with only the product bold, the
 *     calculator's chip, the range message, axe, 44 px targets, and at text scale 3.571 (AX5) no word split, no number parted from
 *     its unit and nothing wider than the screen. Last, a child's weight is not offered from a calculator, and the open
 *     case's weight is offered nowhere.
 * Exit 1 on a failure, 2 on bad arguments.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const caseStorage = require("./case-storage");
const waitForScreen = require("./wait-for-screen");
const { AX5, scaleText, serveExport } = require("./screen-measures");
const { sceneSeed } = require("./synthetic-lists");

const PORT = require("./port-arg")(8119);
const expo = path.join(__dirname, "..", "expo");
const { chromium } = require(path.join(expo, "node_modules", "playwright"));
const args = process.argv.slice(2);
const dist = args[0];
const on = args.includes("--on");
const shot = args.includes("--shot") ? args[args.indexOf("--shot") + 1] : "";
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/dose-for-weight-check.js expo/dist [--on] [--shot <dir>] [--port <n>]");
  process.exit(2);
}
let failed = 0;
const say = (ok, what) => {
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${what}`);
};

const FIELD = '[data-testid="dose-for-weight"]';
const BASIS = "(actual weight, as entered)";
const LINES = {
  "drug-17": [
    `Moderate block (TOF count ≥ 2): 2 mg/kg × 70 kg ${BASIS} = 140 mg IV`,
    `deep block (count 0–1, post-tetanic count ≥ 1): 4 mg/kg × 70 kg ${BASIS} = 280 mg IV`,
    `immediate reversal: 16 mg/kg × 70 kg ${BASIS} = 1120 mg IV`,
  ],
  "rx-desmopressin-ddavp": [`0.3 mcg/kg × 70 kg ${BASIS}, max 20 mcg = 20 mcg IV`],
};

// Every drug page and crisis screen, from the app's own lists, each with words it shows once drawn.
const routes = JSON.parse(
  execFileSync(
    path.join(expo, "node_modules", ".bin", "tsx"),
    [
      "-e",
      `import { catalog, crisisEntries } from "./content/catalog";
       import { drugReferences } from "./content/drugs";
       import { crisisProtocols } from "./content/appstore/crisisProtocols.v1";
       console.log(JSON.stringify({
         drugs: [...drugReferences.map((d) => "drug-" + d.id), ...catalog.filter((e) => e.id.startsWith("rx-")).map((e) => e.id)].map((id) => ["/library/" + id, id.startsWith("rx-") ? "Dose" : "Dosing context"]),
         crisis: [
           ...["/or/crisis", "/appstore/crisis"].map((r) => [r, crisisProtocols[0].title]),
           ...crisisEntries.map((e) => ["/or/crisis/" + e.id, e.title]),
           ...crisisProtocols.map((p) => ["/appstore/crisis/" + p.id, p.title]),
         ],
       }));`,
    ],
    { cwd: expo, encoding: "utf8" },
  ),
);

// The demo scene with the flag and shared values stored as on, and an adult's 82 kg on its one open case.
const seed = sceneSeed("demo");
const prefs = JSON.parse(seed["gas:preferences:v1"]);
Object.assign(prefs.data, { flags: { doseForWeight: true }, shareToolValues: "on" });
seed["gas:preferences:v1"] = JSON.stringify(prefs);
const cases = caseStorage.seed(seed);
const [open82] = cases.read("pages").map((c) => ({ ...c, planText: "45 yo, 82 kg, GA with ETT, sugammadex" }));
cases.write("pages", [open82]);
// The export as built, and with the app told the largest text size (screen-measures.js serveExport).
const server = serveExport(dist);
const large = on ? serveExport(dist, AX5) : null;

/**
 * The weight block: words on more than one line, numbers on another line than their unit, whether anything runs past the
 * screen, and the bold text of its dose rows.
 */
const measure = (sel) => {
  const box = document.querySelector(sel);
  const chars = (el) => {
    const out = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) for (let i = 0; i < n.length; i++) out.push([n, i]);
    return out;
  };
  const middle = ([n, i]) => {
    const range = document.createRange();
    range.setStart(n, i);
    range.setEnd(n, i + 1);
    const r = range.getBoundingClientRect();
    return { at: r.top + r.height / 2, width: r.width };
  };
  const split = [], parted = [], bold = [];
  for (const el of [...box.querySelectorAll("div")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 || getComputedStyle(n).display === "inline"))) {
    const at = chars(el);
    const text = at.map(([n, i]) => n.data[i]).join("");
    const half = parseFloat(getComputedStyle(el).fontSize) / 2;
    const lines = (from, to) => {
      const mids = at.slice(from, to).map(middle).filter((r) => r.width).map((r) => r.at);
      return Math.max(...mids) - Math.min(...mids) > half;
    };
    for (const m of text.matchAll(/[^\s\u200B\-–—/]+[-–—/]?/g)) if (lines(m.index, m.index + m[0].length)) split.push(m[0]);
    for (const m of text.matchAll(/\d[\d.]*[\s\u200B]*(?:mc?g\/kg|kg|mc?g)/g)) if (lines(m.index, m.index + m[0].length)) parted.push(m[0]);
  }
  for (const row of box.querySelectorAll('[data-testid="dose-row"]'))
    bold.push(chars(row).filter(([n]) => Number(getComputedStyle(n.parentElement).fontWeight) >= 600).map(([n, i]) => n.data[i]).join("").replace(/\u2060/g, ""));
  const right = Math.max(...[...box.querySelectorAll("*")].map((e) => e.getBoundingClientRect().right));
  return { split, parted, bold, over: right > innerWidth };
};

const listen = (srv, port) => new Promise((done) => srv.listen(port, () => done(`http://localhost:${srv.address().port}`)));

(async () => {
  const base = await listen(server, PORT);
  const largeBase = large && (await listen(large, 0));
  const browser = await chromium.launch();
  const open = async (viewport, colorScheme, stored = seed) => {
    const context = await browser.newContext({ viewport, colorScheme });
    await context.addInitScript((s) => {
      if (sessionStorage.getItem("seeded")) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      sessionStorage.setItem("seeded", "1");
    }, stored);
    await context.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    return context.newPage();
  };
  const go = async (page, route, from = base) => {
    await page.goto(from + route, { waitUntil: "networkidle" });
    await waitForScreen(page, route);
    await page.waitForTimeout(300);
  };
  try {
    // The count, over every drug page and crisis screen.
    const page = await open({ width: 375, height: 667 }, "light");
    const found = { drugs: [], crisis: [] };
    for (const kind of ["drugs", "crisis"])
      for (const [route, words] of routes[kind]) {
        await go(page, route);
        const n = await page.locator(FIELD).count();
        const doses = (await page.locator("body").innerText()).split("as entered)").length - 1;
        // A page that did not draw proves nothing.
        if (!(await page.getByText(words).count())) say(false, `${route}: did not draw`);
        if (n || doses) found[kind].push(route);
      }
    const want = on ? Object.keys(LINES).map((id) => `/library/${id}`).sort() : [];
    say(routes.drugs.length === 69 && JSON.stringify(found.drugs.sort()) === JSON.stringify(want), `${found.drugs.length} of ${routes.drugs.length} drug pages show the weight field${on ? ` (${found.drugs})` : " or a computed dose"}`);
    say(found.crisis.length === 0, `${found.crisis.length} of ${routes.crisis.length} crisis screens show one`);

    // The value typed in a calculator, offered on a drug page and filled only by a tap (in-app navigation keeps its memory).
    const fromTool = async (p, id, tool, weight, age) => {
      await go(p, `/tool/${tool}`);
      await p.getByLabel(/weight in kg$/i).first().fill(weight);
      if (age) await p.getByLabel(/^Age in years$/i).first().fill(age);
      await p.evaluate((to) => {
        history.pushState({}, "", to);
        dispatchEvent(new PopStateEvent("popstate"));
      }, `/library/${id}`);
      await p.locator(FIELD).waitFor();
      await p.waitForTimeout(300);
    };
    const parts = (p) => {
      const block = p.locator(FIELD).filter({ visible: true });
      return {
        block,
        field: block.getByLabel("Adult's actual weight in kg"),
        text: async () => (await block.innerText()).replace(/[\u00A0\u202F]/g, " ").replace(/[\u2060\u200B]/g, ""),
        chips: block.getByRole("button", { name: /kg/ }),
        shared: block.getByRole("button", { name: /^73\.4\skg\s· entered/ }),
      };
    };
    const snap = async (p, name, whole = false) => {
      if (!shot) return;
      const block = p.locator(FIELD).filter({ visible: true });
      await block.evaluate((e) => e.scrollIntoView({ block: "center" }));
      await p.waitForTimeout(200);
      fs.mkdirSync(shot, { recursive: true });
      // AX5: the whole block, from a tall viewport.
      const b = whole && (await block.boundingBox());
      const clip = b && { x: 0, y: Math.max(0, b.y - 40), width: p.viewportSize().width, height: b.height + 80 };
      await p.screenshot({ path: path.join(shot, `${name}.png`), ...(clip ? { clip } : {}) });
    };

    if (on)
      for (const [size, viewport] of [["se", { width: 375, height: 667 }], ["promax", { width: 440, height: 956 }]])
        for (const scheme of ["light", "dark"]) {
          const p = await open(viewport, scheme);
          const tall = await open({ ...viewport, height: 3400 }, scheme);
          for (const [id, lines] of Object.entries(LINES)) {
            const at = `${size} ${scheme} ${id}`;
            const name = `on-${id}-${size}-${scheme}`;
            await go(p, `/library/${id}`);
            const { block, field, text, chips } = parts(p);
            say((await field.inputValue()) === "" && !(await text()).includes("as entered)") && (await chips.count()) === 0, `${at}: empty and no dose before typing; the open case's 82 kg is not offered`);
            await snap(p, `${name}-empty`);
            await field.fill("29");
            const typing = await text();
            await field.blur();
            const after = await text();
            say(!typing.includes("enter 30–250") && after.includes("Adult's actual weight: enter 30–250 kg.") && !after.includes("as entered)"), `${at}: 29 gives the range once the field is left, and no dose`);
            await snap(p, `${name}-range`);
            await field.fill("70");
            await field.blur();
            const shown = await text();
            say(lines.every((l) => shown.includes(l)) && shown.split("as entered)").length - 1 === lines.length, `${at}: ${lines.length} line(s) as worked by hand`);
            const bold = (await p.evaluate(measure, FIELD)).bold.join(" ");
            const products = lines.map((l) => / = (\S+) /.exec(l)[1]).join(" ");
            say(bold === products, `${at}: bold in the lines: ${bold}`);
            await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js", { paths: [expo] }) });
            const axe = await p.evaluate(async () =>
              // eslint-disable-next-line no-undef
              (await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations.map((v) => `${v.id} x${v.nodes.length}`),
            );
            say(axe.length === 0, `${at}: axe ${axe.length} ${axe.join(", ")}`);
            const small = await block.locator("input, [role=button]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 44).length);
            say(small === 0, `${at}: ${small} targets under 44 px`);
            await snap(p, name);
            await go(tall, `/library/${id}`, largeBase);
            await parts(tall).field.fill("70");
            await scaleText(tall, AX5);
            const m = await tall.evaluate(measure, FIELD);
            say(!m.split.length && !m.parted.length && !m.over, `${at}: text scale ${AX5}: split words [${m.split}], numbers parted from their unit [${m.parted}], past the screen ${m.over}`);
            await snap(tall, `${name}-ax5`, true);
          }
          // The shared value's chip, then its tap.
          await fromTool(p, "drug-17", "body", "73.4");
          const { field, chips, shared, block, text } = parts(p);
          say((await field.inputValue()) === "" && (await chips.count()) === 1 && (await shared.count()) === 1 && (await block.getByRole("button", { name: "Clear shared values" }).count()) === 1, `${size} ${scheme}: only the calculator's weight is offered, and nothing is filled`);
          await snap(p, `on-drug-17-${size}-${scheme}-shared-chip`);
          await shared.click();
          say((await field.inputValue()) === "73.4" && /= 1174\.4 mg/.test(await text()), `${size} ${scheme}: the shared 73.4 kg fills on a tap only`);
          await p.context().close();
          await tall.context().close();
        }

    if (on) {
      // A child's age and weight typed in a calculator, or in the open case beside an adult relative's age.
      const teenText = "Age 16, 55 kg, scoliosis fusion, uncle 40 yo MH";
      const teen = { ...seed };
      caseStorage.seed(teen).write("pages", [{ ...open82, planText: teenText }]);
      const child = await open({ width: 375, height: 667 }, "light", teen);
      await fromTool(child, "drug-17", "burns", "35", "8");
      const c = parts(child);
      const offered = (await c.block.getByRole("button", { name: /kg/ }).allInnerTexts()).join(", ");
      say((await c.block.count()) === 1 && !offered && !(await c.text()).includes("as entered)"), `age 8, 35 kg in the burns tool and an open case of "${teenText}": weights offered: ${offered || "none"}`);
      await snap(child, "on-child-no-chip");
      await child.context().close();
    }
  } catch (e) {
    say(false, e.message);
  }
  await browser.close();
  server.close();
  large?.close();
  console.log(failed ? `FAIL: ${failed}` : "PASS");
  process.exit(failed ? 1 : 0);
})();
