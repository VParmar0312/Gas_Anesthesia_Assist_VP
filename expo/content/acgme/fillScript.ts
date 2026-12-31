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

/** S-491: a whole step of the path, unlike `deny`: "CaseLogInsert" and "VerifyCase" are not a sign-in. */
const signIn =
  /\/((sign|log)-?(in|on|out|off)|authorize|sso|saml2?|oauth2?|mfa|2fa|two-?factor|otp)(\.\w+)?(\/|$)/i;

/** ACGME's sign-in page, by its address. */
export function isSignIn(url: string): boolean {
  try {
    return signIn.test(new URL(url).pathname);
  } catch {
    return false;
  }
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
      /**
       * S-360: fields with a word in `notOffered` where the resident chose what stands there, for that word: every label
       * the form has for the field. A value the page chose by itself is never here.
       */
      answered?: Record<string, string[]>;
      /** The fields the resident answers on ACGME's page: those Gas has no value for, and any it leaves blank that the page requires (S-494). */
      theirs?: string[];
      /** S-483: what stands in one of those, or stood there before Gas cleared it, and was not seen to be the resident's choice. */
      unseen?: Record<string, string | string[]>;
      /** S-494: the labels of the fields that ACGME's form would refuse as they stand, Gas's own or not. */
      refused?: string[];
      /** S-658: the fields Gas does not fill that hold a value on the page and are switched off there. */
      off?: string[];
      /** S-698: the fields whose value the form would leave out, or that cannot take Gas's, because they are switched off. */
      shut?: string[];
      /** S-762: the fields whose value the form would leave out because they have no name, or stand outside it. */
      unsent?: string[];
    };

const isLabels = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");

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
      (m.twice === undefined || Array.isArray(m.twice)) &&
      (m.answered === undefined ||
        (!!m.answered && typeof m.answered === "object" && Object.values(m.answered).every(isLabels))) &&
      (m.unseen === undefined ||
        (!!m.unseen && typeof m.unseen === "object" && Object.values(m.unseen).every((v) => typeof v === "string" || isLabels(v)))) &&
      [m.theirs, m.refused, m.off, m.shut, m.unsent].every((v) => v === undefined || isLabels(v))
    )
      return m;
  } catch {
    // not ours
  }
  return null;
}

/**
 * S-494: what the card calls a field of ACGME's form that Gas does not know: the words beside it. A group has the name of its
 * set; so has a lone box or button, unless the set holds other fields too (S-658). Radio buttons with no group name go together.
 */
const NAME = String.raw`
  var nameOf = function (x) {
    var norm = function (s) { return (s || "").replace(/\s+/g, " ").trim(); };
    var set = (x.type === "radio" || x.type === "checkbox") && x.closest("fieldset");
    var kin = set && [].filter.call(set.elements, function (y) { return y.type === x.type && y.name === x.name; }).length > 1;
    var whole = set && (kin || set.matches('[aria-required="true"]') || [].every.call(set.elements, function (y) { return y.type === x.type || y.type === "hidden"; }));
    var legend = whole && set.querySelector("legend");
    var words = function (y) {
      var beside = (legend || (y.labels && y.labels[0]) || document.createElement("label")).cloneNode(true);
      Array.prototype.forEach.call(beside.querySelectorAll("input,select,textarea"), function (n) { n.remove(); });
      return norm(beside.textContent) || norm(y.getAttribute("aria-label"));
    };
    var all = x.type === "radio" && x.name && x.form && !legend ? [].filter.call(x.form.elements, function (y) { return y.type === "radio" && y.name === x.name; }) : [x];
    return all.map(words).filter(Boolean).join(" / ") || "A field with no label";
  };`;

