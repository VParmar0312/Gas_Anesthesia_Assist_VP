/**
 * P-08 (ADR-003 §4): rules every Supabase migration keeps, read from the SQL files themselves, so a new table or
 * function cannot reach a project without them.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(__dirname, "..", "..", "supabase", "migrations");
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".sql"))
  .sort();
// Comments removed so a rule mentioned in prose does not count as the statement.
const sql = files
  .map((f) => readFileSync(join(dir, f), "utf8").replace(/--.*$/gm, ""))
  .join("\n");

const names = (re: RegExp) => [...sql.matchAll(re)].map((m) => m[1]);
const tables = names(/create table public\.(\w+)/g);
const functions = names(/create function public\.(\w+)\s*\(/g);

test("P-08: migrations are timestamped and in order", () => {
  assert.ok(files.length >= 4);
  for (const f of files) assert.match(f, /^\d{14}_[a-z0-9_]+\.sql$/);
});

test("P-08: every table has row-level security on and nothing granted to anonymous callers", () => {
  assert.ok(tables.length >= 2);
  for (const t of tables) {
    assert.match(
      sql,
      new RegExp(`alter table public\\.${t} enable row level security`),
      t,
    );
    assert.doesNotMatch(
      sql,
      new RegExp(
        `grant [^;]* on [^;]*public\\.${t}\\b[^;]* to [^;]*\\banon\\b`,
      ),
      t,
    );
  }
});

test("P-08: policies call auth.uid() once per query, not once per row", () => {
  const perRow = /(?<!select )auth\.uid\(\)/;
  assert.match("using (auth.uid() = id)", perRow); // the rule catches the bare form
  assert.doesNotMatch(sql, perRow);
  assert.doesNotMatch(sql, /auth\.role\(\)/);
});

test("P-08: functions run as the caller with a fixed search path and are closed to anonymous callers", () => {
  assert.ok(functions.length >= 3);
  assert.doesNotMatch(sql, /security definer/i);
  for (const f of functions) {
    const body = sql.slice(sql.indexOf(`create function public.${f}`));
    const head = body.slice(0, body.indexOf("$$"));
    assert.match(head, /security invoker/, f);
    assert.match(head, /set search_path = ''/, f);
    assert.match(
      sql,
      new RegExp(
        `revoke execute on function public\\.${f}\\([^)]*\\) from public, anon`,
      ),
      f,
    );
  }
});

test("P-08: the all-accounts day total has an index on created_at, and updated_at is set by the server", () => {
  assert.match(sql, /create index \w+ on public\.ai_usage \(created_at\)/);
  assert.match(
    sql,
    /before update on public\.profiles\s+for each row execute function public\.touch_updated_at\(\)/,
  );
  assert.match(
    sql,
    /revoke update \(updated_at\) on public\.profiles from authenticated/,
  );
  // A resident can never grant themselves a role, write spend, or change it.
  assert.doesNotMatch(
    sql,
    /grant [^;]*\(([^)]*\brole\b[^)]*)\) on public\.profiles to authenticated/,
  );
  assert.doesNotMatch(
    sql,
    /grant [^;]*(insert|update|delete)[^;]* on public\.ai_usage to authenticated/,
  );
});
