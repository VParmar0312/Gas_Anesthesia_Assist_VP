export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  /** S-256: both are needed to remove old recovery copies; a storage without them keeps every copy. */
  getAllKeys?(): Promise<readonly string[]>;
  multiRemove?(keys: string[]): Promise<void>;
}
/** S-256: how many recovery copies each store keeps (which ones: removeOldCopies). */
export const RECOVERY_COPIES = 3;
/**
 * `error`: the saved data could not be read or recovered (the store blocks writes until recovery). `writeError`
 * (Y-07b): the last change was not saved; the data shown is what was saved before, and the next change is tried
 * normally. Kept apart so a full disk is not reported as unreadable data.
 */
export type Snapshot<T> = {
  data: T;
  loaded: boolean;
  error: string | null;
  writeError?: string | null;
};
/** Y-07b: what a resident reads when the phone refused a write (full disk, storage unavailable). */
export const NOT_SAVED =
  "This phone did not save the change. What was saved before is kept; try again, and if it keeps failing, free some storage on the phone.";
/** One serialized writer per key. Never replaces invalid raw data automatically. */
export class Store<T> {
  private current: Snapshot<T>;
  private listeners = new Set<() => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private loading?: Promise<void>;
  private valid = false;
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
    this.listeners.forEach((f) => f());
  }
  /** Y-07b: a refused change leaves the data and its read state as they were and records why it was not saved. */
  private publishWriteError(message: string) {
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
  load = () =>
    (this.loading ??= (async () => {
      try {
        const raw = await this.kv.getItem(this.key);
        if (raw === null) {
          const data = this.migrate ? await this.migrate() : this.initial;
          if (!this.validate(data))
            throw new Error(
              "Legacy data needs manual recovery. Original data has been preserved.",
            );
          if (this.migrate)
            await this.kv.setItem(
              this.key,
              JSON.stringify({ version: 1, data }),
            );
          this.valid = true;
          this.publish(data);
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
  update = (change: (current: T) => T): Promise<void> =>
    this.updateAfter(change);
  /** Wait inside this key's writer queue. A dependent write must never wait on this same key. */
  updateAfter = (change: (current: T) => T | Promise<T>): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.load();
      if (!this.valid)
        throw new Error("Storage is unavailable. Recover it before saving.");
      const next = await change(this.current.data);
      if (!this.validate(next))
        throw new Error("Invalid data; nothing was saved.");
      const previous = await this.kv.getItem(this.key);
      if (previous !== null) await this.write(`${this.key}:previous`, previous);
      await this.write(this.key, JSON.stringify({ version: 1, data: next }));
      this.publish(next);
    });
    this.queue = run.catch((error) =>
      this.publishWriteError(
        error instanceof Error ? error.message : NOT_SAVED,
      ),
    );
    return run;
  };
  private copyKey = (at: number) => `${this.key}:recovery:${at}`;
  /** S-256: the times of this store's recovery copies, newest first. A key with any other ending is not a copy. */
  private async copyTimes(): Promise<number[]> {
    const start = this.copyKey(0).slice(0, -1);
    return ((await this.kv.getAllKeys?.()) ?? [])
      .filter((k) => k.startsWith(start))
      .map((k) => k.slice(start.length))
      .filter((at) => /^[1-9]\d{0,14}$/.test(at))
      .map(Number)
      .sort((a, b) => b - a);
  }
  /**
   * Copies the raw value a recovery is about to replace. Returns the times of all copies, newest first; only the new
   * one when the keys cannot be listed, so nothing older is removed.
   */
  private async keepCopy(old: string): Promise<number[]> {
    const copies = await this.copyTimes().catch(() => []);
    // Later than every copy, also after the phone's clock moved back, and never a key already used.
    let at = Math.max(Date.now(), (copies[0] ?? 0) + 1);
    while ((await this.kv.getItem(this.copyKey(at))) !== null) at++;
    await this.kv.setItem(this.copyKey(at), old);
    return [at, ...copies];
  }
  /**
   * S-256: keep the newest three different copies that hold more than the store's starting value, damaged or not.
   * Repeats of a newer copy and starting values go first (both compared without launchFields); they stay only while
   * there are fewer than three others.
   * When none of the three reads as this store's data, the newest older copy that does is kept as well. Called last,
   * once the recovery's writes are done; it removes nothing unless both read back as written, and it never fails the
   * recovery (copies it could not remove stay until the next one).
   */
  private async removeOldCopies(copies: number[], old: string | null, now: string) {
    if (copies.length <= RECOVERY_COPIES) return;
    try {
      if (
        (await this.kv.getItem(this.copyKey(copies[0]))) !== old ||
        (await this.kv.getItem(this.key)) !== now
      )
        return;
      const seen = new Set([
        this.content(JSON.stringify({ version: 1, data: this.initial })),
      ]);
      const different: number[] = [];
      const rest: number[] = [];
      let readable = false;
      let spare: number | undefined;
      for (const at of copies) {
        const raw = await this.kv.getItem(this.copyKey(at));
        if (raw === null) continue; // Not known what it holds: neither counted nor removed.
        const content = this.content(raw);
        if (seen.has(content)) {
          rest.push(at);
          continue;
        }
        seen.add(content);
        different.push(at);
        if (readable || !this.reads(raw)) continue;
        readable = true;
        if (different.length > RECOVERY_COPIES) spare = at;
      }
      const remove = [...different, ...rest]
        .slice(RECOVERY_COPIES)
        .filter((at) => at !== spare);
      if (remove.length) await this.kv.multiRemove?.(remove.map(this.copyKey));
    } catch {
      // The recovery itself is saved.
    }
  }
  /** A copy without its launchFields. One that does not read is compared as it is. */
  private content(raw: string): string {
    if (!this.launchFields.length || !this.reads(raw)) return raw;
    const parsed = JSON.parse(raw);
    for (const field of this.launchFields) delete parsed.data[field];
    return JSON.stringify(parsed);
  }
  reads(raw: string): boolean {
    try {
      const parsed = JSON.parse(raw);
      return parsed.version === 1 && this.validate(parsed.data);
    } catch {
      return false;
    }
  }
  /** Explicit recovery only: preserve the current raw payload even when it is invalid. */
  recoverWith = (next: T): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.load();
      if (!this.validate(next)) throw new Error("Replacement data is invalid.");
      const raw = await this.kv.getItem(this.key);
      const copies = raw !== null ? await this.keepCopy(raw) : [];
      const written = JSON.stringify({ version: 1, data: next });
      await this.kv.setItem(this.key, written);
      this.valid = true;
      this.recoveries++;
      this.publish(next);
      await this.removeOldCopies(copies, raw, written);
    });
    this.queue = run.catch((error) =>
      this.publish(
        this.current.data,
        error instanceof Error ? error.message : "Recovery failed",
      ),
    );
    return run;
  };
  startFresh = () => this.recoverWith(this.initial);
  raw = () => this.kv.getItem(this.key);
  previousRaw = () => this.kv.getItem(`${this.key}:previous`);
  recoverPrevious = (): Promise<void> => {
    const run = this.queue.then(async () => {
      await this.load();
      const raw = await this.kv.getItem(`${this.key}:previous`);
      if (!raw) throw new Error("No previous backup is available.");
      const parsed = JSON.parse(raw);
      if (parsed.version !== 1 || !this.validate(parsed.data))
        throw new Error("Backup is invalid.");
      const damaged = await this.kv.getItem(this.key);
      const copies = damaged ? await this.keepCopy(damaged) : [];
      await this.kv.setItem(this.key, raw);
      this.valid = true;
      this.recoveries++;
      this.publish(parsed.data);
      await this.removeOldCopies(copies, damaged, raw);
    });
    this.queue = run.catch((error) =>
      this.publish(
        this.current.data,
        error instanceof Error ? error.message : "Recovery failed",
      ),
    );
    return run;
  };
}
