/** G-22, G-23 (Morgan & Mikhail 7e ch 8 and ch 2). */
import { InputError } from "./calculations";

const check = (v: number, name: string, min: number, max: number) => {
  if (!Number.isFinite(v) || v < min || v > max)
    throw new InputError(`${name}: enter ${min}–${max}.`);
};

/**
 * M&M 7e ch 8: MAC falls about 6% per decade of age, whatever the volatile agent. Applied per decade from the age the
 * entered MAC value refers to (0.94 per decade, compounded).
 */
export function ageAdjustedMac(mac: number, referenceAge: number, age: number) {
  check(mac, "MAC", 0.01, 200);
  check(referenceAge, "Reference age", 0, 100);
  check(age, "Age", 0, 110);
  return mac * Math.pow(0.94, (age - referenceAge) / 10);
}

/**
 * M&M 7e ch 2: cylinder content falls in proportion to its pressure (oxygen, a gas; not nitrous oxide, a liquid).
 * Liters left = full capacity × (pressure / full pressure); minutes = liters / flow.
 */
export function cylinderMinutes(
  pressurePsig: number,
  flowLMin: number,
  capacityL: number,
  fullPsig: number,
) {
  check(pressurePsig, "Cylinder pressure", 0, 3000);
  check(flowLMin, "Flow", 0.1, 100);
  check(capacityL, "Full capacity", 1, 10000);
  check(fullPsig, "Full pressure", 100, 3000);
  const liters = capacityL * (pressurePsig / fullPsig);
  return { liters, minutes: liters / flowLMin };
}
