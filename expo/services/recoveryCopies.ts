/**
 * S-256: the recovery copies of one store: its raw text, kept before a recovery replaces it. Used by Store and by the
 * case lists of services/caseRecords.ts (ADR-007 §2.1).
 */
import type { KeyValue } from "./store";

/** How many recovery copies each store keeps (which ones: removeOld). */
export const RECOVERY_COPIES = 3;

/** True when a stored text holds data this store can use. */
export function readsAs(raw: string, validate: (value: unknown) => boolean): boolean {
  try {
    const parsed = JSON.parse(raw);
    return parsed.version === 1 && validate(parsed.data);
  } catch {
    return false;
  }
}

export class RecoveryCopies<T> {
  constructor(
    private kv: KeyValue,
    private key: string,
    private initial: T,
    private validate: (value: unknown) => value is T,
    private launchFields: readonly string[],
  ) {}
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
  async keep(old: string): Promise<number[]> {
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
   * recovery (copies it could not remove stay until the next one). `saved`: the new value reads back as written.
   */
  async removeOld(copies: number[], old: string | null, saved: () => Promise<boolean>): Promise<void> {
    if (copies.length <= RECOVERY_COPIES) return;
    try {
      if (
        (await this.kv.getItem(this.copyKey(copies[0]))) !== old ||
        !(await saved())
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
        if (readable || !readsAs(raw, this.validate)) continue;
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
    if (!this.launchFields.length || !readsAs(raw, this.validate)) return raw;
    const parsed = JSON.parse(raw);
    for (const field of this.launchFields) delete parsed.data[field];
    return JSON.stringify(parsed);
  }
}
