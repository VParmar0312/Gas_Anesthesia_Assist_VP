import React from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { DICTATION_ENABLED } from "../content/dictation";

/**
 * E-06a1: the dictated pre-chart opens Capture in dictation mode. D-82: dictation moves to 3.0-1, so while
 * DICTATION_ENABLED is false an old link to this route lands on the paste path instead.
 */
export default function PreChart() {
  const { into } = useLocalSearchParams<{ into?: string }>();
  return (
    <Redirect
      href={{
        pathname: "/capture",
        params: {
          mode: DICTATION_ENABLED ? "dictation" : "plan",
          ...(typeof into === "string" ? { into } : {}),
        },
      }}
    />
  );
}
