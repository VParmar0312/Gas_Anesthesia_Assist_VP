/**
 * U4.7 (S-091): the views of app/appstore/calculators.tsx (its CalcTab keys and tab labels, unchanged, D-12). The Tools
 * screen lists them as rows, each linking with ?tab= to its view; the calculators screen reads ?tab= as its first view.
 * Kept apart from toolGroups.ts so the v1 screen does not import the catalog.
 */
export const calculatorViews = [
  { tab: "weight", title: "Weight" },
  { tab: "fluids", title: "Fluids" },
  { tab: "blood", title: "Blood" },
  { tab: "local", title: "Local" },
  { tab: "mac", title: "MAC" },
  { tab: "ponv", title: "PONV" },
  { tab: "drip", title: "Drip" },
  { tab: "abx", title: "Antibiotic" },
] as const;

export type CalculatorView = (typeof calculatorViews)[number];

/** The view the calculators screen opens on: the ?tab= value when it names a view, otherwise Weight, as before. */
export const initialCalcTab = (tab: string | string[] | undefined): CalculatorView["tab"] =>
  calculatorViews.find((v) => v.tab === tab)?.tab ?? "weight";
