import type { AcgmeCase } from "../../content/acgme/caseModel";

/**
 * U2.6 fix (S-006): the name Today's Repeat last button shows for the last case: the resident's own short procedure
 * label when there is one, else the ACGME category (or the pain entry), else the anesthesia. One name only, so the
 * button stays short on the first screen; the rest of the case stays in the spoken label and on the confirm card.
 */
export function repeatName(c: AcgmeCase): string {
  const own = c.procedure?.trim();
  if (own) return own;
  if (c.kind === "pain") return c.pain;
  return c.category ?? (c.anesthesia.join(" + ") || "last case");
}

/**
 * The visible title ("Repeat last · Vaginal delivery") and the spoken label, which starts with the same words (WCAG
 * 2.5.3, label in name) and adds every other part of the one-line summary, so what a hold logs is still said.
 */
export function repeatLabels(
  c: AcgmeCase,
  summaryLine: string,
): { title: string; label: string } {
  const name = repeatName(c);
  const title = `Repeat last · ${name}`;
  const rest = summaryLine.split(" · ").filter((part) => part && part !== name);
  return { title, label: [title, ...rest].join(" · ") };
}
