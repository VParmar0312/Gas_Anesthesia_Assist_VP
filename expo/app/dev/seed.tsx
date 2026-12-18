/**
 * U1.2 (S-072): gas-anesthesia://dev/seed?scene=demo loads a synthetic scene in a development build. In production
 * Metro folds `__DEV__` to false and drops the whole branch with its require, so neither the loader nor the scene
 * builder ships (tests/dev-seed-export.test.ts); the route only redirects to Today.
 */
import React from "react";
import { Redirect } from "expo-router";

export default function DevSeed() {
  if (__DEV__) {
    const { SeedLoader } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("../../features/dev/SeedLoader") as typeof import("../../features/dev/SeedLoader");
    return <SeedLoader />;
  }
  return <Redirect href="/today" />;
}
