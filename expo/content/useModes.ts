/**
 * W-13: how the resident uses Gas (ops/design/CASE-WORKSPACE.md §2). Asked once on Today and changed in Preferences.
 * A choice only changes what comes first and the default reading depth; nothing is hidden.
 */
export type UseMode = "logger" | "planner" | "power" | "learner";

export interface UseModeInfo {
  id: UseMode;
  label: string;
  /** One line under the choice: what comes first. */
  firsts: string;
  /** Library default: Quick (Tool view) or In-depth. */
  depth: "quick" | "learn";
}

export const USE_MODES: UseModeInfo[] = [
  {
    id: "logger",
    label: "Log cases fast",
    firsts: "Log a case, Repeat last and what is owed come first",
    depth: "quick",
  },
  {
    id: "planner",
    label: "Prepare tomorrow's cases",
    firsts:
      "Start a case and tomorrow's cases with their checklists come first",
    depth: "quick",
  },
  {
    id: "learner",
    label: "Read and learn",
    firsts: "Library search comes first; pages open In-depth",
    depth: "learn",
  },
  {
    id: "power",
    label: "All of it",
    firsts: "Cases first, with In-depth one tap away on every page",
    depth: "quick",
  },
];

export const isUseMode = (v: unknown): v is UseMode =>
  USE_MODES.some((m) => m.id === v);

/** The preference changes a choice makes: the mode itself and the library's default depth. */
export function chooseUse<P extends { mode: "quick" | "learn"; use?: UseMode }>(
  p: P,
  use: UseMode,
): P {
  const m = USE_MODES.find((x) => x.id === use)!;
  return { ...p, use, mode: m.depth };
}

/** Today's top sections, in order. Every section is always present; only the order changes. */
export type TodaySection = "cases" | "search";
export function todayOrder(use: UseMode | undefined): TodaySection[] {
  return use === "learner" ? ["search", "cases"] : ["cases", "search"];
}

/** Inside "Your cases": which group comes first. */
export type CasesGroup = "log" | "plan";
export function casesOrder(use: UseMode | undefined): CasesGroup[] {
  return use === "planner" ? ["plan", "log"] : ["log", "plan"];
}

/**
 * W-13a: the tab Gas opens on. A Planner starts on the Plan tab (CASE-WORKSPACE §2); everyone else on Today. Only the
 * app's own start ("/") follows this; a link or a notification still opens its own screen.
 */
export function startRoute(
  use: UseMode | undefined,
): "/(tabs)/plan" | "/(tabs)/today" {
  return use === "planner" ? "/(tabs)/plan" : "/(tabs)/today";
}
