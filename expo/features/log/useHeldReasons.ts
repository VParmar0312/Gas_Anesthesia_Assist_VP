import { useEffect, useRef, useState } from "react";

/** Why a row is wrong. `gone`: it is right again, and only the room of the words is kept. */
export type Reason = { text: string; gone: boolean };
type Reasons = Readonly<Record<string, Reason>>;

/**
 * S-888 (81): the reasons drawn under the rows of a form, `rows` from the top down, while one of its boxes is being typed in. A
 * number can put the row above it right or wrong, and words that come or go up there move the box under the finger. So while a box has
 * the focus a reason that goes leaves its room, and one that comes to a row above waits (the row itself is marked at once). With
 * the last box left, and at each new `turn` (a Save), every row says what is so.
 */
export function useHeldReasons(now: Readonly<Record<string, string>>, rows: readonly string[], turn: number) {
  const [at, setAt] = useState<string | null>(null);
  const [kept, setKept] = useState<{ turn: number; of: Reasons }>({ turn, of: {} });
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(leaving.current), []);
  const free = at === null || kept.turn !== turn;
  const of: Record<string, Reason> = {};
  rows.forEach((row, i) => {
    const text = now[row];
    const was = free ? undefined : kept.of[row];
    if (text && (free || was || i >= rows.indexOf(at))) of[row] = { text, gone: false };
    else if (was) of[row] = { text: was.text, gone: true };
  });
  if (kept.turn !== turn || JSON.stringify(kept.of) !== JSON.stringify(of)) setKept({ turn, of });
  return {
    reasons: of as Reasons,
    /** The focus handlers of a row's box. From one box to the next is no leaving. */
    box: (row: string) => ({
      onFocus: () => {
        clearTimeout(leaving.current);
        setAt(row);
      },
      onBlur: () => {
        clearTimeout(leaving.current);
        leaving.current = setTimeout(() => setAt(null), 0);
      },
    }),
  };
}
