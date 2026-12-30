import React, { useState } from "react";
import { View, useWindowDimensions } from "react-native";
import { Txt, useTheme } from "../../components/ui";
import { Icon } from "../../components/ui/Icon";
import type { Pair } from "../../content/acgme/spelling";
import type { AttendingPrefs } from "../../content/attendingPrefs";
import { casePrep, prepSummary, type PrepId } from "../../content/casePrep";
import type { GasCase } from "../../content/caseWorkspace";
import { PressableScale } from "../../components/ui/PressableScale";
import { AX1, space } from "../../constants/theme";
import { BoardAsksInline, boardAskNames } from "./BoardAsks";
import { prepLeftLine } from "./caseView";

/**
 * E-30 (D-22): what is ready and what is left before the case, one line per part, from what is on the case now. Each
 * line says "Done" or "To do" in words, not by colour alone (B-10).
 *
 * S-004 step 3: the top of the case page is one line naming what is left; the full lines, and the buttons that
 * add the room set-up, airway plan and attending preferences, open under it.
 *
 * U2.7: on the case page the board's "Before logging" questions join this line (one control above the fold, not two):
 * the line names them first and opens onto them, then the preparation lines. The OR tab keeps its own BoardAsks below
 * the checklist and passes no asks here.
 */
export function CasePrep({
  c,
  prefs,
  pairs,
  actions,
  asks,
}: {
  c: GasCase;
  prefs: AttendingPrefs[];
  pairs: readonly Pair[];
  actions: Partial<Record<PrepId, React.ReactNode>>;
  asks?: React.ReactNode;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  const lines = casePrep(c, prefs, pairs);
  const left = lines.filter((l) => !l.done).length;
  const askNames = asks ? boardAskNames(c) : "";
  return (
    <>
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={() => setOpen(!open)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          minHeight: 48,
          // S-888 (14): its chevron stands over the sections', whose words begin this far inside their surface (none from AX1).
          paddingRight: fontScale >= AX1 ? 0 : space.md,
        }}
      >
        <View style={{ flex: 1 }}>
          {askNames ? <Txt bold>{`Before logging: ${askNames}`}</Txt> : null}
          <Txt bold={!askNames}>
            {prepLeftLine(left)}
          </Txt>
          {open ? <Txt role="body">{prepSummary(lines)}</Txt> : null}
        </View>
        <Icon name={open ? "chevron-up" : "chevron-down"} color={t.muted} />
      </PressableScale>
      {askNames ? (
        <BoardAsksInline.Provider value={open ? "open" : "closed"}>
          {asks}
        </BoardAsksInline.Provider>
      ) : null}
      {open
        ? lines.map((l) => (
            <React.Fragment key={l.id}>
              <Txt role="body" muted={l.done}>
                {`${l.done ? "✓ Done" : "○ To do"} · ${l.text}`}
              </Txt>
              {actions[l.id] ?? null}
            </React.Fragment>
          ))
        : null}
    </>
  );
}
