/**
 * A small page for Gas's own fill and submit scripts, with no browser: enough of the DOM for the mock ACGME form
 * (tests/mock-acgme/pages.ts) and nothing more. It sends a form as HTML says: by name, without what is switched off.
 * Synthetic data only. The browser tests in tests/e2e stay the real check; this only lets a fault be shown in node.
 */
import vm from "node:vm";
import type { FillSite } from "../../../../expo/content/acgme/fillScript";
import { PATHS } from "../../../../expo/tests/mock-acgme/pages";
import type { MockAcgme } from "../../../../expo/tests/mock-acgme/server";

type Listener = { type: string; run: (e: any) => void; capture: boolean };
const VOID = new Set(["input", "meta", "br"]);
const unescape = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

class Ev {
  type: string; isTrusted = false; target: any; bubbles = true; defaultPrevented = false;
  constructor(type: string, _o?: object) { this.type = type; }
  preventDefault() { this.defaultPrevented = true; }
}
class El {
  attrs: Record<string, string> = {};
  kids: (El | string)[] = [];
  parentElement: El | null = null;
  listeners: Listener[] = [];
  doc!: Doc;
  style: Record<string, string> = {};
  checked = false;
  picked = false;
  text = "";
  constructor(public tag: string) {}
  get tagName() { return this.tag.toUpperCase(); }
  getAttribute(n: string) { return this.attrs[n] ?? null; }
  hasAttribute(n: string) { return n in this.attrs; }
  removeAttribute(n: string) { delete this.attrs[n]; }
  get id() { return this.attrs.id ?? ""; }
  get name() { return this.attrs.name ?? ""; }
  get type() { return this.tag === "select" ? "select-one" : this.tag === "button" ? (this.attrs.type ?? "submit") : (this.attrs.type ?? "text"); }
  get required() { return "required" in this.attrs; }
  get readOnly() { return "readonly" in this.attrs; }
  get noValidate() { return "novalidate" in this.attrs; }
  get formNoValidate() { return "formnovalidate" in this.attrs; }
  get disabled() { return "disabled" in this.attrs; }
  set disabled(v: boolean) { if (v) this.attrs.disabled = ""; else delete this.attrs.disabled; }
  get hidden() { return "hidden" in this.attrs; }
  set hidden(v: boolean) { if (v) this.attrs.hidden = ""; else delete this.attrs.hidden; }
  get all(): El[] { return this.kids.flatMap((k) => (typeof k === "string" ? [] : [k, ...k.all])); }
  get textContent(): string { return this.kids.map((k) => (typeof k === "string" ? k : k.textContent)).join(""); }
  get isConnected(): boolean { return this === this.doc.root || !!this.parentElement?.isConnected; }
  get options() { return this.all.filter((x) => x.tag === "option"); }
  get selectedIndex() { const n = this.options.findIndex((o) => o.picked); return n < 0 ? 0 : n; }
  set selectedIndex(i: number) { this.options.forEach((o, n) => (o.picked = n === i)); }
  get value(): string { return this.tag === "select" ? (this.options[this.selectedIndex]?.value ?? "") : this.tag === "option" || this.type === "radio" || this.type === "checkbox" ? (this.attrs.value ?? "on") : this.text; }
  set value(v: string) { this.text = v; }
  get off(): boolean {
    if (this.disabled) return true;
    for (let p = this.parentElement; p; p = p.parentElement) if (p.tag === "fieldset" && p.disabled) return true;
    return false;
  }
  get form() { return this.closest("form"); }
  get elements() { return this.all.filter((x) => ["input", "select", "textarea", "button", "fieldset"].includes(x.tag)); }
  get control() { return this.attrs.for ? this.doc.root.all.find((x) => x.id === this.attrs.for) : this.all.find((x) => ["input", "select", "textarea"].includes(x.tag)); }
  get labels() { return this.doc.root.all.filter((x) => x.tag === "label" && x.control === this); }
  get validity() { return { valueMissing: this.required && !this.value }; }
  matches(q: string): boolean {
    return q.split(",").some((one) => {
      const [, tag, rest] = /^\s*([a-z]*)(.*?)\s*$/.exec(one)!;
      if (tag && tag !== this.tag) return false;
      return (rest.match(/\[[^\]]+\]|:[a-z]+/g) ?? []).every((p) => {
        if (p === ":disabled") return this.off;
        if (p === ":invalid") return !this.off && this.required && !this.value;
        const m = /^\[([\w-]+)(?:=['"]?(.*?)['"]?)?\]$/.exec(p);
        if (!m) throw Error(`selector ${q}`);
        return m[2] === undefined ? m[1] in this.attrs : (m[1] === "type" ? this.type : this.attrs[m[1]]) === m[2];
      });
    });
  }
  querySelectorAll(q: string) { return this.all.filter((x) => x.matches(q)); }
  querySelector(q: string) { return this.querySelectorAll(q)[0] ?? null; }
  closest(q: string): El | null { return this.matches(q) ? this : (this.parentElement?.closest(q) ?? null); }
  getClientRects() { return [{ width: 10, height: 10 }]; }
  addEventListener(type: string, run: Listener["run"], capture = false) { this.listeners.push({ type, run, capture }); }
  dispatchEvent(e: Ev, trusted = false) {
    e.isTrusted = trusted;
    e.target = this;
    const up: { listeners: Listener[] }[] = [];
    for (let p: El | null = this; p; p = p.parentElement) up.push(p);
    up.push(this.doc);
    for (const at of [...up].reverse()) at.listeners.filter((l) => l.type === e.type && l.capture).forEach((l) => l.run(e));
    for (const at of up) at.listeners.filter((l) => l.type === e.type && !l.capture).forEach((l) => l.run(e));
    return !e.defaultPrevented;
  }
  /** A click: by a script, or (`trusted`) by a finger. */
  click(trusted = false) {
    if (this.off) return;
    if (this.type === "checkbox") this.checked = !this.checked;
    if (this.type === "radio") { this.form?.elements.filter((x) => x.type === "radio" && x.name === this.name && x.closest("fieldset") === this.closest("fieldset")).forEach((x) => (x.checked = false)); this.checked = true; }
    this.dispatchEvent(new Ev("click"), trusted);
    if (this.type === "checkbox" || this.type === "radio") { this.dispatchEvent(new Ev("input"), trusted); this.dispatchEvent(new Ev("change"), trusted); }
    if (this.type === "submit" && this.form?.dispatchEvent(new Ev("submit"), trusted)) this.doc.send(this.form);
  }
  /** The resident's own pick in a list, or one that ACGME's page makes by script. */
  pick(i: number, trusted: boolean) { this.selectedIndex = i; this.dispatchEvent(new Ev("input"), trusted); this.dispatchEvent(new Ev("change"), trusted); }
  submit() { this.doc.send(this); }
}
class InputEl extends El { get value() { return super.value; } set value(v: string) { super.value = v; } }
class AreaEl extends El { get value() { return super.value; } set value(v: string) { super.value = v; } }
class FormEl extends El { submit() { super.submit(); } }

class Doc {
  root = new El("html");
  listeners: Listener[] = [];
  sent: Promise<unknown> | null = null;
  constructor(public send: (form: El) => void) { this.root.doc = this; }
  addEventListener = El.prototype.addEventListener as any;
  querySelectorAll = (q: string) => this.root.querySelectorAll(q);
  querySelector = (q: string) => this.root.querySelector(q);
  createElement = (tag: string) => { const e = new El(tag); e.doc = this; return e; };
}

/** What a browser puts in the body of a form that is sent the ordinary way. */
export function formBody(form: El): URLSearchParams {
  const body = new URLSearchParams();
  for (const x of form.elements) {
    if (!x.name || x.off || x.tag === "fieldset" || x.tag === "button") continue;
    if (x.type === "radio" || x.type === "checkbox") { if (x.checked) body.append(x.name, x.value); }
    else if (x.tag === "select") { const o = x.options[x.selectedIndex]; if (o && !o.disabled) body.append(x.name, o.value); }
    else body.append(x.name, x.value);
  }
  return body;
}

export const siteOf = (mock: MockAcgme): FillSite => ({ hosts: [new URL(mock.url).hostname], entryPaths: [PATHS.entry], listPaths: [PATHS.list], allowHttp: true });

/** Signed in on the mock, its entry form drawn, its own script run. `change` alters the form as ACGME's page would. */
export async function openForm(mock: MockAcgme, change: (p: FormPage) => void = () => undefined) {
  const signIn = await fetch(mock.url + PATHS.signIn, { method: "POST", body: "u=x&p=y", redirect: "manual" });
  const cookie = signIn.headers.get("set-cookie")!.split(";")[0];
  const html = await (await fetch(mock.url + PATHS.entry, { headers: { cookie } })).text();
  const p = new FormPage(html, mock, cookie);
  change(p);
  return p;
}

export class FormPage {
  doc: Doc;
  said: string[] = [];
  private world: object;
  constructor(html: string, private mock: MockAcgme, private cookie: string) {
    this.doc = new Doc((form) => {
      this.doc.sent = fetch(this.mock.url + PATHS.entry, { method: "POST", body: formBody(form).toString(), headers: { cookie: this.cookie, "content-type": "application/x-www-form-urlencoded" }, redirect: "manual" });
    });
    const scripts: string[] = [];
    let at = this.doc.root;
    for (const [, close, tag, attrs, text] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>|([^<]+)/g)) {
      if (text !== undefined) { if (at.tag === "script") scripts.push(text); else at.kids.push(unescape(text)); continue; }
      if (close) { if (at.tag === tag && at.parentElement) at = at.parentElement; continue; }
      const e = tag === "input" ? new InputEl(tag) : tag === "textarea" ? new AreaEl(tag) : tag === "form" ? new FormEl(tag) : new El(tag);
      e.doc = this.doc;
      for (const [, k, v] of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.attrs[k] = unescape(v ?? "");
      e.parentElement = at;
      if ("selected" in e.attrs) e.picked = true;
      at.kids.push(e);
      if (!VOID.has(tag)) at = e;
    }
    const url = new URL(mock.url + PATHS.entry);
    this.world = vm.createContext({
      document: this.doc, Event: Ev, HTMLInputElement: InputEl, HTMLTextAreaElement: AreaEl, HTMLFormElement: FormEl,
      CSS: { escape: (s: string) => s }, getComputedStyle: () => ({ visibility: "visible" }),
      location: { hostname: url.hostname, protocol: url.protocol, pathname: url.pathname }, performance: { navigation: { type: 0 } }, setTimeout, clearTimeout,
      window: { ReactNativeWebView: { postMessage: (s: string) => this.said.push(s) } },
    });
    // The mock's own script has "<" in no place but is cut by the reader above when it does; it only shows a section.
    void scripts;
  }
  /** Runs a script of Gas's, and gives what it posted. */
  run(script: string): string {
    const n = this.said.length;
    vm.runInContext(script, this.world);
    return this.said[n];
  }
  /** The list, box group or input with these words. */
  field(label: string): El {
    const l = this.doc.querySelectorAll("label, legend").find((x) => x.textContent.trim() === label)!;
    return l.tag === "legend" ? l.parentElement! : l.control!;
  }
  box(words: string): El { return this.doc.querySelectorAll("label").find((x) => x.textContent.trim() === words)!.control!; }
  async arrived() { await this.doc.sent; }
}
