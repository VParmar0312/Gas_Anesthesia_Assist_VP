/**
 * The v1.0.0 pediatric vital-sign table, moved out of app/appstore/pediatric.tsx verbatim (V-calc, 5 Dec 2026) so it
 * can be tested. Checked against M&M 7e ch 42, Table 42–2 (source mm7-ch42): the book's mean values for a neonate,
 * 12 months, 3 years and 12 years each fall inside v1's range for that age band. Unchanged (D-12).
 */
export const VITAL_SIGNS: { ageLabel: string; minAge: number; maxAge: number; hr: string; rr: string; sbp: string; dbp: string }[] = [
  { ageLabel: 'Neonate (0–28d)', minAge: 0, maxAge: 0.08, hr: '100–160', rr: '30–60', sbp: '60–90', dbp: '30–60' },
  { ageLabel: 'Infant (1–12 mo)', minAge: 0.08, maxAge: 1, hr: '100–160', rr: '25–50', sbp: '70–100', dbp: '50–65' },
  { ageLabel: 'Toddler (1–2 yr)', minAge: 1, maxAge: 3, hr: '90–150', rr: '20–30', sbp: '80–110', dbp: '50–80' },
  { ageLabel: 'Preschool (3–5 yr)', minAge: 3, maxAge: 6, hr: '80–120', rr: '20–25', sbp: '80–115', dbp: '55–78' },
  { ageLabel: 'School age (6–12 yr)', minAge: 6, maxAge: 13, hr: '70–110', rr: '18–22', sbp: '90–120', dbp: '60–80' },
  { ageLabel: 'Adolescent (>12 yr)', minAge: 13, maxAge: 99, hr: '60–100', rr: '12–18', sbp: '100–135', dbp: '60–85' },
];
