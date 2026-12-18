/**
 * Y-05b: measure candidate wordings for one checklist item at phone width before changing any content.
 * Serves a web export, opens /library/<page> in Playwright Chromium at 393x852 (as scripts/line-audit.js does), finds
 * the text element that starts with <anchor> (any item on that page), puts each candidate's text into it in turn and
 * counts its rendered lines the way line-audit.js does. Number highlighting is not drawn for candidates, so confirm the
 * chosen wording with line-audit.js after the change.
 * Run from the repo root after `npx expo export --platform web`:
 *   node scripts/try-lines.js expo/dist <page> "<start of an item on that page>" <candidates.txt>
 * candidates.txt holds one candidate per line. Prints "lines characters text" per candidate. Nothing in the app changes.
 */
const http = require("http"),
  fs = require("fs"),
  path = require("path");
const { chromium } = require("playwright");

const PORT = require("./port-arg")(8099); // --port <n>, 0 = any free port
const [dist, page, anchor, candidatesFile] = process.argv.slice(2);
if (!dist || !page || !anchor || !candidatesFile) {
  console.error('usage: node scripts/try-lines.js expo/dist <page> "<item start>" <candidates.txt>');
  process.exit(2);
}
const candidates = fs.readFileSync(candidatesFile, "utf8").split("\n").filter((l) => l.trim());
const types = { ".js": "application/javascript", ".html": "text/html", ".css": "text/css", ".ttf": "font/ttf" };
const srv = http
  .createServer((q, r) => {
    let f = path.join(dist, decodeURIComponent(q.url.split("?")[0]));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      const h = f.endsWith("/") ? f + "index.html" : f + ".html";
      f = fs.existsSync(h) ? h : path.join(dist, "index.html");
    }
    r.setHeader("content-type", types[path.extname(f)] || "application/octet-stream");
    fs.createReadStream(f).pipe(r);
  })
  .listen(PORT, async () => {
    const b = await chromium.launch();
    const pg = await b.newPage({ viewport: { width: 393, height: 852 } });
    await pg.goto(`http://localhost:${srv.address().port}/library/${page}`, { waitUntil: "networkidle" });
    await pg.waitForTimeout(300);
    let code = 0;
    for (const text of candidates) {
      const lines = await pg.evaluate(
        ([a, t]) => {
          // The first call finds the anchor's element and marks it; later calls reuse the mark (its text has changed).
          const el =
            document.querySelector('[data-try-lines="1"]') ||
            [...document.querySelectorAll('[dir="auto"]')].find(
              (e) => !(e.parentElement && e.parentElement.closest('[dir="auto"]')) && e.innerText.startsWith(a),
            );
          if (!el) return null;
          el.dataset.tryLines = "1";
          el.textContent = t;
          const range = document.createRange();
          range.selectNodeContents(el);
          const tops = [...new Set([...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map((r) => Math.round(r.top)))].sort((x, y) => x - y);
          // Same merge as line-audit.js: tops closer than half a line share a line box.
          const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
          let n = 0,
            last = -1e9;
          for (const top of tops) if (top - last > lh / 2) (n++, (last = top));
          return n;
        },
        [anchor, text],
      );
      if (lines === null) {
        console.error(`no item on /library/${page} starts with: ${anchor}`);
        code = 1;
        break;
      }
      console.log(lines, text.length, text);
    }
    await b.close();
    srv.close();
    process.exitCode = code;
  });
