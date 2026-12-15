/**
 * D-22 (D-13, ADR-001 §3.2–3.3): ACGME's own site inside Gas, in a web view the resident can show or hide. The
 * resident signs in on ACGME's page (iOS Password AutoFill offers their own saved password; Gas never sees it). The
 * session lives in the web view's persistent cookie store, so the next filing usually needs no sign-in.
 *
 * Top-level navigation stays on *.acgme.org; any other address opens in Safari instead. Gas injects only the scripts
 * the filing screen hands it, and the screen checks `canInjectFill` first; the scripts check the path and the absence
 * of a password field again on the page.
 *
 * A binary built before react-native-webview was added has no native view, and the web preview has none either: the
 * component then renders `fallback` so the screen can offer the copy-fields list.
 */
import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Linking, Platform, UIManager, View } from "react-native";
import { Button, Txt } from "../../components/ui";
import { acgmeLoadErrorText } from "../../content/acgme/webError";

export type AcgmeTabHandle = { inject: (script: string) => void; reload: () => void };

/** ACGME's Accreditation Data System, where residents reach the Case Log after signing in. */
export const ACGME_START = "https://apps.acgme.org/ads/";

export const isAcgmeHost = (url: string) => {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase();
    return u.protocol === "https:" && (h === "acgme.org" || h.endsWith(".acgme.org"));
  } catch {
    return false;
  }
};

/** Whether this binary carries the native web view. */
export function webViewAvailable(): boolean {
  if (Platform.OS === "web") return false;
  const m = UIManager as unknown as {
    hasViewManagerConfig?: (n: string) => boolean;
    getViewManagerConfig?: (n: string) => unknown;
  };
  if (m.hasViewManagerConfig) return m.hasViewManagerConfig("RNCWebView");
  return !!m.getViewManagerConfig?.("RNCWebView");
}

type Props = {
  visible: boolean;
  height: number;
  onUrl: (url: string) => void;
  onMessage: (data: string) => void;
  onLoaded: (url: string) => void;
  fallback: React.ReactNode;
  /** S-058: the first address (the learned case entry form); ACGME's start page when absent or not ACGME's. */
  start?: string;
};

const AcgmeTab = forwardRef<AcgmeTabHandle, Props>(function AcgmeTab(
  { visible, height, onUrl, onMessage, onLoaded, fallback, start },
  ref,
) {
  const view = useRef<any>(null);
  // Fixed when the tab mounts: learning the form later must not reload the page the resident is on.
  const [first] = useState(() => (start && isAcgmeHost(start) ? start : ACGME_START));
  useImperativeHandle(ref, () => ({
    inject: (script: string) => view.current?.injectJavaScript(script),
    reload: () => view.current?.reload(),
  }));
  if (!webViewAvailable()) return <>{fallback}</>;
  // Loaded only once the native view is known to exist, so an older binary never evaluates it.
  const { WebView } =
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("react-native-webview") as typeof import("react-native-webview");
  return (
    // Kept mounted while hidden so ACGME's page and session stay alive behind Gas's screen.
    <View
      style={{ height: visible ? height : 1, opacity: visible ? 1 : 0, overflow: "hidden" }}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
    >
      <WebView
        ref={view}
        source={{ uri: first }}
        originWhitelist={["https://*"]}
        sharedCookiesEnabled
        javaScriptEnabled
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(r) => {
          if (isAcgmeHost(r.url)) return true;
          if (/^https:\/\//.test(r.url)) void Linking.openURL(r.url);
          return false;
        }}
        onNavigationStateChange={(n) => onUrl(n.url)}
        onLoadEnd={(e) => onLoaded(e.nativeEvent.url)}
        // B-20c: offline or a failed load shows plain words and a retry instead of a blank page.
        renderError={(_domain, code) => (
          <View style={{ padding: 20, gap: 12 }}>
            <Txt>{acgmeLoadErrorText(code)}</Txt>
            <Button title="Try again" onPress={() => view.current?.reload()} />
          </View>
        )}
        onMessage={(e) => {
          // L-22 (part): a message counts only when the page that sent it is ACGME's own.
          if (isAcgmeHost(e.nativeEvent.url)) onMessage(e.nativeEvent.data);
        }}
      />
    </View>
  );
});

export default AcgmeTab;
