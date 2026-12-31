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
import type { GasCase } from "../content/caseWorkspace";
import { localDate } from "../content/serviceDay";
import { pack } from "../content/storedCase";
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
 * first: a paste can bring others (U+2028, a lone \r), and the lines tell a board from a note. Two spaces or a tab part the
 * columns of a pasted row, so one gap of that kind stays until the names are out (S-708).
 */
const squeeze = (text: string) =>
  text
    .replace(/\r\n?|[\v\f\u0085\u2028\u2029]/g, "\n")
    .replace(/[^\S\n]{2,}|\t/g, (gap) => (gap.includes("\t") ? "\t" : "  "))
    .replace(/[^\S\n]*\n[^\S\n]*/g, "\n")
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
    return maskUnknownWords(r.parsed.clean, staff).replace(/ {2,}|\t/g, " ");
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

/** What stands where something was taken out: "[NAME]", "[AGE>89]". */
const TAKEN_OUT = /\[[^\]]*\]/g;
/** The words of a text in small letters, without the marks of what was taken out. */
const wordsOf = (text = "") => text.replace(TAKEN_OUT, " ").toLowerCase().match(/\w+/g) ?? [];
/** The same in their order, with "|" for an empty line: a plan added to a case stands between two of them. */
const inOrder = (text: string) => ["", ...(text.replace(/\n\s*\n/g, "|").toLowerCase().match(/\w+|\|/g) ?? []), ""].join(" ");
/**
 * S-598: the case is there and its note too, as Gas was closed, or the phone refused, before the note went. True when a
 * case made since the note was kept holds its words. A case started from a few words says them in its first line of
 * history, without the age and the hour, so there figures are left aside.
 * A note to add to one case ("K 3.4") often has the words of the plan already there ("K 4.2, ASA 3"), so it counts as
 * used only when a plan was added since and the note is one of the case's plans, whole.
 */
export function noteUsed(note: CaptureNote, into: string, cases: GasCase[]): boolean {
  const words = wordsOf(note.text);
  const inText = (text: string | undefined, wanted: string[]) => {
    const held = new Set(wordsOf(text));
    return wanted.length > 0 && wanted.every((w) => held.has(w));
  };
  const isPlanOf = (c: GasCase) => {
    const plans = inOrder(`|${c.planText}|`);
    return words.length > 0 && `|${note.text}|`.split(TAKEN_OUT).every((part) => plans.includes(inOrder(part)));
  };
  return cases.some((c) =>
    into
      ? c.id === into &&
        // The source addPlanText gives; a tick, an undo or suggestions that arrive write other lines.
        c.history.some((e) => /^plan-\d/.test(e.source ?? "") && Date.parse(e.at) >= note.at) &&
        isPlanOf(c)
      : Date.parse(c.createdAt) >= note.at &&
        (inText(c.planText, words) || inText(c.history[0]?.added, words.filter((w) => !/^\d/.test(w)))),
  );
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
  /** S-598: the last write was refused, so storage does not hold what memory does; the next save writes again. */
  private unsaved = false;
  private queue: Promise<void> = Promise.resolve();
  private listeners = new Set<() => void>();
  /** The last draft cleaned: iOS says "inactive" and then "background", and reading a long note takes time. */
  private cleaned = { from: "", text: "" };
  /** S-962 (D-152): the phone's own backups hold the cases, and not this note, which nobody has read yet (features/useCaptureNote.ts). */
  leaveOut: (key: string) => unknown = () => {};
  constructor(private kv: NoteStorage) {}

  /** A page that opens asks for the note once more when the first read failed. */
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    void this.load();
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
      let raw: string | null;
      try {
        raw = await this.kv.getItem(CAPTURE_NOTE_KEY);
      } catch {
        // S-597: not read, so not known to be damaged: it stays, and is read again when next asked for.
        this.loading = undefined;
        return;
      }
      this.stored = raw !== null;
      // S-962: one that a build before this kept is not marked yet.
      if (this.stored) this.leaveOut(CAPTURE_NOTE_KEY);
      try {
        // A note kept in memory while storage could not be read is newer.
        if (raw !== null) this.notes = new Map([...Object.entries(readNotes(raw)), ...this.notes]);
      } catch {
        // Damaged: nothing is offered, and the next write replaces or removes it.
      }
      this.loaded = true;
      this.listeners.forEach((f) => f());
      if (this.stored && !this.notes.size) await this.write().catch(() => undefined);
    })());

  /** Writes what memory holds when its turn comes, so an older write never lands after a newer change. */
  private write(): Promise<void> {
    const run = this.queue.then(async () => {
      this.unsaved = true;
      if (this.notes.size) {
        this.stored = true;
        // S-597: padded, so a long note that gets short stays in its file, which iOS replaces whole.
        await this.kv.setItem(CAPTURE_NOTE_KEY, pack({ version: 1, notes: Object.fromEntries(this.notes) }));
        this.leaveOut(CAPTURE_NOTE_KEY);
      } else if (this.stored) {
        await this.kv.removeItem(CAPTURE_NOTE_KEY);
        this.stored = false;
      }
      this.unsaved = false;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
  /** Changes memory at once when storage has been read, else as soon as it has. */
  private async change(edit: () => boolean): Promise<void> {
    if (!this.loaded) await this.load();
    const changed = edit();
    if (changed) this.listeners.forEach((f) => f());
    if (changed || this.unsaved) await this.write().catch(() => undefined);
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
