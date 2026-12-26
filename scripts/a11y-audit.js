/**
 * B-25: accessibility baseline on the web export. For each route, at 393x852 in Playwright Chromium:
 *   - axe-core 4.14 (expo/node_modules/axe-core, MPL-2.0) with the WCAG 2.0/2.1 A and AA rules: violations by rule,
 *     impact and node count;
 *   - touch targets: visible buttons, links, switches, checkboxes, sliders and text fields smaller than 44x44 CSS px
 *     (Apple HIG minimum 44 pt; the Gas target is 48, B-11), counted and listed by accessible name.
 * React Native Web turns accessibilityLabel and accessibilityRole into aria-label and role, so missing names here are
 * missing VoiceOver labels on the phone too. Colour contrast is left to scripts/contrast-audit.js (B-27 measured it
 * per screen against the app's tokens); axe's own contrast rule is reported but not double-counted in the total.
 *
 * Run from the repo root after `cd expo && npx expo export --platform web`:
 *   node scripts/a11y-audit.js expo/dist [--json out.json] [--routes /today,/plan] [--scheme light|dark]
 *   SEED_LISTS=1 node scripts/a11y-audit.js expo/dist --routes /my-checklists,/my-checklists/my-audit-1   (S-046a: a
 *   synthetic list the resident owns, from scripts/synthetic-lists.js, is stored before each page loads)
 *   SEED_UNREAD=1 node scripts/a11y-audit.js expo/dist --routes /today/about,/log   (S-347: with one case that cannot be
 *   read, so Storage recovery offers Restore or Remove for it)
 *   SEED_SCENE=demo OPEN_COPIES=1 node scripts/a11y-audit.js expo/dist --routes /log   (C1.3, S-135: with the demo scene
 *   stored and the Log tab's "Copies of the last case" choice opened, so its ten buttons are measured as targets too; the
 *   run fails if the choice is not there to open)
 * --scheme dark (U1.7) loads every page with prefers-color-scheme: dark, the way scripts/screenshots.js does, so the dark
 * palette is audited too; the default is light, as before.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const waitForScreen = require("./wait-for-screen");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8094); // --port <n>, 0 = any free port
const args = process.argv.slice(2);
const dist = args[0];
const opt = (n) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
if (!dist || !fs.existsSync(path.join(dist, "index.html"))) {
  console.error("usage: node scripts/a11y-audit.js expo/dist [--json out.json] [--routes /a,/b] [--scheme light|dark]");
  process.exit(2);
}
const { routes, unavailable } = require("./accessibility-routes");
const ROUTES = opt("routes")?.split(",") ?? routes;
const SCHEME = opt("scheme") ?? "light";
if (!["light", "dark"].includes(SCHEME)) {
  console.error(`--scheme must be light or dark, not ${SCHEME}`);
  process.exit(2);
}
const axeSource = fs.readFileSync(
  require.resolve("axe-core/axe.min.js", { paths: [path.join(__dirname, "..", "expo")] }),
  "utf8",
);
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
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 393, height: 852 }, colorScheme: SCHEME });
  if (process.env.SEED_LISTS)
    await page.addInitScript((s) => {
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    }, require("./synthetic-lists").myListSeed());
  if (process.env.SEED_UNREAD)
    await page.addInitScript((s) => {
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    }, require("./synthetic-lists").unreadCaseSeed());
  if (process.env.SEED_SCENE)
    await page.addInitScript((s) => {
      if (sessionStorage.getItem("a11y-seeded")) return;
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
      sessionStorage.setItem("a11y-seeded", "1");
    }, require("./synthetic-lists").sceneSeed(process.env.SEED_SCENE));
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const report = [];
  for (const route of ROUTES) {
    errors.length = 0;
    await page.goto(`http://localhost:${server.address().port}${route}`, { waitUntil: "networkidle" });
    await waitForScreen(page, route);
    await page.waitForTimeout(500);
    if (await unavailable(page)) {
      console.error(`${route} returned an unavailable screen`);
      errors.push("Unavailable screen");
    }
    if (process.env.OPEN_COPIES && route === "/log") {
      // S-135: open the 1 to 10 copies choice, so its buttons are among the targets measured below.
      const cell = page.getByRole("button", { name: /^Copies of the last case: \d+$/ }).filter({ visible: true }).first();
      const opened = await cell.click({ timeout: 5000 }).then(() => page.getByRole("button", { name: "10 copies", exact: true }).waitFor({ timeout: 5000 })).then(() => true, () => false);
      if (!opened) {
        console.error(`${route}: the copies choice did not open`);
        errors.push("Copies choice not opened");
      } else console.log(`${route}: copies choice open, ${await page.getByRole("button", { name: /^\d+ cop(y|ies)$/ }).count()} choices`);
    }
    await page.addScriptTag({ content: axeSource });
    const axe = await page.evaluate(async () => {
      // eslint-disable-next-line no-undef
      const r = await axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        resultTypes: ["violations"],
      });
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.length,
        examples: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
      }));
    });
    const small = await page.evaluate(() => {
      const sel =
        'button,a[href],input,textarea,select,[role="button"],[role="link"],[role="switch"],[role="checkbox"],[role="slider"],[role="tab"],[role="radio"],[role="menuitem"]';
      const out = [];
      const seen = new Set();
      for (const el of document.querySelectorAll(sel)) {
        // Count the outermost interactive element only (a role="button" wrapping a link is one target).
        if (el.parentElement && el.parentElement.closest(sel)) continue;
        const r = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        if (r.width === 0 || r.height === 0 || style.visibility === "hidden" || style.display === "none") continue;
        if (seen.has(el)) continue;
        seen.add(el);
        if (r.width < 44 || r.height < 44)
          out.push({
            name: (el.getAttribute("aria-label") || el.innerText || el.getAttribute("placeholder") || el.tagName)
              .trim()
              .slice(0, 40),
            w: Math.round(r.width),
            h: Math.round(r.height),
          });
      }
      return out;
    });
    const counted = axe.filter((v) => v.id !== "color-contrast");
    report.push({
      route,
      pageErrors: errors.length,
      axeRules: counted.length,
      axeNodes: counted.reduce((n, v) => n + v.nodes, 0),
      contrastNodes: axe.find((v) => v.id === "color-contrast")?.nodes ?? 0,
      smallTargets: small.length,
      axe,
      small,
    });
    const top = counted.map((v) => `${v.id}×${v.nodes}`).join(", ");
    console.log(
      `${route} | axe ${counted.reduce((n, v) => n + v.nodes, 0)} nodes${top ? ` (${top})` : ""} | small targets ${small.length} | errors ${errors.length}`,
    );
  }
  const totals = {
    routes: report.length,
    axeNodes: report.reduce((n, r) => n + r.axeNodes, 0),
    smallTargets: report.reduce((n, r) => n + r.smallTargets, 0),
    pageErrors: report.reduce((n, r) => n + r.pageErrors, 0),
  };
  const byRule = {};
  for (const r of report) for (const v of r.axe) byRule[v.id] = (byRule[v.id] ?? 0) + v.nodes;
  console.log("SCHEME", SCHEME);
  console.log("TOTAL", JSON.stringify(totals));
  console.log("BY RULE", JSON.stringify(byRule));
  if (opt("json")) fs.writeFileSync(opt("json"), JSON.stringify({ totals, byRule, report }, null, 2));
  if (totals.pageErrors || totals.axeNodes || totals.smallTargets) process.exitCode = 1;
  await browser.close();
  server.close();
});
