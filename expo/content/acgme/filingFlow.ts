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
  type FieldShape,
  FillSite,
  isSignIn,
  ListMessage,
  parseFillMessage,
  parseFormMessage,
  parseListMessage,
  parseStructureMessage,
} from "./fillScript";
import {
  FilingState,
  FilingEvent,
  findOnList,
  fingerprint,
  foundAs,
  isBroughtAgain,
  isByWord,
  isHeld,
  isRead,
} from "./filingStatus";
import {
  LearnedSite,
  learnEntry,
  learnList,
  siteWith,
  trialSite,
} from "./learnedSite";
import { MatchCard, matchCard } from "./matchCard";
import { type Offer, type Pair, rememberedOffers } from "./spelling";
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
  /** S-488: held under a label that ACGME may not know, so a list without it says nothing of the case. */
  again?: true;
  /** S-238: a list page shows this label, but not as one entry Gas can match; "Not on ACGME" is not offered. */
  seen?: true;
  /** S-238: Gas read a page of the list and this label was not on it. */
  missed?: true;
  /** S-697: the list showed this label before, and a page that holds the whole list no longer does. */
  gone?: true;
  /** S-494, S-644: a page of the list had no case on it at all: the path the resident named for it, or "" for the list Gas knows. */
  empty?: string;
  /** When that page was read, in ms: what one address shows a moment later says nothing new. */
  emptyAt?: number;
  /** S-609: the one field the coming fill sets, and what the card says every field holds. */
  only?: { id: string; shown: Record<string, string | string[] | null> };
  /** S-491: ACGME's form holds values, Gas's or typed there. If it is left now, Gas cannot know whether it was sent. */
  entered?: true;
  /** S-491: Gas is reading the list for a case it was not asked to look for. */
  looking?: true;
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
  /** S-360: put ACGME's remembered words on the case, then run `script` to check the form again. Nothing is filled before. */
  | { type: "spell"; offers: Offer[]; script: string }
  | { type: "filing"; event: FilingEvent };

export type FlowContext = {
  map: FieldMap;
  c: AcgmeCase;
  intended: Intended[];
  learned: LearnedSite;
  now: Date;
  /** The ACGME site; the live one unless a test points at the mock pages. */
  base?: FillSite;
  /** S-360: the remembered spellings; none when they could not be put on this case. */
  pairs?: Pair[];
};

/** Never offer a fresh form for an existing submission, even on a cold start. `seen`: a list page showed its label before (S-646). */
export function startFlow(state?: FilingState, seen = false): Flow {
  const shown = seen ? { seen: true as const } : {};
  if (state?.status === "submitted")
    return { step: "submitted", caseDate: state.caseDate, ...shown };
  if (isHeld(state) || isByWord(state)) return { step: "submitted", held: true, ...shown, ...(isBroughtAgain(state) ? { again: true as const } : {}) };
  if (isRead(state))
    return { step: "filed", acgmeCaseNumber: state.acgmeCaseNumber };
  return { step: "open" };
}

const out = (flow: Flow, effects: Effect[] = []) => ({ flow, effects });

const entered = (flow?: Flow) => (flow?.entered ? { entered: true as const } : {});

/** The form is gone when a sign-in shows; on any other refusal its values may still be on their way to ACGME. */
const refusedFlow = (flow: Flow, reason: "host" | "path" | "password-field"): Flow => ({
  step: "open",
  note: refusedNote(reason),
  ...(reason === "password-field" ? {} : entered(flow)),
});

/**
 * S-491: a form that held values was left or sent, and Gas did not press Submit: hold the case, only look for it. No later
 * page undoes that: after a Submit, ACGME's sign-in page can also mean that the resident logged off.
 */
export function leaveForm(ctx: FlowContext) {
  return out({ step: "submitted", held: true }, [
    { type: "filing", event: { type: "leftForm", at: ctx.now.toISOString() } },
  ]);
}

/**
 * A page finished loading in the ACGME tab: check a known form, or read a known list. S-491: another page after a form
 * that held values holds the case; the sign-in page does not (tests/filing-left-s491.test.ts has every navigation). The
 * form is checked on every load: each new page has to be asked again to say that it was typed in or sent.
 */
