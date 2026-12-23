/**
 * U4.8 (S-092, D-108): a weight, height, age or sex typed in one calculator, offered in another with the same field.
 *
 * ops/standards/PRIVACY-SECURITY.md §1, "carry the patient across tools": opt-in (Preferences "Offer these values in
 * other tools", D-108; off unless set), timestamped, local-only, cleared on demand. So the values live here, in memory only:
 * never AsyncStorage, SecureStore, the workspace, a case's notes, a log or a request, and gone when the app quits.
 * Cleared by a tool's Reset inputs, by Clear shared values, when the app lock engages (clearWhenLocked), when Gas comes
 * back after being away for the lock's timeout or longer, whether or not the lock is on or the phone can lock
 * (clearWhenAway, fix a), whenever the preference is not "on" (clearWhenOff), and when the phone's data is erased
 * (services/account.ts). Nothing is filled unasked: a receiving tool shows each
 * value as a chip with the time it was typed (and its day, when not today: fix b), and a tap fills that one field.
 *
 * D-07: numbers and the sex choice only. An age of 90 or more is never kept or offered (HIPAA counts ages over 89 as
 * an identifier). A tool with a confirm step (lidocaine) neither gives nor takes a value: its confirm path stays as it
 * is. The crisis page and the v1.0.0 screens never import this file (tests/shared-values.test.ts).
 *
 * A slot in memory only. It imports three small files that import nothing themselves (the lock's away rule, the day in
 * words and the weight-basis rule), never a store. The tool shapes below are the parts of content/tools.ts
 * ToolDefinition this file reads.
 */
import { DEFAULT_LOCK, lockedOnReturn, type LockSetting } from "./appLock";
import { OTHER_WEIGHT } from "./weightBasis";
import { dayTitleIn } from "../utils/dayTitle";

export type SharedKind = "weight" | "height" | "age" | "sex";

export type SharedValue = {
  /** As typed (a number), or for sex "male" or "female" (lower case; each tool fills its own option string). */
  value: string;
  /** "kg", "cm", "years"; "" for sex. */
  unit: string;
  /** When it was typed (ms since the epoch). */
  at: number;
};

type FieldLike = { id: string; label: string; unit: string; min: number; max: number; zero?: boolean };
type ChoiceLike = { id: string; values: readonly string[]; initial?: string };
export type ToolLike = {
  id: string;
  confirm?: string;
  fields: readonly FieldLike[];
  choices?: readonly ChoiceLike[];
};

/** The unit a numeric kind is kept in; a field with the same id in another unit is a different quantity. */
const KIND_UNIT: Record<Exclude<SharedKind, "sex">, string> = { weight: "kg", height: "cm", age: "years" };

/** D-07: an age at or above this is never kept or offered as an exact value. */
export const AGE_NEVER_OFFERED = 90;

const SEXES = ["male", "female"];
const NUMBER = /^\d+(\.\d+)?$/;

/**
 * The kind a tool's field or choice holds, or null when it is not shared (or the tool has a confirm step). A weight
 * field that asks for another basis (crcl's "Lean body weight") holds another quantity: the case pre-fill's rule
 * (content/weightBasis.ts OTHER_WEIGHT), so one fact has one rule.
 */
export function kindOf(tool: ToolLike, id: string): SharedKind | null {
  if (tool.confirm) return null;
  if (id === "weight" || id === "height" || id === "age") {
    const f = tool.fields.find((x) => x.id === id);
    if (!f || f.unit !== KIND_UNIT[id]) return null;
    return id === "weight" && OTHER_WEIGHT.test(f.label) ? null : id;
  }
  if (id === "sex") {
    const c = tool.choices?.find((x) => x.id === "sex");
    const own = c?.values.map((v) => v.toLowerCase()).sort() ?? [];
    return own.length === 2 && own[0] === "female" && own[1] === "male" ? "sex" : null;
  }
  return null;
}

/** A number the field takes: the calculators' own rule (utils/calculations.ts numberInput), restated without an import. ".5" and "70.", which they also take, are not kept. */
const fits = (f: FieldLike, text: string) => {
  if (!NUMBER.test(text)) return false;
  const n = Number(text);
  return Number.isFinite(n) && n >= f.min && n <= f.max && (f.zero || n !== 0);
};

let entries: Readonly<Partial<Record<SharedKind, SharedValue>>> = {};
/** Which field gave each kept value ("tool:field"), so that field's own later edits can take it back (fix: backspace). */
let sources: Partial<Record<SharedKind, string>> = {};
/** How many times the values were cleared (S-225): a field left after a clear gives nothing back. */
let clears = 0;
const listeners = new Set<() => void>();
const set = (next: Partial<Record<SharedKind, SharedValue>>) => {
  entries = next;
  listeners.forEach((f) => f());
};
/** Forget one kind (and the field that gave it). */
const drop = (kind: SharedKind) => {
  if (!entries[kind]) return;
  const { [kind]: _gone, ...rest } = entries;
  delete sources[kind];
  set(rest);
};

/** For useSyncExternalStore: a new object on every change, the same one between changes. */
export const snapshot = () => entries;
export const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

