/**
 * U1.2 (S-072): the development-only scene loader behind gas-anesthesia://dev/seed?scene=demo (or scene=v1). It waits
 * until the app lock is open (the cover hides this screen until then), writes the scene through each store so the
 * stores already loaded see it at once, then opens Today. Never imported statically: app/dev/seed.tsx requires it inside
 * its `__DEV__` branch, so a production bundle holds neither this screen nor the scene builder.
 *
 * Not DevSettings.reload (getInitialURL can deliver dev/seed again and loop) and not raw AsyncStorage writes to the
 * stores' keys (Store.load is memoized, so a loaded store would never see them). The app lock setting is left as it is.
 */
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Screen, Txt } from "../../components/ui";
import { migrateCases } from "../../content/cases";
import { isSceneName, scene, SCENE_KEYS, type SceneName } from "../../content/devScenes";
import { localDate } from "../../content/serviceDay";
import { allStores, appLockStore, caseStore } from "../../services/data";
import { useLock } from "../AppLock";

/** What the screen says while it works; tests/dev-seed-export.test.ts looks for it in the bundles. */
export const SEED_LABEL = "Loading synthetic scene";

export async function seedScene(name: SceneName, today = localDate()) {
  const values = scene(name, today);
  const legacy = values[SCENE_KEYS.legacy];
  // The v1.0.0 key is not a store: set or clear it directly, before the v1 case log store reads it.
  if (legacy === undefined) await AsyncStorage.removeItem(SCENE_KEYS.legacy);
  else await AsyncStorage.setItem(SCENE_KEYS.legacy, legacy);
  for (const { store } of allStores) {
    if (store === (appLockStore as unknown)) continue;
    await store.load();
    const raw = values[store.key];
    if (store === (caseStore as unknown) && legacy !== undefined) await store.recoverWith(migrateCases(legacy));
    else if (raw !== undefined) await store.recoverWith(JSON.parse(raw).data);
    // A store the scene does not name goes back to empty; one never written stays unwritten.
    else if ((await store.raw()) !== null) await store.startFresh();
  }
}

export function SeedLoader() {
  const { scene: param } = useLocalSearchParams<{ scene?: string }>();
  const name: SceneName = isSceneName(param) ? param : "demo";
  const { ready, locked } = useLock();
  const router = useRouter();
  const [failed, setFailed] = useState("");
  const started = useRef(false);
  useEffect(() => {
    if (!ready || locked || started.current) return;
    started.current = true;
    seedScene(name).then(
      () => router.replace("/today"),
      (e: unknown) => setFailed(e instanceof Error ? e.message : String(e)),
    );
  }, [ready, locked, name, router]);
  return (
    <Screen title="Synthetic scene">
      <Txt>{failed || SEED_LABEL}</Txt>
    </Screen>
  );
}
