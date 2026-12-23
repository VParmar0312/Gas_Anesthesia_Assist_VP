/**
 * S-095: which case setups are logged as a case that counts toward each minimum, asked of the app itself: each setup's
 * names become a case as Start a case makes it, and minimumsCountedBy says what its category counts toward. A name says
 * which operation it is, not which anesthetic is given, so only the category is read, never the technique (spinal, epidural and
 * block come from the starters). A name can also be misread, so a setup is named only when its title counts, at least
 * two of its other names count toward the same minimum, and no name reads as another. Open intracerebral setups first (S-240), then
 * the most agreeing names.
 */
import { minimumsCountedBy, type AcgmeCase } from "../content/acgme/caseModel";
import { rules } from "../content/acgme/rules";
import { caseSetupIndex } from "../content/caseSetupIndex";
import { startFromText } from "../content/caseWorkspace";

/** The case Gas makes from a name, as Start a case does. */
export function caseNamed(name: string): AcgmeCase | undefined {
  const made = startFromText(name, "2026-07-01", { yearInProgram: 1, site: "" }, [], "x", new Date(0), () => undefined, (id) => id, () => []);
  return made?.case.draft;
}

/** The case with its category alone: what the operation counts toward whatever the anesthetic, age and severity. */
const operation = (c: AcgmeCase): AcgmeCase =>
  c.kind === "procedure" ? { ...c, anesthesia: ["General"], ageBand: "12 to <65 years", lifeThreatening: "None" } : c;

export function deriveSetups(): { setups: Record<string, string[]>; open: string[] } {
  const found: { id: string; counts: string[]; open: boolean; agree: number }[] = [];
  for (const setup of caseSetupIndex) {
    const read = (name: string) => {
      const c = caseNamed(name);
      return c ? { counts: minimumsCountedBy(operation(c)), open: c.kind === "procedure" && !!c.category?.startsWith("Intracerebral, open") } : undefined;
    };
    const title = read(setup.title.replace(/: case setup$/, ""));
    if (!title?.counts.length) continue;
    const others = setup.aliases.map(read).filter((r) => r?.counts.length);
    if (others.length < 2 || others.some((r) => r!.counts.join() !== title.counts.join())) continue;
    found.push({ id: setup.id, ...title, agree: others.length });
  }
  found.sort((a, b) => Number(b.open) - Number(a.open) || b.agree - a.agree || a.id.localeCompare(b.id));
  const naming = (ruleId: string) => found.filter((f) => f.counts.includes(ruleId));
  return {
    setups: Object.fromEntries(rules.minimums.map((m) => [m.id, naming(m.id).map((f) => f.id)] as const).filter(([, ids]) => ids.length)),
    open: found.filter((f) => f.open).map((f) => f.id),
  };
}

export const minimumSetupsFile = (): string => {
  const { setups, open } = deriveSetups();
  return `/**
 * S-095: written by \`npm run gen:minimum-setups\`; do not edit. The case setups whose case counts toward each minimum
 * (scripts/minimumSetups.ts says how). tests/guidance-s095.test.ts fails while this is out of date.
 */
export const minimumSetups: Readonly<Record<string, readonly string[]>> = ${JSON.stringify(setups, null, 2)};

/** S-240: those whose intracerebral case is an open one. */
export const openBrainSetups: readonly string[] = ${JSON.stringify(open, null, 2)};
`;
};
