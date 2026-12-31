// U1.1 (S-071): the test source reader (tests/helpers/source.ts). It sits at the top of tests/ because npm test globs
// tests/*.test.ts, so a test inside tests/helpers/ would never run.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FEATURES, ROOT, fileText, isFeature, source, textOf, whereIs, type Feature } from "./helpers/source";

const expo = join(__dirname, "..");
// U1.4 (S-074): the kit was split into one file per component. U2.1 (S-076): so was the case page. Every other
// feature is still one file. S-114: the kit is every file in components/ui, the U1.4 thirteen first, then the rest
// sorted.
const KIT = [
  "components/ui/index.tsx",
  "components/ui/theme.tsx",
  "components/ui/Txt.tsx",
  "components/ui/Card.tsx",
  "components/ui/Heading.tsx",
  "components/ui/Button.tsx",
  "components/ui/Field.tsx",
  "components/ui/FloatingSurface.tsx",
  "components/ui/Choice.tsx",
  "components/ui/Check.tsx",
  "components/ui/Appear.tsx",
  "components/ui/Result.tsx",
  "components/ui/CitationPanel.tsx",
  "components/ui/styles.ts",
  "components/ui/AdaptiveSlider.tsx",
  "components/ui/Answers.tsx",
  "components/ui/BarBack.tsx",
  "components/ui/BarSystem.tsx",
  "components/ui/CaseDateBanner.tsx",
  "components/ui/Chip.tsx",
  "components/ui/EmptyState.tsx",
  "components/ui/FactLine.tsx",
  "components/ui/GasMark.tsx",
  "components/ui/Icon.tsx",
  "components/ui/InfoSheet.tsx",
  "components/ui/InstrumentPanel.tsx",
  "components/ui/Motion.tsx",
  "components/ui/MotionStack.tsx",
  "components/ui/NativeTabBar.ts",
  "components/ui/NumeralFace.tsx",
  "components/ui/PlanArt.tsx",
  "components/ui/Pressable.tsx",
  "components/ui/PressableScale.tsx",
  "components/ui/Row.tsx",
  "components/ui/ScreenSkeleton.tsx",
  "components/ui/ScrollView.tsx",
  "components/ui/Section.tsx",
  "components/ui/Segmented.tsx",
  "components/ui/Skeleton.tsx",
  "components/ui/StackPlace.ts",
  "components/ui/StaticScope.tsx",
  "components/ui/SwitchRow.tsx",
  "components/ui/Symbol.ios.tsx",
  "components/ui/Symbol.tsx",
  "components/ui/Toast.tsx",
  "components/ui/clinical.tsx",
  "components/ui/easing.ts",
  "components/ui/icons.ts",
  "components/ui/legacyPalette.ts",
  "components/ui/navTheme.ts",
  "components/ui/spots.tsx",
  "components/ui/useBarEdge.ts",
  "components/ui/useBoldText.ts",
  "components/ui/useCapsule.ts",
  "components/ui/useFactLines.ts",
  "components/ui/useHeldItems.ts",
  "components/ui/useLeading.ts",
  "components/ui/useLeaveGuard.ts",
  "components/ui/useLoadingHold.ts",
  "components/ui/useMeasuredRoom.ts",
  "components/ui/usePageWidth.ts",
  "components/ui/usePagedCount.ts",
  "components/ui/useReducedMotion.ts",
  "components/ui/useScreenReader.ts",
  "components/ui/useSearchWell.ts",
];
const CASE = [
  "features/case/CasePage.tsx",
  "features/case/BoardAsks.tsx",
  "features/case/AskChoice.tsx",
  "features/case/CaseSuggestions.tsx",
  "features/case/CasePlanNote.tsx",
  "features/case/CaseReading.tsx",
  "features/case/Details.tsx",
  "features/case/AddToThisCase.tsx",
  "features/case/CaseHistory.tsx",
  "features/case/CaseNotes.tsx",
  "features/case/FinishCase.tsx",
  "features/case/saveCase.ts",
  "features/case/caseStatus.ts",
  "features/case/CaseSetupList.tsx",
  "features/case/CasePrep.tsx",
];
// U3.5 (S-007): the Quick Log is one file per part in features/log/; the sheet's file holds every sheet anchor.
const QUICKLOG = [
  "features/log/QuickLog.tsx",
  "features/log/quickLogState.ts",
  "features/log/QuickLogSheet.tsx",
  "features/log/Receipt.tsx",
  "features/log/Shortcuts.tsx",
  "features/log/caseLine.ts",
  "features/log/useQuickLogArrival.ts",
  "features/log/useTemplateOrder.ts",
];
const LOG = ["app/(tabs)/log/index.tsx", "features/log/ProgressView.tsx", "features/log/MinimumCard.tsx", "features/log/OlderHistory.tsx"];
// C1.1 (T-C1.1): Preferences is the route file, first, and the restore hook moved out of it.
const PREFERENCES = ["app/(tabs)/today/about.tsx", "features/preferences/useRestoreBackup.ts"];
const readAll = (files: string[]) => files.map((f) => readFileSync(join(expo, f), "utf8")).join("\n");

test("U1.1: every feature but the kit, the case page, the Quick Log, the Log tab and Preferences is one file, and source() is byte-identical to the readFileSync it replaces", () => {
  assert.equal(ROOT, expo);
  const names = Object.keys(FEATURES) as Feature[];
  assert.deepEqual(names, ["kit", "today", "case", "capture", "quicklog", "log", "plan", "or", "discovery", "drug", "entry", "filing", "preferences"]);
  for (const f of names) {
    assert.deepEqual(
      FEATURES[f],
      f === "kit" ? KIT : f === "case" ? CASE : f === "quicklog" ? QUICKLOG : f === "log" ? LOG : f === "preferences" ? PREFERENCES : [FEATURES[f][0]],
      f,
    );
    assert.equal(source(f), readAll(FEATURES[f]), f);
    assert.equal(textOf(f), source(f), f);
    assert.deepEqual(whereIs("", f), FEATURES[f], `${f}: the empty string is in its one file`);
  }
});

