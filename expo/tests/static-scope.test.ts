/**
 * C1.1 (T-C1.1, craft design rule 12): crisis routes stay static.
 *
 * (a) The module graph. Every file a crisis route can reach, through `import`, `export … from`, `require()` and
 *     `import x = require()` and `import()`, through the .ios, .web and plain twin of each file (.ts, .tsx, .js and
 *     .jsx), is walked; the walk fails on Reanimated, Worklets, expo-glass-effect, @expo/ui, expo-image,
 *     expo/components/motion and expo/components/native, and on an import of ours that leads to no file. Before unit C3.1
 *     there is no engine and no `reanimated` export to walk, so this is a walk of the source; it already fails the day
 *     a crisis route reaches one of them (shown on a made-up tree below).
 * (b) The kit (components/ui) never imports components/motion, components/native or an engine.
 * (c) Drawn inside a StaticScope, Button, Check, Row, Symbol and Toast mount no animated component; the context's
 *     default installs no engine.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, extname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { palettes } from "../constants/theme";
import { nativeBinary, typesOf, wordsOf } from "./helpers/nativeBinary";

const EXPO = join(__dirname, "..");
const CRISIS_ROUTES = [
  "app/(tabs)/or/crisis/[protocolId].tsx",
  "app/(tabs)/or/crisis/index.tsx",
  "app/appstore/crisis/[protocolId].tsx",
  "app/appstore/crisis/index.tsx",
];
/** Packages no crisis route may reach, with or without a subpath. */
const ENGINE_PACKAGES = [
  "react-native-reanimated",
  "react-native-worklets",
  "react-native-keyboard-controller",
  "react-native-gesture-handler",
  "expo-glass-effect",
  "@expo/ui",
  "expo-image",
];
/** Folders of ours no crisis route may reach. */
const ENGINE_FOLDERS = ["components/motion/", "components/native/"];
/** C3.1: the launch readout and what it asks the native modules (GasSystem, ExpoUpdates). S-823: and the updates' own file. */
const READOUT = ["services/launchReadout.ts", "services/updateInfo.ts", "services/updateHold.ts", "features/useLaunchMark.ts", "features/LaunchReadout.tsx"];
const forbiddenPackage = (name: string) => ENGINE_PACKAGES.find((p) => name === p || name.startsWith(`${p}/`));
const forbiddenFile = (file: string) => ENGINE_FOLDERS.find((d) => file.startsWith(d)) ?? READOUT.find((f) => file === f);

