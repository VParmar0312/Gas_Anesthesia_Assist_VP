/**
 * C2.7 (T-C2.7; S-126 item 1, S-859 item 3, S-862 item 5, S-870 item 10): the flow tube, the FlowBar, the fraction and the
 * instrument panel on the app's own screens. The parts are drawn by their own code (tests/helpers/screen.ts), which lays
 * nothing out: where the float stands on a phone is in the web gate's pictures. Synthetic data only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { AX1, contrastRatio, increasedContrast, metrics, orDim, palettes, panelPalette, textRoles, tube, type Palette } from "../constants/theme";
import { checklistsForLabel } from "../content/boardChecklists";
import { checklistFor } from "../content/caseChecklists";
import { DEPTHS } from "../content/caseSections";
import { startFromText, toggleCaseItem, type GasCase } from "../content/caseWorkspace";
import * as caseMotion from "../features/caseMotion";
import * as caseViews from "../features/case/caseView";
import * as planModel from "../features/plan/planModel";
import * as flowModel from "../components/flow/model";
import { Disk } from "./helpers/iosStorage";
import { appStores, DRAWN, nodes, screen, textIn, textSize } from "./helpers/screen";

const root = join(__dirname, "..");
/** components/ui/Row.tsx: the text size from which a line's parts stack. */
const ACCESSIBILITY_SCALE = Number(/ACCESSIBILITY_SCALE = ([\d.]+);/.exec(readFileSync(join(root, "components/ui/Row.tsx"), "utf8"))![1]);
const read = (p: string) => readFileSync(join(root, p), "utf8");
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const files = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((n) => {
    const p = join(dir, n);
    return statSync(join(root, p)).isDirectory() ? files(p) : /\.tsx$/.test(n) ? [relative(root, join(root, p))] : [];
  });
const SIX: [string, Palette][] = (
  [["light", palettes.light], ["dark", palettes.dark], ["OR-dim", orDim]] as [string, Palette][]
).flatMap(([name, p]) => [[name, p], [`increased ${name}`, increasedContrast(p)]] as [string, Palette][]);

const drawnIn = (p: Palette) => ({
  "components/ui": { useTheme: () => p, useGlove: () => false, Appear: "Appear" },
  "components/ui/NumeralFace": { useNumeralFace: () => ({ fontFamily: "face" }) },
  "components/flow/model": flowModel,
});
const draw = (part: "Rail" | "FlowBar" | "Fraction", props: object, p: Palette = palettes.light) =>
  screen(`components/flow/${part}.tsx`, {} as never, drawnIn(p)).draw(part, props);
/** The level or the float of a tube by its own code, on the kit's Level, which is only a name here. */
const drawMoving = (part: "RailFill" | "FloatTravel", props: object) => screen("components/flow/SectionMotion.tsx", {} as never, { "components/ui/Motion": { MotionLevel: "MotionLevel" } }).draw(part, props);
const NOW = new Date("2026-12-10T12:00:00Z");
/** A synthetic case with its whole checklist, nothing ticked. */
const lapChole = (): GasCase =>
  startFromText(
    "Lap chole", "2026-12-10", { yearInProgram: 1, site: "Main OR" }, [], "case-1", NOW,
    checklistFor, (id) => id, (l) => checklistsForLabel(l).map((k) => k.setupId),
  )!.case;
const has = (tree: ReturnType<typeof draw>, type: string) => tree.some((n) => n.type === type);

test("the float is at least 3:1 on every track it stands on, as both are drawn, in light, dark, OR-dim and increased contrast", () => {
  for (const [name, p] of SIX)
    for (const [across, ground] of [[false, p.raised], [true, p.flowTrack]] as const) {
      const tree = draw("Rail", { done: 0, total: 4, across }, p);
      const what = `${name}: ${across ? "the page's bar" : "a card's tube"}`;
      const track = tree[0].props.style.backgroundColor;
      const float = tree[tree.findIndex((n) => n.type === "FloatTravel") + 1].props.style.backgroundColor;
      assert.deepEqual([track, float], [ground, p.accent], what);
      assert.ok(contrastRatio(float, track) >= 3, `${what} ${contrastRatio(float, track).toFixed(2)}`);
    }
});

