/**
 * B-03e: stamps each build with the commit it was built from, so the owner can tell which version a TestFlight build
 * is. Everything else stays in app.json (this file only adds to it). EAS sets EAS_BUILD_GIT_COMMIT_HASH and
 * EAS_BUILD_PROFILE on its build machines; a local build falls back to `git rev-parse`.
 */
import { execSync } from "node:child_process";
import type { ConfigContext, ExpoConfig } from "expo/config";

function commit(): string {
  if (process.env.EAS_BUILD_GIT_COMMIT_HASH)
    return process.env.EAS_BUILD_GIT_COMMIT_HASH;
  try {
    return execSync("git rev-parse HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

export default ({ config }: ConfigContext): ExpoConfig =>
  ({
    ...config,
    extra: {
      ...config.extra,
      buildCommit: commit(),
      buildProfile: process.env.EAS_BUILD_PROFILE ?? "",
    },
  }) as ExpoConfig;
