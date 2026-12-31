/**
 * S-004 (spec 05 §5): the tool row under the case header. At most four chips, ranked by content/caseTools.ts, each
 * opening the tool with the values the case already has; "All tools" opens the full list. The row scrolls sideways
 * so it stays one line. A chip shows the tool's result only when the case supplies every input (content/caseTools.ts
 * chipResult); otherwise the value it fills or the answer it lacks.
 */
import React, { useState } from "react";
import { Text, useWindowDimensions } from "react-native";
import type { Href } from "expo-router";
import { ScrollView } from "../components/ui/ScrollView";
import { PressableScale } from "../components/ui/PressableScale";
import { useCaseRouter } from "./case/usePageCase";
import { useGlove, useTheme } from "../components/ui";
import { useCapsule } from "../components/ui/useCapsule";
import { Icon } from "../components/ui/Icon";
import { ToolChip } from "../components/flow";
import { metrics, typeScale } from "../constants/theme";
import { catalog } from "../content/catalog";
import type { CaseTool } from "../content/caseTools";
import type { CaseView } from "./case/caseView";
import { toolDefinitions } from "../content/tools";
import { entryRoute } from "./Discovery";
import { CrisisWay } from "./CrisisWay";
import { CaseEditorSheet } from "./CaseEditorSheet";
import { ToolPanel } from "./ToolPanel";
import { useHeldAnswers } from "./useHeldAnswers";
import { choicesFromParams, prefillFromParams } from "../content/caseSizing";

/** S-004 (spec 05 §5): a calculator opens in place on the case page; a workspace or a reading page still navigates. */
export const opensInPlace = (t: Pick<CaseTool, "id" | "pathname">) =>
  !t.pathname && toolDefinitions.some((d) => d.id === t.id);

/** Where a chip leads when its tool does not open in place. */
export function toolRoute(t: CaseTool, caseId?: string): Href {
  const params = { ...t.params, ...(caseId ? { caseId } : {}) };
  if (t.pathname) return { pathname: t.pathname as never, params };
  const entry = catalog.find((e) => e.id === t.id);
  return toolDefinitions.some((d) => d.id === t.id) || !entry
    ? { pathname: "/tool/[id]", params: { id: t.id, ...params } }
    : entryRoute(entry);
}

/**
 * S-004: how a chip opens its tool, shared by the tool row and the chips on single to-do items (spec 05 §5 (b)), so
 * both open the same calculator in the same sheet. Render `sheet` once where the chips are.
 */
export function useToolOpener(caseId?: string): {
  open: (t: CaseTool) => void;
  sheet: React.ReactNode;
} {
  const router = useCaseRouter();
  const [inPlace, setInPlace] = useState<CaseTool | null>(null);
  const held = useHeldAnswers();
  const open = (t: CaseTool) => {
    if (opensInPlace(t)) {
      setInPlace(t);
      return;
    }
    router.push(toolRoute(t, caseId));
  };
  const def = inPlace && toolDefinitions.find((d) => d.id === inPlace.id);
  const sheet =
    inPlace && def ? (
      <CaseEditorSheet
        title={def.title}
        dirty={false}
        typed={!!held[0]}
        closeLabel="Close"
        onCancel={() => {
          setInPlace(null);
          held[1](null);
        }}
      >
        <ToolPanel
          id={def.id}
          prefill={prefillFromParams(def, inPlace.params)}
          answered={choicesFromParams(def, inPlace.params)}
          caseId={caseId}
          held={held}
        />
      </CaseEditorSheet>
    ) : null;
  return { open, sheet };
}

/**
 * U2.3c (S-077, D-60): "All tools" ends the row with the same outline as the tool chips before it, so the whole row is
 * one treatment: a control's line (C2.2), the surface, the title in body text and a chevron.
 */
function AllToolsChip({ title, onPress }: { title: string; onPress: () => void }) {
  const t = useTheme();
  const glove = useGlove();
  const { fontScale } = useWindowDimensions();
  // C2.2: a capsule on one line, a 12 pt corner once the title wraps, never wider than the row.
  const capsule = useCapsule({
    line: typeScale.subhead.line * fontScale,
    floor: glove ? metrics.gloveTarget : metrics.target,
    padding: 2 * 4,
  });
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      onLayout={capsule.onBox}
      style={{
        alignSelf: "flex-start",
        maxWidth: "100%",
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        minHeight: glove ? metrics.gloveTarget : metrics.target,
        paddingHorizontal: 12,
        paddingVertical: 4,
        borderRadius: capsule.corner,
        borderWidth: 1,
        borderColor: t.controlLine,
        backgroundColor: t.surface,
      }}
    >
      <Text
        onLayout={capsule.onText}
        style={{
          flexShrink: 1,
          color: t.text,
          fontSize: typeScale.subhead.size,
          lineHeight: typeScale.subhead.line,
          fontWeight: "600",
        }}
      >
        {title}
      </Text>
      <Icon name="chevron-right" color={t.muted} />
    </PressableScale>
  );
}

export function CaseTools({
  tools,
  caseId,
}: {
  tools: CaseView["tools"];
  /** U4.6 (S-090): the case the tools open from, so a result can go into its notes. */
  caseId?: string;
}) {
  const router = useCaseRouter();
  const { open, sheet } = useToolOpener(caseId);
  const { row, more } = tools;
  if (!row.length) return null;
  return (
    <>
      {sheet}
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        accessibilityLabel="Tools for this case"
        contentContainerStyle={{ gap: 8, alignItems: "center" }}
      >
        {row.map((t) => (
          <CrisisWay key={t.id} to={toolRoute(t)}>
            <ToolChip
              name={t.name}
              label={t.title}
              detail={t.detail}
              needs={t.needs}
              suggested={t.suggested}
              onPress={() => open(t)}
            />
          </CrisisWay>
        ))}
        <AllToolsChip
          title={more ? `All tools (${more} more)` : "All tools"}
          onPress={() => router.push("/(tabs)/or/tools")}
        />
      </ScrollView>
    </>
  );
}
