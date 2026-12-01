/**
 * D-27: does ACGME's form still match the field map? (ADR-001 §3.4, §5, §7.) Compared on the device before every
 * fill: each field that applies to the case must be found by its label with the same control type, and a field whose
 * options the map lists must offer exactly those options. Any difference means Gas does not fill; the resident gets
 * the copy-fields list instead. The hash is what a device may report for the daily health signal (no values).
 */
import { AcgmeCase } from "./caseModel";
import { FieldMap } from "./fieldmap";
import { FieldShape } from "./fillScript";

export function structureProblems(
  map: FieldMap,
  kind: AcgmeCase["kind"],
  shapes: Record<string, FieldShape>,
): string[] {
  const p: string[] = [];
  for (const f of map.fields) {
    if (f.appliesTo !== "both" && f.appliesTo !== kind) continue;
    const s = shapes[f.id];
    if (!s || !s.found) {
      // An optional field Gas does not fill may be absent; anything Gas fills must be there.
      if (f.required || f.from !== null) p.push(`${f.label}: not found`);
      continue;
    }
    if (s.type !== f.type) p.push(`${f.label}: was ${f.type}, now ${s.type}`);
    if (Array.isArray(f.options) && s.options) {
      const extra = s.options.filter(
        (o) => !(f.options as string[]).includes(o),
      );
      const gone = (f.options as string[]).filter(
        (o) => !s.options!.includes(o),
      );
      if (extra.length) p.push(`${f.label}: new option ${extra.join(", ")}`);
      if (gone.length) p.push(`${f.label}: option gone ${gone.join(", ")}`);
    }
  }
  return p;
}

/** FNV-1a over the sorted shapes (labels, types and option labels only). */
export function structureHash(shapes: Record<string, FieldShape>): string {
  const text = JSON.stringify(
    Object.keys(shapes)
      .sort()
      .map((k) => [
        k,
        shapes[k].found,
        shapes[k].type,
        shapes[k].options ? [...shapes[k].options!].sort() : null,
      ]),
  );
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** The copy-fields fallback (option D): every value Gas would have filled, as label and text. */
export function copyFields(
  intended: {
    label: string;
    value: string | string[] | null;
    action: string;
  }[],
): { label: string; text: string }[] {
  return intended
    .filter((v) => v.value !== null)
    .map((v) => ({
      label: v.label,
      text: Array.isArray(v.value) ? v.value.join("; ") : (v.value as string),
    }));
}