/** Shared by every injected script: post to Gas, normalize text, find a field by its label, read it back. */
export const HELPERS = NAME + String.raw`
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
  // S-483: the boxes and buttons the resident clicked on, each with its group and words. A click made by a script, on a
  // box or on its label, is not one.
  var groupOf = function (x) { var set = x.closest("fieldset"), legend = set && set.querySelector("legend"); return legend ? norm(legend.textContent) : ""; };
  var clicked = function (e) {
    var el = e.target, group = groupOf(el), name = labelText(el);
    window.__gasTicks = (window.__gasTicks || []).filter(function (t) {
      return t.box !== el && !(t.group === group && (el.type === "radio" || (t.name === name && !t.box.isConnected)));
    });
    if (e.isTrusted && el.checked && group) window.__gasTicks.push({ box: el, group: group, name: name, asked: (window.__gasLacks || {})[group] });
  };
  // The resident's click that put this one on, or nothing. As a list (S-492), a group can be drawn anew: a box that took the
  // place of theirs is known by its group and words, when the group has them once.
  var own = function (x) {
    return (window.__gasTicks || []).filter(function (t) {
      return t.box === x || (!t.box.isConnected && t.group === groupOf(x) && t.name === labelText(x) &&
        Array.prototype.filter.call(x.closest("fieldset").querySelectorAll("input"), function (y) { return labelText(y) === t.name; }).length === 1);
    })[0];
  };
  // A form that leaves the check to the page's own script.
  var lax = function (form) { return !!form && (form.noValidate || Array.prototype.some.call(form.elements, function (x) { return x.type === "submit" && x.formNoValidate; })); };
  // S-494: the page requires this one as it stands: one that is off is asked of nobody, nor one off screen in such a form.
  // One that is drawn by the page in another way has its label on screen (S-656).
  var shown = function (x) { return [x].concat(Array.prototype.slice.call(x.labels || [])).some(function (y) { return y.getClientRects().length > 0; }); };
  var needed = function (x) { return !x.matches(":disabled") && (x.required && (!lax(x.form) || shown(x)) || marked(x) && drawn(x)); };
  // S-645: a form that its own script checks can mark a required field another way: ARIA's mark, on the field or around a
  // group, or .NET's, which .NET puts on every single tick box, required or not.
  var isBox = function (x) { return x.type === "radio" || x.type === "checkbox"; }, ARIA = '[aria-required="true"]';
  var marked = function (x) {
    return x.type !== "hidden" && !x.readOnly && (!!(isBox(x) ? x.closest(ARIA) : x.matches(ARIA)) || (x.type !== "checkbox" && x.hasAttribute("data-val-required")));
  };
  // Such a mark counts only where the resident can answer: on the field itself, or on the words of a box or button.
  var drawn = function (x) {
    return [x].concat(isBox(x) ? Array.prototype.slice.call(x.labels || []) : []).some(function (y) {
      return getComputedStyle(y).visibility === "visible" && Array.prototype.some.call(y.getClientRects(), function (r) { return r.width > 0 && r.height > 0; });
    });
  };
  // The buttons or boxes that one answer is for, or the field itself.
  var mates = function (x) {
    var set = isBox(x) && x.closest(ARIA);
    if (set && set !== x) return Array.prototype.slice.call(set.querySelectorAll('input[type="' + x.type + '"]'));
    return isBox(x) && x.name && x.form ? Array.prototype.filter.call(x.form.elements, function (y) { return y.type === x.type && y.name === x.name; }) : [x];
  };
  var blank = function (x) { return isBox(x) ? !mates(x).some(function (y) { return y.checked; }) : norm(x.value) === ""; };
  // S-494: the labels of the fields the form would refuse. It only looks: checkValidity() would tell the page. A form that
  // leaves the check to the page's own script (novalidate) is asked for blank required fields on screen, and no more; so is
  // any form for the marks of S-645.
  var refusals = function (form) {
    var all = form ? Array.prototype.slice.call(form.elements) : [], names = [], off = lax(form);
    all.forEach(function (x) {
      if (x.tagName === "FIELDSET") return;
      var refuses = x.matches(":invalid") && (!off || (x.validity && x.validity.valueMissing && shown(x)));
      if (!refuses && !(marked(x) && needed(x) && blank(x))) return;
      var name = nameOf(x);
      if (names.indexOf(name) < 0) names.push(name);
    });
    return names;
  };
  // S-698: a form is sent without what is switched off in it. ACGME knows a value of its own there; one that Gas or the
  // resident put there first would be lost. So would an option that is off in a list that is not.
  var isOff = function (x) { return x.matches(":disabled"); };
  var lost = function (f, el) {
    var put = (window.__gasPut || {})[f.label], now = read(f, el);
    if (now === null) return false;
    if (Array.isArray(el)) return el.some(function (x) { return x.checked && isOff(x) && ((!!put && put[labelText(x)] === true) || !!own(x)); });
    var option = f.type === "select" && el.options[el.selectedIndex];
    if (!isOff(el)) return !!option && isOff(option);
    var pick = option && ((window.__gasPicks || {})[f.label] || (window.__gasHandPicks || {})[f.label]);
    return put === now || (!!pick && pick.value === option.value);
  };
  // S-762: a form is sent by the names of its fields: what stands in one with no name, or in one outside the form, stays behind.
  // Where no field on screen has a name the page's own script sends the form, and Gas cannot tell what goes.
  var byName = function (form) {
    return !!form && Array.prototype.some.call(form.elements, function (x) { return !!x.name && !/^(submit|button|reset|image|fieldset|output)$/.test(x.type) && shown(x); });
  };
  var unsent = function (el, form) {
    return byName(form) && [].concat(el || []).some(function (x) { return !isOff(x) && (!isBox(x) || x.checked) && (!x.name || x.form !== form); });
  };
  // S-492: the list does not hold what the resident last picked in it. The page may have drawn it anew: a name listed
  // once is then known by its text and value; one listed twice counts only on the very option that was picked.
  // S-483: of boxes or buttons with one label, the one that is on counts only when the resident clicked it.
  var moved = function (f, el) {
    if (Array.isArray(el)) {
      var names = el.map(labelText);
      return el.some(function (x, n) { return x.checked && names.indexOf(names[n]) !== names.lastIndexOf(names[n]) && !own(x); });
    }
    if (f.type !== "select" || !el) return false;
    var pick = (window.__gasPicks || {})[f.label], now = el.options[el.selectedIndex], name = now && norm(now.textContent);
    var twice = !!now && now.value !== "" && Array.prototype.filter.call(el.options, function (o) { return norm(o.textContent) === name; }).length > 1;
    if (!pick) return twice;
    if (pick.value === "") return !!now && now.value !== "";
    return !now || now.value !== pick.value || name !== pick.name || (twice && now !== pick.option);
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
  // S-529: with look the page is only read: no field is set, cleared or clicked. S-560: with only, all but one field.
  var look = payload.look || !!payload.only;
  // S-560: what the resident changed before Gas's first fill stays as they left it. By label: the page can draw it anew.
  var hand = window.__gasPicks ? [] : window.__gasHand || [], handPicks = window.__gasPicks ? {} : window.__gasHandPicks || {};
  var notFound = [], notOffered = {}, found = {}, twice = [], many = {};
  window.__gasTyped = true;
  // S-492: what the resident last picked in each select, by its label, kept here because the page can replace the
  // select. A change event made by a script is not a pick.
  // S-360: "asked" is the word the form lacked when the resident chose; a choice made for another word is no answer to it.
  if (!window.__gasPicks) {
    window.__gasPicks = {};
    window.__gasTicks = window.__gasTicks || [];
    window.__gasPut = {};
    document.addEventListener("click", function (e) {
      if (e.target.type === "radio" || e.target.type === "checkbox") clicked(e);
    }, true);
    document.addEventListener("change", function (e) {
      var el = e.target, o = e.isTrusted && el.tagName === "SELECT" && el.options[el.selectedIndex];
      if (o) Array.prototype.forEach.call(el.labels, function (l) {
        var label = norm(l.textContent);
        if (locate({ label: label, type: "select" }) === el) window.__gasPicks[label] = { option: o, value: o.value, name: norm(o.textContent), asked: window.__gasLacks[label] };
      });
    }, true);
  }
  // S-357: the repeated name Gas last cleared in each field, for this case on this page load. Another case or a new page
  // starts empty, so a pick made for one case is never kept for another.
  var caseId = payload.fields.filter(function (f) { return f.id === "caseId"; }).map(function (f) { return f.value; })[0];
  if (window.__gasCleared && window.__gasCleared.caseId !== caseId) { window.__gasSent = false; window.__gasPicks = {}; window.__gasTicks = []; }
  if (!window.__gasCleared || window.__gasCleared.caseId !== caseId) window.__gasCleared = { caseId: caseId, names: {} };
  var cleared = window.__gasCleared.names;
  var lacks = window.__gasLacks = {};
  // S-494: the fields the resident answers here: a blank one that the page requires is too.
  var theirs = [], isTheirs = function (f) { return theirs.indexOf(f.id) >= 0; };
  var ordered = payload.fields.slice().sort(function (a, b) { return (b.id === "body") - (a.id === "body"); });
  // S-698: what is switched off is left as it is, and gets a second turn after the rest: a later field can switch it on.
  var again = [];
  var fill = function (f) {
    var el = locate(f);
    found[f.id] = el;
    if (!el) { notFound.push(f.id); return; }
    if (f.action !== "fill" && (f.action !== "empty" || [].concat(el).some(needed))) theirs.push(f.id);
    var only = payload.only === f.id;
    if (f.action !== "fill" && !only) return;
    var leave = only ? false : look || hand.indexOf(f.label) >= 0;
    var want = f.value === null ? [] : [].concat(f.value);
    if ([].concat(el).some(isOff) && again.indexOf(f) < 0) again.push(f);
    if (!Array.isArray(el) && isOff(el)) return;
    // A field that already holds its value is left alone: its change event can make the page reset another field.
    if (f.type === "text" || f.type === "date") {
      if (leave) return;
      window.__gasPut[f.label] = String(f.value);
      return el.value === String(f.value) ? undefined : setValue(el, String(f.value));
    }
    if (f.type === "select") {
      var hits = [];
      for (var k = 0; k < el.options.length; k++) if (norm(el.options[k].textContent) === want[0]) hits.push(k);
      if (!hits.length) { notOffered[f.id] = want; lacks[f.label] = want[0]; return; }
      if (hits.length > 1) { many[f.id] = hits; return; }
      if (leave) return;
      if (isOff(el.options[hits[0]])) return;
      window.__gasPut[f.label] = want[0];
      if (el.selectedIndex !== hits[0]) {
        el.selectedIndex = hits[0];
        fire(el);
      }
      delete window.__gasPicks[f.label];
      return;
    }
    var labels = el.map(labelText);
    var missing = want.filter(function (w) { return labels.indexOf(w) < 0; });
    if (missing.length) { notOffered[f.id] = missing; lacks[f.label] = missing.join("\n"); }
    if (leave) return;
    // S-560: the boxes Gas itself ticked, by their words. When a word is changed in Gas only these are unticked, and not
    // one the resident has ticked since: any other tick is theirs or the page's, and stays To check.
    var put = window.__gasPut[f.label] = window.__gasPut[f.label] || {};
    el.forEach(function (x, n) {
      if (isOff(x)) return;
      var on = want.indexOf(labels[n]) >= 0;
      // S-483: Gas cannot tell two same labels apart, so it clicks neither.
      if (on && labels.indexOf(labels[n]) !== labels.lastIndexOf(labels[n])) return;
      if (only && !on && (put[labels[n]] !== true || own(x))) return;
      // S-357: while the form lacks one of Gas's words, an extra tick may be the resident's answer to it: leave it.
      if (f.type === "radio" || missing.length ? on && !x.checked : on !== x.checked) {
        put[labels[n]] = on;
        x.click();
      }
    });
  };
  ordered.forEach(fill);
  again.slice().forEach(fill);
  // The selects only the resident can answer, last, once no other field can move them. Gas cannot tell two same names
  // apart: it clears the field once, then keeps only what the resident picks.
  payload.fields.forEach(function (f) {
    var el = found[f.id], hits = many[f.id], first = !lacks[f.label] && (hits || f.action !== "fill") && handPicks[f.label];
    // S-560: a pick made before the first fill is the resident's answer here too, while it stands.
    if (first) window.__gasPicks[f.label] = first;
    var pick = window.__gasPicks[f.label];
    if (f.type === "select" && lacks[f.label]) {
      // S-360: picked for a word Gas no longer has here.
      if (!pick || pick.value === "" || pick.asked === lacks[f.label]) return;
    } else if (hits) {
      if (first && !moved(f, el)) cleared[f.id] = f.value;
      if (cleared[f.id] === f.value && !moved(f, el) && hits.indexOf(el.selectedIndex) >= 0) return;
      if (look) return twice.push(f.id);
      cleared[f.id] = f.value;
      twice.push(f.id);
    } else {
      // One Gas leaves blank asks for no pick, so an old one there must not stop Submit. One that still stands is kept: the
      // page can begin to require the field.
      if (!isTheirs(f) && f.action !== "fill" && moved(f, el)) delete window.__gasPicks[f.label];
      if (!isTheirs(f) || f.type !== "select" || !el) return;
      // No pick yet: a name that stands here is the page's own, or one Gas filled before the case was changed.
      if (window.__gasPicks[f.label] && !moved(f, el)) return;
    }
    // S-658: nobody could pick again in a list that is switched off.
    if (look || el.matches(":disabled")) return;
    var had = read(f, el);
    if (had !== null) {
      el.selectedIndex = Array.prototype.findIndex.call(el.options, function (o) { return o.value === ""; });
      fire(el);
    }
    // Asked again until the resident picks: whatever the page puts here next is not their answer.
    window.__gasPicks[f.label] = { value: "", had: had };
  });
  // A box or button in a field only the resident can answer that they did not click: the page opened with it on (S-483), or
  // put it on since. A reading of Gas's own takes what matched on the card, and misses one of theirs that is off. It clears
  // no list, so one with no pick in it holds the page's own choice, in a field the page has just begun to require.
  var strange = function (f, el) {
    if (f.type === "select") return !!el && !window.__gasPicks[f.label];
    return Array.isArray(el) && el.some(function (x) {
      return x.checked ? !own(x) && !(look && [].concat(payload.shown[f.id] || []).indexOf(labelText(x)) >= 0) : look && own(x);
    });
  };
  var readBack = {}, unseen = {};
  payload.fields.forEach(function (f) {
    var el = found[f.id], now = read(f, el);
    // A name the page put back after it was cleared is not the resident's pick.
    readBack[f.id] = isTheirs(f) && (moved(f, el) || strange(f, el)) ? null : now;
    if (isTheirs(f) && readBack[f.id] === null) {
      if (Array.isArray(el)) now = el.filter(function (x) { return x.checked && !own(x); }).map(labelText);
      else if (now === null) now = (window.__gasPicks[f.label] || {}).had;
      if (now && now.length) unseen[f.id] = now;
    }
    if (f.action !== "fill" || !Array.isArray(el)) return;
    // S-483: one of Gas's words that the form has more than once, until the resident has clicked one of them.
    var labels = el.map(labelText);
    if (moved(f, el) || labels.some(function (l, n) {
      return labels.indexOf(l) !== n && [].concat(f.value).indexOf(l) >= 0 && [].concat(now).indexOf(l) < 0;
    })) twice.push(f.id);
  });
  var answered = {};
  payload.fields.forEach(function (f) {
    var el = found[f.id], asked = lacks[f.label], pick = window.__gasPicks[f.label];
    if (!asked) return;
    if (f.type === "select") {
      if (pick && (pick.value === "" || pick.asked === asked) && !moved(f, el))
        answered[f.id] = Array.prototype.filter.call(el.options, function (o) { return o.value !== ""; }).map(function (o) { return norm(o.textContent); });
    } else if (el.every(function (x) {
      return !x.checked || f.value.indexOf(labelText(x)) >= 0 || (own(x) || {}).asked === asked;
    })) answered[f.id] = el.map(labelText);
  });
  var off = payload.fields.filter(function (f) {
    var all = [].concat(found[f.id] || []);
    return f.action !== "fill" && read(f, found[f.id]) !== null && all.every(isOff) && !lost(f, found[f.id]);
  }).map(function (f) { return f.id; });
  var shut = payload.fields.filter(function (f) {
    var el = found[f.id], want = [].concat(f.value);
    if (!el || f.action !== "fill") return !!el && lost(f, el);
    if (Array.isArray(el)) return lost(f, el) || (!!notOffered[f.id] && el.length > 0 && el.every(isOff)) ||
      el.some(function (x) { return isOff(x) && x.checked !== want.indexOf(labelText(x)) >= 0; });
    var its = f.type === "select" ? Array.prototype.filter.call(el.options, function (o) { return norm(o.textContent) === want[0]; }) : [];
    return lost(f, el) || (isOff(el) && moved(f, el)) || (read(f, el) !== String(want[0]) && (isOff(el) || (its.length > 0 && its.every(isOff))));
  }).map(function (f) { return f.id; });
  var part = payload.fields.map(function (f) { return [].concat(found[f.id] || [])[0]; }).filter(function (x) { return x && x.form; })[0];
  var behind = payload.fields.filter(function (f) { return read(f, found[f.id]) !== null && unsent(found[f.id], part && part.form); }).map(function (f) { return f.id; });
  post({ type: "filled", mapVersion: payload.mapVersion, readBack: readBack, notFound: notFound, notOffered: notOffered, twice: twice, answered: answered, theirs: theirs, unseen: unseen, off: off, shut: shut, unsent: behind, refused: refusals(part && part.form) });
})`;

