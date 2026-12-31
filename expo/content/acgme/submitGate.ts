/**
 * D-39: Submit in Gas (D-13, ADR-001 §3.7). Gas presses ACGME's Submit only for a case the resident has confirmed in
 * Gas: the match card must be ready, and the resident's tap must name this case and these exact form values. The
 * script then reads the page once more and presses Submit only if every field still reads back as the resident saw
 * it on the match card; otherwise it stops and reports which fields changed.
 */
import { FieldMap, Intended } from "./fieldmap";
import { HELPERS, HOST_GUARD, FillSite, whereArg } from "./fillScript";
import { fingerprint } from "./filingStatus";
import { cardMatches, MatchCard } from "./matchCard";

/** Made only by the Submit in Gas button's handler, from the case and card on screen. */
export type Confirmation = {
  caseId: string;
  fingerprint: string;
  /** The summary the resident saw ("All 9 match"). */
  summary: string;
};

export const confirmationFor = (
  caseId: string,
  intended: Intended[],
  card: MatchCard,
): Confirmation => ({
  caseId,
  fingerprint: fingerprint(intended),
  summary: card.summary,
});

export type SubmitMessage =
  | { type: "refused"; reason: "host" | "path" | "password-field" }
  | { type: "submitClicked"; mapVersion: number }
  /** S-494: "form": ACGME's form would refuse it; `differs` has the labels of the fields it still needs. */
  | { type: "submitStopped"; differs: string[]; reason: "changed" | "button" | "form" };

const SUBMIT =
  String.raw`
(function (expected, entryPaths, mapVersion, where) {` +
  HELPERS +
  HOST_GUARD +
  String.raw`
  if (entryPaths.indexOf(location.pathname) < 0) return post({ type: "refused", reason: "path" });
  if (document.querySelector('input[type="password"]')) return post({ type: "refused", reason: "password-field" });
  var same = function (a, b) {
    var x = a === null ? [] : [].concat(a), y = b === null ? [] : [].concat(b);
    x = x.slice().sort(); y = y.slice().sort();
    return x.length === y.length && x.every(function (v, i) { return v === y[i]; });
  };
  // S-491: the resident sent this form on the page a moment ago; a second press would be a second entry.
  if (window.__gasSent) return post({ type: "refused", reason: "path" });
  var differs = [], form = null;
  expected.forEach(function (f) {
    var el = locate(f);
    // S-658: the page's own value was let stand only because the field was switched off.
    var on = f.off && [].concat(el || []).some(function (x) { return !x.matches(":disabled"); });
    if (!same(read(f, el), f.value) || moved(f, el) || on || lost(f, el)) differs.push(f.id);
    var node = Array.isArray(el) ? el[0] : el;
    if (!form && node && node.form) form = node.form;
  });
  // S-762: the page can draw a field anew after the card was read. The form is known only now.
  expected.forEach(function (f) { if (f.value !== null && differs.indexOf(f.id) < 0 && unsent(locate(f), form)) differs.push(f.id); });
  if (differs.length) return post({ type: "submitStopped", differs: differs, reason: "changed" });
  var buttons = form ? form.querySelectorAll('button[type="submit"], input[type="submit"]') : [];
  // S-494: a press the form refuses sends nothing, and would read as submitted. A button that is off can also mean that the
  // page sent the form already, so it counts as none.
  var refused = buttons.length === 1 ? refusals(buttons[0].form) : [];
  if (refused.length) return post({ type: "submitStopped", differs: refused, reason: "form" });
  if (buttons.length !== 1 || buttons[0].matches(":disabled")) return post({ type: "submitStopped", differs: [], reason: "button" });
  post({ type: "submitClicked", mapVersion: mapVersion });
  window.__gasTyped = false; // S-491: this press is Gas's own, not the resident's
  buttons[0].click();
})`;

/**
 * The submit script, or null when the resident has not confirmed this case as it stands. Gas also checks
 * `canInjectFill` on the tab's URL before injecting it.
 */
export function buildSubmitScript(
  map: FieldMap,
  caseId: string,
  intended: Intended[],
  card: MatchCard,
  confirmation: Confirmation | null,
  site: FillSite,
): string | null {
  if (!card.ready || !confirmation || !cardMatches(card, intended, map.version))
    return null;
  if (card.rows.find((row) => row.id === "caseId")?.onPage !== caseId)
    return null;
  if (confirmation.caseId !== caseId) return null;
  if (confirmation.fingerprint !== fingerprint(intended)) return null;
  if (confirmation.summary !== card.summary) return null;
  const seen = new Map(card.rows.map((r) => [r.id, r]));
  const expected = intended.map(({ id, label, type }) => ({
    id,
    label,
    type,
    value: seen.get(id)?.onPage ?? null,
    ...(seen.get(id)?.by === "page" ? { off: true } : {}),
  }));
  return `${SUBMIT}(${JSON.stringify(expected)}, ${JSON.stringify(site.entryPaths)}, ${map.version}, ${whereArg(site)});\ntrue;`;
}

export function parseSubmitMessage(data: string): SubmitMessage | null {
  try {
    const m = JSON.parse(data);
    if (
      m?.type === "refused" &&
      (m.reason === "host" ||
        m.reason === "path" ||
        m.reason === "password-field")
    )
      return m;
    if (m?.type === "submitClicked" && typeof m.mapVersion === "number")
      return { type: "submitClicked", mapVersion: m.mapVersion };
    if (
      m?.type === "submitStopped" &&
      Array.isArray(m.differs) &&
      m.differs.every((d: unknown) => typeof d === "string") &&
      ["changed", "button", "form"].includes(m.reason)
    )
      return { type: "submitStopped", differs: m.differs, reason: m.reason };
  } catch {
    // not ours
  }
  return null;
}
