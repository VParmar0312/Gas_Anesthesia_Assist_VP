/**
 * S-710: `f` with its last answer kept, for a reader that several rules ask about the same line in turn. Callers share the
 * answer, so none may change it. Only the last text is held here, in memory, until the next one is read.
 */
export function keepLast<A extends (string | string[] | boolean)[], R>(f: (...args: A) => R): (...args: A) => R {
  let asked: string | undefined;
  let answer: R;
  return (...args) => {
    const key = JSON.stringify(args);
    if (key !== asked) {
      answer = f(...args);
      asked = key;
    }
    return answer;
  };
}
