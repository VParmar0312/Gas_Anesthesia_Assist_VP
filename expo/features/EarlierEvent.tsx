/**
 * S-237: the quiet row on a crisis page whose saved event is an earlier one (utils/crisisSteps.ts isEarlierEvent): when it
 * started, and Resume. `footer`: below the page, where the timer sits, so no step moves (the 2.0 pages). Otherwise it is
 * above the steps and stays, without Resume, when the first tick has started a new event, so that tick moves no step.
 * A Resume that was not saved says so beside the button: above it in the footer, which grows upward, else below it.
 */
import React, { useState } from "react";
import { Platform, Text, type TextProps, View } from "react-native";
import { Button, Notice, ScreenFooter, useTheme } from "../components/ui";
import { largeContent } from "../components/ui/Txt";
import { textRoles } from "../constants/theme";
import type { CrisisSession } from "../services/data";
import { startedTitle } from "../utils/crisisSteps";
import { spot } from "../utils/tapGuard";

/** The footer's words grow this much at most, as the timer's caveat does; the web's text-size checks read data-fscap. */
const FOOTER_CAP = {
  maxFontSizeMultiplier: 2,
  ...(Platform.OS === "web" ? { dataSet: { fscap: "2" } } : null),
} as TextProps;

/** In the footer, short: it takes its height from the steps, and at the largest text the store's full sentence left them one line. */
const RESUME_NOT_SAVED = "Not saved. Try again, or free some storage on the phone.";

export function EarlierEvent({
  event,
  onResume,
  footer = false,
}: {
  event: CrisisSession;
  /** None once a new event has taken this one's place. */
  onResume?: () => Promise<void>;
  footer?: boolean;
}) {
  const t = useTheme();
  const [failure, setFailure] = useState("");
  const started = startedTitle(event.startedAt);
  const cap = footer ? FOOTER_CAP : null;
  // C1.3: a capped line of the footer is shown large on a long press with Larger Text on (iOS Large Content Viewer).
  const big = (words: string) => (footer ? largeContent(words) : null);
  const secondary = { ...textRoles.secondary, color: t.muted };
  const row = (
    // Close together where Resume goes under the words, at large text: in the footer that room is the steps'.
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 4 }}>
      <View style={{ flexGrow: 1, flexShrink: 1 }}>
        <Text {...cap} {...big("Earlier event")} style={{ ...textRoles.body, color: t.muted }}>
          Earlier event
        </Text>
        <Text {...cap} {...big(started)} style={secondary}>
          {started}
        </Text>
        <Text {...cap} {...big("Its ticks are not shown.")} style={secondary}>
          Its ticks are not shown.
        </Text>
      </View>
      <View
        style={!onResume && { opacity: 0 }}
        aria-hidden={!onResume || undefined}
        accessibilityElementsHidden={!onResume}
        importantForAccessibility={onResume ? "auto" : "no-hide-descendants"}
      >
        <Button
          title="Resume"
          label={`Resume the event started ${started}`}
          subtle
          once
          capText={footer}
          disabled={!onResume}
          onPress={() => {
            spot.changed();
            onResume?.().then(() => setFailure(""), (e: Error) => setFailure(e.message));
          }}
        />
      </View>
    </View>
  );
  const failed = failure ? (
    <Notice error>{footer ? <Text {...cap} {...big(RESUME_NOT_SAVED)} style={{ ...textRoles.secondary, color: t.text }}>{RESUME_NOT_SAVED}</Text> : failure}</Notice>
  ) : null;
  if (footer)
    return (
      <ScreenFooter>
        <View style={{ gap: 12 }}>
          {failed}
          {row}
        </View>
      </ScreenFooter>
    );
  return (
    <View style={{ gap: 12, marginBottom: 16 }}>
      {row}
      {failed}
    </View>
  );
}
