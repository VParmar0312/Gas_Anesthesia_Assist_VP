import React from "react";
import { useLocalSearchParams } from "expo-router";
import { toolDefinitions } from "../../content/tools";
import { choicesFromParams, prefillFromParams } from "../../content/caseSizing";
import { Screen, Txt } from "../../components/ui";
import { OrOriginPalette, useBarPalette } from "../../components/shell/OrOriginPalette";
import { FavoriteIcon, FavoriteRefused, useStarItem } from "../../features/FavoriteIcon";
import { SearchLibraryButton } from "../../features/SearchLibraryButton";
import { ToolPanel } from "../../features/ToolPanel";
import { crashProbe } from "../../features/dev/crashProbe";

export default function Tool() {
  // U2.5 (S-079): throws only in a check build asked to (scripts/safety-net-check.js).
  crashProbe("tool");
  // S-216: opened from the OR tab, the page and its bar take OR-dim when it is on; from anywhere else the app's palette.
  return (
    <OrOriginPalette screen="tool/[id]">
      <ToolPage />
    </OrOriginPalette>
  );
}

function ToolPage() {
  useBarPalette();
  const params = useLocalSearchParams<{ id: string; caseId?: string }>();
  const tool = toolDefinitions.find((t) => t.id === params.id);
  const star = useStarItem(tool?.id ?? "");
  // W-06: a link from a case may carry its weight and height; only this tool's fields, in range, are taken.
  const prefill = tool ? prefillFromParams(tool, params) : {};
  // E-17: and a risk score's yes/no answers that the case states; the rest stay unanswered.
  const answered = tool ? choicesFromParams(tool, params) : {};
  if (!tool)
    return (
      <Screen title="Tool unavailable" back>
        <Txt>Check the link or search the library.</Txt>
        <SearchLibraryButton />
      </Screen>
    );
  return (
    <Screen
      title={tool.title}
      back
      // S-055, S-008: a saved tool shows in Today's favorites strip and Library's Favorites; the star sits in the header.
      actions={<FavoriteIcon id={tool.id} />}
      barActions={[star]}
    >
      <FavoriteRefused id={tool.id} />
      <ToolPanel
        key={params.id}
        id={params.id}
        prefill={prefill}
        answered={answered}
        // U4.6 (S-090): the result stays in view in the footer; a tool opened from a case can put it in its notes.
        pin
        caseId={typeof params.caseId === "string" ? params.caseId : undefined}
      />
    </Screen>
  );
}
