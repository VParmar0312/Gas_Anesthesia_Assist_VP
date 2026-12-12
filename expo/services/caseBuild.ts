/**
 * E-33e: after the rules have filled a case on the phone, ask the case builder for suggestions in the background and
 * apply them to that case when they arrive. Runs only when the resident allowed this feature (E-05 canSend, which
 * also needs the feature live and the provider facts verified, C-16) and is signed in (C-06); otherwise nothing is
 * sent and the case keeps what the rules gave it (E-25).
 */
import { canSend } from "../content/aiConsent";
import type { ParsedPlan } from "../content/acgme/parsePlan";
import { runCaseBuild } from "../content/ai/caseBuildCall";
import { checklistFor } from "../content/caseChecklists";
import { caseSetupIndex as caseSetups } from "../content/caseSetupIndex";
import {
  type BuildPending,
  pendingBuilds,
  withBuild,
  withPending,
} from "../content/caseWorkspace";
import { parsePlanText } from "../content/acgme/parsePlan";
import { aiConsentStore, workspaceStore } from "./data";
import { BuildQueue, retirePending } from "./buildQueue";
import { supabase } from "./supabase";
import { functionInvoker } from "./supabaseCore";

/** A setup's title without the " : case setup" suffix, for the history line a build adds. */
export const setupTitleOf = (id: string) =>
  (caseSetups.find((x) => x.id === id)?.title ?? id).replace(
    /: case setup$/,
    "",
  );

const queue = new BuildQueue(workspaceStore);

async function mayBuild(input: BuildPending["input"]) {
  await aiConsentStore.load();
  if (!canSend(input, aiConsentStore.snapshot().data)) return;
  const client = supabase();
  if (!client) return;
  const { data } = await client.auth.getSession();
  return data.session?.user.id;
}

/** Fire and forget: the case page shows what arrives; a failure leaves the case as the rules made it. */
export function buildInBackground(
  caseId: string,
  input: "plan" | "dictation",
  plan: { clean: string; staff: string[]; parsed: ParsedPlan },
  setupTitle: (id: string) => string,
  retry?: BuildPending,
): void {
  void queue
    .run(
      caseId,
      retry,
      () => mayBuild(input),
      () => canSend(input, aiConsentStore.snapshot().data),
      () => runCaseBuild(functionInvoker(supabase()!, "case-build"), plan),
      (c, outcome) => {
        const now = new Date();
        return withPending(
          withBuild(c, outcome, input, now, checklistFor, setupTitle),
          outcome,
          input,
          plan,
          now,
        );
      },
    )
    .catch(() => undefined);
}

let lastRetry = 0;
/** E-25: at most this many waiting requests per retry, so a long offline stretch never sends a burst. */
const RETRY_BATCH = 5;

/**
 * E-25: try the waiting case-builder requests again (Gas opened or came back to the foreground). Nothing is sent unless
 * the resident still allows the feature and is signed in (mayBuild, inside buildInBackground); at most once a minute.
 */
export async function retryPendingBuilds(now = Date.now()): Promise<number> {
  if (now - lastRetry < 60_000) return 0;
  lastRetry = now;
  await workspaceStore.load();
  await retirePending(workspaceStore, now);
  const waiting = pendingBuilds(workspaceStore.snapshot().data)
    .filter((c) => !queue.busy(c.id))
    .slice(0, RETRY_BATCH);
  for (const c of waiting) {
    const p = c.buildPending!;
    buildInBackground(
      c.id,
      p.input,
      { clean: p.text, staff: p.staff, parsed: parsePlanText(p.text, p.staff) },
      setupTitleOf,
      p,
    );
  }
  return waiting.length;
}
