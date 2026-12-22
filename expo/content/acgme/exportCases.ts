/**
 * D-35: export of the ACGME-shaped cases. CSV (spreadsheet-safe), JSON (complete backup) and a printable credentialing
 * summary (HTML: open it and use Print > Save as PDF; a native PDF is D-35a). Private fields (label, note, tags,
 * complications) go into the CSV only when the resident asks, are always in the JSON backup, and never in the summary.
 */
import { independence } from "./independence";
import { AcgmeCase } from "./caseModel";
import { countsTowardLabels } from "./explainLabels";
import { rules } from "./rules";
import { withoutSamples } from "../sample";
import { localDate } from "../serviceDay";

/** CSV cell: quoted, quotes doubled, and a leading = + - @ tab or CR neutralised so a spreadsheet never runs it. */
export function csvCell(value: unknown): string {
  const str = value === undefined || value === null ? "" : String(value);
  return `"${/^[=+@\-\t\r]/.test(str) ? "'" : ""}${str.replace(/"/g, '""')}"`;
}

/** The CSV's header; the import knows Gas's own export by it (caseImport.ts, S-299). */
export const csvColumns = (includePrivate: boolean): string[] => [
  "case_id",
  "date",
  "year_in_program",
  "kind",
  "age_band",
  "site",
  "attending",
  "asa",
  "emergency",
  "anesthesia",
  "category",
  "life_threatening",
  "difficult_airway",
  "pain_entry",
  "counts_toward",
  "to_confirm",
  ...(includePrivate
    ? ["private_label", "private_note", "tags", "complications"]
    : []),
];

export function acgmeCasesCsv(
  cases: AcgmeCase[],
  includePrivate = false,
): string {
  const head = csvColumns(includePrivate);
  // U3.7 (S-083): the welcome sample is never exported (CSV, backup or summary).
  const rows = [...withoutSamples(cases)]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((c) => {
      const p = c.kind === "procedure" ? c : undefined;
      return [
        c.caseId,
        c.date,
        c.yearInProgram,
        c.kind,
        c.ageBand,
        c.site,
        c.attending,
        p?.asa ?? "",
        p ? (p.emergency ? "E" : "") : "",
        p?.anesthesia.join("; ") ?? "",
        p?.category ?? "",
        p?.lifeThreatening ?? "",
        p?.difficultAirway ?? "",
        c.kind === "pain" ? c.pain : "",
        countsTowardLabels(c).join("; "),
        (c.reconcile ?? []).join("; "),
        ...(includePrivate
          ? [
              c.procedure ?? "",
              c.note ?? "",
              (c.tags ?? []).join("; "),
              (c.complications ?? []).join("; "),
            ]
          : []),
      ];
    });
  return [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function acgmeCasesJson(cases: AcgmeCase[], now: Date): string {
  return JSON.stringify(
    {
      format: "gas-acgme-cases",
      version: 1,
      exportedAt: now.toISOString(),
      cases: withoutSamples(cases),
    },
    null,
    2,
  );
}

const esc = (s: unknown) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        ch
      ]!,
  );

/** A printable summary for credentialing: counts against each minimum, then every case. No private fields. */
export function credentialingHtml(
  cases: AcgmeCase[],
  requirements: {
    ruleId: string;
    title: string;
    minimum: number;
    completed: number;
  }[],
  now: Date,
): string {
  cases = withoutSamples(cases);
  const minRows = requirements
    .map((r) => {
      const pr = rules.minimums.find((m) => m.id === r.ruleId)?.pr ?? "";
      return `<tr><td>${esc(r.title)}</td><td>${esc(pr)}</td><td class="n">${r.completed}</td><td class="n">${r.minimum}</td></tr>`;
    })
    .join("");
  const caseRows = [...cases]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((c) => {
      const what =
        c.kind === "pain"
          ? c.pain
          : [
              c.category,
              c.anesthesia.join(" + "),
              `ASA ${c.asa}${c.emergency ? "E" : ""}`,
            ]
              .filter(Boolean)
              .join(" · ");
      return `<tr><td>${esc(c.date)}</td><td>${esc(c.caseId)}</td><td>${esc(c.ageBand)}</td><td>${esc(what)}</td><td>${esc(c.site)}</td><td>${esc(c.attending)}</td></tr>`;
    })
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Case experience summary</title>
<style>body{font:12px -apple-system,Helvetica,Arial,sans-serif;margin:24px;color:#111}h1{font-size:18px}h2{font-size:14px;margin-top:20px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:4px 6px;text-align:left}td.n{text-align:right}
@media print{body{margin:0}}</style></head><body>
<h1>Case experience summary</h1>
<p>${cases.length} cases logged in Gas, exported ${esc(localDate(now))}. ${independence} The program director verifies case logs.</p>
<h2>ACGME minimum experiences (${esc(rules.source.title)}, effective ${esc(rules.source.effective)})</h2>
<table><tr><th>Minimum</th><th>PR</th><th>Logged</th><th>Required</th></tr>${minRows}</table>
<h2>Cases</h2>
<table><tr><th>Date</th><th>Case ID</th><th>Age</th><th>Case</th><th>Site</th><th>Attending</th></tr>${caseRows}</table>
</body></html>`;
}
