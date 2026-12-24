// S-008 (packet 008, D-12, D-44): Library presentation work must not change a clinical string. These hashes cover the
// text of every catalog page, drug, drug detail, cheat sheet, case setup, case checklist, block and block detail.
// If one fails after a presentation change, the change touched content: undo it. If clinical content was changed on
// purpose, it needs a cited source and a row in ops/LEDGER.md's Corrections table first; then update the hash here
// in the same commit and name the row in the commit message.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { catalog, cheatSheets } from "../content/catalog";
import { drugReferences } from "../content/drugs";
import { drugDetails } from "../content/drugDetails";
import { checklistFor } from "../content/caseChecklists";
import { caseSetups } from "../content/caseSetups";
import { blocks } from "../content/regional";
import { blockDetails } from "../content/blockDetails";

const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

const PARTS: Record<string, () => unknown> = {
  catalog: () => catalog.map((e) => [e.id, e.title, e.summary, e.quick, e.learn]),
  drugs: () => drugReferences,
  drugDetails: () => drugDetails,
  cheatSheets: () => cheatSheets,
  caseSetups: () => caseSetups,
  // S-028: an item's section and kind are presentation (D-44) and are left out; every other field is hashed as before.
  checklists: () =>
    catalog.map((e) => {
      const c = checklistFor(e.id);
      return [
        e.id,
        c
          ? {
              ...c,
              phases: c.phases.map((p) => ({
                ...p,
                items: p.items.map(({ section: _s, kind: _k, ...i }) => i),
              })),
            }
          : null,
      ];
    }),
  blocks: () => blocks,
  blockDetails: () => blockDetails,
};

