import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { categoryIcon, categoryTone } from "../constants/theme";
import { drugReferences } from "../content/drugs";
import { labGroups } from "../content/labs";
import { pediatricModules } from "../content/pediatric";
import { preparationItems } from "../content/preparation";
import { SECTION_STYLES } from "../content/sectionStyle";
import { Disk } from "./helpers/iosStorage";
import { appStores, nodes, screen, textIn } from "./helpers/screen";
import { textOf } from "./helpers/source";

/**
 * U2.3 (S-077, D-60): one colour, one meaning. Purple is Suggested and nothing else; rose is a crisis or a destructive
 * action and nothing else. Every other use was moved to slate, blue, teal or amber with its icon. This guard counts
 * every purple or rose reference it can see by text (a quoted "purple" or "rose", tones.purple, tones.rose,
 * tones["purple"], tones["rose"], and rose's aliases t.danger and roleTone.danger) in the Gas 2.0 source and pins the
 * exact count per file, so a new use fails here until it is argued for and listed. Its scope is textual: a colour
 * reached through another name (a prop such as Notice's error, a variable holding a tone) is not counted.
 * The v1.0.0 App Store content (D-12) and the legacy palette are outside it. U2.3c fix 7: the v1.0.0 App Store screens
 * (app/appstore) are inside it; they name their colours through the legacy palette (Colors.purple, Colors.emergency),
 * which the v1 test near the end of this file counts.
 */
const root = path.join(__dirname, "..");
const dirs = ["app", "features", "components", "content", "constants"];
const excluded = (rel: string) => rel.startsWith("content/appstore/") || /(^|\/)legacyPalette\.ts$/.test(rel);
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.tsx?$/.test(e.name) ? [p] : [];
  });
const pattern =
  /["'](purple|rose)["']|tones\.(purple|rose)\b|tones\[["'](purple|rose)["']\]|\bt\.danger\b|roleTone\.danger\b/g;

function counts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const d of dirs)
    for (const f of walk(path.join(root, d))) {
      const rel = path.relative(root, f).split(path.sep).join("/");
      if (excluded(rel)) continue;
      const n = (fs.readFileSync(f, "utf8").match(pattern) ?? []).length;
      if (n) out[rel] = n;
    }
  return out;
}

test("U2.3 (D-60): purple and rose appear only where they mean Suggested, crisis or destructive", () => {
  assert.deepEqual(counts(), {
    // Crisis protocol page: the "Crisis reference" badge and the protocol panel.
    "app/(tabs)/or/crisis/[protocolId].tsx": 2,
    // OR: the Active events panel (crisis timers) and the crisis protocols accordion.
    "app/(tabs)/or/index.tsx": 2,
    // Pediatric setup: the Crisis preparation panel.
    "app/(tabs)/today/pediatric-setup.tsx": 1,
    // Catalogue: the swatch row that draws every tone (Tone list), one purple and one rose.
    // C2.3 (T-C2.3), table procedure: was 2; the sample of a rose panel, a crisis section.
    "app/catalogue.tsx": 3,
    // SwipeRow: the destructive swipe action (type and default).
    "components/flow/SwipeRow.tsx": 2,
    // Button: the danger (destructive) variant's fill, line, ink and solid fill (t.danger).
    // C3.6c (T-C3.6, S-888 item 78), table procedure: was 4; the fifth is the words of a danger button with no pill (Discard).
    "components/ui/Button.tsx": 5,
    // Appear: the error alert's fill, its bar on a crisis page (t.danger) and its mark. Owner question (U2.3): kept rose by
    // default. C2.3 (T-C2.3), table procedure: was 2; the third is the octagon that tells an error from a caution by shape.
    "components/ui/Appear.tsx": 3,
    // Field: the edge of a box whose value was refused, in the error alert's own colour beside its reason (kept rose as Appear's error is).
    // C3.7 (S-888 item 74), table procedure: was not listed.
    "components/ui/Field.tsx": 1,
    // Read-back mismatch on the filing match card. Owner question (U2.3): kept rose by default; amber would merge it
    // with the "set" state.
    "features/filing/MatchCardView.tsx": 1,
    // Theme: the Tone type (purple, rose) and roleTone (danger = rose, suggested = purple).
    "constants/theme.ts": 4,
    // Discovery: the Library root's Crisis tile (U4.4) and the crisis row's tone (roleTone.danger). U4.7 (S-091): the
    // Crisis protocols tile left with the Tools grid; Tools (app/(tabs)/or/tools.tsx) names no rose: its crisis row is
    // EntryRow's, counted here. S-204: the Crisis row of the root's ways in from AX1 (WayRow), parsed below.
    "features/Discovery.tsx": 3,
    // Tab bar: the OR tab's crisis icon (t.danger).
    "app/(tabs)/_layout.tsx": 1,
    // iPhone native tabs: the OR tab's selected symbol and selected label (t.danger). C2.5 (T-C2.5), table procedure: was 3;
    // the third tinted the picture the symbol replaced.
    "components/shell/NativeShellTabs.ios.tsx": 2,
    // AdaptiveSlider: a typed value out of range, border and message (t.danger). Owner question (U2.3): kept rose by
    // default, like Appear's error alert.
    "components/ui/AdaptiveSlider.tsx": 2,
    // Plan (U4.1 polish): the Remove row Edit plans shows in each plan's card, a destructive action (t.danger).
    "app/(tabs)/plan/index.tsx": 1,
  });
});

test("U2.3 (D-60 FR4): checklist sections are slate and told apart by icon; only Watch for is amber, with caution", () => {
  const styles = Object.values(SECTION_STYLES);
  for (const s of styles)
    if (s.kind === "watch") {
      assert.equal(s.tone, "amber");
      assert.equal(s.icon, "caution");
    } else assert.equal(s.tone, "slate", s.kind);
  assert.equal(new Set(styles.map((s) => s.icon)).size, styles.length, "each section has its own icon");
  const legend = fs.readFileSync(path.join(root, "features/CaseChecklist.tsx"), "utf8");
  // C2.1 (T-C2.1), table procedure: was `const Icon = symbols[s.icon];`; the one icon map, in the section's tone.
  assert.match(legend, /<Icon name=\{s\.icon\} size=\{16\} color=\{t\.tones\[s\.tone\]\.ink\} \/>/, "each legend chip draws its section's icon");
});

test("U2.3: a drug's standing caution is the amber notice with the caution icon, not the error alert", () => {
  const src = fs.readFileSync(path.join(root, "features/DrugDetail.tsx"), "utf8").replace(/\s+/g, " ");
  // U2.3c final fix: a notice is amber only when its caller passes caution, so the drug's warning says so.
  assert.ok(src.includes('<Notice caution icon={<SymbolGlyph icon="caution" tone="amber" />}> {drug.warning} </Notice>'), "the drug's warning is the amber notice with the caution icon");
  assert.doesNotMatch(src, /<Notice error[^>]*>\s*\{drug\.warning\}/);
});