test("S-114: the kit lists every file in components/ui, so kit-wide tests read the whole kit", () => {
  const onDisk = readdirSync(join(expo, "components", "ui")).map((f) => `components/ui/${f}`);
  assert.deepEqual([...FEATURES.kit].sort(), onDisk.sort());
  assert.equal(new Set(FEATURES.kit).size, FEATURES.kit.length, "no file listed twice");
  // The anchors that order assertions read through whereIs(...)[0] still land in the same files.
  assert.equal(whereIs("export function Button", "kit")[0], "components/ui/Button.tsx");
  assert.equal(whereIs("export function Appear", "kit")[0], "components/ui/Appear.tsx");
  assert.equal(whereIs("navigation.setOptions(", "kit")[0], "components/ui/index.tsx");
});

test("U1.1: whereIs finds a pattern across a feature's files; source() joins them with a newline", () => {
  const root = mkdtempSync(join(tmpdir(), "gas-source-helper-"));
  try {
    mkdirSync(join(root, "parts"));
    writeFileSync(join(root, "parts", "Top.tsx"), 'export function Top() {\n  return <Button title="Alpha" />;\n}\n');
    writeFileSync(join(root, "parts", "Rest.tsx"), 'export function Rest() {\n  return <Button title="Beta" />;\n}\n');
    const two: Record<string, string[]> = { kit: ["parts/Top.tsx", "parts/Rest.tsx"] };
    assert.equal(
      source("kit", two, root),
      `${readFileSync(join(root, "parts", "Top.tsx"), "utf8")}\n${readFileSync(join(root, "parts", "Rest.tsx"), "utf8")}`,
    );
    // A string or a pattern held by the second file only is found there, not in the first.
    assert.deepEqual(whereIs('title="Beta"', "kit", two, root), ["parts/Rest.tsx"]);
    assert.deepEqual(whereIs(/export function Rest\b/, "kit", two, root), ["parts/Rest.tsx"]);
    assert.deepEqual(whereIs('title="Alpha"', "kit", two, root), ["parts/Top.tsx"]);
    // Held by both: both, in FEATURES order. Held by neither: none.
    assert.deepEqual(whereIs(/<Button title="/g, "kit", two, root), ["parts/Top.tsx", "parts/Rest.tsx"]);
    assert.deepEqual(whereIs("Gamma", "kit", two, root), []);
    // An order assertion keeps reading the one file that holds its anchor.
    const one = fileText(whereIs("export function Rest", "kit", two, root)[0], root);
    assert.ok(one.indexOf("export function Rest") < one.indexOf('title="Beta"'));
    assert.equal(one.indexOf('title="Alpha"'), -1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("U1.1: paths resolve from the helper's folder, never from the working directory", () => {
  const before = process.cwd();
  const away = mkdtempSync(join(tmpdir(), "gas-source-cwd-"));
  try {
    process.chdir(away);
    assert.equal(source("kit"), readAll(KIT));
    assert.equal(fileText("app/(tabs)/plan/index.tsx"), readFileSync(join(expo, "app", "(tabs)", "plan", "index.tsx"), "utf8"));
    assert.deepEqual(whereIs("export function AsyncButton", "kit"), ["components/ui/Appear.tsx"]);
  } finally {
    process.chdir(before);
    rmSync(away, { recursive: true, force: true });
  }
});

test("U1.1: textOf reads a feature by name and any other expo/ path as a plain file", () => {
  assert.equal(isFeature("today"), true);
  assert.equal(isFeature("app/(tabs)/today/index.tsx"), false);
  assert.equal(isFeature("toString"), false, "only FEATURES' own keys");
  assert.equal(textOf("features/LogFlow.tsx"), readFileSync(join(expo, "features", "LogFlow.tsx"), "utf8"));
  assert.throws(() => textOf("features/NoSuchFile.tsx"), /ENOENT/);
});

test("U2.1 (S-076): every file in features/case is 400 lines or fewer", () => {
  const dir = join(expo, "features", "case");
  for (const f of readdirSync(dir)) {
    const lines = readFileSync(join(dir, f), "utf8").split("\n").length - 1;
    assert.ok(lines <= 400, `features/case/${f}: ${lines} lines`);
  }
});

test("U3.5 (S-007): every file in features/log is 400 lines or fewer, and the sheet's anchors stay in one file", () => {
  const dir = join(expo, "features", "log");
  for (const f of readdirSync(dir)) {
    const lines = readFileSync(join(dir, f), "utf8").split("\n").length - 1;
    assert.ok(lines <= 400, `features/log/${f}: ${lines} lines`);
  }
  // tests/log-sheet-order.test.ts orders ASA, age, anesthesia, Change details and Save case in the one file with ASA.
  assert.deepEqual(whereIs('label="ASA"', "quicklog"), ["features/log/QuickLogSheet.tsx"]);
  for (const anchor of ['label="Patient age"', "<Txt bold>Anesthesia</Txt>", 'title="Change details"', "{teamOnCard && (", 'title="Save case"', "Counts toward: {countsLine(draft)}"])
    assert.deepEqual(whereIs(anchor, "quicklog"), ["features/log/QuickLogSheet.tsx"], anchor);
});
