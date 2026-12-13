/** Shared contrast measurement for route audits and interactive states. */
module.exports = (pg) =>
  pg.evaluate(() => {
    const parse = (c) => {
      const m = c.match(/[\d.]+/g);
      return m ? m.map(Number) : [0, 0, 0, 0];
    };
    const lum = ([r, g, b]) => {
      const f = (v) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bgOf = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor);
        if (
          (c[3] === undefined || c[3] > 0.9) &&
          getComputedStyle(e).backgroundColor !== "rgba(0, 0, 0, 0)"
        )
          return c;
      }
      return [255, 255, 255];
    };
    let n = 0,
      fail = 0,
      min = 99,
      worst = "";
    const bodyBg = getComputedStyle(document.body).backgroundColor;
    for (const el of document.querySelectorAll("div,span")) {
      const own = [...el.childNodes].some(
        (x) => x.nodeType === 3 && x.textContent.trim(),
      );
      if (!own) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const fg = parse(getComputedStyle(el).color),
        bg = bgOf(el);
      const [a, b2] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const cr = (a + 0.05) / (b2 + 0.05);
      n++;
      if (cr < 4.5) {
        fail++;
      }
      if (cr < min) {
        min = cr;
        worst =
          el.textContent.trim().slice(0, 30) +
          " " +
          getComputedStyle(el).color +
          " on " +
          bg.join(",");
      }
    }
    return { n, fail, min: min.toFixed(2), worst, bodyBg };
  });