test("U2.3 fix 2 (D-60): on a drug page amber means caution only, and every amber section shows the caution icon", () => {
  // Whole-line comments are dropped first, so a comment inside an entry does not hide it.
  const src = fs
    .readFileSync(path.join(root, "features/DrugDetail.tsx"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  // U2.8c (S-080): the section list moved with the page's data to features/drugPage.ts, read through
  // tests/helpers/source.ts (same regex, same count; only the file argument changes).
  const plan = textOf("features/drugPage.ts")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  const list = plan.match(/const sections: \{[^}]*\}\[\] = \[(.*?)\];/);
  assert.ok(list, "DrugDetail declares its sections");
  const sections = [...list[1].matchAll(/\{ id: "(\w+)", title: "[^"]+", tone: "(\w+)", icon: "(\w+)",? \}/g)]
    .map((m) => ({ id: m[1], tone: m[2], icon: m[3] }));
  assert.equal(sections.length, 11, "every section parsed");
  for (const s of sections) if (s.tone === "amber") assert.equal(s.icon, "caution", s.id);
  assert.deepEqual(sections.filter((s) => s.tone === "amber").map((s) => s.id), ["contraindications"]);
  assert.ok(!sections.some((s) => s.tone === "purple" || s.tone === "rose"), "no drug section is purple or rose");
  // U2.8c (S-080, rule 14): every section is open, drawing its section's icon and tone, on drug-N and rx pages,
  // Mechanism included (U2.8c fix: one fold style; the page's only fold is Sources): no Accordion, no collapsible panel,
  // no glance, and no fold flag in the page's data (features/drugPage.ts). U2.8c fix (critic, density): each section
  // is a row of one surface (SectionRow), which draws its glyph in its tone, so an amber section shows the caution icon;
  // Dosing context is the page's one Panel.
  assert.ok(src.includes("<SectionRow key={s.key} title={s.title} tone={s.tone} icon={s.icon}>"), "a section row takes its section's tone and icon");
  assert.ok(src.includes("<SymbolGlyph icon={icon} tone={tone} />"), "a section row draws its own glyph in its tone");
  assert.equal(src.match(/<Panel\b/g)?.length, 1, "Dosing context");
  assert.doesNotMatch(src, /<Accordion\b|\bcollapsible\b|\bglance=/);
  assert.doesNotMatch(plan, /\bfoldable\b|\bcollapsible\b/, "no section of drug-N or rx pages folds");
  // Nothing else on the page is amber: "amber" appears twice over the page and its data (Contraindications and the
  // standing notice's icon), and the category tone is slate (the last test below).
  assert.equal(plan.match(/"amber"/g)?.length, 1, "Contraindications");
  assert.equal(src.match(/"amber"/g)?.length, 1, "the standing notice's icon");
  const literal = [...src.matchAll(/<(\w+)[^<>]*? tone="(\w+)"/g)].map((m) => `${m[1]} ${m[2]}`);
  // U2.3b: the textbooks row and "Why the context matters" are slate too; Sources (the last entry) draws its own
  // slate glyph; numbers in a body take the slate ink (U2.8c Body).
  assert.deepEqual(literal, [
    "Highlighted slate",
    "SymbolGlyph amber",
    "SectionRow slate",
    "SectionRow slate",
    "SymbolGlyph slate",
  ]);
});

test("U2.3b (D-60): every drug section but Contraindications is slate, and each fold has its own icon", () => {
  const src = fs
    .readFileSync(path.join(root, "features/DrugDetail.tsx"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  // U2.8c (S-080): the section list moved with the page's data to features/drugPage.ts, read through
  // tests/helpers/source.ts (same regex, same count; only the file argument changes).
  const plan = textOf("features/drugPage.ts")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  const list = plan.match(/const sections: \{[^}]*\}\[\] = \[(.*?)\];/);
  assert.ok(list, "DrugDetail declares its sections");
  const sections = [...list[1].matchAll(/\{ id: "(\w+)", title: "[^"]+", tone: "(\w+)", icon: "(\w+)",? \}/g)]
    .map((m) => ({ id: m[1], tone: m[2], icon: m[3] }));
  assert.equal(sections.length, 11, "every section parsed");
  for (const s of sections)
    if (s.id !== "contraindications") assert.equal(s.tone, "slate", s.id);
  // The sections that were folds before U2.8c (index 3 on) and the textbooks row, now open rows of one surface (U2.8c
  // fix, critic density): no glyph used twice.
  const textbook = src.match(/<SectionRow title="What the textbooks say" tone="slate" icon="(\w+)">/);
  assert.ok(textbook, "the textbooks row is slate and draws its own glyph");
  // Sources (CitationPanel, a fold on every drug page) is slate, not Accordion's default blue, and draws the glyph
  // the drug page passes it.
  const cite = fs.readFileSync(path.join(root, "components/ui/CitationPanel.tsx"), "utf8");
  assert.match(cite, /<Accordion title="Sources" tone="slate" icon=\{icon\}>/);
  const sourcesIcon = src.match(/<CitationPanel ids=\{[^<>]*\} icon=\{<SymbolGlyph icon="(\w+)" tone="slate" \/>\} \/>/);
  assert.ok(sourcesIcon, "the drug page gives Sources a slate glyph");
  const foldIcons = [...sections.slice(3).map((s) => s.icon), textbook[1], sourcesIcon[1]];
  assert.equal(foldIcons.length, 10, "eight sections from index 3 (open rows since U2.8c), the textbooks row and Sources");
  assert.equal(new Set(foldIcons).size, foldIcons.length, `each fold has its own icon: ${foldIcons.join(", ")}`);
});

test("U2.3b (D-60): the favourite star is not amber, since amber means caution", () => {
  const star = fs.readFileSync(path.join(root, "features/FavoriteIcon.tsx"), "utf8");
  assert.doesNotMatch(star, /t\.warning|"amber"|tones\.amber/);
  // C2.1 (T-C2.1), table procedure: was `fill={on ? t.accent : "transparent"}` on Lucide's Star; "starred" is the filled star.
  assert.match(star, /<Icon name=\{on \? "starred" : "star"\} size=\{24\} color=\{on \? t\.accent : t\.muted\} \/>/);
  assert.match(fs.readFileSync(path.join(root, "components/ui/Icon.tsx"), "utf8"), /fill=\{name === "starred" \? ink : "none"\}/);
});

test("U2.3b (D-60): every category tile in Discovery is slate and told apart by its icon; only the Crisis tile is rose", () => {
  const src = fs
    .readFileSync(path.join(root, "features/Discovery.tsx"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  // Every <Tile> the file draws, grouped by the <Grid> it sits in (the Library root grid).
  const grids = [...src.matchAll(/<Grid>(.*?)<\/Grid>/g)].map((g) =>
    [...g[1].matchAll(/<Tile (.*?) \/>/g)].map((m) => ({
      title: m[1].match(/\btitle="([^"]+)"/)?.[1],
      tone: m[1].match(/\btone="(\w+)"/)?.[1],
      icon: m[1].match(/\bicon="(\w+)"/)?.[1],
    })),
  );
  const tiles = grids.flat();
  assert.equal(tiles.length, src.match(/<Tile\b/g)?.length, "every Tile sits in a Grid and was parsed");
  // U4.4 (S-088): the Library root's five tiles became four ways in (Crisis among them); its other shortcuts are list
  // rows (U4.4 fix 6, rule 2), not tiles. U4.7 (S-091): the four OR tools tiles left with Discovery's Tools page; Tools
  // is a grouped list of rows (its panels are in slateScreens below, and its crisis row is EntryRow's crisis tone).
  // S-221: the four Prepare tiles left too; no screen drew that page.
  assert.equal(tiles.length, 4, "the four Library root tiles");
  for (const tile of tiles) {
    assert.ok(tile.title && tile.icon, "a Tile has a literal title and icon");
    // A tone held in a variable or an expression would not be seen here, so it is refused: the tone is a literal.
    assert.ok(tile.tone, `${tile.title}: the tone is a literal`);
    if (tile.icon === "crisis") assert.equal(tile.tone, "rose", `${tile.title}: the danger role`);
    else assert.equal(tile.tone, "slate", `${tile.title}: no category colour`);
  }
  assert.deepEqual(tiles.filter((x) => x.tone !== "slate").map((x) => x.title), ["Crisis"]);
  // With no colour to separate them, no two tiles in one grid share a glyph.
  for (const grid of grids)
    assert.equal(new Set(grid.map((x) => x.icon)).size, grid.length, `own icon per tile: ${grid.map((x) => x.icon).join(", ")}`);
});

test("S-204 (D-60): from AX1 the Library root's ways in are rows; each has a literal tone, slate, rose only for Crisis", () => {
  const src = fs
    .readFileSync(path.join(root, "features/Discovery.tsx"), "utf8")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  const rows = [...src.matchAll(/<WayRow (.*?) \/>/g)].map((m) => ({
    title: m[1].match(/\btitle="([^"]+)"/)?.[1],
    tone: m[1].match(/\btone="(\w+)"/)?.[1],
    icon: m[1].match(/\bicon="(\w+)"/)?.[1],
  }));
  assert.equal(rows.length, src.match(/<WayRow\b/g)?.length, "every WayRow was parsed");
  assert.equal(rows.length, 4, "the four ways in");
  for (const row of rows) {
    assert.ok(row.title && row.icon && row.tone, `${row.title}: a literal title, icon and tone`);
    assert.equal(row.tone, row.icon === "crisis" ? "rose" : "slate", row.title);
  }
  assert.deepEqual(rows.filter((x) => x.tone !== "slate").map((x) => x.title), ["Crisis"]);
  assert.equal(new Set(rows.map((x) => x.icon)).size, rows.length, "own icon per row");
});

/**
 * Every opening tag of the named components in a source file, comments dropped. `own` is the tag's own attributes with
 * each {expression} replaced by {#n}, so a `>` or a quote inside an expression cannot end the tag or be read as an
 * attribute; `exprs[n]` is the expression's text.
 */
function openingTags(
  rel: string,
  names: string[],
): { name: string; own: string; exprs: string[]; after: string }[] {
  const src = fs
    .readFileSync(path.join(root, rel), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\s+/g, " ");
  const tags: { name: string; own: string; exprs: string[]; after: string }[] = [];
  for (const m of src.matchAll(new RegExp(`<(${names.join("|")})\\b`, "g"))) {
    const exprs: string[] = [];
    let own = "";
    let depth = 0;
    let quoted = false;
    let closed = false;
    let i = m.index + m[0].length;
    for (; i < src.length && !closed; i++) {
      const ch = src[i];
      if (depth === 0 && ch === '"') quoted = !quoted;
      if (!quoted && ch === "{" && depth++ === 0) {
        exprs.push("");
        own += `{#${exprs.length - 1}`;
      } else if (!quoted && ch === "}" && --depth === 0) own += "}";
      else if (depth > 0) exprs[exprs.length - 1] += ch;
      else if (!quoted && ch === ">") closed = true;
      else own += ch;
    }
    assert.ok(closed, `${rel}: a <${m[1]}> tag never closes`);
    // `after`: the source from just past the tag's ">", for a caller that reads what the tag wraps.
    tags.push({ name: m[1], own, exprs, after: src.slice(i, i + 600) });
  }
  assert.equal(tags.length, src.match(new RegExp(`<(${names.join("|")})\\b`, "g"))?.length ?? 0, rel);
  return tags;
}

/** One attribute of a parsed tag: its literal value, or its expression text marked with a leading "=". */
function attr(tag: { own: string; exprs: string[] }, name: string): string | undefined {
  const literal = tag.own.match(new RegExp(`(?:^| )${name}="([^"]*)"`));
  if (literal) return literal[1];
  const expr = tag.own.match(new RegExp(`(?:^| )${name}=\\{#(\\d+)\\}`));
  return expr ? `=${tag.exprs[Number(expr[1])].trim()}` : undefined;
}

/**
 * U2.3b fix 4 (S-077, D-60): the screens whose sibling panels, folds and tiles mixed teal, blue, green, amber and slate
 * with no meaning. Each Panel, Accordion and Tile they draw is slate and told apart by its icon and title. The
 * exceptions are listed here by title: `crisis` is rose (the danger role, also counted by the first test), `caution` is
 * amber and must draw the caution icon, and `data` is a tone read from a content list that a line below holds to slate.
 * `unset` are the three folds nested in Preferences' Data fold: they have no tone, so they draw Accordion's default,
 * slate since U2.3c. tests/preferences-groups.test.ts ("S-057: no setting removed") and tests/safety-net.test.ts ("U2.5:
 * storage recovery ...") pin their opening tags without one, so they stay untoned; no other tag may go without a tone.
 */
const slateScreens: Record<
  string,
  { tags: number; crisis?: string[]; caution?: string[]; data?: string[]; unset?: string[] }
> = {
  // S-215 (table procedure, program §4.4): the fold's title counts all 13 protocols, the seven 2.0 pages and the six
  // v1.0.0-only ones; still rose, still the one crisis fold on the tab.
  "app/(tabs)/or/index.tsx": {
    tags: 6,
    crisis: ["Active events", "=`All crisis protocols (${crisisEntries.length + v1OnlyCrisisEntries.length})`"],
  },
  "features/AcidBase.tsx": { tags: 6 },
  "features/Anticoagulation.tsx": { tags: 9, caution: ["Bridging & urgent management"] },
  "features/Labs.tsx": { tags: 2, data: ["g.tone"] },
  "app/(tabs)/today/pediatric-setup.tsx": { tags: 5, crisis: ["Crisis preparation"], data: ["m.tone"] },
  "app/(tabs)/today/preflight.tsx": { tags: 4, data: ["groupItems[0].tone"] },
  "app/(tabs)/today/about.tsx": {
    tags: 10,
    unset: ["Restore a Gas backup", "Import case backup", "Storage recovery"],
  },
  // U2.3c (S-133): the library page (case setups, cheat sheets, topics) and the airway assessment's two panels.
  "app/library/[id].tsx": { tags: 6, data: ["st.tone"] },
  "app/(tabs)/today/airway-assessment.tsx": { tags: 2 },
  // U3.5 (S-007): the Quick Log split into features/log/: the templates fold, Change details. The shortcuts lost their
  // panel (U3.5 design fix, rule 2): QuickLog.tsx draws none, and a new one here must be counted.
  "features/log/QuickLog.tsx": { tags: 0 },
  "features/log/Shortcuts.tsx": { tags: 1 },
  "features/log/QuickLogSheet.tsx": { tags: 1 },
  // U4.7 (S-091): Tools, one slate panel per question group and one for the search results; no tiles.
  "app/(tabs)/or/tools.tsx": { tags: 2 },
};

test("U2.3b fix 4 (D-60): on the converted screens every panel, fold and tile is slate; amber only with the caution icon", () => {
  for (const [rel, rule] of Object.entries(slateScreens)) {
    const tags = openingTags(rel, ["Panel", "Accordion", "Tile"]);
    assert.equal(tags.length, rule.tags, `${rel}: every Panel, Accordion and Tile parsed`);
    const crisis: string[] = [];
    const caution: string[] = [];
    const data: string[] = [];
    const unset: string[] = [];
    for (const tag of tags) {
      const title = attr(tag, "title");
      const tone = attr(tag, "tone");
      const icon = attr(tag, "icon");
      assert.ok(title, `${rel}: a ${tag.name} has a title`);
      const where = `${rel}: ${tag.name} "${title}"`;
      // Panel and Accordion default to slate (U2.3c), but a screen writes its tones: only the listed ones go without.
      if (!tone) unset.push(title);
      else if (tone === "slate") continue;
      else if (tone.startsWith("=")) data.push(tone.slice(1));
      else if (tone === "rose") crisis.push(title);
      else {
        assert.equal(tone, "amber", `${where}: ${tone} has no meaning here, slate and an icon tell sections apart`);
        // A Panel or Tile names its glyph; an Accordion is handed one.
        assert.ok(
          icon === "caution" || /<SymbolGlyph icon="caution" tone="amber" \/>/.test(icon ?? ""),
          `${where}: amber means caution and draws the caution icon, not ${icon}`,
        );
        caution.push(title);
      }
    }
    assert.deepEqual(crisis, rule.crisis ?? [], `${rel}: rose only on the listed crisis surfaces`);
    assert.deepEqual(caution, rule.caution ?? [], `${rel}: amber only on the listed cautions`);
    assert.deepEqual(data, rule.data ?? [], `${rel}: a tone read from data only where listed`);
    assert.deepEqual(unset, rule.unset ?? [], `${rel}: the tone is written`);
  }
  // The content lists those `data` tones are read from.
  for (const g of labGroups) assert.equal(g.tone, "slate", `lab group ${g.id}`);
  for (const i of preparationItems) assert.equal(i.tone, "slate", `preparation item ${i.id}`);
  for (const m of pediatricModules) assert.equal(m.tone, "slate", `pediatric module ${m.title}`);
  assert.equal(new Set(pediatricModules.map((m) => m.icon)).size, pediatricModules.length, "own icon per module");
  // U2.3c (S-133): Room preparation's panels (the four item groups, the machine checkout, the room type and the
  // resident's own checks) are all slate, so no two share a glyph; every group in the content list has its own.
  const prep = fs.readFileSync(path.join(root, "app/(tabs)/today/preflight.tsx"), "utf8").replace(/\s+/g, " ");
  const map = prep.match(/const groupIcon: Record<string, SymbolName> = \{(.*?)\};/);
  assert.ok(map, "preflight names an icon per group");
  const groupIcons = Object.fromEntries([...map[1].matchAll(/"([^"]+)": "(\w+)"/g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(Object.keys(groupIcons).sort(), [...new Set(preparationItems.map((i) => i.group))].sort());
  assert.ok(prep.includes("icon={groupIcon[group] ?? \"book\"}"), "a preparation group with no icon of its own draws the book");
  const prepIcons = [
    ...Object.values(groupIcons),
    ...openingTags("app/(tabs)/today/preflight.tsx", ["Panel"])
      .map((x) => attr(x, "icon"))
      .filter((i): i is string => !!i && !i.startsWith("=")),
  ];
  assert.equal(prepIcons.length, 7, "four groups and three more panels");
  assert.equal(new Set(prepIcons).size, prepIcons.length, `own icon per panel: ${prepIcons.join(", ")}`);
  // OR's "Tools in the room" tiles: no colour separates them, so no two share a glyph.
  const tiles = openingTags("app/(tabs)/or/index.tsx", ["Tile"]).map((x) => attr(x, "icon"));
  assert.equal(tiles.length, 4);
  assert.equal(new Set(tiles).size, tiles.length, `own icon per tile: ${tiles.join(", ")}`);
});

test("U2.3 fix 2: Accordion and Notice draw their icon before the text, hidden from screen readers", () => {
  const src = fs.readFileSync(path.join(root, "components/ui/Appear.tsx"), "utf8").replace(/\s+/g, " ");
  const hidden = '<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden > {icon} </View>';
  const accordion = src.slice(src.indexOf("export function Accordion"), src.indexOf("export function AsyncButton"));
  assert.match(accordion, /icon\?: ReactNode;/);
  assert.ok(accordion.includes(`{icon ? ( <View style={{ flexDirection: stacked ? "column" : "row", flexWrap: stacked ? "nowrap" : "wrap", alignItems: stacked ? "flex-start" : "center", gap: 8, }} > ${hidden}`), "the fold's icon stands before its title, hidden from screen readers");
  assert.ok(accordion.includes("<View style={{ flexGrow: 1, flexShrink: 1 }}>{label}</View>"), "the title follows the icon");
  // C1.2 (T-C1.2), table procedure: was `accordion.includes('{open ? "−" : "+"} {title}')`, "the spoken name stays the
  // sign and the title". The name is now the title alone; open or closed is the expanded state; the chevron that shows
  // it is hidden from screen readers, as the icon is.
  // C2.R (S-863 item 17), table procedure: was `<Txt bold>{title}</Txt>`; a cap from AX1 up keeps a long word whole.
  assert.ok(accordion.includes("const label = <Txt bold maxScale={cap}>{title}</Txt>;"), "the spoken name is the title alone");
  assert.doesNotMatch(accordion, /\{open \? "[^"]*" : "[^"]*"\} \{title\}|"[+−]"/, "no sign before the title");
  assert.equal(accordion.match(/accessibilityState=\{\{ expanded: open \}\} aria-expanded=\{open\}/g)?.length, 2, "both headers say open or closed");
  // C2.R (S-863 item 17), table procedure: was `style={under ? { alignSelf: "flex-end" } : null}` (the chevron on a line of
  // its own from AX1). It stays in the title's row, level with the first line.
  assert.ok(accordion.includes('flexDirection: "row", alignItems: large ? "flex-start" : "center",'), "the chevron is in the title's row at every size");
  assert.ok(accordion.includes('<View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={large && !icon ? { marginTop: Math.max(0, (firstLine - scaledIconSize(20, fontScale)) / 2) } : null} > <FoldChevron open={open} color={t.tones[tone].ink} scale={fontScale} /> </View>'), "the chevron is hidden from screen readers");
  const notice = src.slice(src.indexOf("function NoticeBody"), src.indexOf("export function Accordion"));
  assert.ok(notice.includes(hidden), "the notice's icon is hidden from screen readers");
  // From the largest standard text size the icon stacks above the words, as Row's does (no word split to make room).
  for (const part of [accordion, notice])
    assert.ok(part.includes("const stacked = fontScale >= ACCESSIBILITY_SCALE;"), "the icon stacks above the words from the largest standard text size");
  assert.match(src, /import \{ ACCESSIBILITY_SCALE \} from "\.\/Row";/);
  const glyph = fs.readFileSync(path.join(root, "components/ui/clinical.tsx"), "utf8");
  assert.match(glyph, /export function SymbolGlyph\(\{ icon, tone \}: \{ icon: SymbolName; tone: Tone \}\)/);
  // C2.1 (T-C2.1), table procedure: was `Icon: LucideIcon = symbols[icon]`; the panels and SymbolGlyph both draw the kit's Icon.
  assert.match(glyph, /return <Icon name=\{icon\} color=\{c\.ink\} scale=\{fontScale\} \/>;/, "the same glyphs as the panels");
});

test("U2.3: every category is slate and keeps an icon from the symbol set", () => {
  for (const c of ["Vasopressor", "Opioid", "Reversal", "Induction / sedation", "Inhaled"])
    assert.equal(categoryTone(c), "slate", c);
  // C2.1 (T-C2.1), table procedure: was clinical.tsx's `symbols`; the kit has one icon map, Icon.tsx's.
  const src = fs.readFileSync(path.join(root, "components/ui/Icon.tsx"), "utf8");
  const block = src.match(/export const iconMap = \{([\s\S]*?)\} satisfies/);
  assert.ok(block, "Icon.tsx exports iconMap");
  const keys = new Set([...block[1].matchAll(/^\s*([a-z]+): \{ sf:/gm)].map((m) => m[1]));
  assert.ok(keys.has("caution"), "the map has caution");
  assert.doesNotMatch(fs.readFileSync(path.join(root, "components/ui/clinical.tsx"), "utf8"), /const symbols\b/, "no second map");
  const categories = new Set([
    ...drugReferences.map((d) => d.category),
    "Vasopressor",
    "Opioid",
    "Reversal",
    "Induction / sedation",
    "Inhaled",
    "Something new",
  ]);
  for (const c of categories) assert.ok(keys.has(categoryIcon(c)), `${c} -> ${categoryIcon(c)}`);
  assert.equal(categoryIcon("Vasopressor"), "heart");
  assert.equal(categoryIcon("Opioid"), "pill");
  assert.equal(categoryIcon("Reversal"), "check");
  assert.equal(categoryIcon("Induction / sedation"), "pill");
  assert.equal(categoryIcon("Inhaled anesthetic"), "airway");
  assert.equal(categoryIcon("Something new"), "book");
  assert.equal(categoryIcon("Something new", "pill"), "pill");
  assert.equal(categoryIcon("Hemostatic"), "drop");
  assert.equal(categoryIcon("Antiarrhythmic"), "heart");
  assert.equal(categoryIcon("Bronchodilator"), "airway");
});

/**
 * U2.3c (S-077 with S-133, D-60): the rest of the palette, as one rule. Teal is the action; blue is information and
 * green success (a filed or ready case) on the filing and import status cards; amber is a caution and always shows the
 * caution icon; a category, section, tile or panel with no such meaning is slate and told apart by its icon. This guard
 * counts, in the same files as the first test, every blue or green reference it can read (a quoted "blue" or "green",
 * tones.blue, tones["green"]), every teal reference, and every amber reference (a quoted "amber", tones.amber,
 * tones["amber"], t.warning) that has no icon="caution" or icon: "caution" within 80 characters, and pins the exact
 * count per file, so a sibling left tinted, or a new tint, fails here until it is argued for and listed. Like the first
 * test it reads text only: a tone held in a variable or read from content is guarded by the tests above.
 * U2.3c fix 7: amber also reaches the screen through the caution role (roles(t).caution, roles(t)["caution"], a role
 * named "caution" in a list or a prop, roleTone.caution), which the amber pattern cannot see. `caution` counts every such
 * reference, comments dropped, with no icon exemption, so each one is listed below with where its caution icon is drawn.
 */
const tintPatterns = {
  blueGreen: /["'](blue|green)["']|tones\.(blue|green)\b|tones\[["'](blue|green)["']\]/g,
  teal: /["']teal["']|tones\.teal\b|tones\[["']teal["']\]/g,
  amber: /["']amber["']|tones\.amber\b|tones\[["']amber["']\]|\bt\.warning\b/g,
  // The caution role by name: a quoted "caution" that is not an icon's name, or a .caution property. C2.1: the icon's name
  // is also written <Icon name="caution"; that exact form is the icon itself, never the role.
  caution: /(?<!icon(?:=|: )|<Icon name=)["']caution["']|\.caution\b/g,
};
const uncommented = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const withCaution = (src: string, at: number) =>
  /icon(=|: )["']caution["']/.test(src.slice(Math.max(0, at - 80), at + 80));

type Tints = { blueGreen?: number; amber?: number; teal?: number; caution?: number };
function tintCounts(): Record<string, Tints> {
  const out: Record<string, Tints> = {};
  for (const d of dirs)
    for (const f of walk(path.join(root, d))) {
      const rel = path.relative(root, f).split(path.sep).join("/");
      if (excluded(rel)) continue;
      const src = fs.readFileSync(f, "utf8").replace(/\s+/g, " ");
      const row: Tints = {};
      const blueGreen = (src.match(tintPatterns.blueGreen) ?? []).length;
      const teal = (src.match(tintPatterns.teal) ?? []).length;
      const amber = [...src.matchAll(tintPatterns.amber)].filter((m) => !withCaution(src, m.index ?? 0)).length;
      const caution = (uncommented(fs.readFileSync(f, "utf8")).match(tintPatterns.caution) ?? []).length;
      if (blueGreen) row.blueGreen = blueGreen;
      if (amber) row.amber = amber;
      if (teal) row.teal = teal;
      if (caution) row.caution = caution;
      if (blueGreen || amber || teal || caution) out[rel] = row;
    }
  return out;
}

test("U2.3c (D-60): blue, green and teal only where they mean info, success or the action; amber only with the caution icon", () => {
  assert.deepEqual(tintCounts(), {
    // Theme: the Tone type (teal, blue, amber, green); evidenceLevels (Guideline teal, Strong green, Moderate amber:
    // tests/tokens.test.ts needs four distinct tones, owner question U2.3c); roleTone (action teal, caution amber,
    // info blue, success green). caution: the Role type's "caution".
    // C2.2 (T-C2.2), table procedure: teal was 3; the fourth is secondaryFill, the action's tint, in increased contrast.
    "constants/theme.ts": { blueGreen: 5, amber: 3, teal: 4, caution: 1 },
    // Catalogue: the swatch row that draws every tone (the Tone list).
    // C2.7 (T-C2.7), table procedure: caution was 1, the sample of an amber rail; a tube has no amber.
    // C2.3 (T-C2.3), table procedure: blueGreen was 2; the sample of a card with a status, whose bar stays.
    "app/catalogue.tsx": { blueGreen: 3, amber: 1, teal: 1 },
    // Case card: the owed line ("Needs: ...") in the caution role after its AlertCircle (ink and icon).
    // C2.7 (T-C2.7), table procedure: was 3; the third was the amber rail, which is a slate tube now.
    "components/flow/CaseCard.tsx": { caution: 2 },
    // Deep dive: Pitfall and Sources differ, and the check that draws the caution icon before their amber word.
    "components/flow/DeepDive.tsx": { caution: 3 },
    // Evidence badge: "Sources differ", which draws the caution icon before its word.
    "components/flow/EvidenceBadge.tsx": { caution: 1 },
    // Log confirm card: the line helper's type, the "Still needs" and fault lines (each after AlertCircle), an owed
    // field's "Not set" with the AlertCircle before it (ink and icon), and (U3.3 review fix) the StatusRow component's
    // ink when the row is not done (`done ? r.success.ink : r.caution.ink`), which colours both its AlertCircle and its
    // title ("Changed since filing"); StatusRow draws AlertCircle whenever it is not done (log-flow.test.ts).
    // C2.1 (T-C2.1), table procedure: was 6; the two more are the icon's own name, chosen in `<Icon name={… ? "done" :
    // "caution"}` for the line helper and for StatusRow.
    "components/flow/LogConfirmCard.tsx": { caution: 8 },
    // C2.7 (T-C2.7), table procedure: components/flow/model.ts was here with 1, stageRole's amber "to finish"; it is gone.
    // Section styles: "caution" is an icon name in the SectionIcon type (Watch for's icon), not a role.
    "content/sectionStyle.ts": { caution: 1 },
    // Log -> Progress: the "What these counts are, and are not" fold is the kit's chevron row since the S-172 fix (no
    // amber fold); the notice inside is a caution Notice with its icon. tests/log-notice-fold.test.ts pins both.
    // Tonight's board: ready to log (success, twice); the pasted list's summary card, amber when identifiers were
    // removed (Card draws the caution icon) and blue otherwise (info).
    "app/board.tsx": { blueGreen: 3, amber: 1 },
    // Filing: the progress and first-time cards (info); the filed card (success), amber when changed since filing
    // (ADR-001; Card draws the caution icon).
    "app/file/[id].tsx": { blueGreen: 3, amber: 1 },
    // SwipeRow: the swipe action's tone (the action, teal; type and default).
    "components/flow/SwipeRow.tsx": { teal: 2 },
    // Notice: its amber fill and, on a crisis page, its bar, used only when the caller passes caution, which always draws the caution icon
    // (every notice is listed by kind in the notice test below); Accordion: amber draws the caution icon.
    "components/ui/Appear.tsx": { amber: 3 },
    // Button: the selected option's fill, and (C2.2) the label of the tinted secondary button: both are controls.
    // C2.2 (T-C2.2), table procedure: was 1.
    "components/ui/Button.tsx": { teal: 2 },
    // Card: amber draws the caution icon; CautionGlyph (in Card.tsx): the caution icon's amber ink.
    "components/ui/Card.tsx": { amber: 2 },
    // PlanArt: an illustration (a monitor's traces and the machine's trim), not a colour code.
    "components/ui/PlanArt.tsx": { amber: 1, teal: 2 },
    // Case import: the summary card, amber when columns or identifiers were dropped (Card draws the caution icon) and
    // blue otherwise (info); a row that will be added (success).
    "features/CaseImport.tsx": { blueGreen: 2, amber: 1 },
    // De-identification review: the card, amber when words were hidden (Card draws the caution icon) and blue
    // otherwise; the hidden words' highlight.
    "features/DeidReview.tsx": { blueGreen: 1, amber: 2 },
    // Calculator result (S-400): a value past its maximum ("132.857 %: over maximum"), beside CautionGlyph.
    "features/ToolPanel.tsx": { amber: 1 },
    // Match card: a field still to set (amber; Card draws the caution icon), the card ready (success) or not (amber),
    // and the matching fields fold (success).
    "features/filing/MatchCardView.tsx": { blueGreen: 2, amber: 2 },
    // Reconcile: the summary, amber with cases to resolve (Card draws the caution icon) or green; new on ACGME (info);
    // already in your log (success).
    "features/filing/ReconcileView.tsx": { blueGreen: 3, amber: 1 },
  });
});

test("U2.3c (D-60): untoned panels, folds, badges and bars are slate; a notice, an amber fold and an amber card show the caution icon", () => {
  const clinical = fs.readFileSync(path.join(root, "components/ui/clinical.tsx"), "utf8").replace(/\s+/g, " ");
  // C2.2 (T-C2.2), table procedure: was `icon, \}`; the new `ground` moves a token onto the page, never its tone.
  assert.match(clinical, /export function Badge\(\{ label, tone = "slate", icon, ground = "tone", \}/);
  assert.match(clinical, /export function Panel\(\{ title, subtitle, tone = "slate", icon = "book",/);
  assert.match(clinical, /export function Progress\(\{ label, value, total, tone = "slate", start, owed = 0, known = true, labelMaxScale, \}/);
  const appear = fs.readFileSync(path.join(root, "components/ui/Appear.tsx"), "utf8").replace(/\s+/g, " ");
  assert.match(appear, /export function Accordion\(\{ title, children, tone = "slate", icon: iconProp,/);
  assert.ok(appear.includes('const icon = iconProp ?? (tone === "amber" ? <CautionGlyph /> : undefined);'), "an amber fold with no icon given draws the caution icon");
  assert.ok(appear.includes("const amber = !error && caution;"), "a notice is amber only as a caution");
  // C2.3 (T-C2.3), table procedure: was `(amber ? <CautionGlyph /> : undefined)`, here and in the notice test below; a note
  // and an error have a mark of their own now (`own`), and amber still draws the caution mark and nothing else.
  assert.ok(appear.includes("const icon = iconProp ?? (amber ? <CautionGlyph /> : own);"), "every amber notice");
  const card = fs.readFileSync(path.join(root, "components/ui/Card.tsx"), "utf8").replace(/\s+/g, " ");
  assert.ok(card.includes('const glyph = icon ?? (tone === "amber" ? <CautionGlyph /> : undefined);'), "an amber card with no icon given draws the caution icon");
  const glyph = fs.readFileSync(path.join(root, "components/ui/Card.tsx"), "utf8");
  // C2.1 (T-C2.1), table procedure: was `<AlertCircle size={size} color={t.tones.amber.ink}` and `caution: AlertCircle,` in
  // clinical.tsx's own map; the one map's caution is that circle, on the iPhone too (S-130).
  assert.match(glyph, /<Icon name="caution" color=\{t\.tones\.amber\.ink\} scale=\{fontScale\} \/>/, "CautionGlyph is the map's caution");
  assert.match(fs.readFileSync(path.join(root, "components/ui/Icon.tsx"), "utf8"), /\n  caution: \{ sf: "exclamationmark\.circle", lucide: AlertCircle \},/);
});

test("U2.3c (S-133, D-12): the v1 calculators keep their values and words; sliders are the accent and a high risk is a caution", () => {
  const src = fs.readFileSync(path.join(root, "app/appstore/calculators.tsx"), "utf8").replace(/\s+/g, " ");
  assert.equal(src.match(/Colors\.(purple|emergency|orange|blue)\b/g)?.length ?? 0, 0, "no purple, red, orange or blue");
  assert.ok(
    src.includes(
      "const levelColor = result.level === 'Low' ? Colors.success : result.level === 'Moderate' ? Colors.textPrimary : Colors.warning;",
    ),
    "a high PONV risk is a caution, a low one success, a moderate one plain",
  );
  assert.ok(src.includes("{ponvCalcs.level === 'High' && ( <View accessibilityElementsHidden importantForAccessibility=\"no-hide-descendants\" aria-hidden> <AlertCircle size={18} color={Colors.warning} strokeWidth={2} />"), "High Risk draws the caution icon beside it");
  assert.ok(src.includes("<AlertCircle size={16} color={Colors.warning} strokeWidth={2} /> </View> <Text style={[styles.formulaTitle, { color: Colors.warning, marginBottom: 0, flexShrink: 1 }]}>Weight-based alert: ≥120 kg</Text>"), "the weight alert draws the caution icon before its title");
});

/**
 * U2.3c final fix (S-077, D-60): a notice is slate unless its caller says the words are a caution, so a confirmation
 * ("CSV exported.", "Signed in.", "Saved.") is never drawn as one. Every <Notice> in the Gas 2.0 source is read and
 * listed here by its kind, as written (the tag's attributes, then its first words): `caution` (amber with the caution
 * icon), `when` (a message notice whose caller decides from the words: amber with the icon only for that part, slate
 * otherwise), `slate` (a confirmation or information), and `error` (the rose alert, counted per file). A new notice
 * fails here until it is classified and listed.
 */
type NoticeKinds = { caution: string[]; when: string[]; slate: string[]; error: Record<string, number> };
function noticeKinds(): NoticeKinds {
  const out: NoticeKinds = { caution: [], when: [], slate: [], error: {} };
  for (const d of dirs)
    for (const f of walk(path.join(root, d))) {
      const rel = path.relative(root, f).split(path.sep).join("/");
      if (excluded(rel) || rel === "components/ui/Appear.tsx" || !/<Notice\b/.test(fs.readFileSync(f, "utf8"))) continue;
      for (const tag of openingTags(rel, ["Notice"])) {
        const has = (name: string) => new RegExp(`(?:^| )${name}(?:[ =]|$)`).test(tag.own);
        // The tag as written, each {#n} put back as its expression, then the first words it wraps.
        const written = tag.own.replace(/\{#(\d+)\}/g, (_, n: string) => `{${tag.exprs[Number(n)]}}`).trim();
        const close = tag.after.indexOf("</Notice>");
        assert.ok(close >= 0, `${rel}: <Notice ${written}> closes within 600 characters`);
        const words = tag.after.slice(0, close).trim().slice(0, 56);
        const line = `${rel}: <Notice${written ? ` ${written}` : ""}> ${words}`;
        const icon = attr(tag, "icon");
        const caution = attr(tag, "caution");
        if (icon !== undefined)
          assert.ok(
            caution === undefined && has("caution") && /icon="caution"/.test(icon),
            `${line}: a notice that passes an icon is a caution and the icon is the caution icon`,
          );
        if (has("error")) {
          assert.ok(!has("caution"), `${line}: an error is not also a caution`);
          out.error[rel] = (out.error[rel] ?? 0) + 1;
        } else if (caution?.startsWith("=")) out.when.push(line);
        else if (has("caution")) out.caution.push(line);
        else out.slate.push(line);
      }
    }
  for (const list of [out.caution, out.when, out.slate]) list.sort();
  return out;
}

test("U2.3c final fix (D-60): every notice is listed by kind; a confirmation is slate, amber only for a caution", () => {
  const src = fs.readFileSync(path.join(root, "components/ui/Appear.tsx"), "utf8").replace(/\s+/g, " ");
  const notice = src.slice(src.indexOf("export function Notice("), src.indexOf("function NoticeBody"));
  const body = src.slice(src.indexOf("function NoticeBody"), src.indexOf("export function Accordion"));
  // No default turns a notice amber: the caller says when its words are a caution.
  assert.ok(notice.includes("caution = false,"), "a notice is slate unless its caller passes caution");
  // C2.3 (T-C2.3), table procedure: was without `glyph`, which leaves out a note's or an error's own mark, never a caution's.
  assert.ok(notice.includes("<NoticeBody error={error} caution={caution} icon={icon} glyph={glyph}>"), "the notice hands its kind to its body");
  // The caution icon is drawn only behind amber, and amber's fill only for a caution; otherwise a note.
  assert.ok(body.includes("const amber = !error && caution;"), "amber is a caution that is not an error");
  assert.equal(body.match(/<CautionGlyph \/>/g)?.length, 1, "one caution icon, behind amber");
  assert.ok(body.includes("const icon = iconProp ?? (amber ? <CautionGlyph /> : own);"), "an amber notice with no icon given draws the caution icon");
  // C2.3 (T-C2.3), table procedure: was `borderLeftColor: error ? … ,` on every notice and `… : t.tones.slate.fill,`. The bar
  // is drawn on a crisis route only (CrisisLook), in the same three colours; elsewhere the palette's edge. A note's fill is raised.
  assert.ok(
    body.includes("...(crisis ? { borderLeftWidth: 3, borderLeftColor: error ? t.danger : amber ? t.warning : t.tones.slate.ink } : { borderWidth: t.containerEdge, borderColor: t.line }),"),
    "the bar is amber only for a caution, and only on a crisis route",
  );
  assert.ok(
    body.includes("backgroundColor: error ? t.tones.rose.fill : amber ? t.tones.amber.fill : crisis ? t.tones.slate.fill : t.raised,"),
    "the fill is rose for an error, amber for a caution, raised for a note",
  );
  // An error's mark is not the caution's: they differ by shape where OR-dim gives both one fill.
  assert.ok(
    body.includes('crisis || !glyph ? undefined : ( <Icon name={error ? "error" : "info"} color={error ? t.tones.rose.ink : t.muted} scale={fontScale} /> );'),
    "a note draws the info mark, an error the octagon",
  );
  assert.deepEqual(noticeKinds(), {
    // Amber with the caution icon: a tool's or a page's limits, identifiers found or removed, a detail still needed
    // or owed, a step that clears saved work, a value to check against the chart, a filing that needs a look.
    caution: [
      "app/(tabs)/log/new-case.tsx: <Notice caution> Do not enter patient names, MRNs, dates of birth or iden",
      "app/(tabs)/log/new-case.tsx: <Notice caution> Legacy record: confirm age, techniques and qualifying ex",
      "app/(tabs)/log/new-case.tsx: <Notice caution> {`Possible patient identifiers (${describeFindings(found",
      "app/(tabs)/or/crisis/[protocolId].tsx: <Notice caution> Clear saved progress and restart elapsed time for this p",
      "app/(tabs)/or/crisis/[protocolId].tsx: <Notice caution> End this event and clear its active progress? The previo",
      "app/(tabs)/or/crisis/[protocolId].tsx: <Notice caution> {c}",
      "app/(tabs)/or/crisis/[protocolId].tsx: <Notice caution> {guide.scope}",
      "app/(tabs)/or/crisis/index.tsx: <Notice caution> These summaries are checked against their sources. They ",
      "app/(tabs)/or/index.tsx: <Notice caution> These summaries are checked against their sources. They ",
      "app/(tabs)/today/about.tsx: <Notice caution> Exports may contain sensitive information entered by the",
      // S-097: a file was made and a case is not in it.
      "app/(tabs)/today/about.tsx: <Notice caution> {leftOut.text}",
      "app/(tabs)/today/airway-assessment.tsx: <Notice caution> Incomplete assessment — no score displayed.",
      "app/(tabs)/today/airway-assessment.tsx: <Notice caution> No combined difficult-airway score is calculated. An ind",
      // S-484: the question for a new session, and where a case's numbers come from (childWords).
      "app/(tabs)/today/pediatric-setup.tsx: <Notice caution> <Txt>{startWords}</Txt> <AsyncButton title=\"Confirm new ",
      "app/(tabs)/today/pediatric-setup.tsx: <Notice caution> {`Session from another day. Start a new session before p",
      "app/(tabs)/today/pediatric-setup.tsx: <Notice caution> {caseWords}",
      "app/(tabs)/today/preflight.tsx: <Notice caution> <Txt> Clear all checkmarks and start a new session? Cust",
      "app/(tabs)/today/preflight.tsx: <Notice caution> Previous-day session. Start a new session before using t",
      "app/catalogue.tsx: <Notice caution icon={<SymbolGlyph icon=\"caution\" tone=\"amber\" />}> A standing caution: the amber notice with the caution ic",
      "app/file/[id].tsx: <Notice caution> Check this case on your ACGME list in the iPhone app. Do",
      "app/file/[id].tsx: <Notice caution> Confirm the unanswered details in your preparation first",
      "app/file/[id].tsx: <Notice caution> Open To finish in Log and check this case before filing.",
      "app/file/[id].tsx: <Notice caution> {`Still missing for ACGME: ${caseProblems(c).join(\", \")}",
      "app/file/[id].tsx: <Notice caution> {flow.note}",
      "app/my-checklists/[id].tsx: <Notice caution> {note}",
      "features/AcidBase.tsx: <Notice caution> Confirm sample type, timing, units and clinical context.",
      "features/AcidBase.tsx: <Notice caution> Mixed processes, sampling errors and clinical instabilit",
      "features/Anticoagulation.tsx: <Notice caution> Choosing an agent shows its hold, restart and lab check ",
      "features/DrugDetail.tsx: <Notice caution icon={<SymbolGlyph icon=\"caution\" tone=\"amber\" />}> {drug.warning}",
      "features/EntryNote.tsx: <Notice caution> {`Possible patient identifiers (${describeTaken(check.fi",
      "features/Labs.tsx: <Notice caution> Ranges are laboratory-specific examples, not treatment t",
      "features/Recovery.tsx: <Notice caution> An older version of Gas saved cases on this phone, and t",
      "features/Recovery.tsx: <Notice caution> Gas could not move your cases to its new storage yet. Th",
      "features/Recovery.tsx: <Notice caution> {caseText(problems)}",
      "features/Recovery.tsx: <Notice caution> {pending.ask}",
      "features/Recovery.tsx: <Notice caution> {pending.label}? This replaces the active data and keeps",
      "features/SiriInbox.tsx: <Notice caution> Removed before saving: {item.removed}.",
      "features/ToolPanel.tsx: <Notice caution> {`From the case: ${tool.choices ?.filter((c) => answered",
      "features/ToolPanel.tsx: <Notice caution> {`From the case: ${tool.fields .filter((f) => prefill[f.",
      "features/ToolPanel.tsx: <Notice caution> {tool.scope}",
      "features/V1CrisisEvent.tsx: <Notice caution> <Txt bold> {earlier ? \"Earlier event, started\" : \"Closed",
      "features/V1CrisisEvent.tsx: <Notice caution> Clear saved progress and restart elapsed time for this p",
      "features/V1CrisisEvent.tsx: <Notice caution> End this event and clear its active progress? The previo",
      // S-702: what the check took out of an edited plan note.
      "features/case/CasePlanNote.tsx: <Notice caution> {note}",
      "features/case/CaseSuggestions.tsx: <Notice caution> {`Suggested: ${fields.map((f) => FIELD_WORDS[f]).join(\",",
      "features/filing/CopyFields.tsx: <Notice caution> {intro ?? `ACGME's form has changed since Gas's field ma",
      "features/filing/ReconcileView.tsx: <Notice caution> No cases were found on the ACGME list page.",
      "features/log/BackupNudge.tsx: <Notice caution> {left}",
      "features/log/OlderHistory.tsx: <Notice caution> Legacy record needs reconciliation before credits are as",
      // S-096: Progress moved out of the Log tab's file. C2.3 (T-C2.3), table procedure: its other notice, and LogNotices'
      // "These notes are from your own dates", left this list for the notes below: scope on Log, not a caution.
      "features/log/ProgressView.tsx: <Notice caution> {notCountedLine(notCountedYet(acgmeCases))}",
      "features/log/QuickLogSheet.tsx: <Notice caution> {`${from(draft.reconcile ?? [])} ${(draft.reconcile ?? [",
      "features/log/QuickLogSheet.tsx: <Notice caution> {`Possible patient identifiers in the private label or n",
    ],
    // A message the caller decides from its own words: amber with the icon for a stopped Submit all, a plan that
    // still needs details, or identifiers removed on save; slate for the confirmation ("Saved.", "Added ...").
    // S-872, table procedure: about, FilingReminder and WrapUp joined from the slate list below: cases to check on the
    // ACGME list, and a reminder the phone's Settings keep away. tests/notice-tones-s872.test.ts runs each.
    when: [
      "app/(tabs)/today/about.tsx: <Notice caution={toCheck}> {message}",
      "app/case-plan.tsx: <Notice caution={message.includes(REMOVED_ON_PHONE)}> {message}",
      "app/file/[id].tsx: <Notice caution={report.startsWith(STOPPED)}> {report}",
      "app/file/[id].tsx: <Notice caution={report.startsWith(STOPPED)}> {report}",
      "app/file/[id].tsx: <Notice caution={report.startsWith(STOPPED)}> {report}",
      // S-872, table procedure: was `caution={note.includes(REMOVED)}`; lines left out of an import are a caution too.
      "app/my-checklists/index.tsx: <Notice caution={cut || note.includes(REMOVED)}> {note}",
      "app/paste-plan.tsx: <Notice caution={added.startsWith(STILL_NEEDED)}> {added}",
      "app/paste-plan.tsx: <Notice caution={added.startsWith(STILL_NEEDED)}> {added}",
      "features/ChecklistVersions.tsx: <Notice caution={note.includes(REMOVED_BEFORE_SAVING)}> {note}",
      // S-097: amber when the file made leaves something out.
      "features/ExportCases.tsx: <Notice caution={said.left}> {said.text}",
      "features/FilingReminder.tsx: <Notice caution={blocked}> {note}",
      "features/LogNotices.tsx: <Notice caution={said.left}> {said.text}",
      "features/attending/MessageAttending.tsx: <Notice caution={note.lost}> {note.said}",
      "features/case/CaseNotes.tsx: <Notice caution={said.includes(REMOVED_ON_PHONE)}> {said}",
      "features/case/SaveAsMine.tsx: <Notice appear caution={saved.removed}> {saved.note}",
      "features/log/WrapUp.tsx: <Notice appear caution={logged.check}> {logged.text}",
    ],
    // Slate: a confirmation ("CSV exported.", "Signed in.", "Local notes saved.", "Rotation added.", a tap answer
    // with its undo) or information (the pediatric workspace, AI features off, the catalogue's sample). S-872: a failure
    // that shares its message with one of these (account, add to case) is drawn as an error of its own, counted below.
    slate: [
      "app/(tabs)/log/rotations.tsx: <Notice> {message}",
      "app/(tabs)/today/index.tsx: <Notice appear> {held.text}",
      "app/(tabs)/today/pediatric-setup.tsx: <Notice> This workspace records the measurements for one case and",
      "app/account.tsx: <Notice> {said}",
      "app/account.tsx: <Notice> {said}",
      "app/board.tsx: <Notice> {note}",
      "app/catalogue.tsx: <Notice appear> A notice that answers a tap fades in over 160 ms (not wi",
      "app/catalogue.tsx: <Notice glyph={false}> A note with no mark: it holds a control in a pinned foot",
      "app/catalogue.tsx: <Notice> A note: scope or context, or what a tap did.",
      "app/my-checklists/[id].tsx: <Notice appear glyph={false}> <View style={{ flexDirection: \"row\", alignItems: \"center",
      "app/my-checklists/[id].tsx: <Notice appear> {`Deleted “${titleOf(deleted.list)}”.` + (() => { const ",
      "features/AiConsent.tsx: <Notice> {`Nothing you type or paste is sent to an AI service in ",
      "features/CaseImport.tsx: <Notice> <WholeTxt less={CARD}>{note}</WholeTxt>",
      "features/CaseSections.tsx: <Notice appear> {deletedNote(removed.item.text)}",
      "features/LogNotices.tsx: <Notice> { \"These notes are from your own dates; ACGME is the sys",
      "features/Recovery.tsx: <Notice> {message}",
      "features/SiriInbox.tsx: <Notice appear> {said}",
      "features/SiriInbox.tsx: <Notice appear> {said}",
      "features/capture/CaptureSheet.tsx: <Notice> {added}",
      "features/case/AddToCase.tsx: <Notice> {said}",
      "features/log/LogTodayButton.tsx: <Notice appear> {said}",
      "features/log/OlderLog.tsx: <Notice> {done}",
      "features/log/ProgressView.tsx: <Notice> {`US ACGME minimum experiences, effective July 2026. Pro",
      "features/schedule/ConnectSchedule.tsx: <Notice> {message}",
    ],
    // The rose error alert (accessibilityRole alert), counted per file.
    error: {
      "app/(tabs)/or/block-checklist.tsx": 1,
      // S-463: one is a refused tick, said under its own step; S-730: the other a refused copy, above its button.
      "app/(tabs)/or/crisis/[protocolId].tsx": 2,
      // S-596: glove mode or OR-dim, a choice the phone could not save. S-728: a store that could not be read is
      // features/StoreHealth.tsx's to say, on every page.
      "app/(tabs)/or/index.tsx": 1,
      // U4.1 (S-085): a delete the phone refused, said on Plan where the case shows again (S-139).
      "app/(tabs)/plan/index.tsx": 1,
      // U3.7 fix pass (S-083): the second is Preferences' main site or usual attending refused as patient
      // information (content/onboarding.ts homeName: the log sheet's typedProblem, drawn as QuestionCard draws it).
      "app/(tabs)/today/about.tsx": 3,
      "app/(tabs)/today/preflight.tsx": 1,
      // S-318: a tick on a v1.0.0-only crisis page that the phone could not save.
      "app/appstore/crisis/[protocolId].tsx": 1,
      // S-872: a new sign-in code that was refused.
      "app/account.tsx": 1,
      // S-841, table procedure: new; a typed rotation name refused as patient information, as QuestionCard draws it.
      "app/(tabs)/log/rotations.tsx": 1,
      "app/board.tsx": 1,
      // C3.7 (T-C3.7), table procedure: was 1; the second is the reason under the sample of a wrong field.
      "app/catalogue.tsx": 2,
      "app/file/[id].tsx": 3,
      "features/AcidBase.tsx": 1,
      "features/Anticoagulation.tsx": 1,
      // S-098: a weight outside the field's range (flag doseForWeight, off).
      "features/DoseForWeight.tsx": 1,
      // S-237: a Resume that the phone could not save.
      "features/EarlierEvent.tsx": 1,
      // S-596: a favourite the phone could not save, said on the page under the star.
      "features/FavoriteIcon.tsx": 1,
      "features/Feedback.tsx": 1,
      // S-872: a Sunday reminder the phone could not save.
      // S-888 (11), table procedure: was 1; the end-of-shift reminder is the second, refused the same way.
      "features/FilingReminder.tsx": 2,
      "features/LogFlow.tsx": 1,
      // S-437: the second is, at large text, the reason over the lists; the footer says only what was refused
      // (S-733: "Not deleted.").
      "features/log/QuickLog.tsx": 3,
      "features/log/QuickLogSheet.tsx": 1,
      // s5-a (U5.2), S-316: why Save (the detailed form) or Calculate (malignant hyperthermia) was refused.
      // C3.6d (S-888, 90), table procedure: was 1; the reason under the first run's own box is the second.
      "features/Refused.tsx": 2,
      "features/StoreHealth.tsx": 3,
      // C2.3: in the pinned tray it leaves its mark out from ACCESSIBILITY_SCALE (glyph; notice-panel-c23.test.ts).
      "features/ToolPanel.tsx": 1,
      // U3.x (S-169): Today's training card refusing a main site that looks like patient information (content/onboarding.ts
      // homeName, the first-run sheet's rule and notice).
      "features/TrainingSetup.tsx": 1,
      // S-318: a new event the phone could not start.
      "features/V1CrisisEvent.tsx": 1,
      // U3.2 fix (S-082): the third is the field's Paste text button's failed read ("Paste directly into the field."),
      // which AsyncButton drew from the kit before Paste became a borderless text button.
      "features/capture/CaptureSheet.tsx": 3,
      // S-872: a message to the attending that could not be copied or shared.
      "features/attending/MessageAttending.tsx": 1,
      // S-872, table procedure: was 1; the second is ticked items that could not be added.
      "features/case/AddToCase.tsx": 2,
      "features/case/AskChoice.tsx": 1,
      "features/case/CaseNotes.tsx": 2,
      "features/case/DoseToNotes.tsx": 2,
      // S-523: why a word changed on the match card was not saved.
      "features/filing/MatchCardView.tsx": 1,
      "features/log/OlderLog.tsx": 1,
      // S-897, table procedure: was the button's own notice; why a Save of the starting totals was refused, at its row.
      "features/log/StartingTotalsSheet.tsx": 1,
      "features/log/WrapUp.tsx": 1,
      // U3.7 fix pass (S-083): the first-run sheet's Done refusing a site or attending that looks like patient
      // information.
      "features/welcome/FirstRunSheet.tsx": 1,
      "components/flow/QuestionCard.tsx": 1,
    },
  });
  // The words each `when` notice is decided by are the words its own file writes into the message.
  const flat = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8").replace(/\s+/g, " ");
  assert.ok(flat("app/file/[id].tsx").includes('const STOPPED = "Submit all stopped";'), "a stopped Submit all is known by these words");
  assert.ok(flat("content/acgme/filingRun.ts").includes("`Submit all finished: ${filedOf(batch)}.`"), "the one report that is not a stop");
  const paste = flat("app/paste-plan.tsx");
  assert.ok(paste.includes('const STILL_NEEDED = "Still needed: ";'), "an owed detail is known by these words");
  assert.equal(paste.match(/setAdded\(`\$\{STILL_NEEDED\}\$\{r\.problems\.join\(", "\)\}`\);/g)?.length, 2);
  const plan = flat("app/case-plan.tsx");
  assert.ok(plan.includes('const REMOVED_ON_PHONE = "Removed on this phone: ";'), "words removed from a case plan are known by these words");
  assert.ok(plan.includes("found.length ? ` ${REMOVED_ON_PHONE}${describeTaken(found)}.` : \"\";"), "a case plan's saved line names what was removed");
  const notes = flat("features/case/CaseNotes.tsx");
  assert.ok(notes.includes('const REMOVED_ON_PHONE = "Removed on this phone: ";'), "words removed from a note are known by these words");
  assert.ok(notes.includes("removed ? `Saved. ${REMOVED_ON_PHONE}${removed}.` : \"Saved.\","), "a note's saved line names what was removed");
  const lists = flat("app/my-checklists/index.tsx");
  assert.ok(lists.includes('const REMOVED = "Removed: ";'), "words removed from a checklist are known by these words");
  assert.ok(lists.includes("? ` ${REMOVED}${describeTaken(removed)}.`"), "the checklist's line names what was removed");
  assert.ok(lists.includes("skippedText(skipped), ); setCut(skipped > 0);"), "and is a caution when lines were left out (S-872)");
  const versions = flat("features/ChecklistVersions.tsx");
  assert.ok(versions.includes('const REMOVED_BEFORE_SAVING = "Removed before saving: ";'), "words removed from a version are known by these words");
  assert.ok(versions.includes("? `${what} ${REMOVED_BEFORE_SAVING}${describeTaken(removed)}.`"), "the version's line names what was removed");
  const save = fs.readFileSync(path.join(root, "features/case/SaveAsMine.tsx"), "utf8");
  assert.match(save, /removed: removed\.length > 0,/, "caution only when identifiers were removed");
});

test("U2.3c fix 7 (D-60): amber reached through the caution role always draws the caution icon; a missing input is not a caution", () => {
  const flat = (rel: string) => uncommented(fs.readFileSync(path.join(root, rel), "utf8")).replace(/\s+/g, " ");
  const hidden = 'accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden';
  // A tool chip that still needs an input (the case page's tool row, an item's chips) keeps the action's colour like
  // its siblings and says "add weight" in its secondary words: a missing input is not a hazard (U2.3c final fix).
  const chip = flat("components/flow/ToolChip.tsx");
  assert.ok(chip.includes('const c = roles(t)[suggested ? "suggested" : "action"];'), "a chip that needs an input keeps the action");
  assert.doesNotMatch(chip, /caution|t\.warning|amber/);
  assert.ok(chip.includes("needs ? `add ${needs}` : detail,"), "the words say what to add");
  // Deep dive: Pitfall and Sources differ are the caution role, and the caution icon comes before their word.
  const dive = flat("components/flow/DeepDive.tsx");
  assert.ok(dive.includes('pitfall: { word: "Pitfall", role: "caution" },'), "Pitfall is the caution role");
  assert.ok(dive.includes('differ: { word: "Sources differ", role: "caution" },'), "Sources differ is the caution role");
  assert.ok(
    // C2.1 (T-C2.1), table procedure: was `<AlertCircle size={18} ...>`, here and below; the map's caution, hidden by Icon.
    dive.includes(`{k.role === "caution" ? ( <View ${hidden}> <Icon name="caution" color={c.ink} weight="medium" /> </View> ) : null} <View style={{ flex: 1 }}>`),
    "the caution icon comes before a pitfall's or a disagreement's word",
  );
  // Evidence badge: "Sources differ" draws the caution icon in place of the bars.
  const badge = flat("components/flow/EvidenceBadge.tsx");
  assert.ok(badge.includes("const c = differ ? roles(t).caution : t.tones[e.tone];"), "Sources differ takes the caution role");
  assert.ok(badge.includes(`{differ ? ( <View ${hidden}> <Icon name="caution" size={16} color={c.ink} /> </View> ) : null}`), "Sources differ draws the caution icon");
  // Log confirm card: an owed field's "Not set" follows the caution icon, as the needs and fault lines do.
  const confirm = flat("components/flow/LogConfirmCard.tsx");
  assert.ok(confirm.includes('<Icon name={role === "success" ? "done" : "caution"} color={r[role].ink} weight="medium" />'), "the needs and fault lines draw the caution icon");
  assert.ok(confirm.includes('{row.missing ? <Icon name="caution" size={16} color={r.caution.ink} /> : null}'), "Not set follows the caution icon");
  // Case card: C2.7 (T-C2.7), table procedure: was the rail's `role=`, amber only with the owed line. The tube is never
  // amber: it is told that something is owed, so a whole count is not drawn as finished, and the owed line alone says it.
  const card = flat("components/flow/CaseCard.tsx");
  assert.ok(card.includes('<Rail done={done} total={total} owed={!!needs} full={stage === "filed"} />'), "the tube knows of the owed line, and takes no role");
  assert.doesNotMatch(flat("components/flow/Rail.tsx"), /caution|warning|amber|role=/);
  assert.ok(card.includes("{needs ? ( <View style={{ flexDirection: \"row\", alignItems: \"center\", gap: 4 }}> <Icon name=\"caution\" size={16} color={r.caution.ink} />"), "the owed line draws the caution icon");
});

/**
 * U2.3c fix 7 (S-133, D-12, D-60): the v1.0.0 App Store screens (app/appstore) keep their words and numbers, and take
 * the same colour rule as the 2.0 screens through the legacy palette's names: no purple (Suggested only), no orange or
 * blue colour code, red (Colors.emergency) only on the crisis screens, and amber (Colors.warning) only as a caution
 * next to the caution icon (AlertCircle, or airway's CautionIcon, within 200 characters, comments dropped). Each amber
 * reference with no icon that close is listed here with where its icon is drawn; anything new fails until it is argued
 * for and listed.
 */
test("U2.3c fix 7 (D-60): the v1 screens have no purple, orange or blue code; red only on crisis screens; amber only with the caution icon", () => {
  const v1Files = walk(path.join(root, "app/appstore")).map((f) => path.relative(root, f).split(path.sep).join("/"));
  const out: Record<string, { emergency?: number; bareWarning?: number }> = {};
  for (const rel of v1Files) {
    const src = uncommented(fs.readFileSync(path.join(root, rel), "utf8")).replace(/\s+/g, " ");
    assert.equal(src.match(/Colors\.purple\w*/g)?.length ?? 0, 0, `${rel}: purple means Suggested only`);
    assert.equal(src.match(/Colors\.(orange|blue)\w*/g)?.length ?? 0, 0, `${rel}: no orange or blue colour code`);
    const emergency = src.match(/Colors\.emergency\w*/g)?.length ?? 0;
    const bareWarning = [...src.matchAll(/Colors\.warning\w*/g)].filter(
      (m) => !/<(AlertCircle|CautionIcon)\b/.test(src.slice(Math.max(0, (m.index ?? 0) - 200), (m.index ?? 0) + 200)),
    ).length;
    if (emergency || bareWarning) out[rel] = { ...(emergency ? { emergency } : {}), ...(bareWarning ? { bareWarning } : {}) };
  }
  assert.deepEqual(out, {
    // MH protocol page: the header, the dantrolene card, critical steps (number, words and AlertCircle).
    "app/appstore/crisis/[protocolId].tsx": { emergency: 11 },
    // Crisis list: the MH hotline card and every protocol card (all crisis protocols, one colour).
    "app/appstore/crisis/index.tsx": { emergency: 5 },
    // Airway: the three tier colour lists (Mallampati IV, HIGH RISK, High Risk OSA); every place a high tier is drawn
    // shows CautionIcon (the banner's AlertCircle, the grade row, the backup card, the STOP-BANG line and badge).
    // S-141: and the abnormal answer of an examination row (its fill, line and words), after its CautionIcon.
    "app/appstore/airway.tsx": { bareWarning: 6 },
    // Calculators: PONV levelColor; High draws AlertCircle beside "High Risk" (the test above).
    "app/appstore/calculators.tsx": { bareWarning: 1 },
    // References: the Contraindications title style, drawn after its AlertCircle.
    "app/appstore/references.tsx": { bareWarning: 1 },
  });
  // The colour codes the reviewer named, each to slate, the accent or a caution (U2.3c fix 7).
  const flat = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8").replace(/\s+/g, " ");
  const refs = flat("app/appstore/references.tsx");
  assert.ok(refs.includes("function getCategoryColor(_category: string, Colors: LegacyColors): string { return Colors.textSecondary; }"), "every drug category is slate");
  assert.ok(refs.includes("function getCategoryMutedColor(_category: string, Colors: LegacyColors): string { return Colors.cardElevated; }"), "every category chip is on a raised fill");
  assert.doesNotMatch(refs, /\n?\s*color: Colors\.\w+, items:/, "lab sections carry no colour");
  const peds = flat("app/appstore/pediatric.tsx");
  assert.doesNotMatch(peds, /<InfoRow [^>]*color=/, "no dose row is colour-coded by drug");
  assert.equal(peds.match(/<ResultCard [^>]*color=\{Colors\.textPrimary\} \/>/g)?.length, 4);
  const crisis = flat("app/appstore/crisis/index.tsx");
  assert.ok(crisis.includes("color={Colors.emergency}"), "every protocol card is the crisis colour");
  assert.doesNotMatch(crisis + flat("app/appstore/crisis/[protocolId].tsx"), /resolveV1Color/);
  const airway = flat("app/appstore/airway.tsx");
  assert.ok(airway.includes("color={Colors.accent} />"), "Mallampati's selected segment is the accent");
});

test("S-141 (D-60): an abnormal airway answer is a caution with its icon; a pearl and Today's filing row are slate", async (t) => {
  const { data } = appStores(t, new Disk());
  // The v1 airway page: Short, Limited, Limited and Class III are marked, their normal answers are not.
  const named: any = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : undefined) });
  const s = screen("app/appstore/airway.tsx", data, {
    "components/ui/legacyPalette": { useLegacyStyles: (make: any) => ({ Colors: named, styles: make(named) }) },
    "features/V1Frame": { V1Title: "V1Title", V1Text: "Text", useTitleOnScroll: () => ({}) },
  });
  const answers = ["Short (<6 cm)", "Limited (<3 cm)", "Limited", "Class III (cannot)", "Normal (>6 cm)", "Full ROM"];
  const cautions = (title: string) => {
    const at = s.draw().find((n) => n.type === "Pressable" && textIn(n) === title)!;
    at.props.onPress();
    const node = s.draw().find((n) => n.type === "Pressable" && textIn(n) === title)!;
    const parts = nodes(node);
    const colour = Object.assign({}, ...parts.find((n) => n.type === "Text")!.props.style.filter(Boolean)).color;
    return [parts.some((n) => n.type === "AlertCircle"), colour];
  };
  assert.deepEqual(answers.map(cautions), [...Array(4).fill([true, "warning"]), ...Array(2).fill([false, "accent"])]);

  const flat = (rel: string) => uncommented(fs.readFileSync(path.join(root, rel), "utf8")).replace(/\s+/g, " ");
  assert.ok(flat("components/flow/DeepDive.tsx").includes('pearl: { word: "Pearl", role: "neutral" },'), "a pearl is not an action");
  assert.doesNotMatch(flat("features/FilingReminder.tsx"), /amber|warning|AlertCircle/, "cases ready to file are no hazard");
});

/**
 * U2.3c final fix (D-60): teal is the action. The accent (t.accent, theme.accent and the v1 palette's Colors.accent*)
 * may colour a control: a button's fill, a selected tab or segment, a slider's track and thumb, a checkbox, a link or
 * back chevron, a focus ring, a toggle that is on. It does not colour a value (a result number, a dose, a maximum), so
 * a value is plain text. Each file that uses the accent is pinned here with its count and what it colours, comments
 * dropped, so a new use fails until it is argued for and listed. The v1 screens (app/appstore) are read line by line
 * below: there every accent sits on a slider or on a style whose name ends in Active, or is one of the two listed.
 */
const accentPattern = /\bt\.accent\b|\btheme\.accent\b|Colors\.accent\w*/g;
function accentCounts(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const d of dirs)
    for (const f of walk(path.join(root, d))) {
      const rel = path.relative(root, f).split(path.sep).join("/");
      if (excluded(rel)) continue;
      const n = (uncommented(fs.readFileSync(f, "utf8")).match(accentPattern) ?? []).length;
      if (n) out[rel] = n;
    }
  return out;
}

test("U2.3c final fix (D-60): the accent colours controls only, never a value", () => {
  // C1.2: the filled primary is the one accentFill in the app's own code; its label is the one onAccentFill.
  const fills: Record<string, number> = {};
  for (const d of dirs)
    for (const f of walk(path.join(root, d))) {
      const rel = path.relative(root, f).split(path.sep).join("/");
      if (excluded(rel)) continue;
      const n = (uncommented(fs.readFileSync(f, "utf8")).match(/\bt\.(accentFill|onAccentFill)\b/g) ?? []).length;
      if (n) fills[rel] = n;
    }
  // C2.2 (T-C2.2), table procedure: was Button and the catalogue alone. A switch that is on is the
  // same filled control: its track, the knob on it, and the system switch's track on the iPhone.
  // C2.P (S-853), table procedure: also the weekly review. Its bar for a day with cases is a
  // filled mark, so it takes the filled primary's teal (its File button's), not the text's.
  // C2.7 (T-C2.7), table procedure: the weekly review was here with 1; its bars stand on the instrument panel and take the
  // panel's own teal mark (tests/signatures-c27.test.ts holds its contrast).
  // C2.2 (round 3 read), table procedure: also Today's bars of the same week, so one week has one teal in dark.
  assert.deepEqual(fills, { "components/ui/Button.tsx": 2, "components/ui/SwitchRow.tsx": 3, "app/catalogue.tsx": 2, "features/today/TodayCharts.tsx": 1 });
  const button = uncommented(fs.readFileSync(path.join(root, "components/ui/Button.tsx"), "utf8")).replace(/\s+/g, " ");
  assert.match(button, /: danger \? t\.danger : t\.accentFill;/);
  assert.match(button, /: danger \? t\.bg : t\.onAccentFill,/);
  assert.deepEqual(accentCounts(), {
    // Controls: the button's selected outline, the plain (text) button's text (U3.3 fix), and the web focus ring's
    // colour, the focused field's colour (U3.3 fix, native feel). C1.2 (T-C1.2), table procedure: was 4; the filled
    // primary's ground is now t.accentFill with an onAccentFill label (pinned below), the same hex in light.
    "components/ui/Button.tsx": 3,
    // Controls: the selected checkbox's line and tick.
    "components/ui/Check.tsx": 2,
    // Control: the focused field's ring.
    "components/ui/Field.tsx": 1,
    // Control: the focused search field's border (Library's, U4.4, and SearchField, U4.7 fix 4), and the caret and
    // the web focus ring of every field. C2.2 (T-C2.2), table procedure: was Discovery 1 and clinical 1, one border each; both take the one search well.
    "components/ui/useSearchWell.ts": 5,
    // Controls: the "Type a value" / "Use slider" link and the slider's thumb.
    "components/ui/AdaptiveSlider.tsx": 2,
    // Control: the toast's action (Undo).
    "components/ui/Toast.tsx": 1,
    // Control (S-200 fix, rule 4): the crisis protocol page's open Sources group, each source's "Open authoritative
    // source" link (its text only, the header Back control's tint; no fill, no border).
    "components/ui/CitationPanel.tsx": 1,
    // Controls: the back chevron and its title (S-667: the bar's Back is its own file, shared with the v1 pages).
    "components/ui/BarBack.tsx": 2,
    // Controls: the stack's back button tint; the navigation theme's primary (links, the selected tab).
    "components/ui/MotionStack.tsx": 1,
    "components/ui/navTheme.ts": 1,
    "app/appstore/_layout.tsx": 1,
    // Controls: the selected tab's tint (web tab bar and the iPhone native tabs' tint, icon and label).
    "app/(tabs)/_layout.tsx": 1,
    "components/shell/NativeShellTabs.ios.tsx": 3,
    // Not a colour on screen: the root layout's effect dependency list, which re-applies the system colours.
    "app/_layout.tsx": 1,
    // Controls: Today's "Paste or type a case" button, its outline and icon.
    "app/(tabs)/today/index.tsx": 2,
    // Controls: the favourite star when on (pinned above), the note button when a note exists. C2.1 (T-C2.1), table
    // procedure: was 2 (the line and the fill); the filled star takes the one colour.
    "features/FavoriteIcon.tsx": 1,
    "features/EntryNote.tsx": 1,
    // Control: the sheet's close link ("Close" or "Keep editing").
    "features/CaseEditorSheet.tsx": 1,
    // Control (U3.2 fix, S-082): Start a case's Paste text button under the note field (its label and clipboard symbol,
    // and the iPhone system paste button's foreground).
    "features/capture/CaptureSheet.tsx": 1,
    // Control (U3.4, S-058): the filing copy list's borderless Copy text button on each value row (its word only; the
    // value itself is plain text).
    "features/filing/CopyFields.tsx": 1,
    // C2.2 (T-C2.2), table procedure: LogConfirmCard was 2, the Emergency switch's track; the switch moved to SwitchRow and
    // its track is accentFill, the filled control's own token (counted above).
    // Control (U3.7 review fix, S-083): the sample case row's trailing Dismiss text button (its word only; the row's
    // words and icon are slate).
    "features/case/SampleRow.tsx": 1,
    // C3.6c (T-C3.6), table procedure: the first-run sheet was here with 1, for a Skip of its own in a bar of its own. Its leading
    // button is CaseEditorSheet's now, the kit's, as every sheet's is.
    // Control (U4.8 fix, hierarchy, S-092): the "Clear shared values" text link at the end of a calculator's first
    // shared-value chip row (its word only; the chip and its value are the text colour, its time muted).
    "features/SharedValueChips.tsx": 1,
    // Control: the label overlay slider's track.
    "features/BlockImages.tsx": 1,
    // Catalogue: the Corners sample's outline (a sample of the radius tokens, not a meaning).
    "app/catalogue.tsx": 1,
    // Not a control, listed for the owner (U2.3c final fix): Today's charts (the line and a logged day's bar)
    // and the case date banner's illustration (one window lit). Data marks and an
    // illustration in the app's colour, not a value written in teal.
    // C2.4 (T-C2.4): two illustrations more, the empty states' drawings and Gas's mark (its float). Neither holds a value.
    "components/ui/spots.tsx": 1,
    "components/ui/GasMark.tsx": 1,
    // C2.7 (T-C2.7), table procedure: new; the same float on a case's flow tube. The number is in the words beside it.
    "components/flow/Rail.tsx": 1,
    // C2.2 (round 3 read), table procedure: was 2; the week's bars take the filled mark's teal (above), the ring keeps this.
    "features/today/TodayCharts.tsx": 1,
    "components/ui/CaseDateBanner.tsx": 1,
    // v1 screens: sliders and selected tabs, chips, toggles and checkboxes (the line-by-line check below).
    "app/appstore/calculators.tsx": 42,
    "app/appstore/pediatric.tsx": 7,
    "app/appstore/airway.tsx": 15,
    "app/appstore/references.tsx": 2,
    "app/appstore/crisis/[protocolId].tsx": 3,
  });
  // The values this fix took out of teal: the result card's number, the antibiotic dose and the local anaesthetic
  // maximum (each now the plain text colour, like the values beside them).
  const result = fs.readFileSync(path.join(root, "components/ui/Result.tsx"), "utf8").replace(/\s+/g, " ");
  assert.ok(result.includes("color: t.text, // U1.6"), "the result number is plain text");
  const calc = fs.readFileSync(path.join(root, "app/appstore/calculators.tsx"), "utf8").replace(/\s+/g, " ");
  assert.ok(calc.includes("concValue: { ...textRoles.cardTitle, fontVariant: ['tabular-nums'], color: Colors.textPrimary },"), "the concentration is plain text");
  assert.ok(calc.includes("abxValue: { ...textRoles.cardTitle, fontVariant: ['tabular-nums'], color: Colors.textPrimary },"), "the antibiotic dose is plain text");
  assert.ok(calc.includes("<Text style={styles.abxValue}>{hasPCNAllergy ? proc.altPCN : `${proc.dose}"), "the dose is plain like the timing");
  // v1, line by line: a slider's track or thumb, or a style named for a selected control (…Active), else listed.
  const other: string[] = [];
  for (const rel of walk(path.join(root, "app/appstore")).map((f) => path.relative(root, f).split(path.sep).join("/")))
    for (const line of uncommented(fs.readFileSync(path.join(root, rel), "utf8")).split("\n"))
      if (/Colors\.accent/.test(line) && !/(minimumTrackTintColor|thumbTintColor)=\{Colors\.accent\}/.test(line) && !/^\s*\w+Active: \{/.test(line))
        other.push(`${rel}: ${line.trim()}`);
  assert.deepEqual(other, [
    // Control: Mallampati's selected segment (pinned above).
    "app/appstore/airway.tsx: <SegmentedControl options={['I', 'II', 'III', 'IV']} selected={mallampati} onChange={setMallampati} color={Colors.accent} />",
    // Not a control, listed for the owner: the MH protocol's step number badge, red for a critical step and the
    // accent for the others (a list marker, not a value).
    "app/appstore/crisis/[protocolId].tsx: { backgroundColor: step.isCritical ? Colors.emergency : Colors.accent },",
  ]);
});

/**
 * U2.3c final fix (D-60): a colour written as a hex literal bypasses every name the tests above read, so each one
 * outside the palettes is listed here by file. constants/theme.ts and constants/colors.ts are the palettes (the
 * light, dark, increased-contrast and OR-dim tokens; the v1 palette) and are where colours are defined.
 */
test("U2.3c final fix (D-60): hex colours only in the palettes and the listed places", () => {
  const out: Record<string, string[]> = {};
  for (const d of dirs)
    for (const f of walk(path.join(root, d))) {
      const rel = path.relative(root, f).split(path.sep).join("/");
      if (excluded(rel) || rel === "constants/theme.ts" || rel === "constants/colors.ts") continue;
      const found = uncommented(fs.readFileSync(f, "utf8")).match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
      if (found.length) out[rel] = [...new Set(found.map((h) => h.toUpperCase()))].sort();
    }
  assert.deepEqual(out, {
    // The block image viewer: always dark, whatever the scheme, so a photo or scan reads the same. Black ground
    // (#000, #000000), white title and selected chip (#FFFFFF), an unselected chip (#2A2A2A), grey side labels and
    // captions (#BBBBBB, "Mirrored · text reversed" included: amber would call it a caution).
    "features/BlockImages.tsx": ["#000", "#000000", "#2A2A2A", "#BBBBBB", "#FFFFFF"],
    // The printable case export (an HTML file the resident shares): near-black text and grey table rules.
    "content/acgme/exportCases.ts": ["#111", "#BBB"],
    // The fill script on ACGME's own page: the outline around the field Gas is about to fill (outside Gas's screens;
    // listed for the owner, U2.3c final fix).
    "content/acgme/fillScript.ts": ["#D97706"],
  });
});

test("S-144: every assert.ok in this file says what failed", () => {
  // With no message, Node builds one by parsing this long file again, which once held a run for minutes (S-858).
  const own = ts.createSourceFile(__filename, fs.readFileSync(__filename, "utf8"), ts.ScriptTarget.Latest, true);
  const bare: number[] = [];
  let all = 0;
  const visit = (n: ts.Node): void => {
    if (ts.isCallExpression(n) && /^assert(\.ok)?$/.test(n.expression.getText())) {
      all++;
      if (n.arguments.length < 2) bare.push(own.getLineAndCharacterOfPosition(n.getStart()).line + 1);
    }
    n.forEachChild(visit);
  };
  visit(own);
  assert.ok(all > 60, `${all} calls read`);
  assert.deepEqual(bare, [], "lines with no message");
});
