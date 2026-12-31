/**
 * C1.2 (T-C1.2, ops/design/FLOWLINE-2.md §1; settles S-829): the surface model.
 *
 * A container is a fill; a control may have a line; never both on one element. The 1 pt container line returns only
 * in increased contrast and OR-dim, through the palette's containerEdge. This file holds:
 *   (a) the token table by exact hex, in six palettes (light, dark, OR-dim and increased contrast of each);
 *   (b) the count of containers that draw a border and a fill outside those two schemes: 0;
 *   (c) the count of glyph fold markers in components/ui: 0;
 *   (d) the six points of ledger S-829, one decision and one assertion each.
 * Source reads and palette arithmetic only; no data.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileText, ROOT } from "./helpers/source";
import { contrastRatio, increasedContrast, orDim, palettes, type Palette } from "../constants/theme";

const BASE: [string, Palette][] = [
  ["light", palettes.light],
  ["dark", palettes.dark],
  ["orDim", orDim],
];
const SIX: [string, Palette][] = BASE.flatMap(([name, p]) => [
  [name, p],
  [`increased ${name}`, increasedContrast(p)],
]);
const fills = (p: Palette) => Object.values(p.tones).map((t) => t.fill);
const lowest = (inks: string[], grounds: string[]) =>
  Math.min(...inks.flatMap((i) => grounds.map((g) => contrastRatio(i, g))));
const flat = (s: string) => s.replace(/\s+/g, " ");

// ---------- (a) the token table ----------

test("C1.2: the surface tokens are FLOWLINE-2's table, hex by hex, in six palettes", () => {
  const row = (p: Palette) => [p.bg, p.surface, p.raised, p.floating, p.separator, p.controlLine, p.accentFill, p.onAccentFill, p.containerEdge, p.secondaryFill, p.thumb];
  const table = Object.fromEntries(SIX.map(([name, p]) => [name, row(p)]));
  assert.deepEqual(table, {
    light: ["#EEF1F6", "#FFFFFF", "#E2E8F1", "#FFFFFF", "#CAD1DF", "#7D8390", "#006D66", "#FFFFFF", 0, "#C6E5DE", "#FFFFFF"],
    "increased light": ["#EEF1F6", "#FFFFFF", "#E2E8F1", "#FFFFFF", "#526078", "#526078", "#005550", "#FFFFFF", 1, "#E2F4F0", "#FFFFFF"],
    dark: ["#0D121B", "#1C222B", "#282E38", "#353B45", "#424853", "#808693", "#3CC4AE", "#04211E", 0, "#1E4648", "#424853"],
    "increased dark": ["#0D121B", "#1C222B", "#282E38", "#353B45", "#AFBFD7", "#AFBFD7", "#3CC4AE", "#04211E", 1, "#193A3C", "#424853"],
    orDim: ["#050607", "#0E1012", "#16191C", "#16191C", "#3A3A36", "#6F6454", "#5DB8A8", "#04110F", 1, "#16191C", "#3A3A36"],
    // C2.2 (round 3 read), table procedure: the thumb was #3A3A36, on which the chosen word was 6.32:1, not 7:1.
    "increased orDim": ["#050607", "#0E1012", "#16191C", "#16191C", "#9A8F7E", "#9A8F7E", "#5DB8A8", "#04110F", 1, "#16191C", "#333330"],
  });
  // What the new ramp leaves alone in dark: the hero and every ink and tone.
  // C2.5 (S-853), table procedure: the line was "#435570" and the chrome "#152034", navy beside the neutral ramp. They are on
  // the ramp's hue and chroma now (the test below).
  assert.deepEqual(
    [palettes.dark.line, palettes.dark.chrome, palettes.dark.hero, palettes.dark.text, palettes.dark.muted, palettes.dark.accent, palettes.dark.onAccent],
    ["#4F5661", "#161B24", "#183B4B", "#F1F5FF", "#AFBFD7", "#77DFCB", "#092B29"],
  );
  // Light: the filled primary is the accent itself (scripts/review-pack.js counts primaries by rgb(0, 109, 102)).
  assert.equal(palettes.light.accentFill, palettes.light.accent);
  assert.equal(palettes.light.onAccentFill, palettes.light.onAccent);
});

test("C1.2: in dark, lighter means nearer; every layer is a step up from the one below", () => {
  const lum = (hex: string) => contrastRatio(hex, "#000000");
  const d = palettes.dark;
  assert.ok(lum(d.bg) < lum(d.surface) && lum(d.surface) < lum(d.raised) && lum(d.raised) < lum(d.floating));
  for (const [below, above] of [[d.bg, d.surface], [d.surface, d.raised], [d.raised, d.floating]])
    assert.ok(contrastRatio(below, above) >= 1.15, `${below} to ${above}: ${contrastRatio(below, above).toFixed(2)}`);
  // The dark page is the colour of app.json's dark splash (set in unit C1.0).
  assert.equal(d.bg, "#0D121B");
});

/** OKLCH of a hex (Ottosson's OKLab): lightness 0 to 1, chroma, hue in degrees. */
function oklch(hex: string): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, bb), ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360];
}

