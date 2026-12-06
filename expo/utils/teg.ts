/**
 * G-39a: TEG-guided therapy in liver transplantation, as published in Jaffe 6e section 7.12, Table 7.12-3 (from Kang
 * et al., Anesth Analg 1985) with the normal values of Figure 7.12-9. Classic native-blood TEG in liver transplantation
 * only: thresholds differ by device and activator (kaolin or rapid TEG, ROTEM EXTEM/INTEM/FIBTEM), so this is not
 * applied to other tests or settings (row G-39b).
 */
import { InputError } from "./calculations";

export type TegInput = {
  /** Reaction time R, min (normal 6–8). */
  rMin: number;
  /** Maximum amplitude MA, mm (normal 50–70). */
  maMm: number;
  /** Clot formation rate α, degrees (normal > 50). */
  alphaDeg: number;
  /** Whole blood clot lysis time F, min (normal > 300). */
  lysisMin: number;
};

export type TegFinding = { finding: string; tableSays: string };

export const TEG_NORMALS =
  "R 6–8 min; R + K 10–12 min; α > 50°; MA 50–70 mm; A60/MA > 85%; F > 300 min";

export function tegLiverTransplant(t: TegInput): TegFinding[] {
  for (const [k, v] of Object.entries(t))
    if (!Number.isFinite(v) || v < 0)
      throw new InputError(`${k} must be a number of 0 or more.`);
  const out: TegFinding[] = [];
  if (t.rMin > 15)
    out.push({
      finding: `R ${t.rMin} min is over 15 min (prolonged reaction time)`,
      tableSays: "FFP 2 units",
    });
  if (t.maMm < 40)
    out.push({
      finding: `MA ${t.maMm} mm is under 40 mm (small maximum amplitude)`,
      tableSays: "Platelets 10 units",
    });
  if (t.alphaDeg < 40 && t.maMm >= 50)
    out.push({
      finding: `α ${t.alphaDeg}° is under 40° with a normal MA (persistent slow clot formation)`,
      tableSays: "Cryoprecipitate 6–12 units",
    });
  if (t.lysisMin < 60)
    out.push({
      finding: `F ${t.lysisMin} min is under 60 min (severe fibrinolysis)`,
      tableSays: "ε-Aminocaproic acid 1 g",
    });
  return out;
}