/** What a file asks for at run time: type-only imports and exports are left out, as Metro leaves them out. */
function asked(path: string): string[] {
  // A .js file of ours may hold JSX, as Metro allows, so both JavaScript endings are read as JSX.
  const kind = /\.tsx$/.test(path) ? ts.ScriptKind.TSX : /\.ts$/.test(path) ? ts.ScriptKind.TS : ts.ScriptKind.JSX;
  const file = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.ES2022, true, kind);
  const out: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      const named = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings.elements : null;
      const typeOnly = !!clause && (clause.isTypeOnly || (!clause.name && !!named && named.length > 0 && named.every((e) => e.isTypeOnly)));
      if (!typeOnly) out.push(node.moduleSpecifier.text);
    } else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && ts.isStringLiteralLike(node.moduleReference.expression)) {
      // `import x = require("…")`, which tsconfig's "module": "preserve" allows.
      if (!node.isTypeOnly) out.push(node.moduleReference.expression.text);
    } else if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      if (!node.isTypeOnly) out.push(node.moduleSpecifier.text);
    } else if (ts.isCallExpression(node) && ((ts.isIdentifier(node.expression) && node.expression.text === "require") || node.expression.kind === ts.SyntaxKind.ImportKeyword)) {
      // C3.1: a require of anything but a plain string cannot be followed, so it is a hole in the walk, and fails.
      const name = node.arguments[0];
      out.push(name && ts.isStringLiteralLike(name) ? name.text : `./unread:${node.getText().slice(0, 60)}`);
    } else if (ts.isPropertyAccessExpression(node) && node.expression.getText() === "require" && node.name.text === "context") {
      // C3.1: Metro's require.context brings a whole folder; which files it matches is not worked out here.
      out.push(`./unread:${node.parent.getText().slice(0, 60)}`);
    } else if (ts.isIdentifier(node) && node.text === "require" && !(ts.isCallExpression(node.parent) && node.parent.expression === node) && !ts.isPropertyAccessExpression(node.parent) && !ts.isPropertyAssignment(node.parent)) {
      // So is a require handed on under another name, or to a function.
      out.push(`./unread:${node.parent.getText().slice(0, 60)}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return out;
}

/** A source file of ours, by its ending. */
const SOURCE = /\.[jt]sx?$/;
const ENDS = ["", ".ios", ".native", ".web", ".android"].flatMap((p) => [`${p}.tsx`, `${p}.ts`, `${p}.jsx`, `${p}.js`]);
/** Endings Metro hands over as data or as an asset: nothing in them can import. Anything else must be a source file. */
const ASSET_ENDS = [".json", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ttf", ".otf", ".mp3", ".wav", ".mp4", ".html", ".pdf", ".db"];
/** Every twin of a file of ours: the plain one and each platform's. */
function twins(full: string): string[] {
  if (SOURCE.test(full) && existsSync(full)) return [full];
  const direct = ENDS.map((e) => full + e).filter(existsSync);
  return direct.length ? direct : ENDS.map((e) => join(full, `index${e}`)).filter(existsSync);
}

type Reach = { files: Map<string, string[]>; packages: Map<string, string[]>; assets: Map<string, string[]>; lost: Map<string, string[]> };
/** Everything reachable from the starts, each with the chain of files that leads to it. Paths are relative to root. */
function reach(root: string, starts: string[]): Reach {
  const files = new Map<string, string[]>();
  const packages = new Map<string, string[]>();
  const assets = new Map<string, string[]>();
  const lost = new Map<string, string[]>();
  const queue: [string, string[]][] = starts.map((s) => [s, [s]]);
  for (const s of starts) files.set(s, [s]);
  while (queue.length) {
    const [file, chain] = queue.shift()!;
    for (const name of asked(join(root, file))) {
      if (!/^\.|^@\//.test(name)) {
        if (!packages.has(name)) packages.set(name, chain);
        continue;
      }
      const full = name.startsWith("@/") ? join(root, name.slice(2)) : resolve(dirname(join(root, file)), name);
      const found = twins(full);
      if (!found.length) {
        // Not a source file: a listed asset that exists is a leaf; anything else is a hole in the walk, and fails.
        const id = relative(root, full);
        const asset = ASSET_ENDS.includes(extname(full).toLowerCase()) && existsSync(full);
        const into = asset ? assets : lost;
        if (!into.has(id)) into.set(id, chain);
        continue;
      }
      for (const twin of found) {
        const id = relative(root, twin);
        if (files.has(id)) continue;
        files.set(id, [...chain, id]);
        queue.push([id, [...chain, id]]);
      }
    }
  }
  return { files, packages, assets, lost };
}
/** Every source file under a folder, at any depth, as paths from root. */
const walk = (root: string, dir: string): string[] =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(root, `${dir}/${e.name}`) : SOURCE.test(e.name) ? [`${dir}/${e.name}`] : [],
  );
/** Every request from outside components/motion that leads into it, as "file > where it leads", however it is written. */
const intoMotion = (root: string, files: string[]): string[] =>
  files
    .filter((f) => !f.startsWith("components/motion/"))
    .flatMap((f) =>
      asked(join(root, f))
        .filter((n) => /^\.|^@\//.test(n))
        .map((n) => (n.startsWith("@/") ? join(root, n.slice(2)) : resolve(dirname(join(root, f)), n)))
        .flatMap((full) => (twins(full).length ? twins(full) : [full]))
        .map((full) => relative(root, full))
        .filter((id) => /^components\/motion(\/|$)/.test(id))
        .map((id) => `${f} > ${id}`),
    );
/** Every request that cannot be followed, as "file > the request": it could lead into the engine unseen. */
const unread = (root: string, files: string[]): string[] =>
  files.flatMap((f) => asked(join(root, f)).filter((n) => n.startsWith("./unread:")).map((n) => `${f} > ${n.slice(9)}`));
/** Whether a file imports React Native's own Animated or LayoutAnimation, under any name of its own. */
const importsAnimated = (text: string): boolean =>
  ts.createSourceFile("x.tsx", text, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TSX).statements.some((s) => {
    if (!ts.isImportDeclaration(s) || !ts.isStringLiteral(s.moduleSpecifier) || !/^react-native(\/|$)/.test(s.moduleSpecifier.text)) return false;
    const names = s.importClause?.namedBindings;
    if (/Animated|LayoutAnimation/.test(s.moduleSpecifier.text)) return true;
    if (names && ts.isNamespaceImport(names)) return new RegExp(`\\b${names.name.text}\\.(Animated|LayoutAnimation)\\b`).test(text);
    return !!names && ts.isNamedImports(names) && names.elements.some((e) => ["Animated", "LayoutAnimation"].includes((e.propertyName ?? e.name).text));
  });
/** The files a crisis page reaches that may import them, each of which asks for the engine and mounts nothing that moves without one. */
const MAY_ANIMATE = ["components/flow/SectionMotion.tsx", "components/flow/SwipeRow.tsx", "components/ui/Appear.tsx"];
/**
 * C3.2 (T-C3.2), table procedure (program §4.4): PressableScale and Toast were on that list. They draw through the engine's own
 * parts now and import nothing that moves, so they leave it, and must still ask before they draw one.
 */
const BY_ENGINE = ["components/ui/PressableScale.tsx", "components/ui/Toast.tsx"];
/** v1.0.0's own press on the crisis list's cards: the one moving part a crisis route draws itself (D-12). */
const V1_PRESS = "app/appstore/crisis/index.tsx";
/** Files that could move on a crisis page: an import of Animated by a file not listed, or a listed one that no longer asks. */
const couldMove = (files: string[], text: (f: string) => string): string[] =>
  files.filter((f) => f !== V1_PRESS && importsAnimated(text(f)) && !(MAY_ANIMATE.includes(f) && /\buseMotionEngine\(\)/.test(text(f))));
/** What a crisis route must not reach, each as "what: the chain of files that reaches it". */
function breaches({ files, packages, lost }: Reach): string[] {
  return [
    ...[...packages].filter(([name]) => forbiddenPackage(name)).map(([name, chain]) => `${name}: ${chain.join(" > ")}`),
    ...[...files].filter(([file]) => forbiddenFile(file)).map(([file, chain]) => `${file}: ${chain.join(" > ")}`),
    ...[...lost].map(([file, chain]) => `no source file for ${file}: ${chain.join(" > ")}`),
  ];
}

test("C1.1 (design rule 12): nothing a crisis route can reach loads an engine, glass, @expo/ui, expo-image or a native pair", () => {
  for (const route of CRISIS_ROUTES) assert.ok(existsSync(join(EXPO, route)), route);
  // The four are every route file under the two crisis folders, at any depth (design rule 12 names crisis/**): a route
  // in a sub-folder fails here until it is added to CRISIS_ROUTES and so to the walk.
  assert.deepEqual([...walk(EXPO, "app/(tabs)/or/crisis"), ...walk(EXPO, "app/appstore/crisis")].sort(), [...CRISIS_ROUTES].sort());
  const graph = reach(EXPO, CRISIS_ROUTES);
  assert.deepEqual(breaches(graph), []);
  assert.deepEqual([...graph.lost.keys()], [], "every import of ours leads to a file");
  // C3.1: each of the four puts its whole page in a StaticScope, first thing.
  for (const route of CRISIS_ROUTES)
    assert.match(readFileSync(join(EXPO, route), "utf8"), /\nexport default function \w+\(\) \{\n(  \/\/[^\n]*\n|  crashProbe\("or-crisis"\);\n)*  return \(\n    <StaticScope>\n[\s\S]*?\n    <\/StaticScope>\n  \);\n\}/, route);
  // C3.1, table procedure (program §4.4): was the route files alone, by the word. Now every file the pages reach, by what it imports.
  const text = (f: string) => readFileSync(join(EXPO, f), "utf8");
  const reached = [...graph.files.keys()].filter((f) => SOURCE.test(f));
  assert.deepEqual(couldMove(reached, text), []);
  assert.deepEqual(reached.filter((f) => importsAnimated(text(f))).sort(), [V1_PRESS, ...MAY_ANIMATE], "each file on the list still needs its place");
  // It can tell, in a part of the kit both lists draw, by any name; and that a listed file stopped asking.
  for (const line of ['import { Animated } from "react-native";', 'import { View, Animated as A } from "react-native";', 'import { LayoutAnimation } from "react-native";', 'import * as RN from "react-native";\nexport const V = RN.Animated.View;'])
    assert.deepEqual(couldMove(reached, (f) => (f === "components/ui/clinical.tsx" ? `${line}\n${text(f)}` : text(f))), ["components/ui/clinical.tsx"], line);
  assert.deepEqual(couldMove(reached, (f) => (f === "components/ui/Appear.tsx" ? text(f).replaceAll("useMotionEngine()", "null") : text(f))), ["components/ui/Appear.tsx"]);
  for (const f of BY_ENGINE) {
    assert.ok(reached.includes(f), `the walk reaches ${f}`);
    assert.match(text(f), /\buseMotionEngine\(\)/, `${f} asks for the engine`);
    assert.equal(importsAnimated(text(f)), false, `${f} imports nothing that moves`);
  }
  // The walk went somewhere: the kit barrel and the five components of design rule 12 are in it, both Symbol twins too.
  for (const f of [
    "components/ui/index.tsx",
    "components/ui/Button.tsx",
    "components/ui/Check.tsx",
    "components/ui/Row.tsx",
    "components/ui/Toast.tsx",
    "components/ui/Symbol.tsx",
    "components/ui/Symbol.ios.tsx",
    "components/ui/StaticScope.tsx",
    "components/ui/Pressable.tsx",
  ])
    assert.ok(graph.files.has(f), `the walk reaches ${f}`);
  assert.ok(graph.files.size >= 60, `files reached: ${graph.files.size}`);
  for (const p of ["react", "react-native", "expo-router", "expo"]) assert.ok(graph.packages.has(p), `the walk records ${p}`);
});

test("C1.1 (design rule 12): the walk fails on each forbidden thing, through a require, a re-export, an .ios twin and a .js file, and on an import it cannot follow", () => {
  const root = mkdtempSync(join(tmpdir(), "gas-static-scope-"));
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };
  try {
    const route = "app/crisis/index.tsx";
    const cases: [string, Record<string, string>, RegExp][] = [
      ["an import of Reanimated", { [route]: `import Animated from "react-native-reanimated";\nexport default Animated;` }, /^react-native-reanimated: app\/crisis\/index\.tsx$/],
      ["a subpath of @expo/ui two files away", { [route]: `import { A } from "../../kit/A";\nexport default A;`, "kit/A.tsx": `export { DatePicker as A } from "@expo/ui/swift-ui";` }, /^@expo\/ui\/swift-ui: app\/crisis\/index\.tsx > kit\/A\.tsx$/],
      ["a require() inside a function", { [route]: `export default function X() { const g = true ? require("expo-glass-effect") : null; return g; }` }, /^expo-glass-effect: /],
      ["an import() of expo-image", { [route]: `export default async function X() { return (await import("expo-image")).Image; }` }, /^expo-image: /],
      ["Worklets behind an .ios twin only", { [route]: `import { B } from "@/kit/B";\nexport default B;`, "kit/B.tsx": `export const B = 1;`, "kit/B.ios.tsx": `import "react-native-worklets";\nexport const B = 2;` }, /^react-native-worklets: app\/crisis\/index\.tsx > kit\/B\.ios\.tsx$/],
      ["the motion folder through a barrel", { [route]: `import { C } from "../../kit";\nexport default C;`, "kit/index.ts": `export * from "../components/motion/engine";`, "components/motion/engine.ts": `export const C = 1;` }, /^components\/motion\/engine\.ts: app\/crisis\/index\.tsx > kit\/index\.ts > components\/motion\/engine\.ts$/],
      ["a native pair", { [route]: `import { Glass } from "../../components/native/Glass";\nexport default Glass;`, "components/native/Glass.tsx": `export const Glass = 1;`, "components/native/Glass.ios.tsx": `export const Glass = 2;` }, /^components\/native\/Glass(\.ios)?\.tsx: /],
      ["Reanimated behind a .js file of ours", { [route]: `import sneaky from "../../kit/sneaky";\nexport default sneaky;`, "kit/sneaky.js": `module.exports = require("react-native-reanimated");` }, /^react-native-reanimated: app\/crisis\/index\.tsx > kit\/sneaky\.js$/],
      ["Worklets behind an .ios.js twin, named with its ending", { [route]: `import D from "@/kit/D.js";\nimport E from "@/kit/E";\nexport default [D, E];`, "kit/D.js": `export default 1;`, "kit/E.js": `export default 1;`, "kit/E.ios.js": `import "react-native-worklets";\nexport default 2;` }, /^react-native-worklets: app\/crisis\/index\.tsx > kit\/E\.ios\.js$/],
      ["JSX in a .jsx file of ours", { [route]: `import { F } from "../../kit/F";\nexport default F;`, "kit/F.jsx": `import { GlassView } from "expo-glass-effect";\nexport const F = () => <GlassView />;` }, /^expo-glass-effect: app\/crisis\/index\.tsx > kit\/F\.jsx$/],
      ["an import-equals of expo-image", { [route]: `import img = require("expo-image");\nexport default img;` }, /^expo-image: app\/crisis\/index\.tsx$/],
      ["an import-equals of a native pair of ours", { [route]: `import G = require("../../components/native/G");\nexport default G;`, "components/native/G.ts": `export const G = 1;` }, /^components\/native\/G\.ts: app\/crisis\/index\.tsx > components\/native\/G\.ts$/],
      ["a relative import that leads to no file", { [route]: `import { H } from "../../kit/H";\nexport default H;` }, /^no source file for kit\/H: app\/crisis\/index\.tsx$/],
      ["an import of ours with an ending the walk cannot read", { [route]: `import H from "@/kit/H.mjs";\nexport default H;`, "kit/H.mjs": `export { default } from "react-native-reanimated";` }, /^no source file for kit\/H\.mjs: app\/crisis\/index\.tsx$/],
      ["keyboard-controller", { [route]: `import "react-native-keyboard-controller";\nexport default 1;` }, /^react-native-keyboard-controller: /],
      ["a gesture hook", { [route]: `import { usePanGesture } from "react-native-gesture-handler";\nexport default usePanGesture;` }, /^react-native-gesture-handler: /],
      ["a require of a name that is worked out", { [route]: `const n = "expo-" + "image";\nexport default require(n);` }, /^no source file for app\/crisis\/unread:require\(n\): /],
      ["a require under another name", { [route]: `const load = require;\nexport default load("expo-image");` }, /^no source file for app\/crisis\/unread:load = require: /],
      ["a require handed to a function", { [route]: `const go = (r: any) => r("expo-image");\nexport default go(require);` }, /^no source file for app\/crisis\/unread:go\(require\): /],
      ["a whole folder by require.context", { [route]: `export default require.context("../../components/native", false, /Glass/);` }, /^no source file for .*components\/native", false, \/Glass\/\): app\/crisis\/index\.tsx$/],
      ["an asset that is not there", { [route]: `export default require("../../kit/mark.png");` }, /^no source file for kit\/mark\.png: app\/crisis\/index\.tsx$/],
    ];
    for (const [what, tree, found] of cases) {
      rmSync(join(root, "app"), { recursive: true, force: true });
      rmSync(join(root, "kit"), { recursive: true, force: true });
      rmSync(join(root, "components"), { recursive: true, force: true });
      for (const [file, text] of Object.entries(tree)) write(file, text);
      const got = breaches(reach(root, [route]));
      assert.ok(got.length >= 1, `${what}: found`);
      assert.match(got[0], found, what);
    }
    // A type-only import is erased before the bundle is made, and a clean tree passes.
    rmSync(join(root, "app"), { recursive: true, force: true });
    write(route, `import type { SharedValue } from "react-native-reanimated";\nimport { type GlassViewProps } from "expo-glass-effect";\nimport { View } from "react-native";\nexport type P = SharedValue<number> | GlassViewProps;\nexport default View;`);
    assert.deepEqual(breaches(reach(root, [route])), []);
    // A type-only import-equals is erased too, and an asset or a JSON file that exists is a leaf, not a hole.
    write(route, `import type T = require("expo-image");\nimport data from "../../kit/data.json";\nconst mark = require("../../kit/mark.png");\nexport type P = T;\nexport default [data, mark];`);
    write("kit/data.json", `{"a":1}`);
    write("kit/mark.png", "");
    const clean = reach(root, [route]);
    assert.deepEqual(breaches(clean), []);
    assert.deepEqual([...clean.assets.keys()].sort(), ["kit/data.json", "kit/mark.png"]);
    // The list of route files is read at every depth: a route in a sub-folder of a crisis folder is found.
    write("app/crisis/steps/[id].tsx", `export default null;`);
    assert.deepEqual(walk(root, "app/crisis").sort(), ["app/crisis/index.tsx", "app/crisis/steps/[id].tsx"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("C3.1: the one door to the engine is found however a request is written", () => {
  const root = mkdtempSync(join(tmpdir(), "gas-motion-door-"));
  try {
    const write = (file: string, text: string) => (mkdirSync(dirname(join(root, file)), { recursive: true }), writeFileSync(join(root, file), text));
    for (const f of ["index", "engine", "engine.reanimated"]) write(`components/motion/${f}.tsx`, "export const engine = 1;");
    const from = (file: string, text: string) => (write(file, text), intoMotion(root, [file]));
    const shell = "components/shell/SystemBar.ios.tsx";
    assert.deepEqual(from(shell, `import { engine } from "../motion/engine";\nexport default engine;`), [`${shell} > components/motion/engine.tsx`]);
    assert.deepEqual(from(shell, `export * from "../motion/index";`), [`${shell} > components/motion/index.tsx`]);
    assert.deepEqual(from(shell, `export default require("../motion");`), [`${shell} > components/motion/index.tsx`]);
    assert.deepEqual(from("features/a.ts", `export * from "@/components/motion/engine.reanimated";`), ["features/a.ts > components/motion/engine.reanimated.tsx"]);
    assert.deepEqual(from("features/a.ts", `export * from "../components/shell/../motion/gone";`), ["features/a.ts > components/motion/gone"]);
    // What cannot be followed is not passed over: each of these reaches the engine in Metro.
    for (const text of ["require.context(\"../components/motion\")", "require(\"../components/\" + \"motion/engine\")", "(require as any)(name)"]) {
      write("features/b.ts", `const name = "react-native-reanimated";\nexport default ${text};`);
      assert.equal(unread(root, ["features/b.ts"]).length, 1, text);
    }
    assert.deepEqual(from("features/a.ts", `import type { engine } from "../components/motion/engine";\nimport "./motion/x";\nexport type E = typeof engine;`), []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("C1.1 (design rule 12): the kit never imports components/motion, components/native or an engine", () => {
  const kit = readdirSync(join(EXPO, "components", "ui")).filter((f) => SOURCE.test(f));
  assert.ok(kit.length >= 30, `kit files: ${kit.length}`);
  const found: string[] = [];
  for (const f of kit)
    for (const name of asked(join(EXPO, "components", "ui", f))) {
      const own = /^\.|^@\//.test(name);
      const id = own ? relative(EXPO, name.startsWith("@/") ? join(EXPO, name.slice(2)) : resolve(EXPO, "components", "ui", name)) : name;
      if (own ? forbiddenFile(`${id}/`) || forbiddenFile(id) : forbiddenPackage(name)) found.push(`components/ui/${f}: ${name}`);
    }
  assert.deepEqual(found, []);
  // C3.1 (T-C3.1), table procedure (program §4.4): was no first-party file at all, Reanimated and Worklets only. One file
  // loads the engine, inside components/motion; the root layout takes GestureHandlerRootView and nothing else.
  const ours = ["app", "components", "features", "services", "content", "utils", "constants"].flatMap((dir) => walk(EXPO, dir));
  assert.deepEqual(unread(EXPO, ours), [], "every request of ours can be followed");
  const using = (packages: RegExp) => ours.filter((f) => asked(join(EXPO, f)).some((n) => packages.test(n)));
  assert.deepEqual(using(/^react-native-(reanimated|worklets|keyboard-controller)(\/|$)/), ["components/motion/engine.reanimated.tsx"]);
  assert.deepEqual(using(/^react-native-gesture-handler(\/|$)/), ["app/_layout.tsx", "components/motion/engine.reanimated.tsx"]);
  assert.deepEqual(asked(join(EXPO, "app/_layout.tsx")).filter((n) => /gesture-handler/.test(n)), ["react-native-gesture-handler"], "no subpath of it");
  assert.match(readFileSync(join(EXPO, "app/_layout.tsx"), "utf8"), /import \{ GestureHandlerRootView \} from "react-native-gesture-handler";/);
  // Only the root layout asks for the folder, by its index; the index alone asks for the engine, by the name Metro answers.
  // C3.1: by where each request leads, not by how it is written: "../motion/engine" from a sibling folder leads there too.
  assert.deepEqual(intoMotion(EXPO, ours), ["app/_layout.tsx > components/motion/index.tsx"]);
  assert.deepEqual(asked(join(EXPO, "components/motion/index.tsx")).filter((n) => /engine/.test(n)), ["./engine"]);
});

/**
 * The kit's own files, drawn with React Native's views as names; `still` puts a StaticScope above. C3.1 (T-C3.1), table
 * procedure (program §4.4): without it, there was nothing above, and the kit moved. Now the legacy engine is installed
 * above both, as the root layout does, so the drawing inside a StaticScope is the stronger one: the scope takes it away.
 */
async function drawKit(part: "Button" | "Check" | "Row" | "Toast" | "Icon" | "Appear" | "Rise" | "Accordion", props: Record<string, unknown>, still: boolean | "no engine") {
  const bin = nativeBinary({
    present: ["SymbolModule"],
    given: {
      "services/data": { usePreference: () => "standard", useStoreSelect: () => false, preferencesStore: {} },
      "services/haptics": { feel: () => {} },
    },
  });
  const file = part === "Rise" || part === "Accordion" ? "Appear" : part;
  const Part = bin.load(`components/ui/${file}`)[part];
  const { StaticScope, MotionScopeContext, PaletteContext } = { ...bin.load("components/ui/StaticScope"), ...bin.load("components/ui/theme") };
  const inner = bin.h(Part, props);
  const page = bin.h(PaletteContext.Provider, { value: palettes.light }, still === true ? bin.h(StaticScope, null, inner) : inner);
  const { engine } = bin.load("components/motion/engine");
  const tree = await bin.render(still === "no engine" ? page : bin.h(MotionScopeContext.Provider, { value: { engine, still: false } }, page));
  bin.close();
  return tree;
}
const animated = (types: string[]) => types.filter((t) => /^Animated/.test(t));
const noop = () => {};
const KIT_PARTS: [Parameters<typeof drawKit>[0], Record<string, unknown>, string][] = [
  ["Button", { title: "Save case", onPress: noop }, "Save case"],
  ["Check", { label: "Airway checked", checked: true, onPress: noop }, "Airway checked"],
  ["Row", { title: "Malignant hyperthermia", onPress: noop }, "Malignant hyperthermia"],
  // Symbol is drawn through Icon, the one way the kit draws it.
  ["Icon", { name: "check" }, ""],
  ["Toast", { message: "Step ticked.", onUndo: noop }, "Step ticked."],
  // C3.1: a message that fades in and a line that rises.
  ["Appear", { children: "Saved." }, "Saved."],
  ["Rise", { children: "Counts toward airway." }, "Counts toward airway."],
  // S-853, C3.3 (a new guard, not a changed one): both forms of the kit's fold, closed and open. Its body and its chevron.
  ["Accordion", { title: "All crisis protocols", children: "Every protocol." }, "All crisis protocols"],
  ["Accordion", { title: "All crisis protocols", defaultOpen: true, children: "Every protocol." }, "Every protocol."],
  ["Accordion", { title: "More", disclosure: true, defaultOpen: true, children: "The rest." }, "The rest."],
];

test("C1.1 (design rule 12): inside a StaticScope, Button, Check, Row, Symbol and Toast mount no animated component", async () => {
  for (const [part, props, words] of KIT_PARTS) {
    const tree = await drawKit(part, props, true);
    assert.ok(tree.length > 0, `${part} is drawn`);
    assert.deepEqual(animated(typesOf(tree)), [], `${part} inside a StaticScope`);
    if (words) assert.ok(wordsOf(tree).includes(words), `${part} still shows "${words}"`);
  }
  // C3.1: with no engine installed, as when it could not load, the same static drawing.
  for (const [part, props, words] of KIT_PARTS) {
    const tree = await drawKit(part, props, "no engine");
    assert.deepEqual(animated(typesOf(tree)), [], `${part} with no engine`);
    assert.equal(wordsOf(tree), wordsOf(await drawKit(part, props, true)), `${part}: the same words${words}`);
  }
  // The check can tell: outside a StaticScope today's Button, Check and Toast do mount React Native's animated components.
  // C3.2 (T-C3.2), table procedure (program §4.4): was Row, and Button and Check among those that never animate. They press
  // through PressableScale now; a Row's ground is mounted by its first press (tests/touch-c32.test.ts), so at rest it has none.
  for (const part of ["Button", "Check"] as const)
    assert.deepEqual(animated(typesOf(await drawKit(part, KIT_PARTS.find((k) => k[0] === part)![1], false))), ["Animated(Pressable)"], part);
  assert.deepEqual(animated(typesOf(await drawKit("Toast", KIT_PARTS[4][1], false))), ["Animated.View", "Animated(Pressable)"]);
  for (const part of ["Appear", "Rise"] as const)
    assert.deepEqual(animated(typesOf(await drawKit(part, KIT_PARTS.find((k) => k[0] === part)![1], false))), ["Animated.View"], part);
  assert.deepEqual(animated(typesOf(await drawKit("Accordion", { title: "More", defaultOpen: true, children: "The rest." }, false))), ["Animated(Pressable)", "Animated.View", "Animated.View"], "a fold's header, chevron and body");
  for (const part of ["Row", "Icon"] as const)
    assert.deepEqual(animated(typesOf(await drawKit(part, KIT_PARTS.find((k) => k[0] === part)![1], false))), [], `${part} holds nothing that moves at rest`);
  // The SF Symbol itself is drawn, with no effect asked of it.
  const icon = await drawKit("Icon", { name: "check" }, true);
  const symbol = icon.find((n) => n.type === "SymbolView");
  assert.ok(symbol, "the SF Symbol is drawn on the iPhone");
  assert.deepEqual(Object.keys(symbol!.props).filter((k) => /effect|animat/i.test(k)), []);
});

test("C1.1 (design rule 12): the render check sees every animated component of React Native, not only View, Text and ScrollView", async () => {
  const bin = nativeBinary({ present: [] });
  const { Animated } = bin.importPackage("react-native") as { Animated: Record<string, unknown> };
  for (const member of ["View", "Text", "ScrollView", "Image", "FlatList", "SectionList"])
    assert.equal(Animated[member], `Animated.${member}`, member);
  assert.equal(typeof Animated.Value, "function", "Animated.Value is still the value class");
  // A made-up kit component that mounts Animated.Image inside a StaticScope is reported.
  const { StaticScope } = bin.load("components/ui/StaticScope");
  const Moving = () => bin.h(Animated.Image, { source: 0 });
  const tree = await bin.render(bin.h(StaticScope, null, bin.h("View", null, bin.h(Moving))));
  assert.deepEqual(animated(typesOf(tree)), ["Animated.Image"]);
  const list = await bin.render(bin.h(StaticScope, null, bin.h(Animated.FlatList, { data: [] }), bin.h(Animated.SectionList, { sections: [] })));
  assert.deepEqual(animated(typesOf(list)), ["Animated.FlatList", "Animated.SectionList"]);
  bin.close();
});

test("C1.1 (design rule 12): the static press is an immediate opacity, on the one pressable element, and what was drawn stays", async () => {
  const row = await drawKit("Row", { title: "Malignant hyperthermia", onPress: noop, label: "Open malignant hyperthermia" }, true);
  const pressables = row.filter((n) => n.type === "Pressable");
  assert.equal(pressables.length, 1);
  const flat = (style: unknown): Record<string, unknown> => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
  assert.equal(flat(pressables[0].props.style).opacity, 1);
  assert.equal(flat(pressables[0].props.pressedStyle).opacity, 0.75);
  assert.equal(flat(pressables[0].props.pressedStyle).transform, undefined, "no scale");
  // The same role and name as the animated row hands its pressable.
  const moving = (await drawKit("Row", { title: "Malignant hyperthermia", onPress: noop, label: "Open malignant hyperthermia" }, false)).find((n) => n.type === "Pressable")!;
  for (const k of ["accessibilityRole", "accessibilityLabel", "disabled"]) assert.deepEqual(pressables[0].props[k], moving.props[k], k);
  assert.equal(wordsOf(row), wordsOf(await drawKit("Row", { title: "Malignant hyperthermia", onPress: noop, label: "Open malignant hyperthermia" }, false)));
  // A disabled row keeps its dim (U1.6c).
  const off = (await drawKit("Row", { title: "Off", onPress: noop, disabled: true }, true)).find((n) => n.type === "Pressable")!;
  assert.equal(flat(off.props.style).opacity, 0.5);
  // The toast is a plain view, fully there, still announced politely.
  const toast = await drawKit("Toast", { message: "Step ticked.", onUndo: noop }, true);
  assert.equal(toast[0].type, "View");
  assert.equal(toast[0].props.style.opacity, 1);
  assert.equal(toast[0].props.accessibilityLiveRegion, "polite");
  assert.equal(wordsOf(toast), wordsOf(await drawKit("Toast", { message: "Step ticked.", onUndo: noop }, false)));
});

test("C1.1 (design rule 12): the context's default installs no engine; a StaticScope is the only thing that says still", () => {
  const bin = nativeBinary({ present: [] });
  const scope = bin.load("components/ui/StaticScope");
  const read = (above: boolean) => {
    let seen: unknown;
    const Probe = () => ((seen = [scope.useStaticScope(), bin.importPackage("react").useContext(scope.MotionScopeContext)]), null);
    return bin.render(above ? bin.h(scope.StaticScope, null, bin.h(Probe)) : bin.h(Probe)).then(() => seen);
  };
  return Promise.all([read(false), read(true)]).then(([plain, still]) => {
    assert.deepEqual(plain, [false, { engine: null, still: false }]);
    assert.deepEqual(still, [true, { engine: null, still: true }]);
    const text = readFileSync(join(EXPO, "components/ui/StaticScope.tsx"), "utf8");
    assert.deepEqual(asked(join(EXPO, "components/ui/StaticScope.tsx")), ["react"]);
    assert.match(text, /React\.createContext<MotionScope>\(NO_ENGINE\)/);
    // The barrel hands it to every screen, and no crisis route file is edited in this unit (they mount it in C3.1).
    assert.match(readFileSync(join(EXPO, "components/ui/index.tsx"), "utf8"), /export \{ StaticScope, useStaticScope \} from "\.\/StaticScope";/);
  });
});
