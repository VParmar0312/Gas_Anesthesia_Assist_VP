/**
 * S-327: on iOS a sheet asked for while the native Start a case sheet is still closing is dropped, so "Log it" left the
 * case page with no log sheet and no working button (seen 2 of 2 on the iPhone 17 Pro simulator). Neither the web export
 * nor Node can show it; the flow .maestro/7-log-typed-case.yaml and the phone pack do. This pins how the page avoids it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";

const flat = (path: string) => fileText(path).replace(/\s+/g, " ");

test("S-327: a log sheet that opens with the case page waits until the page has arrived", () => {
  const page = flat("features/case/CasePage.tsx");
  assert.match(page, /const settled = usePageSettled\(logging\);/);
  assert.match(page, /open=\{logging && settled\}/);
  assert.doesNotMatch(page + flat("features/case/CasePrep.tsx"), /open=\{logging\}/);
});

test("S-327: only iOS waits, for the end of the transition, and never for ever", () => {
  const hook = flat("features/case/usePageSettled.ts");
  assert.match(hook, /useState\(\(\) => !wait \|\| Platform\.OS !== "ios"\)/);
  assert.match(hook, /addListener\("transitionEnd" as never, onEnd as never\)/);
  assert.match(hook, /setTimeout\(done, FALLBACK_MS\)/);
  assert.match(hook, /off\(\); clearTimeout\(timer\);/);
});

test("S-327: the stage control always gives the page back", () => {
  assert.match(flat("features/case/CasePage.tsx"), /if \(v === "log"\) log\(\); else \{ [^}]*setLogging\(false\); setStage\(v\); \}/);
});