test("the instrument panel is drawn in hero, a card's corner and the palette's edge, and hands what it holds its own palette", () => {
  for (const [name, p] of SIX) {
    const tree = screen("components/ui/InstrumentPanel.tsx", {} as never, { "components/ui/theme": { useTheme: () => p, PaletteContext: { Provider: "Provider" } } })
      .draw("InstrumentPanel", { children: "inside" });
    assert.deepEqual(tree.map((n) => n.type), ["Provider", "View"], name);
    assert.equal(tree[0].props.value, panelPalette(p), name);
    const { backgroundColor, borderRadius, borderWidth, borderColor } = tree[1].props.style;
    assert.deepEqual([backgroundColor, borderRadius, borderWidth, borderColor], [p.hero, metrics.radius.card, p.containerEdge, p.line], name);
    // The words and the button's fill on the ground that is drawn, not on the one the palette says.
    const inside = tree[0].props.value as Palette;
    const words = name.startsWith("increased") ? 7 : 4.5;
    for (const ink of ["text", "muted"] as const) assert.ok(contrastRatio(inside[ink], backgroundColor) >= words, `${name}: ${ink}`);
    assert.ok(contrastRatio(inside.accentFill, backgroundColor) >= 3, `${name}: its button`);
  }
});

test("the instrument panel's words are 4.5:1 (7 in increased contrast), and its mark 3:1 on the ground and on its track", () => {
  for (const [name, p] of SIX) {
    const panel = panelPalette(p);
    const words = name.startsWith("increased") ? 7 : 4.5;
    for (const ink of ["text", "muted"] as const) assert.ok(contrastRatio(panel[ink], panel.bg) >= words, `${name}: ${ink}`);
    assert.ok(contrastRatio(panel.onAccentFill, panel.accentFill) >= words, `${name}: the label of its button`);
    for (const ground of [panel.bg, p.panel.track]) assert.ok(contrastRatio(p.panel.mark, ground) >= 3, `${name}: the mark on ${ground}`);
    assert.deepEqual([panel.bg, panel.text, panel.muted, panel.accentFill], [p.hero, p.onHero, p.heroMuted, p.panel.mark], name);
    assert.equal(panelPalette(p), panel, "one kept object, so what reads it draws again only when the colours change");
  }
});

test("a tube has its float at 0 of n, at some and at n of n; with nothing to count, and once filed, it has none", () => {
  const at = (props: object) => {
    const tree = draw("Rail", props);
    return [has(tree, "FloatTravel"), tree.find((n) => n.type === "RailFill")?.props.f ?? "filed"];
  };
  assert.deepEqual(at({ done: 0, total: 4 }), [true, 0]);
  assert.deepEqual(at({ done: 2, total: 4 }), [true, 0.5]);
  assert.deepEqual(at({ done: 4, total: 4 }), [true, 1]);
  assert.deepEqual(at({ done: 0, total: 0 }), [false, 0]);
  assert.deepEqual(at({ done: 12, total: 12, full: true }), [false, "filed"]);
  assert.deepEqual(at({ done: 0, total: 0, full: true }), [false, "filed"]);
});

