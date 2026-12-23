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
 *
 * U3.1 (S-081, T21): in a development build pointed at the local mock ACGME server, the tab opens the mock's entry
 * form and lets only that one exact origin through, never the live site (content/acgme/devSite.ts). A development build with no mock
 * renders `fallback`, so it never opens the live site. S-162: in mock mode an ACGME address is neither loaded nor
 * handed to Safari (requestAction); the whitelist lets every address reach that check.
 */
import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { Linking, Platform, UIManager, View } from "react-native";
import { Button, Txt } from "../../components/ui";
import { acgmeLoadErrorText } from "../../content/acgme/webError";
import {
  AcgmeHostMode,
  acgmeHostMode,
  firstAddress,
  isMockUrl,
  requestAction,
} from "../../content/acgme/devSite";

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
  /** S-246: the system ended the page's process. The caller opens a new tab; reload() could send a form again. */
  onClosed: () => void;
  fallback: React.ReactNode;
  /**
   * S-058: the first address (the learned case entry form, or S-254 the case list for a submitted case); ACGME's start
   * page when absent or not ACGME's.
   */
  start?: string;
  /** U3.1: which host the tab may open; read from the build when absent. */
  mode?: AcgmeHostMode;
};

const AcgmeTab = forwardRef<AcgmeTabHandle, Props>(function AcgmeTab(
  { visible, height, onUrl, onMessage, onLoaded, onClosed, fallback, start, mode },
  ref,
) {
  const view = useRef<any>(null);
  const [host] = useState(() => mode ?? acgmeHostMode());
  // Fixed when the tab mounts: learning the form later must not reload the page the resident is on.
  // S-162: mock mode always starts on the mock's own entry form or list, never an ACGME address.
  const [first] = useState(() => firstAddress(host, start, isAcgmeHost, ACGME_START));
  // In mock mode only the mock's exact origin, never the live site (D-106); otherwise only ACGME's own hosts.
  const allowed = (url: string) =>
    host.kind === "mock" ? isMockUrl(url, host) : isAcgmeHost(url);
  useImperativeHandle(ref, () => ({
    inject: (script: string) => view.current?.injectJavaScript(script),
    reload: () => view.current?.reload(),
  }));
  if (!webViewAvailable() || host.kind === "off") return <>{fallback}</>;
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
        // S-162: in mock mode every address passes the library's whitelist, so the handler below decides each one.
        // react-native-webview hands an address that fails the whitelist straight to Linking.openURL (Safari) without
        // asking the handler; the handler still loads only the mock's exact origin (allowed).
        originWhitelist={host.kind === "mock" ? ["*"] : ["https://*"]}
        sharedCookiesEnabled
        javaScriptEnabled
        setSupportMultipleWindows={false}
        onShouldStartLoadWithRequest={(r) => {
          if (allowed(r.url)) return true;
          // S-162: in mock mode an ACGME address is blocked outright, never handed to Safari.
          if (requestAction(r.url, host, isAcgmeHost) === "open") void Linking.openURL(r.url);
          return false;
        }}
        onNavigationStateChange={(n) => onUrl(n.url)}
        onLoadEnd={(e) => onLoaded(e.nativeEvent.url)}
        onContentProcessDidTerminate={onClosed}
        onRenderProcessGone={onClosed}
        // B-20c: offline or a failed load shows plain words and a retry instead of a blank page.
        renderError={(_domain, code) => (
          <View style={{ padding: 20, gap: 12 }}>
            <Txt>{acgmeLoadErrorText(code)}</Txt>
            <Button title="Try again" onPress={() => view.current?.reload()} />
          </View>
        )}
        onMessage={(e) => {
          // L-22 (part): a message counts only when the page that sent it is ACGME's own (or, U3.1, the dev mock's).
          if (allowed(e.nativeEvent.url)) onMessage(e.nativeEvent.data);
        }}
      />
    </View>
  );
});

export default AcgmeTab;
