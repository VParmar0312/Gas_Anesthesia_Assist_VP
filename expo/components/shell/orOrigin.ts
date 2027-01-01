/**
 * S-216: was this screen opened from the OR tab? The v1.0.0 screens (app/appstore/*) are a root stack screen, drawn
 * outside the OR stack's OR-dim provider (app/(tabs)/or/_layout.tsx), so a resident who opened one from the OR tab in
 * a dim room got the app's bright palette. They take OR-dim when the screen they were opened over is the tab group with
 * OR in front (components/shell/OrOriginPalette.tsx). The tool page ("tool/[id]") does the same, and so does Start a case
 * ("capture"), which was a bright sheet over the dimmed tab.
 *
 * Pure, and loads nothing but types, so tests/or-dim-origin.test.ts runs it under Node.
 */

/** The part of a navigation state this reads: routes by name, the focused index, a nested navigator's state. */
export type NavStateLike =
  | {
      index?: number;
      routes: readonly { name: string; state?: NavStateLike }[];
    }
  | undefined;

/** The tab group's route name in the root stack, and the OR tab's name in it (app/(tabs)/_layout.tsx). */
export const TABS_ROUTE = "(tabs)";
export const OR_TAB = "or";
/**
 * expo-router's root navigation state wraps the app's root stack in one route of this name (measured on the web export,
 * 21 Dec 2026: {"routes":[{"name":"__root","state":{"routes":[{"name":"(tabs)"},{"name":"appstore"}]}}]}).
 */
export const ROOT_WRAPPER = "__root";

/** The root screens drawn inside OrOriginPalette. Any other root screen (a case, a library page) has the app's palette. */
const OR_ORIGIN_SCREENS = ["appstore", "tool/[id]"];

/**
 * True when the topmost root route named `screen` sits over the tab group and the tab in front there is OR. A screen
 * opened over another OR-origin screen (a tool opened from a v1.0.0 screen) looks further down, to the tab group the
 * chain started from; one opened over a case or a library page keeps that page's palette, the app's. False with no root
 * state, no such route, no tab group below it, or a tab group with no state yet.
 */
export function openedFromOr(state: NavStateLike, screen: string): boolean {
  let root = state;
  while (root?.routes?.length === 1 && root.routes[0].name === ROOT_WRAPPER && root.routes[0].state)
    root = root.routes[0].state;
  const routes = root?.routes;
  if (!routes?.length) return false;
  const top = Math.min(root?.index ?? routes.length - 1, routes.length - 1);
  let at = -1;
  for (let i = top; i >= 0; i--)
    if (routes[i].name === screen) {
      at = i;
      break;
    }
  for (let i = at - 1; i >= 0 && at > 0; i--) {
    if (OR_ORIGIN_SCREENS.includes(routes[i].name)) continue;
    if (routes[i].name !== TABS_ROUTE) return false;
    const tabs = routes[i].state;
    if (!tabs?.routes?.length) return false;
    return tabs.routes[Math.min(tabs.index ?? 0, tabs.routes.length - 1)]?.name === OR_TAB;
  }
  return false;
}
