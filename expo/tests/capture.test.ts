import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { redirectSystemPath } from "../app/+native-intent";
import {
  attendingCandidates,
  readCapture,
} from "../features/capture/readCapture";
import { parsePlanText } from "../content/acgme/parsePlan";

const fixture = (name: string) =>
  JSON.parse(readFileSync(join(__dirname, "fixtures", name + ".json"), "utf8"));
const deid = fixture("deid-golden");
const ages = fixture("capture-ages");

test("S-003: two schedule rows make a board, two headings do not", () => {
  const board = readCapture(
    "OR 3 0730 Lap chole GA\nOR 3 0930 Inguinal hernia GA LMA\nOR 3 1130 TKA spinal",
    [],
  );
  assert.equal(board.kind, "board");
  assert.equal(board.rows.length, 3);
  assert.equal(readCapture("History: asthma\nPlan: GA", []).kind, "note");
  assert.equal(readCapture("Lap chole GA", []).kind, "detail");
  assert.equal(
    readCapture("0730 Lap chole\n0930 TKA", [], { kind: "note" }).kind,
    "note",
  );
  const spoken = readCapture(
    "45M TKA. Past medical history asthma. Plan spinal",
    [],
    { dictation: true },
  );
  assert.ok(spoken.chart?.sections.length);
  assert.match(spoken.parsed.clean, /spinal/);
  assert.doesNotMatch(spoken.parsed.clean, /asthma/);
});

test("S-003: staff choice never restores raw input or patient cues", () => {
  const raw = "TKA spinal Dr. Example";
  assert.deepEqual(attendingCandidates(raw, []), ["Example"]);
  assert.deepEqual(attendingCandidates("patient Dr. Example", []), []);
  assert.doesNotMatch(JSON.stringify(readCapture(raw, [])), /Example/);
  const clean = readCapture("Lap chole GA", []);
  assert.deepEqual(clean.removed, []);
  assert.equal(clean.parsed.fields.ageBand, undefined);
});

test("S-003: the board and note readers both protect the retained input", () => {
  let checked = 0;
  for (const name of ["board-golden", "board-heldout", "board-heldout3"]) {
    const set = fixture(name);
    for (const row of set.lines) {
      const r = readCapture(row.line, set.attendings);
      for (const id of row.ids) {
        const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        assert.ok(
          !new RegExp("\\b" + escaped + "\\b", "i").test(
            [r.parsed.clean, ...r.rows.map((x) => x.label)].join("\n"),
          ),
          name + " span " + checked,
        );
        checked++;
      }
    }
  }
  assert.equal(checked, 132);
});

test("S-022: compact age, older age, no age inferred from temperature", () => {
  assert.equal(
    readCapture("45M TKA", []).parsed.fields.ageBand,
    "12 to <65 years",
  );
  const older = readCapture("94F lap chole", []);
  assert.equal(older.parsed.fields.ageBand, "≥65 years");
  assert.equal(older.rows[0].ageBand, "≥65 years");
  assert.doesNotMatch(JSON.stringify(older), /94/);
  const temp = readCapture("Tmax 101 F before case", []);
  assert.equal(temp.parsed.fields.ageBand, undefined);
  assert.equal(temp.rows[0].ageBand, undefined);
});

for (const group of ["development", "heldOut"]) {
  test(
    "S-022: retain the age band from synthetic notes and first details • " +
      group,
    () => {
      let n = 0,
        before = 0,
        after = 0;
      const score = (text: string, staff: string[], band: string) => {
        n++;
        if (parsePlanText(text, staff).fields.ageBand === band) before++;
        const r = readCapture(text, staff);
        if (
          r.parsed.fields.ageBand === band &&
          (r.kind !== "detail" || !r.rows.length || r.rows[0].ageBand === band)
        )
          after++;
      };
      for (const [band, indices] of Object.entries(
        ages[group] as Record<string, number[]>,
      ))
        for (const i of indices)
          score(deid.snippets[i - 1].text, deid.keepNames, band);
      if (group === "heldOut")
        for (const item of fixture("first-detail-golden").cases)
          if (item.ageBand) score(item.text, item.staff, item.ageBand);
      console.log(
        group +
          " age bands, old paste " +
          before +
          "/" +
          n +
          ", Capture " +
          after +
          "/" +
          n,
      );
      assert.equal(n, group === "development" ? 36 : 19);
      assert.equal(after, n);
    },
  );
}

test("S-003: every labelled record number and birth date is hidden in Capture", () => {
  const counts = { MRN: 0, DOB: 0 };
  for (const s of deid.snippets) {
    const r = readCapture(s.text, deid.keepNames);
    for (const f of s.identifiers) {
      if (f.key !== "DOB" && f.key !== "MRN") continue;
      counts[f.key as keyof typeof counts]++;
      assert.ok(
        ![r.parsed.clean, ...r.rows.map((x) => x.label)].some((text) =>
          text.includes(f.text),
        ),
      );
      assert.ok(r.removed.includes(f.type));
    }
  }
  assert.deepEqual(counts, { MRN: 23, DOB: 30 });
});

test("S-003: private Capture routes, existing consent sheet and Siri entry points", () => {
  const source = (file: string) =>
    readFileSync(join(__dirname, "..", file), "utf8");
  for (const name of ["case/new", "paste-plan", "pre-chart", "board"]) {
    const s = source("app/" + name + ".tsx");
    assert.match(s, /<Redirect/);
    assert.match(s, /["']\/capture/);
    if (name === "pre-chart" || name === "paste-plan")
      assert.match(s, /\{ into \}/);
  }
  const sheet = source("features/capture/CaptureSheet.tsx");
  assert.match(source("app/capture.tsx"), /features\/capture\/CaptureSheet/);
  assert.doesNotMatch(
    sheet + source("features/capture/IdentifierStrip.tsx"),
    /anthropic|claude|haiku|sonnet|opus/i,
  );
  assert.match(sheet, /<AiAsk feature=\{input\}/);
  assert.match(source("app/(tabs)/today/index.tsx"), /<SiriInboxBanner /);
  assert.match(source("app/(tabs)/log/index.tsx"), /<SiriInbox /);
});

test("S-003: native links preserve entry mode, destination and Siri log route", () => {
  for (const initial of [true, false]) {
    for (const path of [
      "/capture?mode=board",
      "/paste-plan?into=case-1",
      "/pre-chart?into=case-2",
      "/case/new",
      "/board",
    ]) {
      assert.equal(redirectSystemPath({ path: "gas:/" + path, initial }), path);
    }
    assert.equal(redirectSystemPath({ path: "/cases", initial }), "/log");
  }
});
