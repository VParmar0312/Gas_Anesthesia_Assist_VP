/** S-636: an attending or site that an older version kept with a patient's name in it starts no case and shields no name. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boardStaff, defaultsFrom, staffNames } from "../content/acgme/quickLog";
import { caseStaff } from "../content/caseWorkspace";
import { deidentify } from "../utils/deidentify";
import { row } from "./helpers/cases";

const old = row("G-22222", "2026-12-10", { attending: "Dr. Okafor", site: "Massachusetts General Hospital" });
const leaked = row("G-33333", "2026-12-20", { attending: "Jane Doe 67F MRN 123456", site: "Main OR Jane Doe 67F" });

test("S-636: a stored cell with a patient in it is no default; the last clean one is, a hospital by its long name too", () => {
  const d = defaultsFrom([old, leaked], "2026-12-23");
  assert.deepEqual([d.attending, d.site], ["Dr. Okafor", "Massachusetts General Hospital"]);
  const none = defaultsFrom([leaked], "2026-12-23");
  assert.deepEqual([none.attending, none.site], ["", ""]);
});

test("S-636: it shields no name in a note, and attendings as residents write them still do", () => {
  const kept = ["Dr. Okafor", "Okafor, Nneka MD", "Lee", "Marsh / Quill", "Okafor (Memorial)", "R. Whitlock", "Dr. Baby"];
  const log = kept.map((attending, i) => row(`G-4444${i + 2}`, "2026-12-01", { attending }));
  assert.deepEqual(staffNames([...log, leaked]), kept);
  assert.deepEqual(boardStaff([leaked, old], []), ["Dr. Okafor"]);
  assert.deepEqual(caseStaff([], [{ name: "Jane Doe 67F MRN 123456" }, { name: "Dr. Okafor" }] as never), ["Dr. Okafor"]);
  assert.equal(deidentify("TKA for Jane Doe 67F", staffNames([leaked])).clean, "TKA for [NAME] 67F");
});
