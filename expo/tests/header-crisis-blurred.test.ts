/**
 * S-117 (D-74): Today and OR carry no header Crisis. A page pushed over them re-renders the screen underneath with the
 * pushed page's path; the kit's Screen used to hand its bar a new right-hand group on every render, so Today's or OR's
 * hidden bar gained a Crisis (two in the DOM on /or/tools pushed over /or, where a direct load has one) that could
 * flash during a back swipe. The bar now takes a new group only while its screen is in front.
 * The web check is scripts/header-crisis-check.js.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { headerCrisisOnRoot, headerPrefsOnRoot } from "../content/routes";
import { fileText } from "./helpers/source";

const KIT = "components/ui/index.tsx";

/** The body of the layout effect that hands the bar its right-hand group (the one that calls slot.set). */
function publishBody(src: string): string {
  const at = src.indexOf("slot.set(");
  assert.ok(at >= 0, "the kit hands its bar the right-hand group through slot.set");
  const start = src.lastIndexOf("useLayoutEffect(() => {", at);
  const end = src.indexOf("\n  });", at);
  assert.ok(start >= 0 && end > at, "slot.set is called inside a layout effect");
  return src.slice(start + "useLayoutEffect(() => {".length, end);
}

test("S-117: every slot.set in the kit's Screen is guarded by navigation.isFocused()", () => {
  const src = fileText(KIT);
  const calls = src.split("\n").filter((l) => l.includes("slot.set("));
  assert.ok(calls.length >= 1, "at least one slot.set call");
  for (const line of calls) assert.match(line, /^\s*if \(navigation\.isFocused\(\)\) slot\.set\(right\);\s*$/, line);
  assert.doesNotMatch(src, /^\s*slot\.set\(right\);/m, "no unguarded slot.set(right)");
  // Synchronous, like openedOn (U2.6b): useIsFocused's blur comes after the path change and would still flash.
  assert.doesNotMatch(src, /useIsFocused/);
});

test("S-117: the publishing effect runs every render, so a return to the screen brings its bar up to date", () => {
  const src = fileText(KIT);
  const at = src.indexOf("slot.set(");
  const close = src.indexOf("\n  });", at);
  const deps = src.indexOf("\n  }, [", at);
  assert.ok(close >= 0 && (deps < 0 || close < deps), "the effect that calls slot.set has no dependency list");
});

test("S-117 model: a blurred Today or OR never publishes the pushed page's Crisis; in front again, its own group", () => {
  // Runs the kit's own effect body against a stand-in slot and navigation.
  const run = new Function("navigation", "slot", "right", publishBody(fileText(KIT))) as (
    navigation: { isFocused: () => boolean },
    slot: { set: (n: string[]) => void },
    right: string[],
  ) => void;
  // The right-hand group as Screen builds it for a tab root (back false, crisis true) on a given path.
  const group = (path: string) => [
    ...(headerPrefsOnRoot(path) ? ["Preferences"] : []),
    ...(headerCrisisOnRoot(path) ? ["Crisis"] : []),
  ];
  for (const [root, pushed] of [
    ["/or", "/or/tools"],
    ["/or", "/appstore/calculators"],
    ["/today", "/today/about"],
  ]) {
    const published: string[][] = [];
    const slot = { set: (n: string[]) => published.push(n) };
    const renders: [string, boolean][] = [
      [root, true], // the root in front
      [pushed, false], // a page pushed over it: the root re-renders with the pushed path, blurred
      [root, true], // back: the path changes again and the root re-renders in front
    ];
    for (const [path, focused] of renders) run({ isFocused: () => focused }, slot, group(path));
    assert.deepEqual(published, [group(root), group(root)], `${root} under ${pushed}`);
    assert.ok(published.every((g) => !g.includes("Crisis")), `${root} bar never holds Crisis`);
    assert.equal(headerCrisisOnRoot(pushed), true, `${pushed} itself keeps its header Crisis`);
  }
  assert.equal(headerCrisisOnRoot("/or"), false);
  assert.equal(headerCrisisOnRoot("/today"), false);
});
