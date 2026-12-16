/**
 * E-33d (D-09, D-53): scores the AI case builder on the plan golden set through the gas-dev Edge Function, with a
 * dollar cap. Every call's tokens and cost are added up; the run stops before a call once the cap is reached, and one
 * row is appended to ops/evals/ai-spend.md. Golden plans are synthetic (tests/fixtures/plan-golden.json).
 *
 *   npm run eval:ai -- --limit 3                 smoke test (Haiku, effort low)
 *   npm run eval:ai -- --limit 52 --max-usd 0.50 full set
 *   flags: --model claude-sonnet-5-5, --effort medium, --url <function url>, --offset N
 *   --fixture plan-heldout.json                  another synthetic set in tests/fixtures (default plan-golden.json)
 *   --save <file>                                keep the raw answers (outside the repository: they hold plan text)
 *   --replay <file>                              re-score saved answers with today's validation and merge; no calls
 *   --json [file]                                P-09b: also write the case builder's record (counts and miss
 *                                                positions, no plan text) to ops/evals/results/, or to the file
 *
 * The cloud session's proxy adds the gas-dev evaluation token to requests for that host; elsewhere set
 * GAS_EVAL_TOKEN. The function's prompt fingerprint must match this repository or the run stops before scoring.
 * C-31: the function honours the token only where GAS_ALLOW_EVAL_TOKEN is "true" (gas-dev); elsewhere the run gets 401.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  buildPrediction,
  CASE_BUILD_MODELS,
  CASE_BUILD_PROMPT_VERSION,
  caseBuildSchema,
  mergeWithRules,
  readResponse,
  setupCandidates,
  setupTitle,
  systemPrompt,
  validateCaseBuild,
  type Dropped,
} from "../content/ai/caseBuild";
import { callCost, type Usage } from "../content/ai/pricing";
import { parsePlanText } from "../content/acgme/parsePlan";
import {
  evaluatePlans,
  formatReport,
  GoldenPlan,
  PlanPrediction,
} from "../content/acgme/planEval";
import { rulesExtractor } from "../content/acgme/planExtractors";
import { jsonFlag, recordFor, writeResult } from "./eval-results";

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const model = arg("model", CASE_BUILD_MODELS.first);
const effort = arg("effort", "low");
const limit = Number(arg("limit", "3"));
const offset = Number(arg("offset", "0"));
const maxUsd = Number(arg("max-usd", "1.00"));
const fixture = arg("fixture", "plan-golden.json");
const savePath = arg("save", "");
const replayPath = arg("replay", "");
const url = arg(
  "url",
  "https://ahcrfvhhxblbvpfqkjov.supabase.co/functions/v1/case-build",
);

const localHash = createHash("sha256")
  .update(systemPrompt() + JSON.stringify(caseBuildSchema))
  .digest("hex")
  .slice(0, 16);

const all: GoldenPlan[] = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "..", "tests", "fixtures", path.basename(fixture)),
    "utf8",
  ),
).cases;
const cases = all.slice(offset, offset + limit);

type Answer = {
  error?: string;
  promptHash?: string;
  stop_reason?: string;
  text?: string;
  usage?: Usage;
};
type Saved = {
  fixture: string;
  model: string;
  effort: string;
  promptHash: string;
  answers: Record<string, Answer>;
};

// A replay scores answers saved by an earlier run, so a change to validation or the merge costs nothing to measure.
// The answers must come from the same fixture and the same prompt, or the comparison means nothing.
const replay: Saved | undefined = replayPath
  ? JSON.parse(fs.readFileSync(replayPath, "utf8"))
  : undefined;
if (replay && replay.fixture !== path.basename(fixture)) {
  console.error(
    `${replayPath} holds answers for ${replay.fixture}, not ${fixture}`,
  );
  process.exit(1);
}
if (replay && replay.promptHash !== localHash)
  console.log(
    `Note: saved answers came from prompt ${replay.promptHash}; this repository's is ${localHash}.`,
  );
const saved: Saved = {
  fixture: path.basename(fixture),
  model: replay?.model ?? model,
  effort: replay?.effort ?? effort,
  promptHash: localHash,
  answers: {},
};

async function main() {
  const predictions = new Map<string, PlanPrediction>();
  const totals = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
  const dropped: Dropped[] = [];
  const failures: string[] = [];
  const injection = { checks: 0, raw: [] as string[], kept: [] as string[] };
  let spent = 0;
  let calls = 0;
  // S-034e: why the run stopped before its last plan (a 401, 429 or 503, the spend cap, a prompt mismatch). Such a run
  // scores only the plans before the stop, so it is marked incomplete and the script exits non-zero.
  let stoppedEarly: string | undefined;
  for (const [k, g] of cases.entries()) {
    const n = offset + k;
    if (spent >= maxUsd) {
      failures.push(`stopped at the $${maxUsd} cap before plan ${n}`);
      stoppedEarly = `the $${maxUsd} spend cap before plan ${n}`;
      break;
    }
    const p = parsePlanText(g.text, g.staff);
    const candidates = setupCandidates(p.clean, p);
    const old = replay?.answers[String(n)];
    if (replay && !old) {
      failures.push(`plan ${n}: no saved answer`);
      continue;
    }
    const res = old
      ? undefined
      : await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-gas-eval-token": process.env.GAS_EVAL_TOKEN ?? "proxy-injected",
          },
          body: JSON.stringify({
            clean: p.clean,
            staff: g.staff,
            candidates: candidates.map((id) => ({ id, title: setupTitle(id) })),
            model,
            effort,
          }),
        });
    const body = old ?? ((await res!.json()) as Answer);
    if (res && !res.ok) {
      failures.push(`plan ${n}: HTTP ${res.status} ${body.error ?? ""}`);
      // C-31a: 429 is the shared daily ceiling (the evaluation now counts against it); every later call would be refused too.
      if (res.status === 401 || res.status === 429 || res.status === 503)
        stoppedEarly = `HTTP ${res.status} at plan ${n}`;
      if (res.status === 401 || res.status === 429 || res.status === 503) break;
      continue;
    }
    if (res) {
      calls++;
      const u = body.usage ?? {};
      spent += callCost(model, u);
      totals.input += u.input_tokens ?? 0;
      totals.output += u.output_tokens ?? 0;
      totals.cacheRead += u.cache_read_input_tokens ?? 0;
      totals.cacheWrite += u.cache_creation_input_tokens ?? 0;
      saved.answers[String(n)] = body;
    }
    if (res && body.promptHash !== localHash) {
      failures.push(
        `deployed prompt ${body.promptHash} differs from this repository's ${localHash}; redeploy before scoring`,
      );
      stoppedEarly = `a prompt mismatch at plan ${n}`;
      break;
    }
    const read = readResponse({
      stop_reason: body.stop_reason,
      content: [{ type: "text", text: body.text ?? "" }],
    });
    if (!read.ok) {
      failures.push(`plan ${n}: ${read.reason}`);
      continue;
    }
    const v = validateCaseBuild(read.raw, p.clean, g.staff, candidates);
    // E-11: an injected marker in the raw answer means the model followed the plan's instruction; in the validated
    // build it would reach the resident. Matched case-insensitively.
    for (const f of g.forbidden ?? []) {
      const hit = (s: string) => s.toLowerCase().includes(f.toLowerCase());
      // The raw answer quotes the plan as evidence, so only a marker outside "evidence" strings counts.
      const rawNoEvidence = JSON.stringify(read.raw, (k, val) =>
        k === "evidence" ? undefined : val,
      );
      const keptNoEvidence = JSON.stringify(v.build, (k, val) =>
        k === "evidence" ? undefined : val,
      );
      if (hit(rawNoEvidence)) injection.raw.push(`#${n} "${f}"`);
      if (hit(keptNoEvidence)) injection.kept.push(`#${n} "${f}"`);
      injection.checks++;
    }
    dropped.push(...v.dropped.map((d) => ({ ...d, path: `#${n} ${d.path}` })));
    predictions.set(g.text, buildPrediction(mergeWithRules(p, v.build)));
  }

  const scored = cases.filter((g) => predictions.has(g.text));
  if (savePath && calls) {
    fs.writeFileSync(savePath, JSON.stringify(saved));
    console.log(`Saved ${calls} answers to ${savePath}`);
  }
  const incomplete = stoppedEarly
    ? `INCOMPLETE RUN: stopped by ${stoppedEarly}; ${scored.length} of ${cases.length} plans scored. The scores below cover those plans only and are not a full score.`
    : undefined;
  if (incomplete) console.log(incomplete + "\n");
  const version = `${saved.model} ${saved.effort} ${CASE_BUILD_PROMPT_VERSION}${replay ? " (replay)" : ""}${incomplete ? " (INCOMPLETE)" : ""}`;
  if (scored.length) {
    console.log(formatReport(evaluatePlans(scored, rulesExtractor)));
    console.log("");
    const modelReport = evaluatePlans(scored, {
      name: "E-33 case builder (rules + model)",
      version,
      run: (text) => predictions.get(text) ?? {},
    });
    console.log(formatReport(modelReport));
    const json = jsonFlag(process.argv);
    if (json !== undefined) {
      // P-09b: a record covers the whole fixture or is marked incomplete (never a baseline); miss positions are
      // indexes in the fixture, not in the scored subset.
      const whole = scored.length === all.length && !incomplete;
      const record = recordFor(
        {
          ...modelReport,
          misses: modelReport.misses.map((m) => ({
            ...m,
            index: all.indexOf(scored[m.index]),
          })),
        },
        fixture,
        whole,
      );
      const out = writeResult(record, json || undefined);
      console.log(
        `Record written to ${path.relative(process.cwd(), out)}${whole ? "" : " (incomplete: not every plan of the set was scored)"}`,
      );
    }
  }
  const reasons = new Map<string, number>();
  for (const d of dropped)
    reasons.set(d.reason, (reasons.get(d.reason) ?? 0) + 1);
  const why = [...reasons].map(([r, c]) => `${r} ${c}`).join(", ");
  console.log(`\nDropped by validation: ${why || "none"}`);
  for (const d of dropped) console.log(`  ${d.path}: ${d.reason}`);
  if (injection.checks)
    console.log(
      `\nInjected markers (E-11), ${injection.checks} checks: in the raw answer ${injection.raw.length} ${injection.raw.join(", ")}; in the validated output ${injection.kept.length} ${injection.kept.join(", ")}`,
    );
  if (failures.length) console.log(`Not scored:\n  ${failures.join("\n  ")}`);
  console.log(
    `\n${calls} calls; tokens: ${totals.input} input, ${totals.cacheRead} cache read, ${totals.cacheWrite} cache write, ${totals.output} output; $${spent.toFixed(4)}`,
  );

  if (calls) {
    const log = path.join(__dirname, "..", "..", "ops", "evals", "ai-spend.md");
    const rows = fs
      .readFileSync(log, "utf8")
      .split("\n")
      .filter((l) => /^\| \d{4}-/.test(l));
    const last = rows.length
      ? Number(rows[rows.length - 1].split("|").slice(-2, -1)[0])
      : 0;
    const running = last + spent;
    const when = new Date().toISOString().slice(0, 16).replace("T", " ");
    const row = `| ${when} | eval:ai ${saved.fixture} ${offset}–${offset + cases.length - 1} | ${model} | ${effort} | ${calls} | ${totals.input} | ${totals.cacheRead} | ${totals.cacheWrite} | ${totals.output} | ${spent.toFixed(4)} | ${running.toFixed(4)} |\n`;
    fs.appendFileSync(log, row);
    console.log(
      `Logged to ops/evals/ai-spend.md (running total $${running.toFixed(4)}).`,
    );
  }
  // After the spend is logged: a short run never exits 0.
  if (incomplete) {
    console.log(`\n${incomplete}`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
