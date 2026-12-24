// V-D52l: the sources each v1 crisis protocol was checked against, shown in a Sources panel under its steps.
// The v1 protocol text stays in content/appstore/crisisProtocols.v1.ts (D-12); this map only adds citations.
// Each id names a source the verification rows actually read (tests/crisis-v1-textbook.test.ts, V-D52a–c).
export const crisisV1Sources: Record<string, string[]> = {
  "malignant-hyperthermia": ["gaba3e", "mm7-ch52", "mh", "lit-rosenberg2015", "lit-jsa-mh2025"],
  last: ["gaba3e", "mm7-ch16", "lit-leesohn2023"],
  anaphylaxis: ["gaba3e"],
  "failed-airway": ["gaba3e", "das-2015"],
  mtp: ["gaba3e", "lit-crash2-2010"],
  hypoxia: ["gaba3e", "lit-laan2016"],
  "high-spinal": ["gaba3e"],
  "cardiac-arrest-or": ["gaba3e"],
  "pulmonary-embolism": ["gaba3e", "lit-raschke1993"],
  "or-fire": ["gaba3e"],
  "bronchospasm-severe": ["gaba3e", "mm7-ch13", "lit-kew2014"],
  "difficult-extubation": ["mm7-ch19", "lit-anene1996", "lit-khemani2009"],
  "venous-air-embolism": ["gaba3e"],
};
