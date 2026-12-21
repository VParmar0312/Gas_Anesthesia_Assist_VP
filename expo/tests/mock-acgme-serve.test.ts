/**
 * U3.1 (S-081): the local mock ACGME server a simulator files against. It starts, serves the entry page after the
 * synthetic sign-in, counts one submission, and reports the counts at GET /mock/state (never the entries' values).
 * Runs on 127.0.0.1 on a free port; no live host is touched.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { PATHS } from "./mock-acgme/pages";
import { startMockAcgme } from "./mock-acgme/server";
import { serveMock } from "../scripts/mock-acgme-serve";
import { fileText } from "./helpers/source";

test("the mock server signs in, serves the entry page, counts a submission and reports it at /mock/state", async () => {
  const mock = await startMockAcgme(0);
  try {
    assert.match(mock.url, /^http:\/\/127\.0\.0\.1:\d+$/);
    const before = await fetch(`${mock.url}/mock/state`, { redirect: "manual" });
    assert.equal(before.status, 200);
    assert.deepEqual(await before.json(), { submits: 0, signIns: 0, entries: 0 });

    const signIn = await fetch(`${mock.url}${PATHS.signIn}`, {
      method: "POST",
      body: "user=synthetic",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      redirect: "manual",
    });
    assert.equal(signIn.status, 303);
    const cookie = (signIn.headers.get("set-cookie") ?? "").split(";")[0];
    assert.ok(cookie);

    const entry = await fetch(`${mock.url}${PATHS.entry}`, { headers: { cookie }, redirect: "manual" });
    assert.equal(entry.status, 200);
    assert.match(await entry.text(), /<form/i);

    const post = await fetch(`${mock.url}${PATHS.entry}`, {
      method: "POST",
      body: "f1=synthetic",
      headers: { cookie, "content-type": "application/x-www-form-urlencoded" },
      redirect: "manual",
    });
    assert.equal(post.status, 303);
    assert.equal(post.headers.get("location"), PATHS.list);

    const after = await fetch(`${mock.url}/mock/state`, { redirect: "manual" });
    assert.equal(after.status, 200);
    assert.match(after.headers.get("content-type") ?? "", /application\/json/);
    assert.deepEqual(await after.json(), { submits: 1, signIns: 1, entries: 1 });
    assert.equal(mock.submits, 1);
  } finally {
    await mock.close();
  }
});

test("npm run mock:acgme serves on 127.0.0.1:8137, the origin sim:metro gives the development build", () => {
  const pkg = JSON.parse(fileText("package.json")) as { scripts: Record<string, string> };
  assert.equal(pkg.scripts["mock:acgme"], "tsx scripts/mock-acgme-serve.ts");
  assert.match(pkg.scripts["sim:metro"], /EXPO_PUBLIC_ACGME_MOCK_ORIGIN=http:\/\/127\.0\.0\.1:8137 /);
  assert.match(pkg.scripts["sim:metro"], /tsx scripts\/mock-acgme-serve\.ts &/);
  assert.match(pkg.scripts["sim:metro"], /expo start --dev-client/);
  assert.match(fileText("scripts/mock-acgme-serve.ts"), /startMockAcgme\(PORT\)/);
  assert.match(fileText("scripts/mock-acgme-serve.ts"), /const PORT = 8137;/);
});

// S-162 item 2: a taken port fails loudly. The test takes a random free port with a plain TCP server (never 8137).
test("when the port is in use the mock names the port and exits 1; importing the script binds nothing", async () => {
  const blocker = net.createServer();
  await new Promise<void>((r) => blocker.listen(0, "127.0.0.1", () => r()));
  const port = (blocker.address() as net.AddressInfo).port;
  try {
    await assert.rejects(startMockAcgme(port), (e: NodeJS.ErrnoException) => e.code === "EADDRINUSE");
    const lines: string[] = [];
    const codes: number[] = [];
    await serveMock(startMockAcgme(port), port, {
      log: (l) => lines.push(`log ${l}`),
      error: (l) => lines.push(`error ${l}`),
      exit: (c) => codes.push(c),
    });
    assert.deepEqual(codes, [1]);
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`^error Port ${port} is in use`));
  } finally {
    await new Promise<void>((r) => blocker.close(() => r()));
  }
  // A free port starts and logs, and exits nothing.
  const lines: string[] = [];
  const codes: number[] = [];
  const started = startMockAcgme(0);
  await serveMock(started, 0, { log: (l) => lines.push(l), error: (l) => lines.push(l), exit: (c) => codes.push(c) });
  await (await started).close();
  assert.deepEqual(codes, []);
  assert.match(lines[0], /^Mock ACGME at http:\/\/127\.0\.0\.1:\d+ /);
  // The script starts the server only when run directly, so this test's import never took 8137.
  assert.match(fileText("scripts/mock-acgme-serve.ts"), /if \(require\.main === module\) void serveMock\(startMockAcgme\(PORT\), PORT\);/);
});

test("npm run sim:metro stops, and never starts Metro, when the mock server dies", () => {
  const pkg = JSON.parse(fileText("package.json")) as { scripts: Record<string, string> };
  const sim = pkg.scripts["sim:metro"];
  assert.match(sim, /tsx scripts\/mock-acgme-serve\.ts & pid=\$!;/);
  assert.match(sim, /kill -0 \$pid 2>\/dev\/null \|\| \{ [^}]*exit 1; \}; expo start --dev-client/);
  assert.match(sim, /trap "kill \$pid 2>\/dev\/null" EXIT;/);
});
