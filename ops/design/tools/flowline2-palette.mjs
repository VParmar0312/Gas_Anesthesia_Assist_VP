// T-C0b.hex: Flowline 2 colour tokens and the contrast suite. Node standard library only.
//   node ops/design/tools/flowline2-palette.mjs <out dir>   (from the repository root; writes TABLE.md, questions.json
//                                                            and result.json into <out dir>, a scratch folder, and
//                                                            prints every intermediate). The table of record is
//                                                            ops/design/FLOWLINE-2.md section 1 (craft C0b).
// Reads expo/constants/theme.ts (never writes it). Colour maths: OKLCH -> OKLab -> linear sRGB -> sRGB (Ottosson 2020
// matrices), WCAG 2 relative luminance and contrast ratio (same formula as theme.ts contrastRatio, threshold 0.03928).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const outDir = process.argv[2];
if (!outDir) { console.error("usage: node ops/design/tools/flowline2-palette.mjs <out dir>"); process.exit(2); }
fs.mkdirSync(outDir, { recursive: true });
const themeSrc = fs.readFileSync(path.join(root, "expo/constants/theme.ts"), "utf8");
const log = (...a) => console.log(...a);
const f = (n, d = 2) => n.toFixed(d);

// ---------- colour maths ----------
const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const toLin = (s) => (s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
const toLinExact = (s) => (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
const fromLin = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const lum = (h) => {
  const [r, g, b] = hexRgb(h).map((v) => toLin(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
function oklchToLinear(L, C, hDeg) {
  const a = C * Math.cos((hDeg * Math.PI) / 180);
  const b = C * Math.sin((hDeg * Math.PI) / 180);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;
  const [l, m, s] = [l_ ** 3, m_ ** 3, s_ ** 3];
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return { a, b, lms_: [l_, m_, s_], lin };
}
const EPS = 1e-6;
const inGamut = (lin) => lin.every((v) => v >= -EPS && v <= 1 + EPS);
/** OKLCH to an 8-bit hex. Out of gamut: chroma is lowered in 0.001 steps until it fits (said in the log). */
function oklchToHex(L, C, h, label) {
  let c = C;
  let r = oklchToLinear(L, c, h);
  while (!inGamut(r.lin) && c > 0) {
    c = Math.max(0, c - 0.001);
    r = oklchToLinear(L, c, h);
  }
  const srgb = r.lin.map((v) => fromLin(Math.min(1, Math.max(0, v))));
  const hex = rgbHex(srgb.map((v) => v * 255));
  if (label) {
    log(`  ${label}: OKLCH(${f(L, 3)} ${f(C, 3)} ${h})`);
    log(`    OKLab  L=${f(L, 4)} a=${f(r.a, 5)} b=${f(r.b, 5)}`);
    log(`    l'm's' ${r.lms_.map((v) => f(v, 5)).join(" ")}`);
    log(`    linear sRGB ${r.lin.map((v) => f(v, 5)).join(" ")}  in gamut: ${c === C ? "yes" : `NO, chroma lowered to ${f(c, 3)}`}`);
    log(`    sRGB 0..255 ${srgb.map((v) => f(v * 255, 2)).join(" ")}  ->  ${hex}  (WCAG luminance ${f(lum(hex), 5)})`);
  }
  return hex;
}
function hexToOklch(hex) {
  const [r, g, b] = hexRgb(hex).map((v) => toLinExact(v / 255));
  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.hypot(a, bb);
  let h = (Math.atan2(bb, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return [L, C, h];
}
const lch = (hex) => {
  const [L, C, h] = hexToOklch(hex);
  return `${f(L, 3)} ${f(C, 3)} ${C < 0.002 ? "-" : f(h, 0)}`;
};

// ---------- self-test ----------
log("== 0. Self-test ==");
const assert = (ok, msg) => {
  log(`  ${ok ? "ok  " : "FAIL"} ${msg}`);
  if (!ok) process.exitCode = 2;
};
assert(Math.abs(ratio("#000000", "#FFFFFF") - 21) < 1e-9, `black on white = ${f(ratio("#000000", "#FFFFFF"), 4)} (expect 21)`);
assert(Math.abs(hexToOklch("#FFFFFF")[0] - 1) < 1e-4, `OKLab L of white = ${f(hexToOklch("#FFFFFF")[0], 5)} (expect 1)`);
assert(Math.abs(hexToOklch("#FF0000")[0] - 0.628) < 2e-3 && Math.abs(hexToOklch("#FF0000")[1] - 0.2577) < 2e-3,
  `OKLCH of #FF0000 = ${lch("#FF0000")} (published: 0.628 0.258 29)`);
for (const h of ["#3CC4AE", "#04211E", "#EEF1F6", "#E2E8F1", "#18253E"]) {
  const [L, C, hh] = hexToOklch(h);
  assert(oklchToHex(L, C, hh) === h, `round trip ${h} -> OKLCH(${lch(h)}) -> ${oklchToHex(L, C, hh)}`);
}

// ---------- the theme as it is today, read from the file ----------
function block(startMarker) {
  const i = themeSrc.indexOf(startMarker);
  if (i < 0) throw new Error("not found in theme.ts: " + startMarker);
  const open = themeSrc.indexOf("{", i + startMarker.length - 1);
  let depth = 0;
  for (let k = open; k < themeSrc.length; k++) {
    if (themeSrc[k] === "{") depth++;
    if (themeSrc[k] === "}" && --depth === 0) return themeSrc.slice(open, k + 1);
  }
  throw new Error("unbalanced");
}
const palettes = new Function(`return ${block("export const palettes = {")}`)();
const orDimNow = new Function("dimTone", `return ${block("export const orDim: Palette = {")}`)((ink) => ({ ink, fill: "#16191C", line: ink }));
assert(palettes.light.bg === "#F3F5FA" && palettes.light.raised === "#EAF0F8", "theme.ts light page and raised are the plan's 'from' values");
assert(orDimNow.raised === "#16191C", "theme.ts orDim raised is #16191C (dimTone fill)");

// increasedContrast, ported line for line from theme.ts (Y-06a); extraGrounds lets the proposal add `floating`.
function strengthen(ink, grounds, towardsWhite) {
  const target = towardsWhite ? [255, 255, 255] : [0, 0, 0];
  const start = hexRgb(ink);
  for (let k = 0; k <= 50; k++) {
    const c = rgbHex(start.map((v, i) => v + ((target[i] - v) * k) / 50));
    if (grounds.every((g) => ratio(c, g) >= 7)) return c;
  }
  return rgbHex(target);
}
function increasedContrast(p, extraGrounds = []) {
  const grounds = [p.bg, p.surface, p.raised, p.chrome, ...Object.values(p.tones).map((t) => t.fill), ...extraGrounds];
  const up = (ink) => strengthen(ink, grounds, p.dark);
  const tones = Object.fromEntries(Object.entries(p.tones).map(([k, t]) => [k, { ...t, ink: up(t.ink) }]));
  return { ...p, line: p.muted, muted: p.text, accent: up(p.accent), danger: up(p.danger), warning: up(p.warning), tones };
}

// ---------- 1. the dark elevation ramp ----------
log("\n== 1. Dark elevation ramp: hue 262, chroma 0.02 ==");
const HUE = 262, CHROMA = 0.02;
const ramp = { bg: 0.18, surface: 0.25, raised: 0.3, floating: 0.35 };
const darkRamp = Object.fromEntries(Object.entries(ramp).map(([k, L]) => [k, oklchToHex(L, CHROMA, HUE, `dark ${k}`)]));
for (const k of Object.keys(ramp)) if (palettes.dark[k]) log(`  dark ${k}: today ${palettes.dark[k]} (OKLCH ${lch(palettes.dark[k])}) -> ${darkRamp[k]}`);

// ---------- 3. new tokens ----------
log("\n== 3. New tokens ==");
const LIGHT_NEW = { bg: "#EEF1F6", raised: "#E2E8F1" };
const light0 = { ...palettes.light, ...LIGHT_NEW, floating: palettes.light.surface };
const dark0 = { ...palettes.dark, ...darkRamp };
const orDim0 = { ...orDimNow, floating: orDimNow.raised };
const fills = (p) => [...new Set(Object.values(p.tones).map((t) => t.fill))];
const surfaces = (p) => [["page", p.bg], ["surface", p.surface], ["raised", p.raised], ["floating", p.floating], ["chrome", p.chrome]];
/** Every ground a control outline can sit on: the five surfaces and every tone fill. */
const controlGrounds = (p) => [...surfaces(p), ...Object.entries(p.tones).map(([k, t]) => [`${k} fill`, t.fill])];

/** The value nearest the grounds (smallest contrast) on a 0.01 L grid that still reaches `thr` on every ground. */
function searchLine(p, C, h, thr, name) {
  const grounds = controlGrounds(p).map(([, g]) => g);
  const steps = p.dark ? Array.from({ length: 70 }, (_, i) => 0.3 + i * 0.01) : Array.from({ length: 70 }, (_, i) => 0.9 - i * 0.01);
  for (const L of steps) {
    const hex = oklchToHex(L, C, h);
    const worst = Math.min(...grounds.map((g) => ratio(hex, g)));
    log(`    try L ${f(L)} -> ${hex}, lowest ratio ${f(worst, 3)}`);
    if (worst >= thr) {
      oklchToHex(L, C, h, name);
      return { hex, L, C, h };
    }
  }
  throw new Error("no value found for " + name);
}
log(" controlLine light (search down from L 0.90):");
const clLight = searchLine(light0, CHROMA, HUE, 3, "light controlLine");
log(" controlLine dark (search up from L 0.30):");
const clDark = searchLine(dark0, CHROMA, HUE, 3, "dark controlLine");
const [, odC, odH] = hexToOklch(orDimNow.muted);
log(` controlLine OR-dim (hue and chroma of its muted ink ${orDimNow.muted}: C ${f(odC, 3)} h ${f(odH, 0)}; search up from L 0.30):`);
const clDim = searchLine(orDim0, odC, odH, 3, "OR-dim controlLine");

log(" separator (decorative hairline, same hue and chroma as the ramp):");
const SEP = { light: 0.86, dark: 0.4 };
const sepLight = oklchToHex(SEP.light, CHROMA, HUE, "light separator");
const sepDark = oklchToHex(SEP.dark, CHROMA, HUE, "dark separator");

const ACCENT_FILL_DARK = "#3CC4AE", ON_ACCENT_FILL_DARK = "#04211E";
log(` accentFill dark ${ACCENT_FILL_DARK} = OKLCH(${lch(ACCENT_FILL_DARK)}), text ${ON_ACCENT_FILL_DARK} = OKLCH(${lch(ON_ACCENT_FILL_DARK)})`);

// ---------- the six palettes of the suite ----------
const withTokens = (p, t) => ({ ...p, ...t });
const light = withTokens(light0, { separator: sepLight, controlLine: clLight.hex, accentFill: light0.accent, onAccentFill: light0.onAccent });
const dark = withTokens(dark0, { separator: sepDark, controlLine: clDark.hex, accentFill: ACCENT_FILL_DARK, onAccentFill: ON_ACCENT_FILL_DARK });
const orDim = withTokens(orDim0, { separator: orDim0.line, controlLine: clDim.hex, accentFill: orDim0.accent, onAccentFill: orDim0.onAccent });
// Increased contrast: theme.ts sets line = the standard muted ink and muted = text; the new tokens follow `line`
// (3.2: "the 1-pt line returns only in increased contrast and OR-dim"), the filled accent follows the raised accent.
const inc = (p, extra) => {
  const q = increasedContrast(p, extra);
  return { ...q, separator: q.line, controlLine: q.line, accentFill: p.dark ? p.accentFill : q.accent, onAccentFill: p.onAccentFill };
};
const schemes = [
  ["light", light, 4.5],
  ["dark", dark, 4.5],
  ["orDim", orDim, 4.5],
  ["increasedContrast(light)", inc(light), 4.5],
  ["increasedContrast(dark)", inc(dark), 4.5],
  ["increasedContrast(orDim)", inc(orDim), 4.5],
];
const incWithFloating = [
  ["increasedContrast(light) + floating ground", inc(light, [light.floating])],
  ["increasedContrast(dark) + floating ground", inc(dark, [dark.floating])],
  ["increasedContrast(orDim) + floating ground", inc(orDim, [orDim.floating])],
];

// ---------- luminance table ----------
log("\n== Luminance of every hex used (WCAG 2 relative luminance) ==");
const allHex = new Set();
const walk = (o) => Object.values(o).forEach((v) => (typeof v === "string" && /^#[0-9A-F]{6}$/i.test(v) ? allHex.add(v.toUpperCase()) : v && typeof v === "object" ? walk(v) : 0));
[palettes.light, palettes.dark, ...schemes.map((s) => s[1]), ...incWithFloating.map((s) => s[1])].forEach(walk);
for (const h of [...allHex].sort()) log(`  ${h}  Y=${f(lum(h), 5)}  OKLCH(${lch(h)})`);

// ---------- nearest passing value ----------
/** Same hue and chroma, L moved in 0.001 steps away from the grounds until every ground reaches thr. */
function nearestPass(ink, grounds, thr) {
  const [L, C, h] = hexToOklch(ink);
  const dir = lum(ink) > Math.max(...grounds.map(lum)) ? 1 : -1;
  for (let k = 1; k <= 1000; k++) {
    const L2 = L + dir * 0.001 * k;
    if (L2 < 0 || L2 > 1) break;
    const hex = oklchToHex(L2, C, h);
    if (grounds.every((g) => ratio(hex, g) >= thr)) return { hex, dL: L2 - L, L: L2, C, h, worst: Math.min(...grounds.map((g) => ratio(hex, g))) };
  }
  return null;
}

// ---------- 4. the suite ----------
const TONE_ROLE = { teal: "action", blue: "info", purple: "suggested", amber: "caution", rose: "danger", green: "success", slate: "neutral" };
/** Text inks the theme puts on the body surfaces. Each: [name, hex, own fill or null]. */
const bodyInks = (p) => [
  ["text (primary)", p.text, null],
  ["muted", p.muted, null],
  ["accent (links, text buttons)", p.accent, null],
  ["danger", p.danger, null],
  ["warning", p.warning, null],
  ...Object.entries(p.tones).map(([k, t]) => [`${TONE_ROLE[k]} (${k} ink)`, t.ink, t.fill]),
];
const failures = [];
const sevenMisses = [];
const matrices = [];
function runSuite(name, p, thr, record = true) {
  log(`\n== 4. Suite: ${name} (text >= ${thr}:1, control lines and large numerals >= 3:1) ==`);
  const cols = surfaces(p);
  const rows = [];
  const cell = (ink, inkName, g, gName, need, kind) => {
    const r = ratio(ink, g);
    const ok = r >= need;
    log(`  ${ok ? "pass" : "FAIL"} ${kind} ${inkName} ${ink} on ${gName} ${g}: (${f(Math.max(lum(ink), lum(g)), 5)}+0.05)/(${f(Math.min(lum(ink), lum(g)), 5)}+0.05) = ${f(r, 3)} (need ${need})`);
    if (!ok && record) failures.push({ scheme: name, kind, ink: inkName, inkHex: ink, ground: gName, groundHex: g, ratio: r, need, fix: nearestPass(ink, [g], need) });
    if (record && name.startsWith("increased") && kind === "text" && r < 7) sevenMisses.push({ scheme: name, ink: inkName, inkHex: ink, ground: gName, groundHex: g, ratio: r });
    return `${f(r)}${ok ? "" : " FAIL"}`;
  };
  for (const [n, hex, fill] of bodyInks(p))
    rows.push([n, hex, ...cols.map(([gn, g]) => cell(hex, n, g, gn, thr, "text")), fill ? cell(hex, n, fill, "own fill", thr, "text") : "n/a", "n/a"]);
  for (const [n, hex] of [["onHero", p.onHero], ["heroMuted", p.heroMuted]])
    rows.push([n, hex, ...cols.map(() => "n/a"), "n/a", cell(hex, n, p.hero, "hero", thr, "text")]);
  const pairs = [
    ["onAccent on accent", p.onAccent, p.accent, cell(p.onAccent, "onAccent", p.accent, "accent", thr, "text")],
    ["onAccentFill on accentFill", p.onAccentFill, p.accentFill, cell(p.onAccentFill, "onAccentFill", p.accentFill, "accentFill", thr, "text")],
  ];
  // Non-text, 3:1 (WCAG 1.4.11): the control outline on every ground it can sit on.
  const line = controlGrounds(p).map(([gn, g]) => [gn, g, cell(p.controlLine, "controlLine", g, gn, 3, "line")]);
  // Large numerals (numeralHero 34/41 700 is WCAG large text): 3:1 for the inks that draw one.
  const large = [
    ...cols.map(([gn, g]) => ["text (primary)", p.text, gn, g, cell(p.text, "numeralHero in text", g, gn, 3, "large")]),
    ["onHero", p.onHero, "hero", p.hero, cell(p.onHero, "numeralHero in onHero", p.hero, "hero", 3, "large")],
  ];
  // Flow tube marks (3.1): fill in slate ink, whole in the success ink, float in teal, on the `raised` track and
  // with a ring in the surface colour; and the filled accent as a shape on each surface. Non-text, 3:1.
  const marks = [
    ["tube fill (slate ink) on track (raised)", p.tones.slate.ink, p.raised],
    ["tube whole (green ink) on track (raised)", p.tones.green.ink, p.raised],
    ["float (teal ink) on track (raised)", p.tones.teal.ink, p.raised],
    ["float (teal ink) on its ring (surface)", p.tones.teal.ink, p.surface],
    ...cols.map(([gn, g]) => [`accentFill shape on ${gn}`, p.accentFill, g]),
  ].map(([n, a, b]) => [n, a, b, cell(a, n, b, "its ground", 3, "mark")]);
  // Decorative, reported and not counted: separator and surface steps.
  const sep = cols.map(([gn, g]) => [gn, g, f(ratio(p.separator, g))]);
  const m = { name, p, thr, cols, rows, pairs, line, large, marks, sep };
  if (record) matrices.push(m);
  return m;
}
for (const [n, p, thr] of schemes) runSuite(n, p, thr);

// ---------- 2. the two light changes, before and after ----------
log("\n== 2. Light: page #F3F5FA -> #EEF1F6, raised #EAF0F8 -> #E2E8F1 ==");
const lightChange = [];
for (const [n, hex] of [...bodyInks(light), ["controlLine (new)", light.controlLine, null], ["line (today's outline)", light.line, null]]) {
  const row = [n, hex];
  for (const [from, to] of [[palettes.light.bg, light.bg], [palettes.light.raised, light.raised]]) {
    row.push(ratio(hex, from), ratio(hex, to));
    log(`  ${n} ${hex}: on ${from} ${f(ratio(hex, from), 3)} -> on ${to} ${f(ratio(hex, to), 3)}`);
  }
  lightChange.push(row);
}

// Tone fills against the new grounds (decorative; a chip's edge) and today's outline token.
log("\n== Notes: tone fills and today's `line` against the new grounds (not counted) ==");
const fillNotes = [];
for (const [sn, p] of [["light", light], ["dark", dark]])
  for (const [k, t] of Object.entries(p.tones)) {
    const r = surfaces(p).slice(0, 4).map(([gn, g]) => [gn, ratio(t.fill, g)]);
    log(`  ${sn} ${k} fill ${t.fill} (OKLCH ${lch(t.fill)}): ${r.map(([gn, x]) => `${gn} ${f(x)}`).join(", ")}`);
    fillNotes.push([sn, k, t.fill, r]);
  }
const lineNotes = [["light", light], ["dark", dark], ["orDim", orDim]].map(([sn, p]) => {
  const r = surfaces(p).map(([gn, g]) => [gn, ratio(p.line, g)]);
  log(`  ${sn} line ${p.line}: ${r.map(([gn, x]) => `${gn} ${f(x)}`).join(", ")}`);
  return [sn, p.line, r];
});
const darkOld = { hero: palettes.dark.hero, chrome: palettes.dark.chrome };
log(`  dark hero ${darkOld.hero} OKLCH(${lch(darkOld.hero)}) and chrome ${darkOld.chrome} OKLCH(${lch(darkOld.chrome)}) are not on the ramp`);

// Increased contrast: what changes in the computed inks, and the 7:1 rule of tests/increased-contrast.test.ts.
log("\n== Increased contrast: computed inks, today and with the new grounds ==");
const incDiff = [];
for (const [k, now, next, nextF] of [
  ["light", increasedContrast(palettes.light), schemes[3][1], incWithFloating[0][1]],
  ["dark", increasedContrast(palettes.dark), schemes[4][1], incWithFloating[1][1]],
  ["orDim", increasedContrast(orDimNow), schemes[5][1], incWithFloating[2][1]],
]) {
  const get = (p) => ({ accent: p.accent, danger: p.danger, warning: p.warning, ...Object.fromEntries(Object.entries(p.tones).map(([t, v]) => [`${t} ink`, v.ink])) });
  const a = get(now), b = get(next), c = get(nextF);
  for (const n of Object.keys(a)) {
    log(`  ${k} ${n}: today ${a[n]} -> new grounds ${b[n]}${a[n] === b[n] ? " (same)" : ""} -> with floating as a ground ${c[n]}${c[n] === b[n] ? " (same)" : ""}`);
    incDiff.push([k, n, a[n], b[n], c[n]]);
  }
}
const sevenAfter = [];
for (const [n, p] of incWithFloating) {
  const m = runSuite(n, p, 4.5, false);
  for (const row of m.rows)
    row.slice(2).forEach((c, i) => {
      if (c !== "n/a" && parseFloat(c) < 7) sevenAfter.push(`${n}: ${row[0]} ${row[1]} on ${[...m.cols.map((x) => x[0]), "own fill", "hero"][i]} ${c}`);
    });
}

// ---------- write TABLE.md ----------
const out = [];
const w = (s = "") => out.push(s);
const tbl = (head, rows) => {
  w(`| ${head.join(" | ")} |`);
  w(`|${head.map(() => "---").join("|")}|`);
  rows.forEach((r) => w(`| ${r.join(" | ")} |`));
  w();
};
const rng = (xs) => `${f(Math.min(...xs))} to ${f(Math.max(...xs))}`;
const minOn = (ink, p) => Math.min(...surfaces(p).map(([, g]) => ratio(ink, g)));
const worstText = (p, g) => Math.min(...bodyInks(p).map(([, hex]) => ratio(hex, g)));
const pf = (ok) => (ok ? "pass" : "FAIL");

w("# Flowline 2 colour tokens and contrast suite (T-C0b.hex)");
w();
w("Made by `ops/design/tools/flowline2-palette.mjs` (Node standard library; its printed log, `palette.log`, shows every");
w("conversion and every ratio). Ratios are WCAG 2 contrast ratios, the same formula as `contrastRatio` in");
w("`expo/constants/theme.ts`. Nothing in the repository was changed; every value below is a proposal until the lead");
w("writes it into `theme.ts`. No clinical content.");
w();
w("## 1. Token table (for `ops/design/FLOWLINE-2.md`)");
w();
w("\"Lowest text ratio\" is the lowest ratio of any body text ink of that scheme (text, muted, accent, danger, warning");
w("and the seven tone inks) on that ground; the rule is 4.5:1.");
w();
const tokenRows = [];
for (const [tok, key, used] of [
  ["`bg` (page)", "bg", "The screen behind every container"],
  ["`surface`", "surface", "Card, CaseCard, Tile, grouped rows (a fill, no border)"],
  ["`raised`", "raised", "Nested fill inside a surface, the flow tube's track, note notices"],
  ["`floating` (new)", "floating", "Sheets, menus, toasts, the docked bar: the top layer"],
]) {
  tokenRows.push([
    tok, `\`${light[key]}\``, `\`${dark[key]}\``, `light ${lch(light[key])}; dark ${lch(dark[key])}`, used,
    `Lowest text ratio: light ${f(worstText(light, light[key]))}, dark ${f(worstText(dark, dark[key]))}`,
    pf(worstText(light, light[key]) >= 4.5 && worstText(dark, dark[key]) >= 4.5),
  ]);
}
tokenRows.push([
  "`separator` (new)", `\`${light.separator}\``, `\`${dark.separator}\``, `light ${lch(light.separator)}; dark ${lch(dark.separator)}`,
  "Hairline between rows inside one filled surface",
  `Decorative, no minimum. Light ${rng(surfaces(light).slice(0, 4).map(([, g]) => ratio(light.separator, g)))}; dark ${rng(surfaces(dark).slice(0, 4).map(([, g]) => ratio(dark.separator, g)))}`,
  "n/a (decorative)",
]);
const clMin = (p) => Math.min(...controlGrounds(p).map(([, g]) => ratio(p.controlLine, g)));
tokenRows.push([
  "`controlLine` (new)", `\`${light.controlLine}\``, `\`${dark.controlLine}\``, `light ${lch(light.controlLine)}; dark ${lch(dark.controlLine)}`,
  "Outline of a control: field, unchecked box, unselected chip, segmented track",
  `Lowest on any surface or tone fill: light ${f(clMin(light))}, dark ${f(clMin(dark))} (rule 3:1, WCAG 1.4.11)`,
  pf(clMin(light) >= 3 && clMin(dark) >= 3),
]);
tokenRows.push([
  "`accentFill` (new)", `\`${light.accentFill}\` (= \`accent\`)`, `\`${dark.accentFill}\``, `light ${lch(light.accentFill)}; dark ${lch(dark.accentFill)}`,
  "Fill of the filled primary button and a checked control",
  `As a shape on the surfaces: light ${f(minOn(light.accentFill, light))} lowest, dark ${f(minOn(dark.accentFill, dark))} lowest (rule 3:1)`,
  pf(minOn(light.accentFill, light) >= 3 && minOn(dark.accentFill, dark) >= 3),
]);
tokenRows.push([
  "`onAccentFill` (new)", `\`${light.onAccentFill}\` (= \`onAccent\`)`, `\`${dark.onAccentFill}\``, `light ${lch(light.onAccentFill)}; dark ${lch(dark.onAccentFill)}`,
  "Label on `accentFill`",
  `On accentFill: light ${f(ratio(light.onAccentFill, light.accentFill))}, dark ${f(ratio(dark.onAccentFill, dark.accentFill))} (rule 4.5:1)`,
  pf(ratio(light.onAccentFill, light.accentFill) >= 4.5 && ratio(dark.onAccentFill, dark.accentFill) >= 4.5),
]);
tbl(["Token", "Light hex", "Dark hex", "OKLCH (L C h)", "Where used", "Ratio against its ground", "Pass or fail"], tokenRows);

w("Dark ramp, from the plan's lightness values at hue 262 and chroma 0.02 (all four in the sRGB gamut):");
w();
tbl(["Layer", "OKLCH", "Hex", "Today in theme.ts", "Step up from the layer below"],
  Object.entries(ramp).map(([k, L], i, a) => [k === "bg" ? "page (`bg`)" : `\`${k}\``, `${f(L)} ${f(CHROMA)} ${HUE}`, `\`${darkRamp[k]}\``,
    palettes.dark[k] ? `\`${palettes.dark[k]}\` (OKLCH ${lch(palettes.dark[k])})` : "no token", i ? `${f(ratio(darkRamp[k], darkRamp[a[i - 1][0]]))}:1` : "-"]));

w("The same tokens in the other schemes (derived, see question 2):");
w();
tbl(["Scheme", "page", "surface", "raised", "floating", "separator", "controlLine", "accentFill / onAccentFill"],
  schemes.map(([n, p]) => [n, p.bg, p.surface, p.raised, p.floating, p.separator, p.controlLine, `${p.accentFill} / ${p.onAccentFill}`].map((x, i) => (i ? `\`${x}\`` : x))));

w("## 2. The two light changes, re-measured");
w();
w(`Page \`${palettes.light.bg}\` to \`${light.bg}\`, raised \`${palettes.light.raised}\` to \`${light.raised}\`. Surface stays \`#FFFFFF\`. Every`);
w("text ink is 4.5:1 or better on both new values when the last column says pass.");
w();
tbl(["Ink", "Hex", "On page, before", "On page, after", "On raised, before", "On raised, after", "Rule", "Result"],
  lightChange.map(([n, hex, a, b, c, d]) => {
    const need = /controlLine|line/.test(n) ? 3 : 4.5;
    return [n, `\`${hex}\``, f(a), f(b), f(c), f(d), `${need}:1`, pf(b >= need && d >= need)];
  }));

w("## 3. The suite");
w();
w("Schemes, by their names in `expo/constants/theme.ts`: `palettes.light`, `palettes.dark`, `orDim` (the OR tab's");
w("darkened-room scheme) and `increasedContrast(p)` (computed from each of the other three; the function is ported");
w("line for line). Glove mode is not a colour scheme: it is a size setting (`metrics.gloveTarget`, 64 pt), so it has");
w("no palette to measure. Light and dark carry the proposed values above; OR-dim is as it is today.");
w();
w("Counted: text inks on page, surface, raised, floating and chrome, and each tone ink on its own fill (4.5:1);");
w("`onHero` and `heroMuted` on `hero` (4.5:1); the label on each filled accent (4.5:1); `controlLine` on every surface");
w("and tone fill (3:1); a hero numeral in `text` and in `onHero` (3:1); the flow tube's marks and the filled accent as");
w("a shape (3:1). Not counted: body inks on `hero` and `onHero` on the body surfaces (the theme never puts them");
w("there: 3.1 gives the panel `onHero` text only), shown as n/a; the separator and the steps between surfaces");
w("(decorative).");
w();
let counted = 0;
for (const m of matrices) {
  const p = m.p;
  w(`### ${m.name}`);
  w();
  w(`Grounds: ${m.cols.map(([n, g]) => `${n} \`${g}\``).join(", ")}, hero \`${p.hero}\`.`);
  w();
  tbl(["Text ink", "Hex", ...m.cols.map(([n]) => n), "own fill", "hero"], m.rows.map((r) => [r[0], `\`${r[1]}\``, ...r.slice(2)]));
  tbl(["Pair", "Ink", "Ground", "Ratio (rule 4.5)"], m.pairs.map(([n, a, b, c]) => [n, `\`${a}\``, `\`${b}\``, c]));
  w(`Control line \`${p.controlLine}\` (rule 3:1): ${m.line.map(([n, , c]) => `${n} ${c}`).join(", ")}.`);
  w();
  w(`Hero numeral (rule 3:1): ${m.large.map(([n, , gn, , c]) => `${n} on ${gn} ${c}`).join(", ")}.`);
  w();
  w(`Marks (rule 3:1): ${m.marks.map(([n, , , c]) => `${n} ${c}`).join("; ")}.`);
  w();
  w(`Separator \`${p.separator}\` (decorative, not counted): ${m.sep.map(([n, , c]) => `${n} ${c}`).join(", ")}.`);
  w();
  counted += m.rows.flat().filter((c) => /^\d+\.\d\d( FAIL)?$/.test(c)).length + m.pairs.length + m.line.length + m.large.length + m.marks.length;
}

w("## 4. Failures");
w();
w(`Pairs measured and counted: ${counted}. Failures: **${failures.length}**.`);
w();
if (failures.length)
  tbl(["Scheme", "Kind", "Ink", "Ground", "Ratio", "Rule", "Nearest value that passes (same hue and chroma)"],
    failures.map((x) => [x.scheme, x.kind, `${x.ink} \`${x.inkHex}\``, `${x.ground} \`${x.groundHex}\``, f(x.ratio), `${x.need}:1`,
      x.fix ? `\`${x.fix.hex}\` (L ${x.fix.dL > 0 ? "+" : ""}${f(x.fix.dL, 3)}, gives ${f(x.fix.worst)})` : "none found"]));
else w("None.");
w();
w("### The 7:1 rule of the increased-contrast scheme");
w();
w("`tests/increased-contrast.test.ts` and `tests/roles.test.ts` hold every increased-contrast ink to 7:1 on page,");
w("surface, raised, chrome and the tone fills. `floating` is a new ground that `increasedContrast()` does not know.");
w(`With the function as it is, text pairs under 7:1 (all are above 4.5:1, so none is in the count above): ${sevenMisses.length}.`);
w();
if (sevenMisses.length) tbl(["Scheme", "Ink", "Ground", "Ratio"], sevenMisses.map((x) => [x.scheme, `${x.ink} \`${x.inkHex}\``, `${x.ground} \`${x.groundHex}\``, f(x.ratio)]));
w(`With \`floating\` added to the function's list of grounds: ${sevenAfter.length} under 7:1.${sevenAfter.length ? " " + sevenAfter.join("; ") : ""}`);
w();
w("Increased-contrast inks that change value (the function recomputes them from the grounds):");
w();
const changed = incDiff.filter(([, , a, b, c]) => a !== b || b !== c);
if (changed.length) tbl(["Scheme", "Ink", "Today", "New grounds", "New grounds with floating"], changed.map(([k, n, a, b, c]) => [k, n, `\`${a}\``, `\`${b}\``, `\`${c}\``]));
else w("None.");
w();

w("## 5. Notes that are not failures");
w();
w("Tone fills against the new grounds (a chip or notice fill with no border; under about 1.1:1 the shape is hard to");
w("see on that ground):");
w();
tbl(["Scheme", "Tone", "Fill", "on page", "on surface", "on raised", "on floating"], fillNotes.map(([s, k, h, r]) => [s, k, `\`${h}\``, ...r.map(([, x]) => f(x))]));
w("Today's outline token `line` against the grounds (it is what Field, Check and Chip draw now):");
w();
tbl(["Scheme", "line", "page", "surface", "raised", "floating", "chrome"], lineNotes.map(([s, h, r]) => [s, `\`${h}\``, ...r.map(([, x]) => f(x))]));
w(`Dark \`hero\` \`${darkOld.hero}\` (OKLCH ${lch(darkOld.hero)}) and dark \`chrome\` \`${darkOld.chrome}\` (OKLCH ${lch(darkOld.chrome)}) were left as they are; the plan`);
w(`does not name them. Hero against the new dark grounds: ${surfaces(dark).slice(0, 4).map(([n, g]) => `${n} ${f(ratio(dark.hero, g))}`).join(", ")}.`);
w();
w("## 6. Questions for the lead (each with the default used here)");
w();
const questions = [
  `Light \`floating\`: the plan gives the dark value only. Used \`${light.floating}\` (the surface colour; a light sheet is lifted by its shadow). Default: keep.`,
  `Tokens in the other schemes are derived, not planned: OR-dim \`floating\` = its \`raised\` \`${orDim.floating}\`, \`separator\` = its \`line\` \`${orDim.separator}\`, \`controlLine\` \`${orDim.controlLine}\` (the lowest L at its muted ink's hue and chroma that gives 3:1 on every OR-dim ground, lowest ${f(clMin(orDim))}); increased contrast takes its \`line\` (the standard muted ink) for both, which is what 3.2 means by "the 1-pt line returns". Default: as listed.`,
  `\`increasedContrast()\` does not know \`floating\`. As coded, ${sevenMisses.filter((x) => x.ground === "floating").length} dark inks are ${rng(sevenMisses.filter((x) => x.ground === "floating").map((x) => x.ratio))}:1 on dark floating \`${dark.floating}\`: above 4.5:1, under the 7:1 the repository's own tests ask of that scheme on the grounds they list. Proposed: add \`p.floating\` to the function's grounds; four dark inks change (table in section 4). The two existing test files keep passing either way; a new assertion for floating would be a new pin.`,
  `Light increased-contrast inks all get slightly darker because \`raised\` is darker (ten values, section 4). They are computed, not stored, so this needs no edit, but any screenshot baseline of that scheme moves.`,
  `Dark \`hero\` \`${darkOld.hero}\` and \`chrome\` \`${darkOld.chrome}\` are off the new ramp (chroma 0.049 and 0.042 against 0.02) and the plan does not name them. Hero is ${f(ratio(dark.hero, dark.raised))}:1 against dark raised and ${f(ratio(dark.hero, dark.floating))}:1 against floating, so a borderless panel is only distinct on the page (${f(ratio(dark.hero, dark.bg))}:1) and the surface (${f(ratio(dark.hero, dark.surface))}:1). Default: left unchanged.`,
  `Tone fills were not re-tuned. With no hairline, dark rose, purple and slate fills are 1.00 to 1.02:1 on dark raised, and every light fill is 1.01 to 1.03:1 on the light page (table in section 5). Default: no change here; a filled chip keeps its tone \`line\` or sits on \`surface\` only.`,
  `Today's \`line\` is under 3:1 as a control outline in every scheme (light 1.25 to 1.54, dark 1.49 to 2.48, OR-dim 1.54 to 1.78). That is the state before this work, not a regression; Field, Check and Chip reach 3:1 only when they move to \`controlLine\`.`,
  `Separator lightness (light L ${f(SEP.light)}, dark L ${f(SEP.dark)}) is this unit's choice at the ramp's hue and chroma; the plan fixes no value. Light \`${light.separator}\` is one step from today's \`line\` \`${palettes.light.line}\`; reusing \`line\` there would save a token.`,
  `In increased-contrast OR-dim, \`heroMuted\` \`${orDim.heroMuted}\` on \`hero\` is ${f(ratio(orDim.heroMuted, orDim.hero))}:1: above 4.5:1, under 7:1. \`increasedContrast()\` does not raise \`heroMuted\` or \`onHero\`; this is today's behaviour and no test covers it. Default: left; worth a ledger row.`,
  `8-bit rounding: the ramp's hexes read back as L ${["bg", "surface", "raised", "floating"].map((k) => f(hexToOklch(dark[k])[0], 3)).join(", ")} and hue 258 to 262. No nearer hex exists; the table gives the hexes as the values of record.`,
];
questions.forEach((q, i) => w(`${i + 1}. ${q}`));
w();
fs.writeFileSync(path.join(outDir, "TABLE.md"), out.join("\n"));
fs.writeFileSync(path.join(outDir, "questions.json"), JSON.stringify(questions, null, 2));

const tokens = [];
for (const [sn, p] of schemes)
  for (const k of ["bg", "surface", "raised", "floating", "separator", "controlLine", "accentFill", "onAccentFill"])
    tokens.push({ name: k, scheme: sn, hex: p[k], oklch: lch(p[k]) });
fs.writeFileSync(path.join(outDir, "result.json"), JSON.stringify({ counted, failures, sevenMisses, sevenAfter, incChanged: changed, tokens }, null, 2));
log(`\n== Result: ${counted} pairs counted, ${failures.length} failures; ${sevenMisses.length} increased-contrast pairs under 7:1 as coded, ${sevenAfter.length} with floating as a ground ==`);
log(`Wrote ${path.join(outDir, "TABLE.md")} and result.json`);
