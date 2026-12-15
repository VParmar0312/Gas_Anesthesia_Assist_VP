/**
 * E-05 (App Store Review Guideline 5.1.2(i); ADR-002 §5): explicit consent per AI feature before anything is sent to a
 * third-party AI service. Each feature has a disclosure (what is sent, where it goes, what is kept); consent is given
 * to one version of that disclosure, so rewording it asks again. Nothing is on by default.
 *
 * `canSend` is the only gate the network layer may use. It is false unless the feature is live in this build, the
 * provider facts in the disclosure have been verified (PROVIDER_FACTS.verifiedOn, row C-16), and the resident said yes
 * to this exact disclosure version. D-57 (9 Dec 2026): the case builder ships live in TestFlight (plan and dictation);
 * the resident is asked once, on the screen where the plan is entered (features/AiAsk.tsx), and can withdraw in
 * Preferences. D-82: dictated pre-charting moves to 3.0-1, so the "dictation" feature is not live in 2.0
 * (content/dictation.ts DICTATION_ENABLED).
 */
import { DICTATION_ENABLED } from "./dictation";

export type AiFeatureId = "plan" | "dictation" | "attending" | "literature";

export type AiFeature = {
  id: AiFeatureId;
  title: string;
  /** Exactly what leaves the phone. */
  sends: string;
  /** Who receives it and why. */
  to: string;
  /** What is kept, and by whom. */
  kept: string;
  /** Bumped whenever the text above changes; consent to an older version no longer counts. */
  version: number;
  /** True only when the feature ships in this build (ledger rows E-06b, E-06a, F-09a, E-21). */
  live: boolean;
  rows: string[];
};

/** Facts about the AI provider that the disclosures rely on; verifiedOn stays empty until row C-16 records them. */
export const PROVIDER_FACTS = {
  provider: "Anthropic (Claude API)",
  // D-57: Anthropic confirmed zero data retention for the studio's organization (owner, 9 Dec 2026).
  retention:
    "Anthropic keeps no copy of the request or the answer (zero data retention).",
  verifiedOn: "2026-12-09",
};

// C-28: the server's ai_usage row carries the account id (supabase/migrations/20261209190000_profiles_ai_usage.sql), so the
// disclosure says so. D-70 (owner, 15 Dec 2026): this is a clarification for close-peer testers, not a re-ask, so the version
// stays 2. C-08: when the account is deleted the row
// stays without the account id (20261215120000_ai_usage_kept_on_account_delete.sql); the delete step says so
// (content/account.ts DELETE_ACCOUNT.deletes), so this text and its version are unchanged.
const SERVER =
  "Gas's server passes it to Anthropic's Claude API and keeps no copy of the text: only a record, under your account, of the request time, model, size and cost, for the monthly limit. Anthropic keeps no copy either (zero data retention).";

export const AI_FEATURES: AiFeature[] = [
  {
    id: "plan",
    title: "Plan to case log",
    sends:
      "The plan text after the identifier check, as you accepted it on the review screen. Never the original text, your name or any record number.",
    to: `${SERVER} Claude fills the case-log fields, the checklist and the questions for anything missing.`,
    kept: "The filled fields stay on this phone until you log the case.",
    version: 2,
    live: true,
    rows: ["E-06b", "E-12", "E-13"],
  },
  {
    id: "dictation",
    title: "Dictated pre-charting",
    sends:
      "The transcript of what you dictated, after the identifier check and your review. The audio is transcribed on this phone and never sent.",
    to: `${SERVER} Claude turns the transcript into a structured plan.`,
    kept: "The structured plan stays on this phone.",
    version: 2,
    // D-82: not live in 2.0; returns with 3.0-1 when DICTATION_ENABLED is flipped.
    live: DICTATION_ENABLED,
    rows: ["E-06a"],
  },
  {
    id: "attending",
    title: "Attending preference updates",
    sends:
      "The attending's name you chose and the preference wording from your plan, after the identifier check.",
    to: `${SERVER} Claude suggests changes to that attending's preference page; you confirm before anything is shared.`,
    kept: "Only the preferences you confirm are kept, on this phone and in your program's shared copy.",
    version: 2,
    live: false,
    rows: ["F-09a"],
  },
  {
    id: "literature",
    title: "Literature for the case",
    sends:
      'Search words for the procedure and the conditions in the plan (for example "laparoscopic cholecystectomy, obstructive sleep apnea"), never the plan text itself.',
    to: "Gas's server searches PubMed and sends the abstracts it finds, not your plan, to Claude for a short summary. Every citation comes from the search.",
    kept: "Nothing about the search is kept on the server.",
    version: 1,
    live: false,
    rows: ["E-21", "E-22"],
  },
];

export type AiConsent = {
  feature: AiFeatureId;
  version: number;
  grantedAt: string;
};

export function isAiConsents(value: unknown): value is AiConsent[] {
  return (
    Array.isArray(value) &&
    value.every(
      (c) =>
        !!c &&
        typeof c === "object" &&
        AI_FEATURES.some((f) => f.id === (c as AiConsent).feature) &&
        Number.isInteger((c as AiConsent).version) &&
        typeof (c as AiConsent).grantedAt === "string",
    )
  );
}

export const providerVerified = () =>
  PROVIDER_FACTS.verifiedOn !== "" && PROVIDER_FACTS.retention !== "";

/**
 * D-70 (owner, 15 Dec 2026): the C-28 wording correction is a clarification, not a re-ask, so the versions went back
 * from 3 to 2. A tester who had already said yes to version 3 (the same disclosure in substance, already shown) is not
 * asked again: for these features, while the current version is 2, a stored version 3 also counts. No other number
 * counts; any later rewording bumps past 3 and asks again.
 */
export const EQUIVALENT_VERSIONS: Partial<
  Record<AiFeatureId, { current: number; accepts: number[] }>
> = {
  plan: { current: 2, accepts: [3] },
  dictation: { current: 2, accepts: [3] },
  attending: { current: 2, accepts: [3] },
};

const consentCounts = (f: AiFeature, version: number) =>
  version === f.version ||
  (EQUIVALENT_VERSIONS[f.id]?.current === f.version &&
    !!EQUIVALENT_VERSIONS[f.id]?.accepts.includes(version));

/** Whether this feature may send anything now. */
export function canSend(
  id: AiFeatureId,
  consents: AiConsent[],
  features: AiFeature[] = AI_FEATURES,
  verified: boolean = providerVerified(),
): boolean {
  const f = features.find((x) => x.id === id);
  if (!f || !f.live || !verified) return false;
  return consents.some((c) => c.feature === id && consentCounts(f, c.version));
}

export function grant(
  consents: AiConsent[],
  f: AiFeature,
  now = new Date(),
): AiConsent[] {
  return [
    ...consents.filter((c) => c.feature !== f.id),
    { feature: f.id, version: f.version, grantedAt: now.toISOString() },
  ];
}

export function withdraw(consents: AiConsent[], id: AiFeatureId): AiConsent[] {
  return consents.filter((c) => c.feature !== id);
}

/** Features that may ask for consent in this build (live and provider facts verified). */
export const askableFeatures = (
  features: AiFeature[] = AI_FEATURES,
  verified: boolean = providerVerified(),
) => (verified ? features.filter((f) => f.live) : []);
