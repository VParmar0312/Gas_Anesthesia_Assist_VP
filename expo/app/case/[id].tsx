import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
/**
 * W-03–W-05, D-55: one case, opened from Today, Plan or a link. The body is shared with the middle tab
 * (features/case/CasePage.tsx).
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
import { CasePage } from "../../features/case/CasePage";
import { caseSubtitle } from "../../features/case/caseStatus";
import { StoreHealth } from "../../features/StoreHealth";

export default function CaseScreen() {
  const { id, log, stage } = useLocalSearchParams<{
    id: string;
    log?: string;
    stage?: string;
  }>();
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const filings = useCurrentFilings();
  const filing = filings.data;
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
        // S-187: no filing word until the filings store has loaded without an error.
        filings.loaded && !filings.error,
      )}
      back
    >
      <CasePage
        key={c.id}
        initialStage={stage === "room" ? "room" : "prep"}
        c={c}
        onDeleted={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
        logNow={log === "1"}
      />
    </Screen>
  );
}
