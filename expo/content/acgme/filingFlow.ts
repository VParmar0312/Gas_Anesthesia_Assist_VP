/**
 * D-22, D-39, D-25 (ADR-001 §3): the filing screen's steps as one pure function. The screen passes each message from
 * the ACGME tab and each page load here and carries out the effects it returns (inject a script, save the learned
 * paths, record a filing event). Every message is parsed strictly; anything else is ignored, so a page can never move
 * a case forward on its own. `filed` comes only from a list read that finds the case (filingStatus.ts).
 */
import { listDate } from "./caseDate";
import { AcgmeCase } from "./caseModel";
import { FieldMap, Intended } from "./fieldmap";
import {
  buildFillScript,
  buildListReadScript,
  buildStructureScript,
  canInjectFill,
  FillSite,
  parseFillMessage,
  parseListMessage,
  parseStructureMessage,
} from "./fillScript";
import {
  FilingState,
  FilingEvent,
  findOnList,
  fingerprint,
  isHeld,
} from "./filingStatus";
import {
  LearnedSite,
  learnEntry,
  learnList,
  siteWith,
  trialSite,
} from "./learnedSite";
import { MatchCard, matchCard } from "./matchCard";
import { parseSubmitMessage } from "./submitGate";
import { structureProblems } from "./structure";

export type FlowStep =
  "open" | "checking" | "unhealthy" | "filled" | "submitted" | "filed";

export type Flow = {
  step: FlowStep;
  card?: MatchCard;
  /** The date reviewed at Submit. It may differ from a subsequent local edit. */
  caseDate?: string;
  /** S-238: Gas does not know whether this case was ever submitted (a backup or a reset); it only looks for it. */
  held?: true;
  /** S-238: the list just read shows this label, but not as one entry Gas can match; "Not on ACGME" is not offered. */
  seen?: true;
  /** S-238: Gas read a page of the list and this label was not on it. */
  missed?: true;
  problems?: string[];
  /** Plain words for the resident about the last thing that happened. */
  note?: string;
  /** Set while Gas checks a page the resident named, before its path is saved. */
  learning?: { kind: "entry" | "list"; path: string };
  acgmeCaseNumber?: string;
};

export type Effect =
  | { type: "inject"; script: string }
  | { type: "learned"; learned: LearnedSite }
  | { type: "filing"; event: FilingEvent };

export type FlowContext = {
  map: FieldMap;
  c: AcgmeCase;
  intended: Intended[];
  learned: LearnedSite;
  now: Date;
  /** The ACGME site; the live one unless a test points at the mock pages. */
  base?: FillSite;
};

/** Never offer a fresh form for an existing submission, even on a cold start. */
export function startFlow(state?: FilingState): Flow {
  if (state?.status === "submitted")
    return { step: "submitted", caseDate: state.caseDate };
  if (isHeld(state)) return { step: "submitted", held: true };
  if (state?.status === "filed" || state?.status === "changed")
    return { step: "filed", acgmeCaseNumber: state.acgmeCaseNumber };
  return { step: "open" };
}

const out = (flow: Flow, effects: Effect[] = []) => ({ flow, effects });

/** A page finished loading in the ACGME tab: check a known form, or read a known list after Submit. */
export function onPageLoaded(ctx: FlowContext, flow: Flow, url: string) {
  const site = siteWith(ctx.learned, ctx.base);
  if (
    (flow.step === "open" || flow.step === "filled") &&
    canInjectFill(url, site, "entry")
  )
    return out({ step: "checking" }, [
      { type: "inject", script: buildStructureScript(ctx.map, site) },
    ]);
  if (flow.step === "submitted" && canInjectFill(url, site, "list"))
    return out(flow, [
      { type: "inject", script: buildListReadScript(ctx.map, site) },
    ]);
  return out(flow);
}

export const PAGE_CLOSED = "ACGME's page closed while you were away. Sign in again.";

