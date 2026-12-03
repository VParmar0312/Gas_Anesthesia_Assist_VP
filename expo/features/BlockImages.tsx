/**
 * H-03a, H-04, D-40: images on a regional block page. Area-of-anesthesia and probe photos, then each ultrasound frame.
 * Where the atlas gives both an unlabeled and a labeled frame, a slider fades the labels in and out (AdaptiveSlider, so
 * glove mode gets a large stepper and VoiceOver an adjustable control), with Plain and Labeled buttons for one tap.
 * Every image names its source and licence under it; the full records are under Today → Preferences & data → Image
 * credits.
 */
import React, { useState } from "react";
import { Image, ScrollView, View } from "react-native";
import { Panel } from "../components/ui/clinical";
import { Choice, Txt, useTheme } from "../components/ui";
import AdaptiveSlider from "../components/ui/AdaptiveSlider";
import { BlockImageSet, BlockPhoto, BlockScan } from "../content/blockImages";
import { blockImageRatio, blockImageSource } from "./blockImageFiles";

const CREDIT = "Image: The POCUS Atlas, CC BY-NC 4.0";

function sizeOf(file: string) {
  return blockImageRatio[file] ?? 4 / 3;
}

function Photo({ photo }: { photo: BlockPhoto }) {
  const t = useTheme();
  return (
    <View style={{ width: 220, gap: 6 }}>
      <Image
        source={blockImageSource[photo.file]}
        accessibilityLabel={`${photo.title}. ${photo.caption}`}
        style={{
          width: 220,
          aspectRatio: sizeOf(photo.file),
          maxHeight: 300,
          borderRadius: 14,
          backgroundColor: t.line,
        }}
        resizeMode="cover"
      />
      <Txt size={13}>{photo.caption}</Txt>
      <Txt size={11} muted>
        {CREDIT}
      </Txt>
    </View>
  );
}

function Scan({ scan }: { scan: BlockScan }) {
  const t = useTheme();
  const [labels, setLabels] = useState(100);
  const ratio = sizeOf(scan.labeled);
  const description = `${scan.title}. ${scan.caption} Structures: ${scan.structures.join(", ")}.`;
  return (
    <View style={{ gap: 10 }}>
      <Txt bold>{scan.title}</Txt>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={description}
        style={{
          width: "100%",
          aspectRatio: ratio,
          borderRadius: 14,
          overflow: "hidden",
          backgroundColor: "#000",
        }}
      >
        {scan.plain && (
          <Image
            source={blockImageSource[scan.plain]}
            style={{ position: "absolute", width: "100%", height: "100%" }}
            resizeMode="contain"
          />
        )}
        <Image
          source={blockImageSource[scan.labeled]}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            opacity: scan.plain ? labels / 100 : 1,
          }}
          resizeMode="contain"
        />
      </View>
      {scan.plain ? (
        <>
          <Choice
            label="Labels"
            value={labels === 0 ? "Plain" : labels === 100 ? "Labeled" : ""}
            options={["Plain", "Labeled"]}
            onChange={(v) => setLabels(v === "Plain" ? 0 : 100)}
          />
          <AdaptiveSlider
            minimumValue={0}
            maximumValue={100}
            step={10}
            value={labels}
            onValueChange={setLabels}
            minimumTrackTintColor={t.tones.blue.ink}
            accessibilityLabel="Label overlay, percent"
          />
        </>
      ) : null}
      <Txt size={13}>{scan.caption}</Txt>
      <View style={{ gap: 2 }}>
        <Txt size={14} bold>
          Find on the screen
        </Txt>
        {scan.structures.map((s) => (
          <Txt key={s} size={14}>
            • {s}
          </Txt>
        ))}
      </View>
      <Txt size={11} muted>
        {CREDIT}
      </Txt>
    </View>
  );
}

function Strip({ title, photos }: { title: string; photos: BlockPhoto[] }) {
  if (photos.length === 0) return null;
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{title}</Txt>
      <ScrollView horizontal contentContainerStyle={{ gap: 12 }}>
        {photos.map((p) => (
          <Photo key={p.file} photo={p} />
        ))}
      </ScrollView>
    </View>
  );
}

export default function BlockImages({ set }: { set: BlockImageSet }) {
  return (
    <Panel
      title="Images"
      subtitle="Area, probe position and ultrasound"
      tone="teal"
      icon="layers"
    >
      <Strip title="Area of anesthesia" photos={set.area} />
      <Strip title="Patient and probe position" photos={set.probe} />
      {set.scans.map((s) => (
        <Scan key={s.labeled} scan={s} />
      ))}
    </Panel>
  );
}