test("C2.5 (S-853): the dark bars and line are on the neutral ramp; a bar is neither the page nor a card", () => {
  const d = palettes.dark;
  // The ramp is hue 262, chroma 0.02 (FLOWLINE-2 §1); a hex rounds to within 4 degrees and 0.003 of it.
  const neutral = (hex: string) => {
    const [, c, h] = oklch(hex);
    return Math.abs(c - 0.02) <= 0.003 && Math.abs(h - 262) <= 4;
  };
  for (const [name, hex] of Object.entries({ bg: d.bg, surface: d.surface, raised: d.raised, floating: d.floating, separator: d.separator, chrome: d.chrome, line: d.line }))
    assert.ok(neutral(hex), `${name} ${hex}: ${oklch(hex).map((v) => v.toFixed(3)).join(" ")}`);
  // What they were is not on it.
  for (const navy of ["#152034", "#435570"]) assert.equal(neutral(navy), false, navy);
  // Lighter than the page, darker than a card, and as far from the one as from the other (it was 1.15 and 1.02).
  const step = (ground: string) => contrastRatio(d.chrome, ground);
  assert.ok(contrastRatio(d.bg, "#000000") < contrastRatio(d.chrome, "#000000") && contrastRatio(d.chrome, "#000000") < contrastRatio(d.surface, "#000000"));
  assert.ok(step(d.bg) >= 1.07 && step(d.surface) >= 1.07, `page ${step(d.bg).toFixed(3)}, card ${step(d.surface).toFixed(3)}`);
  // The line is as plain as it was, or plainer, on every ground it is drawn on; on the bar, against the bar as it was too.
  const was = "#435570";
  for (const g of [d.bg, d.surface, d.raised, d.floating, d.thumb, d.secondaryFill, d.hero, ...fills(d)])
    assert.ok(contrastRatio(d.line, g) >= contrastRatio(was, g), `line on ${g}: ${contrastRatio(d.line, g).toFixed(2)}, was ${contrastRatio(was, g).toFixed(2)}`);
  assert.ok(contrastRatio(d.line, d.chrome) >= contrastRatio(was, "#152034"));
  // The palettes made from dark: increased contrast keeps the bars and takes its own line; OR-dim has its own of both.
  assert.deepEqual([increasedContrast(d).chrome, increasedContrast(d).line], [d.chrome, d.muted]);
  assert.deepEqual([orDim.chrome, orDim.line], ["#0E1012", "#3A3A36"]);
});

test("C1.2: the new tokens pass the contrast suite in six palettes", () => {
  for (const [name, p] of SIX) {
    const increased = name.startsWith("increased");
    // The filled primary's label on its fill: 4.5:1, and 7:1 with increased contrast.
    const label = contrastRatio(p.onAccentFill, p.accentFill);
    assert.ok(label >= (increased ? 7 : 4.5), `${name}: onAccentFill on accentFill ${label.toFixed(2)}`);
    // The filled primary as a shape on every layer it can sit on: 3:1 (WCAG 1.4.11).
    const shape = lowest([p.accentFill], [p.bg, p.surface, p.raised, p.floating, p.chrome]);
    assert.ok(shape >= 3, `${name}: accentFill as a shape ${shape.toFixed(2)}`);
    // Text inks on the new top layer.
    const inks = [p.text, p.muted, p.accent, p.danger, p.warning, ...Object.values(p.tones).map((t) => t.ink)];
    const onFloating = lowest(inks, [p.floating]);
    assert.ok(onFloating >= 4.5, `${name}: a text ink on floating ${onFloating.toFixed(2)}`);
  }
  // The two light changes keep every text ink at 5.04:1 or better (FLOWLINE-2 §1.2).
  const l = palettes.light;
  const light = lowest([l.text, l.muted, l.accent, l.danger, l.warning, ...Object.values(l.tones).map((t) => t.ink)], [l.bg, l.raised]);
  assert.ok(light >= 5.03 && light < 5.05, `light lowest on page and raised: ${light.toFixed(2)}`);
});

// ---------- (b) a container with both a border and a fill ----------

