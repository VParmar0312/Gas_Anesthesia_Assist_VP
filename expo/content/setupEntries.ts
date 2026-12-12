import type { Entry, Section } from "./catalog";
import type { CaseSetup } from "./caseSetups";
import { caseSetupIndex, SETUP_SECTIONS } from "./caseSetupIndex";

let byId: Map<string, CaseSetup> | undefined;

/**
 * B-40: the full setup (index plus section text). The first call loads `caseSetups.ts` and its 1.8 MB of text;
 * start-up screens never call it. A static import here would put that text back on the start-up path, hence the
 * require (Metro runs a module the first time it is required).
 */
export function setupById(id: string): CaseSetup | undefined {
  if (!byId) {
    const { caseSetups } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("./caseSetups") as typeof import("./caseSetups");
    byId = new Map(caseSetups.map((s) => [s.id, s]));
  }
  return byId.get(id);
}

const sections = (id: string, from: number, to?: number): Section[] => {
  const s = setupById(id);
  return s
    ? SETUP_SECTIONS.slice(from, to).map(([k, title]) => ({
        title,
        body: s[k],
      }))
    : [];
};

/** Library procedure entries. `quick` and `learn` are read only on a setup's page, so they load on first read. */
export const setupEntries: Entry[] = caseSetupIndex.map((s) => {
  const entry = {
    id: s.id,
    kind: "procedure",
    title: s.title,
    summary: s.summary,
    aliases: [
      ...s.aliases,
      "case setup",
      // M-17: a setup with no Jaffe section (labor epidural, sourced to Chestnut) gets no "Jaffe " alias.
      ...(s.jaffeSection ? [`Jaffe ${s.jaffeSection}`] : []),
    ],
    sources: s.sources,
    related: s.related,
  } as Entry;
  let quick: Section[] | undefined, learn: Section[] | undefined;
  Object.defineProperties(entry, {
    quick: { enumerable: true, get: () => (quick ??= sections(s.id, 0, 5)) },
    learn: { enumerable: true, get: () => (learn ??= sections(s.id, 5)) },
  });
  return entry;
});

/**
 * E-19 (J-K01): the procedure primer for a case, from the setup's "Procedure at a glance" (Jaffe 6e: indication,
 * position, duration, blood loss, pain score). Called only when the resident opens it, so the setup text still loads
 * on first use rather than at start-up (B-40).
 */
export function procedurePrimer(
  id: string,
):
  | { title: string; text: string; positioning: string; section: string }
  | undefined {
  const s = setupById(id);
  if (!s?.procedure) return undefined;
  return {
    title: s.title.replace(/: case setup$/, ""),
    text: s.procedure,
    positioning: s.positioning ?? "",
    section: s.jaffeSection ? `Jaffe 6e, section ${s.jaffeSection}` : "",
  };
}
