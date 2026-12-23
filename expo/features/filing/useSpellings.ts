import { useState } from "react";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { Intended } from "../../content/acgme/fieldmap";
import { type Offer, replacedBy, type Replaced, stillReplaced } from "../../content/acgme/spelling";
import { acgmeSpellingStore, caseRecords, maybeSent, replacedWords, useStore } from "../../services/data";
import { takeSpelling, writeSpellings } from "../../services/workspaceLog";

/** S-360: ACGME's spellings on the filing screen of one case. Nothing here submits, or says what the page holds. */
export function useSpellings(id: string, intended: Intended[]) {
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [taking, setTaking] = useState(false);
  const [refused, setRefused] = useState(false);
  const [replaced, setReplaced] = useState(() => replacedWords.get(id) ?? []);
  const was = (o: Offer) => intended.find((f) => f.id === o.field)?.value ?? null;
  // Also after a refused write: on the old stores the log can have the word all the same (D-72). Only what the case has shows.
  const keep = (now: Replaced[]) => {
    const other = (r: Replaced) => !now.some((n) => n.field === r.field && n.gas.join() === r.gas.join());
    const all = [...(replacedWords.get(id) ?? []).filter(other), ...now];
    replacedWords.set(id, all);
    setReplaced(all);
  };
  return {
    /** For the form's next check. Words that could not be put on this case are not tried again. */
    pairs: refused ? [] : pairs,
    any: pairs.length > 0,
    /** A tap is being saved: the case can have the word before the form is read again. */
    taking,
    replaced: stillReplaced(replaced, intended),
    /** The resident's tap on the match card. */
    take: async (c: AcgmeCase, offer: Offer) => {
      setTaking(true);
      try {
        const done = await takeSpelling(caseRecords, acgmeSpellingStore, c, offer, maybeSent, new Date()).catch((e) => {
          keep([{ ...replacedBy(was(offer), offer), kept: false }]);
          throw e;
        });
        if (done === "refused") throw Error("Gas did not change this case: it was edited meanwhile, or it may be on ACGME already.");
        keep([{ ...replacedBy(was(offer), offer), ...(offer.pair && done === "saved" ? { kept: false as const } : {}) }]);
      } finally {
        setTaking(false);
      }
    },
    /** Before the first fill. If the case cannot be written the card stops at Gas's own word, as with nothing remembered. */
    put: async (c: AcgmeCase, offers: Offer[]) => {
      const done = await writeSpellings(caseRecords, c, offers, maybeSent, new Date()).catch(() => false);
      keep(offers.map((o) => replacedBy(was(o), o)));
      if (!done) setRefused(true);
    },
    forget: async () => {
      // Twice, so that the store's previous copy does not keep the names either.
      for (let i = 0; i < 2; i++) await acgmeSpellingStore.update(() => []);
    },
  };
}