const SOURCE = /\.tsx?$/;
function under(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? under(`${dir}/${e.name}`) : SOURCE.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
}
/** The 2.0 app's own drawing code: every route but the v1.0.0 screens (D-12), the components and the features. */
const DRAWN = () => [...under("app"), ...under("components"), ...under("features")].filter((f) => !f.startsWith("app/appstore/"));
/** A container's corner: the card radius, by number, by token or through the kit's card style. */
const CONTAINER_RADIUS = /borderRadius: 22\b|radius\.card\b|\b(s|kit)\.card\b/;
/** A border width that draws no line in light and dark: none, or the palette's edge. */
// C1.3 (T-C1.3), table procedure: was /^(0|t\.containerEdge|plain \? 0 : t\.containerEdge)$/. A plain Tile draws the
// palette's edge too, so no container writes a width that is 0 in increased contrast and OR-dim.
const NO_LINE = /^(0|t\.containerEdge)$/;
/** A side's width that is allowed, by file and exact text, each with its reason. */
// C1.4 (T-C1.4), table procedure: the list held one entry, `"components/ui/Card.tsx": "borderLeftWidth: tone ? 4 :
// t.containerEdge,"`. A toned Card's 4 pt bar is now a strip clipped to the card (ToneBar), not a border, so no side's
// width is allowed anywhere: the count below is 0 with an empty list, and the Card's old line is counted again (the
// "C1.4" test below).
const ALLOWED: Record<string, string> = {};
/** Every border width within 9 lines of a container corner and a fill, as "file:line: text". */
function borderedContainers(files: string[], read: (f: string) => string = fileText): string[] {
  const out: string[] = [];
  for (const f of files) {
    const lines = read(f).split("\n");
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line)) return;
      // Every width on the line, not only the first: a side's width can follow the palette's edge on one line.
      for (const m of line.matchAll(/\bborder(Left|Right|Top|Bottom|Start|End)?Width:\s*([^,}]+(?:\?[^,}]+:[^,}]+)?)/g)) {
        if (NO_LINE.test(m[2].trim())) continue;
        if (ALLOWED[f] === line.trim()) continue;
        const near = lines.slice(Math.max(0, i - 9), i + 10).join("\n");
        if (CONTAINER_RADIUS.test(near) && /backgroundColor:/.test(near)) out.push(`${f}:${i + 1}: ${line.trim()}`);
      }
    });
  }
  return out;
}

