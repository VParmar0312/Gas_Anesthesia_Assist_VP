import { useState } from "react";

/**
 * B-38, B-39, B-06h: how many rows of a long list to show. Any change of `key` (the filters and search that built the
 * list) starts again at `size`. The reset is made during render when the key changes, not in an effect after it (the
 * React hooks rule set-state-in-effect), so the list never renders once with the old count.
 */
export function usePagedCount(key: string, size: number): [number, () => void] {
  const [page, setPage] = useState({ key, shown: size });
  if (page.key !== key) setPage({ key, shown: size });
  const shown = page.key === key ? page.shown : size;
  return [shown, () => setPage({ key, shown: shown + size })];
}
