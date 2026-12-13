import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
/**
 * W-03–W-05, D-55: one case, opened from Today, Plan or a link. The body is shared with the middle tab
 * (features/CaseWorkspace.tsx).
 */
import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, Txt } from "../../components/ui";
import { logView } from "../../content/onboarding";
import {
  preferencesStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { CaseBody, caseSubtitle } from "../../features/CaseWorkspace";
import { StoreHealth } from "../../features/StoreHealth";

export default function CaseScreen() {
  const { id, log } = useLocalSearchParams<{ id: string; log?: string }>();
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const { data: filing } = useCurrentFilings();
  const { data: prefs } = useStore(preferencesStore);
  const c = cases.find((x) => x.id === id);
  if (!c)
    return (
      <Screen title="Case" back>
        {error ? (
          <StoreHealth />
        ) : (
          <Txt>{loaded ? "This case is no longer saved." : "Loading…"}</Txt>
        )}
      </Screen>
    );
  return (
    <Screen
      title={c.draft.procedure ?? "Case"}
      subtitle={caseSubtitle(
        c,
        filing[c.draft.caseId]?.status,
        logView(prefs.role).acgme,
      )}
      back
    >
      <CaseBody c={c} onDeleted={() => router.back()} logNow={log === "1"} />
    </Screen>
  );
}
