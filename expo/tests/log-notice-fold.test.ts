// S-059: the standing ACGME notice on Log -> Progress folds behind one line; its words are unchanged (D-12). S-172 fix:
// the line is the kit's chevron row.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fileText, whereIs } from "./helpers/source";

const log = fileText(whereIs('title="What these counts are, and are not"', "log")[0]).replace(/\s+/g, " ");

test("S-059: the ACGME minimums notice sits inside one fold, words intact", () => {
  // S-172 fix (native feel): the fold is the chevron row Logged and Older log use, not a +/− Accordion; the notice
  // shows only while the row is open.
  // C2.3 (T-C2.3), table procedure: was `<Notice caution>`; what the counts cover is scope, so it is a note.
  assert.ok(!log.includes('<Accordion title="What these counts are, and are not"'), "no +/− fold");
  const start = log.indexOf('<Row title="What these counts are, and are not" expanded={countsOpen}');
  assert.ok(start > 0, "fold present");
  const fold = log.slice(start, log.indexOf(") : null}", start));
  assert.ok(fold.includes("{countsOpen ? ( <Appear> <Notice> {`US ACGME minimum experiences"), "the notice shows only while the row is open");
  assert.ok(
    fold.includes(
      "US ACGME minimum experiences, effective July 2026. Program verification is required. This is not the official ACGME log or a competency score. ${independence} No “600 total cases” requirement is asserted. Intracerebral experience must also meet the majority-open condition; months of ICU training are tracked by your program.",
    ),
  );
});

test("S-059: the progress panel stays above the fold line, the requirements below it", () => {
  const fold = log.indexOf('title="What these counts are, and are not"');
  const progress = log.indexOf('recorded cases${');
  assert.ok(progress > 0 && progress < fold, `${progress} before ${fold}`);
  assert.ok(log.indexOf("<Heading maxScale={wordFitCap([HEADING], width - 40, TITLE_SIZE + 2)}>Experience progress & requirements</Heading>") > fold);
});
