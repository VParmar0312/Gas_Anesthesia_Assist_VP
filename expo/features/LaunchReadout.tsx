import React, { useEffect, useState } from "react";
import Constants from "expo-constants";
import { Txt } from "../components/ui";
import { useMotionEngine } from "../components/ui/StaticScope";
import { launchReadoutShown, readLaunches } from "../services/launchReadout";
import { runningBundle } from "../services/updateInfo";
import { bundleName, launchKinds, launchLine, type Launch } from "../utils/launchTimes";

/**
 * C3.1 (T-C3.1, S-824): on a tester build, About Gas says which JavaScript is running, on which runtime and motion engine,
 * and how long the last launches took. Nothing on any other build.
 */
export function LaunchReadout() {
  const engine = useMotionEngine()?.name ?? "none";
  const [launches, setLaunches] = useState<Launch[]>([]);
  const shown = launchReadoutShown();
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
