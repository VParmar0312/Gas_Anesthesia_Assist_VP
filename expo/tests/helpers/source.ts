/**
 * U1.1 (S-071): one place that says which source files make up each screen or kit, for tests that read source text.
 *
 * When a screen file is split, only FEATURES changes: tests that call source("today") keep their regexes and counts,
 * and order assertions keep reading the one file that holds both anchors through fileText(whereIs(anchor, f)[0]).
 * Paths are relative to expo/ and resolved from this file, never from the working directory.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const FEATURES = {
  // U1.4 (S-074): the kit is one file per component; index.tsx keeps the screen frame and re-exports the rest.
  kit: [
    "components/ui/index.tsx",
    "components/ui/theme.tsx",
    "components/ui/Txt.tsx",
    "components/ui/Card.tsx",
    "components/ui/Heading.tsx",
    "components/ui/Button.tsx",
    "components/ui/Field.tsx",
    "components/ui/Choice.tsx",
    "components/ui/Check.tsx",
    "components/ui/Appear.tsx",
    "components/ui/Result.tsx",
    "components/ui/CitationPanel.tsx",
    "components/ui/styles.ts",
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
  ],
  capture: ["features/capture/CaptureSheet.tsx"],
  quicklog: ["features/QuickLog.tsx"],
  log: ["app/(tabs)/log/index.tsx"],
  plan: ["app/(tabs)/plan/index.tsx"],
  or: ["app/(tabs)/or/index.tsx"],
  discovery: ["features/Discovery.tsx"],
  drug: ["features/DrugDetail.tsx"],
  entry: ["app/library/[id].tsx"],
  filing: ["app/file/[id].tsx"],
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
