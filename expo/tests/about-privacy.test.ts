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
