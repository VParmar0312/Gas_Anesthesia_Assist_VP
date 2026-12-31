import { NOT_COPIED, OLDER_UNREAD } from "../content/storeHealth";
import { RecoveryCopies, readsAs } from "./recoveryCopies";
export { RECOVERY_COPIES } from "./recoveryCopies";
export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  /** S-256: both are needed to remove old recovery copies; a storage without them keeps every copy. */
  getAllKeys?(): Promise<readonly string[]>;
  multiRemove?(keys: string[]): Promise<void>;
}
/**
 * `error`: the saved data could not be read or recovered (the store blocks writes until recovery). `writeError`
 * (Y-07b): the last change was not saved; the data shown is what was saved before, and the next change is tried
 * normally. Kept apart so a full disk is not reported as unreadable data.
 */
export type Snapshot<T> = {
  data: T;
  loaded: boolean;
  error: string | null;
  /** S-797: with an `error` that only says why a recovery was refused: the data reads (asRead). */
  sound?: true;
  writeError?: string | null;
};
/** Y-07b: what a resident reads when the phone refused a write (full disk, storage unavailable). */
export const NOT_SAVED =
  "This phone did not save the change. What was saved before is kept; try again, and if it keeps failing, free some storage on the phone.";
/** ADR-007 §2.1: what screens and helpers use; a Store, or one list of the case records (services/caseRecords.ts). */
export interface StoreView<T> {
  readonly key: string;
  recoveries: number;
  /** S-490: data of an older version is not yet copied here: it is shown, or with an `error` could not be read. A reset would hide it for good, so none is offered. */
  readonly notCopied?: boolean;
  /** S-728: the saved data was read or replaced: an `error` is then why a recovery was refused, not that it is unreadable. */
  readonly sound?: boolean;
  snapshot(): Snapshot<T>;
  subscribe(listener: () => void): () => void;
  load(): Promise<void>;
  update(change: (current: T) => T): Promise<void>;
  raw(): Promise<string | null>;
  previousRaw(): Promise<string | null>;
  reads(text: string): boolean;
  /** Replaces the data and keeps a recovery copy. A function gets the data as the last change left it. */
  recoverWith(next: T | ((current: T) => T)): Promise<void>;
  startFresh(): Promise<void>;
  recoverPrevious(): Promise<void>;
  /** Erase only: once a write or a load under way has ended, empties the list in memory and writes nothing. */
  forget(): Promise<void>;
}
/**
 * S-797: a store as the app reads it: with an `error` only when its data could not be read. On sound data the store keeps
 * one to say why a recovery was refused, which is no reason to leave its data out, to stop a count or to refuse a restore.
 */
