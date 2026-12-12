import test from "node:test";
import assert from "node:assert/strict";
import { editorLayout } from "../content/editorLayout";

test("B-15b: small phones, large text and keyboards leave room for the form", () => {
  for (const glove of [true, false]) {
    const short = editorLayout(375, 320, 1, glove, false);
    assert.equal(short.pinActions, false);
    assert.equal(short.inset, 0);
    assert.equal(editorLayout(667, 155, 1, glove, true).scrollHeader, true);
    const large = editorLayout(430, 910, 2, glove, false);
    assert.equal(large.inset, 0);
    assert.equal(large.pinActions, false);
    assert.equal(editorLayout(320, 568, 1, glove, false).pinActions, true);
    assert.equal(editorLayout(320, 568, 1, glove, false).resizable, false);
  }
});

test("B-15b: two explicit heights retain a visible action on a tall phone", () => {
  for (const glove of [true, false]) {
    const sheet = editorLayout(393, 760, 1, glove, false);
    assert.ok(sheet.inset > 0 && sheet.inset <= 96);
    assert.ok(sheet.resizable && sheet.pinActions);
    const expanded = editorLayout(393, 760, 1, glove, true);
    assert.equal(expanded.inset, 0);
    assert.ok(expanded.pinActions);
  }
});
