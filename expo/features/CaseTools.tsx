/**
 * S-004 (spec 05 §5): the tool row under the case header. At most four chips, ranked by content/caseTools.ts, each
 * opening the tool with the values the case already has; "All tools" opens the full list. The row scrolls sideways
 * so it stays one line. A chip shows no result: the tool computes it.
 */
import React from "react";
import { ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../components/ui";
import { ToolChip } from "../components/flow";
import { catalog } from "../content/catalog";
import { caseTools, type CaseTool } from "../content/caseTools";
import type { GasCase } from "../content/caseWorkspace";
import { toolDefinitions } from "../content/tools";
import { entryRoute } from "./Discovery";

export function CaseTools({ c }: { c: GasCase }) {
  const router = useRouter();
  const { row, more } = caseTools(c);
  if (!row.length) return null;
  const open = (t: CaseTool) => {
    const entry = catalog.find((e) => e.id === t.id);
    if (t.pathname)
      router.push({ pathname: t.pathname as never, params: t.params });
    else if (toolDefinitions.some((d) => d.id === t.id) || !entry)
      router.push({
        pathname: "/tool/[id]",
        params: { id: t.id, ...t.params },
      });
    else router.push(entryRoute(entry));
  };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel="Tools for this case"
      contentContainerStyle={{ gap: 8, alignItems: "center" }}
    >
      {row.map((t) => (
        <ToolChip
          key={t.id}
          name={t.name}
          label={t.title}
          detail={t.detail}
          needs={t.needs}
          onPress={() => open(t)}
        />
      ))}
      <Button
        subtle
        title={more ? `All tools (${more} more)` : "All tools"}
        onPress={() => router.push("/(tabs)/or/tools")}
      />
    </ScrollView>
  );
}
