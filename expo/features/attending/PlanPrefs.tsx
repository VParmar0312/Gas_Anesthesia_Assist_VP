import React from "react";
import { Txt } from "../../components/ui";
import { itemsOf } from "../../content/attendingCard";
import { acgmeSpellingStore, attendingPrefsStore, useStore } from "../../services/data";

/** F-09 (U7.3): the review step's one line on the plan's attending. `name`: none when there is nothing to review. */
export function PlanPrefs({ name }: { name: string | undefined }) {
  const { data: prefs } = useStore(attendingPrefsStore);
  const { data: pairs } = useStore(acgmeSpellingStore);
  const who = name?.trim();
  const n = who ? itemsOf(prefs, who, pairs).length : 0;
  return n ? <Txt muted>{`${who} has ${n} saved preference${n === 1 ? "" : "s"}. Add ${n === 1 ? "it" : "them"} from the case page.`}</Txt> : null;
}
