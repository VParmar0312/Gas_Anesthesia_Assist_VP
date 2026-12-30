import React, { type PropsWithChildren } from "react";
import { lockedNow, useLock } from "../../features/AppLock";
import { usePageCase } from "../../features/case/usePageCase";
import { FavoriteRefused, switchFavorite } from "../../features/FavoriteIcon";
import { sayStar } from "../../features/library/StarSaid";
import { NO_MENU, RowMenuContext, type RowMenuProps, type RowMenus } from "../../features/library/useRowMenu";
import { withCase } from "../../content/routes";
import { preferencesStore, useStoreSelect } from "../../services/data";
import { PreviewLink } from "../native/PreviewLink";
import { useNativeOn } from "../native/useNativeOn";

/**
 * C3.5 (T-C3.5): the system's menu on a row of the Library's results: Save or Remove favorite, no preview and no zoom. The row
 * is a library title, never the resident's own words. The Library says that it was saved or removed (StarSaid), as the row draws no
 * star; one the phone refused to save is said under the row.
 */
function FavoriteMenu({ id, href, children }: RowMenuProps) {
  // Only a row that has a menu listens. Until the saved pages are read there is nothing to offer, and the row is a plain link.
  const saved = useStoreSelect(preferencesStore, (s) => (s.loaded ? s.data.favorites.includes(id) : undefined));
  const caseId = usePageCase();
  const star = {
    title: saved ? "Remove favorite" : "Save favorite",
    icon: saved ? "star.slash" : "star",
    // S-111: nothing is changed by a tap that lands as Gas locks.
    onPress: async () => {
      if (!lockedNow() && (await switchFavorite(id))) sayStar(!saved);
    },
  };
  return (
    <>
      <PreviewLink href={withCase(href, caseId)} privateRow={false} actions={saved === undefined ? [] : [star]}>
        {children}
      </PreviewLink>
      <FavoriteRefused id={id} />
    </>
  );
}

const MENUS: RowMenus = { Menu: FavoriteMenu };

/**
 * Installs the menu for the rows that ask for one (features/library/useRowMenu.ts). While Gas is locked or covered there is
 * none: no call closes an open menu, but one whose row is gone goes with it, so the app switcher and the lock show the cover
 * and nothing over it (spike S4b). With the app lock off Gas has no cover, and an open menu stays, over a page that can be seen.
 */
export function RowMenu({ children }: PropsWithChildren) {
  const on = useNativeOn("previewLink");
  const { locked, hidden } = useLock();
  return <RowMenuContext.Provider value={on && !locked && !hidden ? MENUS : NO_MENU}>{children}</RowMenuContext.Provider>;
}