// C3.7 (T-C3.7, S-888 item 35), table procedure: was "a tube is measured only where a float is drawn". The way of the level is the box it
// moves in, so no tube is measured at all.
test("no tube is measured, with a float or without, so a page of Log cards measures none", () => {
  const measured = (props: object) => draw("Rail", props).some((n) => n.props.onLayout !== undefined);
  assert.deepEqual([0, 2, 4].map((done) => measured({ done, total: 4 })), [false, false, false]);
  assert.equal(measured({ done: 0, total: 4, across: true }), false, "the FlowBar piece that holds the float");
  for (const part of ["RailFill", "FloatTravel"] as const) assert.ok(drawMoving(part, { f: 0.5, across: false, size: 14, style: {} }).every((n) => n.props.onLayout === undefined), part);
  assert.equal(measured({ done: 0, total: 0 }), false, "nothing to count");
  assert.equal(measured({ done: 0, total: 0, full: true }), false, "filed");
  assert.equal(measured({ done: 12, total: 12, full: true }), false, "filed, with a count");
  assert.equal(measured({ done: 0, total: 4, across: true, float: false }), false, "a FlowBar piece without the float");
});

test("a level is slate until the count is whole with nothing owed; then, and once filed, it is the success ink", () => {
  for (const [name, p] of SIX) {
    const ink = (props: object) => {
      const tree = draw("Rail", props, p);
      return tree.find((n) => n.type === "RailFill")?.props.style.backgroundColor ?? tree[0].props.style.backgroundColor;
    };
    assert.equal(ink({ done: 2, total: 4 }), p.tones.slate.ink, name);
    assert.equal(ink({ done: 4, total: 4, owed: true }), p.tones.slate.ink, `${name}: something is owed`);
    assert.equal(ink({ done: 4, total: 4 }), p.tones.green.ink, name);
    assert.equal(ink({ done: 0, total: 0, full: true }), p.tones.green.ink, name);
  }
});

test("the float is a 10-pt disc with a 2-pt ring in its ground's colour, over the middle of the tube, and nothing cuts it", () => {
  for (const across of [false, true]) {
    const tree = draw("Rail", { done: 1, total: 4, across });
    // C3.7 (S-888 item 35), table procedure: the places were in the float's own style and in the tube's padding. The float hangs on the leading edge
    // of a box as long as the way of the level, half a float short of the tube at both ends.
    const at = tree.findIndex((n) => n.type === "FloatTravel");
    const [level, own] = drawMoving("FloatTravel", { ...tree[at].props, children: null });
    const [box, disc] = [own.props.style, tree[at + 1].props.style];
    assert.deepEqual([box.width, box.height, disc.width, disc.height], [14, 14, tube.float, tube.float]);
    assert.equal(box.backgroundColor, across ? palettes.light.bg : palettes.light.surface, "the page's bar, a card's tube");
    assert.equal(disc.backgroundColor, palettes.light.accent);
    assert.equal((across ? box.top : box.left) + box.width / 2, tube.track / 2, "on the tube's middle line");
    assert.equal((across ? box.right : box.top) + box.width / 2, 0, "on the level");
    assert.deepEqual([box.position, box.left === undefined, level.type, level.props.f, level.props.across], ["absolute", across, "MotionLevel", 0.25, across]);
    // Its ends keep half a float free, so it stands whole inside the tube at 0 and at n.
    assert.equal(level.props.inset, tube.float / 2);
    const fill = drawMoving("RailFill", tree.find((n) => n.type === "RailFill")!.props);
    assert.equal(fill.find((n) => n.type === "MotionLevel")!.props.inset, tube.float / 2, "and the level under it goes the same way");
    // The level is cut to the tube's round ends, and its foot goes on under the inset at the tube's start.
    const [cut, , ink] = fill.map((n) => n.props.style);
    assert.deepEqual([cut.overflow, cut.borderRadius, across ? ink.left : ink.bottom, across ? ink.right : ink.top], ["hidden", tube.radius, -tube.float / 2, 0]);
  }
  for (const f of ["Rail", "FlowBar"]) assert.doesNotMatch(code(`components/flow/${f}.tsx`), /overflow/, f);
});