/**
 * The script to inject for one case. Gas checks `canInjectFill` before injecting; the script checks the path and the
 * absence of a password field again on the page itself. `only` fills one field, by its id, or none (S-529: `null`); the
 * whole form is read all the same, for the same reply. `shown`, with `only`: what the card then has as a match.
 */
export function buildFillScript(
  map: FieldMap,
  intended: Intended[],
  site: FillSite,
  only?: string | null,
  shown: Record<string, string | string[] | null> = {},
): string {
  const payload = {
    mapVersion: map.version,
    look: only === null,
    only: only ?? undefined,
    shown,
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
` +
  NAME +
  String.raw`
  var hits = Array.prototype.slice.call(document.querySelectorAll("label, legend")).filter(function (n) {
    return norm(n.textContent) === label;
  });
  // S-494: or a field Gas does not know, by the name the card gives it.
  var named = [].filter.call(document.querySelectorAll("input, select, textarea"), function (x) { return nameOf(x) === label; })[0];
  if (!hits.length && !named) return;
  var target = !hits.length ? named : hits[0].tagName === "LEGEND" ? hits[0].parentElement : (hits[0].control || hits[0]);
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
      /** S-697: the page itself says that these rows are all there are. */
      whole?: true;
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
  var tables = document.querySelectorAll("table"), its = 0, saysNone = false;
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
    its = t;
    Array.prototype.forEach.call(tables[t].querySelectorAll("tbody tr"), function (tr) {
      var cells = Array.prototype.map.call(tr.querySelectorAll("td"), function (td) { return norm(td.textContent); });
      if (!cells.length) return;
      // S-494: "No data available in table" across a table with nothing else in it is an empty list; one still loading, one
      // a search has emptied, or any other words (an error, a choice to make first) are not.
      if (cells.length === 1 && heads.length > 1 && tables[t].querySelectorAll("tbody tr").length === 1 && /^(?:there (?:are|is) |you have )?(?:currently )?(?:no|0) (?:data|cases?|records?|entries|rows|items)(?: (?:available|in (?:the |this )?(?:table|list)|found|shown|entered|logged|recorded|(?:have|has) been|were|yet|to (?:show|display|list|view)))*[.!]?$/i.test(cells[0])) return void (saysNone = true);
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
  // S-697: every case of the list is here only when the page says so ("Showing 1 to 3 of 3 entries", or that there are
  // none) and nothing outside the table's own rows can narrow it or says that it is narrowed: a filter, a tab, a menu, a
  // date or a period, or a link to another part. In doubt it is not whole. No such words also say nothing.
  if (result.tableFound && !result.incomplete) {
    var body = document.body.cloneNode(true);
    var all = function (q, at) { return Array.prototype.slice.call((at || body).querySelectorAll(q)); };
    var drop = function (n) { n.remove(); }, table = all("table")[its];
    all("tbody", table).forEach(drop);
    var closed = all("[role=tab],[role=combobox],[role=listbox],[aria-selected],[aria-checked],[aria-pressed=true],[aria-haspopup]").length > 0;
    all("thead", table).concat(all("script,style,select,input[type=hidden]")).forEach(drop);
    closed = closed || all("a[href]").some(function (a) { return a.pathname === location.pathname && a.search; });
    // Words that stand apart on the page stay apart, and those a button or a field carries count too.
    all("*").forEach(function (n) {
      n.append(" " + ["aria-label", "title", "placeholder", "value", "href"].map(function (k) { return n.getAttribute(k) || ""; }).join(" ") + " ");
    });
    var words = norm(body.textContent), counts = words.match(/\d[\d,]* ?(?:to|-|\u2013) ?\d[\d,]* of \d[\d,]*/g) || [];
    var part = /\b(?:19|20)\d\d\b|\d{1,2}[\/.-]\d{1,2}[\/.-]\d\d|\b(?:[af]y ?\d\d|pgy|(?:years?|months?|weeks?|days?|quarters?|period|range|recent|current|past|archived?|filter\w*|(?:view|show|see|load) (?:all|more))\b)/i;
    closed = closed || part.test(words.replace(/(?:(?:\u00a9|\(c\)|copyright) ?)+(?:19|20)\d\d(?: ?[-\u2013] ?(?:19|20)\d\d)?/gi, ""));
    var full = counts.every(function (c) {
      var n = c.replace(/,/g, "").match(/\d+/g).map(Number);
      return n[0] <= 1 && n[1] === result.rows.length && n[2] === result.rows.length;
    });
    var open = all("input,select,textarea", document).every(function (x) {
      if (x.type === "hidden") return !x.value || /^__|token|csrf/i.test(x.name);
      if (/^(submit|button|reset|image)$/.test(x.type)) return true;
      if (x.type === "checkbox" || x.type === "radio") return !x.checked && tables[its].contains(x);
      if (x.tagName !== "SELECT") return !x.value;
      // How many rows to show (10, 25, 50 or All) is not a filter, nor is one that stands at All; a year or a month is.
      var chosen = x.options[x.selectedIndex];
      return /^(all|any)( [a-z]+)?$/i.test(chosen ? norm(chosen.textContent) : "") || Array.prototype.every.call(x.options, function (o) { return /^(\d{0,2}[05]|all)$/i.test(norm(o.textContent)); });
    });
    if ((counts.length || saysNone) && full && open && !closed && !location.search && !/[=?]/.test(location.hash)) result.whole = true;
  }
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
          : m.whole === true
            ? { whole: true as const }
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
      /** S-491: the page Gas last checked, that page reloaded, or another one at the same address. */
      page?: "same" | "reload" | "new";
    };

const STRUCTURE =
  String.raw`
(function (fields, entryPaths, mapVersion, where, first) {` +
  HELPERS +
  GUARDS +
  String.raw`
  // S-491: tell Gas, once, that the resident typed in the case's form, and each time it is sent.
  var page = window.__gasTell ? "same" : performance.navigation.type === 1 ? "reload" : "new";
  var ofCase = function (target) {
    for (var i = 0; i < fields.length; i++) {
      var el = locate(fields[i]), node = Array.isArray(el) ? el[0] : el;
      if (node) return !node.form || node.form === (target.tagName === "FORM" ? target : target.form);
    }
    return false;
  };
  if (!window.__gasTell) {
    var typed = function (e) {
      if (window.__gasTyped || !e.isTrusted || !ofCase(e.target)) return;
      window.__gasTyped = true;
      window.__gasTell({ type: "form", what: "typed" });
    };
    var sent = function (form) {
      if (!window.__gasTyped || !ofCase(form)) return;
      window.__gasSent = true; // Gas's own press, on its way before this message is read, stops here (submitGate.ts)
      window.__gasTell({ type: "form", what: "sent" });
    };
    document.addEventListener("input", typed, true);
    document.addEventListener("change", typed, true);
    // S-560: the fields the resident changed, by label, for Gas's first fill (above) to leave. Of a box, only a click is
    // theirs.
    window.__gasHand = [];
    window.__gasHandPicks = {};
    // S-608: nothing listened before the resident showed Gas this form. What no longer stands as the page was sent, they
    // may have changed.
    var changed = function (x) {
      if (x.tagName !== "SELECT") return x.type === "radio" || x.type === "checkbox" ? x.checked !== x.defaultChecked : x.value !== x.defaultValue;
      var opens = [].filter.call(x.options, function (o) { return o.defaultSelected; })[0] || [].filter.call(x.options, function (o) { return !o.disabled; })[0];
      return x.options[x.selectedIndex] !== opens;
    };
    if (first) fields.forEach(function (f) { if ([].concat(locate(f) || []).some(changed)) window.__gasHand.push(f.label); });
    ["input", "change", "click"].forEach(function (what) {
      document.addEventListener(what, function (e) {
        var box = e.target.type === "checkbox" || e.target.type === "radio";
        if (window.__gasPicks || !e.isTrusted || (what === "click") !== box) return;
        if (box) clicked(e);
        fields.forEach(function (f) {
          if ([].concat(locate(f)).indexOf(e.target) < 0) return;
          window.__gasHand.push(f.label);
          var o = f.type === "select" && e.target.options[e.target.selectedIndex];
          if (o) window.__gasHandPicks[f.label] = { option: o, value: o.value, name: norm(o.textContent) };
        });
      }, true);
    });
    document.addEventListener("submit", function (e) { sent(e.target); }, true);
    // S-529: tell Gas, once the page is quiet, that the resident picked or ticked in a field Gas reads. The change event
    // of a box counts as the resident's even when a script clicked it, so for a box the click is asked.
    var quiet, chose = function (e) {
      var el = e.target, what = isBox(el) ? "click" : el.tagName === "SELECT" ? "change" : "input";
      if (!e.isTrusted || e.type !== what) return;
      // S-494: or in one that ACGME's form requires. S-658: only there is typing heard too.
      var asked = mates(el).some(function (x) { return x.required || marked(x); });
      if (!(asked && ofCase(el)) && (what === "input" || !fields.some(function (f) { return [].concat(locate(f)).indexOf(el) >= 0; }))) return;
      clearTimeout(quiet);
      quiet = setTimeout(function () { window.__gasTell({ type: "form", what: "chose" }); }, 400);
    };
    document.addEventListener("change", chose, true);
    document.addEventListener("click", chose, true);
    document.addEventListener("input", chose, true);
    // A form that a script sends fires no submit event.
    var send = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function () { sent(this); return send.call(this); };
  }
  window.__gasTell = post;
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
  post({ type: "structure", mapVersion: mapVersion, fields: out, page: page });
})`;

/**
 * D-27: the read-only structure check, run before any fill (ADR-001 §3.4, §5). Same guards as the fill. `first`: the
 * resident has just shown Gas this form (S-608).
 */
export function buildStructureScript(map: FieldMap, site: FillSite, first = false): string {
  const fields = map.fields.map(({ id, label, type }) => ({ id, label, type }));
  return `${STRUCTURE}(${JSON.stringify(fields)}, ${JSON.stringify(site.entryPaths)}, ${map.version}, ${whereArg(site)}, ${first});\ntrue;`;
}

/** Whether a script keeps listening to the page after its reply, on the same nonce. */
export const staysOn = (script: string) => script.includes("window.__gasTell = post;");

/**
 * S-491: what the page says of the case's form after the structure check. The page is not trusted: it can say any of
 * these by itself. "typed" and "sent" only ever hold a case back; "chose" (S-529) only makes Gas read the page.
 */
export type FormMessage = { type: "form"; what: "typed" | "sent" | "chose" };

export function parseFormMessage(data: string): FormMessage | null {
  try {
    const m = JSON.parse(data);
    if (m?.type === "form" && ["typed", "sent", "chose"].includes(m.what)) return { type: "form", what: m.what };
  } catch {
    // not ours
  }
  return null;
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
      typeof m.fields === "object" &&
      (m.page === undefined || ["same", "reload", "new"].includes(m.page))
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
