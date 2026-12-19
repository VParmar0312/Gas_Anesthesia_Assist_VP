import React from "react";
import { Notice, Screen } from "../../../../components/ui";
import { catalog, crisisEntries } from "../../../../content/catalog";
import { EntryRow } from "../../../../features/Discovery";
import { crashProbe } from "../../../../features/dev/crashProbe";

/** S-009: the App Store crisis set (13 protocols with dose helpers) as one row in the crisis list. */
const appstoreCrisis = catalog.find((e) => e.id === "gas-crisis");

/**
 * S-041, D-74: the list of crisis scenarios that the single Crisis chip opens (Today and the OR tab). The rows, their
 * order and the source notice are those of the OR tab's crisis list, unchanged (D-12); each protocol is one tap from
 * here. No header Crisis button here: it would lead back to this list.
 */
export default function CrisisList() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("or-crisis");
  return (
    <Screen
      title="Crisis scenarios"
      subtitle="Call for help. Use the locally adopted emergency pathway."
      back
      crisis={false}
    >
      <Notice caution>
        These summaries are checked against their sources. They do not replace
        the full algorithms, your training or the emergency team.
      </Notice>
      {crisisEntries.map((entry) => (
        <EntryRow entry={entry} key={entry.id} />
      ))}
      {appstoreCrisis && (
        <EntryRow entry={{ ...appstoreCrisis, kind: "crisis" }} />
      )}
    </Screen>
  );
}
