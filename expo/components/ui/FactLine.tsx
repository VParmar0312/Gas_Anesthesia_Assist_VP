import { View } from "react-native";
import { space } from "../../constants/theme";
import { Txt } from "./Txt";
import { useFactLines } from "./useFactLines";

/** The space a page leaves between its parts (styles.ts screen). */
const PAGE_GAP = 16;

/**
 * C2.R (S-863 items 2 and 10): a case's own facts in one muted line under its title, broken only between facts. C2.P
 * (papercuts-c2r 11): it follows the case's day and status, 4 pt under them, so the two lines read as one block.
 */
export function FactLine({ facts }: { facts: readonly string[] }) {
  const factLines = useFactLines();
  return facts.length ? (
    <View style={{ marginTop: space.xs - PAGE_GAP }}>
      <Txt muted role="body">
        {factLines(facts.join(" · "))}
      </Txt>
    </View>
  ) : null;
}
