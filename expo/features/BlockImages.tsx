/**
 * H-03a, H-04, D-40: images on a regional block page. Area-of-anesthesia and probe photos, then each ultrasound frame.
 * Where the atlas gives both an unlabeled and a labeled frame, a slider fades the labels in and out (AdaptiveSlider, so
 * glove mode gets a large stepper and VoiceOver an adjustable control), with Plain and Labeled buttons for one tap.
 * Every image names its source and licence under it; the full records are under Today → Preferences & data → Image
 * credits.
 *
 * H-40: tapping any image opens it full screen on black with a large Close button (glove use). The ScrollView's own
 * pinch zoom (iOS, 1–5×) does the zooming, so no gesture library is needed; scans with an unlabeled frame keep the
 * Plain/Labeled buttons in the full-screen view.
 *
 * H-29: a Side choice mirrors every image on the page, and the full-screen view, left to right (utils/imageFlip.ts).
 */
import { GuardedModal } from "./AppLock";
import React, { createContext, useContext, useState } from "react";
import {
  Image,
  Platform,
  ScrollView,
  Text,
  StyleSheet,
  View,
} from "react-native";
import { PressableScale } from "../components/ui/PressableScale";
import { SafeAreaView } from "react-native-safe-area-context";
import { useReducedMotion } from "../components/ui/useReducedMotion";
import { Panel } from "../components/ui/clinical";
import { Choice, Txt, useTheme } from "../components/ui";
import AdaptiveSlider from "../components/ui/AdaptiveSlider";
import { BlockImageSet, BlockPhoto, BlockScan } from "../content/blockImages";
import { blockImageRatio, blockImageSource } from "./blockImageFiles";
import {
  flipLabel,
  flipTransform,
  MIRROR_NOTE,
  Side,
  SIDE_OPTIONS,
} from "../utils/imageFlip";
import { typeScale } from "../constants/theme";

const CREDIT = "Image: The POCUS Atlas, CC BY-NC 4.0";

function sizeOf(file: string) {
  return blockImageRatio[file] ?? 4 / 3;
}

interface ZoomTarget {
  title: string;
  file: string;
  plain?: string;
  labels?: number;
  onLabels?: (percent: number) => void;
}
const OpenZoom = createContext<(z: ZoomTarget) => void>(() => {});
const SideContext = createContext<Side>("As imaged");

function BigButton({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={{
        minHeight: 56,
        minWidth: 96,
        paddingHorizontal: 16,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? "#FFFFFF" : "#2A2A2A",
      }}
    >
      <Text
        style={{
          color: selected ? "#000000" : "#FFFFFF",
          fontSize: typeScale.body.size,
          fontWeight: "600",
        }}
      >
        {label}
      </Text>
    </PressableScale>
  );
}

