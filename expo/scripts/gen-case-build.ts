/**
 * E-33c: writes the case-build server's shared files from the app's own content, so the server owns the prompt and
 * schema and the client sends neither (ops/design/AI-CASE-BUILDER.md). Run `npm run gen:case-build` after changing
 * content/ai/caseBuild.ts, the tools, the setups or the de-identifier; tests/case-build-server.test.ts fails while the
 * files are out of date.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { caseSharedFiles, setupWordsFile } from "./caseBuildShared";

// First, because the server's files hold a copy of it.
writeFileSync(join(__dirname, "..", "utils", "setupWords.ts"), setupWordsFile());
const root = join(__dirname, "..", "..", "supabase", "functions", "_shared");
for (const [name, text] of Object.entries(caseSharedFiles(readFileSync)))
  writeFileSync(join(root, name), text);
console.log(
  `wrote ${Object.keys(caseSharedFiles(readFileSync)).join(", ")} in supabase/functions/_shared`,
);
