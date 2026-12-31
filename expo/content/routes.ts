/**
 * B-16: paths from before the 2.0 navigation shell (ops/design/IA.md §5) and where they now live. Applied to every
 * incoming link in app/+native-intent.tsx, so an old deep link or bookmark opens the same screen.
 * v1.0.0's flat paths (/new-case, /pediatric-setup, /preflight, /airway-assessment, /about) keep their redirect files.
 */
const legacyPrefixes: [string, string][] = [
  ["/home", "/today"],
  ["/prepare", "/plan"],
  ["/tools", "/or/tools"],
  ["/crisis", "/or/crisis"],
  ["/cases", "/log"],
];

export function legacyRoute(path: string): string {
  const [pathname, query = ""] = path.split(/(?=\?)/);
  for (const [from, to] of legacyPrefixes) {
    if (pathname === from || pathname === `${from}/`) return (from === "/crisis" ? "/or" : to) + query;
    if (pathname.startsWith(`${from}/`)) return to + pathname.slice(from.length) + query;
  }
  return path;
}

/** S-049: Preferences opened from another tab's header goes back to that tab; only the five tab roots are accepted. */
export const TAB_ROOTS = ["/today", "/plan", "/or", "/log", "/library"] as const;
export function prefsBackTarget(from: string | undefined): string | undefined {
  // A tab root, or a plain path inside a tab (run 139: /or/tools has no Back of its own, so it shows the gear too).
  // Paths with anything but lower-case words and slashes (ids, queries, other sites) keep the normal Back.
  if (!from || !/^\/[a-z-]+(\/[a-z-]+)*$/.test(from)) return undefined;
  const root = TAB_ROOTS.find((r) => from === r || from.startsWith(`${r}/`));
  return root && root !== "/today" ? from : undefined;
}

/**
 * S-948: the OR tab as the page of the case in the room, opened from its card; Back there leads to the tab the card is on. `prep`: the
 * id of a case nobody has worked on yet, which opens on its Prep stage.
 */
export const roomHref = (from: "/today" | "/plan", prep?: string) => ({ pathname: "/(tabs)/or" as const, params: prep ? { from, prep } : { from } });

/** S-948: the tab that a card opened OR from. Nothing for a tap on the OR tab itself, whose page has no Back. */
export const roomBackTarget = (from: unknown): "/today" | "/plan" | undefined =>
  from === "/today" || from === "/plan" ? from : undefined;

/**
 * S-041 (D-74): screens without Back that carry the header Crisis button. Today and the OR tab show the Crisis chip
 * itself; the Library root lists the protocols in its first screen. Every other tab root, and the plain paths inside
 * a tab that show the Preferences gear instead of Back (/or/tools, /log/new-case), get the button, so a protocol
 * stays two taps away (IA §4).
 */
export function headerCrisisOnRoot(pathname: string): boolean {
  return !["/", "/today", "/or", "/library", "/or/crisis"].includes(pathname);
}

/**
 * U2.6 (S-006): tab roots whose header carries the Preferences gear. Today has its own Preferences entry at the foot
 * of the screen ("Preferences, backups & about"), so its header has none: one way in per screen. Every other tab root,
 * and the plain paths inside a tab that show the gear instead of Back (/or/tools), keep it (S-049).
 */
export function headerPrefsOnRoot(pathname: string): boolean {
  return !["/", "/today"].includes(pathname);
}

/**
 * S-160: whether the kit's right-hand bar group has anything in it. The same four conditions the group renders: page
 * actions on a back screen, Feedback (tester builds) and the Preferences gear on a root, and the header Crisis. When
 * none holds (a crisis protocol, the crisis list) the bar gets no right item at all, so iOS 26 draws no empty glass
 * circle there.
 */
export function headerRightShown(o: {
  back: boolean;
  crisis: boolean;
  hasActions: boolean;
  feedback: boolean;
  path: string;
}): boolean {
  return (
    (o.back && o.hasActions) ||
    (!o.back && o.feedback) ||
    (!o.back && headerPrefsOnRoot(o.path)) ||
    (o.crisis && headerCrisisOnRoot(o.path))
  );
}

/** S-478: a link with the case its page was opened from, so the next page's case buttons stay with that case. */
export function withCase<H extends string | { params?: object }>(href: H, caseId: string | undefined): H {
  if (!caseId) return href;
  return (
    typeof href === "string"
      ? `${href}${href.includes("?") ? "&" : "?"}caseId=${encodeURIComponent(caseId)}`
      : { ...(href as object), params: { ...href.params, caseId } }
  ) as H;
}

/**
 * C1.3: true for the name of a crisis screen in its stack ("crisis/index", "crisis/[protocolId]": the OR tab's stack
 * and the v1.0.0 stack name them alike). The kit reads it from the screen's own route (Txt.tsx useBoldWeight), so a
 * text outside a screen, or on any other one, is not on a crisis screen.
 */
export const isCrisisScreen = (routeName: string | undefined): boolean => routeName !== undefined && /^crisis\//.test(routeName);

/**
 * C3.1: true for a link to a crisis page, the list or a protocol, on the OR tab or of v1.0.0, whatever kind of row or chip
 * holds it (features/CrisisWay.tsx). Read from the path itself: the catalog's "Crisis protocols" is a tool.
 */
export function leadsToCrisis(href: string | { pathname?: string } | null | undefined): boolean {
  const path = typeof href === "string" ? href : href?.pathname;
  return path !== undefined && /\/crisis(?=[/?#]|$)/.test(path);
}
