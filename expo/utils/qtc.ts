/**
 * G-19: QT correction for heart rate.
 *
 * Source: Vandenberk et al., "Which QT correction formulae to use for QT monitoring?", J Am Heart Assoc
 * 2016;5:e003264 (doi 10.1161/JAHA.116.003264; PMC4937268). Formulae with QT and RR in seconds:
 *   Bazett      QT / RR^(1/2)
 *   Fridericia  QT / RR^(1/3)
 *   Framingham  QT + 0.154 (1 − RR)
 *   Hodges      QT + 0.00175 (HR − 60)            (HR = 60 / RR)
 *   Rautaharju  QT − 0.185 (RR − 1) + k, k = 0.006 s for men, 0 for women
 * In 6,609 patients in sinus rhythm, QRS ≤ 120 ms and HR < 90 bpm, Fridericia and Framingham corrected best and Bazett
 * worst (overcorrects at high rates: QTcB exceeded QTcFri by 24 ms at 80–90 bpm). The clinical standards the paper
 * applies are 450 ms for men and 470 ms for women.
 */
export type Sex = "Male" | "Female";

export function qtc(qtMs: number, heartRate: number, sex: Sex) {
  if (!(qtMs > 0 && heartRate > 0))
    throw Error("Enter QT and heart rate above 0.");
  const qt = qtMs / 1000;
  const rr = 60 / heartRate;
  const ms = (s: number) => s * 1000;
  return {
    rrMs: ms(rr),
    bazett: ms(qt / Math.sqrt(rr)),
    fridericia: ms(qt / Math.cbrt(rr)),
    framingham: ms(qt + 0.154 * (1 - rr)),
    hodges: ms(qt + 0.00175 * (heartRate - 60)),
    rautaharju: ms(qt - 0.185 * (rr - 1) + (sex === "Male" ? 0.006 : 0)),
    limit: sex === "Male" ? 450 : 470,
  };
}
