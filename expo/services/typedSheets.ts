/**
 * S-834 (D-153): how many open sheets hold typed text. While one does, the app switcher shows nothing of Gas, whatever the
 * app-lock setting (services/lockSession.ts `hides`). A count, never the text.
 */
let open = 0;
const listeners = new Set<() => void>();
const count = (by: 1 | -1) => {
  open += by;
  listeners.forEach((f) => f());
};

export const typedSheets = {
  any: () => open > 0,
  /** One more sheet holds typed text, until the function it gives is called. */
  hold: () => {
    count(1);
    return () => count(-1);
  },
  subscribe: (f: () => void) => {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
};