test("a level with no float on it is round at both corners of its end, up a tube and along a bar; under a float it is square", () => {
  const corners = (props: object) => {
    const s = draw("Rail", { done: 1, total: 4, ...props }).find((n) => n.type === "RailFill")!.props.style;
    return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius].map((r) => r ?? 0);
  };
  const r = tube.radius;
  assert.deepEqual(corners({ float: false }), [r, r, 0, 0], "up a tube: its top");
  assert.deepEqual(corners({ float: false, across: true }), [0, r, r, 0], "along a bar: its right");
  for (const across of [false, true]) assert.deepEqual(corners({ across }), [0, 0, 0, 0]);
});

test("S-050: a section's tube is as long as its header's target, open or closed, and no length is a percentage or a state", () => {
  const section = code("components/flow/ChecklistSection.tsx").replace(/\s+/g, " ");
  assert.match(section, /<Rail done=\{done\} total=\{total\} length=\{glove \|\| large \? metrics\.gloveTarget : metrics\.target\} float=/);
  const style = draw("Rail", { done: 1, total: 4, length: metrics.target })[0].props.style;
  assert.deepEqual([style.height, style.alignSelf], [48, undefined], "a length of its own, not its row's");
  assert.equal(draw("Rail", { done: 1, total: 4 })[0].props.style.alignSelf, "stretch", "a case card's is as tall as the card's words");
  const rail = code("components/flow/Rail.tsx");
  assert.doesNotMatch(rail, /useState|%/);
  // C3.7 (S-888 item 35), table procedure: the level and the space over it were weights that add up to the whole tube. Now no size or place
  // in the tube follows the level: it is the same tree at every count, but for the ink and where the level is told to go.
  const sizes = (done: number) => {
    const rail = draw("Rail", { done, total: 4, length: 48 });
    const all = [...rail, ...rail.filter((n) => n.type === "RailFill" || n.type === "FloatTravel").flatMap((n) => drawMoving(n.type as "RailFill", n.props))];
    assert.deepEqual([...new Set(all.map((n) => n.props.f).filter((f) => f !== undefined))], [done / 4], "one level for all");
    return all.map((n) => Object.fromEntries(Object.entries({ type: n.type, ...n.props.style }).filter(([k]) => k !== "backgroundColor")));
  };
  for (const done of [3, 4]) assert.deepEqual(sizes(done), sizes(1), `${done} of 4`);
  assert.doesNotMatch(JSON.stringify(sizes(1)), /flex(Grow|Basis)|%/);
  assert.equal(sizes(0).length, sizes(1).length - 1, "with nothing done there is no ink");
});

test("the FlowBar has one float, in the first section that is not whole, and at the end once all are", () => {
  const seg = (...of: [number, number][]) => of.map(([done, total], i) => ({ section: `s${i}`, done, total }));
  assert.equal(flowModel.floatSection(seg([0, 2], [0, 4])), 0);
  assert.equal(flowModel.floatSection(seg([2, 2], [0, 4], [3, 3])), 1);
  assert.equal(flowModel.floatSection(seg([2, 2], [4, 4])), 1);
  const pieces = (segments: object[]) => draw("FlowBar", { segments }).filter((n) => n.type === "Rail").map((n) => [n.props.float, n.props.full]);
  assert.deepEqual(pieces(seg([2, 2], [1, 4], [3, 3], [0, 1])), [[false, true], [true, false], [false, true], [false, false]]);
  assert.deepEqual(pieces(seg([2, 2], [4, 4])), [[false, true], [true, false]], "at the far end the float is on a whole section");
  const widths = draw("FlowBar", { segments: seg([0, 2], [0, 7]) }).filter((n) => n.key).map((n) => [n.props.style.flexGrow, n.props.style.width, n.props.style.minWidth]);
  assert.deepEqual(widths, [[2, 0, 14], [7, 0, 14]], "each as wide as its share of the lines");
});

