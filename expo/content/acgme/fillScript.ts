/**
 * D-23: the script Gas injects into the ACGME case entry page (ADR-001 §3.3–3.6), and the URL allowlist that decides
 * where it may be injected. The script fills each field by its visible label from the field map, then reads every
 * field back and posts the result to Gas. It never presses Submit (D-30), never reads or writes a password field, and
 * refuses to run on any page that is not an allowed case entry page or that holds a password field.
 *
 * The script is a string, not a serialized function: Hermes does not keep function source, so `fn.toString()` would
 * not survive a release build.
 */
import { FieldMap, Intended } from "./fieldmap";

export type FillSite = {
  /** Exact host names (no wildcards). */
  hosts: string[];
  /** Exact case entry paths. Empty means filling is off for this site. */
  entryPaths: string[];
  /** D-25: exact paths of the resident's case list, read after Submit to confirm a filing. */
  listPaths?: string[];
  /** Plain http is allowed only for the local mock (tests). */
  allowHttp?: boolean;
};

/**
 * The live ACGME site. The case entry path is not recorded until a consenting resident's synthetic fill on the live
 * form (D-31), so filling is off on the live site until then and the copy-fields fallback (D-27) is used.
 */
export const liveSite: FillSite = {
  hosts: ["apps.acgme.org"],
  entryPaths: [],
  listPaths: [],
};

/** Words in a path that mean a sign-in or account page; the script never runs there, whatever the allowlist says. */
const deny =
  /(sign-?in|log-?in|logon|logout|account|password|passwd|mfa|2fa|two-?factor|otp|verify|auth|sso|saml|oauth|profile|settings)/i;

/** May the fill script (or, with "list", the list reader) be injected into this URL? */
export function canInjectFill(
  url: string,
  site: FillSite,
  page: "entry" | "list" = "entry",
): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" && !(site.allowHttp && u.protocol === "http:"))
    return false;
  if (u.username || u.password) return false;
  if (!site.hosts.includes(u.hostname.toLowerCase())) return false;
  if (deny.test(u.pathname)) return false;
  return (page === "entry" ? site.entryPaths : (site.listPaths ?? [])).includes(
    u.pathname,
  );
}

/** What the script posts back to Gas. */
export type FillMessage =
  | { type: "refused"; reason: "host" | "path" | "password-field" }
  | {
      type: "filled";
      mapVersion: number;
      /** Field id → what the page holds after filling (text, option label, or list of checked labels). */
      readBack: Record<string, string | string[] | null>;
      /** Fields the script could not find on the page. */
      notFound: string[];
      /** Field id → intended labels the page does not offer. */
      notOffered: Record<string, string[]>;
      /** S-357: fields whose intended name the page lists more than once, left blank for the resident to pick. */
      twice?: string[];
    };

/** Parse a message from the page; anything malformed is ignored (the page is not trusted). */
export function parseFillMessage(data: string): FillMessage | null {
  try {
    const m = JSON.parse(data);
    if (
      m?.type === "refused" &&
      (m.reason === "host" ||
        m.reason === "path" ||
        m.reason === "password-field")
    )
      return m;
    if (
      m?.type === "filled" &&
      typeof m.mapVersion === "number" &&
      m.readBack &&
      typeof m.readBack === "object" &&
      Array.isArray(m.notFound) &&
      m.notOffered &&
      typeof m.notOffered === "object" &&
      (m.twice === undefined || Array.isArray(m.twice))
    )
      return m;
  } catch {
    // not ours
  }
  return null;
}

/** Shared by every injected script: post to Gas, normalize text, find a field by its label, read it back. */
export const HELPERS = String.raw`
  var post = function (m) {
    var s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.__gasBridge) window.__gasBridge(s);
  };
  var norm = function (s) { return (s || "").replace(/\s+/g, " ").trim(); };
  var labelText = function (input) {
    if (input.id) {
      var l = document.querySelector('label[for="' + CSS.escape(input.id) + '"]');
      if (l) return norm(l.textContent);
    }
    var p = input.closest("label");
    return p ? norm(p.textContent) : "";
  };
  var locate = function (f) {
    if (f.type === "radio" || f.type === "checkbox") {
      var sets = document.querySelectorAll("fieldset");
      for (var i = 0; i < sets.length; i++) {
        var lg = sets[i].querySelector("legend");
        if (lg && norm(lg.textContent) === f.label) {
          return Array.prototype.slice.call(sets[i].querySelectorAll('input[type="' + f.type + '"]'));
        }
      }
      return null;
    }
    var labels = document.querySelectorAll("label");
    for (var j = 0; j < labels.length; j++) {
      if (norm(labels[j].textContent) !== f.label) continue;
      var el = labels[j].control || labels[j].querySelector("input,select,textarea");
      if (!el || el.type === "password") return null;
      return el;
    }
    return null;
  };
  var read = function (f, el) {
    if (!el) return null;
    if (f.type === "radio") {
      var r = el.filter(function (x) { return x.checked; })[0];
      return r ? labelText(r) : null;
    }
    if (f.type === "checkbox") {
      var on = el.filter(function (x) { return x.checked; }).map(labelText);
      return on.length ? on : null;
    }
    if (f.type === "select") {
      var o = el.options[el.selectedIndex];
      return o && o.value !== "" ? norm(o.textContent) : null;
    }
    return el.value === "" ? null : el.value;
  };
`;

