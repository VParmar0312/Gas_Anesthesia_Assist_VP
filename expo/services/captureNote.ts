/**
 * S-346 (D-118): the note typed in Start a case, kept for the rest of the day when Gas goes to the background, so a
 * closed app does not lose it. Only a cleaned copy is written: what readCapture leaves, with every word Gas does not
 * know taken out as well (maskUnknownWords), since nobody has read it yet. A board is never kept.
 *
 * One entry per case it adds to ("" for a new case). It goes when the case is started, on Cancel or Discard, on Erase
 * and once the local day changes. Not a Store: that class copies the old value to ":previous" on every write.
 */
import { listsCases } from "../content/acgme/caseList";
import { maskDates, maskUnknownWords } from "../content/acgme/maskNames";
import { type OpenCapture, releaseAllCaptures } from "../content/captureHold";
import { localDate } from "../content/serviceDay";
import { isSampleBuild } from "../content/welcomeDemo";
import { readCapture } from "../features/capture/readCapture";
import { gasStorage } from "./data";

export const CAPTURE_NOTE_KEY = "gas:capture-note:v1";
/** Reading time grows faster than the text; a longer note is not kept (0.13 s for 4,000 characters on a Mac). */
export const CAPTURE_NOTE_MAX = 4000;

/** `date`: the day chosen for the case. `day` and `at`: the local day and the moment the note was kept. */
export type CaptureNote = { text: string; date?: string; day: string; at: number };
type Notes = Record<string, CaptureNote>;
type NoteStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};

/**
 * Long runs of spaces are slow to read (S-460), so they go before anything reads the text. Every line break becomes "\n"
 * first: a paste can bring others (U+2028, a lone \r), and the lines tell a board from a note.
 */
const squeeze = (text: string) =>
  text
    .replace(/\r\n?|[\v\f\u0085\u2028\u2029]/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** The cleaned text to keep; "" for nothing to keep: an empty field, a board, two patients, or a failed check. */
export function noteToKeep(draft: OpenCapture, staff: string[]): string {
  try {
    const text = squeeze(draft.text);
    if (!text || text.length > CAPTURE_NOTE_MAX || draft.board) return "";
    // No forced kind: an "add to this case" page reads everything as a note, a pasted board too.
    const r = readCapture(maskDates(text), staff);
    if (r.kind === "board" || r.several || listsCases(text, !!r.parsed.fields.ageBand)) return "";
    return maskUnknownWords(r.parsed.clean, staff);
  } catch {
    return "";
  }
}

/** True while the field still has at least half the words of the kept note. */
export function stillHolds(text: string, kept: string): boolean {
  const now = new Set(text.split(/\s+/));
  const words = kept.split(/\s+/);
  return words.filter((w) => now.has(w)).length * 2 >= words.length;
}

const isDay = (v: unknown) => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v);
function readNotes(raw: string): Notes {
  const { version, notes } = JSON.parse(raw);
  const ok =
    version === 1 &&
    !!notes &&
    Object.values(notes as Notes).every(
      (n) =>
        typeof n.text === "string" && isDay(n.day) && Number.isFinite(n.at) && (n.date === undefined || isDay(n.date)),
    );
  if (!ok) throw new Error("damaged");
  return notes;
}

export class CaptureNotes {
  private notes = new Map<string, CaptureNote>();
  private loaded = false;
  private loading?: Promise<void>;
  /** The key may be in storage. */
  private stored = false;
  private queue: Promise<void> = Promise.resolve();
  private listeners = new Set<() => void>();
  /** The last draft cleaned: iOS says "inactive" and then "background", and reading a long note takes time. */
  private cleaned = { from: "", text: "" };
  constructor(private kv: NoteStorage) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  /** Today's note for this page, once storage is read. */
  get = (into: string, today = localDate()): CaptureNote | undefined => {
    const note = this.notes.get(into);
    return note?.day === today ? note : undefined;
  };
  load = (): Promise<void> =>
    (this.loading ??= (async () => {
      try {
        const raw = await this.kv.getItem(CAPTURE_NOTE_KEY);
        this.stored = raw !== null;
        if (raw !== null) this.notes = new Map(Object.entries(readNotes(raw)));
      } catch {
        // Damaged or unreadable: nothing is offered, and the next write replaces or removes it.
        this.stored = true;
      }
      this.loaded = true;
      this.listeners.forEach((f) => f());
      if (this.stored && !this.notes.size) await this.write().catch(() => undefined);
    })());

  /** Writes what memory holds when its turn comes, so an older write never lands after a newer change. */
  private write(): Promise<void> {
    const run = this.queue.then(async () => {
      if (this.notes.size) {
        this.stored = true;
        await this.kv.setItem(
          CAPTURE_NOTE_KEY,
          JSON.stringify({ version: 1, notes: Object.fromEntries(this.notes) }),
        );
      } else if (this.stored) {
        await this.kv.removeItem(CAPTURE_NOTE_KEY);
        this.stored = false;
      }
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
  /** Changes memory at once when storage has been read, else as soon as it has. */
  private async change(edit: () => boolean): Promise<void> {
    if (!this.loaded) await this.load();
    const changed = edit();
    if (changed) this.listeners.forEach((f) => f());
    if (changed || (this.stored && !this.notes.size)) await this.write().catch(() => undefined);
  }

  private clean(draft: OpenCapture, staff: string[]): string {
    const from = JSON.stringify([draft.text, !!draft.board, staff]);
    if (this.cleaned.from !== from) this.cleaned = { from, text: noteToKeep(draft, staff) };
    return this.cleaned.text;
  }
  /** Keeps each draft's cleaned note, or forgets that page's note when there is nothing to keep. */
  save = async (drafts: OpenCapture[], staff: string[], now = new Date()): Promise<void> => {
    // An empty page that opened before storage was read has not had its note back yet, so it says nothing about it.
    // While a save runs the draft is becoming a case, and the sample note is Gas's own: neither says anything.
    const kept = drafts
      .filter((d) => !d.saving && !isSampleBuild(d.sample, d.text) && (this.loaded || d.text.trim()))
      .map((d) => ({ into: d.into, date: d.date, text: this.clean(d, staff) }));
    if (!kept.length) return;
    await this.change(() => {
      let changed = false;
      for (const { into, date, text } of kept) {
        const old = this.get(into, localDate(now));
        if (!text) changed = this.notes.delete(into) || changed;
        else if (old?.text !== text || old.date !== date) {
          this.notes.set(into, { text, ...(date ? { date } : {}), day: localDate(now), at: now.getTime() });
          changed = true;
        }
      }
      return changed;
    });
  };
  /** One page's note; with no page, Erase: everything in memory goes and nothing is written (ADR-007 §7.1). */
  forget = async (into?: string): Promise<void> => {
    if (into !== undefined) return this.change(() => this.notes.delete(into));
    await this.empty();
    await this.queue;
    this.stored = false;
  };
  dropOldDays = (today: string): Promise<void> =>
    this.change(() => {
      const old = [...this.notes].filter(([, n]) => n.day !== today);
      old.forEach(([into]) => this.notes.delete(into));
      return old.length > 0;
    });
  /** The drafts in memory go too, so nothing writes the note again. */
  private async empty() {
    releaseAllCaptures();
    this.cleaned = { from: "", text: "" };
    await this.load();
    this.notes.clear();
    this.listeners.forEach((f) => f());
  }
  startFresh = async (): Promise<void> => {
    await this.empty();
    this.stored = true;
    await this.write();
  };
}

export const captureNote = new CaptureNotes(gasStorage);
