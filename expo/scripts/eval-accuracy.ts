import { accuracyReport } from "./accuracy-report";
const report = accuracyReport();
process.stdout.write(report.markdown);
if (process.argv.includes("--strict") && report.gaps.length) {
  console.error("Low or missing results\n" + report.gaps.join("\n"));
  process.exitCode = 1;
}