test("the FlowBar is a picture: not pressed, not read by VoiceOver, and drawn at once when its float changes section or a total changes", () => {
  const src = code("components/flow/FlowBar.tsx");
  assert.doesNotMatch(src, /[pP]ressable|onPress|accessibilityRole|accessibilityLabel/);
  assert.match(src, /accessibilityElementsHidden\s+importantForAccessibility="no-hide-descendants"\s+aria-hidden\s+pointerEvents="none"/);
  const keys = (...of: [number, number][]) => draw("FlowBar", { segments: of.map(([done, total], i) => ({ section: `s${i}`, done, total })) }).filter((n) => n.key).map((n) => n.key);
  assert.deepEqual(keys([0, 2], [0, 4]), keys([1, 2], [0, 4]), "one more tick in a section: the same bar, so it moves");
  assert.notDeepEqual(keys([1, 2], [0, 4]), keys([2, 2], [0, 4]), "on to the next section");
  assert.notDeepEqual(keys([1, 2], [0, 4]), keys([1, 2], [0, 5]), "a line more");
  assert.equal(new Set(keys([0, 2], [0, 4])).size, 2);
});

test("a filed case's page has no float, on its bar or on a section, and keeps its levels; the same case not yet read back from ACGME has them", (t) => {
  const { data } = appStores(t, new Disk());
  const floats = (p: Parameters<typeof draw>[0] | "ChecklistSection", props: object) => {
    const rails = p === "ChecklistSection"
      ? screen("components/flow/ChecklistSection.tsx", {} as never, { ...drawnIn(palettes.light), "components/ui/Row": { ACCESSIBILITY_SCALE } }).draw(p, props).filter((n) => n.type === "Rail")
      : draw(p, props).filter((n) => n.type === "Rail");
    return rails.map((n) => {
      const tree = draw("Rail", n.props);
      const f = tree.find((x) => x.type === "RailFill")?.props.f ?? 1;
      return [has(tree, "FloatTravel"), f, tree.some((x) => x.props.style?.backgroundColor === palettes.light.tones.green.ink)];
    });
  };
  const router = { useRouter: () => ({ push() {} }), useIsFocused: () => true, useLocalSearchParams: () => ({}) };
  const c = { ...toggleCaseItem(lapChole(), 0, NOW), loggedAt: NOW.toISOString() };
  for (const place of ["page", "or"])
    for (const status of ["filed", "submitted", "changed", "ready"]) {
      const what = `${place}, ${status}`;
      const filed = status === "filed";
      const page = screen("features/case/CasePage.tsx", data, {
        "expo-router": router,
        "features/case/usePageState": { useFeedback: () => ({ shown: {}, say() {}, hush() {} }), useOpenedInRoom() {}, usePendingDelete: () => ({}), CaseSay: { Provider: "Provider" }, InRoom: { Provider: "Provider" }, ShownCase: { Provider: "Provider" } },
        "features/case/caseView": caseViews,
        "features/case/FinishCase": { useLogStatus: () => ({ sent: status !== "ready", status }) },
        "features/case/usePageSettled": { usePageSettled: (x: boolean) => x },
      }).draw("CasePage", { c, place });
      const head = page.find((n) => n.type === "ChecklistHeading")!.props;
      const bar = screen("features/case/ChecklistHeading.tsx", {} as never).draw("ChecklistHeading", head).find((n) => n.type === "FlowBar")!.props;
      const inBar = floats("FlowBar", bar);
      assert.ok(inBar.length > 1, what);
      assert.equal(inBar.filter(([float]) => float).length, filed ? 0 : 1, `${what}: the bar`);
      const { view, save } = page.find((n) => n.type === "CaseSections")!.props;
      const list = screen("features/CaseSections.tsx", data, {
        "expo-router": router,
        "components/ui/Row": { ACCESSIBILITY_SCALE },
        "features/caseMotion": caseMotion,
        "features/CaseTools": { useToolOpener: () => ({ open() {}, sheet: null }) },
        "features/case/usePageState": { CaseSay: undefined, useKept: (write: unknown) => write, useRefused: () => () => {} },
      }).draw("CaseSections", { c, save, view, place });
      const sections = list.filter((n) => n.type === "ChecklistSection").map((n) => n.props);
      assert.ok(sections.some((s) => s.total > 0), what);
      for (const s of sections.filter((s) => s.total)) {
        assert.equal(s.filed, filed, `${what}: ${s.title}`);
        assert.deepEqual(floats("ChecklistSection", s), [[!filed, s.done / s.total, s.done === s.total]], `${what}: ${s.title}`);
      }
    }
  // Filed: a level stays where it was left, and only a whole one is green; a section with nothing to count is plain.
  const at = (done: number, total: number, know = 0) => floats("ChecklistSection", { title: "Room", done, total, know, filed: true })[0];
  assert.deepEqual([at(0, 4), at(1, 4), at(4, 4), at(0, 0, 2)], [[false, 0, false], [false, 0.25, false], [false, 1, true], [false, 0, false]]);
  assert.deepEqual(
    floats("FlowBar", { filed: true, segments: [[2, 2], [1, 4], [0, 1]].map(([done, total], i) => ({ section: `s${i}`, done, total })) }),
    [[false, 1, true], [false, 0.25, false], [false, 0, false]],
  );
});

