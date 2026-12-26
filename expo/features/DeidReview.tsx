/**
 * E-04: review what de-identification hid before anything is kept or sent. Counts by type, the original with each
 * hidden span highlighted (tap to restore a word that is not an identifier, tap again to hide it), the clean text that
 * will be used, and a field to hide anything the check missed. Accept hands over the clean text, the one to keep, and
 * Review.typed, which is only read.
 */
import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Button, Card, Field, Txt, useTheme } from "../components/ui";
import { describeFindings } from "../utils/deidentify";
import { spot } from "../utils/tapGuard";
import { applyReview, noChoices, ReviewChoices } from "../utils/deidReview";
import { textRoles } from "../constants/theme";

export default function DeidReview({
  text,
  keepNames,
  onAccept,
}: {
  text: string;
  keepNames: string[];
  onAccept: (clean: string, typed: string) => void;
}) {
  const t = useTheme();
  const [choices, setChoices] = useState<ReviewChoices>(noChoices);
  const [missed, setMissed] = useState("");
  const review = useMemo(
    () => applyReview(text, keepNames, choices),
    [text, keepNames, choices],
  );
  const toggle = (word: string) =>
    setChoices((c) => ({
      ...c,
      restored: c.restored.includes(word)
        ? c.restored.filter((w) => w !== word)
        : [...c.restored, word],
    }));
  return (
    <Card tone={review.hidden.length ? "amber" : "blue"}>
      <Txt bold>
        {review.hidden.length
          ? `Hidden before use: ${describeFindings(review.hidden)}`
          : "No identifiers found"}
      </Txt>
      <Txt role="secondary" muted>
        Highlighted words are hidden. Tap one that is not an identifier to keep
        it; tap it again to hide it.
      </Txt>
      <Text
        accessibilityLabel="Original text with hidden words highlighted"
        style={{ ...textRoles.body, color: t.text }}
      >
        {review.segments.map((s, i) =>
          s.kind === "plain" ? (
            <Text key={i}>{s.text}</Text>
          ) : (
            <Text
              key={i}
              accessibilityRole="button"
              accessibilityLabel={
                s.kind === "hidden"
                  ? `${s.text}, hidden as ${s.type}. Tap to keep it.`
                  : `${s.text}, kept. Tap to hide it.`
              }
              onPress={
                s.kind === "hidden" && s.byResident
                  ? undefined
                  : (e) => {
                      // S-409: a bounce of the tap that opened this review must not keep a hidden word (tapGuard.ts).
                      if (!spot.refused() || !("changedTouches" in e.nativeEvent)) toggle(s.text);
                    }
              }
              style={{
                backgroundColor:
                  s.kind === "hidden" ? t.tones.amber.fill : "transparent",
                textDecorationLine:
                  s.kind === "restored" ? "underline" : "none",
                fontWeight: "600",
              }}
            >
              {s.text}
            </Text>
          ),
        )}
      </Text>
      <View style={{ gap: 4 }}>
        <Txt bold role="body">
          What Gas will use
        </Txt>
        <Txt role="body">{review.clean}</Txt>
      </View>
      <Field
        label="Hide something the check missed"
        value={missed}
        onChange={setMissed}
      />
      <Button
        title="Hide it everywhere"
        subtle
        disabled={missed.trim().length < 2}
        onPress={() => {
          setChoices((c) => ({
            ...c,
            extra: [...c.extra, { text: missed.trim(), type: "NAME" }],
          }));
          setMissed("");
        }}
      />
      <Button title="Use this text" onPress={() => onAccept(review.clean, review.typed)} />
    </Card>
  );
}