test("C1.2: a container with both a border and a fill outside increased contrast and OR-dim: 0", () => {
  assert.deepEqual(borderedContainers(DRAWN()), []);
  // The kit's card style holds no width of its own, and the six containers draw the palette's edge.
  assert.doesNotMatch(fileText("components/ui/styles.ts").split("  button:")[0], /borderWidth/);
  const edge = (file: string, text: string) => assert.ok(flat(fileText(file)).includes(text), `${file}: ${text}`);
  // C1.3 (T-C1.3), table procedure: Card's edge was `borderColor: tone ? t.tones[tone].line : t.line,`, Tile's was
  // `borderWidth: plain ? 0 : t.containerEdge, borderColor: c.line,` and the boxed row's `borderColor: t.tones[tone].line,`.
  // The returned line is the palette's line on every container; a toned Card keeps only its 4 pt bar in the tone's line.
  // C1.4 (T-C1.4), table procedure: Card's edge was `borderColor: t.line, borderLeftColor: tone ? t.tones[tone].line :
  // t.line, borderWidth: t.containerEdge, borderLeftWidth: tone ? 4 : t.containerEdge,`. The card draws the palette's edge
  // on all four sides and no side of its own; the tone's bar is the ToneBar strip.
  // C2.3 (S-860 item 14), table procedure: the text held the words of a comment on the 4 pt bar. It is the code alone now, with
  // the line that says which tones draw a bar: not slate, off a crisis route.
  assert.match(
    flat(fileText("components/ui/Card.tsx").replace(/^\s*\/\/.*$/gm, "")),
    /const bar = tone && \(tone !== "slate" \|\| crisis\) \? tone : undefined;.*?\{ backgroundColor: t\.surface, borderColor: t\.line, borderWidth: t\.containerEdge, \}, bar \? \{ paddingLeft:/,
  );
  assert.doesNotMatch(fileText("components/ui/Card.tsx").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n"), /border(Left|Right|Top|Bottom|Start|End)(Width|Color)/);
  edge("components/flow/CaseCard.tsx", "...(grouped ? null : { borderWidth: t.containerEdge, borderColor: t.line }),");
  edge("components/ui/clinical.tsx", "borderWidth: t.containerEdge, borderColor: t.line, backgroundColor: t.surface, minHeight: plain ? 44 : 153,");
  edge("components/ui/Appear.tsx", "borderWidth: t.containerEdge, borderColor: t.line, backgroundColor: nested ? t.raised : t.surface,");
  // Panel: the same edge on its outer box, so the line returns on it too in increased contrast and OR-dim.
  edge("components/ui/clinical.tsx", 'backgroundColor: t.surface, overflow: "hidden", borderWidth: t.containerEdge, borderColor: t.line, }}');
  // C1.4 (S-854), table procedure: the boxed row's ground was `backgroundColor: pressed ? t.tones[tone].fill : t.surface,`.
  // Inside a Card or a Panel it is `raised` (the "S-854" test below); its edge is unchanged.
  edge("features/Discovery.tsx", ": { borderWidth: t.containerEdge, borderColor: t.line, backgroundColor: nested ? t.raised : t.surface,");
  edge("app/(tabs)/today/index.tsx", "borderWidth: t.containerEdge, borderColor: t.line, backgroundColor: t.surface,");
  edge("features/FilingReminder.tsx", "backgroundColor: t.surface, borderWidth: t.containerEdge, borderColor: t.line, }}");
  // The kit Accordion's header is a container on the button style (radius from s.button, so the count above does not
  // see it): every width it draws is the palette's edge. Its quiet disclosure row draws none.
  const appear = flat(fileText("components/ui/Appear.tsx"));
  const accordion = appear.slice(appear.indexOf("export function Accordion"), appear.indexOf("export function AsyncButton"));
  assert.deepEqual([...accordion.matchAll(/border\w*Width: ([^,}]+)/g)].map((m) => m[1].trim()), ["t.containerEdge"]);
  // The dark toast is the top layer: the floating fill, and a line only with the palette's edge.
  // C3.7 (T-C3.7), table procedure: was Toast.tsx; the top layer is one kit part, and no other file draws its ground (tests/floating-c37.test.ts).
  edge("components/ui/FloatingSurface.tsx", "backgroundColor: t.floating, borderWidth: t.containerEdge, borderColor: t.line, ...(t.dark ? null : { boxShadow: FLOATING_SHADOW }),");
  // The edge is 0 in light and dark and 1 where the line returns.
  assert.deepEqual(SIX.map(([, p]) => p.containerEdge), [0, 1, 0, 1, 1, 1]);
});

test("C1.2: the count finds a bordered container, and leaves a control's line and a width of 0 alone", () => {
  const made: Record<string, string> = {
    // The six shapes this unit removed, as they were written.
    "card.ts": "card: {\n  padding: 16,\n  borderRadius: metrics.radius.card,\n  borderWidth: 1,\n},\nx: { backgroundColor: t.surface }",
    "caseCard.tsx": "borderRadius: 22,\n...(grouped ? null : { borderWidth: 1, borderColor: t.line }),\nbackgroundColor: t.surface,",
    "tile.tsx": "borderRadius: 22,\ngap: 8,\nborderWidth: plain ? 0 : 1,\nborderColor: c.line,\nbackgroundColor: pressed ? c.fill : t.surface,",
    "row.tsx": "borderWidth: 1,\nborderLeftWidth: 4,\nborderColor: t.tones[tone].line,\nbackgroundColor: t.surface,\nborderRadius: 22,",
    "bar.tsx": "style={[s.card, { backgroundColor: t.surface, borderLeftWidth: tone ? 4 : 1 }]}",
    // One line holding the palette's edge and then a side's width (the shape of Card's leading bar, written inline).
    "inline.tsx": "<View style={{ borderRadius: 22, borderWidth: t.containerEdge, borderLeftWidth: 4, backgroundColor: t.surface }} />",
    // Not containers: a control's line (radius 12 or a capsule), a width of 0, the palette's edge, a comment.
    "field.tsx": "borderRadius: 12,\nborderWidth: focused ? 2 : 1,\nbackgroundColor: t.surface,",
    "chip.tsx": "borderRadius: 999,\nborderWidth: 1,\nbackgroundColor: t.surface,",
    "review.tsx": "<View style={[kit.card, { backgroundColor: t.surface, borderWidth: 0 }]}>",
    "edge.tsx": "borderRadius: 22,\nborderWidth: t.containerEdge,\nbackgroundColor: t.surface,",
    "note.tsx": "borderRadius: 22,\n// borderWidth: 1 was here\nbackgroundColor: t.surface,",
  };
  const found = borderedContainers(Object.keys(made), (f) => made[f]).map((line) => line.split(":")[0]);
  assert.deepEqual([...new Set(found)], ["card.ts", "caseCard.tsx", "tile.tsx", "row.tsx", "bar.tsx", "inline.tsx"]);
  assert.equal(found.filter((f) => f === "row.tsx").length, 2, "the line and the leading bar are both counted");
  assert.equal(found.filter((f) => f === "inline.tsx").length, 1, "the side's width after the edge is counted, the edge is not");
});

/** Every colour written within 3 lines of a palette edge, as "file:line = colour"; a side's own colour is not the edge's. */
function edgeColours(files: string[], read: (f: string) => string = fileText): string[] {
  const out: string[] = [];
  for (const f of files) {
    const lines = read(f).split("\n");
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*)/.test(line) || !/\bborderWidth:\s*t\.containerEdge\b/.test(line)) return;
      const near = lines.slice(Math.max(0, i - 3), i + 4).filter((l) => !/^\s*(\/\/|\*)/.test(l)).join("\n");
      for (const m of near.matchAll(/\bborderColor:\s*([^,}\n]+(?:\?[^,}\n]+:[^,}\n]+)?)/g)) out.push(`${f}:${i + 1} = ${m[1].trim()}`);
    });
  }
  return out;
}

