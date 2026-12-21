/**
 * S-171: the Log tab's "Log a case" (capture sheet, mode "log") starts on Today; Start a case (no mode) keeps Tomorrow.
 * A held draft's day always wins, and an untouched sheet on its mode's own start day is not a draft. Fixed dates only.
 */
import assert from "node:assert/strict";
import test from "node:test";
import { captureWhen, seedDay, startOption } from "../content/captureWhen";
import { serviceDay } from "../content/serviceDay";
import { fileText } from "./helpers/source";

const T = "2026-12-19";

/** The day the sheet shows after its first render: useServiceDay(held?.date), then the one seed pick (if any). */
function firstDay(mode: string | undefined, kept?: string) {
  return serviceDay(T, seedDay(mode, T, kept) ?? kept).date;
}

test("S-171: in log mode the initial day is today's local date; without a mode it is tomorrow, as before", () => {
  assert.equal(seedDay("log", T), T);
  assert.equal(serviceDay(T, seedDay("log", T)).date, T);
  assert.equal(firstDay("log"), T);
  for (const mode of [undefined, "plan", "board", "dictation"]) {
    assert.equal(seedDay(mode, T), undefined, `mode ${mode}`);
    assert.equal(firstDay(mode), "2026-12-20", `mode ${mode}`);
  }
});

test("S-171: a kept day (a held draft) always wins over the log-mode seed", () => {
  assert.equal(seedDay("log", T, "2026-12-15"), undefined);
  assert.equal(firstDay("log", "2026-12-15"), "2026-12-15");
  assert.equal(firstDay(undefined, "2026-12-15"), "2026-12-15");
});

test("S-171: the start option matches what the day row reads on an untouched sheet, so it is not a draft", () => {
  assert.equal(startOption("log"), "Today");
  assert.equal(startOption(undefined), "Tomorrow");
  assert.equal(startOption("plan"), "Tomorrow");
  const noop = () => {};
  // draftDirty is `!!text.trim() || choice.value !== startOption(mode)`: an empty sheet on its own start day is clean.
  for (const mode of ["log", undefined, "plan"]) {
    const choice = captureWhen(T, firstDay(mode), noop, noop);
    assert.equal(choice.value, startOption(mode), `mode ${mode}`);
  }
  // Choosing another day still makes the sheet a draft, in both modes.
  assert.notEqual(captureWhen(T, "2026-12-18", noop, noop).value, startOption("log"));
  assert.notEqual(captureWhen(T, T, noop, noop).value, startOption(undefined));
});

test("S-171: the sheet seeds the day once during render, after useServiceDay, and judges a draft by startOption", () => {
  const sheet = fileText("features/capture/CaptureSheet.tsx");
  const hook = sheet.indexOf("const { today, date, retain, pick } = useServiceDay(held?.date);");
  const seed = sheet.search(
    /const \[seed, setSeed\] = useState\(\(\) => seedDay\(mode, today, held\?\.date\)\);\s*if \(seed\) \{\s*setSeed\(undefined\);\s*pick\(seed\);\s*\}/,
  );
  assert.ok(hook > 0, "the useServiceDay line is unchanged");
  assert.ok(seed > hook, "the seed follows useServiceDay");
  assert.ok(sheet.indexOf('const logMode = mode === "log";') < hook, "logMode is read before the day");
  assert.match(sheet, /const draftDirty = !!text\.trim\(\) \|\| choice\.value !== startOption\(mode\);/);
  assert.doesNotMatch(sheet, /choice\.value !== "Tomorrow"/);
  // The seed is a one-time render step, not an effect (no flash of Tomorrow).
  assert.doesNotMatch(sheet, /useEffect\([^)]*seedDay/);
});
