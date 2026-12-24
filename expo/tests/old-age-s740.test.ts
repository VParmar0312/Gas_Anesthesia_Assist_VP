/** S-740, S-772: an age over 89 in more of the ways it is written, and the readings and distances that look like one. */
import assert from "node:assert/strict";
import test from "node:test";
import { cleanText } from "../content/planCheck";
import { deidentify } from "../utils/deidentify";

test("S-740, S-772: an age over 89 goes after a label, as a letter and a number, and in words", () => {
  for (const words of ["PONV: 94 female", "ASA 2; 94 female", "F 92", "TKA, M 94", "ASA 3, F 101", "ninety two year old", "Ninety-two-year-old", "ninety yo F", "one hundred and one year old", "92 M", "92F", "101 yo F", "94 M for hip fx"])
    for (const clean of [deidentify(words).clean, cleanText(words, []).text]) {
      assert.match(clean, /\[AGE>89\]/, words);
      assert.doesNotMatch(clean, /9\d|10\d|ninety|hundred/i, words);
    }
});

test("S-772: a distance, a temperature, a visit and a vital stay as typed", () => {
  for (const words of ["Walks 100 m, METs 4", "can walk 90 m", "MAP goal 90 m", "101 F overnight", "Temp 101 F overnight", "Glucose 92 f/u", "HR 92", "SpO2 92", "HR: 94 female", "sat 94 female",
    "Rm: 94 female", "ninety minutes", "one hundred mcg", "DM 92", "CVP M 92 mm", "45 F 92 kg", "F 92.5", "F 92 kg"])
    assert.deepEqual([words, deidentify(words).clean, cleanText(words, []).text], [words, words, words]);
});
