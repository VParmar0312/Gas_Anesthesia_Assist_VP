/**
 * U1.1 (S-071): one place that says which source files make up each screen or kit, for tests that read source text.
 *
 * When a screen file is split, only FEATURES changes: tests that call source("today") keep their regexes and counts,
 * and order assertions keep reading the one file that holds both anchors through fileText(whereIs(anchor, f)[0]).
 * Paths are relative to expo/ and resolved from this file, never from the working directory.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";

export const FEATURES = {
  // U1.4 (S-074): the kit is one file per component; index.tsx keeps the screen frame and re-exports the rest.
  // S-114: every file in components/ui, so kit-wide tests see the U1.7 primitives too. The first 13 keep their order
  // (whereIs(...)[0] anchors read Button.tsx, Appear.tsx and index.tsx); the rest follow, sorted.
  kit: [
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
  ],
  today: ["app/(tabs)/today/index.tsx"],
  // U2.1 (S-076): the case page is one file per part. CasePage.tsx comes first; CaseNotes.tsx sits directly before
  // FinishCase.tsx, because tests slice source("case") from "function CaseNotes(" to "function FinishCase(".
  case: [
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
    // U3.3 third fix pass: Save as mine is drawn from the case's setup list (it was on CasePage.tsx).
    "features/case/CaseSetupList.tsx",
    "features/case/CasePrep.tsx",
  ],
  capture: ["features/capture/CaptureSheet.tsx"],
  // U3.5 (S-007): the Quick Log is one file per part in features/log/. QuickLogSheet.tsx holds the whole confirm sheet
  // (tests/log-sheet-order.test.ts reads the one file with label="ASA"); features/QuickLog.tsx is a re-export.
  quicklog: [
    "features/log/QuickLog.tsx",
    "features/log/quickLogState.ts",
    "features/log/QuickLogSheet.tsx",
    "features/log/Receipt.tsx",
    "features/log/Shortcuts.tsx",
    "features/log/caseLine.ts",
    "features/log/useQuickLogArrival.ts",
    "features/log/useTemplateOrder.ts",
  ],
  // U3.5: the older (v1) log folded behind one row at the end of Cases.
  // S-096: Progress is its own file, and so is each minimum on it.
  log: ["app/(tabs)/log/index.tsx", "features/log/ProgressView.tsx", "features/log/MinimumCard.tsx", "features/log/OlderHistory.tsx"],
  plan: ["app/(tabs)/plan/index.tsx"],
  or: ["app/(tabs)/or/index.tsx"],
  discovery: ["features/Discovery.tsx"],
  drug: ["features/DrugDetail.tsx"],
  entry: ["app/library/[id].tsx"],
  filing: ["app/file/[id].tsx"],
  // C1.1 (T-C1.1): Preferences. The route file comes first: it holds every fold, the form's drafts and the imports the
  // tests slice and order. The restore moved out as a hook; unit C10.1 adds its sub-screens here.
  preferences: ["app/(tabs)/today/about.tsx", "features/preferences/useRestoreBackup.ts"],
} satisfies Record<string, string[]>;

export type Feature = keyof typeof FEATURES;

/** The expo/ folder. */
export const ROOT = resolve(__dirname, "..", "..");

/** True when the name is a key of FEATURES. */
export function isFeature(name: string): name is Feature {
  return Object.prototype.hasOwnProperty.call(FEATURES, name);
}

/** A plain read of one file, relative to expo/ (an absolute path is read as given). */
export function fileText(relPath: string, root: string = ROOT): string {
  return readFileSync(resolve(root, relPath), "utf8");
}

/** Every file of a feature, joined with "\n". With one file this is the file's text, byte for byte. */
export function source(
  feature: Feature,
  features: Record<string, string[]> = FEATURES,
  root: string = ROOT,
): string {
  return features[feature].map((f) => fileText(f, root)).join("\n");
}

/** The expo/-relative file(s) of a feature whose text contains the string or matches the pattern. */
export function whereIs(
  pattern: string | RegExp,
  feature: Feature,
  features: Record<string, string[]> = FEATURES,
  root: string = ROOT,
): string[] {
  return features[feature].filter((f) => {
    const text = fileText(f, root);
    if (typeof pattern === "string") return text.includes(pattern);
    pattern.lastIndex = 0;
    return pattern.test(text);
  });
}

/** A feature's text when the name is a feature key, else a plain read of that expo/-relative path. */
export function textOf(featureOrPath: string): string {
  return isFeature(featureOrPath) ? source(featureOrPath) : fileText(featureOrPath);
}
