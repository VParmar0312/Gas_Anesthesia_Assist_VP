/** The gas-prod Supabase project (D-68); only the production profile points at it (eas.json). */
export const PROD_SUPABASE_REF = "jglsmskaeioeqpwlpmmf";
/** The gas-dev Supabase project every other profile uses. */
export const DEV_SUPABASE_REF = "ahcrfvhhxblbvpfqkjov";

/** Which backend a build talks to, by its Supabase URL. */
export function backendName(url: string | undefined): string {
  const u = (url ?? "").trim();
  if (!u) return "no server";
  if (u === `https://${PROD_SUPABASE_REF}.supabase.co`) return "gas-prod";
  if (u === `https://${DEV_SUPABASE_REF}.supabase.co`) return "gas-dev";
  return "other server";
}

/**
 * B-03e: the line on Preferences → About this build that names the version and the commit it was built from. With the
 * build's Supabase URL, a build that does not talk to gas-prod says which server it uses ("testflight build · gas-dev"),
 * so a testflight-profile store build is never mistaken for the production one (D-80).
 */
export function buildLabel(
  version: string | undefined,
  commit: string | undefined,
  profile: string | undefined,
  supabaseUrl?: string,
): string {
  const parts = [`Version ${version || "unknown"}`];
  parts.push(
    commit && /^[0-9a-f]{7,40}$/.test(commit)
      ? `commit ${commit.slice(0, 7)}`
      : "commit not recorded",
  );
  if (profile) parts.push(`${profile} build`);
  if (supabaseUrl !== undefined) {
    const backend = backendName(supabaseUrl);
    if (backend !== "gas-prod") parts.push(backend);
  }
  return parts.join(" · ");
}
