import test from "node:test";
import assert from "node:assert/strict";
import { fileText } from "./helpers/source";

test("S-236: on iOS a bar button's face is drawn whole inside its 44 pt target; everywhere else the button is its own face", () => {
  const src = fileText("components/ui/Button.tsx").replace(/\s+/g, " ");
  assert.match(src, /const inset = bar && !plain && Platform\.OS === "ios";/);
  assert.match(src, /bar && \{ minHeight: 44, minWidth: 44,/, "the target stays 44 pt");
  assert.match(src, /backgroundColor: inset \? "transparent" : ground, borderColor: inset \? "transparent" : line,/);
  // 1 pt transparent border + 3 pt = 4 pt in, top and bottom: a 36 pt face, as tall as the bar draws its items.
  assert.match(src, /const BAR_FACE_INSET = 3;/);
  assert.match(
    src,
    /\{inset && \( <View pointerEvents="none" style=\{\{ position: "absolute", left: 0, right: 0, top: BAR_FACE_INSET, bottom: BAR_FACE_INSET, borderRadius: radius\.pill, borderWidth: 1, borderColor: line, backgroundColor: ground, \}\} \/> \)\}/,
  );
});

test("S-250: the log sheet saves as it goes, so its way out says Close, not Cancel", () => {
  const src = fileText("features/LogFlow.tsx").replace(/\s+/g, " ");
  const sheet = src.slice(src.indexOf("<CaseEditorSheet"), src.indexOf("actions={", src.indexOf("<CaseEditorSheet")));
  // C3.6a (T-C3.6), table procedure: was `dirty={false}`, and words typed and not sent were lost at Close (S-892). Only those are
  // asked about: what is saved as it goes never is.
  assert.match(sheet, /dirty=\{unsent\}/);
  assert.match(src, /const unsent = open\.some\(\(\{ name, was \}\) => isUnsent\(answerHold\.get\(c\.id, name\), was\)\);/);
  assert.match(sheet, /closeLabel="Close"/);
});
