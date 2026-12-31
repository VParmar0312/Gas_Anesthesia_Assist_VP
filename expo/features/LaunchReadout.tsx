import React, { useEffect, useState, useSyncExternalStore } from "react";
import Constants from "expo-constants";
import { Txt } from "../components/ui";
import { useMotionEngine } from "../components/ui/StaticScope";
import { launchReadoutShown, readLaunches } from "../services/launchReadout";
import { updateHold } from "../services/updateHold";
import { runningBundle } from "../services/updateInfo";
import { updateLine } from "../content/updateMoment";
import { bundleName, launchKinds, launchLine, type Launch } from "../utils/launchTimes";

/**
 * C3.1 (T-C3.1, S-824): on a tester build, About Gas says which JavaScript is running, on which runtime and motion engine,
 * and how long the last launches took. S-823: and whether an update waits, and why. Nothing on any other build.
 */
export function LaunchReadout() {
  const engine = useMotionEngine()?.name ?? "none";
  const [launches, setLaunches] = useState<Launch[]>([]);
  const shown = launchReadoutShown();
  const update = useSyncExternalStore(updateHold.subscribe, updateHold.snapshot, updateHold.snapshot);
  // The 24 hours of a case and the 6 of a crisis event may have passed since anything changed.
  useEffect(() => updateHold.settle(), []);
  useEffect(() => {
    if (shown) void readLaunches().then(setLaunches);
  }, [shown]);
  if (!shown) return null;
  const { bundle, runtime } = runningBundle();
  const made = Constants.expoConfig?.runtimeVersion;
  return (
    <>
      <Txt>
        {`Running the ${bundleName(bundle)} · runtime ${runtime ?? (typeof made === "string" ? made : "unknown")} · motion ${engine}`}
      </Txt>
      {update.on ? <Txt>{updateLine(update.waiting, update.busy, update.passed)}</Txt> : null}
      <Txt muted>
        {launches.length ? "Launch times on this phone, the median of up to 10 of each kind:" : "No launch has been timed on this phone yet."}
      </Txt>
      {launchKinds(launches).map((k) => (
        <Txt key={`${k.bundle}|${k.engine}|${k.locked}`} muted>
          {launchLine(k)}
        </Txt>
      ))}
    </>
  );
}
