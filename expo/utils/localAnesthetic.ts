/**
 * G-12: local anesthetic maximum by product, showing both limits (D-14): the mg/kg maximum (Morgan & Mikhail 7e Table
 * 16–3) and the recommended maximum single dose in mg (Barash 9e Table 22–9), and the lower of the two. Both books
 * warn that such tables depend on the patient, block site and injection rate, and that mixtures are additive.
 */
import { InputError } from "./calculations";

export const localProducts = {
  "Lidocaine, plain": { mgPerKg: 4.5, capMg: 300 },
  "Lidocaine with epinephrine": { mgPerKg: 7, capMg: 500 },
  "Mepivacaine, plain": { mgPerKg: 4.5, capMg: 400 },
  "Mepivacaine with epinephrine": { mgPerKg: 7, capMg: 500 },
  "Bupivacaine, plain": { mgPerKg: 3, capMg: 175 },
  "Bupivacaine with epinephrine": { mgPerKg: 3, capMg: 225 },
  "Ropivacaine, infiltration or epidural": { mgPerKg: 3, capMg: 200 },
  "Ropivacaine, peripheral nerve block": { mgPerKg: 3, capMg: 250 },
  "Chloroprocaine, plain": { mgPerKg: 12, capMg: 800 },
  "Chloroprocaine with epinephrine": { mgPerKg: 12, capMg: 1000 },
} as const;
export type LocalProduct = keyof typeof localProducts;

export function localMaximum(
  weightKg: number,
  product: LocalProduct,
  percent: number,
) {
  if (!Number.isFinite(weightKg) || weightKg <= 0)
    throw new InputError("Weight must be a positive number.");
  if (!Number.isFinite(percent) || percent <= 0)
    throw new InputError("Concentration must be a positive number.");
  const p = localProducts[product];
  if (!p) throw new InputError("Choose a product.");
  const byWeight = p.mgPerKg * weightKg;
  const lower = Math.min(byWeight, p.capMg);
  const mgPerMl = percent * 10;
  return {
    byWeightMg: byWeight,
    capMg: p.capMg,
    lowerMg: lower,
    limitedBy:
      byWeight <= p.capMg ? ("mg/kg" as const) : ("absolute cap" as const),
    volumeMl: lower / mgPerMl,
  };
}

/**
 * G-41: two local anesthetics in one plan. Each dose is expressed as a fraction of its own maximum (the lower of the
 * mg/kg and mg limits); the fractions add, because the toxic effects of mixtures are additive (M&M 7e ch 16).
 */
export function blockPlan(
  weightKg: number,
  a: { product: LocalProduct; percent: number; ml: number },
  b?: { product: LocalProduct; percent: number; ml: number },
) {
  const part = (x: { product: LocalProduct; percent: number; ml: number }) => {
    if (!Number.isFinite(x.ml) || x.ml < 0)
      throw new InputError("Volume must be zero or more.");
    const max = localMaximum(weightKg, x.product, x.percent).lowerMg;
    const mg = x.percent * 10 * x.ml;
    return { product: x.product, mg, maxMg: max, fraction: mg / max };
  };
  const parts = [part(a), ...(b && b.ml > 0 ? [part(b)] : [])];
  return { parts, total: parts.reduce((s, p) => s + p.fraction, 0) };
}