export function onPageLoaded(ctx: FlowContext, flow: Flow, url: string): { flow: Flow; effects: Effect[] } {
  const site = siteWith(ctx.learned, ctx.base);
  const list: Effect[] = canInjectFill(url, site, "list")
    ? [{ type: "inject", script: buildListReadScript(ctx.map, site) }]
    : [];
  if (flow.step === "filed") return out(flow);
  if (flow.step === "submitted") return out(flow, list);
  if (canInjectFill(url, site, "entry")) return readAgain(ctx, flow);
  if (flow.entered) {
    if (isSignIn(url)) return out({ step: "open" });
    const left = leaveForm(ctx);
    return out(left.flow, [...left.effects, ...list]);
  }
  return list.length ? out({ ...flow, looking: true }, list) : out(flow);
}

export const PAGE_CLOSED = "ACGME's page closed while you were away. Sign in again.";
export const KEEPS_CLOSING = "ACGME's page keeps closing, so Gas stopped opening it. Try again later.";
/** S-475: Gas opens the page by itself until it has closed this often in a row. S-646: one that stayed for a minute ends the row. */
export const MOST_CLOSES = 3;
export const STAYED_MS = 60_000;
/** S-658: a page that refuses Gas's press loads nothing. A minute is iOS's own default for a request with no answer; not measured on a phone. */
export const NO_ANSWER_MS = 60_000;

