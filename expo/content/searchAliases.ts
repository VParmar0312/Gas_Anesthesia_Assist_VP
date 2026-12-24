/**
 * S-087 (U4.3): extra words the Library search accepts for a catalog page, beside the page's own title and aliases.
 * services/search.ts merges these at search time; nothing here changes a page, a dose or the content hash
 * (content/drugs.ts and the catalog's own aliases are left as they are).
 *
 * Every row carries its source, and no alias is added from memory:
 * - a Gas file and line that already names the alias beside the drug ("expo/<path>:<line>"; tests/search.test.ts
 *   reads that line and checks the alias is on it), or
 * - a DailyMed label whose title names the brand with the generic ("DailyMed setid <uuid> rev <published date>"),
 *   looked up on 2026-12-21 with https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=<brand>.
 *
 * An abbreviation with two drug meanings has one row per drug, each with its own source; both then lead the results and
 * the keyboard's Search key opens neither (S-217, services/librarySearch.ts leadingDrugs and drugsSharing). A brand the
 * label search did not find (Adenocard, Primacor, Nitropress on 2026-12-21) and a short form no Gas line defines (NTG,
 * SNP) have no row; Toradol's is from its FDA approval record (S-430).
 */
export type SearchAlias = { alias: string; ids: string[]; source: string };

