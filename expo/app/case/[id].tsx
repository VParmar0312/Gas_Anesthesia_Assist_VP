import { useCurrentFilings } from "../../features/filing/useCurrentFilings";
/**
 * W-03–W-05, D-55: one case, opened from Today, Plan or a link. The body is shared with the middle tab
 * (features/case/CasePage.tsx).
 */
import React from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Screen, NumeralFace } from "../../components/ui";
import { useLoadingHold } from "../../components/ui/useLoadingHold";
import { useFactLines } from "../../components/ui/useFactLines";
import { casePlace } from "../../content/caseName";
import { logView } from "../../content/onboarding";
import {
  preferencesStore,
  useStore,
  workspaceStore,
} from "../../services/data";
import { CasePage } from "../../features/case/CasePage";
import { caseSubtitle } from "../../features/case/caseStatus";
import { CaseNotHere, StoreHealth } from "../../features/StoreHealth";

export default function CaseScreen() {
  const { id, log, stage } = useLocalSearchParams<{
    id: string;
    log?: string;
    stage?: string;
  }>();
  const router = useRouter();
  const { data: cases, loaded, error } = useStore(workspaceStore);
  const ready = useLoadingHold(loaded);
  const filings = useCurrentFilings();
  const filing = filings.data;
  const { data: prefs } = useStore(preferencesStore);
  // C2.R: the line breaks between facts, never at a dot.
  const facts = useFactLines();
  const c = cases.find((x) => x.id === id);
  if (!c || !ready)
    return (
      <Screen title="Case" back>
        {error ? (
          <StoreHealth />
        ) : (
          <CaseNotHere loaded={ready} />
        )}
      </Screen>
    );
  const place = casePlace(c, cases);
  return (
    // C1.3: the rounded numeral face for this screen's counts (iOS only; components/ui/NumeralFace.tsx).
    <NumeralFace>
    <Screen
      title={c.draft.procedure ?? "Case"}
      subtitle={facts(`${caseSubtitle(
        c,
        filing[c.draft.caseId]?.status,
        logView(prefs.role).acgme,
        // S-187: no filing word until the filings store has loaded without an error.
        filings.loaded && !filings.error,
      )}${place ? ` · ${place}` : ""}`)}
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
    </NumeralFace>
  );
}
