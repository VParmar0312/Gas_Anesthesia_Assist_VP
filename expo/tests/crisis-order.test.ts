/**
 * S-145 (owner item GAS2-S2-13, default (a)): at the accessibility text sizes (font scale AX1 = 1.786 and up) the
 * Crisis chip moves up Today's and OR's first screen; below AX1 nothing moves. D-74 (one chip on each tab) and B-14
 * (crisis never behind the lock) hold at every scale.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AX1 } from "../constants/theme";
import {
  crisisFirst,
  orFirstScreen,
  todayCrisisSlot,
  todayFirstScreen,
} from "../content/crisisOrder";
import { source } from "./helpers/source";

const flat = (s: string) => s.replace(/\s+/g, " ");
const between = (s: string, from: string, to: string) => s.slice(s.indexOf(from), s.indexOf(to, s.indexOf(from)));

const TODAY_DEFAULT = ["capture", "next", "pill", "repeat", "crisis"];
const OR_DEFAULT = ["meta", "crisis", "primary"];

test("S-145: below AX1 (1.0 and the largest non-accessibility size, 1.353) the order is unchanged", () => {
  for (const fs of [1, 1.353, AX1 - 0.001]) {
    assert.equal(crisisFirst(fs), false, String(fs));
    assert.deepEqual(todayFirstScreen(fs), TODAY_DEFAULT, String(fs));
    assert.deepEqual(orFirstScreen(fs), OR_DEFAULT, String(fs));
    assert.equal(todayCrisisSlot(fs, false), "tools");
  }
});

test("S-145: from AX1 (and at 3.1) the Crisis chip comes before the next case on Today and before meta and primary on OR", () => {
  for (const fs of [AX1, 2.5, 3.1]) {
    assert.equal(crisisFirst(fs), true, String(fs));
    const today = todayFirstScreen(fs);
    assert.ok(today.indexOf("crisis") < today.indexOf("next"), `Today at ${fs}`);
    assert.equal(today[0], "capture", "the capture bar stays Today's one primary action, first");
    const or = orFirstScreen(fs);
    assert.ok(or.indexOf("crisis") < or.indexOf("meta"), `OR at ${fs}`);
    assert.ok(or.indexOf("crisis") < or.indexOf("primary"), `OR at ${fs}`);
    assert.equal(todayCrisisSlot(fs, false), "capture");
  }
  // Nothing is added or dropped, only moved.
  assert.deepEqual([...todayFirstScreen(3.1)].sort(), [...TODAY_DEFAULT].sort());
  assert.deepEqual([...orFirstScreen(3.1)].sort(), [...OR_DEFAULT].sort());
});

test("S-145 (B-14, D-74): while locked the chip keeps its row outside the lock at every scale; one slot always", () => {
  for (const fs of [1, 1.353, AX1, 3.1]) {
    assert.equal(todayCrisisSlot(fs, true), "tools", String(fs));
    for (const locked of [true, false]) assert.ok(["capture", "tools"].includes(todayCrisisSlot(fs, locked)));
  }
  assert.equal(todayFirstScreen(3.1).filter((p) => p === "crisis").length, 1);
  assert.equal(orFirstScreen(3.1).filter((p) => p === "crisis").length, 1);
});

test("S-145: Today draws the chip under the capture bar only from AX1, and Home's chip only in the tools slot", () => {
  const src = source("today");
  const next = between(src, "function TodayNext", "function TodayMore");
  const bar = next.indexOf("<CaptureBar />");
  const chip = next.indexOf("{crisisFirst(fontScale) ? <TodayTools /> : null}");
  const hero = next.indexOf('card(view.hero, "hero")');
  assert.ok(bar >= 0 && chip > bar && hero > chip, "capture bar, then the AX chip, then the hero");
  assert.match(next, /const \{ fontScale \} = useWindowDimensions\(\);/);
  const home = flat(src.slice(src.indexOf("export default function Home")));
  assert.match(home, /const \{ locked \} = useLock\(\);/);
  assert.match(home, /\{todayCrisisSlot\(fontScale, locked\) === "tools" \? <TodayTools \/> : null\}/);
  // The only other <TodayTools /> in the file is TodayNext's, gated on the same threshold, inside the lock.
  assert.equal(src.split("<TodayTools />").length - 1, 2);
});

test("S-145: OR moves the subtitle under the Crisis chip from AX1, in both views; below AX1 Screen draws it", () => {
  const src = source("or");
  const withCase = src.slice(src.indexOf("if (current)"), src.indexOf('title="In the OR"'));
  const empty = src.slice(src.indexOf('title="In the OR"'));
  assert.match(src, /const early = crisisFirst\(fontScale\);/);
  for (const [name, view] of [["with a case", withCase], ["without a case", empty]] as const) {
    assert.match(view, /subtitle=\{early \? undefined : meta\}/, name);
    const chip = view.indexOf("<CrisisChip />");
    const meta = view.indexOf("{early ? <Txt muted>{meta}</Txt> : null}");
    assert.ok(chip > 0 && meta > chip, `${name}: the subtitle follows the chip at AX sizes`);
    assert.ok(view.indexOf("<Button") > meta, `${name}: before the first button`);
  }
});
