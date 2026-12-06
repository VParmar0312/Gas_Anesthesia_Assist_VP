/** B-03e: the line on Preferences → About this build that names the version and the commit it was built from. */
export function buildLabel(
  version: string | undefined,
  commit: string | undefined,
  profile: string | undefined,
): string {
  const parts = [`Version ${version || "unknown"}`];
  parts.push(
    commit && /^[0-9a-f]{7,40}$/.test(commit)
      ? `commit ${commit.slice(0, 7)}`
      : "commit not recorded",
  );
  if (profile) parts.push(`${profile} build`);
  return parts.join(" · ");
}