const EXPECTED: Record<string, string> = {
  // J-NEURAXIAL: catalog and checklists changed only by the added page neuraxial-antithrombotic-guide (without it they
  // hash to e6e87abe033aeb16 and 02e026d624cf2614 as before); no existing page text changed.
  // V-D52f7 (run 142): the v1 Metoclopramide library entry gained one section ("Gas follows: 10 mg, given slowly");
  // a JSON diff showed only that addition (was 1c1e3481822db362).
  // V-D52p (run 142): "Textbook: ..." section titles keep their own case (units, acronyms, "Gas") and lose the
  // internal ids "(V-D52a)" and "(D-52)"; a JSON diff showed only those six titles (was e2e0b4c0048109c4).
  // V-D52f8 (run 142): the v1 analgesic ketamine and gabapentin entries each gained one section ("Gas follows: bolus up
  // to 0.35 mg/kg, infusion up to 1 mg/kg/h"; "Gas follows: not routinely for postoperative pain"); a JSON diff showed
  // only those two additions (was b2730e1b42299263). Run 142 review: the gabapentin note's first sentence was reworded
  // (Barash "reports the same 281-trial result" rather than "cites" it); a JSON diff showed only that section (was
  // f41d9a6b0f255920). V-D52q (run 142): "v1" in eight library textbook notes became "this page" or "the app's
  // earlier"; a JSON diff showed only those words changed (was 83b42643e29716a5).
  // V-D52f1 (run 142): the v1 Meperidine entry gained one section ("Gas follows: 25 mg IV for shivering"); a JSON diff
  // showed only that addition (was d0d2db98e8ccd355). Ketamine and Midazolam notes sit on drug-N pages, outside the hash.
  // V-D52f5 (run 142): the v1 Amiodarone entry gained one section ("Gas follows: half-life of weeks after long-term
  // use"); a JSON diff showed only that addition (was cd656456720606a9).
  // V-D52f2 (run 142): the v1 Vecuronium entry gained one section ("Gas follows: about 25–50 min after 0.1 mg/kg"); a
  // JSON diff showed only that addition (was 44acb2053bd8ee6b). The neostigmine note sits on drug-60, outside the hash.
  // Run 142 review: the Amiodarone 'Gas follows' body says "a single dose" (the source does not say IV); a JSON diff
  // showed only that phrase changed (was 3a379cd734b3c3cb).
  // V-D52f1 (run 142): the v1 Hydromorphone and Methadone entries each gained one section ("Gas follows: about 6 times
  // morphine IV", "Gas follows: half-life about a day, ranging 5–130 h"); a JSON diff showed only those additions
  // (was 7eddce037482c245).
  // D-86 (run 143): label, AHA 2025 and GINA 2026 corrections on 15 v1 drug pages (rx-methadone, rx-meperidine-demerol,
  // rx-esmolol, rx-clevidipine, rx-sodium-nitroprusside, rx-amiodarone, rx-adenosine, rx-atropine, rx-metoclopramide,
  // rx-protamine, rx-ketorolac, rx-acetaminophen-iv-ofirmev, rx-gabapentin, rx-albuterol-salbutamol, rx-ipratropium);
  // JSON diff of quick and learn showed only those pages (was de751c9ae6ae345a). Corrections rows in ops/LEDGER.md.
  // V-D52j (run 144): the Sodium Bicarbonate page gained one "Gas follows" section from the FDA label and the AHA 2025
  // Part 9 text; a JSON diff of every catalog page showed only that addition (was 6f7955b62ffa1ad2).
  // V-D52u (run 144): the Hydromorphone and Alfentanil pages each gained one "Gas follows" section from their FDA
  // labels (Dilaudid injection; Alfenta); a JSON diff of every catalog page showed only those two additions (was
  // 0bbf059f8418f183). Remifentanil's label section sits on its refurbished page, outside this hash.
  // V-D52u (run 144, NMBs): the Vecuronium and Pancuronium pages each gained one "Gas follows" section (the vecuronium
  // label matches the page; pancuronium has no current US label); a JSON diff of every catalog page showed only those
  // two additions (was 7789e92d5853c1df). Rocuronium's and cisatracurium's sit on refurbished pages, outside this hash.
  // V-D52u (run 144, vasoactives): the Labetalol and Nicardipine pages each gained one "Gas follows" section from
  // their FDA labels; a JSON diff of every catalog page showed only those two additions (was 48e58020338200ab). The
  // phenylephrine, ephedrine and norepinephrine sections sit on refurbished pages, outside this hash.
  // V-D52u (run 144, sedatives): the rx-dexmedetomidine and rx-lorazepam pages carry corrected dose, pediatric dose
  // and contraindication fields from their FDA labels, and lorazepam a corrected clinical note; a JSON diff of every
  // catalog page showed those two pages and nothing else, with none added or removed (was efeca667ae699ebc, which
  // followed the antiemetic unit's Promethazine section, itself from 30534499f51b3b07). Ketamine, midazolam and the
  // three volatiles have refurbished twins, so their checks render outside this hash.
  // V-D52u (run 144, vasoactives): the rx-dobutamine, rx-hydralazine, rx-metoprolol-iv, rx-milrinone and
  // rx-nitroglycerin pages carry corrected contraindication, dose or pediatric-dose fields from their FDA labels; a
  // JSON diff of every catalog page showed those five and nothing else, 664 pages before and after, none added or
  // removed (was f21ae8f9cd6e97ae). Epinephrine and vasopressin have refurbished twins, so their corrections render
  // on the drug screens, outside this hash.
  // V-D52v/V-D52w (run 144, opioids): rx-morphine carries the DURAMORPH intrathecal range and the label's
  // contraindications; a JSON diff against the commit before showed that page and nothing else, 664 pages before and
  // after (was ded59be51e7b6d6e). Fentanyl and sufentanil have refurbished twins and changed no v1 value.
  // V-D52u (run 144, hemostatics and methadone): rx-methadone, rx-idarucizumab-praxbind, rx-desmopressin-ddavp and
  // rx-dantrolene carry their FDA label sections and corrected fields; a JSON diff against the commit before showed
  // those four and nothing else, 664 pages before and after (was d509030894712f14).
  // V-D52u (run 144, last unit): rx-calcium-chloride, rx-magnesium-sulfate and rx-scopolamine-patch carry their FDA
  // label sections (and scopolamine three corrected fields); a JSON diff against the commit before showed those three
  // and nothing else, 664 pages before and after (was 32381620a12c16ea). Dexamethasone renders outside this hash.
  // V-D52f1 (run 144): rx-methadone gains the label's CYP and NMDA section; a JSON diff against the commit before
  // showed that page only, 664 before and after (was 57687159c5807be2). Etomidate renders outside this hash.
  // V-D52f1 (run 144): rx-meperidine-demerol gains the Demerol label section and its corrected pediatric line; a JSON
  // diff against the commit before showed that page only, 664 before and after (was dbd85a0608b28c6c).
  // S-366 (21 Dec 2026, D-120): rx-dantrolene's dose line no longer says "max 10 mg/kg" and its note names the sources
  // that set no limit; a JSON diff showed that page only, 664 before and after (was 3858a84fadf62cbe).
  // V-D52z (24 Dec 2026): rx-albuterol-salbutamol and rx-ipratropium carry the GINA 2026 doses from 6 years up and say
  // which v1 doses GINA does not give; rx-meperidine-demerol's note names Ehrenwerth 2e ch 14 for 12.5–25 mg. A JSON diff
  // showed those three pages only, none added or removed (was 9d9907ea982d5c1f).
  // S-196, S-672, S-673, S-675, S-679 (24 Dec 2026): a JSON diff showed the page drug-28 (glycopyrrolate) added; the
  // summaries of infusion and drip; the row count and glycopyrrolate's row of the cheat sheet cheat-nmb-reversal;
  // rx-morphine and rx-hydromorphone (their intrathecal doses are credited to the chapter's text); and one section more
  // on each of rx-magnesium-sulfate, rx-albuterol-salbutamol and rx-ipratropium, whose GINA note also says M&M's 0.5 mg
  // is for COPD; nothing else (was 796361e11c389a97).
  // S-721 (24 Dec 2026): setup-cesarean names the glycopyrrolate dose its source gives with neostigmine 0.05 mg/kg, 0.01
  // mg/kg (Jaffe 6e, 8.3); a JSON diff showed that phrase on that page and nothing else (was eafd2e1235882755).
  catalog: "ebcdba13b5c44fa7",
  // S-679: glycopyrrolate ("28") added, and drug-16 lists it as related; a JSON diff showed only those (was
  // e36c7a7933e4a7eb).
  drugs: "0cb8cb216f961f59",
  // S-679: "28" added; a JSON diff showed only that (was 83ad42c39cfbcd70).
  drugDetails: "b4afc69b6e6ddc2d",
  // L-10a (run 142): the crisis sheet's source list gained "mm7-ch51" (the hemorrhage page's new source); a JSON diff
  // of cheatSheets before and after shows that one added id and nothing else (before: 284eb4c2631b63d0).
  // S-679: cheat-nmb-reversal gained glycopyrrolate's row, its label's id and "8 drugs"; a JSON diff showed only those
  // (was aaf2c7ffd1ecdf30).
  cheatSheets: "55b160fe1b844063",
  // S-721: the same phrase of setup-cesarean; a JSON diff showed only that (was e3592f6c29230bd0).
  caseSetups: "a562ea3dbfd3ef36",
  // V-D52g (run 142): the craniotomy checklist gained one difference ("Esmolol at intubation") and the total hip
  // checklist one ("Epidural bupivacaine strength"), each with an adopted view; JSON diffs of every checklist showed only
  // those two additions (was 5cc6821f2512925e).
  // Y-05b batch 1 (run 146, D-91): nine setup-lap-chole items reworded to three lines at 393 px against Jaffe 6e 7.7
  // and Barash 9e ch 44 (Corrections rows); a dump of every checklist line before and after showed those nine texts and
  // nothing else, sources unchanged (was 398f923f787c5e7d).
  // S-679: drug-28 added, with no checklist; a JSON diff showed only that (was 8abc72d7d37c9478).
  checklists: "4956935d8331eae3",
  blocks: "59caf8211dbe5618",
  blockDetails: "441cd316c33cd663",
};

for (const [name, get] of Object.entries(PARTS))
  test(`S-008: ${name} text unchanged (content hash)`, () => {
    assert.equal(hash(get()), hash(get()), "hash is deterministic");
    assert.equal(hash(get()), EXPECTED[name], `${name} changed: see the note at the top of this file`);
  });
