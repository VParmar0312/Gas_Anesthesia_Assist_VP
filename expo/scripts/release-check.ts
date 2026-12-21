import { releaseBlockers, reviewRecords } from "../content/review";
import { contentProblems } from "../content/validate";
import { runReleaseMockCheck } from "./release-mock-check";

// S-165: step 1, its own named step with its own PASS/FAIL line. Its code is kept apart from the review report's
// (which fails by design until named reviewers exist), and either one failing fails the run.
console.log("Step 1/2: mock ACGME origin in a release export (S-165)");
const mockCode = runReleaseMockCheck();

console.log("Step 2/2: clinical review report");
const structure = contentProblems(),
  blocked = releaseBlockers(reviewRecords);
if (structure.length) console.error(structure.join("\n"));
if (blocked.length)
  console.error(
    `Clinical release blocked: ${blocked.length} entries lack current authorized approval and matching acceptance fixtures.\n${blocked.join(", ")}`,
  );
const reviewCode = structure.length || blocked.length ? 1 : 0;
process.exitCode = mockCode || reviewCode ? 1 : 0;
