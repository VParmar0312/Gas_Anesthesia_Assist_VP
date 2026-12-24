/**
 * S-010 (packet 010; J-FEEDBACK; D-46 feedback goes through the GitHub issue form): what Gas puts into a feedback
 * note or the prefilled form. Only facts about the build and where the resident was: the build commit, where it runs
 * and the tab Preferences was opened from. Never anything from a case, a note, a search or a log (D-07): this
 * function is not given them, and tests/feedback.test.ts checks its output has nothing else.
 */
import { buildLabel } from "../utils/buildInfo";

export const FEEDBACK_FORM =
  "https://github.com/VParmar0312/Gas_Anesthesia_Assist_VP/issues/new";

/** The issue form's "Seen on" options, word for word (.github/ISSUE_TEMPLATE/feedback.yml). */
export const SEEN_ON = [
  "TestFlight (iPhone)",
  "Development build (iPhone)",
  "iOS Simulator (Mac)",
  "Web preview (browser)",
] as const;

const TABS: Record<string, string> = {
  "/today": "Today",
  "/plan": "Plan",
  "/or": "OR",
  "/or/tools": "OR → All tools",
  "/log": "Log",
  "/library": "Library",
};

export type FeedbackBuild = {
  version?: string;
  commit?: string;
  profile?: string;
  /** The build's Supabase URL (EXPO_PUBLIC_SUPABASE_URL), so a build not on gas-prod says which server it uses. */
  supabaseUrl?: string;
  platform: string;
  /** The route Preferences was opened from (expo-router pathname), if any. */
  from?: string;
};

/** A short commit only when it looks like one; otherwise the form's own words for an unknown build. */
export function feedbackCommit(commit: string | undefined): string {
  return commit && /^[0-9a-f]{7,40}$/.test(commit)
    ? commit.slice(0, 7)
    : "not recorded";
}

export function seenOn(
  b: Pick<FeedbackBuild, "platform" | "profile">,
): (typeof SEEN_ON)[number] {
  if (b.platform === "web") return "Web preview (browser)";
  return b.profile === "development"
    ? "Development build (iPhone)"
    : "TestFlight (iPhone)";
}

/** The tab's name for a known tab root; any other route stays as its path; none gives Preferences itself. */
export function feedbackScreen(from: string | undefined): string {
  if (!from) return "Preferences";
  // U7.3: an attending's page is named without its ID, which is made from their name; the report leaves the phone.
  const path = from.replace(/\/\([^)]+\)/g, "").replace(/\/$/, "").replace(/^(\/attending)\/.*/, "$1") || "/today";
  return TABS[path] ?? path;
}

export function feedbackNote(b: FeedbackBuild): string {
  return [
    "Gas feedback",
    buildLabel(b.version, b.commit, b.profile, b.supabaseUrl),
    `Seen on: ${seenOn(b)}`,
    `Screen: ${feedbackScreen(b.from)}`,
    "What happened (synthetic details only, no patient information):",
    "",
  ].join("\n");
}

/**
 * S-010 (packet 010): the header item, on tester builds only. A TestFlight install and a public install from the app store listing run the
 * same production binary, and telling them apart needs a native module Gas does not depend on, so testers get their own
 * store build from the testflight profile (D-80): the header item shows on development, preview and testflight builds;
 * a production build keeps the Preferences row.
 */
export function feedbackInHeader(
  b: Pick<FeedbackBuild, "platform" | "profile">,
): boolean {
  return (
    b.platform !== "web" &&
    (b.profile === "development" ||
      b.profile === "preview" ||
      b.profile === "testflight")
  );
}

/** The issue form, prefilled by its field ids (build, where_seen, screen); the resident writes the rest there. */
export function feedbackUrl(b: FeedbackBuild): string {
  const q = new URLSearchParams({
    template: "feedback.yml",
    build: feedbackCommit(b.commit),
    where_seen: seenOn(b),
    screen: feedbackScreen(b.from),
  });
  return `${FEEDBACK_FORM}?${q.toString()}`;
}
