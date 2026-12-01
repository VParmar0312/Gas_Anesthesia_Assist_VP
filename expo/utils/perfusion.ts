/** G-18: perfusion pressures as pure functions (mm Hg). */
import { InputError } from "./calculations";

const check = (v: number, name: string, min: number, max: number) => {
  if (!Number.isFinite(v) || v < min || v > max)
    throw new InputError(`${name}: enter ${min}–${max}.`);
};

/** M&M 7e ch 26: CPP = MAP − ICP, or MAP − CVP when CVP is greater than ICP. */
export function cerebralPerfusion(map: number, icp: number, cvp: number) {
  check(map, "Mean arterial pressure", 1, 250);
  check(icp, "Intracranial pressure", 0, 100);
  check(cvp, "Central venous pressure", 0, 60);
  const downstream = Math.max(icp, cvp);
  return { cpp: map - downstream, uses: cvp > icp ? "CVP" : "ICP" } as const;
}

/** M&M 7e ch 20: left coronary perfusion pressure = arterial diastolic pressure − LVEDP. */
export function coronaryPerfusion(dbp: number, lvedp: number) {
  check(dbp, "Diastolic pressure", 0, 250);
  check(lvedp, "Left ventricular end-diastolic pressure", 0, 60);
  return dbp - lvedp;
}