test("Plan's Logged cards: a filed case has the whole tube with no float, one only logged or sent keeps its count's", () => {
  const c = { ...lapChole(), loggedAt: NOW.toISOString() };
  const stage = (filing?: object) => planModel.planSections([c], "2026-12-11", undefined, (filing ? { [c.draft.caseId]: filing } : {}) as never).map((s) => [s.day, s.cards[0].stage]);
  assert.deepEqual(stage({ status: "filed" }), [["Logged", "filed"]]);
  for (const filing of [undefined, { status: "submitted" }, { status: "changed" }]) assert.deepEqual(stage(filing), [["Logged", "planned"]]);
  assert.deepEqual(planModel.planSections([{ ...c, filedAt: NOW.toISOString() }], "2026-12-11")[0].cards[0].stage, "filed");
  const plan = code("app/(tabs)/plan/index.tsx").replace(/\s+/g, " ");
  assert.match(plan, /const \{ data: filing \} = useCurrentFilings\(\);.*planSections\(cases, today, caseDeletes\.isPending, filing\)/);
});

test("a case's sections add up to its count at every depth and stage, and are the same at all of them", () => {
  const whole = lapChole();
  const some = [0, 1, 5].reduce((c, k) => toggleCaseItem(c, k, NOW), whole);
  for (const c of [whole, some]) {
    const all = DEPTHS.flatMap((depth) => (["prep", "room", "log"] as const).map((stage) => caseViews.caseView(c, { stage, depth, profile: { acgme: true } })));
    for (const v of all) {
      const sum = (k: "done" | "total") => v.segments.reduce((n, g) => n + g[k], 0);
      assert.deepEqual([sum("done"), sum("total")], [v.progress.done, v.progress.total], `${v.stage} ${v.depth}`);
      assert.deepEqual(v.segments, all[0].segments, `${v.stage} ${v.depth}`);
      assert.ok(v.segments.every((g) => g.total > 0));
    }
    assert.ok(all[0].segments.length > 1);
  }
  assert.ok(caseViews.caseView(some, { stage: "prep", profile: { acgme: true } }).progress.done > 0);
});

