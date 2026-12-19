import { legacyRoute } from "../content/routes";
import { sheetTakesLink } from "../content/sheetOpener";

/**
 * Maps an incoming link to a route. S-132: a link that arrives while the native Start a case sheet is up (not the
 * cold start) is opened by the sheet itself (hold the draft, dismiss, open: content/sheetOpener.ts), and the router
 * is given nothing to navigate, so the page never opens under the sheet.
 */
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}) {
  const route = systemRoute(path);
  if (!initial && sheetTakesLink(route)) return null;
  return route;
}

function systemRoute(path: string): string {
  try {
    if (path.startsWith("//")) return "/";
    if (path.startsWith("/")) return legacyRoute(path);
    const url = new URL(path);
    return legacyRoute(
      `${url.hostname && url.protocol !== "https:" && url.protocol !== "http:" ? "/" + url.hostname : ""}${url.pathname}${url.search}` ||
        "/",
    );
  } catch {
    return "/";
  }
}
