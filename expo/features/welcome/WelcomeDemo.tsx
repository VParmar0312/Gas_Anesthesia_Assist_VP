/**
 * S-010 (packet 010; 03 §6 rule 1): the first thing a clean phone offers is the product working. One tap opens Capture
 * with a synthetic sample note typed in; Build makes the case page assemble from it, on the phone. The case it makes is
 * a sample (U3.7): never counted, never filed, dismissed from its case page, and gone once the first real case is
 * logged.
 */
import React from "react";
import { useRouter } from "expo-router";
import { Button, Card, Txt } from "../../components/ui";
import {
  acgmeCaseStore,
  caseStore,
  preferencesStore,
  usePreference,
  useStore,
  useStoreSelect,
  workspaceStore,
} from "../../services/data";
import { showWelcomeDemo } from "../../content/welcomeDemo";

export function WelcomeDemo() {
  const router = useRouter();
  // U1.4 (S-074): the one preference the card depends on, so a write to another one does not re-render it.
  const p = { demoSeen: usePreference("demoSeen") };
  const loaded = useStoreSelect(preferencesStore, (s) => s.loaded);
  const workspace = useStore(workspaceStore);
  const logged = useStore(acgmeCaseStore);
  // Review (run 139): the v1.0.0 log counts too, so a resident upgrading with cases logged is not shown the welcome.
  const v1 = useStore(caseStore);
  if (!loaded || !workspace.loaded || !logged.loaded || !v1.loaded)
    return null;
  if (
    !showWelcomeDemo(p, {
      cases: workspace.data.length,
      logged: logged.data.length + v1.data.length,
    })
  )
    return null;
  // A refused write is reported by Today's StoreHealth.
  const seen = () => void preferencesStore.update((v) => ({ ...v, demoSeen: true })).catch(() => undefined);
  return (
    <Card tone="slate">
      <Txt role="cardTitle">
        See Gas build a case
      </Txt>
      <Txt muted role="body">
        See a made-up case that never counts. Dismiss it or log a real one and
        it goes.
      </Txt>
      <Button
        title="Try the sample note"
        onPress={() => {
          seen();
          router.push({ pathname: "/capture", params: { sample: "1" } });
        }}
      />
      <Button subtle title="Not now" onPress={seen} />
    </Card>
  );
}
