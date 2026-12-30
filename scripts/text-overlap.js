/**
 * C2.4 (S-112): text drawn over text, in the part of the page that shows. layoutFindings in scripts/screenshots.js found
 * words cut at the edge and words broken in two, but not a tile's title drawn over the next tile's detail.
 *
 *   const { textOverlaps } = require("./text-overlap");
 *   const found = await textOverlaps(page);   // [{ a, b, w, h }]: the two texts and the size (CSS px) of what they share
 *
 * Every line of every visible text is a box (its own glyph box, not its element's), cut to what its scroll views and
 * clipped boxes show. Two boxes of two texts that cross by more than 2 px both ways are a finding, unless one text holds
 * the other (a dose inside its sentence) or something opaque lies between them (a sheet, a bar, a screen in the stack).
 *
 * The check checks itself on planted pages, in the same Chromium:
 *   NODE_PATH=expo/node_modules node scripts/text-overlap.js --self-test
 */
const OVER = 2; // px

/** Runs in the page. scripts/motion-check.js runs it at every frame of a motion (C3.3). */
const overlapsInPage = (OVER) => {
  const W = window.innerWidth, H = window.innerHeight;
  // A text that takes no touches is still drawn, so the hit test must see it.
  const all = document.createElement("style");
  all.textContent = "*{pointer-events:auto!important}";
  document.head.append(all);
  const cut = (r, el) => {
    let box = { l: Math.max(r.left, 0), t: Math.max(r.top, 0), r: Math.min(r.right, W), b: Math.min(r.bottom, H) };
    for (let a = el; a && a !== document.body; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.overflowX === "visible" && s.overflowY === "visible") continue;
      const c = a.getBoundingClientRect();
      if (s.overflowX !== "visible") box = { ...box, l: Math.max(box.l, c.left), r: Math.min(box.r, c.right) };
      if (s.overflowY !== "visible") box = { ...box, t: Math.max(box.t, c.top), b: Math.min(box.b, c.bottom) };
    }
    return box;
  };
  const lines = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.textContent.trim() || !el || el.closest("script,style,noscript")) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const box = cut(r, el);
      if (box.r - box.l > OVER && box.b - box.t > OVER) lines.push({ el, box, text: n.textContent.trim().replace(/\s+/g, " ").slice(0, 50) });
    }
  }
  const opaque = (el) => {
    const s = getComputedStyle(el);
    const c = /^rgba?\(([^)]*)\)$/.exec(s.backgroundColor);
    const alpha = c ? Number(c[1].split(",")[3] ?? 1) : 1;
    return alpha * Number(s.opacity) > 0.95;
  };
  const found = new Map();
  lines.sort((a, b) => a.box.t - b.box.t);
  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length && lines[j].box.t < lines[i].box.b - OVER; j++) {
      const A = lines[i], B = lines[j];
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const l = Math.max(A.box.l, B.box.l), r = Math.min(A.box.r, B.box.r);
      const t = Math.max(A.box.t, B.box.t), b = Math.min(A.box.b, B.box.b);
      if (r - l <= OVER || b - t <= OVER) continue;
      // From the top down: what is opaque over the lower text, up to and with the upper one's own ground, hides it.
      const stack = document.elementsFromPoint((l + r) / 2, (t + b) / 2);
      const at = [A.el, B.el].map((e) => stack.indexOf(e));
      // Neither under the point: another screen or a bar lies over both.
      if (at[0] < 0 && at[1] < 0 && stack.some(opaque)) continue;
      const under = Math.max(...at);
      const lower = at[0] === under ? A.el : B.el;
      if (stack.slice(0, under).some((e) => opaque(e) && !e.contains(lower))) continue;
      const key = `${A.text}|${B.text}`;
      const had = found.get(key);
      const px = { a: A.text, b: B.text, w: Math.round(r - l), h: Math.round(b - t) };
      if (!had || had.w * had.h < px.w * px.h) found.set(key, px);
    }
  }
  all.remove();
  return [...found.values()].slice(0, 12);
};
const textOverlaps = (page) => page.evaluate(overlapsInPage, OVER);

module.exports = { textOverlaps, overlapsInPage, OVER };

/** [name, page body, number of findings]. The two planted faults must be found, and nothing else. */
const PLANTED = [
  ["a tile's title that grew past its fixed height, over the next tile", `<div style="height:20px"><p>First tile with a long name that takes three lines on a narrow phone screen</p></div><div><p>Second tile</p></div>`, 1],
  ["a detail pulled up over its title", `<p>Malignant hyperthermia</p><p style="margin-top:-14px">Dantrolene and cooling</p>`, 1],
  ["the same, where the text takes no touches", `<p style="pointer-events:none">Malignant hyperthermia</p><p style="margin-top:-14px;pointer-events:none">Dantrolene and cooling</p>`, 1],
  ["two lines one under the other", `<p>First line</p><p>Second line</p>`, 0],
  ["a number inside its sentence", `<p>Give <b>20 mg</b> now, then <span>wait <i>two</i> minutes</span></p>`, 0],
  ["a sheet over the page", `<p>Under the sheet</p><div style="position:absolute;inset:0;background:#fff"><p>On the sheet</p></div>`, 0],
  ["a label on its own filled chip over a text", `<p>Under the chip</p><span style="position:absolute;left:0;top:0;background:#eee;padding:4px">Chip label</span>`, 0],
  ["a see-through sheet over the page", `<p>Under the sheet</p><div style="position:absolute;inset:0;background:rgba(255,255,255,.3)"><p>On the sheet</p></div>`, 1],
  ["text cut off by its box, above another", `<div style="height:20px;overflow:hidden"><p>First tile with a long name that takes three lines on a narrow phone screen</p></div><p>Second tile</p>`, 0],
  ["a hidden text", `<p>Shown</p><p style="margin-top:-20px;opacity:0">Not shown</p>`, 0],
];

async function selfTest() {
  const { chromium } = require("playwright");
  const browser = await chromium.launch();
  let bad = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 200, height: 400 } });
    for (const [name, body, want] of PLANTED) {
      await page.setContent(`<style>*{margin:0;font:16px/20px sans-serif}b,i{font-weight:700}</style>${body}`);
      const got = await textOverlaps(page);
      const ok = got.length === want;
      if (!ok) bad++;
      console.log(`${ok ? "ok  " : "FAIL"} ${name}: ${got.length} found, ${want} planted${ok ? "" : ` ${JSON.stringify(got)}`}`);
    }
  } finally {
    await browser.close();
  }
  console.log(`self-test: ${PLANTED.length - bad} of ${PLANTED.length} right`);
  process.exit(bad ? 1 : 0);
}

if (require.main === module) {
  if (process.argv[2] !== "--self-test") {
    console.error("usage: node scripts/text-overlap.js --self-test   (the check itself runs in scripts/screenshots.js)");
    process.exit(2);
  }
  void selfTest();
}