/** S-246: the system closed ACGME's page. A sent case stays on its list check; any other starts over. Nothing runs. */
export function pageClosed(flow: Flow, note = PAGE_CLOSED) {
  return out(
    flow.step === "submitted"
      ? { ...flow, learning: undefined, note }
      : { step: "open", note },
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
      ? buildStructureScript(ctx.map, trial, true)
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
export function readAgain(ctx: FlowContext, flow?: Flow) {
  const site = siteWith(ctx.learned, ctx.base);
  return out({ step: "checking", ...entered(flow) }, [
    { type: "inject", script: buildStructureScript(ctx.map, site) },
  ]);
}

const refusedNote = (reason: "host" | "path" | "password-field") =>
  reason === "host"
    ? "This page is not on the ACGME site, so Gas does nothing on it. Open the case entry form on ACGME."
    : reason === "password-field"
      ? "This page has a password field, so Gas does nothing on it. Sign in, then open the case entry form."
      : 'This is not the case entry form Gas knows. Open the form, then tap "This is the case entry form".';

/**
 * S-529: after the resident's pick or tick on the page. The page is only read, never filled: "Read the page again" puts
 * back whatever differs from the case, so doing that unasked would undo, unseen, what the resident changed on purpose.
 */
const onCard = (card?: MatchCard) =>
  Object.fromEntries((card?.rows ?? []).filter((r) => r.status === "match").map((r) => [r.id, r.onPage]));
export const lookScript = (ctx: FlowContext, card: MatchCard) =>
  buildFillScript(ctx.map, ctx.intended, siteWith(ctx.learned, ctx.base), null, onCard(card));

/**
 * S-560: after a tap about one field, whose value is on the case by now. Only that field is filled, or none when the page
 * has it already, and the whole form is read. What the resident changed in any other stays, and the card says To check.
 * S-609: the form is asked first what it has for that field, as ACGME's word for the new one may be remembered.
 */
export function readAfter(ctx: FlowContext, flow: Flow, only: string | null) {
  const again = readAgain(ctx, flow);
  if (only !== null) return out({ ...again.flow, only: { id: only, shown: onCard(flow.card) } }, again.effects);
  const script = buildFillScript(ctx.map, ctx.intended, siteWith(ctx.learned, ctx.base), null, onCard(flow.card));
  return out(again.flow, [{ type: "inject", script }]);
}

/** The filled form with the card that reading gives. All else stays, a note with a reason too. The same flow when nothing is new. */
export function onLook(ctx: FlowContext, flow: Flow, data: string): Flow {
  const read = parseFillMessage(data);
  if (flow.step !== "filled" || read?.type !== "filled" || read.mapVersion !== ctx.map.version) return flow;
  const card = matchCard(ctx.intended, read);
  return JSON.stringify(card) === JSON.stringify(flow.card) ? flow : { ...flow, card };
}

/** S-493: a table with no rows is not a page Gas has read. */
const NOT_BY_LABEL =
  "This page does not show it under its new Gas label. Look for its date and procedure on every page before you tap Not on ACGME.";
const NO_ROWS = "No cases are shown on this page yet. Wait a moment, then check again.";

/** A list that a script draws can come this long after its page, in ms. Judged, not measured on ACGME's own page. */
export const LIST_DRAWN_MS = 5_000;
/**
 * S-494, S-644: a list page with no case on it. One may still be filling (S-493), so only one read again LIST_DRAWN_MS or more
 * later can be the list of a resident with no case yet, and the case counts as missed. Only for a submitted case: letting
 * that go always asks, and a held one that was missed is let go in one tap. S-697: one whose label the list showed before is
 * missed only when the page says that the list is empty (`whole`).
 */
function noCaseShown(flow: Flow, now: Date, whole = false): Partial<Flow> {
  if (flow.step !== "submitted" || (flow.seen ? !whole : flow.held)) return {};
  const empty = flow.learning?.path ?? "";
  const emptyAt = flow.empty === empty ? flow.emptyAt! : now.getTime();
  return { empty, emptyAt, ...(now.getTime() - emptyAt < LIST_DRAWN_MS ? {} : flow.seen ? goneFrom(flow) : { missed: true as const }) };
}
/** S-697: its entry was taken off ACGME's list. "Not on ACGME" is offered again, and it asks, so a held case is not `missed`. */
const goneFrom = (flow: Flow): Partial<Flow> => ({ seen: undefined, gone: true, missed: flow.held ? undefined : true });

/** S-491: a list the resident opened while the case was not sent. Only its label there changes anything. */
function onListSeen(ctx: FlowContext, flow: Flow, list: ListMessage, data: string) {
  const shown =
    list.type === "list" &&
    list.mapVersion === ctx.map.version &&
    list.rows.some((row) => row.cells[ctx.map.list.caseIdColumn] === ctx.c.caseId);
  if (!shown) return out({ ...flow, looking: undefined });
  const held = leaveForm(ctx);
  const read = onTabMessage(ctx, held.flow, data);
  return out(read.flow, [...held.effects, ...read.effects]);
}

/** Fills a form that was checked, or first puts the words it has on the case (S-360). `only`: that field alone (S-609). */
function fillWith(ctx: FlowContext, learned: LearnedSite, fields: Record<string, FieldShape>, only?: Flow["only"]): Effect {
  const site = siteWith(learned, ctx.base);
  const asked = only ? ctx.intended.filter((f) => f.id === only.id) : ctx.intended;
  const offers = rememberedOffers(ctx.pairs ?? [], asked, (id) => fields[id]?.options ?? []);
  return offers.length
    ? { type: "spell", offers, script: buildStructureScript(ctx.map, site) }
    : { type: "inject", script: buildFillScript(ctx.map, ctx.intended, site, only?.id, only?.shown) };
}

/** A message from the ACGME tab. */
export function onTabMessage(ctx: FlowContext, flow: Flow, data: string): { flow: Flow; effects: Effect[] } {
  // Late form replies cannot reopen a submitted case. A refusal is shared
  // by all scripts, so dispatch it according to the active step.
  if (flow.step === "filed") return out(flow);
  const form = parseFormMessage(data);
  if (form) {
    if (flow.step === "submitted" || form.what === "chose") return out(flow);
    return form.what === "typed" ? out({ ...flow, entered: true }) : leaveForm(ctx);
  }
  const list = parseListMessage(data);
  if (list && flow.looking) return onListSeen(ctx, flow, list, data);
  if (flow.step === "submitted") {
    const stay = (note: string) =>
      out({ step: "submitted", caseDate: flow.caseDate, ...(flow.held ? { held: flow.held } : {}), ...(flow.again ? { again: flow.again } : {}), ...(flow.seen ? { seen: flow.seen } : {}), ...(flow.gone ? { gone: flow.gone } : {}), note });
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
    // S-644: ACGME may draw no table for an empty list. This path is the one the resident named as their list.
    if (!list.tableFound) {
      const { flow: next } = stay("No case table found. Open your ACGME case list and try again.");
      return out({ ...next, ...noCaseShown(flow, ctx.now) });
    }
  } else if (list?.type === "list") return out(flow);

  const structure = parseStructureMessage(data);
  if (structure) {
    if (structure.type === "refused")
      return out(refusedFlow(flow, structure.reason));
    // S-491: the form's own address with another page on it is what ACGME shows after a form is sent.
    if (flow.entered && structure.page === "new") return leaveForm(ctx);
    const kept = structure.page === "reload" ? {} : entered(flow);
    if (flow.learning?.kind === "entry") {
      const r = learnEntry(
        ctx.learned,
        flow.learning.path,
        ctx.map,
        ctx.c.kind,
        structure.fields,
        ctx.now,
      );
      if (!r.ok) return out({ step: "unhealthy", problems: r.problems, ...kept });
      return out(
        { step: "checking", ...kept, note: "Gas will fill this form from now on." },
        [
          { type: "learned", learned: r.learned },
          fillWith(ctx, r.learned, structure.fields),
        ],
      );
    }
    const problems = structureProblems(ctx.map, ctx.c.kind, structure.fields);
    if (problems.length) return out({ step: "unhealthy", problems, ...kept });
    const { only } = flow;
    return out({ step: "checking", ...kept, ...(only ? { only } : {}) }, [fillWith(ctx, ctx.learned, structure.fields, only)]);
  }

  const fill = parseFillMessage(data);
  if (fill) {
    if (fill.type === "refused")
      return out(refusedFlow(flow, fill.reason));
    if (fill.mapVersion !== ctx.map.version) return out(flow);
    return out({ step: "filled", card: matchCard(ctx.intended, fill), entered: true });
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
            : submit.reason === "form"
              ? `Gas pressed nothing: ACGME's page still needs ${submit.differs.join(", ")}. Set it there, then tap Check the form again.`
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
    if (!list.rows.length)
      return out({ ...flowNext, ...noCaseShown({ ...flow, learning: undefined }, ctx.now, list.whole), note: NO_ROWS }, effects);
    const found = findOnList(
      ctx.c.caseId,
      flow.caseDate ?? ctx.c.date,
      list.rows,
      ctx.map,
    );
    const at = found && flow.held && list.rows.find((row) => row.caseNumber.trim() === found);
    if (flow.step === "submitted" || flow.learning?.kind === "list")
      effects.push({
        type: "filing",
        event: {
          type: "listRead",
          at: ctx.now.toISOString(),
          found,
          mapVersion: list.mapVersion,
          ...(at ? { asFound: foundAs(ctx.intended, at, ctx.map) } : {}),
        },
      });
    const labelled = list.rows.some(
      (row) => row.cells[ctx.map.list.caseIdColumn] === ctx.c.caseId,
    );
    const gone = !labelled && (flow.gone || (!!flow.seen && !!list.whole));
    flowNext = found
      ? {
          step: "filed",
          acgmeCaseNumber: found,
          note: `Filed: ACGME case ${found}.`,
        }
      : {
          ...flowNext,
          ...(labelled ? { seen: true as const, gone: undefined } : gone ? goneFrom(flow) : flow.again ? {} : { missed: true as const }),
          note: gone
            ? `Your list showed ${ctx.c.caseId} before and no longer does.`
            : labelled
            ? flow.held
              ? `Your list shows ${ctx.c.caseId}, but Gas could not match one entry by its date and case number. Compare it with this case on ACGME.`
              : `Gas could not verify a single entry for ${ctx.c.caseId}. Check the date and case number on ACGME. Do not submit again.`
            : flow.held
              ? flow.seen
                ? `${ctx.c.caseId} is not on this page, but another page of your list shows it. Compare that entry with this case.`
                : flow.again
                  ? NOT_BY_LABEL
                  : `${ctx.c.caseId} is not on this page of your list. If it is on no page, tap Not on ACGME.`
              : `${ctx.c.caseId} is not on this list yet. Wait a moment, then tap Check again.`,
        };
    return out(flowNext, effects);
  }
  return out(flow);
}
