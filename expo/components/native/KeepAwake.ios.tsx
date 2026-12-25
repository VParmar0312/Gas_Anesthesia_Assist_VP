import React, { useEffect } from "react";
import { NATIVE } from "../../content/native";
import { optional } from "./optional";
import { KeepAwakeTwin, type KeepAwakeProps } from "./twins";
import { useNativeOn } from "./useNativeOn";

export type { KeepAwakeProps } from "./twins";

type Lib = typeof import("expo-keep-awake");
// eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only after the optional-module lookup
const keepAwakeLib = optional(NATIVE.keepAwake.module, () => require("expo-keep-awake") as Lib);

/** Holds the screen on while mounted, and lets it go when it leaves. A refusal by the system is not an error. */
function Awake({ lib, tag }: { lib: Lib; tag: string }) {
  useEffect(() => {
    void lib.activateKeepAwakeAsync(tag).catch(() => {});
    return () => void lib.deactivateKeepAwake(tag).catch(() => {});
  }, [lib, tag]);
  return null;
}

/**
 * C1.1 (design rule 11): the screen stays on while this is mounted. Off until the unit that decides where (C5.4);
 * with the switch off, or on a binary without the module, it does nothing, like its twin.
 */
export function KeepAwake(props: KeepAwakeProps) {
  const on = useNativeOn("keepAwake");
  const lib = on ? keepAwakeLib() : null;
  return lib ? <Awake lib={lib} tag={props.tag} /> : <KeepAwakeTwin {...props} />;
}
