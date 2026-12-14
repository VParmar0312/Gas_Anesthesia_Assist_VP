/**
 * K-34, D-63: connected calendars are read again when Gas opens or comes back to the foreground, and every 6 hours
 * while it stays open, once the last read is 6 hours old. No background task (that is K-41, 3.0-1).
 */
import { useEffect } from "react";
import { AppState } from "react-native";
import { feedDeps } from "../../services/scheduleFeed";
import { refreshDue } from "../../services/scheduleFeedCore";
import { REFRESH_MS } from "../../content/scheduleFeeds";

export function useFeedRefresh() {
  useEffect(() => {
    const run = () => {
      const deps = feedDeps();
      if (deps.links) void refreshDue(deps).catch(() => undefined);
    };
    run();
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") run();
    });
    const timer = setInterval(run, REFRESH_MS);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, []);
}