test("C1.3: no container edge reads a tone line; the line that returns is the palette's line", () => {
  const colours = edgeColours(DRAWN());
  // Card, CaseCard, Tile, Panel, the Accordion header, the boxed row, Today's pill, the filing strip, the dark toast.
  assert.ok(colours.length >= 9, `edges read: ${colours.length}`);
  assert.deepEqual(colours.filter((c) => !c.endsWith(" = t.line")), []);
  // No width in these files is the palette's edge without a colour beside it.
  const widths = DRAWN().flatMap((f) => fileText(f).split("\n").filter((l) => !/^\s*(\/\/|\*)/.test(l) && /\bborderWidth:\s*t\.containerEdge\b/.test(l)));
  assert.equal(colours.length, widths.length, "one colour per edge");
  // The check finds the three edges this unit changed, as they were written.
  const made: Record<string, string> = {
    "card.tsx": "borderColor: tone ? t.tones[tone].line : t.line,\nborderWidth: t.containerEdge,",
    "tile.tsx": "borderWidth: plain ? 0 : t.containerEdge,\nborderColor: c.line,",
    "tileNow.tsx": "borderWidth: t.containerEdge,\nborderColor: c.line,",
    "row.tsx": "borderWidth: t.containerEdge,\nborderColor: t.tones[tone].line,",
    "fine.tsx": "borderColor: t.line,\nborderLeftColor: tone ? t.tones[tone].line : t.line,\nborderWidth: t.containerEdge,",
  };
  const bad = edgeColours(Object.keys(made), (f) => made[f]).filter((c) => !c.endsWith(" = t.line")).map((c) => c.split(":")[0]);
  assert.deepEqual(bad, ["card.tsx", "tileNow.tsx", "row.tsx"]);
  // In the two increased base schemes the palette's line is the muted ink: 3:1 or better on the page and the surface.
  for (const base of [palettes.light, palettes.dark]) {
    const p = increasedContrast(base);
    assert.ok(lowest([p.line], [p.bg, p.surface]) >= 3, `${p.line}`);
    // A tone's line is not: the reason the edge may not read one.
    assert.ok(Math.min(...Object.values(p.tones).map((x) => contrastRatio(x.line, p.surface))) < 3);
  }
});

// ---------- C1.4: the two points C1.2's review left (ledger S-854 and the native check) ----------

test("S-854: a boxed row inside a Card or a Panel is a step up: raised, the nested radius, and pressed as a card is", () => {
  const discovery = flat(fileText("features/Discovery.tsx"));
  const row = discovery.slice(discovery.indexOf("export function EntryRow("), discovery.indexOf("export function RelatedRow("));
  // The row reads the context Card and Panel provide; no call site passes anything.
  assert.ok(row.includes("const nested = useContext(OnSurface);"));
  // C3.2 (T-C3.2), table procedure (program §4.4): was `pressed ? t.tones[tone].fill : nested ? …`; a boxed row
  // dims and shrinks 3% as every card does, and its ground stays its own.
  assert.ok(row.includes("scale={!flat} highlight={flat ? bleed : undefined}"));
  assert.ok(row.includes("backgroundColor: nested ? t.raised : t.surface, borderRadius: nested ? nestedRadius(16) : radius.card,"));
  assert.match(fileText("features/Discovery.tsx"), /import \{ OnSurface \} from "\.\.\/components\/ui\/Card";/);
  // Both containers provide it around what they hold.
  assert.ok(flat(fileText("components/ui/Card.tsx")).includes("<OnSurface.Provider value>"));
  assert.ok(flat(fileText("components/ui/clinical.tsx")).includes("const body = <OnSurface.Provider value>{children}</OnSurface.Provider>;"));
  // The two places the row is boxed inside a Panel: neither passes `flat`, so both take the nested ground.
  assert.ok(flat(fileText("app/(tabs)/or/index.tsx")).includes("if (entry) return <EntryRow key={entry.id} entry={entry} />;"));
  assert.ok(flat(fileText("app/library/[id].tsx")).includes("<EntryRow entry={block} />"));
  // The step is visible in every base scheme: raised against the surface under it (1.0 before: surface on surface).
  // Light and dark draw no line, so the fill alone carries it; OR-dim (1.08) draws the palette's edge around the row.
  assert.deepEqual(BASE.map(([, p]) => Number(contrastRatio(p.raised, p.surface).toFixed(2))), [1.23, 1.17, 1.08]);
  assert.deepEqual(BASE.map(([, p]) => p.containerEdge), [0, 0, 1]);
  // The nested corner is the Accordion header's: 22 less the container's 16 pt inset, snapped to 8.
  assert.ok(flat(fileText("components/ui/Appear.tsx")).includes("borderRadius: nested ? nestedRadius(16) : radius.card,"));
});