/** H-40: full-screen viewer with pinch zoom. */
export function ZoomView({
  target,
  onClose,
}: {
  target: ZoomTarget | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [override, setOverride] = useState<number>();
  const side = useContext(SideContext);
  if (!target) return null;
  const labels = override ?? target.labels ?? 100;
  const choose = (value: number) => {
    setOverride(value);
    target.onLabels?.(value);
  };
  const ratio = sizeOf(target.file);
  const w = Math.min(viewport.width, viewport.height * ratio);
  const status = target.plain
    ? labels === 0
      ? "Plain"
      : labels === 100
        ? "Labeled"
        : `${labels}% labels`
    : "";
  return (
    <GuardedModal
      accessibilityLabel={target.title}
      visible
      animationType={reduced ? "none" : "fade"}
      onRequestClose={onClose}
      supportedOrientations={["portrait", "landscape"]}
    >
      <SafeAreaView style={{ flex: 1, backgroundColor: "#000000" }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            paddingTop: 8,
            paddingHorizontal: 16,
            paddingBottom: 12,
          }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              numberOfLines={2}
              accessibilityRole="header"
              style={{
                color: "#FFFFFF",
                fontSize: typeScale.body.size,
                fontWeight: "600",
              }}
            >
              {target.title}
            </Text>
            <Text
              style={{
                // U2.3c (D-60): amber is a caution only; "Mirrored · text reversed" says it in words, in the same
                // grey as the viewer's other side labels.
                color: "#BBBBBB",
                fontSize: typeScale.subhead.size,
              }}
            >
              {[side === "Mirrored" ? "Mirrored · text reversed" : side, status]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          <BigButton label="Close" onPress={onClose} />
        </View>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
          onLayout={({ nativeEvent: { layout } }) =>
            setViewport({ width: layout.width, height: layout.height })
          }
          maximumZoomScale={5}
          minimumZoomScale={1}
          centerContent
          bouncesZoom
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          {w > 0 && (
            <View
              accessible
              accessibilityRole="image"
              accessibilityLabel={flipLabel(
                `${target.title}. ${status}. Pinch to zoom.`,
                side,
              )}
              style={{
                width: w,
                height: w / ratio,
                transform: flipTransform(side),
              }}
            >
              <Frames file={target.file} plain={target.plain} labels={labels} />
            </View>
          )}
        </ScrollView>
        {target.plain && (
          <View
            style={{
              flexDirection: "row",
              gap: 12,
              justifyContent: "center",
              paddingVertical: 8,
              flexWrap: "wrap",
            }}
          >
            <BigButton
              label="Plain"
              selected={labels === 0}
              onPress={() => choose(0)}
            />
            <BigButton
              label="Labeled"
              selected={labels === 100}
              onPress={() => choose(100)}
            />
          </View>
        )}
        <Text
          style={{
            color: "#BBBBBB",
            fontSize: typeScale.caption.size,
            textAlign: "center",
            paddingBottom: 8,
          }}
        >
          {CREDIT}
        </Text>
      </SafeAreaView>
    </GuardedModal>
  );
}

function Photo({ photo }: { photo: BlockPhoto }) {
  const t = useTheme();
  const open = useContext(OpenZoom);
  const side = useContext(SideContext);
  return (
    <View style={{ width: 220, gap: 8 }}>
      <PressableScale
        accessibilityRole={Platform.OS === "web" ? "button" : "imagebutton"}
        accessibilityLabel={flipLabel(`${photo.title}. ${photo.caption}`, side)}
        accessibilityHint="Opens the image full screen"
        onPress={() => open({ title: photo.title, file: photo.file })}
      >
        <Image
          source={blockImageSource[photo.file]}
          style={{
            width: 220,
            aspectRatio: sizeOf(photo.file),
            maxHeight: 300,
            borderRadius: 12,
            backgroundColor: t.line,
            transform: flipTransform(side),
          }}
          resizeMode="cover"
        />
      </PressableScale>
      <Txt role="secondary">{photo.caption}</Txt>
      <Txt size={11} muted>
        {CREDIT}
      </Txt>
    </View>
  );
}

/** The same two mounted layers in both views keep partial opacity and
 * avoid swapping the zoomed image source when labels change. */
function Frames({
  file,
  plain,
  labels,
}: {
  file: string;
  plain?: string;
  labels: number;
}) {
  return (
    <>
      {plain && (
        <Image
          accessible={false}
          source={blockImageSource[plain]}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
        />
      )}
      <Image
        accessible={false}
        source={blockImageSource[file]}
        style={[
          StyleSheet.absoluteFill,
          { opacity: plain ? labels / 100 : 1 },
        ]}
        resizeMode="contain"
      />
    </>
  );
}

function Scan({ scan }: { scan: BlockScan }) {
  const t = useTheme();
  const [labels, setLabels] = useState(100);
  const ratio = sizeOf(scan.labeled);
  const open = useContext(OpenZoom);
  const side = useContext(SideContext);
  const description = flipLabel(
    `${scan.title}. ${scan.caption} Structures: ${scan.structures.join(", ")}.`,
    side,
  );
  return (
    <View style={{ gap: 8 }}>
      <Txt bold>{scan.title}</Txt>
      <PressableScale
        accessibilityRole={Platform.OS === "web" ? "button" : "imagebutton"}
        accessibilityLabel={description}
        accessibilityHint="Opens the image full screen"
        onPress={() =>
          open({
            title: scan.title,
            file: scan.labeled,
            plain: scan.plain,
            labels,
            onLabels: setLabels,
          })
        }
        style={{
          width: "100%",
          aspectRatio: ratio,
          borderRadius: 12,
          overflow: "hidden",
          backgroundColor: "#000",
          transform: flipTransform(side),
        }}
      >
        <Frames file={scan.labeled} plain={scan.plain} labels={labels} />
      </PressableScale>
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
            minimumTrackTintColor={t.accent}
            accessibilityLabel="Label overlay, percent"
          />
        </>
      ) : null}
      <Txt role="secondary">{scan.caption}</Txt>
      <View style={{ gap: 2 }}>
        <Txt role="body" bold>
          Find on the screen
        </Txt>
        {scan.structures.map((s) => (
          <Txt key={s} role="body">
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
  const [zoom, setZoom] = useState<ZoomTarget | null>(null);
  const [side, setSide] = useState<Side>("As imaged");
  return (
    <SideContext.Provider value={side}>
      <OpenZoom.Provider value={setZoom}>
        <ZoomView
          key={zoom?.file ?? "none"}
          target={zoom}
          onClose={() => setZoom(null)}
        />
        <Panel
          title="Images"
          subtitle="Area, probe position and ultrasound"
          tone="slate"
          icon="layers"
        >
          {/* S-008 (packet 008: image first): the area photo leads; the Side choice sits above the probe and scan
              images it matters most for, and still mirrors every image on the page. */}
          <Strip title="Area of anesthesia" photos={set.area} />
          <Choice
            label="Side"
            value={side}
            options={[...SIDE_OPTIONS]}
            onChange={(v) => setSide(v as Side)}
          />
          {side === "Mirrored" && (
            <Txt role="secondary" muted>
              {MIRROR_NOTE}
            </Txt>
          )}
          <Strip title="Patient and probe position" photos={set.probe} />
          {set.scans.map((s) => (
            <Scan key={s.labeled} scan={s} />
          ))}
          <Txt role="secondary" muted>
            Tap an image to open it full screen and pinch to zoom.
          </Txt>
        </Panel>
      </OpenZoom.Provider>
    </SideContext.Provider>
  );
}
