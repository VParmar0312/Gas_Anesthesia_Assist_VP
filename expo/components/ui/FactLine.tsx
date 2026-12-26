import { Txt } from "./Txt";
import { useFactLines } from "./useFactLines";

/** C2.R (S-863 items 2 and 10): a case's own facts in one muted line under its title, broken only between facts. */
export function FactLine({ facts }: { facts: readonly string[] }) {
  const factLines = useFactLines();
  return facts.length ? (
    <Txt muted role="body">
      {factLines(facts.join(" · "))}
    </Txt>
  ) : null;
}
