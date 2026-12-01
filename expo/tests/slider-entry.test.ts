/**
 * G-02: typing a value in place of a slider (utils/stepper.ts parseEntry) and the remembered preference
 * (services/data.ts sliderEntry).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEntry } from "../utils/stepper";
import { preferencesStore } from "../services/data";

test("a number inside the slider range is accepted at any precision", () => {
  assert.deepEqual(parseEntry("85", 20, 200), { value: 85 });
  assert.deepEqual(parseEntry(" 72.5 ", 20, 200), { value: 72.5 });
  assert.deepEqual(parseEntry("0,375", 0.1, 0.75), { value: 0.375 }); // decimal comma
  assert.deepEqual(parseEntry(".5", 0.1, 5), { value: 0.5 });
  assert.deepEqual(parseEntry("20", 20, 200), { value: 20 }); // ends inclusive
  assert.deepEqual(parseEntry("200", 20, 200), { value: 200 });
});

test("outside the range, empty, negative or not a number is refused, never clamped", () => {
  const refused = { error: "Enter a number from 20 to 200." };
  for (const text of [
    "300",
    "19.9",
    "",
    "  ",
    "-5",
    "abc",
    "7e1",
    "1.2.3",
    "70kg",
  ])
    assert.deepEqual(parseEntry(text, 20, 200), refused, JSON.stringify(text));
});

test("the preference accepts slider or keypad and refuses anything else", () => {
  // The store's own validator (private in TypeScript, reachable at run time).
  const validate = (
    preferencesStore as unknown as { validate: (v: unknown) => boolean }
  ).validate;
  const base = {
    theme: "system",
    role: "resident",
    mode: "quick",
    favorites: [],
    recents: [],
    institution: "",
    emergencyContact: "",
    concentrations: "",
  };
  assert.equal(validate(base), true); // saved before G-02: absent means slider
  assert.equal(validate({ ...base, sliderEntry: "keypad" }), true);
  assert.equal(validate({ ...base, sliderEntry: "slider" }), true);
  assert.equal(validate({ ...base, sliderEntry: "voice" }), false);
});
