/**
 * S-004 (spec 05 §5): the tool row under the case header. At most four chips, ranked by content/caseTools.ts, each
 * opening the tool with the values the case already has; "All tools" opens the full list. The row scrolls sideways
 * so it stays one line. A chip shows the tool's result only when the case supplies every input (content/caseTools.ts
 * chipResult); otherwise the value it fills or the answer it lacks.
 */
import React, { useState } from "react";
import { ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../components/ui";
import { ToolChip } from "../components/flow";
import { catalog } from "../content/catalog";
import type { CaseTool } from "../content/caseTools";
import type { CaseView } from "./case/caseView";
import { toolDefinitions } from "../content/tools";
import { entryRoute } from "./Discovery";
import { CaseEditorSheet } from "./CaseEditorSheet";
import { ToolPanel } from "./ToolPanel";
import { choicesFromParams, prefillFromParams } from "../content/caseSizing";

/** S-004 (spec 05 §5): a calculator opens in place on the case page; a workspace or a reading page still navigates. */
export const opensInPlace = (t: Pick<CaseTool, "id" | "pathname">) =>
  !t.pathname && toolDefinitions.some((d) => d.id === t.id);

/**
 * S-004: how a chip opens its tool, shared by the tool row and the chips on single to-do items (spec 05 §5 (b)), so
 * both open the same calculator in the same sheet. Render `sheet` once where the chips are.
 */
export function useToolOpener(): {
  open: (t: CaseTool) => void;
  sheet: React.ReactNode;
} {
  const router = useRouter();
  const [inPlace, setInPlace] = useState<CaseTool | null>(null);
  const open = (t: CaseTool) => {
    if (opensInPlace(t)) {
      setInPlace(t);
      return;
    }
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
  const def = inPlace && toolDefinitions.find((d) => d.id === inPlace.id);
  const sheet =
    inPlace && def ? (
      <CaseEditorSheet
        title={def.title}
        dirty={false}
        closeLabel="Close"
        onCancel={() => setInPlace(null)}
      >
        <ToolPanel
          id={def.id}
          prefill={prefillFromParams(def, inPlace.params)}
          answered={choicesFromParams(def, inPlace.params)}
        />
      </CaseEditorSheet>
    ) : null;
  return { open, sheet };
}

export function CaseTools({ tools }: { tools: CaseView["tools"] }) {
  const router = useRouter();
  const { open, sheet } = useToolOpener();
  const { row, more } = tools;
  if (!row.length) return null;
  return (
    <>
      {sheet}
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
            suggested={t.suggested}
            onPress={() => open(t)}
          />
        ))}
        <Button
          subtle
          title={more ? `All tools (${more} more)` : "All tools"}
          onPress={() => router.push("/(tabs)/or/tools")}
        />
      </ScrollView>
    </>
  );
}
