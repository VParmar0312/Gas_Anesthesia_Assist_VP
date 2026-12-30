import { createContext, useContext, type ComponentType, type ReactElement } from "react";
import type { Href } from "expo-router";

/**
 * C3.5 (T-C3.5): the menu of a row held down in the Library's search results. Its one item is the star of the page the row
 * opens, so everything it does has a control there (design rule 15). No other row has a menu: a favourite, a recent page and a
 * case say something of the resident, and the system draws a menu and the row it lifts above the lock cover (spike S4b).
 *
 * The iPhone's own menu is installed by the app's root (components/shell/RowMenu.ios.tsx), never named here: a crisis page
 * imports the Library's rows, and nothing it reaches may load a native pair (design rule 12). No `Menu` is a row without a menu, on
 * the web, on an older iPhone build, and while Gas is locked or not in front, which also takes an open menu down.
 */
export type RowMenuProps = {
  /** The page's id, which is what is saved. */
  id: string;
  /** Where a tap goes. The menu's row is a link, so the tap opens this and not the row's own press. */
  href: Href;
  /** One pressable element, whose style is a plain object. */
  children: ReactElement;
};
export type RowMenus = { Menu: ComponentType<RowMenuProps> | null };
export const NO_MENU: RowMenus = { Menu: null };
export const RowMenuContext = createContext(NO_MENU);
export const useRowMenu = () => useContext(RowMenuContext);

/**
 * Whether the page a row opens shows the star, under the entry's own id: a library page or a tool, by where the row goes
 * (Discovery's entryRoute). Not a crisis protocol, a v1.0.0 screen or a page of Today or OR. tests/row-menu-c35.test.ts draws
 * the page of every entry of the catalogue and looks.
 */
export const showsStar = (route: Href): boolean =>
  typeof route === "object" && (route.pathname === "/library/[id]" || route.pathname === "/tool/[id]");
