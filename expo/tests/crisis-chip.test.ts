/**
 * S-041 (D-74, owner run 139: "Have a single crisis chip which opens into the various crisis scenarios"). One Crisis
 * chip, on Today's bottom tools row and on the OR tab, opens the crisis list; each protocol is one tap from the list.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { crisisEntries } from "../content/catalog";
import { fileText, source, whereIs } from "./helpers/source";

const read = (...p: string[]) =>
  readFileSync(join(__dirname, "..", ...p), "utf8");
const chip = read("features", "CrisisChip.tsx");

test("S-041: the Crisis chip is a danger-toned button named 'Crisis scenarios' that opens the crisis list", () => {
  // Button gives role button and a 48 pt minimum (B-11); subtle danger keeps the rose crisis tone (Y-15), no new colour.
  assert.match(
    chip,
    /<Button\s+subtle\s+danger\s+title="Crisis"\s+label="Crisis scenarios"/,
  );
  assert.match(chip, /CRISIS_LIST = "\/\(tabs\)\/or\/crisis"/);
  assert.match(chip, /router\.push\(CRISIS_LIST\)/);
  const ui = source("kit");
  const buttonFile = fileText(whereIs("export function Button", "kit")[0]);
  const button = buttonFile.slice(buttonFile.indexOf("export function Button"));
  assert.match(button, /accessibilityRole="button"/);
  assert.match(ui, /button: \{\s*minHeight: 48,/);
});

test("S-041: Today shows the Crisis chip first in its bottom tools row, outside the lock, before Preferences", () => {
  const src = read("app", "(tabs)", "today", "index.tsx");
  const row = src.slice(
    src.indexOf("function TodayTools"),
    src.indexOf("/** W-13"),
  );
  assert.ok(row.indexOf("<CrisisChip />") > 0, "chip in the tools row");
  assert.ok(
    row.indexOf("<CrisisChip />") < row.indexOf("favorites.map"),
    "chip before the favorites",
  );
  const home = src.slice(src.indexOf("export default function Home"));
  const at = home.indexOf("<TodayTools />");
  assert.ok(at > home.indexOf("<RepeatLast"));
  assert.ok(at < home.indexOf('title="Preferences, backups & about"'));
  // Not wrapped in Private: the chip stays while the app is locked (crisis is never behind the lock, B-14).
  const before = home.slice(0, at);
  assert.ok(
    before.lastIndexOf("<Private") < before.lastIndexOf("</Private>"),
    "TodayTools is not inside Private",
  );
});

test("S-041: the crisis list lists every protocol (one tap each), the App Store set and the source notice unchanged", () => {
  const p = join(__dirname, "..", "app", "(tabs)", "or", "crisis", "index.tsx");
  assert.ok(existsSync(p));
  const src = readFileSync(p, "utf8");
  assert.match(
    src,
    /crisisEntries\.map\(\(entry\) => \(\s*<EntryRow entry=\{entry\}/,
  );
  assert.match(src, /appstoreCrisis && \(?\s*<EntryRow/);
  assert.match(
    src.replace(/\s+/g, " "),
    /These summaries are checked against their sources\. They do not replace the full algorithms, your training or the emergency team\./,
  );
  assert.match(src, /crisis=\{false\}/);
  assert.equal(crisisEntries.length, 7);
});

test("S-041: the header Crisis buttons open the crisis list, so a protocol stays two taps from a stack screen", () => {
  assert.match(
    read("components", "ui", "index.tsx"),
    /title="Crisis"[\s\S]{0,300}router\.push\("\/\(tabs\)\/or\/crisis"\)/,
  );
  assert.match(
    read("app", "appstore", "_layout.tsx"),
    /router\.push\("\/\(tabs\)\/or\/crisis"\)/,
  );
  // The case editor sheet (Start a case, Capture, Board) has its own Crisis button in its top row.
  assert.match(
    read("features", "CaseEditorSheet.tsx"),
    /title="Crisis"[\s\S]{0,300}router\.push\("\/\(tabs\)\/or\/crisis"\)/,
  );
});

test("S-041: Plan, Log and the gear-header screens carry a header Crisis button; Today, OR and Library do not need one", async () => {
  const { headerCrisisOnRoot } = await import("../content/routes");
  for (const p of ["/plan", "/log", "/or/tools", "/log/new-case"])
    assert.equal(headerCrisisOnRoot(p), true, p);
  for (const p of ["/today", "/or", "/library", "/or/crisis"])
    assert.equal(headerCrisisOnRoot(p), false, p);
  const ui = read("components", "ui", "index.tsx");
  assert.match(
    ui,
    /crisis && headerCrisisOnRoot\(pathname\) && \(\s*<Button\s+title="Crisis"\s+subtle\s+danger\s+onPress=\{\(\) => router\.push\("\/\(tabs\)\/or\/crisis"\)\}/,
  );
});

test("S-041: the lock cover and the pediatric setup open the crisis list itself", () => {
  const lock = read("features", "AppLock.tsx");
  assert.match(
    lock,
    /title="Crisis protocols"\s+onPress=\{\(\) => router\.navigate\("\/\(tabs\)\/or\/crisis"\)\}/,
  );
  assert.match(
    lock,
    /title="Tools in the room"\s+onPress=\{\(\) => router\.navigate\("\/\(tabs\)\/or"\)\}/,
  );
  assert.match(
    read("app", "(tabs)", "today", "pediatric-setup.tsx"),
    /check scope"[\s\S]{0,200}router\.push\("\/\(tabs\)\/or\/crisis"\)/,
  );
});
