import { useState } from "react";

/**
 * S-892: Crisis was pressed over the form. The keyboard it closes takes the focus from the field, and half a name must not be
 * saved as the answer by that: for a second the form counts as leaving. Then it is itself again, should no page have come.
 */
export function useJustLeft(): [boolean, () => void] {
  const [left, setLeft] = useState(false);
  return [
    left,
    () => {
      setLeft(true);
      setTimeout(() => setLeft(false), 1_000);
    },
  ];
}
