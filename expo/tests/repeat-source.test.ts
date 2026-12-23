// Y-11c: "repeat" copies the newest case ("last") or the case a history row names. Synthetic cases only.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  draftFromTemplate,
  repeatSource,
} from "../content/acgme/quickLog";
import { answeredStarters as starterTemplates } from "./fixtures/starters";

const make = (caseId: string, date: string) => ({
  ...draftFromTemplate(starterTemplates[0], {
    today: "2027-01-10",
    yearInProgram: 2,
    site: "Synthetic General",
    attending: "Dr Test",
  }),
  caseId,
  date,
});

test("Y-11c: repeat 'last' is the newest case, an ID is that case, anything else is nothing", () => {
  const cases = [
    make("G-AAA", "2027-01-02"),
    make("G-BBB", "2027-01-05"),
    make("G-CCC", "2027-01-03"),
  ];
  assert.equal(repeatSource("last", cases)?.caseId, "G-BBB");
  assert.equal(repeatSource("G-CCC", cases)?.caseId, "G-CCC");
  assert.equal(repeatSource("G-ZZZ", cases), undefined);
  assert.equal(repeatSource(undefined, cases), undefined);
  assert.equal(repeatSource("", cases), undefined);
  assert.equal(repeatSource("last", []), undefined);
});
