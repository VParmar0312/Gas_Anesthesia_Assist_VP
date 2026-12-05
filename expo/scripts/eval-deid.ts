/** E-03: prints the de-identification recall report on tests/fixtures/deid-golden.json. */
import fs from "node:fs";
import path from "node:path";
import { DeidSnippet, evaluateDeid, formatDeidReport } from "../utils/deidEval";

const golden: { keepNames: string[]; snippets: DeidSnippet[] } = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "..", "tests", "fixtures", "deid-golden.json"),
    "utf8",
  ),
);
console.log(formatDeidReport(evaluateDeid(golden.snippets, golden.keepNames)));
