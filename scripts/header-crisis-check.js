#!/usr/bin/env node
// S-117 (D-74): Today and OR have no header Crisis, and a page pushed over them must not put one into their hidden bar.
// The old Screen handed its bar a new right-hand group on every render, and a blurred Today or OR re-rendered with the
// pushed page's path, so its own (hidden) bar gained a Crisis: two in the DOM where a direct load of the page has one.
// For each pushed page: the Crisis count in the DOM (hidden ones too) must equal the direct load's count, which is 1;
// then Back, polled every 30 ms for 1.5 s while the path is the root, must show 0 Crisis, visible or in the DOM. The
// leaving page's own Crisis (marked before Back) is left out: the path turns to the root a moment before that page is
// gone, and on the phone it slides away with its own bar.
// Usage: node scripts/header-crisis-check.js expo/dist [--port 0] (exits 1 on a failure)
const http = require("http"), fs = require("fs"), path = require("path");
const PORT = require("./port-arg")(0); // --port <n>, 0 = any free port
const { chromium } = require(path.join(__dirname, "..", "expo", "node_modules", "playwright"));
let failed = 0;
const dist = path.resolve(process.argv[2] || "expo/dist");
const server = http.createServer((q, r) => { let f = path.join(dist, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { const h = f + ".html"; f = fs.existsSync(h) ? h : path.join(dist, "index.html"); } r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" }[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 375, height: 667 }, reducedMotion: "reduce" })).newPage();
  const crisis = () => page.getByRole("button", { name: "Crisis", exact: true, includeHidden: true });
  const inDom = () => crisis().count();
  // Crisis buttons other than the leaving page's own: how many in the DOM, how many visible.
  const others = () => crisis().evaluateAll((els) => {
    const rest = els.filter((e) => !e.hasAttribute("data-s117-leaving"));
    return { dom: rest.length, visible: rest.filter((e) => e.checkVisibility()).length, leaving: els.length - rest.length };
  });
  const at = () => new URL(page.url()).pathname;
  const cases = [
    ["/or", "All tools", "/or/tools"],
    ["/or", "Calculators", "/appstore/calculators"],
    ["/today", "Preferences, backups & about", "/today/about"],
  ];
  for (const [root, via, pushed] of cases) {
    // Reference: the same page loaded directly, with no root under it.
    await page.goto(base + pushed, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    const direct = await inDom();
    // Pushed over the root.
    await page.goto(base + root, { waitUntil: "networkidle" }); await page.waitForTimeout(1200);
    const onRoot = await inDom();
    await page.getByText(via, { exact: true }).filter({ visible: true }).first().click();
    await page.waitForURL((u) => u.pathname === pushed, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const reached = at(), over = await inDom();
    // Back to the root: no Crisis there at any moment, in view or in the DOM.
    await crisis().filter({ visible: true }).evaluateAll((els) => els.forEach((e) => e.setAttribute("data-s117-leaving", "1")));
    await page.goBack();
    let polls = 0, rootPolls = 0, maxVisible = 0, maxDom = 0, leavingPolls = 0;
    const t0 = Date.now();
    while (Date.now() - t0 < 1500) {
      polls++;
      if (at() === root) {
        rootPolls++;
        const n = await others();
        maxVisible = Math.max(maxVisible, n.visible); maxDom = Math.max(maxDom, n.dom); if (n.leaving) leavingPolls++;
      }
      await page.waitForTimeout(30);
    }
    const ok = direct === 1 && onRoot === 0 && reached === pushed && over === direct && at() === root && rootPolls > 0 && maxVisible === 0 && maxDom === 0;
    if (!ok) failed++;
    console.log(`${ok ? "OK  " : "FAIL"} ${root} > ${via}: direct ${pushed} Crisis in DOM ${direct}; on ${root} ${onRoot}; pushed (${reached}) ${over}; after Back ${rootPolls}/${polls} polls on ${root}, most visible ${maxVisible}, most in DOM ${maxDom} (the leaving page's own still there in ${leavingPolls})`);
  }
  await browser.close(); server.close();
  process.exit(failed ? 1 : 0);
});
