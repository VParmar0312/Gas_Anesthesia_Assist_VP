/**
 * G-30: fresh gas flow and carbon footprint.
 *
 * Source: Miller's Basics of Anesthesia 8e ch 49 (Anesthesia and Environmental Health).
 * - Table 49.2: driving equivalent in miles per hour of anesthetic at fresh gas flows of 0.5, 1, 2 and 5 L/min, at
 *   1 MAC (N₂O at 0.6 MAC); a car emits about 400 g CO₂ per mile (footnote d), so kg CO₂e = miles × 0.4. GWP100 and
 *   atmospheric lifetime per agent. The table prints no sevoflurane value at 0.5 L/min.
 * - Text: low-flow anesthesia is most commonly FGF < 1 L/min, minimal flow < 0.5 L/min.
 * - Box 49.1: maintenance oxygen flow = estimated O₂ consumption 5 mL/kg/min, + 200 mL/min if the sidestream analyzer's
 *   sample gas does not return to the circuit, + 100 mL/min for leaks; then reduce in 50 mL/min steps until FiO₂ falls.
 *
 * Between printed flows the miles are interpolated linearly; outside them (and for sevoflurane below 1 L/min) they are
 * scaled in proportion to flow from the nearest printed value. The printed columns are themselves close to
 * proportional to flow (desflurane 93, 190, 378, 939).
 */

export type Agent =
  "Desflurane" | "Sevoflurane" | "Isoflurane" | "Nitrous oxide";

const FLOWS = [0.5, 1, 2, 5] as const;

export const AGENT_TABLE: Record<
  Agent,
  {
    /** Miles per hour at 0.5, 1, 2, 5 L/min; null where the table prints a dash. */
    miles: readonly (number | null)[];
    gwp100: string;
    lifetime: string;
    mac: string;
  }
> = {
  Desflurane: {
    miles: [93, 190, 378, 939],
    gwp100: "1790–2540",
    lifetime: "10.8–14 years",
    mac: "1 MAC",
  },
  Sevoflurane: {
    miles: [null, 4, 8, 19],
    gwp100: "130–216",
    lifetime: "1.1–2.2 years",
    mac: "1 MAC",
  },
  Isoflurane: {
    miles: [4, 8, 15, 38],
    gwp100: "491–510",
    lifetime: "3.2–3.5 years",
    mac: "1 MAC",
  },
  "Nitrous oxide": {
    miles: [29, 57, 112, 282],
    gwp100: "265–298",
    lifetime: "114–121 years",
    mac: "0.6 MAC",
  },
};

export const KG_CO2_PER_MILE = 0.4;

/** Driving-equivalent miles for one hour of the agent at `fgf` L/min, from Table 49.2. */
export function milesPerHour(agent: Agent, fgf: number): number {
  if (!(fgf > 0)) throw Error("Fresh gas flow must be above 0 L/min.");
  const pts: [number, number][] = [];
  FLOWS.forEach((f, i) => {
    const m = AGENT_TABLE[agent].miles[i];
    if (m !== null) pts.push([f, m]);
  });
  const [f0, m0] = pts[0];
  const [fN, mN] = pts[pts.length - 1];
  if (fgf <= f0) return (m0 * fgf) / f0;
  if (fgf >= fN) return (mN * fgf) / fN;
  for (let i = 0; i < pts.length - 1; i++) {
    const [fa, ma] = pts[i];
    const [fb, mb] = pts[i + 1];
    if (fgf >= fa && fgf <= fb)
      return ma + ((mb - ma) * (fgf - fa)) / (fb - fa);
  }
  throw Error("Flow outside the table.");
}

export function flowBand(fgf: number) {
  return fgf < 0.5
    ? "minimal flow (< 0.5 L/min)"
    : fgf < 1
      ? "low flow (< 1 L/min)"
      : "1 L/min or more";
}

export function footprint(agent: Agent, fgf: number, hours: number) {
  if (!(hours > 0)) throw Error("Duration must be above 0 h.");
  const miles = milesPerHour(agent, fgf) * hours;
  return { miles, kgCo2e: miles * KG_CO2_PER_MILE, band: flowBand(fgf) };
}

/** Box 49.1 starting maintenance O₂ flow in mL/min: 5 mL/kg/min + 100 leak (+ 200 if sample gas is not returned). */
export function maintenanceO2(weightKg: number) {
  const base = 5 * weightKg + 100;
  return { returned: base, notReturned: base + 200 };
}