/**
 * L-21: the host and scheme, checked inside the page as well as by `canInjectFill` before injection, so a script that
 * reaches another page (a redirect between the check and the injection) does nothing there. Every script takes this
 * as its last argument (`whereArg`).
 */
const OFF_SITE = String.raw`(!where || where.hosts.indexOf(String(location.hostname).toLowerCase()) < 0 || !(location.protocol === "https:" || (where.http === true && location.protocol === "http:")))`;
export const HOST_GUARD = `\n  if ${OFF_SITE} return post({ type: "refused", reason: "host" });`;

/** The page an injected script may act on: the site's hosts, lower case, and whether plain http is allowed (tests). */
export const whereArg = (site: FillSite) =>
  JSON.stringify({
    hosts: site.hosts.map((h) => h.toLowerCase()),
    http: site.allowHttp === true,
  });

/** The guard every injected script starts with: right host, right path, and never a page with a password field. */
const GUARDS =
  HOST_GUARD +
  String.raw`
  if (entryPaths.indexOf(location.pathname) < 0) return post({ type: "refused", reason: "path" });
  if (document.querySelector('input[type="password"]')) return post({ type: "refused", reason: "password-field" });
`;

const SCRIPT =
  String.raw`
(function (payload, entryPaths, where) {` +
  HELPERS +
  GUARDS +
  String.raw`
  var fire = function (el) {
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  var setValue = function (el, v) {
    var proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, v);
    fire(el);
  };
  var notFound = [], notOffered = {}, found = {}, twice = [];
  // S-357: the repeated name Gas last cleared in each field, for this case on this page load. Another case or a new page
  // starts empty, so a pick made for one case is never kept for another.
  var caseId = payload.fields.filter(function (f) { return f.id === "caseId"; }).map(function (f) { return f.value; })[0];
  if (!window.__gasCleared || window.__gasCleared.caseId !== caseId) window.__gasCleared = { caseId: caseId, names: {} };
  var cleared = window.__gasCleared.names;
  var ordered = payload.fields.slice().sort(function (a, b) { return (b.id === "body") - (a.id === "body"); });
  ordered.forEach(function (f) {
    var el = locate(f);
    found[f.id] = el;
    if (!el) { notFound.push(f.id); return; }
    if (f.action !== "fill") return;
    var want = Array.isArray(f.value) ? f.value : [f.value];
    if (f.type === "text" || f.type === "date") return setValue(el, String(f.value));
    if (f.type === "select") {
      var hits = [], blank = -1;
      for (var k = 0; k < el.options.length; k++) {
        if (norm(el.options[k].textContent) === want[0]) hits.push(k);
        if (blank < 0 && el.options[k].value === "") blank = k;
      }
      if (!hits.length) { notOffered[f.id] = want; return; }
      if (hits.length > 1) {
        // Gas cannot tell two same names apart: clear the field once, then keep only what the resident picks.
        if (cleared[f.id] === want[0] && hits.indexOf(el.selectedIndex) >= 0) return;
        cleared[f.id] = want[0];
        twice.push(f.id);
        if (read(f, el) === null) return;
        el.selectedIndex = blank;
        fire(el);
        return;
      }
      el.selectedIndex = hits[0];
      fire(el);
      return;
    }
    var labels = el.map(labelText);
    var missing = want.filter(function (w) { return labels.indexOf(w) < 0; });
    if (missing.length) notOffered[f.id] = missing;
    el.forEach(function (x, n) {
      var on = want.indexOf(labels[n]) >= 0;
      // S-357: while the form lacks one of Gas's words, an extra tick may be the resident's answer to it: leave it.
      if (f.type === "radio" || missing.length ? on && !x.checked : on !== x.checked) x.click();
    });
  });
  var readBack = {};
  payload.fields.forEach(function (f) { readBack[f.id] = read(f, found[f.id]); });
  post({ type: "filled", mapVersion: payload.mapVersion, readBack: readBack, notFound: notFound, notOffered: notOffered, twice: twice });
})`;

