/**
 * React Native's own error code as it is installed, run in Node as a Release runs it (S-821): the global handler, the
 * reporter, React's error callbacks and the console, with a stand-in for the native side that keeps what it is handed.
 * Each file is compiled by React Native's own preset, so a new version of it is what the test reads.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { transformSync } from "@babel/core";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";

const root = join(__dirname, "../..");
const native = createRequire(join(root, "node_modules/react-native/package.json"));
const compiled = new Map<string, string>();
const compile = (file: string) => {
  if (!compiled.has(file))
    compiled.set(
      file,
      transformSync(readFileSync(file, "utf8"), {
        filename: file,
        babelrc: false,
        configFile: false,
        presets: [[require.resolve("@react-native/babel-preset", { paths: [root, join(root, "node_modules/babel-preset-expo")] }), { disableDeepImportWarnings: true }]],
      })!.code!,
    );
  return compiled.get(file)!;
};

export type Told = { isFatal: boolean; message: string; [more: string]: unknown };

/** `dev`: a development bundle. `loading`: the bundle has not run to its end, so native code reads the error itself. */
export function phone({ dev = false, loading = false }: { dev?: boolean; loading?: boolean } = {}) {
  /** What the native reporter was handed: a fatal one's message is what expo-updates writes down and sends. */
  const told: Told[] = [];
  /** What the phone's log was handed. */
  const logged: string[] = [];
  const line = (args: unknown[]) => void logged.push(args.map((a) => (a instanceof Error ? `${a.stack}\n${a.message}` : String(a))).join(" "));
  const console: Record<string, any> = { error: (...a: unknown[]) => line(a), warn: (...a: unknown[]) => line(a), log: (...a: unknown[]) => line(a) };
  const world: Record<string, any> = {
    // JsErrorHandler.cpp, handleErrorWithCppPipeline: it logs the message, then reports message, stack and componentStack.
    RN$handleException: (e: any, isFatal: boolean, log: boolean) => {
      if (!loading) return false;
      const error: Error & { componentStack?: string } = e instanceof Error ? e : new Error(String(e));
      const message = `${error.name}: ${error.message}${error.componentStack ?? ""}`;
      if (log) console.error(message);
      told.push({ isFatal, message, stack: error.stack });
      return true;
    },
  };
  const files = new Map<string, { exports: any }>();
  const given: Record<string, unknown> = {
    NativeExceptionsManager: { __esModule: true, default: { reportException: (data: Told) => void told.push(JSON.parse(JSON.stringify(data))) } },
    LogBox: { __esModule: true, default: { addException: (e: Told) => void told.push(e), addConsoleLog() {} } },
  };
  const load = (file: string): any => {
    const had = files.get(file);
    if (had) return had.exports;
    const module = { exports: {} as any };
    files.set(file, module);
    const here = createRequire(file);
    const ask = (name: string) => {
      const own = given[name.split("/").pop()!];
      if (own) return own;
      const at = name.startsWith("react-native/") ? native.resolve(`./${name.slice("react-native/".length)}`) : here.resolve(name);
      return /node_modules\/(?:react-native|@expo\/metro-runtime)\/|\/services\/crash/.test(at) ? load(at) : here(name);
    };
    new Function("module", "exports", "require", "global", "globalThis", "console", "__DEV__", compile(file))(module, module.exports, ask, world, world, console, dev);
    return module.exports;
  };
  world.console = console;
  const rn = (path: string) => load(join(dirname(native.resolve("./package.json")), path));
  load(join(root, "node_modules/@react-native/js-polyfills/error-guard.js"));
  rn("Libraries/Core/setUpErrorHandling.js");
  return { told, logged, world, console, rn, load: (path: string) => load(join(root, path)) };
}
