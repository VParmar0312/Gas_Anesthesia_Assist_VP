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
