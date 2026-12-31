import { useCanGoBack, useRootNavigationState, useRoute } from "expo-router";
import { useNavigationState } from "expo-router/react-navigation";

/**
 * S-255: where a page stands, read as it is drawn, so by the router's hooks: navigation.getState() and router.canGoBack() may still
 * answer for the state before the change then, and a development build warns of each.
 */
/** Whether another page of the same stack is under this one. What asks is drawn again with each change of that stack. */
export const useAnotherUnder = (key: string): boolean => useNavigationState((stack) => stack.routes.findIndex((r) => r.key === key) > 0);

type Stacked = { routes: readonly { key?: string; state?: Stacked }[] };
/** For a layout that draws a stack, whose `screenOptions` stand outside it: the key of the stack's first page, once it has one. */
export function useFirstPage(): string | undefined {
  const { key } = useRoute();
  const inside = (at: Stacked | undefined): Stacked | undefined => {
    for (const r of at?.routes ?? []) {
      const found = r.key === key ? r.state : inside(r.state);
      if (found) return found;
    }
  };
  return inside(useRootNavigationState() as Stacked | undefined)?.routes[0]?.key;
}

/** Whether the page is the app's first, opened cold from a link, with nothing to go back to. */
export const useFirstInApp = (): boolean => !useCanGoBack();
