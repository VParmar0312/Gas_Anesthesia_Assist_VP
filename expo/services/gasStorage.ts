/**
 * ADR-007 §7.2 (S-347): the one storage object every store uses in place of AsyncStorage. Each call of a launch first
 * waits until the marker is read and an erase that was cut short has ended; a write also waits for the case load. The
 * case records are never read or written through it (§7).
 */
import { MARKER, parseText, recordNumber } from "../content/storedCase";
import { NOT_SAVED, type KeyValue, type Read } from "./store";

type ReadErrors = readonly (Error | null)[] | null;
export interface RawStorage extends KeyValue {
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
  multiGet(keys: readonly string[], done?: (errors?: ReadErrors) => void): Promise<readonly (readonly [string, string | null])[]>;
  multiSet(pairs: [string, string][]): Promise<void>;
  multiRemove(keys: string[]): Promise<void>;
  clear(): Promise<void>;
}

export class GasStorage implements Omit<RawStorage, "clear"> {
  /** `running`: an erase is under way. `erasing`: one was cut short. `many`: Gas writes nothing (§6.2, §7). */
  lock: "open" | "running" | "erasing" | "many" = "open";
  /** Set by the case records. Every write waits for the load, which uses `inner`, so it never waits for itself. */
  caseLoad: () => Promise<void> = async () => {};
  loaded = true;
  /** Set once by app/_layout.tsx: finishes an erase that was cut short, and opens the lock. */
  finishErase: () => Promise<void> = async () => {
    throw new Error(NOT_SAVED);
  };
  /**
   * S-962: set once by app/_layout.tsx: keeps the file of one key out of the phone's own backups (services/gasSystem.ts);
   * false where it cannot. The case records then know a phone that was set up from such a backup.
   */
  leaveOut?: (key: string) => boolean;
  private known?: Promise<void>;
  private finishing?: Promise<void>;
  constructor(readonly inner: RawStorage) {}

  /** The launch check. It resolves when the erase was refused; it rejects when the marker cannot be read, and the next call tries again. */
  ready = (): Promise<void> =>
    (this.known ??= (async () => {
      if (parseText(await this.inner.getItem(MARKER))?.state !== "erasing" || this.lock !== "open") return;
      this.lock = "erasing";
      await this.finish().catch(() => {});
    })().catch((e) => {
      this.known = undefined;
      throw e;
    }));
  /** Calls that come together share one run. */
  private finish = () => (this.finishing ??= this.finishErase().finally(() => (this.finishing = undefined)));
  private async read<R>(keys: readonly string[], none: R, call: () => Promise<R>): Promise<R> {
    noCaseKey(keys);
    await this.ready();
    return this.lock === "running" || this.lock === "erasing" ? none : call();
  }
  private async write(keys: readonly string[], call: () => Promise<void>): Promise<void> {
    noCaseKey(keys);
    await this.ready();
    await this.caseLoad();
    if (this.lock === "erasing") await this.finish().catch(() => {});
    // The lock is looked at in the same turn as the storage call.
    if (this.lock !== "open") throw new Error(NOT_SAVED);
    return call();
  }
  /** Ends when a write may go ahead, else rejects: the case records ask before each of theirs. */
  mayWrite = () => this.write([], async () => {});
  getItem = (key: string) => this.read([key], null, () => this.inner.getItem(key));
  multiGet: RawStorage["multiGet"] = (keys, done) =>
    this.read(keys, keys.map((k) => [k, null] as const), () => this.inner.multiGet(keys, done));
  getAllKeys = () => this.read([], [], () => this.inner.getAllKeys());
  setItem = (key: string, value: string) => this.write([key], () => this.inner.setItem(key, value));
  removeItem = (key: string) => this.write([key], () => this.inner.removeItem(key));
  multiSet = (pairs: [string, string][]) => this.write(pairs.map(([k]) => k), () => this.inner.multiSet(pairs));
  multiRemove = (keys: string[]) => this.write(keys, () => this.inner.multiRemove(keys));

  private held = new Map<string, string>();
  private listeners = new Set<() => void>();
  private late = false;
  /** True while crisis steps are shown and not on the phone: a late save was refused, or Gas may not write (`many`). */
  notSaved = () => this.late;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private say(late: boolean) {
    if (late === this.late) return;
    this.late = late;
    this.listeners.forEach((f) => f());
  }
  /**
   * For the crisis steps, which never wait for the case records: while those load, or keep Gas from writing (`many`), a
   * change is kept in memory and shown at once. saveHeld saves it when the load ends or the lock opens; refused, it is
   * said on the crisis page (`notSaved`) and saved with the next change.
   */
  readonly atOnce: KeyValue = {
    getItem: async (key) => this.held.get(key) ?? this.getItem(key),
    setItem: async (key, value) => {
      if (this.loaded && this.lock !== "many") {
        await this.setItem(key, value);
        this.held.delete(key);
        return this.say(this.held.size > 0);
      }
      this.held.set(key, value);
      if (this.lock === "many") this.say(true);
    },
    getAllKeys: () => this.getAllKeys(),
    multiRemove: (keys) => this.multiRemove(keys),
  };
  saveHeld = async () => {
    const pairs = [...this.held];
    if (!pairs.length) return;
    await this.multiSet(pairs).then(
      () => pairs.forEach(([key, value]) => this.held.get(key) === value && this.held.delete(key)),
      () => {},
    );
    this.say(this.held.size > 0);
  };
  /** Erase: what is only in memory goes too. */
  dropHeld = () => {
    this.held.clear();
    this.say(false);
  };
}

function noCaseKey(keys: readonly string[]) {
  if (keys.some(recordNumber)) throw new Error("A case record is not read or written here.");
}

/**
 * Many keys, in groups. When a group is refused, the keys its error names gave a read error and are not asked again (a
 * second read would say there is nothing); the others are read one by one, with multiGet, because getItem shows an empty
 * text as none.
 */
export async function readMany(raw: Pick<RawStorage, "multiGet">, keys: readonly string[], group = 250): Promise<Map<string, Read>> {
  const out = new Map<string, Read>();
  for (let i = 0; i < keys.length; i += group) {
    const some = keys.slice(i, i + group);
    let errors: { key?: string; message?: string }[] = [];
    try {
      const got = await raw.multiGet(some, (e) => {
        errors = (Array.isArray(e) ? e : [e]).filter(Boolean);
      });
      for (const [k, text] of got) out.set(k, { text: text ?? null });
    } catch (e) {
      const error = e instanceof Error ? e.message : "Storage unavailable";
      if (some.length === 1) {
        out.set(some[0], { error });
        continue;
      }
      const failed = new Map(errors.map((x) => [x.key, x.message ?? error]));
      for (const k of some)
        if (failed.has(k)) out.set(k, { error: failed.get(k)! });
        else out.set(k, (await readMany(raw, [k])).get(k)!);
    }
  }
  return out;
}
