/**
 * Agents offered in the 2.0 anticoagulation checklist. Choosing one shows its rows of the sourced table
 * (content/anticoagulants.ts, ASRA 5th edition) through v1AnticoagRowsFor; every table row is reachable from here.
 */
export const antithrombotics = [
  { name: "Apixaban", aliases: "Eliquis", class: "Direct factor Xa inhibitor" },
  {
    name: "Rivaroxaban",
    aliases: "Xarelto",
    class: "Direct factor Xa inhibitor",
  },
  { name: "Edoxaban", aliases: "Savaysa", class: "Direct factor Xa inhibitor" },
  {
    name: "Dabigatran",
    aliases: "Pradaxa",
    class: "Direct thrombin inhibitor",
  },
  {
    name: "Enoxaparin",
    aliases: "Lovenox",
    class: "Low molecular weight heparin",
  },
  { name: "Heparin", aliases: "UFH", class: "Unfractionated heparin" },
  { name: "Warfarin", aliases: "Coumadin", class: "Vitamin K antagonist" },
  { name: "Clopidogrel", aliases: "Plavix", class: "P2Y12 inhibitor" },
  { name: "Prasugrel", aliases: "Effient", class: "P2Y12 inhibitor" },
  { name: "Ticagrelor", aliases: "Brilinta", class: "P2Y12 inhibitor" },
  {
    name: "Fondaparinux",
    aliases: "Arixtra",
    class: "Indirect factor Xa inhibitor",
  },
  { name: "Aspirin", aliases: "ASA", class: "Antiplatelet" },
  { name: "NSAID", aliases: "Nonsteroidal anti-inflammatory", class: "NSAID" },
  { name: "Cilostazol", aliases: "Pletal", class: "Phosphodiesterase III inhibitor" },
  { name: "Cangrelor", aliases: "Kengreal", class: "Intravenous P2Y12 inhibitor" },
  { name: "GP IIb/IIIa inhibitor", aliases: "Abciximab, eptifibatide, tirofiban", class: "Glycoprotein IIb/IIIa antagonist" },
  { name: "Parenteral thrombin inhibitor", aliases: "Argatroban, bivalirudin, desirudin", class: "Direct thrombin inhibitor (IV/SC)" },
  { name: "Thrombolytic", aliases: "Alteplase, tenecteplase", class: "Fibrinolytic" },
  { name: "Herbal", aliases: "Garlic, ginkgo, ginseng", class: "Herbal medicine" },
] as const;
export interface AnticoagScenario {
  drug: string;
  dose: string;
  doseClass: string;
  renal: string;
  lastDose: string;
  event: string;
  technique: string;
  catheter: string;
  modifiers: string;
}
export const emptyScenario: AnticoagScenario = {
  drug: "",
  dose: "",
  doseClass: "",
  renal: "",
  lastDose: "",
  event: "",
  technique: "",
  catheter: "",
  modifiers: "",
};
export function scenarioMissing(s: AnticoagScenario) {
  return Object.entries(s)
    .filter(([, value]) => !value.trim())
    .map(([key]) => key);
}
export const anticoagEvents = [
  "Needle / catheter placement",
  "Catheter removal",
  "Postoperative restart",
];