test("C1.4: a toned Card's leading bar is a straight strip clipped to the card's corner, and the content's inset is the same", () => {
  const card = flat(fileText("components/ui/Card.tsx"));
  // No border draws the bar (a 4 pt left border on a radius-22 corner tapered to a crescent).
  assert.deepEqual(borderedContainers(["components/ui/Card.tsx"]), []);
  // The line the card wrote before is counted now that nothing allows it.
  assert.equal(borderedContainers(["old.tsx"], () => "style={[s.card, {\n  backgroundColor: t.surface,\n  borderWidth: t.containerEdge,\n  borderLeftWidth: tone ? 4 : t.containerEdge,\n}]}").length, 1);
  // The strip: inside a box of the card's inner corner that clips it; 4 pt from the card's outer edge.
  const bar = card.slice(card.indexOf("function ToneBar("), card.indexOf("export function CautionGlyph"));
  assert.ok(card.includes("const TONE_BAR = 4;"));
  assert.ok(bar.includes('position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: radius.card - edge, borderCurve: "continuous", overflow: "hidden",'));
  assert.ok(bar.includes('<View style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: TONE_BAR - edge, backgroundColor: color }} />'));
  assert.ok(bar.includes('pointerEvents="none"') && bar.includes("accessible={false}"));
  // The card itself does not clip, so nothing it holds is cut.
  const own = card.slice(card.indexOf("export function Card("), card.indexOf("const TONE_BAR"));
  assert.doesNotMatch(own, /overflow/);
  // The inset: edge + padding = 20 pt (12 at accessibility sizes), what the 4 pt border and the 16 (8) pt padding gave.
  // C2.3 (T-C2.3), table procedure: was `tone ?`; a card that draws no bar (slate) keeps no room for one.
  assert.ok(own.includes("bar ? { paddingLeft: (fontScale >= AX1 ? 8 : 16) + TONE_BAR - t.containerEdge } : null,"));
  for (const e of [0, 1]) for (const pad of [16, 8]) assert.equal(e + (pad + 4 - e), 4 + pad);
});

// ---------- (c) glyph fold markers ----------

