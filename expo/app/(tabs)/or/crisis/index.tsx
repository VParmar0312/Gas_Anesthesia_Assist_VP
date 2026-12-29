import React from "react";
import { View } from "react-native";
import { Notice, Screen, StaticScope, useTheme } from "../../../../components/ui";
import { CrisisLook } from "../../../../components/ui/Card";
import { PanelRows } from "../../../../components/ui/clinical";
import { catalog, crisisEntries } from "../../../../content/catalog";
import { v1CrisisHref, v1OnlyCrisisEntries } from "../../../../content/crisisList";
import { EntryRow, RelatedRows } from "../../../../features/Discovery";
import { crashProbe } from "../../../../features/dev/crashProbe";

/** S-009: the App Store crisis set (13 protocols with dose helpers) as one row in the crisis list. */
const appstoreCrisis = catalog.find((e) => e.id === "gas-crisis");
/**
 * U4.5 fix (copy): under the 13 rows, the catalog's own title ("Crisis protocols (13)") read as a duplicate or a
 * fourteenth protocol. Here only, the row is shown as the v1.0.0 layout of the same 13; the catalog entry (hashed by
 * content-hash.test.ts) and its search title are unchanged.
 */
const appstoreCrisisRow = {
  kind: "topic",
  title: "Version 1.0 crisis cards",
  summary: "The same 13, as laid out in Gas 1.0",
} as const;

/**
 * S-041, D-74: the list of crisis scenarios that the single Crisis chip opens (Today and the OR tab); each protocol is
 * one tap from here. No header Crisis button here: it would lead back to this list. This list is no longer a copy of
 * the OR tab's crisis rows: it has more rows and the App Store row has its own title here. The source notice stays
 * the amber caution notice, word for word, as on the OR tab (D-60: amber states a page's limits). D-12 holds through
 * the protocol content and the v1.0.0 screens, which are unchanged.
 * U4.5 (S-089): all 13 v1.0.0 protocols are rows here. The six with no 2.0 page follow the seven and open their own
 * v1.0.0 screen unchanged (D-12). The 13 rows are one grouped list (rule 2): one surface (a fill, no border) with
 * flat rows and a hairline between them, so no row is a card of its own. No panel header and no CRISIS kind line on
 * each row: the screen title already names the list. The App Store set's row stays last, in a group of its own below
 * a section gap, slate with a book icon: it is the whole v1.0.0 set, not a fourteenth protocol.
 */
export default function CrisisList() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("or-crisis");
  // C2.3: the list's notice keeps its look until the crisis screens' unit (C9).
  // C3.1 (design rule 12): nothing on a crisis page moves, whatever engine the root installed.
  return (
    <StaticScope>
      <CrisisLook.Provider value>
        <CrisisListPage />
      </CrisisLook.Provider>
    </StaticScope>
  );
}
function CrisisListPage() {
  const t = useTheme();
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
      <View style={{ borderRadius: 22, backgroundColor: t.surface, paddingHorizontal: 16, overflow: "hidden" }}>
        <PanelRows>
          {crisisEntries.map((entry) => (
            <EntryRow entry={entry} flat hideKind key={entry.id} />
          ))}
          {v1OnlyCrisisEntries.map((entry) => (
            <EntryRow entry={entry} flat hideKind key={entry.id} href={v1CrisisHref(entry.id)} />
          ))}
        </PanelRows>
      </View>
      {/* C2.1: `crisis`: this row's text starts where the 13 above start theirs. */}
      <RelatedRows crisis>
        <View style={{ marginTop: 12, borderRadius: 22, backgroundColor: t.surface, paddingHorizontal: 16, overflow: "hidden" }}>
          {appstoreCrisis && (
            <EntryRow entry={{ ...appstoreCrisis, ...appstoreCrisisRow }} flat hideKind />
          )}
        </View>
      </RelatedRows>
    </Screen>
  );
}