/** S-246: the system closed ACGME's page. A sent case stays on its list check; any other starts over. Nothing runs. */
export function pageClosed(flow: Flow) {
  return out(
    flow.step === "submitted"
      ? { ...flow, learning: undefined, note: PAGE_CLOSED }
      : { step: "open", note: PAGE_CLOSED },
  );
}

/** The resident named the page on screen as the case entry form or as their case list. */
export function learnPage(
  ctx: FlowContext,
  flow: Flow,
  kind: "entry" | "list",
  path: string,
) {
  const trial = trialSite(path, kind, ctx.base);
  const script =
    kind === "entry"
      ? buildStructureScript(ctx.map, trial)
      : buildListReadScript(ctx.map, trial);
  return out(
    {
      ...flow,
      step: kind === "entry" ? "checking" : flow.step,
      learning: { kind, path },
      note: undefined,
    },
    [{ type: "inject", script }],
  );
}

/** "Read it again" on the match card: run the structure check and fill once more on the current page. */
export function readAgain(ctx: FlowContext) {
  const site = siteWith(ctx.learned, ctx.base);
  return out({ step: "checking" }, [
    { type: "inject", script: buildStructureScript(ctx.map, site) },
  ]);
}

const refusedNote = (reason: "host" | "path" | "password-field") =>
  reason === "host"
    ? "This page is not on the ACGME site, so Gas does nothing on it. Open the case entry form on ACGME."
    : reason === "password-field"
      ? "This page has a password field, so Gas does nothing on it. Sign in, then open the case entry form."
      : 'This is not the case entry form Gas knows. Open the form, then tap "This is the case entry form".';

