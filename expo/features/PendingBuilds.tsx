/** E-25: retry waiting case-builder requests when Gas opens and each time it comes back to the foreground. */
import { useEffect } from "react";
import { AppState } from "react-native";
import { retryPendingBuilds } from "../services/caseBuild";

export function usePendingBuilds() {
  useEffect(() => {
    const run = () => void retryPendingBuilds().catch(() => undefined);
    run();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") run();
    });
    return () => sub.remove();
  }, []);
}
