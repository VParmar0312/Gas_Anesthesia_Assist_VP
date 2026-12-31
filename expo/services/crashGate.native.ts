/**
 * S-821: puts services/crashText.ts in place. index.ts imports it before anything else of the app. In development nothing
 * changes: the whole message stays on the developer's screen.
 */
import ExceptionsManager from "react-native/Libraries/Core/ExceptionsManager";
import { withholdWords, type Ways } from "./crashText";

if (!__DEV__)
  withholdWords({
    errorUtils: (globalThis as { ErrorUtils?: Ways["errorUtils"] }).ErrorUtils,
    reporter: ExceptionsManager,
    console: globalThis.console,
  });
