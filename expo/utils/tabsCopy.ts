/**
 * S-314: whether another tab was opened in a copy of the tabs, from the tab navigator's state. A tab nobody opened is not
 * among its routes (JavaScript tabs), or is marked isPreloaded (native tabs load every tab ahead). Its history cannot
 * say: it always holds Today and the tab in front, whatever was opened.
 */
export interface TabsState {
  index: number;
  routes: readonly { isPreloaded?: boolean }[];
}
export const otherTabOpened = (tabs: TabsState): boolean =>
  tabs.routes.some((r, i) => i !== tabs.index && !r.isPreloaded);
