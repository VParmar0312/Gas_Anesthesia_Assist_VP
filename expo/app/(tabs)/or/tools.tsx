import React, { useContext, useDeferredValue, useMemo, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { PressableScale } from "../../../components/ui/PressableScale";
import type { Href } from "expo-router";
import { Screen, Txt, usePageWidth, useRoleProps, useRoleStyle, useTheme } from "../../../components/ui";
import { capAt } from "../../../components/ui/Txt";
import { EmptyState, Panel, PanelRows, RowBleed, SearchField, type SymbolName } from "../../../components/ui/clinical";
import { Icon } from "../../../components/ui/Icon";
import { EntryRow, entryRoute } from "../../../features/Discovery";
import { CrisisWay } from "../../../features/CrisisWay";
import { useLock } from "../../../features/AppLock";
import { useCaseRouter } from "../../../features/case/usePageCase";
import { recordRecent } from "../../../services/data";
import { TITLE_LINES, resultLines, stackedRow } from "../../../services/librarySearch";
import { titleFitCap } from "../../../content/toolLive";
import type { Entry } from "../../../content/catalog";
import { textRoles } from "../../../constants/theme";
import { calculatorViewHref, calculatorViewOf, drugPagesFor, toolGroups, toolSearch, toolSearchList } from "../../../content/toolGroups";

/**
 * U4.7 (S-091): Tools, grouped by the question a resident is asking (content/toolGroups.ts), with a search over every
 * tool. Each group is one panel of flat rows (rule 2: the panel is the one surface). No type chips. Each v1 calculator
 * view is a row in its question's group, beside the catalog tool that answers the same question.
 */
const groupIcons: Record<string, SymbolName> = {
  Airway: "airway",
  "Breathing and gases": "activity",
  "Fluids and blood": "drop",
  "Drugs and doses": "pill",
  "Regional and neuraxial": "drugs",
  "Risk scores": "progress",
  "Labs and physiology": "lab",
  Pediatric: "baby",
  "Room and crisis": "check",
};

/** A panel's side padding: the hairline between two rows runs over it to the panel's edge, as the kit's RowGroup draws it. */
const PANEL_SIDE = 16;

/** Every row a group may name: catalog tools and calculator views. */
const byId = new Map(toolSearchList.map((e) => [e.id, e]));

/**
 * One tool row: EntryRow's flat row without its kind eyebrow (every row on this screen is a tool) and with the summary
 * held to two lines, so more tools show above the fold; whole at AX1 and up (resultLines, as Library's rows, S-279). The crisis row keeps EntryRow (its eyebrow and crisis tone).
 * U4.7 fix 4: no icon box per row; the group's panel header carries the icon, and the title gets the row's width.
 * S-257: at AX1 and up it has no chevron, as Library's rows, and a row with a word longer than the panel is drawn a little
 * smaller, so that "assessment" is not cut.
 */
function ToolListRow({ entry, onPress }: { entry: Entry; onPress: () => void }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // The secondary role (footnote 13/19, 400) is the size EntryRow's summary uses; raw Text for numberOfLines.
  const summaryStyle = useRoleStyle("secondary"),
    summaryRole = useRoleProps("secondary");
  // The page's sides and the panel's take 72.
  const room = usePageWidth() - 72;
  const stacked = stackedRow(fontScale);
  const summaryProps = {
    ...summaryRole,
    ...(stacked ? capAt(titleFitCap(entry.summary, room, textRoles.secondary.fontSize)) : null),
  };
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      highlight={useContext(RowBleed)}
      style={{
        paddingVertical: 12,
        minHeight: 64,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Txt role="cardTitle" maxScale={stacked ? titleFitCap(entry.title, room, 17) : undefined}>
          {entry.title}
        </Txt>
        <Text numberOfLines={resultLines(fontScale, false, 2)} {...summaryProps} style={{ ...summaryStyle, color: t.muted }}>
          {entry.summary}
        </Text>
      </View>
      {stacked ? null : <Icon name="chevron-right" color={t.muted} />}
    </PressableScale>
  );
}

/** A catalog tool, a calculator view (opening the v1 calculators at that view) or the crisis protocols row. */
function ToolRow({ entry }: { entry: Entry }) {
  const router = useCaseRouter();
  const { locked } = useLock();
  const { fontScale } = useWindowDimensions();
  const view = calculatorViewOf(entry.id);
  if (entry.id === "gas-crisis")
    return <EntryRow entry={{ ...entry, kind: "crisis" }} flat lines={stackedRow(fontScale) ? TITLE_LINES : undefined} />;
  if (view) return <ToolListRow entry={entry} onPress={() => router.push(calculatorViewHref(view.tab) as Href)} />;
  return (
    <CrisisWay to={entryRoute(entry)}>
      <ToolListRow
        entry={entry}
        onPress={() => {
          // As EntryRow: a tool opened from here is a recent item, except while the app is locked.
          if (!locked) void recordRecent(entry.id).catch(() => {});
          router.push(entryRoute(entry));
        }}
      />
    </CrisisWay>
  );
}

export default function Tools() {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  // U4.7 fix 4: the screen branches on the deferred query, so the results and the branch change together (no empty
  // state drawn for a frame while the search catches up with the field).
  const searching = deferredQuery.trim() !== "";
  const results = useMemo(
    () => (searching ? toolSearch(deferredQuery) : []),
    [searching, deferredQuery],
  );
  // S-719: a drug's name leads to its page.
  const drugs = useMemo(
    () => (searching ? drugPagesFor(deferredQuery, results.length > 0) : []),
    [searching, results, deferredQuery],
  );
  const found = [
    { rows: results, noun: "tool", icon: "calculator" as const },
    { rows: drugs, noun: "drug page", icon: "pill" as const },
  ].filter((f) => f.rows.length);
  return (
    <Screen title="Tools">
      <SearchField value={query} onChange={setQuery} placeholder="Search tools…" accessibilityLabel="Search tools" />
      {searching ? (
        found.length ? (
          found.map(({ rows, noun, icon }) => (
            <Panel key={noun} title={`${rows.length} ${noun}${rows.length === 1 ? "" : "s"}`} icon={icon} tone="slate">
              <PanelRows bleed={PANEL_SIDE}>
                {rows.map((e) => (
                  <ToolRow key={e.id} entry={e} />
                ))}
              </PanelRows>
            </Panel>
          ))
        ) : (
          <EmptyState
            spot="magnifier"
            title="No matching tools"
            detail="Try a drug, a score or a measurement, or an abbreviation."
            action={{ title: "Clear search", onPress: () => setQuery("") }}
          />
        )
      ) : (
        toolGroups.map((group) => (
          <Panel key={group.title} title={group.title} icon={groupIcons[group.title] ?? "calculator"} tone="slate">
            <PanelRows bleed={PANEL_SIDE}>
              {group.ids.flatMap((id) => {
                const entry = byId.get(id);
                return entry ? [<ToolRow key={id} entry={entry} />] : [];
              })}
            </PanelRows>
          </Panel>
        ))
      )}
    </Screen>
  );
}
