/**
 * D-21: mock ACGME pages for filing tests, built only from the field map (ADR-001 §10: "never copied from ACGME's
 * HTML"). The pages are deliberately unlike Gas: element ids are opaque (f1, f2, …), option values are codes, and
 * the procedure and pain sections switch on the Body choice, so a fill script has to work by visible label exactly as
 * it must on the live form. Options the map leaves to the page ("page") get synthetic test labels, which are not the
 * ACGME's labels.
 */
import { FieldMap, MapField } from "../../content/acgme/fieldmap";

export type ProgramLists = {
  sites: string[];
  attendings: string[];
  /** S-357: the attending (by index) the page opens with already chosen; none by default. */
  chosen?: number;
};

/** Synthetic option labels for fields whose real options are not known before D-31. Test-only. */
export const pageOptions: Record<string, string[]> = {
  airwayTechnique: ["Technique A", "Technique B", "Technique C"],
  vascularAccess: ["Access A", "Access B"],
  monitoring: ["Monitor A", "Monitor B"],
  neuraxialSite: ["Site A", "Site B"],
  blockSite: ["Block A", "Block B"],
};

export const PATHS = {
  signIn: "/mock/Account/SignIn",
  entry: "/mock/CaseLogs/CaseEntry",
  list: "/mock/CaseLogs/List",
} as const;

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

function optionsFor(f: MapField, lists: ProgramLists): string[] {
  if (Array.isArray(f.options)) return f.options;
  if (f.options === "program")
    return f.id === "site" ? lists.sites : lists.attendings;
  return pageOptions[f.id] ?? [];
}

function control(f: MapField, n: number, lists: ProgramLists): string {
  const id = `f${n}`;
  const opts = optionsFor(f, lists);
  switch (f.type) {
    case "text":
    case "date":
      return `<div class="row"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${id}" type="${f.type}"></div>`;
    case "select":
      return `<div class="row"><label for="${id}">${esc(f.label)}</label><select id="${id}" name="${id}"><option value="">Select…</option>${opts
        .map(
          (o, i) =>
            `<option value="o${i}"${f.id === "attending" && i === lists.chosen ? " selected" : ""}>${esc(o)}</option>`,
        )
        .join("")}</select></div>`;
    case "radio":
    case "checkbox":
      return `<fieldset id="${id}"><legend>${esc(f.label)}</legend>${opts
        .map(
          (o, i) =>
            `<label><input type="${f.type}" name="${id}" value="o${i}">${esc(o)}</label>`,
        )
        .join("")}</fieldset>`;
  }
}

/** The case entry page. `formNames` maps each opaque name back to the map field and option labels (server side). */
export function entryPage(
  map: FieldMap,
  lists: ProgramLists,
): {
  html: string;
  formNames: Record<string, { field: MapField; options: string[] }>;
} {
  const formNames: Record<string, { field: MapField; options: string[] }> = {};
  const section = (where: MapField["appliesTo"]) =>
    map.fields
      .map((f, i) => ({ f, n: i + 1 }))
      .filter(({ f }) => f.appliesTo === where)
      .map(({ f, n }) => {
        formNames[`f${n}`] = { field: f, options: optionsFor(f, lists) };
        return control(f, n, lists);
      })
      .join("\n");
  const bodyName = `f${map.fields.findIndex((f) => f.id === "body") + 1}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Case Entry (mock)</title></head>
<body><h1>Case Entry</h1><p class="mock">Mock page for Gas tests; built from field map v${map.version}.</p>
<form method="post" action="${PATHS.entry}">
<section data-body="both">${section("both")}</section>
<section data-body="Procedures" hidden>${section("procedure")}</section>
<section data-body="Pain" hidden>${section("pain")}</section>
<button type="submit">Submit</button>
</form>
<script>
document.querySelectorAll('input[name="${bodyName}"]').forEach(function (r) {
  r.addEventListener('change', function () {
    var chosen = r.parentElement.textContent.trim();
    document.querySelectorAll('section[data-body]').forEach(function (s) {
      var b = s.getAttribute('data-body');
      s.hidden = !(b === 'both' || b === chosen);
    });
  });
});
</script></body></html>`;
  return { html, formNames };
}

export const signInPage =
  () => `<!doctype html><html><head><meta charset="utf-8"><title>Sign in (mock)</title></head>
<body><h1>Sign in</h1><form method="post" action="${PATHS.signIn}">
<label for="u">User name</label><input id="u" name="u" autocomplete="username">
<label for="p">Password</label><input id="p" name="p" type="password" autocomplete="current-password">
<button type="submit">Sign in</button></form></body></html>`;

export type MockEntry = {
  caseNumber: string;
  values: Record<string, string | string[]>;
};

/** The resident's case list, as read back after Submit (ADR-001 §3.8). Columns are labels from the map. */
export function listPage(map: FieldMap, entries: MockEntry[]): string {
  const cols = ["Case ID", "Case Date", "Patient Age", "Body"];
  const rows = entries
    .map(
      (e) =>
        `<tr data-case-number="${esc(e.caseNumber)}"><td>${esc(e.caseNumber)}</td>${cols
          .map((c) => {
            const v = e.values[c];
            return `<td>${esc(Array.isArray(v) ? v.join(", ") : (v ?? ""))}</td>`;
          })
          .join("")}</tr>`,
    )
    .join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Case List (mock)</title></head>
<body><h1>Case List</h1><p class="mock">Field map v${map.version}</p><table><thead><tr><th>Case Number</th>${cols
    .map((c) => `<th>${esc(c)}</th>`)
    .join("")}</tr></thead><tbody>
${rows}
</tbody></table></body></html>`;
}