/**
 * The resident typed or chose `text` in `tool`'s field or choice `id`: keep it when it is a shared kind and a valid
 * value for that field. `before` is what the field held just before this keystroke; leave it out to commit what the
 * field holds (on blur or the Done key: shareLeft).
 *
 * Only a value the resident entered is kept, never a fragment of one they are deleting (fix: backspace). Any keystroke
 * that does not extend what the field held, or the kept value it gave, counts as a deletion: backspace from the end
 * ("73.4" to "73" or "7"), a deletion from the middle ("73.4" to "7.4") or a selection typed over. When the field that
 * gave the kept value is emptied, left holding a partial or out-of-range number, or changed by a deletion, that value is
 * forgotten; what the field holds when it is left (blur, Done) is kept again if it is valid. An edit of any other field that is not a valid value leaves the kept value as it was. An
 * age of 90 or more is not kept and drops an earlier age (it is the newer one). The same value typed or chosen again
 * takes the new time (S-225).
 */
export function share(tool: ToolLike, id: string, text: string, now: number = Date.now(), before?: string): void {
  const kind = kindOf(tool, id);
  if (!kind) return;
  const from = `${tool.id}:${id}`;
  const typed = text.trim();
  const keep = (value: string, unit: string) => {
    sources[kind] = from;
    set({ ...entries, [kind]: { value, unit, at: now } });
  };
  if (kind === "sex") {
    const v = typed.toLowerCase();
    if (SEXES.includes(v)) keep(v, "");
    return;
  }
  const f = tool.fields.find((x) => x.id === id);
  const kept = entries[kind];
  const extending = (base: string) => typed.startsWith(base.trim());
  const deleting =
    before !== undefined && (!extending(before) || (sources[kind] === from && !!kept && !extending(kept.value)));
  if (!f || deleting || !fits(f, typed)) {
    if (sources[kind] === from) drop(kind);
    return;
  }
  if (kind === "age" && Number(typed) >= AGE_NEVER_OFFERED) {
    drop("age");
    return;
  }
  keep(typed, f.unit);
}

/** A field's last keystroke: when it was, and how many clears there had been. */
export type Typed = { at: number; clears: number };
export const typedNow = (now: number = Date.now()): Typed => ({ at: now, clears });

/**
 * S-225: the resident left a field typed in (blur, the Done key): keep what it holds, as of its last keystroke, never
 * as of now. Nothing is kept when the values were cleared since then (Clear, Reset, the lock, away, the setting off).
 */
export function shareLeft(tool: ToolLike, id: string, text: string, typed: Typed): void {
  if (typed.clears === clears) share(tool, id, text, typed.at);
}

export type Offer = {
  /**
   * The chip's words and spoken name: "70 kg · entered 2:14 PM" ("entered yesterday 2:14 PM", "entered Sat 19 Dec,
   * 2:14 PM" for an earlier day: fix b). The number and its unit, the unit (or a worded value) and the "·", and the time
   * and AM or PM are joined by a no-break space (NBSP), so none of those pairs splits across lines at the largest text
   * sizes and no line starts with an orphan "·".
   */
  label: string;
  /** What a tap puts in the field: the number, or the receiving tool's own option string. */
  fill: string;
  /** The label in its three runs, for the chip's type: the value ("70", "Female"), the unit ("kg", "" for sex), "entered 2:14 PM". */
  value: string;
  unit: string;
  when: string;
};

/** The no-break space between a number and its unit, and between a time and AM or PM. */
export const NBSP = "\u00A0";

/**
 * What `tool`'s field or choice `id` may be offered, given what it holds now (`current`), or null: not a shared kind,
 * nothing kept, out of the receiving field's range, an age of 90 or more, or the field already holds that value. `now`
 * is the clock the chip names the day by (fix b).
 */
export function offerFor(tool: ToolLike, id: string, current = "", now: number = Date.now()): Offer | null {
  const kind = kindOf(tool, id);
  const kept = kind ? entries[kind] : undefined;
  if (!kind || !kept) return null;
  const when = `entered ${whenWords(kept.at, now)}`;
  if (kind === "sex") {
    const option = tool.choices
      ?.find((c) => c.id === "sex")
      ?.values.find((v) => v.toLowerCase() === kept.value);
    if (!option || current.trim().toLowerCase() === kept.value) return null;
    const shown = `${option.charAt(0).toUpperCase()}${option.slice(1)}`;
    return { label: `${shown}${NBSP}· ${when}`, fill: option, value: shown, unit: "", when };
  }
  const f = tool.fields.find((x) => x.id === id);
  if (!f || f.unit !== kept.unit || !fits(f, kept.value)) return null;
  if (kind === "age" && Number(kept.value) >= AGE_NEVER_OFFERED) return null;
  const held = current.trim();
  if (NUMBER.test(held) && Number(held) === Number(kept.value)) return null;
  return { label: `${kept.value}${NBSP}${f.unit}${NBSP}· ${when}`, fill: kept.value, value: kept.value, unit: f.unit, when };
}