test("S-862 item 5: one fraction for every count of a checklist, 17/25: live while lines are left, one quiet text once it is whole", () => {
  const live = draw("Fraction", { done: 0, total: 17 });
  assert.deepEqual(live.map(textIn), ["0/17", "/17"]);
  const style = (n: (typeof live)[number]) => Object.assign({}, ...n.props.style);
  assert.deepEqual([style(live[0]).fontSize, style(live[0]).fontWeight, style(live[0]).color, style(live[0]).fontFamily], [17, "600", palettes.light.text, "face"]);
  assert.deepEqual([style(live[1]).fontSize, style(live[1]).fontWeight, style(live[1]).color], [textRoles.unit.fontSize, "400", palettes.light.muted]);
  for (const props of [{ done: 4, total: 4 }, { done: 1, total: 4, quiet: true }]) {
    const quiet = draw("Fraction", props);
    assert.deepEqual([quiet.length, style(quiet[0]).color], [1, palettes.light.muted]);
  }
  // Nowhere else is a count written as two numbers and a slash; my-checklists' phase subtitle is words of a list, not a case's.
  const written = [...files("app"), ...files("components"), ...files("features")].filter((f) => /\bdone\}\//.test(code(f)));
  assert.deepEqual(written.sort(), ["app/my-checklists/[id].tsx", "components/flow/Fraction.tsx"]);
  const users = [...files("app"), ...files("components"), ...files("features")].filter((f) => /<Fraction\b/.test(code(f)));
  assert.deepEqual(users.sort(), ["app/catalogue.tsx", "components/flow/CaseCard.tsx", "components/flow/ChecklistSection.tsx", "features/case/ChecklistHeading.tsx"]);
});

test("the instrument panel stands on Plan and on the weekly review, once on each, never in a card, and nowhere else", () => {
  const users = [...files("app"), ...files("components"), ...files("features")].filter((f) => /<InstrumentPanel\b/.test(code(f)));
  assert.deepEqual(users.sort(), ["app/(tabs)/plan/index.tsx", "app/catalogue.tsx", "app/weekly-review.tsx"], "not Today, Log, a case, OR, Library, a tool or a crisis page");
  for (const f of users) {
    const src = code(f);
    assert.equal(src.split("<InstrumentPanel>").length - 1, 1, f);
    // What stands open round it: no Card, Panel or Section.
    const before = src.slice(0, src.indexOf("<InstrumentPanel>"));
    const open = (tag: string) => (before.match(new RegExp(`<${tag}(\\s[^<]*?[^/=])?>`, "g")) ?? []).length - (before.match(new RegExp(`</${tag}>`, "g")) ?? []).length;
    if (f !== "app/catalogue.tsx") for (const tag of ["Card", "Panel", "Section"]) assert.equal(open(tag), 0, `${f}: in a ${tag}`);
  }
});

test("an empty Plan's panel holds Start a case under its words, and before them at the largest text, where they fill the screen", async (t) => {
  const { data } = appStores(t, new Disk());
  await data.workspaceStore.load();
  const at = (scale: number) => {
    textSize.scale = scale;
    try {
      const tree = screen("app/(tabs)/plan/index.tsx", data, {
        "components/ui/Row": { ACCESSIBILITY_SCALE },
        "features/plan/planModel": planModel,
        "features/AppLock": { Private: "Private", useLock: () => ({ locked: false }) },
        "features/case/CaseHistory": { caseDeletes: { subscribe: () => () => {}, snapshot: () => 0, isPending: () => false, waiting: () => [], onFailed: () => () => {} } },
      }).draw();
      const panel = nodes(tree.find((n) => n.type === "InstrumentPanel"));
      const action = panel.find((n) => n.type === "View" && n.props.children?.props?.title === "Start a case")!.props.style;
      return {
        order: panel.filter((n) => n.type === "Text" || n.type === "Button").map((n) => n.props.title ?? textIn(n)),
        space: [action.marginTop, action.marginBottom],
      };
    } finally {
      textSize.scale = 1;
    }
  };
  const words = ["Nothing planned yet", "Cases you plan show here by day, with their checklists."];
  const plain = (x: ReturnType<typeof at>) => ({ ...x, order: x.order.map((s) => s.replace(/\u00a0/g, " ")) });
  for (const scale of [ACCESSIBILITY_SCALE, 3.571]) assert.deepEqual(plain(at(scale)), { order: ["Start a case", ...words], space: [0, 16] }, `${scale}`);
  for (const scale of [1, 1.3]) assert.deepEqual(plain(at(scale)), { order: [...words, "Start a case"], space: [16, 0] }, `${scale}`);
});

