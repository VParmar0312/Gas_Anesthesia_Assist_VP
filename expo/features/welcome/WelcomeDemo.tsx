/**
 * S-010 (packet 010; 03 §6 rule 1): the first thing a clean phone offers is the product working. One tap opens Capture
 * with a synthetic sample note typed in; Build makes the case page assemble from it, on the phone. The case it makes is
 * an ordinary case, so the resident can open, change or delete it like any other.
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
  const seen = () => preferencesStore.update((v) => ({ ...v, demoSeen: true }));
  return (
    <Card tone="slate">
      <Txt bold size={17}>
        See Gas build a case
      </Txt>
      <Txt muted size={15}>
        A sample note, made up for practice, is typed in for you. Tap Build and
        the case page assembles on this phone. Delete it afterwards if you like.
      </Txt>
      <Button
        title="Try the sample note"
        onPress={() => {
          void seen();
          router.push({ pathname: "/capture", params: { sample: "1" } });
        }}
      />
      <Button subtle title="Not now" onPress={() => void seen()} />
    </Card>
  );
}
