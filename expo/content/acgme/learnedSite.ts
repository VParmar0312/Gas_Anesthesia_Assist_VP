/**
 * D-22, D-31 (D-57): where the live ACGME case entry form and case list are, learned on the resident's own phone.
 * The paths were never recorded (no Gas server may visit ACGME, ADR-001 §5), so the first time a resident files, they
 * open the form in the ACGME tab and tap "This is the case entry form". Gas then runs the read-only structure check on
 * that page and saves the path only when the form matches the field map; the case list is learned the same way, and
 * only when the read finds a table. Nothing here ever reaches a sign-in or account page: `candidatePath` refuses those
 * paths and the scripts refuse a page with a password field.
 */
import { AcgmeCase } from "./caseModel";
import { FieldMap } from "./fieldmap";
import { FieldShape, FillSite, liveSite } from "./fillScript";
import { structureHash, structureProblems } from "./structure";

export type LearnedSite = {
  entryPath?: string;
  listPath?: string;
  /** Structure hash of the form when its path was saved (labels and options only, never values). */
  hash?: string;
  learnedAt?: string;
};

export const emptyLearned: LearnedSite = {};

export function isLearnedSite(v: unknown): v is LearnedSite {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const o = v as Record<string, unknown>;
  return ["entryPath", "listPath", "hash", "learnedAt"].every(
    (k) => o[k] === undefined || typeof o[k] === "string",
  );
}

/** Same words as the fill script's own deny list: sign-in and account pages are never candidates. */
const DENY =
  /(sign-?in|log-?in|logon|logout|account|password|passwd|mfa|2fa|two-?factor|otp|verify|auth|sso|saml|oauth|profile|settings)/i;

/** The path of an ACGME page that may be learned, or null (another host, plain http, credentials, a sign-in page). */
export function candidatePath(url: string, site: FillSite = liveSite): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password) return null;
  if (!site.hosts.includes(u.hostname.toLowerCase())) return null;
  if (DENY.test(u.pathname) || u.pathname === "/" || !u.pathname) return null;
  return u.pathname;
}

/** The live site with whatever this phone has learned. */
export function siteWith(learned: LearnedSite, base: FillSite = liveSite): FillSite {
  return {
    ...base,
    entryPaths: learned.entryPath ? [learned.entryPath] : [],
    listPaths: learned.listPath ? [learned.listPath] : [],
  };
}

/** A site that allows exactly one path, for the one-time check before a path is saved. */
export const trialSite = (
  path: string,
  kind: "entry" | "list",
  base: FillSite = liveSite,
): FillSite =>
  kind === "entry"
    ? { ...base, entryPaths: [path], listPaths: [] }
    : { ...base, entryPaths: [], listPaths: [path] };

/**
 * After the structure check on a page the resident named as the case entry form: the learned site when the form
 * matches the map for this case's kind, or the problems that stop it from being saved.
 */
export function learnEntry(
  learned: LearnedSite,
  path: string,
  map: FieldMap,
  kind: AcgmeCase["kind"],
  shapes: Record<string, FieldShape>,
  now: Date,
): { ok: true; learned: LearnedSite } | { ok: false; problems: string[] } {
  const problems = structureProblems(map, kind, shapes);
  if (problems.length) return { ok: false, problems };
  return {
    ok: true,
    learned: {
      ...learned,
      entryPath: path,
      hash: structureHash(shapes),
      learnedAt: now.toISOString(),
    },
  };
}

/** After a list read on a page the resident named as their case list: saved only when a table was found. */
export function learnList(
  learned: LearnedSite,
  path: string,
  tableFound: boolean,
  now: Date,
): LearnedSite | null {
  return tableFound
    ? { ...learned, listPath: path, learnedAt: now.toISOString() }
    : null;
}