/**
 * U4.8 fix (hierarchy): the id of the first field or choice offered a chip, in ToolPanel's drawing order (choices, then
 * fields), or null. That row ends with the one "Clear shared values" link (features/SharedValueChips.tsx).
 */
export function firstOffered(on: boolean, tool: ToolLike, values: Readonly<Record<string, string>>): string | null {
  if (!on) return null;
  const rows = [
    ...(tool.choices ?? []).map((c) => [c.id, values[c.id] ?? c.initial ?? ""] as const),
    ...tool.fields.map((f) => [f.id, values[f.id] ?? ""] as const),
  ];
  return rows.find(([id, current]) => offerFor(tool, id, current))?.[0] ?? null;
}

/** S-098: the id of the tool the kept value was typed in, or undefined. */
export const sharedFrom = (kind: SharedKind) => sources[kind]?.split(":")[0];

/** True when any value is kept. */
export const hasShared = () => Object.keys(entries).length > 0;

/**
 * Forget every kept value (Reset inputs, Clear shared values, the preference not on, the lock, away too long, the phone
 * erased). It counts even when nothing is kept, since a field still focused may hold an old value (shareLeft).
 */
export function clearShared(): void {
  clears++;
  sources = {};
  if (hasShared()) set({});
}

/** The parts of services/lockSession.ts LockSession this file reads. */
export type LockLike = { subscribe(f: () => void): () => void; snapshot(): { locked: boolean } };

/** Forget every kept value whenever the app lock is engaged (features/AppLock.tsx, once, at load). */
export function clearWhenLocked(session: LockLike): () => void {
  const check = () => {
    if (session.snapshot().locked) clearShared();
  };
  check();
  return session.subscribe(check);
}

/** The parts of services/data.ts preferencesStore this file reads. */
export type SettingLike = { subscribe(f: () => void): () => void; snapshot(): { data: { shareToolValues?: "off" | "on" } } };

/**
 * S-226: forget every kept value whenever the setting is not "on" (turned off, reset, restored or erased), with or
 * without a calculator open (features/AppLock.tsx, once, at load).
 */
export function clearWhenOff(setting: SettingLike): () => void {
  const check = () => {
    if (setting.snapshot().data.shareToolValues !== "on") clearShared();
  };
  check();
  return setting.subscribe(check);
}

/** The parts of React Native's AppState this file reads (the web's react-native-web AppState has no subscription). */
export type AppStateLike = {
  addEventListener(type: "change", f: (status: string) => void): { remove(): void } | undefined;
};

/**
 * U4.8 fix (a): forget every kept value when Gas comes back to the front after being in the background for at least
 * the lock's timeout, whether or not the lock is on and whether or not the phone can lock. The away rule is the lock's
 * own (services/lockSession.ts: the time of the first "background" since Gas was last in front, then
 * content/appLock.ts lockedOnReturn on "active"), read as if the lock were on and able: a clock that went backwards
 * counts as away. The timeout is the lock setting's, or the default (5 minutes) when there is none. Face ID's sheet
 * sends only "inactive", so it never clears. features/AppLock.tsx calls this once, at load, on every platform.
 */
export function clearWhenAway(
  appState: AppStateLike,
  setting: () => Pick<LockSetting, "timeoutMinutes"> | undefined,
  // Read at each event (not Date.now captured at load), so a changed clock is the one read.
  clock: () => number = () => Date.now(),
): () => void {
  let leftAt: number | null = null;
  const sub = appState.addEventListener("change", (status) => {
    if (status !== "active") {
      if (status === "background" && leftAt === null) leftAt = clock();
      return;
    }
    const timeoutMinutes = setting()?.timeoutMinutes ?? DEFAULT_LOCK.timeoutMinutes;
    if (leftAt !== null && lockedOnReturn({ enabled: true, timeoutMinutes }, true, leftAt, clock())) clearShared();
    leftAt = null;
  });
  return () => sub?.remove();
}

/** A local day as YYYY-MM-DD, for utils/dayTitle.ts. */
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * U4.8 fix (b): when a kept value was typed, as its chip says it, read against `now`: "2:14 PM" the same day,
 * "yesterday 2:14 PM" the day before, otherwise the day in words as Today writes it, then the time: "Sat 19 Dec,
 * 2:14 PM" (utils/dayTitle.ts dayTitleIn: the year only outside this one). Local time.
 */
export function whenWords(at: number, now: number = Date.now()): string {
  const then = new Date(at);
  const today = new Date(now);
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const day = dayKey(then);
  if (day === dayKey(today)) return timeWords(at);
  if (day === dayKey(yesterday)) return `yesterday ${timeWords(at)}`;
  return `${dayTitleIn(day, dayKey(today))}, ${timeWords(at)}`;
}

/**
 * "2:14 PM": the clock rule of utils/dayTitle.ts stampTitle (h:mm, 12-hour, AM or PM), in local time, with a no-break
 * space before AM or PM so the time never wraps between them.
 */
export function timeWords(ms: number): string {
  const d = new Date(ms);
  const hour = d.getHours() % 12 || 12;
  return `${hour}:${String(d.getMinutes()).padStart(2, "0")}${NBSP}${d.getHours() < 12 ? "AM" : "PM"}`;
}