export function asRead<T>(store: Pick<StoreView<T>, "snapshot">): Snapshot<T> {
  const now = store.snapshot();
  if (!now.error || !now.sound) return now;
  // The same object for the same state: a screen draws again for a new one.
  const read = quiet.get(now) ?? { ...now, error: null };
  quiet.set(now, read);
  return read as Snapshot<T>;
}
const quiet = new WeakMap<object, object>();
/** ADR-007 §1: iOS keeps a text of this many characters or fewer in its manifest, a longer one in a file of its own. */
export const IN_MANIFEST = 1024;
/** What a read gave: a text, nothing, or an error. */
export type Read = { text: string | null } | { error: string };
/** One serialized writer per key. Never replaces invalid raw data automatically. */
export class Store<T> implements StoreView<T> {
  private current: Snapshot<T>;
  private listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private loading?: Promise<void>;
  /** The saved data was read or replaced. A recovery that failed can leave an `error` on data that is sound. */
  valid = false;
  notCopied = false;
  get sound() {
    return this.valid;
  }
  private copies: RecoveryCopies<T>;
  /**
   * S-181 (review fix): how many times the data was replaced by a recovery (startFresh, a reset, the C-08 erase, or
   * recoverPrevious), so a draft typed before one is never saved over it (content/onboarding.ts homeDraftsToSave).
   */
  recoveries = 0;
  constructor(
    private kv: KeyValue,
    readonly key: string,
    private initial: T,
    private validate: (value: unknown) => value is T,
    private migrate?: () => Promise<T>,
    /** S-256: top-level fields the starting value fills anew at each launch (a time, an id), so not saved work. */
    private launchFields: readonly (keyof T & string)[] = [],
  ) {
    this.current = { data: initial, loaded: false, error: null };
    this.copies = new RecoveryCopies(kv, key, initial, validate, launchFields);
  }
  snapshot = () => this.current;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private publish(data: T, error: string | null = null) {
    this.current = { data, error, loaded: true, writeError: null };
    if (error && this.valid) this.current.sound = true;
    this.listeners.forEach((f) => f());
  }
  /** Y-07b: a refused change leaves the data and its read state as they were and records why it was not saved. Null: nothing to say. */
  refuse(message: string | null) {
    if (this.current.writeError === message) return;
    this.current = { ...this.current, writeError: message };
    this.listeners.forEach((f) => f());
  }
  /** Y-07b: the device's own write errors ("QuotaExceededError", "disk full") become one plain sentence. */
  private async write(key: string, value: string) {
    try {
      await this.kv.setItem(key, value);
    } catch {
      throw new Error(NOT_SAVED);
    }
  }
  load = () => this.loadWith(() => this.kv.getItem(this.key));
  /** ADR-007 §6.1: the move has read this key already, and a second read could show a lost file as an empty store. */
  loadFrom = (read: Read) =>
    this.loadWith(async () => {
      if ("error" in read) throw new Error(read.error);
      return read.text;
    });
  private loadWith = (read: () => Promise<string | null>) =>
    (this.loading ??= (async () => {
      try {
        const raw = await read();
        if (raw === null) {
          // Until its copy is saved: also when the older data could not be read.
          this.notCopied = !!this.migrate;
          const data = this.migrate ? await this.migrate() : this.initial;
          if (!this.validate(data))
            throw new Error(
              "Legacy data needs manual recovery. Original data has been preserved.",
            );
          // Refused, it was still read: it is shown, and copied by the next change or launch.
          if (this.migrate)
            await this.replace(this.text(data, null), null).catch(() => {
              this.notCopied = JSON.stringify(data) !== JSON.stringify(this.initial);
            });
          this.valid = true;
          this.publish(data);
          if (this.notCopied) this.refuse(NOT_COPIED);
        } else {
          const parsed = JSON.parse(raw);
          if (parsed.version !== 1 || !this.validate(parsed.data))
            throw new Error(
              "Unsupported or damaged data. Export the raw backup before recovery.",
            );
          this.valid = true;
          this.publish(parsed.data);
        }
      } catch (error) {
        this.publish(
          this.initial,
          error instanceof Error ? error.message : "Storage unavailable",
        );
      }
    })());
  /**
   * A text to save over `held`, what is saved now. One in a file of its own stays there, made up with spaces, for iOS
   * deletes the file of a text that gets short before it saves the text.
   */
  private over = (text: string, held: string | null) =>
    text.padEnd(held !== null && held.length > IN_MANIFEST ? IN_MANIFEST + 1 : 0);
  private text = (data: T, held: string | null) => this.over(JSON.stringify({ version: 1, data }), held);
  /**
   * S-597: saves `text` over `held`. Refused, `held` is put back: iOS keeps a refused short text in memory and would save
   * it with the next key, after "not saved" was said (ADR-007 §1). In the writer queue, so no later change is undone.
   */
  private async replace(text: string, held: string | null) {
    try {
      await this.kv.setItem(this.key, text);
      this.notCopied = false;
    } catch (error) {
      try {
        if (held === null) await this.kv.multiRemove?.([this.key]);
        else await this.kv.setItem(this.key, held);
      } catch {
        // Refused as well, but what iOS has in memory is now the old text.
      }
      throw error;
    }
  }
  /** After a refused write: the data on screen once more, with no previous copy. */
  rewrite = (): Promise<void> => {
    const run = this.queue.then(async () =>
      this.write(this.key, this.text(this.current.data, await this.kv.getItem(this.key))),
    );
    this.queue = run.catch(() => {});
    return run;
  };
  update = (change: (current: T) => T): Promise<void> =>
    this.updateAfter(change);
  /** Wait inside this key's writer queue. A dependent write must never wait on this same key. */
  updateAfter = (change: (current: T) => T | Promise<T>): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.load();
      if (!this.valid)
        throw new Error(this.notCopied ? OLDER_UNREAD : "Storage is unavailable. Recover it before saving.");
      const next = await change(this.current.data);
      if (!this.validate(next))
        throw new Error("Invalid data; nothing was saved.");
      const previous = await this.kv.getItem(this.key);
      if (previous !== null) await this.write(`${this.key}:previous`, previous);
      await this.replace(this.text(next, previous), previous).catch(() => {
        throw new Error(NOT_SAVED);
      });
      this.publish(next);
    });
    this.queue = run.catch((error) =>
      this.refuse(
        error instanceof Error ? error.message : NOT_SAVED,
      ),
    );
    return run;
  };
  reads = (raw: string): boolean => readsAs(raw, this.validate);
  /** Explicit recovery only: preserve the current raw payload even when it is invalid. */
  recoverWith = (to: T | ((current: T) => T)): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.load();
      const next = typeof to === "function" ? (to as (current: T) => T)(this.current.data) : to;
      if (!this.validate(next)) throw new Error("Replacement data is invalid.");
      const raw = await this.kv.getItem(this.key);
      const copies = raw !== null ? await this.copies.keep(raw) : [];
      const written = this.text(next, raw);
      await this.replace(written, raw);
      this.valid = true;
      this.recoveries++;
      this.publish(next);
      await this.copies.removeOld(copies, raw, () => this.holds(written));
    });
    this.queue = run.catch((error) =>
      this.publish(
        this.current.data,
        error instanceof Error ? error.message : "Recovery failed",
      ),
    );
    return run;
  };
  private holds = async (written: string) =>
    (await this.kv.getItem(this.key)) === written;
  startFresh = async () => {
    // S-490: known once it has loaded, which can be after a Reset button was drawn. Erase uses `forget`.
    await this.load();
    if (this.notCopied) throw new Error(this.valid ? NOT_COPIED : OLDER_UNREAD);
    await this.recoverWith(this.initial);
  };
  raw = () => this.kv.getItem(this.key);
  previousRaw = () => this.kv.getItem(`${this.key}:previous`);
  recoverPrevious = (): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.load();
      const raw = await this.kv.getItem(`${this.key}:previous`);
      if (!raw) throw new Error("No previous backup is available.");
      if (!this.reads(raw)) throw new Error("Backup is invalid.");
      const parsed = JSON.parse(raw);
      const damaged = await this.kv.getItem(this.key);
      const copies = damaged ? await this.copies.keep(damaged) : [];
      const written = this.over(raw, damaged);
      await this.replace(written, damaged);
      this.valid = true;
      this.recoveries++;
      this.publish(parsed.data);
      await this.copies.removeOld(copies, damaged, () => this.holds(written));
    });
    this.queue = run.catch((error) =>
      this.publish(
        this.current.data,
        error instanceof Error ? error.message : "Recovery failed",
      ),
    );
    return run;
  };
  forget = (): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.loading;
      this.loading = Promise.resolve();
      this.valid = true;
      this.notCopied = false;
      this.recoveries++;
      this.publish(this.initial);
    });
    this.queue = run;
    return run;
  };
}