test("a case's Checklist heading is one header, said in words, with its count and its bar; none of either with nothing to count", () => {
  const head = (props: object) => screen("features/case/ChecklistHeading.tsx", {} as never).draw("ChecklistHeading", props);
  const segments = [{ section: "room", done: 5, total: 17 }];
  const some = head({ progress: { done: 5, total: 17 }, segments });
  const header = some.filter((n) => n.props.accessibilityRole === "header");
  assert.deepEqual(header.map((n) => n.props.accessibilityLabel), ["Checklist, 5 of 17 done"]);
  assert.deepEqual(some.filter((n) => ["Text", "Fraction", "FlowBar"].includes(String(n.type))).map((n) => n.type), ["Text", "Fraction", "FlowBar"]);
  assert.equal(some.find((n) => n.type === "Fraction")!.props.quiet, true);
  const none = head({ progress: { done: 0, total: 0 }, segments: [] });
  assert.deepEqual(none.map((n) => [n.type, textIn(n)]), [["Heading", "Checklist"]]);
});

test("from the first accessibility size a case's Checklist heading has no bar, and keeps its word, its count and its name", () => {
  const segments = [{ section: "room", done: 5, total: 17 }];
  const at = (scale: number) => {
    textSize.scale = scale;
    try {
      const tree = screen("features/case/ChecklistHeading.tsx", {} as never).draw("ChecklistHeading", { progress: { done: 5, total: 17 }, segments });
      assert.equal(tree.find((n) => n.props.accessibilityRole === "header")!.props.accessibilityLabel, "Checklist, 5 of 17 done");
      return tree.map((n) => String(n.type)).filter((x) => ["Text", "Fraction", "FlowBar"].includes(x));
    } finally {
      textSize.scale = 1;
    }
  };
  for (const scale of [AX1, 2.2, 3.571]) assert.deepEqual(at(scale), ["Text", "Fraction"], `${scale}`);
  for (const scale of [1, AX1 - 0.01]) assert.deepEqual(at(scale), ["Text", "Fraction", "FlowBar"], `${scale}`);
});

test("the weekly review's count is capped, so its heading names it in the Large Content Viewer; it is never smaller than the words on its line", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all([data.acgmeCaseStore, data.preferencesStore].map((s) => s.load()));
  for (const scale of [1, 1.3, 2, 3.571]) {
    textSize.scale = scale;
    try {
      const tree = screen("app/weekly-review.tsx", data, { "components/ui/Txt": DRAWN, "features/QuickLog": { localDate: () => "2026-12-10" } }).draw();
      const heading = tree.find((n) => n.type === "Heading" && n.props.role === "cardTitle")!;
      assert.equal(textIn(heading), "0 logged this week");
      assert.deepEqual(heading.props.viewer, { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: "0 logged this week" });
      const count = tree.find((n) => n.type === "Text" && textIn(n) === "0 ")!.props;
      const size = Object.assign({}, ...count.style).fontSize * Math.min(scale, count.maxFontSizeMultiplier);
      assert.ok(size >= textRoles.cardTitle.fontSize * scale - 1e-9, `${scale}: ${size}`);
    } finally {
      textSize.scale = 1;
    }
  }
  // The kit's heading hands the viewer's props to its text.
  const viewer = { accessibilityShowsLargeContentViewer: true, accessibilityLargeContentTitle: "0 logged this week" };
  const [text] = screen("components/ui/Heading.tsx", data).draw("Heading", { role: "cardTitle", viewer, children: "0 logged this week" });
  assert.equal(text.type, "Text");
  assert.deepEqual({ ...text.props, ...viewer }, text.props);
});
