/**
 * S-821 (D-07): what Gas lets out of JavaScript when something fails. React Native hands an uncaught error to its native
 * side; there expo-updates writes the text of a fatal one to a file and sends it with the next update check, and iOS puts
 * it in the crash report. A message can quote what was typed (a parse error does), so only the kind of error and where in
 * the code it happened go on: never its message, and never a string that was thrown or logged.
 *
 * services/crashGate.native.ts puts this in place first of all, in Release only. The error itself is not changed: screens,
 * and code that catches it, still read the whole message.
 */
type Reported = Error & { componentStack?: string; type?: string };

/** One word that ends in Error or Exception, or the name React Native's own checks throw under. */
const KIND = /^(?:\w{0,40}(?:Error|Exception)|Invariant Violation)$/;
/** "    at name (address at /path/main.jsbundle:1:234)", as Hermes and React write a place in the code. */
const FRAME = /^\s*at (.{1,200}?) \((address at )?(.{0,400}):(\d{1,9}):(\d{1,9})\)$/;
/** Lines between frames that are no part of a message: a frame without a place, a cut, an empty line. */
const BETWEEN = /^\s*(?:at .*|\.\.\. skipping \d+ frames)?$/;
const NAME = /^[\w$.<>]{1,80}$/;
const FILE = /^[\w.@+-]{1,80}$/;

/** The places in a stack, after `words`. A line that is no place starts the list again, so a message before them is left out. */
function places(stack: unknown, words = ""): string[] {
  if (typeof stack !== "string") return [];
  const at = words ? stack.indexOf(words) : -1;
  let found: string[] = [];
  for (const line of (at < 0 ? stack : stack.slice(at + words.length)).split("\n")) {
    const m = line.length < 700 ? FRAME.exec(line) : null;
    if (m) {
      const file = m[3].slice(m[3].lastIndexOf("/") + 1);
      found.push(`    at ${NAME.test(m[1]) ? m[1] : "anonymous"} (${m[2] ?? ""}${FILE.test(file) ? file : "code"}:${m[4]}:${m[5]})`);
    } else if (!BETWEEN.test(line)) found = [];
  }
  return found.slice(0, 50);
}

/** The kind of error and where it happened, as an error React Native can report. Never throws. Of its own result it makes the same. */
export function withoutWords(thrown: unknown): Error {
  const safe = new Error("no place known") as Reported;
  let kind = "Error";
  let stack: string[] = [];
  try {
    const e = thrown as Partial<Reported> | null | undefined;
    if (e !== null && typeof e === "object") {
      const { name, message } = e;
      if (typeof name === "string" && KIND.test(name)) kind = name;
      stack = places(e.stack, typeof message === "string" ? message : "");
      const parts = places(e.componentStack);
      if (parts.length) safe.componentStack = `\n${parts.join("\n")}`;
      // React Native leaves an error of this type out of its reports.
      if (e.type === "warn") safe.type = "warn";
    } else safe.message = `not an Error but ${e === null ? "null" : typeof e}`;
    // The update check sends the message alone, so it names the first places itself.
    if (stack.length) safe.message = stack.slice(0, 3).map((p) => p.trim()).join(", ");
  } catch {
    // An object that throws when it is read: what is known so far goes on.
  }
  safe.name = kind;
  safe.stack = [`${kind}: ${safe.message}`, ...stack].join("\n");
  return safe;
}

type Handler = (error: unknown, isFatal?: boolean) => void;
type Log = (...args: unknown[]) => void;
export type Ways = {
  /** The global handler: timers, promises' callbacks, native events, a file that fails to load. */
  errorUtils?: { getGlobalHandler(): Handler; setGlobalHandler(handler: Handler): void };
  /** React Native's reporter, which React calls itself for an error in a render or an effect. */
  reporter?: { handleException?: Handler };
  /** What is logged as an error is reported too, and stays in the phone's log. */
  console?: { error: Log; warn: Log };
};

/** Every way an error's words leave JavaScript gets the error without them. Each still ends where it did, so a crash is a crash. */
export function withholdWords({ errorUtils, reporter, console }: Ways): void {
  const handler = errorUtils?.getGlobalHandler();
  if (errorUtils && handler) errorUtils.setGlobalHandler((e, isFatal) => handler(withoutWords(e), isFatal));
  const report = reporter?.handleException;
  if (reporter && report) reporter.handleException = (e, isFatal) => report.call(reporter, withoutWords(e), isFatal);
  if (!console) return;
  for (const level of ["error", "warn"] as const) {
    const log = console[level];
    console[level] = (...args) => log.apply(console, args.map((a) => (a instanceof Error ? withoutWords(a) : `(${typeof a} left out)`)));
  }
}
