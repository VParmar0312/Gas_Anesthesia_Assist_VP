/**
 * S-742, the static part: which live calculators have an option set too tall to be moved, by an ESTIMATE of the chips'
 * heights (320x568), and that such a set moves nothing. The proof is a browser at 320x568, or a simulator.
 */
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { app } from "./root";
const { toolDefinitions } = app("content/tools.ts");
const { isLive, optionLabelCap, wordFitCap, textWidthEstimate, CHIP_INSET } = app("content/toolLive.ts");
const { Disk } = app("tests/helpers/iosStorage.ts");
const { appStores, screen, textSize } = app("tests/helpers/screen.ts");
const SIDE = 280; // 320 less the screen's 20 pt sides
const LARGEST = 3.571;

const linesOf = (text: string, size: number, room: number) => {
  let [lines, at] = [1, 0];
  for (const w of text.split(/\s+/)) {
    const width = textWidthEstimate(w, size), gap = at ? textWidthEstimate(" ", size) : 0;
    if (at && at + gap + width > room) [lines, at] = [lines + 1, width];
    else at += gap + width;
  }
  return { lines, width: lines > 1 ? room : at };
};
/** Choice as it is drawn: its label, 8 pt, then the chips in rows (13 pt above and below the words, 8 pt between). */
function heights(c: { label: string; values: string[] }, scale: number) {
  const leading = scale >= 1.786 ? 23 : 21;
  const chip = Math.min(scale, optionLabelCap(c.values, SIDE, 16) ?? scale), own = Math.min(scale, wordFitCap([c.label], SIDE, 16) ?? scale);
  let [x, rowH, total] = [0, 0, 0], most = 0;
  for (const v of c.values) {
    const { lines, width } = linesOf(v, 16 * chip, SIDE - CHIP_INSET);
    const [w, h] = [width + CHIP_INSET, Math.max(48, 26 + lines * leading * chip)];
    most = Math.max(most, h);
    if (x && x + 8 + w > SIDE) [total, x, rowH] = [total + rowH + 8, w, h];
    else [x, rowH] = [x ? x + 8 + w : w, Math.max(rowH, h)];
  }
  return { set: Math.round(linesOf(c.label, 16 * own, SIDE).lines * 23 * own + 8 + total + rowH), chip: Math.round(most) };
}
const sets = toolDefinitions.filter(isLive).flatMap((t: any) => (t.choices ?? []).map((c: any) => ({ id: `${t.id}: ${c.label}`, c })));

test("S-742, estimate: the sets of live calculators over 40% of a 568 pt window (227 pt)", (t) => {
  for (const [name, scale] of [["normal text", 1], ["largest text", LARGEST]] as const) {
    const open = sets.filter((x: any) => x.c.values.length <= 6).map((x: any) => ({ ...x, ...heights(x.c, scale) }));
    const tall = open.filter((x: any) => x.set > 0.4 * 568).sort((a: any, b: any) => b.set - a.set);
    t.diagnostic(`${name}: ${tall.length} of ${open.length} sets of 6 options or fewer (${sets.length - open.length} longer ones fold); tallest single option ${Math.max(...open.map((x: any) => x.chip))} pt`);
    for (const x of tall) t.diagnostic(`  ${x.id}: ${x.set} pt, options up to ${x.chip} pt`);
  }
});

/** The panel drawn with the kit as names; returns what the page is asked to bring into view after a tap on a set `h` tall. */
async function tapped(t: TestContext, h: number) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const was = { ...textSize };
  Object.assign(textSize, { height: 568, scale: 1 });
  t.after(() => Object.assign(textSize, was));
  const { data } = appStores(t, new Disk());
  const told: any[] = [];
  const colours: any = new Proxy({}, { get: () => colours });
  const kit: any = { useRevealInScreen: () => (node: unknown) => told.push(node), useScreenPlace: () => ({ toTop: () => {} }), useTheme: () => colours, useRoleStyle: () => ({}) };
  const s = screen("features/ToolPanel.tsx", data, {
    "components/ui": new Proxy(kit, { get: (o, k: string) => o[k] ?? k }),
    "features/KeyboardDone": { useKeyboardHeight: () => 0 },
  });
  const tree = s.draw("ToolPanel", { id: "infusion", prefill: {}, answered: {}, pin: true });
  const at = (y: number, high: number) => ({ measureInWindow: (say: any) => say(20, y, 280, high) });
  for (const n of tree) if (n.type === "View" && n.props.children?.props?.fold !== undefined) n.props.ref(at(300, h));
  const set = tree.find((n: any) => n.type === "ToolChoice" || n.type === "Choice");
  // The trial's name for it: the box of one option.
  for (const [i, o] of set.props.options.entries()) set.props.optionRef?.(o, at(330 + 56 * i, 48));
  const o = set.props.options.at(-1);
  set.props.onChange(o);
  let box: number[] | null = null;
  told.at(-1)?.measureInWindow((...b: number[]) => (box = b));
  return { box: box as number[] | null, option: 330 + 56 * (set.props.options.length - 1) };
}
test("S-742, what must stay: a set that fits is brought into view whole", async (t) => {
  assert.deepEqual((await tapped(t, 200)).box, [20, 300, 280, 200]);
});
test("S-742: of a set taller than 40% of the window, the tapped option is brought into view", async (t) => {
  const { box, option } = await tapped(t, 300);
  assert.deepEqual(box, [20, option, 280, 48]);
});