test("C1.2: glyph fold markers in components/ui: 0; the Accordion draws its title and a chevron that turns", () => {
  const sign = /\{open \? "[−–-]" : "\+"\}|\{open \? "\+" : "[−–-]"\}|"(☑|☐)"|direction > 0 \? "\+" : "−"|open \? "▾" : "▸"|open \? "▼" : "▶"/;
  const kit = under("components/ui");
  assert.ok(kit.length >= 30, `kit files read: ${kit.length}`);
  assert.deepEqual(kit.filter((f) => sign.test(fileText(f))), []);
  assert.match('{open ? "−" : "+"} {title}', sign, "the pattern finds the sign the Accordion drew");
  const appear = flat(fileText("components/ui/Appear.tsx"));
  const accordion = appear.slice(appear.indexOf("export function Accordion"), appear.indexOf("export function AsyncButton"));
  // C2.R (S-863 item 17), table procedure: was `<Txt bold>{title}</Txt>`; the title alone, capped from AX1 up.
  assert.ok(accordion.includes("const label = <Txt bold maxScale={cap}>{title}</Txt>;"), "the title alone");
  assert.ok(accordion.includes("<FoldChevron open={open} color={t.tones[tone].ink} scale={fontScale} />"), "a trailing chevron in the tone's ink");
  // The chevron turns on React Native's own Animated over expandMs; with Reduce Motion, and inside a StaticScope
  // (design rule 12), it is drawn already turned and nothing animated is mounted there.
  const chevron = appear.slice(appear.indexOf("function FoldChevron"), appear.indexOf("export function Accordion"));
  assert.match(chevron, /if \(reduced \|\| still\) \{ turn\.setValue\(open \? 1 : 0\); return; \}/);
  assert.match(chevron, /duration: metrics\.motion\.expandMs,/);
  assert.match(chevron, /outputRange: \["0deg", "180deg"\]/);
  assert.match(chevron, /if \(still\) return \( <View accessible=\{false\} style=\{\{ transform: \[\{ rotate: open \? "180deg" : "0deg" \}\] \}\}>/);
  assert.doesNotMatch(fileText("components/ui/Appear.tsx"), /react-native-reanimated|components\/motion/);
});

// ---------- (d) S-829, six points ----------

test("S-829 (1): floating is a ground of increased contrast; every increased ink is 7:1 on it too", () => {
  for (const [name, base] of BASE) {
    const p = increasedContrast(base);
    const inks = [p.text, p.muted, p.accent, p.danger, p.warning, ...Object.values(p.tones).map((t) => t.ink)];
    const low = lowest(inks, [p.bg, p.surface, p.raised, p.floating, p.chrome, ...fills(p)]);
    assert.ok(low >= 7, `increased ${name}: ${low.toFixed(2)}`);
  }
  // The four dark inks that moved when floating became a ground, and the light ones that moved with the darker raised.
  const d = increasedContrast(palettes.dark);
  assert.deepEqual([d.danger, d.tones.blue.ink, d.tones.purple.ink, d.tones.rose.ink], ["#FFBAC6", "#B3CDFF", "#DDC0FF", "#FFBAC7"]);
  const l = increasedContrast(palettes.light);
  assert.deepEqual(
    [l.accent, l.danger, l.warning, l.tones.blue.ink, l.tones.purple.ink, l.tones.green.ink, l.tones.slate.ink],
    ["#005550", "#8E2136", "#6B4200", "#214895", "#623788", "#27542C", "#404B5D"],
  );
  // Without floating among the grounds a dark ink falls under 7:1 on it: the base danger is one.
  assert.ok(contrastRatio(palettes.dark.danger, palettes.dark.floating) < 7);
});

test("S-829 (2): onHero and heroMuted are 7:1 on hero in the three increased palettes", () => {
  for (const [name, base] of BASE) {
    const p = increasedContrast(base);
    for (const k of ["onHero", "heroMuted"] as const)
      assert.ok(contrastRatio(p[k], p.hero) >= 7, `increased ${name}: ${k} ${contrastRatio(p[k], p.hero).toFixed(2)}`);
  }
  // Light and dark already passed, so they are as they were; only OR-dim's moves (5.55:1 before).
  assert.equal(increasedContrast(palettes.light).heroMuted, palettes.light.heroMuted);
  assert.equal(increasedContrast(palettes.dark).heroMuted, palettes.dark.heroMuted);
  assert.ok(contrastRatio(orDim.heroMuted, orDim.hero) < 7);
  assert.equal(increasedContrast(orDim).heroMuted, "#ACA395");
});

test("S-829 (3): tone fills are not re-tuned; a container's ground is the surface or raised, never a tone fill alone", () => {
  // The tone fills as they were before this unit.
  assert.deepEqual(fills(palettes.light), ["#E2F4F0", "#E9F0FF", "#F2EAFC", "#FFF3DC", "#FDEBF0", "#EAF5E8", "#ECEFF4"]);
  assert.deepEqual(fills(palettes.dark), ["#193A3C", "#1D3155", "#332648", "#3B3020", "#402532", "#243925", "#252E3D"]);
  const grounds = (file: string, from: string, to: string) => {
    const src = flat(fileText(file));
    const part = src.slice(src.indexOf(from), to ? src.indexOf(to, src.indexOf(from)) : undefined);
    assert.ok(part.length > 100, `${file}: ${from}`);
    return [...part.matchAll(/backgroundColor: ([^,}]+(?:\?[^,}]+:[^,}]+)?)/g)].map((m) => m[1].trim());
  };
  // C3.2 (T-C3.2), table procedure: Tile was ["pressed ? c.fill : t.surface"]; it presses as a card, by opacity and 3%.
  // Card, CaseCard and Tile: the surface. Accordion: the surface, or
  // raised inside a Card or Panel; its quiet disclosure row draws no ground at all.
  // C1.4 (T-C1.4), table procedure: Card's grounds were ["t.surface"] over the same slice, which now also holds ToneBar.
  // The card's own ground is still the surface alone; the second colour is the 4 pt strip's (the tone's line, as the
  // border's was), which is not a container's ground.
  assert.deepEqual(grounds("components/ui/Card.tsx", "export function Card(", "const TONE_BAR"), ["t.surface"]);
  assert.deepEqual(grounds("components/ui/Card.tsx", "function ToneBar(", "export function CautionGlyph"), ["color"]);
  // C2.3 (T-C2.3), table procedure: was `{tone ? <ToneBar color={t.tones[tone].line}`; the bar leaves slate, which says nothing.
  assert.ok(flat(fileText("components/ui/Card.tsx")).includes("{bar ? <ToneBar color={t.tones[bar].line} edge={t.containerEdge} /> : null}"));
  assert.deepEqual(grounds("components/flow/CaseCard.tsx", "<PressableScale", "<Rail"), ["t.surface"]);
  assert.deepEqual(grounds("components/ui/clinical.tsx", "export function Tile(", "export function Grid("), ["t.surface"]);
  assert.deepEqual(grounds("components/ui/Appear.tsx", "export function Accordion", "export function AsyncButton"), ["nested ? t.raised : t.surface"]);
  // Panel: the surface; the tone stays on the icon.
  // C2.3 (T-C2.3), table procedure: was ["t.raised", "t.surface"]; the head has no band of its own, so the panel is one ground.
  assert.deepEqual(grounds("components/ui/clinical.tsx", "export function Panel(", "export function PanelRows"), ["t.surface"]);
  const panel = flat(fileText("components/ui/clinical.tsx"));
  const panelSrc = panel.slice(panel.indexOf("export function Panel("), panel.indexOf("export function PanelRows"));
  assert.doesNotMatch(panelSrc, /\.fill\b/);
  // The head's icon draws no square of its own.
  // C2.1 (T-C2.1), table procedure: was the same box twice. Stacked, the head's icon is bare at the title's leading edge and grows
  // with it (papercuts-c2r 10), so the 36 pt slot is the row's alone.
  // C2.3 (T-C2.3), table procedure: was one `<IconBox icon={icon} tone={tone} small bare />`; there is no slot either. The mark is
  // inline, on the title's first line: the text's ink for slate, else the tone's, so an amber or rose panel shows its tone.
  assert.deepEqual([...panelSrc.matchAll(/<IconBox\b/g)].length, 0);
  assert.ok(panelSrc.includes('const mark = <Icon name={icon} color={tone === "slate" ? t.text : t.tones[tone].ink} scale={fontScale} />;'));
  assert.ok(panelSrc.includes("{stacked ? null : <View style={firstLine}>{mark}</View>}"));
  const iconBox = panel.slice(panel.indexOf("export function IconBox("), panel.indexOf("export function SymbolGlyph("));
  // C2.1 (T-C2.1), table procedure: was `width: small ? 36 : 46, height: small ? 36 : 46,` and a 19 or 23 pt Lucide icon. The
  // box is as wide as it is tall, and grows with the text only where its caller asks (a Tile, Library's Crisis row).
  assert.ok(iconBox.includes("side = small ? 16 + scaledIconSize(20, scale) : scaledIconSize(46, scale);"), "36 and 46 at the default text");
  assert.ok(iconBox.includes("scale = 1, }"));
  // C2.3 (T-C2.3), table procedure: the fill was `...(bare ? null : { backgroundColor: c.fill })`; only the Panel's head was bare.
  assert.ok(iconBox.includes("width: side, height: side, borderRadius: small ? 8 : 12, backgroundColor: c.fill,"));
  assert.ok(iconBox.includes('<Icon name={icon} size={small ? 20 : 24} color={c.ink} scale={scale} />'));
  // Today's filing strip: the surface (a light slate fill was 1.02:1 on the new page); slate stays on its clipboard.
  assert.deepEqual(grounds("features/FilingReminder.tsx", "export function FilingStrip(", "function useSilent("), ["t.surface"]);
  assert.ok(contrastRatio(palettes.light.raised, palettes.light.bg) > 1.08 && contrastRatio(palettes.light.raised, palettes.light.surface) > 1.2);
  // A token on a tone fill keeps its tone line: it is not a container (features/CaseChecklist.tsx, the kit Chip).
  assert.ok(flat(fileText("features/CaseChecklist.tsx")).includes("borderRadius: 999, borderWidth: 1, borderColor: t.tones[s.tone].line, backgroundColor: t.tones[s.tone].fill,"));
  // Why the header could not stay a tone fill with no line: a light tone fill is 1.1:1 or less on the page.
  const l = palettes.light;
  assert.ok(Math.max(...fills(l).map((f) => contrastRatio(f, l.bg))) < 1.1);
  assert.ok(contrastRatio(l.surface, l.bg) > Math.max(...fills(l).map((f) => contrastRatio(f, l.bg))));
});

