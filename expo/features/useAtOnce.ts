import { useState } from "react";

/**
 * S-347 (ADR-007): a choice on a Library page or a calculator shows at once and never waits for the case records. What a
 * tap chose is shown until the phone has saved it, and stays on this page when it is not saved.
 */
export function useAtOnce<T>(stored: T): [T, (value: T, save: Promise<void>) => void] {
  const [chosen, setChosen] = useState<{ value: T }>();
  const choose = (value: T, save: Promise<void>) => {
    const mine = { value };
    setChosen(mine);
    // A newer choice stays.
    void save.then(
      () => setChosen((c) => (c === mine ? undefined : c)),
      () => {},
    );
  };
  return [chosen ? chosen.value : stored, choose];
}
