/**
 * T-C3.6b (Y-11b): what a sheet that is a page of its own (an iOS form sheet, app/_layout.tsx) shares with the page that opens
 * it. Crisis and links take such a sheet off the stack with everything drawn in it, so what is typed is held here: in memory
 * only, never a route parameter, never written to storage, gone when Gas quits. The drawn twin (web, Android) holds its draft
 * here too, so both are one form.
 *
 * One rule for both sides: the sheet is open while there is a draft and its page is there. The page says that it came and that
 * it went (features/useSheetRoute.ts); nobody keeps an "open" of their own, which would still say so after a way out by Crisis.
 *  - Saved, discarded, closed: `done`. The draft is forgotten, and the page, seeing that, goes.
 *  - The page went by another way (Crisis, a link): a draft worth keeping stays, and the next tap on the opener gives it back,
 *    for half an hour of the same day, as Start a case does (content/captureHold.ts). While the sheet is up, or under the app
 *    lock, nothing lapses. `lapses: false`: for as long as Gas runs. For answers that cannot be taken for new ones, as they are
 *    given only where they still belong: to a case still to be logged, or over a setting, a typed start
 *    date too, that nothing else has stored since.
 *  - "Erase everything" (app/account.tsx): `forgetSheets` empties every holder there is.
 *
 * `done` may hand back what to say on the page under the sheet, and a page to open once that one is in front again.
 */
export const SHEET_HOLD_TTL_MS = 30 * 60_000;
/** A tap on the opener whose page has not come by now never brought one, so the next tap opens. */
const ASKED_MS = 1_000;
/** A page asked for is opened as the sheet closes, or not at all: never minutes later, after Crisis was opened instead. */
const NEXT_MS = 5_000;

export type SheetHold<Draft, Said = never> = ReturnType<typeof sheetHold<Draft, Said>>;

const holders = new Set<() => void>();
/** Erase everything: no draft and no message of any sheet is given back. */
export const forgetSheets = (): void => holders.forEach((forget) => forget());

const asking = new Set<() => void>();
/** T-C3.7a: Crisis opened as a sheet closed. The page that sheet asked for is not opened over it. */
export const forgetNextPages = (): void => asking.forEach((forget) => forget());

/** The local calendar day of a moment (kept here: this file imports nothing). */
const dayOf = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** `worth`: whether losing this draft would lose something. The sheet asks before it is discarded by the same answer. */
export function sheetHold<Draft, Said = never>(
  worth: (draft: Draft) => boolean,
  { lapses = true, keeps = () => false }: { lapses?: boolean; keeps?: (said: Said) => boolean } = {},
) {
  let draft: Draft | null = null;
  let said: Said | null = null;
  let next: string | null = null;
  let nextAt = -Infinity;
  let up = false;
  let asked = -Infinity;
  /** When the sheet was last there: opened, or gone and its draft left. */
  let left = -Infinity;
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((f) => f());
  const lapsed = (now: number) => lapses && (now - left > SHEET_HOLD_TTL_MS || dayOf(left) !== dayOf(now));
  const forget = () => {
    draft = said = next = null;
    tell();
  };
  holders.add(forget);
  asking.add(() => {
    if (next === null) return;
    next = null;
    tell();
  });
  return {
    worth,
    subscribe: (f: () => void) => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    draft: () => draft,
    isOpen: () => draft !== null,
    said: () => said,
    next: () => next,
    /**
     * The opener was tapped: the draft that was left, or a new one. False when the sheet is there or on its way: a second tap
     * would put a second sheet over the first.
     */
    open: (first: () => Draft, now: number = Date.now()): boolean => {
      if (up || (now >= asked && now - asked < ASKED_MS)) return false;
      asked = now;
      if (draft === null || lapsed(now)) draft = first();
      left = now;
      said = next = null;
      tell();
      return true;
    },
    /** What is typed. Nothing once the draft is gone: the sheet still slides out for a moment. */
    change: (to: Draft) => {
      if (draft === null) return;
      draft = to;
      tell();
    },
    /** The page is on the stack, brought by the opener or by a link, which gives back no more than a tap would. Call the answer
     * as it goes. */
    came: (at: number = Date.now()) => {
      up = true;
      if (draft !== null && lapsed(at)) forget();
      return (now: number = Date.now()) => {
        up = false;
        asked = -Infinity;
        left = now;
        if (draft === null || worth(draft)) return;
        draft = null;
        tell();
      };
    },
    /** Saved, discarded or closed, once: a second tap on a sheet that is going changes nothing of the first. */
    done: (say: Said | null = null, then: string | null = null, now: number = Date.now()) => {
      if (draft === null) return;
      draft = null;
      asked = -Infinity;
      said = say;
      next = then;
      nextAt = now;
      tell();
    },
    /** The page that showed the message has gone. What the sheet handed back for its next opening (`keeps`) is no message: it stays. */
    heard: () => {
      if (said === null || keeps(said)) return;
      said = null;
      tell();
    },
    /** The page to open, once: the first page in front that asks has it. */
    takeNext: (now: number = Date.now()): string | null => {
      const href = now - nextAt > NEXT_MS ? null : next;
      next = null;
      return href;
    },
    forget,
  };
}
