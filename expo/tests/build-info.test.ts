/** B-03e: each build names the commit it came from, so a TestFlight build can be matched to the repository. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildLabel } from "../utils/buildInfo";

test("the About line shows version, short commit and profile", () => {
  assert.equal(
    buildLabel(
      "2.0.0",
      "563578b75368e6d3780fb557b10cf3b29769ae44",
      "production",
    ),
    "Version 2.0.0 · commit 563578b · production build",
  );
  assert.equal(
    buildLabel("2.0.0", "", ""),
    "Version 2.0.0 · commit not recorded",
  );
  assert.equal(
    buildLabel(undefined, "not-a-sha", ""),
    "Version unknown · commit not recorded",
  );
});

test("app.config.ts only adds to app.json (bundle ID and everything else come through unchanged)", () => {
  const s = readFileSync(join(__dirname, "..", "app.config.ts"), "utf8");
  assert.match(s, /\.\.\.config,/);
  assert.match(s, /\.\.\.config\.extra,/);
  assert.match(s, /EAS_BUILD_GIT_COMMIT_HASH/);
  assert.doesNotMatch(s, /bundleIdentifier: "/);
});

test("the About screen shows the build line", () => {
  const s = readFileSync(
    join(__dirname, "..", "app", "(tabs)", "today", "about.tsx"),
    "utf8",
  );
  assert.match(s, /buildLabel\(\s*Constants\.expoConfig\?\.version/);
});

test("B-03h: production keeps the App Store bundle ID; only the development variant gets its own", async () => {
  const appJson = JSON.parse(
    readFileSync(join(__dirname, "..", "app.json"), "utf8"),
  ).expo;
  const make = (await import("../app.config")).default as unknown as (c: {
    config: unknown;
  }) => {
    name: string;
    ios: { bundleIdentifier: string };
    extra: Record<string, unknown>;
  };
  const saved = process.env.APP_VARIANT;
  try {
    delete process.env.APP_VARIANT;
    const prod = make({ config: appJson });
    assert.equal(
      prod.ios.bundleIdentifier,
      "app.rork.anesthassist-medical-suite",
    );
    assert.equal(prod.name, appJson.name);
    assert.equal(
      (prod.extra.eas as { projectId: string }).projectId,
      appJson.extra.eas.projectId,
    );
    process.env.APP_VARIANT = "development";
    const dev = make({ config: appJson });
    assert.equal(
      dev.ios.bundleIdentifier,
      "app.rork.anesthassist-medical-suite.dev",
    );
    assert.equal(dev.name, "Gas (dev)");
  } finally {
    if (saved === undefined) delete process.env.APP_VARIANT;
    else process.env.APP_VARIANT = saved;
  }
});

test("only the development and simulator profiles set APP_VARIANT", () => {
  const eas = JSON.parse(
    readFileSync(join(__dirname, "..", "eas.json"), "utf8"),
  ).build;
  assert.equal(eas.development.env.APP_VARIANT, "development");
  assert.equal(eas.simulator.extends, "development");
  assert.equal(eas.simulator.ios.simulator, true);
  for (const p of ["base", "preview", "production"])
    assert.equal(eas[p].env?.APP_VARIANT, undefined, p);
});

test("D-80 review: a build not on gas-prod says so in its build line; production on gas-prod does not", () => {
  const dev = "https://ahcrfvhhxblbvpfqkjov.supabase.co";
  const prod = "https://jglsmskaeioeqpwlpmmf.supabase.co";
  assert.equal(
    buildLabel("2.0.0", "563578b75368e6d3780fb557b10cf3b29769ae44", "testflight", dev),
    "Version 2.0.0 · commit 563578b · testflight build · gas-dev",
  );
  assert.equal(
    buildLabel("2.0.0", "563578b75368e6d3780fb557b10cf3b29769ae44", "production", prod),
    "Version 2.0.0 · commit 563578b · production build",
  );
  assert.equal(buildLabel("2.0.0", "", "", ""), "Version 2.0.0 · commit not recorded · no server");
  assert.equal(
    buildLabel("2.0.0", "", "preview", "https://example.supabase.co"),
    "Version 2.0.0 · commit not recorded · preview build · other server",
  );
  // Both places that show the build line pass the build's Supabase URL.
  const about = readFileSync(join(__dirname, "..", "app", "(tabs)", "today", "about.tsx"), "utf8");
  assert.match(about, /buildProfile,\s*process\.env\.EXPO_PUBLIC_SUPABASE_URL \?\? "",\s*\)/);
  const feedback = readFileSync(join(__dirname, "..", "features", "Feedback.tsx"), "utf8");
  assert.match(feedback, /supabaseUrl: process\.env\.EXPO_PUBLIC_SUPABASE_URL \?\? ""/);
  assert.match(
    readFileSync(join(__dirname, "..", "content", "feedback.ts"), "utf8"),
    /buildLabel\(b\.version, b\.commit, b\.profile, b\.supabaseUrl\)/,
  );
});

test("D-80 review: only the production profile points at gas-prod, and testflight builds are never sent to App Store review", () => {
  const eas = JSON.parse(readFileSync(join(__dirname, "..", "eas.json"), "utf8")).build as Record<
    string,
    { extends?: string; env?: Record<string, string> }
  >;
  const envOf = (name: string): Record<string, string> => {
    const p = eas[name];
    return { ...(p.extends ? envOf(p.extends) : {}), ...(p.env ?? {}) };
  };
  const onProd = Object.keys(eas).filter((name) => /jglsmskaeioeqpwlpmmf/.test(envOf(name).EXPO_PUBLIC_SUPABASE_URL ?? ""));
  assert.deepEqual(onProd, ["production"]);
  const guide = readFileSync(join(__dirname, "..", "..", "ops", "guides", "TESTFLIGHT-LOOP.md"), "utf8").replace(/\s+/g, " ");
  assert.match(guide, /Testflight-profile builds are never submitted for App Store review/);
});
