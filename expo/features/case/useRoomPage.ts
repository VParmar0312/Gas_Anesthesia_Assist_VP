/**
 * S-948: the two ends of a case card that opens the OR tab. While a case is in the room (content/caseNow.ts `roomCase`) the tab is its
 * page, so Today's and Plan's card of it lead there and not to a second page of the same case.
 */
import { useEffect, useState } from "react";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import type { GasCase } from "../../content/caseWorkspace";
import { roomBackTarget, roomHref } from "../../content/routes";
import { workspaceStore } from "../../services/data";
import { markRoom } from "./saveCase";

/**
 * The card's press. A case that was worked on opens on In room, and that is work on it, as the page it opened before said (S-241). One
 * that nobody has worked on yet (no `roomAt`), only the first of today's, opens on Prep, and the press does not mark it.
 */
export function useRoomPage(from: "/today" | "/plan"): (id: string) => void {
  const router = useRouter();
  return (id) => {
    const worked = !!workspaceStore.snapshot().data.find((c) => c.id === id)?.roomAt;
    if (worked) void markRoom(id);
    // To OR's own page, with what was left open over it (its tools, a protocol) closed: `navigate` laid a second page of the case on that.
    router.dismissTo(roomHref(from, worked ? undefined : id));
  };
}

const NO_CARD = { from: undefined, prep: undefined } as never;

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
    return tabs?.addListener("tabPress", () => navigation.setParams(NO_CARD));
  }, [navigation, target]);
  return target
    ? () => {
        navigation.setParams(NO_CARD);
        router.navigate(target);
      }
    : undefined;
}

/**
 * The stage OR shows a case on: In room, but Prep for the one its card opened so, if nobody has worked on it yet as its page comes up.
 * The address outlives that: after the lock, or another case, the page comes up anew, and In room once there is a `roomAt`. While the
 * page stays, so does the answer: a note or a dose on Prep writes `roomAt` too, and must not turn the page.
 */
export function useRoomStage(shown: GasCase | undefined): "prep" | "room" {
  const { prep } = useLocalSearchParams<{ prep?: string }>();
  const asked = shown && prep === shown.id ? shown.id : undefined;
  const [held, hold] = useState<{ asked?: string; prep: boolean }>({ prep: false });
  const now = held.asked === asked ? held : { asked, prep: !!asked && !shown?.roomAt };
  if (now !== held) hold(now);
  return now.prep ? "prep" : "room";
}
