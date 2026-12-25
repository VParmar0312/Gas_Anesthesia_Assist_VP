# Spike S10: the recap image from `react-native-svg` `toDataURL`

> **Integrator's corrections, 24 Dec (`check-system.md` item 3).** "With no options the image has the view's own
> bounds" was not exact: with no options the module passes `svg.boundingBox`, the rect of the **last** `drawRect:`
> (`RNSVGSvgViewModule.mm:40-41`, `RNSVGSvgView.mm:326-340`), which is zero until the view has drawn once, and a call
> **with** options itself calls `drawRect:` with the option's bounds (`:384-395`) and leaves that box behind until
> the next redraw. So: variant C now has its own `Svg` (an A row can no longer inherit C's box), one run is made
> per mount (reload before a repeat), and a crash or an empty result on "Run S10" for variant B is the "never
> drawn" result, not a new fault.

Prepared 24 Dec 2026 by a read-only subagent. Nothing here was built or run. Code was checked by reading the
**installed** package source (`expo/node_modules/react-native-svg` 15.16.0, `expo/node_modules/expo-file-system`
58.0.18); the fallback's types were read from the **registry tarball** of `react-native-view-shot@6.1.1` over the
CDN (`https://unpkg.com/react-native-view-shot@6.1.1/lib/index.d.ts`). No line of this code was compiled.

Worktree: **A** (JavaScript only, today's dev client). Decides craft unit C10.6. Synthetic numbers only.

## 1. The question

Can Gas make the one share image of the recap (one hero numeral, three counts, one ornament; counts only) as a PNG
from an `Svg` element with `toDataURL`, with a known pixel size, in the light and the dark palette, on the smallest
and a large iPhone, with no new native module? If not, `react-native-view-shot` is the fallback (plan §4, Build A:
"only if spike S10 fails").

## 2. What the source already says (read before running)

| Fact | Where it was read |
|---|---|
| The method is `toDataURL(callback, options?)` on the `Svg` class instance: `toDataURL: (callback: (base64: string) => void, options?: object) => void` | `expo/node_modules/react-native-svg/lib/typescript/elements/Svg.d.ts:27`; implementation `src/elements/Svg.tsx:84-93` |
| The callback receives the base64 of a PNG, **without** a `data:` prefix | `apple/Elements/RNSVGSvgView.mm:400-401` (`UIImagePNGRepresentation`, then `base64EncodedStringWithOptions:`) |
| With no options the image has the rect of the view's last draw (`svg.boundingBox`; zero if the view never drew: corrected); with `{ width, height }` iOS makes a canvas of that size **in points** but still draws the art at the view's on-screen size (`drawRect:` passes `[self bounds]`), and the renderer uses the screen scale | `apple/RNSVGSvgViewModule.mm:40-56`; `apple/Elements/RNSVGSvgView.mm:326-340, 384-408` |
| The same defect is an open upstream issue: "toDataURL(callback, { width, height }) draws the SVG at its on-screen size in the top-left corner" | `gh issue view 3082 --repo software-mansion/react-native-svg` (open, created 15 Oct 2026, reported on 15.15.4; a volunteer offered a pull request on 6 Nov 2026; no fix released) |
| So the route to test is: **no size option**, and an `Svg` whose point size is the wanted pixel size divided by `PixelRatio.get()` | follows from the two rows above; this spike measures it |
| The base64 option is `NSDataBase64EncodingEndLineWithLineFeed`; an older report says the string held line breaks (closed) | `RNSVGSvgView.mm:401`; `gh issue view 1986 --repo software-mansion/react-native-svg` (closed 15 May 2024). The route strips `\r` and `\n` and records whether any were there |
| Text in an SVG is drawn with React Native's font lookup; the family is whatever string is passed | `apple/Text/RNSVGGlyphContext.mm:117-121` (`RCTFont updateFont:withFamily:`) |
| Generic font families are reported ignored on iOS | `gh issue view 2976 --repo software-mansion/react-native-svg` (open). Whether `ui-rounded` resolves is **not read**; row R4 below measures it |
| On the web `toDataURL` goes through a canvas; an open issue says it does not export images or fonts | `src/elements.web.ts:254-283`; issue 2887 (title only read) |
| Palettes are plain objects of hex strings, so both images can be drawn in one run whatever the system appearance is | `expo/constants/theme.ts:112` (`palettes.light`, `palettes.dark`) |
| A base64 string is written to a file with `file.write(content, { encoding: "base64" })` | `expo/node_modules/expo-file-system/build/internal/NativeFileSystem.types.d.ts:155`; `build/File.types.d.ts:39`; the app already writes files this way in `expo/services/export.ts:25-34` |

## 3. Files to add (worktree A only, never merged)

One file: `expo/app/spike/s10.tsx`. It is reached by `gas-anesthesia://spike/s10` (`expo/app/+native-intent.tsx:21-33`
turns the link's host and path into `/spike/s10`; `expo/content/routes.ts:14-21` leaves an unknown path alone; the
existing development link `gas-anesthesia://dev/seed` works the same way, `expo/app/dev/seed.tsx:2`). `spike` is not
in the private-route list (`expo/content/appLock.ts:54-69`), so the lock cover does not hide it.

```tsx
/**
 * SPIKE S10 (craft session C0b, throwaway). Draws a synthetic recap card as SVG in the light and dark palettes and
 * turns each into a PNG three ways. Synthetic counts only. Never merged.
 */
import React, { useCallback, useRef, useState } from "react";
import { Image, PixelRatio, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Rect, Text as SvgText } from "react-native-svg";
import { Directory, File, Paths } from "expo-file-system";
import { palettes } from "../../constants/theme";

const TARGET = { width: 1080, height: 1350 }; // pixels of the share image (4:5)
const ON_SCREEN = { width: 320, height: 400 }; // points of the visible preview
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** Width and height from a PNG's IHDR chunk (bytes 16 to 23), read from the first 32 base64 characters. */
function pngSize(b64: string): { width: number; height: number } | null {
  const bytes: number[] = [];
  for (let i = 0; i + 3 < 32 && i + 3 < b64.length; i += 4) {
    const n = [0, 1, 2, 3].map((k) => B64.indexOf(b64[i + k]));
    if (n.some((v) => v < 0)) return null;
    bytes.push((n[0] << 2) | (n[1] >> 4), ((n[1] & 15) << 4) | (n[2] >> 2), ((n[2] & 3) << 6) | n[3]);
  }
  if (bytes.length < 24 || bytes[0] !== 0x89 || bytes[1] !== 0x50) return null;
  const be = (o: number) => ((bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3]) >>> 0;
  return { width: be(16), height: be(20) };
}

type Scheme = "light" | "dark";
type Row = {
  id: string;
  scheme: Scheme;
  variant: "A on-screen, no options" | "B off-screen, sized by pixel ratio" | "C on-screen, with size options";
  ms: number;
  hadLineBreaks: boolean;
  base64Length: number;
  png: { width: number; height: number } | null;
  expected: { width: number; height: number };
  file: string | null;
  error: string | null;
};

/** The synthetic card. Drawn in a 1080 x 1350 viewBox so every variant scales the same art. */
function RecapArt({ scheme, family }: { scheme: Scheme; family?: string }) {
  const t = palettes[scheme];
  const counts: [string, string][] = [
    ["18", "General"],
    ["9", "Regional"],
    ["4", "Other"],
  ];
  return (
    <>
      <Rect x={0} y={0} width={1080} height={1350} fill={t.bg} />
      <Rect x={60} y={60} width={960} height={1230} rx={72} fill={t.surface} stroke={t.line} strokeWidth={3} />
      {/* The one ornament: a stand-in ring. C10.6 draws the real mark. */}
      <Circle cx={900} cy={220} r={64} fill="none" stroke={t.accent} strokeWidth={18} />
      <SvgText x={120} y={250} fontSize={54} fontWeight="600" fill={t.muted}>
        Synthetic month
      </SvgText>
      <SvgText x={120} y={640} fontSize={360} fontWeight="700" fontFamily={family} fill={t.text}>
        31
      </SvgText>
      <SvgText x={120} y={740} fontSize={60} fontWeight="600" fill={t.muted}>
        cases logged
      </SvgText>
      {counts.map(([n, label], i) => (
        <React.Fragment key={label}>
          <SvgText x={120 + i * 300} y={1010} fontSize={130} fontWeight="700" fontFamily={family} fill={t.text}>
            {n}
          </SvgText>
          <SvgText x={120 + i * 300} y={1090} fontSize={46} fontWeight="500" fill={t.muted}>
            {label}
          </SvgText>
        </React.Fragment>
      ))}
    </>
  );
}

export default function SpikeS10() {
  const scale = PixelRatio.get();
  const { width: windowWidth, height: windowHeight, fontScale } = useWindowDimensions();
  const onScreen = { light: useRef<Svg>(null), dark: useRef<Svg>(null) };
  const offScreen = { light: useRef<Svg>(null), dark: useRef<Svg>(null) };
  const rounded = useRef<Svg>(null);
  // Corrected: variant C draws with the option's bounds and leaves them in the view's boundingBox, so it gets its own Svg.
  const forC = { light: useRef<Svg>(null), dark: useRef<Svg>(null) };
  const [rows, setRows] = useState<Row[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const [state, setState] = useState("idle");

  const shoot = useCallback(
    (svg: Svg | null, options?: { width: number; height: number }) =>
      new Promise<{ b64: string; ms: number }>((resolve, reject) => {
        if (!svg) return reject(new Error("no Svg ref"));
        const started = performance.now();
        const timer = setTimeout(() => reject(new Error("no callback in 5 s")), 5000);
        const done = (b64: string) => {
          clearTimeout(timer);
          resolve({ b64: b64 ?? "", ms: Math.round(performance.now() - started) });
        };
        if (options) svg.toDataURL(done, options);
        else svg.toDataURL(done);
      }),
    [],
  );

  const run = useCallback(async () => {
    setState("running");
    const folder = new Directory(Paths.cache, "spike-s10");
    if (folder.exists) folder.delete();
    folder.create();
    const out: Row[] = [];
    const seen: Record<string, string> = {};
    const one = async (
      id: string,
      scheme: Scheme,
      variant: Row["variant"],
      svg: Svg | null,
      expected: Row["expected"],
      options?: { width: number; height: number },
    ) => {
      const row: Row = { id, scheme, variant, ms: -1, hadLineBreaks: false, base64Length: 0, png: null, expected, file: null, error: null };
      try {
        const { b64: raw, ms } = await shoot(svg, options);
        const b64 = raw.replace(/[\r\n]/g, "");
        row.ms = ms;
        row.hadLineBreaks = b64.length !== raw.length;
        row.base64Length = b64.length;
        row.png = pngSize(b64);
        if (b64) {
          const file = new File(folder, `${id}.png`);
          await file.write(b64, { encoding: "base64" });
          row.file = file.uri;
          seen[id] = `data:image/png;base64,${b64}`;
        } else row.error = "empty string";
      } catch (e) {
        row.error = e instanceof Error ? e.message : String(e);
      }
      out.push(row);
    };
    const px = (points: number) => Math.round(points * scale);
    for (const scheme of ["light", "dark"] as const) {
      await one(`A-${scheme}`, scheme, "A on-screen, no options", onScreen[scheme].current, {
        width: px(ON_SCREEN.width),
        height: px(ON_SCREEN.height),
      });
      await one(`B-${scheme}`, scheme, "B off-screen, sized by pixel ratio", offScreen[scheme].current, TARGET);
      await one(`C-${scheme}`, scheme, "C on-screen, with size options", forC[scheme].current, TARGET, TARGET);
    }
    await one("R4-rounded", "light", "A on-screen, no options", rounded.current, { width: px(ON_SCREEN.width), height: px(ON_SCREEN.height) });
    const report = {
      spike: "S10",
      platform: Platform.OS,
      version: String(Platform.Version),
      pixelRatio: scale,
      fontScale,
      window: { width: windowWidth, height: windowHeight },
      rows: out,
    };
    await new File(folder, "result.json").write(JSON.stringify(report, null, 2));
    console.log("[S10]", JSON.stringify(report));
    setRows(out);
    setPreviews(seen);
    setState("done");
  }, [fontScale, scale, shoot, windowHeight, windowWidth]);

  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ flex: 1, backgroundColor: "#FFFFFF" }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text accessibilityRole="header" style={{ fontSize: 20, fontWeight: "700" }}>
        Spike S10: recap image
      </Text>
      <Text testID="s10-state">
        state: {state} · pixel ratio {scale} · window {Math.round(windowWidth)} x {Math.round(windowHeight)}
      </Text>
      <Pressable accessibilityRole="button" testID="s10-run" onPress={() => void run()} style={{ minHeight: 48, justifyContent: "center", backgroundColor: "#006D66", paddingHorizontal: 16, borderRadius: 12 }}>
        <Text style={{ color: "#FFFFFF", fontWeight: "600" }}>Run S10</Text>
      </Pressable>

      {(["light", "dark"] as const).map((scheme) => (
        <Svg key={scheme} ref={onScreen[scheme]} width={ON_SCREEN.width} height={ON_SCREEN.height} viewBox="0 0 1080 1350">
          <RecapArt scheme={scheme} />
        </Svg>
      ))}
      <Svg ref={rounded} width={ON_SCREEN.width} height={ON_SCREEN.height} viewBox="0 0 1080 1350">
        <RecapArt scheme="light" family="ui-rounded" />
      </Svg>
      {(['light', 'dark'] as const).map((scheme) => (
        <Svg key={`c-${scheme}`} ref={forC[scheme]} width={ON_SCREEN.width} height={ON_SCREEN.height} viewBox="0 0 1080 1350">
          <RecapArt scheme={scheme} />
        </Svg>
      ))}

      {/* Off screen: laid out at target pixels / pixel ratio, wider than an iPhone SE, never visible. */}
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: "absolute", left: -20000, top: 0 }}>
        {(["light", "dark"] as const).map((scheme) => (
          <Svg key={scheme} ref={offScreen[scheme]} width={TARGET.width / scale} height={TARGET.height / scale} viewBox="0 0 1080 1350">
            <RecapArt scheme={scheme} />
          </Svg>
        ))}
      </View>

      {rows.map((r) => (
        <View key={r.id} style={{ gap: 4 }}>
          <Text testID={`s10-row-${r.id}`} selectable>
            {r.id}: {r.png ? `${r.png.width} x ${r.png.height}` : "no PNG"} (expected {r.expected.width} x {r.expected.height}) · {r.ms} ms · line breaks {String(r.hadLineBreaks)}
            {r.error ? ` · ERROR ${r.error}` : ""}
          </Text>
          {previews[r.id] ? <Image source={{ uri: previews[r.id] }} style={{ width: 160, height: 200, borderWidth: 1, borderColor: "#C8D1DF" }} resizeMode="contain" /> : null}
        </View>
      ))}
    </ScrollView>
  );
}
```

Notes for the builder:

- `useRef<Svg>` uses the default export's class type. If TypeScript refuses `ref={...}` on `Svg`, type the ref as
  `React.RefObject<Svg | null>`; do not change what is called.
- The off-screen host is an absolutely placed `View` at `left: -20000`. If variant B returns an empty string or a
  zero-size PNG, try once with the host at `left: 0, top: 0, opacity: 0` and say which was used. Whether Fabric lays
  out and keeps a view that far off screen was **not read**; that is part of what this spike measures.
- The route imports nothing from the app's kit on purpose, so a kit change cannot break the spike.
- **One run per mount (corrected).** Scroll the whole page once before tapping "Run S10" so every on-screen `Svg`
  has drawn, and reload the app (or reopen the link after a terminate) before a repeat. The off-screen `Svg` of
  variant B may never have drawn: then the renderer gets a zero size (what iOS does with that, an empty string or
  an exception, was not read). Treat a crash or an empty B row as that result, try the `opacity: 0` placement, and
  record which happened.

## 4. Steps on the simulator

Devices: "Gas SE" `4C711ACD-0141-4787-8F87-EE298B4361A5` (iOS 26.2, 375 x 667 points, pixel ratio expected 2) and
"iPhone 17 Pro" `2599DBB5-369A-4868-B6E3-AF52C120ABA5` (iOS 26.2, pixel ratio expected 3). The development build's
bundle ID is `app.rork.anesthassist-medical-suite.dev` (`expo/app.config.ts:132`).

```sh
# 0. From worktree A. Metro with the mock host, as the project's own script does it (expo/package.json "sim:metro").
cd <worktree A>/expo && npm run sim:metro          # keep it running; read "[S10]" lines from its output

# 1. Per device (UDID = one of the two above)
BUNDLE=app.rork.anesthassist-medical-suite.dev
xcrun simctl listapps "$UDID" | grep -c "$BUNDLE"   # must print 1 or more: today's dev client is installed
xcrun simctl openurl "$UDID" "gas-anesthesia://spike/s10"
# 2. Tap "Run S10" (testID s10-run) with the simulator tool; wait for "state: done".
# 3. Pull the files
DATA=$(xcrun simctl get_app_container "$UDID" "$BUNDLE" data)
OUT=<worktree A>/../s10-out/$UDID && mkdir -p "$OUT" && cp "$DATA"/Library/Caches/spike-s10/* "$OUT"/
for f in "$OUT"/*.png; do sips -g pixelWidth -g pixelHeight "$f"; file "$f"; stat -f "%z bytes %N" "$f"; done
cat "$OUT"/result.json
```

Then look at every PNG (open it with the image reader): the card, the ring, the big numeral, the three counts and
their labels must all be inside the image and not clipped; text colour and ground must be the palette's
(`#18253E` on `#F3F5FA`/`#FFFFFF` light; the dark palette's `text` on its `bg`, `expo/constants/theme.ts:112` on).

Run the whole sequence once more on Gas SE with the simulator's text size at its largest
(Settings, Accessibility, Display and Text Size, Larger Text; the tool cannot set it by command as far as was read
with `xcrun simctl ui`): SVG text takes explicit sizes, so the PNG must be **identical in pixel size** and the art
unchanged. Record `fontScale` from `result.json`.

Optional, same worktree, only if the lead wants the web twin measured: `npx expo start --web` is a heavy command and
goes through `zsh scratch/ultracode/heavy.sh`; open `/spike/s10`, press Run, read the rows. The web path is a canvas
(`src/elements.web.ts:254-283`).

iOS 18: open until the owner installs the runtime. (Nothing in this spike is version-gated; the renderer call is
`UIGraphicsImageRenderer`, the same on iOS 18. One run on "Gas 18" when it exists closes the row.)

## 5. What to record

One table per device from `result.json`:

| Row | Scheme | PNG pixels | Expected | ms | Line breaks | File bytes |
|---|---|---|---|---|---|---|

Plus: which off-screen placement was used; whether `C-*` shows the art small in the top-left corner (confirms issue
3082 on 15.16.0); whether `R4-rounded` draws rounded digits (compare with `A-light` side by side); any red-box or
Metro error text in full.

## 6. Go / no-go

The plan gives no number for S10 beyond "SVG `toDataURL` on SE and Pro, light and dark" and C10.6's "the exact image
previewed before the share sheet; if no image route works the card ships with a text share". The numbers below are
this protocol's proposal; the lead may change them before the run, not after.

**Go (C10.6 uses `toDataURL`, no new module)** when all of these hold on both devices:

1. `B-light` and `B-dark` are PNGs of exactly **1080 x 1350** pixels (4 of 4 images across the two devices), read by
   `sips`, and the JavaScript-side size agrees.
2. In each of the 4 images nothing is clipped and the colours are the palette's (looked at, one by one).
3. `ms` for each B row is **500 or less** in the development build (a debug bundle; a release build is faster).
4. Each B file is **under 1 MB**.
5. At the largest text size on Gas SE the B images keep 1080 x 1350.
6. The preview `Image` on screen shows the same picture as the file.

**No-go** when any B row is empty, has the wrong size, or is clipped, in both off-screen placements. Then C1.0
installs `react-native-view-shot` at Expo's pin **6.1.1** (`expo/node_modules/expo/bundledNativeModules.json`; the
registry's newest is 6.4.1) and C10.6 uses `captureRef(viewRef, { format: "png", result: "base64", width, height })`
(`captureRef(view, options?): Promise<string>`, read in the 6.1.1 tarball's `lib/index.d.ts`). Use `result:
"base64"`, never the default `"tmpfile"`: the default writes under the temporary directory (`ios/RNViewShot.mm:40`,
read in the tarball). The fallback itself needs the native module, so it can only be measured in the candidate
build of worktree B (see §8).

**A partial result is a result:** if A rows pass and B rows fail, the image can still be made at on-screen size times
the pixel ratio (640 x 800 on SE, 960 x 1200 on Pro). Say so; the lead decides whether a device-dependent size is
acceptable before choosing view-shot.

Variant C is expected to be wrong (issue 3082). It is recorded, never used.

## 7. What a simulator cannot show (phone checks, never marked done here)

- The share sheet's preview and what Messages or Mail does with the PNG (needs `expo-sharing`, Build A, and a phone).
- Colour as seen on a phone display (wide-gamut), and how long the call takes on an iPhone 14 Pro in a release build.
- VoiceOver over the preview image.

## 8. What the one candidate native build (worktree B) must already contain for S10

- Nothing for the main route: S10 runs on today's dev client.
- For the fallback to be measurable without a second build: `react-native-view-shot@6.1.1` installed in worktree B
  (throwaway), no plugin, no Info.plist key, no entitlement. A second button in the same route then calls
  `captureRef` on a plain `View` that wraps the on-screen `Svg`. Remove the package from the list again if S10 passed
  before the build is made.
- `expo-sharing@~58.0.25` (already in the Build A list) if the lead wants to see the share sheet take the PNG on the
  simulator: `Sharing.shareAsync(file.uri, { UTI: "public.png", mimeType: "image/png" })`
  (`shareAsync(url: string, options?: SharingOptions)`, read in the 58.0.25 tarball's `src/Sharing.ts:28`).