export const searchAliases: SearchAlias[] = [
  // Brand names in the DailyMed label titles Gas already cites (content/sources.ts).
  { alias: "Nexterone", ids: ["rx-amiodarone"], source: "expo/content/sources.ts:3886" },
  { alias: "Pacerone", ids: ["rx-amiodarone"], source: "expo/content/sources.ts:3896" },
  { alias: "Quelicin", ids: ["drug-8"], source: "expo/content/sources.ts:3906" },
  { alias: "Brevibloc", ids: ["rx-esmolol"], source: "expo/content/sources.ts:3916" },
  { alias: "Cleviprex", ids: ["rx-clevidipine"], source: "expo/content/sources.ts:3926" },
  { alias: "Nipride", ids: ["rx-sodium-nitroprusside"], source: "expo/content/sources.ts:3936" },
  { alias: "Duramorph", ids: ["rx-morphine"], source: "expo/content/sources.ts:4230" },
  { alias: "Dantrium", ids: ["rx-dantrolene"], source: "expo/content/sources.ts:4266" },
  { alias: "Ryanodex", ids: ["rx-dantrolene"], source: "expo/content/sources.ts:4278" },
  { alias: "Transderm Scop", ids: ["rx-scopolamine-patch"], source: "expo/content/sources.ts:4324" },
  { alias: "Dilaudid", ids: ["rx-hydromorphone"], source: "expo/content/sources.ts:4359" },
  { alias: "Alfenta", ids: ["rx-alfentanil"], source: "expo/content/sources.ts:4370" },
  { alias: "Toradol", ids: ["rx-ketorolac"], source: "expo/content/sources.ts:4618" },
  // Abbreviation in the drug's own name in Gas (read only; the v1.0.0 file is never edited).
  { alias: "TXA", ids: ["rx-tranexamic-acid-txa"], source: "expo/content/drugChecks.ts:1625" },
  // Short forms residents write, from the plan-form reader's table (content/planFormFill.ts SHORT).
  { alias: "prop", ids: ["drug-1"], source: "expo/content/planFormFill.ts:26" },
  { alias: "roc", ids: ["drug-9"], source: "expo/content/planFormFill.ts:27" },
  { alias: "rocc", ids: ["drug-9"], source: "expo/content/planFormFill.ts:27" },
  { alias: "succ", ids: ["drug-8"], source: "expo/content/planFormFill.ts:28" },
  { alias: "succs", ids: ["drug-8"], source: "expo/content/planFormFill.ts:28" },
  { alias: "sevo", ids: ["drug-20"], source: "expo/content/planFormFill.ts:29" },
  { alias: "des", ids: ["drug-21"], source: "expo/content/planFormFill.ts:30" },
  { alias: "iso", ids: ["drug-22"], source: "expo/content/planFormFill.ts:31" },
  { alias: "fent", ids: ["drug-5"], source: "expo/content/planFormFill.ts:32" },
  { alias: "remi", ids: ["drug-7"], source: "expo/content/planFormFill.ts:33" },
  { alias: "sufent", ids: ["drug-6"], source: "expo/content/planFormFill.ts:34" },
  { alias: "midaz", ids: ["drug-4"], source: "expo/content/planFormFill.ts:35" },
  { alias: "nitrous", ids: ["drug-23"], source: "expo/content/planFormFill.ts:36" },
  // S-217: "neo" is Neo-Synephrine (phenylephrine) and neostigmine. Line 40 gives neostigmine's short form, "neostig".
  { alias: "neo", ids: ["drug-12"], source: "expo/content/planFormFill.ts:37" },
  { alias: "neo", ids: ["drug-16"], source: "expo/content/planFormFill.ts:40" },
  { alias: "phenyl", ids: ["drug-12"], source: "expo/content/planFormFill.ts:37" },
  { alias: "ephed", ids: ["drug-13"], source: "expo/content/planFormFill.ts:38" },
  { alias: "norepi", ids: ["drug-15"], source: "expo/content/planFormFill.ts:39" },
  { alias: "neostig", ids: ["drug-16"], source: "expo/content/planFormFill.ts:40" },
  { alias: "sugam", ids: ["drug-17"], source: "expo/content/planFormFill.ts:41" },
  { alias: "cis", ids: ["drug-10"], source: "expo/content/planFormFill.ts:42" },
  { alias: "cisatra", ids: ["drug-10"], source: "expo/content/planFormFill.ts:42" },
  { alias: "vaso", ids: ["drug-14"], source: "expo/content/planFormFill.ts:43" },
  // B32: the generic and brand names on the anticoagulation page that its own aliases leave out.
  // S-404: Lovenox and UFH find the two pages "enoxaparin" finds.
  { alias: "Lovenox", ids: ["gas-anticoag-table", "anticoag"], source: "expo/content/anticoagulation.ts:20" },
  { alias: "UFH", ids: ["gas-anticoag-table", "anticoag"], source: "expo/content/anticoagulation.ts:23" },
  { alias: "Coumadin", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:31" },
  { alias: "Plavix", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:42" },
  { alias: "Prasugrel", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:52" },
  { alias: "Effient", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:52" },
  { alias: "Ticagrelor", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:62" },
  { alias: "Brilinta", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:62" },
  { alias: "Apixaban", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:73" },
  { alias: "Eliquis", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:73" },
  { alias: "Rivaroxaban", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:84" },
  { alias: "Xarelto", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:84" },
  { alias: "Edoxaban", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:95" },
  { alias: "Savaysa", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:95" },
  { alias: "Dabigatran", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:105" },
  { alias: "Pradaxa", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:105" },
  { alias: "Fondaparinux", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:139" },
  { alias: "Arixtra", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:139" },
  { alias: "Aspirin", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:172" },
  { alias: "NSAID", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:182" },
  { alias: "NSAIDs", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:182" },
  { alias: "Cilostazol", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:204" },
  { alias: "Pletal", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:204" },
  { alias: "Cangrelor", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:215" },
  { alias: "Kengreal", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:215" },
  { alias: "abciximab", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:226" },
  { alias: "eptifibatide", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:226" },
  { alias: "tirofiban", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:226" },
  { alias: "argatroban", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:238" },
  { alias: "bivalirudin", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:238" },
  { alias: "desirudin", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:238" },
  { alias: "Thrombolytics", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:248" },
  { alias: "fibrinolytics", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:248" },
  { alias: "alteplase", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:248" },
  { alias: "tenecteplase", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:248" },
  { alias: "garlic", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:261" },
  { alias: "ginkgo", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:261" },
  { alias: "ginseng", ids: ["gas-anticoag-table"], source: "expo/content/anticoagulants.ts:261" },
  // B34: the body-size tool by the name of its own rows.
  { alias: "ideal body weight", ids: ["body"], source: "expo/content/tools.ts:260" },
  { alias: "IBW", ids: ["body"], source: "expo/content/tools.ts:239" },
  // Brand names from DailyMed label titles (title as read on 2026-12-21 in the comment).
  {
    // PRECEDEX (DEXMEDETOMIDINE HYDROCHLORIDE) INJECTION, SOLUTION [HOSPIRA, INC.]
    alias: "Precedex",
    ids: ["rx-dexmedetomidine"],
    source: "DailyMed setid 92b7ddaa-e45a-4b64-a802-bb5df8771dd6 rev 2026-06-18",
  },
  {
    // TYLENOL EXTRA STRENGTH (ACETAMINOPHEN) SOLUTION [KENVUE BRANDS LLC]; read 2026-12-24
    alias: "Tylenol",
    ids: ["rx-acetaminophen-iv-ofirmev"],
    source: "DailyMed setid 5c4d238e-09a1-dd93-e063-6294a90a80a9 rev 2026-12-14",
  },
  {
    // CARDENE IV (NICARDIPINE HYDROCHLORIDE) INJECTION, SOLUTION [BAXTER HEALTHCARE CORPORATION]
    alias: "Cardene",
    ids: ["rx-nicardipine"],
    source: "DailyMed setid 5499cfac-9147-4d5d-a8cb-f8d64f1481af rev 2026-04-14",
  },
  {
    // ATIVAN (LORAZEPAM) INJECTION [HIKMA PHARMACEUTICALS USA INC.]
    alias: "Ativan",
    ids: ["rx-lorazepam"],
    source: "DailyMed setid 5fc0e987-61c9-40c4-b0d5-fcea07c8733e rev 2026-09-18",
  },
  {
    // LOPRESSOR (METOPROLOL TARTRATE) TABLET [VALIDUS PHARMACEUTICALS LLC]
    alias: "Lopressor",
    ids: ["rx-metoprolol-iv"],
    source: "DailyMed setid b5f4fed2-369c-4808-a682-8a5b8cfdbb4f rev 2026-01-28",
  },
  {
    // REGLAN (METOCLOPRAMIDE HYDROCHLORIDE) TABLET [ANI PHARMACEUTICALS, INC.]
    alias: "Reglan",
    ids: ["rx-metoclopramide"],
    source: "DailyMed setid de55c133-eb08-4a35-91a2-5dc093027397 rev 2026-02-16",
  },
  {
    // CYKLOKAPRON (TRANEXAMIC ACID) INJECTION, SOLUTION [PFIZER LABORATORIES DIV PFIZER INC]
    alias: "Cyklokapron",
    ids: ["rx-tranexamic-acid-txa"],
    source: "DailyMed setid 6e89a7d9-4da4-42aa-b7f8-c602c24eefe5 rev 2025-09-08",
  },
  {
    // VENTOLIN HFA (ALBUTEROL SULFATE) AEROSOL, METERED [GLAXOSMITHKLINE LLC]
    alias: "Ventolin",
    ids: ["rx-albuterol-salbutamol"],
    source: "DailyMed setid d92c5d6b-ff10-4087-36a2-1cfc464cb967 rev 2026-04-06",
  },
  {
    // ATROVENT HFA (IPRATROPIUM BROMIDE) AEROSOL, METERED [BOEHRINGER INGELHEIM PHARMACEUTICALS, INC.]
    alias: "Atrovent",
    ids: ["rx-ipratropium"],
    source: "DailyMed setid 170e98ef-5560-4068-be7d-e649068eb884 rev 2025-11-18",
  },
  {
    // NEURONTIN (GABAPENTIN) CAPSULE ... [VIATRIS SPECIALTY LLC]
    alias: "Neurontin",
    ids: ["rx-gabapentin"],
    source: "DailyMed setid 97935fd9-1d4a-43b6-a5d9-de994591187b rev 2026-11-23",
  },
  {
    // PHENERGAN (PROMETHAZINE HYDROCHLORIDE) INJECTION [HIKMA PHARMACEUTICALS USA INC.]
    alias: "Phenergan",
    ids: ["rx-promethazine"],
    source: "DailyMed setid 6f7e47cc-f823-4336-8107-f980e3049617 rev 2025-07-02",
  },
  {
    // TRANDATE (LABETALOL HYDROCHLORIDE) TABLET [PROMETHEUS LABORATORIES INC.]
    alias: "Trandate",
    ids: ["rx-labetalol"],
    source: "DailyMed setid a4195473-51a9-40f1-8678-1478ebca2d84 rev 2010-12-07",
  },
];