/** A message from the ACGME tab. */
export function onTabMessage(ctx: FlowContext, flow: Flow, data: string) {
  // Late form replies cannot reopen a submitted case. A refusal is shared
  // by all scripts, so dispatch it according to the active step.
  if (flow.step === "filed") return out(flow);
  const list = parseListMessage(data);
  if (flow.step === "submitted") {
    const stay = (note: string) =>
      out({ step: "submitted", caseDate: flow.caseDate, ...(flow.held ? { held: flow.held } : {}), ...(flow.seen ? { seen: flow.seen } : {}), note });
    if (!list) return out(flow);
    if (list.type === "refused")
      return stay(
        flow.held
          ? "Open your ACGME case list so Gas can look for this case."
          : "Open your ACGME case list to confirm this submission.",
      );
    if (list.mapVersion !== ctx.map.version) return out(flow);
    if (list.incomplete)
      return stay(
        flow.held
          ? "Gas could not read one complete case table. Look for the case on your ACGME list yourself."
          : "Gas could not read one complete case table. Check your ACGME list before continuing. Do not submit again.",
      );
    if (!list.tableFound)
      return stay("No case table found. Open your ACGME case list and try again.");
  } else if (list?.type === "list") return out(flow);

  const structure = parseStructureMessage(data);
  if (structure) {
    if (structure.type === "refused")
      return out({ step: "open", note: refusedNote(structure.reason) });
    if (flow.learning?.kind === "entry") {
      const r = learnEntry(
        ctx.learned,
        flow.learning.path,
        ctx.map,
        ctx.c.kind,
        structure.fields,
        ctx.now,
      );
      if (!r.ok) return out({ step: "unhealthy", problems: r.problems });
      return out(
        { step: "checking", note: "Gas will fill this form from now on." },
        [
          { type: "learned", learned: r.learned },
          {
            type: "inject",
            script: buildFillScript(
              ctx.map,
              ctx.intended,
              siteWith(r.learned, ctx.base),
            ),
          },
        ],
      );
    }
    const problems = structureProblems(ctx.map, ctx.c.kind, structure.fields);
    if (problems.length) return out({ step: "unhealthy", problems });
    return out({ step: "checking" }, [
      {
        type: "inject",
        script: buildFillScript(
          ctx.map,
          ctx.intended,
          siteWith(ctx.learned, ctx.base),
        ),
      },
    ]);
  }

  const fill = parseFillMessage(data);
  if (fill) {
    if (fill.type === "refused")
      return out({ step: "open", note: refusedNote(fill.reason) });
    if (fill.mapVersion !== ctx.map.version) return out(flow);
    return out({ step: "filled", card: matchCard(ctx.intended, fill) });
  }

  const submit = parseSubmitMessage(data);
  if (submit) {
    if (submit.type === "refused")
      return out({ ...flow, note: refusedNote(submit.reason) });
    if (submit.type === "submitStopped")
      return out({
        ...flow,
        step: "filled",
        note:
          submit.reason === "button"
            ? "Gas could not find one Submit button on the form, so it pressed nothing. Submit on ACGME's page yourself, then open your case list."
            : `Gas pressed nothing: these fields changed after you checked them: ${submit.differs.join(", ")}. Read it again.`,
      });
    if (
      flow.step !== "filled" ||
      !flow.card?.ready ||
      submit.mapVersion !== ctx.map.version ||
      flow.card.mapVersion !== submit.mapVersion
    )
      return out(flow);
    const date = flow.card.rows.find((row) => row.id === "caseDate")?.onPage;
    const caseDate =
      typeof date === "string" ? (listDate(date) ?? undefined) : undefined;
    return out(
      {
        step: "submitted",
        caseDate,
        note: "Submitted. Open your ACGME case list so Gas can confirm the case is there.",
      },
      [
        {
          type: "filing",
          event: {
            type: "submitted",
            at: ctx.now.toISOString(),
            mapVersion: submit.mapVersion,
            caseDate,
            fingerprint: fingerprint(flow.card.reviewed),
          },
        },
      ],
    );
  }

  if (list) {
    const effects: Effect[] = [];
    let flowNext: Flow = { ...flow, learning: undefined };
    if (list.type === "refused")
      return out({ ...flowNext, note: refusedNote(list.reason) });
    if (flow.learning?.kind === "list") {
      const l = learnList(
        ctx.learned,
        flow.learning.path,
        list.tableFound,
        ctx.now,
      );
      if (!l)
        return out({
          ...flowNext,
          note: "Gas found no case table on this page. Open the page that lists your cases.",
        });
      effects.push({ type: "learned", learned: l });
    }
    const found = findOnList(
      ctx.c.caseId,
      flow.caseDate ?? ctx.c.date,
      list.rows,
      ctx.map,
    );
    if (flow.step === "submitted" || flow.learning?.kind === "list")
      effects.push({
        type: "filing",
        event: {
          type: "listRead",
          at: ctx.now.toISOString(),
          found,
          mapVersion: list.mapVersion,
        },
      });
    const labelled = list.rows.some(
      (row) => row.cells[ctx.map.list.caseIdColumn] === ctx.c.caseId,
    );
    flowNext = found
      ? {
          step: "filed",
          acgmeCaseNumber: found,
          note: `Filed: ACGME case ${found}.`,
        }
      : {
          ...flowNext,
          ...(flow.held ? (labelled ? { seen: true as const } : { missed: true as const }) : {}),
          note: labelled
            ? flow.held
              ? `Your list shows ${ctx.c.caseId}, but Gas could not match one entry by its date and case number. Compare it with this case on ACGME.`
              : `Gas could not verify a single entry for ${ctx.c.caseId}. Check the date and case number on ACGME. Do not submit again.`
            : flow.held
              ? flow.seen
                ? `${ctx.c.caseId} is not on this page, but another page of your list shows it. Compare that entry with this case.`
                : `${ctx.c.caseId} is not on this page of your list. If it is on no page, tap Not on ACGME.`
              : `${ctx.c.caseId} is not on this list yet. Wait a moment, then tap Check again.`,
        };
    return out(flowNext, effects);
  }
  return out(flow);
}
