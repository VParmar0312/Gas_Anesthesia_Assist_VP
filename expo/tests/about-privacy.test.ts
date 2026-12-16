/**
 * C-19a: the About screen's privacy paragraph names everything the phone reaches without an account. The calendar
 * fetch (K-33, services/scheduleFeedCore.ts) and the ACGME tab (D-13) leave the phone too, so "nothing leaves this
 * phone except the source links" was not true.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const about = readFileSync(
  join(__dirname, "..", "app", "(tabs)", "today", "about.tsx"),
  "utf8",
).replace(/\s+/g, " ");

test("C-19a: the About privacy text names the calendar link and the ACGME tab, not only source links", () => {
  assert.doesNotMatch(
    about,
    /nothing leaves this phone except the source links/,
  );
  assert.match(
    about,
    /Without an account, the phone reaches only the source links you open, your calendar link if you connect one, and the ACGME site in the ACGME tab\./,
  );
});

test("B-23 / D-69: the support page gives the contact address, the in-app deletion path and the privacy link", () => {
  const page = readFileSync(
    join(__dirname, "..", "..", "docs", "support.html"),
    "utf8",
  );
  assert.match(page, /mailto:apeironresearch01@gmail\.com/);
  assert.match(page, /Preferences, Account, Delete account/);
  assert.match(page, /href="privacy-policy\.html"/);
  // The deletion words match what the app says the server keeps (content/account.ts DELETE_ACCOUNT.deletes).
  assert.match(page, /no link to any account/);
});

test("C-08c: the app, the support page and the 2.0 policy all say de-linked usage records are deleted after their UTC day", () => {
  const app = readFileSync(
    join(__dirname, "..", "content", "account.ts"),
    "utf8",
  );
  const support = readFileSync(
    join(__dirname, "..", "..", "docs", "support.html"),
    "utf8",
  );
  const policy = readFileSync(
    join(__dirname, "..", "..", "ops", "drafts", "privacy-policy-2.0.html"),
    "utf8",
  );
  for (const [name, text] of [
    ["app", app],
    ["support", support],
  ] as const)
    assert.match(text, /deletes them after midnight UTC/, name);
  assert.match(policy, /deleted shortly after midnight UTC/);
  assert.doesNotMatch(policy, /records have no end date/);
  // The purge that makes this true (supabase/migrations/20261216100000_purge_delinked_usage.sql, pg check 10).
  const sql = readFileSync(
    join(
      __dirname,
      "..",
      "..",
      "supabase",
      "migrations",
      "20261216100000_purge_delinked_usage.sql",
    ),
    "utf8",
  );
  assert.match(
    sql,
    /where user_id is null\s+and created_at < date_trunc\('day'/,
  );
  assert.match(
    sql,
    /cron\.schedule\('gas-purge-delinked-usage', '15 0 \* \* \*'/,
  );
});
