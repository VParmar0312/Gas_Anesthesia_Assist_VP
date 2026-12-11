import React from "react";
import { Redirect } from "expo-router";
import { preferencesStore, useStore } from "../services/data";
import { startRoute } from "../content/useModes";

/** W-13a: the start tab follows the saved use mode, so it waits for the preferences (a local read, not the network). */
export default function Index() {
  const { data: p, loaded } = useStore(preferencesStore);
  if (!loaded) return null;
  return <Redirect href={startRoute(p.use)} />;
}
