/**
 * AsyncStorage 2.2.0 as iOS runs it (ADR-007 §1): a text of 1,024 characters or fewer sits in the manifest, a longer
 * one in its own file; multiSet writes the files, then the manifest once. It can be killed at any step, refuse any
 * step, or fail to read a key. Synthetic data only.
 */
import type { RawStorage } from "../../services/gasStorage";
// S-858: a failing assert.ok with no message is reported at once, not after minutes.
import "./assertGuard.cjs";

export class Disk {
  manifest: Record<string, string | null> = {};
  files = new Map<string, string>();
  /** Files that exist and cannot be read. */
  bad = new Set<string>();
  /** The manifest cannot be opened. */
  locked = false;
  clone() {
    const d = new Disk();
    d.manifest = { ...this.manifest };
    d.files = new Map(this.files);
    d.bad = new Set(this.bad);
    return d;
  }
  /** What a new launch could read of a key. */
  text(key: string): string | undefined {
    const v = this.manifest[key];
    return v === undefined ? undefined : v ?? this.files.get(key);
  }
  keys = () => Object.keys(this.manifest);
}
export type Step = "file" | "delete" | "manifest";
export class Killed extends Error {}

/** One launch over a disk. Every step after `killAt` fails, as when iOS closes Gas. */
export class IosStorage implements RawStorage {
  private memory?: Record<string, string | null>;
  private cache = new Map<string, string>();
  steps = 0;
  dead = false;
  manifests = 0;
  /** Characters passed to setItem and multiSet. */
  written = 0;
  sets: [string, string][] = [];
  reads: string[] = [];
  /** Awaited before each call, so other work can run between calls, as on a phone. Calls still run in order. */
  pause?: () => Promise<void>;
  /** The first calls that find the manifest unreadable. */
  notOpened = 0;
  constructor(
    readonly disk = new Disk(),
    public killAt = Infinity,
    public refuse: (step: Step, n: number, key: string) => boolean = () => false,
  ) {}
  private open() {
    if (this.dead) throw new Killed("killed");
    if (this.notOpened > 0) {
      this.notOpened--;
      throw new Error("manifest unreadable");
    }
    if (this.memory) return this.memory;
    if (this.disk.locked) throw new Error("manifest unreadable");
    return (this.memory = { ...this.disk.manifest });
  }
  private step(kind: Step, key = ""): boolean {
    if (this.dead || this.steps >= this.killAt) {
      this.dead = true;
      throw new Killed("killed");
    }
    return !this.refuse(kind, this.steps++, key);
  }
  private saveManifest() {
    this.manifests++;
    if (!this.step("manifest")) throw new Error("manifest not saved");
    this.disk.manifest = { ...this.memory };
  }
  getAllKeys = async () => {
    await this.pause?.();
    return Object.keys(this.open());
  };
  multiGet: RawStorage["multiGet"] = async (keys, done) => {
    await this.pause?.();
    const m = this.open();
    this.reads.push(...keys);
    const errors: (Error & { key?: string })[] = [];
    const out = keys.map((k): [string, string | null] => {
      const v = m[k];
      if (v !== null) return [k, v ?? null];
      const text = this.cache.get(k) ?? (this.disk.bad.has(k) ? undefined : this.disk.files.get(k));
      if (text === undefined) {
        // An unreadable file gives an error once; then its key is gone from memory, like that of a missing one.
        if (this.disk.bad.has(k)) errors.push(Object.assign(new Error("file unreadable"), { key: k }));
        delete m[k];
        return [k, null];
      }
      this.cache.set(k, text);
      return [k, text];
    });
    done?.(errors.length ? errors : null);
    if (errors.length) throw errors[0];
    return out;
  };
  getItem = async (key: string) => (await this.multiGet([key]))[0][1] || null;
  multiSet = async (pairs: [string, string][]) => {
    await this.pause?.();
    const m = this.open();
    let changed = false;
    let failed: Error | undefined;
    for (const [k, v] of pairs) {
      this.written += v.length;
      this.sets.push([k, v]);
      if (v.length <= 1024) {
        if (m[k] === null) {
          this.step("delete", k);
          this.disk.files.delete(k);
          this.cache.delete(k);
        }
        m[k] = v;
        changed = true;
        continue;
      }
      const ok = this.step("file", k);
      this.cache.set(k, v);
      if (!ok) {
        failed = new Error("file not saved");
        continue;
      }
      this.disk.files.set(k, v);
      this.disk.bad.delete(k);
      if (m[k] !== null) {
        m[k] = null;
        changed = true;
      }
    }
    if (changed) this.saveManifest();
    if (failed) throw failed;
  };
  setItem = (key: string, value: string) => this.multiSet([[key, value]]);
  multiRemove = async (keys: string[]) => {
    await this.pause?.();
    const m = this.open();
    let changed = false;
    for (const k of keys) {
      if (!(k in m)) continue;
      if (m[k] === null) {
        this.step("delete", k);
        this.disk.files.delete(k);
        this.disk.bad.delete(k);
        this.cache.delete(k);
      }
      delete m[k];
      changed = true;
    }
    if (changed) this.saveManifest();
  };
  removeItem = (key: string) => this.multiRemove([key]);
  clear = async () => {
    await this.pause?.();
    this.open();
    this.memory = {};
    this.cache.clear();
    this.step("delete");
    this.disk.manifest = {};
    this.disk.files.clear();
    this.disk.bad.clear();
  };
}
