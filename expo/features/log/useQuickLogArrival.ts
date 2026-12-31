/**
 * What a link to the Log tab brings (quickLogState.ts holds the state): Today's "Repeat last" (W-09), a named template, or
 * a logged case to correct (S-302). Each opens the confirm sheet once, and the link's values are then taken away.
 */
import { useCallback, useRef, type RefObject } from "react";
import { useFocusEffect, useNavigation } from "expo-router";
import { calendarSite, homeAttending, homeResidency, homeSite, type filingStore, type templateStore } from "../../services/data";
import type { AcgmeCase } from "../../content/acgme/caseModel";
import { yearByDate } from "../../content/acgme/graduation";
import { defaultsFrom, draftFromCase, draftFromTemplate, repeatSource, templateById } from "../../content/acgme/quickLog";
import { localDate } from "./caseLine";

/** The link's values, what is stored, and the confirm sheet's state. */
type Asked = { repeat?: string; template?: string; edit?: string };
type Stored = {
  cases: AcgmeCase[];
  given: AcgmeCase[];
  loaded: boolean;
  pagesLoaded: boolean;
  error: string | null;
  own: ReturnType<typeof templateStore.snapshot>;
  filing: ReturnType<typeof filingStore.snapshot>;
};
type Sheet = {
  draft: AcgmeCase | null;
  writing: RefObject<boolean>;
  begin: (next: AcgmeCase) => void;
  setEditing: (c: AcgmeCase | null) => void;
  setSaved: (c: AcgmeCase | null) => void;
};

export function useQuickLogArrival(
  { repeat, template, edit }: Asked,
  { cases, given, loaded, pagesLoaded, error, own, filing }: Stored,
  { draft, writing, begin, setEditing, setSaved }: Sheet,
) {
  // The tab survives a switch to Today. Consume one incoming action, not
  // one action per template over the lifetime of this mounted screen.
  const consuming = useRef(false);
  // S-901: this page's own setParams. The router's goes to the page in front, which is still the one before as Today's button
  // first shows the tab: the value stayed, and the same button did nothing for as long as Gas ran.
  const navigation = useNavigation();
  useFocusEffect(
    useCallback(() => {
      if (!repeat && !template && !edit) {
        consuming.current = false;
        return;
      }
      if (!loaded || !pagesLoaded || (template && !own.loaded) || consuming.current) return;
      if (edit && !filing.loaded && !filing.error) return;
      consuming.current = true;
      navigation.setParams({ repeat: undefined, template: undefined, edit: undefined } as never);
      // A crisis round trip or a second shortcut must never replace edits.
      if (draft || writing.current || error) return;
      const wrong = cases.find((c) => c.caseId === edit && !c.sample);
      // Never a case submitted and not yet read on ACGME's list (ADR-001). S-397: one read there changes in Gas only.
      if (wrong && !filing.error && filing.data[wrong.caseId]?.status !== "submitted") {
        setSaved(null);
        setEditing(wrong);
        begin(given.find((c) => c.caseId === edit) ?? wrong);
        return;
      }
      const t = templateById(own.data, template);
      const source = repeatSource(repeat, given);
      const date = localDate();
      const next = t
        ? draftFromTemplate(t, defaultsFrom(cases, date, homeSite(), calendarSite(cases, date), homeAttending(), homeResidency()))
        : source
          ? yearByDate(draftFromCase(source, date), homeResidency())
          : null;
      if (next) {
        setEditing(null);
        setSaved(null);
        begin(next);
      }
    }, [
      begin,
      cases,
      draft,
      edit,
      error,
      filing.data,
      filing.error,
      filing.loaded,
      given,
      loaded,
      navigation,
      own.data,
      own.loaded,
      pagesLoaded,
      repeat,
      setEditing,
      setSaved,
      template,
      writing,
    ]),
  );
}