/**
 * The script to inject for one case. Gas checks `canInjectFill` before injecting; the script checks the path and the
 * absence of a password field again on the page itself.
 */
export function buildFillScript(
  map: FieldMap,
  intended: Intended[],
  site: FillSite,
): string {
  const payload = {
    mapVersion: map.version,
    fields: intended.map(({ id, label, type, value, action }) => ({
      id,
      label,
      type,
      value,
      action,
    })),
  };
  return `${SCRIPT}(${JSON.stringify(payload)}, ${JSON.stringify(site.entryPaths)}, ${whereArg(site)});\ntrue;`;
}

const SHOW =
  String.raw`
(function (label, entryPaths, where) {
  if ` +
  OFF_SITE +
  String.raw` return;
  if (entryPaths.indexOf(location.pathname) < 0) return;
  if (document.querySelector('input[type="password"]')) return;
  var norm = function (s) { return (s || "").replace(/\s+/g, " ").trim(); };
  var hits = Array.prototype.slice.call(document.querySelectorAll("label, legend")).filter(function (n) {
    return norm(n.textContent) === label;
  });
  if (!hits.length) return;
  var target = hits[0].tagName === "LEGEND" ? hits[0].parentElement : (hits[0].control || hits[0]);
  target.scrollIntoView({ block: "center" });
  var before = target.style.outline;
  target.style.outline = "3px solid #d97706";
  setTimeout(function () { target.style.outline = before; }, 2500);
  if (target.focus) target.focus();
})`;

/** D-24 "Show me": scroll the ACGME page to one field and outline it. Same path and password guards as the fill. */
export function buildShowScript(label: string, site: FillSite): string {
  return `${SHOW}(${JSON.stringify(label)}, ${JSON.stringify(site.entryPaths)}, ${whereArg(site)});\ntrue;`;
}

/** D-25: one row of the resident's ACGME case list, by column header. */
export type ListRow = { caseNumber: string; cells: Record<string, string> };
export type ListMessage =
  | { type: "refused"; reason: "host" | "path" | "password-field" }
  | {
      type: "list";
      mapVersion: number;
      rows: ListRow[];
      tableFound: boolean;
      incomplete?: true;
    };

const LIST =
  String.raw`
(function (cols, listPaths, mapVersion, where) {
  var post = function (m) {
    var s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.__gasBridge) window.__gasBridge(s);
  };` +
  HOST_GUARD +
  String.raw`
  if (listPaths.indexOf(location.pathname) < 0) return post({ type: "refused", reason: "path" });
  if (document.querySelector('input[type="password"]')) return post({ type: "refused", reason: "password-field" });
  var norm = function (s) { return (s || "").replace(/\s+/g, " ").trim(); };
  var tables = document.querySelectorAll("table");
  var result = { type: "list", mapVersion: mapVersion, rows: [], tableFound: false };
  for (var t = 0; t < tables.length; t++) {
    var heads = Array.prototype.map.call(tables[t].querySelectorAll("thead th, tr:first-child th"), function (h) {
      return norm(h.textContent);
    });
    var numberAt = heads.indexOf(cols.caseNumberColumn);
    if (numberAt < 0 || heads.indexOf(cols.caseIdColumn) < 0) continue;
    if (result.tableFound || [cols.caseNumberColumn, cols.caseIdColumn, cols.dateColumn].some(function (name) {
      return name && heads.indexOf(name) !== heads.lastIndexOf(name);
    })) return post({ type: "list", mapVersion: mapVersion, rows: [], tableFound: true, incomplete: true });
    result.tableFound = true;
    Array.prototype.forEach.call(tables[t].querySelectorAll("tbody tr"), function (tr) {
      var cells = Array.prototype.map.call(tr.querySelectorAll("td"), function (td) { return norm(td.textContent); });
      if (!cells.length) return;
      if (cells.length !== heads.length || tr.querySelector("td[colspan]:not([colspan='1']), td[rowspan]:not([rowspan='1'])")) {
        result.incomplete = true;
        return;
      }
      var byHead = {};
      heads.forEach(function (h, i) { byHead[h] = cells[i] || ""; });
      result.rows.push({ caseNumber: cells[numberAt] || "", cells: byHead });
    });
  }
  if (result.incomplete) result.rows = [];
  post(result);
})`;

