/**
 * C-31: the dev evaluation token can never reach case-build from a release build, and the function needs a signed-in
 * resident unless the project explicitly turns the evaluation path on (GAS_ALLOW_EVAL_TOKEN="true", gas-dev only).
 * Pure checks and source reads; no network, synthetic ids only.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(__dirname, "..");
const shared = join(root, "..", "supabase", "functions", "_shared");
type CallerKind = "user" | "eval" | "refuse";
type Identify = (
  d: { verify(jwt: string): Promise<string | null> },
  h: string | null | undefined,
) => Promise<{ ok: boolean; status?: number }>;
// Computed paths keep the Deno files out of the app's type check; tsx runs them as plain TypeScript.
let callerKind: (
  allow: string | undefined,
  token: string | undefined,
  given: string | null,
) => CallerKind;
let identify: Identify;
test.before(async () => {
  ({ callerKind } = await import(join(shared, "request.ts")));
  ({ identify } = await import(join(shared, "charge.ts")));
});

const TOKEN = "synthetic-eval-token-0001";

test("C-31: without the dev switch the evaluation header is ignored, so the resident path decides", () => {
  for (const allow of [undefined, "", "false", "1", "TRUE", "yes", " true"])
    for (const given of [TOKEN, "wrong", "", null])
      assert.equal(callerKind(allow, TOKEN, given), "user", `${allow}/${given}`);
  // The switch alone is not enough: no token configured means no evaluation path.
  assert.equal(callerKind("true", undefined, TOKEN), "user");
  assert.equal(callerKind("true", "", ""), "user");
});

test("C-31: with the dev switch, only the exact token is the evaluation; a wrong one is refused", () => {
  assert.equal(callerKind("true", TOKEN, TOKEN), "eval");
  assert.equal(callerKind("true", TOKEN, "wrong"), "refuse");
  assert.equal(callerKind("true", TOKEN, TOKEN + "x"), "refuse");
  assert.equal(callerKind("true", TOKEN, ""), "refuse");
  assert.equal(callerKind("true", TOKEN, null), "user");
});

test("C-31: on the resident path a request without a valid user token is refused with 401", async () => {
  const verify = async (jwt: string) =>
    jwt === "good-user-jwt" ? "00000000-0000-4000-8000-000000000031" : null;
  // gas-prod: no switch, the eval header present, no Authorization.
  assert.equal(callerKind(undefined, undefined, TOKEN), "user");
  for (const h of [null, undefined, "", "Bearer ", "Basic abc", "Bearer anon-key"])
    assert.equal((await identify({ verify }, h)).status, 401, String(h));
  assert.equal((await identify({ verify }, "Bearer good-user-jwt")).ok, true);
});

test("C-31: the function asks callerKind first and meters every caller except the switched-on evaluation", () => {
  const src = readFileSync(
    join(shared, "..", "case-build", "index.ts"),
    "utf8",
  );
  const at = (s: string) => {
    const i = src.indexOf(s);
    assert.ok(i >= 0, s);
    return i;
  };
  assert.ok(at("callerKind(") < at("identify(deps"));
  assert.ok(at('if (kind === "refuse")') < at('if (kind === "user")'));
  assert.ok(at('if (kind === "user")') < at("identify(deps"));
  assert.ok(src.includes('Deno.env.get("GAS_ALLOW_EVAL_TOKEN")'));
  // The old path, which honoured the header whenever GAS_EVAL_TOKEN was set, is gone.
  assert.equal(src.includes("if (given !== null)"), false);
  assert.equal(src.includes("sameToken("), false);
});

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx|js)$/.test(name) ? [path] : [];
  });
}

test("C-31: no app source or build profile carries the evaluation token or its header", () => {
  const pattern = /x-gas-eval-token|EVAL_TOKEN|evalToken/i;
  const hits: string[] = [];
  for (const dir of ["app", "components", "constants", "content", "features", "services", "utils"])
    for (const file of files(join(root, dir)))
      if (pattern.test(readFileSync(file, "utf8")))
        hits.push(relative(root, file));
  for (const file of ["app.json", "app.config.ts", "eas.json"])
    if (pattern.test(readFileSync(join(root, file), "utf8"))) hits.push(file);
  assert.deepEqual(hits, []);
  // The only sender is the evaluation script, which no app file imports.
  for (const dir of ["app", "components", "content", "features", "services", "utils"])
    for (const file of files(join(root, dir)))
      assert.equal(
        /from ["'](\.\.\/)+scripts\//.test(readFileSync(file, "utf8")),
        false,
        relative(root, file),
      );
});

test("C-31: the app's function call sends the body and the resident's session only, never extra headers", () => {
  const core = readFileSync(join(root, "services", "supabaseCore.ts"), "utf8");
  assert.match(core, /if \(!s\.session\) return \{ status: 401, body: null \};/);
  assert.match(core, /client\.functions\.invoke\(name, \{ body \}\)/);
  assert.equal(/functions\.invoke\([^)]*headers/.test(core), false);
});
