/**
 * Every state setter that a component or a hook calls while it draws and that something else calls too: the shape S-878 to
 * S-880 went wrong in. Read from the source, so it sees the shape and not whether a value can be given twice.
 *
 * While drawing: the function's own body; what it runs at once (useMemo, a first state, map and the like); and its own helpers
 * called there. A setter that a hook hands out (`pick` of useServiceDay) counts where it is called, as does a parent's (`onX`, `setX`).
 * Not seen: a setter kept in an object or passed to a plain function that calls it at once.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";
import "./assertGuard.cjs";

const ROOT = resolve(__dirname, "../..");
const FOLDERS = ["app", "components", "features", "services", "utils", "content", "modules", "shims"];
const AT_ONCE = /^(map|forEach|filter|find|findIndex|findLast|some|every|flatMap|reduce|sort|useMemo|useState)$/;
export type Setter = { at: string; name: string; drawing: number[]; elsewhere: number };
type Fn = ts.FunctionLikeDeclaration;
type Source = { file: string; text: string };

const sources = (): Source[] =>
  FOLDERS.flatMap((d) => readdirSync(join(ROOT, d), { recursive: true, withFileTypes: true }))
    .filter((f) => f.isFile() && /\.tsx?$/.test(f.name) && !/node_modules/.test(f.parentPath))
    .map((f) => join(f.parentPath, f.name))
    .map((path) => ({ file: relative(ROOT, path), text: readFileSync(path, "utf8") }));

const isFn = (n: ts.Node): n is Fn => ts.isFunctionLike(n) && "body" in n && !!n.body;
const each = (n: ts.Node, f: (x: ts.Node) => void): void => (f(n), ts.forEachChild(n, (x) => each(x, f)));
/** The nodes of a function's own code, not of the functions in it. */
const own = (n: ts.Node, f: (x: ts.Node) => void): void => ts.forEachChild(n, (x) => (f(x), isFn(x) ? undefined : own(x, f)));
/** `useX` in `useX(…)`, `React.useX<T>(…)`. */
const called = (n?: ts.Node) => (n && ts.isCallExpression(n) ? (ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : ts.isIdentifier(n.expression) ? n.expression.text : "") : "");
const nameOf = (f: Fn) => {
  let p: ts.Node = f.parent;
  while (ts.isCallExpression(p)) p = p.parent; // memo(…), forwardRef(…)
  return f.name?.getText() ?? (ts.isVariableDeclaration(p) ? p.name.getText() : "");
};

/** `given`: the setters each hook hands out, by the name or the place they have in what it returns. */
function look(fn: Fn, given: Map<string, Set<string>>) {
  /** The names that set a state: useState's, a hook's (`day.pick` too), a parent's. */
  const setters = new Set<string>(), parents = new Set<string>();
  const helpers = new Map<string, Fn>();
  for (const p of fn.parameters)
    if (ts.isObjectBindingPattern(p.name))
      for (const e of p.name.elements) if (/^(on|set)[A-Z]/.test(e.name.getText())) parents.add(e.name.getText());
  own(fn.body!, (n) => {
    if (ts.isFunctionDeclaration(n) && n.name && n.body) helpers.set(n.name.text, n);
    if (!ts.isVariableDeclaration(n) || !n.initializer) return;
    const { name, initializer: from } = n;
    const hook = called(from);
    if (ts.isIdentifier(name)) {
      const f = /^use(Callback|EffectEvent)$/.test(hook) ? (from as ts.CallExpression).arguments[0] : from;
      if (f && isFn(f)) helpers.set(name.text, f);
      if (ts.isElementAccessExpression(from) && /^use(State|Reducer)$/.test(called(from.expression)) && from.argumentExpression.getText() === "1") setters.add(name.text);
      for (const out of given.get(hook) ?? []) setters.add(`${name.text}.${out}`);
      return;
    }
    name.elements.forEach((e, i) => {
      if (!ts.isBindingElement(e)) return;
      const place = ts.isArrayBindingPattern(name) ? `${i}` : (e.propertyName ?? e.name).getText();
      if ((/^use(State|Reducer)$/.test(hook) && place === "1") || given.get(hook)?.has(place)) setters.add(e.name.getText());
    });
  });
  /** What is run while drawing, and the helpers among it. */
  const atOnce = new Set<ts.Node>([fn]), ran = new Set<string>();
  const drawn: ts.Node[] = [];
  const run = (f: Fn) =>
    own(f, (n) => {
      drawn.push(n);
      if (!ts.isCallExpression(n)) return;
      const callee = ts.isParenthesizedExpression(n.expression) ? n.expression.expression : n.expression;
      const helper = ts.isIdentifier(callee) ? helpers.get(callee.text) : undefined;
      if (helper) ran.add((callee as ts.Identifier).text);
      for (const g of [callee, helper, ...(AT_ONCE.test(called(n)) ? n.arguments : [])])
        if (g && isFn(g) && !atOnce.has(g)) {
          atOnce.add(g);
          run(g);
        }
    });
  run(fn);
  const inDrawing = new Set(drawn);
  /** Where a name is used: a call while drawing, or anywhere else. */
  const uses = (name: string) => {
    const drawing: ts.Node[] = [], elsewhere: ts.Node[] = [];
    each(fn.body!, (n) => {
      if (name.includes(".") ? !ts.isPropertyAccessExpression(n) || n.getText() !== name : !ts.isIdentifier(n) || n.text !== name) return;
      const p = n.parent;
      if (ts.isBindingElement(p) || (ts.isVariableDeclaration(p) && p.name === n) || (ts.isFunctionDeclaration(p) && p.name === n)) return;
      if ((ts.isPropertyAccessExpression(p) && p.name === n) || (ts.isPropertyAssignment(p) && p.name === n) || (ts.isJsxAttribute(p) && p.name === n)) return;
      (ts.isCallExpression(p) && p.expression === n && inDrawing.has(p) ? drawing : elsewhere).push(n);
    });
    return { drawing, elsewhere };
  };
  return { setters, parents, helpers, ran, uses };
}

