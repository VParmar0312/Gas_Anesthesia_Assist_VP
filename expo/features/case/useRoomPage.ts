/**
 * S-948: the two ends of a case card that opens the OR tab. While a case is in the room (content/caseNow.ts `roomCase`) the tab is its
 * page, so Today's and Plan's card of it lead there and not to a second page of the same case.
 */
import { useEffect } from "react";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { roomBackTarget, roomHref } from "../../content/routes";
import { markRoom } from "./saveCase";

/** The card's press. Opened from its card the case is worked on in In room, as the page it opened before said (S-241). */
export function useRoomPage(from: "/today" | "/plan"): (id: string) => void {
  const router = useRouter();
  return (id) => {
    void markRoom(id);
    // To OR's own page, with what was left open over it (its tools, a protocol) closed: `navigate` laid a second page of the case on that.
    router.dismissTo(roomHref(from));
  };
}

/**
 * OR's own Back, to the tab the card is on; none when the tab was opened any other way. The router's Back would go to Today from
 * every tab. A tap on the OR tab is a new way in, so it takes the old one away.
 */
export function useRoomBack(): (() => void) | undefined {
  const router = useRouter();
  const navigation = useNavigation();
  const target = roomBackTarget(useLocalSearchParams<{ from?: string }>().from);
  useEffect(() => {
    if (!target) return;
    // The page stands in OR's stack, and that in the tabs, which say that a tab was tapped.
    const tabs = navigation.getParent() as { addListener: (type: "tabPress", tapped: () => void) => () => void } | undefined;
    return tabs?.addListener("tabPress", () => navigation.setParams({ from: undefined } as never));
  }, [navigation, target]);
  return target
    ? () => {
        navigation.setParams({ from: undefined } as never);
        router.navigate(target);
      }
    : undefined;
}
