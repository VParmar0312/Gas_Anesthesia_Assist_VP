import { useEffect, useRef, useState } from "react";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import type { Intended } from "../../content/acgme/fieldmap";
import { type Offer, replacedBy, stillReplaced } from "../../content/acgme/spelling";
import { acgmeCaseStore, acgmeSpellingStore, caseRecords, maybeSent, trashStore, useStore, workspaceStore } from "../../services/data";
import { forgetRespelled, hasGasWords, sawRespelled } from "../../services/respelled";
import { takeSpelling, writeSpellings } from "../../services/workspaceLog";

/**
 * S-360: ACGME's spellings on the filing screen of one case. Nothing here submits, or says what the page holds. `shown`: a
 * ready match card is in front of the resident now.
 */
export function useSpellings(c: AcgmeCase | undefined, intended: Intended[], shown: boolean) {
  const { data: pairs } = useStore(acgmeSpellingStore);
  const [log, pages, trash] = [useStore(acgmeCaseStore).data, useStore(workspaceStore).data, useStore(trashStore).data];
  const [taking, setTaking] = useState(false);
  const [refused, setRefused] = useState(false);
  /** Gas's words whose pair could not be saved. */
  const [lost, setLost] = useState<string[]>([]);
  const gasWords = (o: Offer) => replacedBy(intended.find((f) => f.id === o.field)?.value ?? null, o).gas.join();
  const replaced = stillReplaced(c?.respelled ?? [], intended).map((r) =>
    lost.includes(r.gas.join()) ? { ...r, kept: false as const } : r,
  );
  // S-522: seen once the resident leaves the screen after such a card. If Gas is closed on it, Submit all stops here again.
  const saw = useRef("");
  useEffect(() => {
    if (c && shown && replaced.length) saw.current = c.caseId;
  });
  useEffect(
    () => () => {
      if (saw.current) void sawRespelled(caseRecords, saw.current).catch(() => {});
    },
    [],
  );
  return {
    /** For the form's next check. Words that could not be put on this case are not tried again. */
    pairs: refused ? [] : pairs,
    /** Something for "Forget remembered spellings": a pair, or Gas's own words kept on any case. */
    any: pairs.length > 0 || hasGasWords([...log, ...pages.map((x) => x.draft), ...trash.map((x) => x.case)]),
    /** A tap is being saved: the case can have the word before the form is read again. */
    taking,
    replaced,
    /** The resident's tap on the match card. */
    take: async (seen: AcgmeCase, offer: Offer) => {
      const notKept = () => setLost((all) => [...all, gasWords(offer)]);
      setTaking(true);
      try {
        const done = await takeSpelling(caseRecords, acgmeSpellingStore, seen, offer, maybeSent, new Date()).catch((e) => {
          // On the old stores the log can have the word though the write was refused.
          notKept();
          throw e;
        });
        if (done === "refused") throw Error("Gas did not change this case: it was edited meanwhile, or it may be on ACGME already.");
        if (offer.pair && done === "saved") notKept();
      } finally {
        setTaking(false);
      }
    },
    /** Before the first fill. If the case cannot be written the card stops at Gas's own word, as with nothing remembered. */
    put: async (seen: AcgmeCase, offers: Offer[]) => {
      if (!(await writeSpellings(caseRecords, seen, offers, maybeSent, new Date()).catch(() => false))) setRefused(true);
    },
    forget: async () => {
      await forgetRespelled(caseRecords);
      // Twice, so that the store's previous copy does not keep the names either.
      for (let i = 0; i < 2; i++) await acgmeSpellingStore.update(() => []);
    },
  };
}