/** What a hook hands out that sets a state: a setter, or a function of its own that calls one. */
function handedOut(fn: Fn, given: Map<string, Set<string>>): Set<string> {
  const { setters, helpers } = look(fn, given);
  const out = new Set<string>();
  const sets = (n: ts.Node | undefined, seen = new Set<string>()): boolean => {
    if (!n) return false;
    if (isFn(n) || ts.isPropertyAccessExpression(n)) {
      let found = setters.has(n.getText());
      each(n, (x) => {
        if (ts.isIdentifier(x) || ts.isPropertyAccessExpression(x)) found ||= setters.has(x.getText()) || (ts.isIdentifier(x) && helpers.has(x.text) && sets(x, seen));
      });
      return found;
    }
    if (!ts.isIdentifier(n) || seen.has(n.text)) return false;
    seen.add(n.text);
    return setters.has(n.text) || sets(helpers.get(n.text), seen);
  };
  const give = (x: ts.Expression) => {
    const e = ts.isParenthesizedExpression(x) || ts.isAsExpression(x) ? x.expression : x;
    if (ts.isArrayLiteralExpression(e)) e.elements.forEach((y, i) => sets(y) && out.add(`${i}`));
    if (ts.isObjectLiteralExpression(e))
      for (const y of e.properties)
        if (ts.isShorthandPropertyAssignment(y) ? sets(y.name) : ts.isPropertyAssignment(y) ? sets(y.initializer) : ts.isMethodDeclaration(y) && sets(y)) out.add(y.name!.getText());
  };
  if (ts.isBlock(fn.body!)) own(fn.body, (n) => ts.isReturnStatement(n) && n.expression && give(n.expression));
  else give(fn.body as ts.Expression);
  return out;
}

export function settersWhileDrawing(from: Source[] = sources()): Setter[] {
  const found: Setter[] = [];
  const all: { file: string; src: ts.SourceFile; fn: Fn; name: string }[] = [];
  for (const { file, text } of from) {
    const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    each(src, (n) => {
      if (!isFn(n)) return;
      const name = nameOf(n);
      // `export default function () {}` has no name.
      if (/^(use)?[A-Z]/.test(name) || (!name && ts.isFunctionDeclaration(n))) all.push({ file, src, fn: n, name });
    });
  }
  const given = new Map<string, Set<string>>();
  // A hook may hand on what another gave it: again until nothing is new.
  for (let size = -1, next = 0; size !== next; ) {
    size = next;
    for (const { fn, name } of all)
      if (/^use[A-Z]/.test(name)) for (const out of handedOut(fn, given)) given.set(name, (given.get(name) ?? new Set()).add(out));
    next = [...given.values()].reduce((n, x) => n + x.size, 0);
  }
  for (const { file, src, fn } of all) {
    const { setters, parents, helpers, ran, uses } = look(fn, given);
    const line = (n: ts.Node) => src.getLineAndCharacterOfPosition(n.getStart()).line + 1;
    /** A helper run while drawing that sets it, and is given to an event too: that is elsewhere as well. */
    const byHelpers = (calls: ts.Node[], seen = new Set<string>()): number =>
      [...ran].reduce((n, h) => {
        const { pos, end } = helpers.get(h)!;
        if (seen.has(h) || !calls.some((x) => x.pos >= pos && x.end <= end)) return n;
        seen.add(h);
        const { drawing, elsewhere } = uses(h);
        return n + elsewhere.length + byHelpers(drawing, seen);
      }, 0);
    for (const name of [...setters, ...parents]) {
      const { drawing, elsewhere } = uses(name);
      const own = !parents.has(name) && !name.includes(".");
      const others = elsewhere.length + byHelpers(drawing);
      if (drawing.length && (others || !own)) found.push({ at: file, name, drawing: drawing.map(line), elsewhere: others });
    }
  }
  return found;
}