/** D-25: the script that reads the resident's case list after Submit. Read only; same guards as the fill. */
export function buildListReadScript(map: FieldMap, site: FillSite): string {
  return `${LIST}(${JSON.stringify(map.list)}, ${JSON.stringify(site.listPaths ?? [])}, ${map.version}, ${whereArg(site)});\ntrue;`;
}

/** Parse a list message strictly; report dropped rows so they cannot hide a duplicate. */
export function parseListMessage(data: string): ListMessage | null {
  try {
    const m = JSON.parse(data);
    if (
      m?.type === "refused" &&
      (m.reason === "host" ||
        m.reason === "path" ||
        m.reason === "password-field")
    )
      return m;
    if (
      m?.type === "list" &&
      typeof m.mapVersion === "number" &&
      Array.isArray(m.rows) &&
      typeof m.tableFound === "boolean"
    ) {
      const rows = (m.rows as unknown[]).filter(
        (r): r is ListRow =>
          !!r &&
          typeof (r as ListRow).caseNumber === "string" &&
          !!(r as ListRow).cells &&
          typeof (r as ListRow).cells === "object" &&
          !Array.isArray((r as ListRow).cells) &&
          Object.values((r as ListRow).cells).every(
            (v) => typeof v === "string",
          ),
      );
      return {
        type: "list",
        mapVersion: m.mapVersion,
        rows,
        tableFound: m.tableFound,
        ...(m.incomplete || rows.length !== m.rows.length
          ? { incomplete: true as const }
          : {}),
      };
    }
  } catch {
    // not ours
  }
  return null;
}

/** D-27: what the structure check found for one map field on the live page (labels and option labels, never values). */
export type FieldShape = {
  found: boolean;
  type: string | null;
  options: string[] | null;
};
export type StructureMessage =
  | { type: "refused"; reason: "host" | "path" | "password-field" }
  | {
      type: "structure";
      mapVersion: number;
      fields: Record<string, FieldShape>;
    };

const STRUCTURE =
  String.raw`
(function (fields, entryPaths, mapVersion, where) {` +
  HELPERS +
  GUARDS +
  String.raw`
  var out = {};
  fields.forEach(function (f) {
    var el = locate(f);
    if (!el || (Array.isArray(el) && !el.length)) {
      // Look again under any type, so a changed control type is reported as such, not as missing.
      var alt = null, kinds = ["text", "date", "select", "radio", "checkbox"];
      for (var i = 0; i < kinds.length && !alt; i++) if (kinds[i] !== f.type) alt = locate({ label: f.label, type: kinds[i] });
      if (alt && (!Array.isArray(alt) || alt.length)) {
        var t = Array.isArray(alt) ? alt[0].type : alt.tagName === "SELECT" ? "select" : alt.type;
        out[f.id] = { found: true, type: t, options: null };
      } else out[f.id] = { found: false, type: null, options: null };
      return;
    }
    if (Array.isArray(el)) {
      out[f.id] = { found: el.length > 0, type: el.length ? el[0].type : null, options: el.map(labelText) };
    } else if (el.tagName === "SELECT") {
      var opts = Array.prototype.filter.call(el.options, function (o) { return o.value !== ""; }).map(function (o) { return norm(o.textContent); });
      out[f.id] = { found: true, type: "select", options: opts };
    } else out[f.id] = { found: true, type: el.type, options: null };
  });
  post({ type: "structure", mapVersion: mapVersion, fields: out });
})`;

/** D-27: the read-only structure check, run before any fill (ADR-001 §3.4, §5). Same guards as the fill. */
export function buildStructureScript(map: FieldMap, site: FillSite): string {
  const fields = map.fields.map(({ id, label, type }) => ({ id, label, type }));
  return `${STRUCTURE}(${JSON.stringify(fields)}, ${JSON.stringify(site.entryPaths)}, ${map.version}, ${whereArg(site)});\ntrue;`;
}

export function parseStructureMessage(data: string): StructureMessage | null {
  try {
    const m = JSON.parse(data);
    if (
      m?.type === "refused" &&
      (m.reason === "host" ||
        m.reason === "path" ||
        m.reason === "password-field")
    )
      return m;
    if (
      m?.type === "structure" &&
      typeof m.mapVersion === "number" &&
      m.fields &&
      typeof m.fields === "object"
    ) {
      const ok = Object.values(m.fields as Record<string, FieldShape>).every(
        (f) =>
          f &&
          typeof f.found === "boolean" &&
          (f.type === null || typeof f.type === "string") &&
          (f.options === null ||
            (Array.isArray(f.options) &&
              f.options.every((o) => typeof o === "string"))),
      );
      if (ok) return m;
    }
  } catch {
    // not ours
  }
  return null;
}
