/**
 * S-892, S-866 (T-C3.6a): what is typed or half chosen in a question of the log sheet and not yet sent as its answer. The sheet
 * is taken away while Gas is locked and while another page (Crisis) is in front, and the words went with it. They are held
 * here by case and question, in memory only: never written to storage, never logged, gone when Gas quits. Opening the sheet
 * anew forgets what is older than half an hour or of another day, as content/captureHold.ts does; "Erase everything" and
 * Discard forget it at once. It is no answer until the resident sends it (components/flow/QuestionCard.tsx).
 */
export type HalfAnswer = {
  typed: string;
  /** The answers chosen so far, of a question that takes several. */
  picked: readonly string[];
  /** "Other…" was tapped: the field is open. */
  other: boolean;
};

export const ANSWER_HOLD_TTL_MS = 30 * 60_000;

type Held = { half: HalfAnswer; at: number };
let held: ReadonlyMap<string, Held> = new Map();
const listeners = new Set<() => void>();
const keyOf = (caseId: string, question: string) => `${caseId} ${question}`;
const set = (next: ReadonlyMap<string, Held>) => {
  held = next;
  for (const f of listeners) f();
};
/** The local calendar day of a moment (kept here: this file imports nothing). */
const dayOf = (ms: number): string => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

export const answerHold = {
  subscribe: (f: () => void) => {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  snapshot: () => held,
  get: (caseId: string, question: string): HalfAnswer | undefined => held.get(keyOf(caseId, question))?.half,
  put: (caseId: string, question: string, half: HalfAnswer, now: number = Date.now()) =>
    set(new Map(held).set(keyOf(caseId, question), { half, at: now })),
  drop: (caseId: string, question: string) => {
    if (!held.has(keyOf(caseId, question))) return;
    const next = new Map(held);
    next.delete(keyOf(caseId, question));
    set(next);
  },
  /** As the sheet opens, before anything of it is drawn: nobody is told, since nobody shows what has lapsed. */
  forgetLapsed: (now: number = Date.now()) => {
    held = new Map([...held].filter(([, { at }]) => now - at <= ANSWER_HOLD_TTL_MS && dayOf(at) === dayOf(now)));
  },
  /** Erase everything (app/account.tsx). */
  forget: () => set(new Map()),
};

/** Whether closing now would lose something: words in the field, or a choice of several that is not what the case has. */
export const isUnsent = (half: HalfAnswer | undefined, was: readonly string[] = []): boolean =>
  !!half && (!!half.typed.trim() || half.picked.length !== was.length || half.picked.some((v) => !was.includes(v)));
