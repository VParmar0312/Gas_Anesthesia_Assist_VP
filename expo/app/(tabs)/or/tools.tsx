import React, { useDeferredValue, useMemo, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { Pressable } from "../../../features/Pressable";
import type { Href } from "expo-router";
import { Screen, Txt, useRoleProps, useRoleStyle, useTheme } from "../../../components/ui";
import { EmptyState, Panel, PanelRows, SearchField, type SymbolName } from "../../../components/ui/clinical";
import { ChevronRight } from "../../../components/ui/icons";
import { EntryRow, entryRoute } from "../../../features/Discovery";
import { useLock } from "../../../features/AppLock";
import { useCaseRouter } from "../../../features/case/usePageCase";
import { recordRecent } from "../../../services/data";
import { resultLines } from "../../../services/librarySearch";
import type { Entry } from "../../../content/catalog";
import { calculatorViewHref, calculatorViewOf, toolGroups, toolSearch, toolSearchList } from "../../../content/toolGroups";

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
  "Regional and neuraxial": "syringe",
  "Risk scores": "progress",
  "Labs and physiology": "lab",
  Pediatric: "baby",
  "Room and crisis": "check",
};

/** Every row a group may name: catalog tools and calculator views. */
const byId = new Map(toolSearchList.map((e) => [e.id, e]));

/**
 * One tool row: EntryRow's flat row without its kind eyebrow (every row on this screen is a tool) and with the summary
 * held to two lines, so more tools show above the fold; whole at AX1 and up (resultLines, as Library's rows, S-279). The crisis row keeps EntryRow (its eyebrow and crisis tone).
 * U4.7 fix 4: no icon box per row; the group's panel header carries the icon, and the title gets the row's width.
 */
function ToolListRow({ entry, onPress }: { entry: Entry; onPress: () => void }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  // The secondary role (footnote 13/19, 400) is the size EntryRow's summary uses; raw Text for numberOfLines.
  const summaryStyle = useRoleStyle("secondary"),
    summaryProps = useRoleProps("secondary");
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        paddingVertical: 12,
        minHeight: 64,
        opacity: pressed ? 0.75 : 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      })}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Txt size={17} bold>
          {entry.title}
        </Txt>
        <Text numberOfLines={resultLines(fontScale, false, 2)} {...summaryProps} style={{ ...summaryStyle, color: t.muted }}>
          {entry.summary}
        </Text>
      </View>
      <ChevronRight size={18} color={t.tones.slate.ink} />
    </Pressable>
  );
}

/** A catalog tool, a calculator view (opening the v1 calculators at that view) or the crisis protocols row. */
function ToolRow({ entry }: { entry: Entry }) {
  const router = useCaseRouter();
  const { locked } = useLock();
  const view = calculatorViewOf(entry.id);
  if (entry.id === "gas-crisis") return <EntryRow entry={{ ...entry, kind: "crisis" }} flat />;
  if (view) return <ToolListRow entry={entry} onPress={() => router.push(calculatorViewHref(view.tab) as Href)} />;
  return (
    <ToolListRow
      entry={entry}
      onPress={() => {
        // As EntryRow: a tool opened from here is a recent item, except while the app is locked.
        if (!locked) void recordRecent(entry.id).catch(() => {});
        router.push(entryRoute(entry));
      }}
    />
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
  return (
    <Screen title="Tools">
      <SearchField value={query} onChange={setQuery} placeholder="Search tools…" accessibilityLabel="Search tools" />
      {searching ? (
        results.length ? (
          <Panel title={`${results.length} tool${results.length === 1 ? "" : "s"}`} icon="calculator" tone="slate">
            <PanelRows>
              {results.map((e) => (
                <ToolRow key={e.id} entry={e} />
              ))}
            </PanelRows>
          </Panel>
        ) : (
          <EmptyState
            title="No matching tools"
            detail="Try a drug, a score or a measurement, or an abbreviation."
            icon="calculator"
            action={{ title: "Clear search", onPress: () => setQuery("") }}
          />
        )
      ) : (
        toolGroups.map((group) => (
          <Panel key={group.title} title={group.title} icon={groupIcons[group.title] ?? "calculator"} tone="slate">
            <PanelRows>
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