test("S-829 (4): dark hero stays #183B4B; the instrument panel sits on the page or a surface, never raised or floating", () => {
  const d = palettes.dark;
  assert.equal(d.hero, "#183B4B");
  const step = (ground: string) => Number(contrastRatio(d.hero, ground).toFixed(2));
  // The two floors the panel may stand on, and the two it may not (the placement guard lands with InstrumentPanel,
  // unit C2.7).
  assert.deepEqual([step(d.bg), step(d.surface)], [1.58, 1.34]);
  assert.ok(step(d.raised) < 1.2 && step(d.floating) < 1.1, `raised ${step(d.raised)}, floating ${step(d.floating)}`);
});

test("S-829 (5): controlLine is 3:1 on every ground and tone fill in six palettes", () => {
  const lows: Record<string, number> = {};
  for (const [name, p] of SIX) {
    const low = lowest([p.controlLine], [p.bg, p.surface, p.raised, p.floating, p.chrome, ...fills(p)]);
    assert.ok(low >= 3, `${name}: ${low.toFixed(2)}`);
    lows[name] = Number(low.toFixed(2));
  }
  assert.deepEqual([lows.light, lows.dark, lows.orDim], [3.09, 3.09, 3.05]);
  // Today's line is not a control's edge: under 3:1 on its own surface in every base scheme. Field, Check and Chip
  // take controlLine since unit C2.2 (tests/controls-c22.test.ts).
  for (const [name, p] of BASE) assert.ok(contrastRatio(p.line, p.surface) < 3, name);
});

test("S-829 (6): text and muted on every tone fill, and the filled danger button's label, pass in six palettes", () => {
  const lows: Record<string, number> = {};
  for (const [name, p] of SIX) {
    const low = lowest([p.text, p.muted], fills(p));
    assert.ok(low >= (name.startsWith("increased") ? 7 : 4.5), `${name}: text or muted on a tone fill ${low.toFixed(2)}`);
    lows[name] = Number(low.toFixed(2));
    // The filled danger button: Button.tsx draws its label in the page colour; onAccent is measured with it.
    for (const ink of [p.bg, p.onAccent]) {
      const label = contrastRatio(ink, p.danger);
      assert.ok(label >= 4.5, `${name}: ${ink} on danger ${label.toFixed(2)}`);
    }
  }
  assert.deepEqual([lows.light, lows.dark, lows.orDim], [5.43, 6.58, 5.55]);
  assert.ok(flat(fileText("components/ui/Button.tsx")).includes(": danger ? t.bg : t.onAccentFill,"));
});
