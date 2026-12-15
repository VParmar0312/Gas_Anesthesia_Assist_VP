/**
 * E-33e (D-53, D-16, E-25): one call to the case-build server, from the de-identified plan to a merged build, with
 * every way it can fail ending on the rules Gas already applied on the phone. Pure: the network call is passed in, so
 * the tests run it with fakes (tests/case-build-call.test.ts); services/caseBuild.ts supplies supabase.functions.invoke.
 *
 * Nothing here decides whether a call may happen; the caller checks consent (content/aiConsent.ts canSend) and
 * sign-in first, and passes only text that has been through the identifier review (D-07).
 */
import { buildSource, type BuildSource } from "./resultDetails";
import type { ParsedPlan } from "../acgme/parsePlan";
import {
  type Dropped,
  type MergedBuild,
  mergeWithRules,
  readResponse,
  setupCandidates,
  setupTitle,
  validateCaseBuild,
} from "./caseBuild";

/** What the server answered: an HTTP status (0 when it could not be reached) and the parsed JSON body, if any. */
export type Invoke = (
  body: Record<string, unknown>,
) => Promise<{ status: number; body: unknown }>;

export type Meter = {
  level: "normal" | "over-target" | "warn" | "ceiling";
  remainingUsd: number;
};

export type BuildOutcome =
  | {
      kind: "built";
      merged: MergedBuild;
      dropped: Dropped[];
      meter?: Meter;
      source?: BuildSource;
    }
  | {
      kind: "rules";
      reason:
        | "signed-out"
        | "budget"
        | "day-limit"
        | "request-limit"
        | "offline"
        | "server"
        | "refused"
        | "unreadable";
      /** For "budget", "day-limit" and "request-limit": the first day the builder works again (YYYY-MM-DD). */
      resumes?: string;
    };

const rec = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

/** Keep the full roster on device. Match complete names in the reviewed text, including on retry.
 * Limits match supabase/functions/_shared/request.ts. Never truncate a name into a different one. */
export function mentionedStaff(clean: string, staff: string[]) {
  const seen = new Set<string>();
  const matches: string[] = [];
  const text = clean.normalize("NFC").replace(/\s+/gu, " ");
  for (const raw of staff) {
    const name = raw.normalize("NFC").trim().replace(/\s+/gu, " ");
    const key = name.toLowerCase();
    if (!name || name.length > 60 || seen.has(key)) continue;
    seen.add(key);
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const boundary = "[^\\p{L}\\p{M}\\p{N}_'’-]";
    if (
      new RegExp(
        "(^|" + boundary + ")" + escaped + "(?=$|" + boundary + ")",
        "iu",
      ).test(text)
    ) {
      matches.push(name);
      if (matches.length === 40) break;
    }
  }
  return matches;
}

export async function runCaseBuild(
  invoke: Invoke,
  input: { clean: string; staff: string[]; parsed: ParsedPlan },
): Promise<BuildOutcome> {
  const staff = mentionedStaff(input.clean, input.staff);
  const candidates = setupCandidates(input.clean, input.parsed);
  let res: { status: number; body: unknown };
  try {
    res = await invoke({
      clean: input.clean,
      staff,
      candidates: candidates.map((id) => ({ id, title: setupTitle(id) })),
    });
  } catch {
    return { kind: "rules", reason: "offline" };
  }
  const b = rec(res.body);
  if (res.status === 0) return { kind: "rules", reason: "offline" };
  if (res.status === 401) return { kind: "rules", reason: "signed-out" };
  // 429 is the resident's monthly ceiling (D-21), or with scope "day" the ceiling on all of Gas's spend today (L-25),
  // or with scope "requests" the resident's own cap on calls per UTC day (C-14).
  if (res.status === 429)
    return {
      kind: "rules",
      reason:
        b.scope === "requests"
          ? "request-limit"
          : b.scope === "day"
            ? "day-limit"
            : "budget",
      ...(typeof b.resumes === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.resumes)
        ? { resumes: b.resumes }
        : {}),
    };
  // 422 is the server's own identifier recheck refusing the text (D-07); 400 a request the server would not take.
  if (res.status === 422 || res.status === 400)
    return { kind: "rules", reason: "refused" };
  if (res.status !== 200) return { kind: "rules", reason: "server" };
  const read = readResponse({
    stop_reason: typeof b.stop_reason === "string" ? b.stop_reason : null,
    content: [{ type: "text", text: typeof b.text === "string" ? b.text : "" }],
  });
  if (!read.ok) return { kind: "rules", reason: "unreadable" };
  const { build, dropped } = validateCaseBuild(
    read.raw,
    input.clean,
    staff,
    candidates,
  );
  const m = rec(b.meter);
  const meter: Meter | undefined =
    typeof m.level === "string" &&
    ["normal", "over-target", "warn", "ceiling"].includes(m.level) &&
    typeof m.remainingUsd === "number"
      ? { level: m.level as Meter["level"], remainingUsd: m.remainingUsd }
      : undefined;
  return {
    kind: "built",
    source: buildSource(b.model, b.version),
    merged: mergeWithRules(input.parsed, build),
    dropped,
    ...(meter ? { meter } : {}),
  };
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * One line for the case's history when the builder did not add anything, or null when nothing needs saying. The
 * resident sees what the phone filled either way; the line says only why there are no suggestions (D-51: no model
 * names on everyday screens).
 */
export function outcomeNote(o: BuildOutcome): string | null {
  if (o.kind === "built") return null;
  switch (o.reason) {
    case "budget": {
      const d = o.resumes ? new Date(`${o.resumes}T12:00:00Z`) : null;
      return d
        ? `Suggestions paused for this month; they resume ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}. Everything on the phone still works.`
        : "Suggestions paused for this month. Everything on the phone still works.";
    }
    case "day-limit":
      return "Suggestions from the plan are paused for the rest of today (UTC) for everyone using Gas; they resume tomorrow. Everything on the phone still works.";
    case "request-limit":
      return "Suggestions paused until tomorrow; everything on the phone still works.";
    case "signed-out":
      return "Sign in again (Preferences → Account) for suggestions from the plan.";
    case "refused":
      return "No suggestions: the server's identifier check stopped the plan text. Gas filled what it read on the phone.";
    default:
      return null;
  }
}
