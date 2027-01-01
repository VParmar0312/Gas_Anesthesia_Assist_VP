import { OrOriginPalette } from "../components/shell/OrOriginPalette";
import CaptureSheet from "../features/capture/CaptureSheet";

/** S-216 (K1): opened from a dimmed OR tab, the sheet is dim as the tab is; from anywhere else it follows Gas's own light or dark. */
export default function Capture() {
  return (
    <OrOriginPalette screen="capture">
      <CaptureSheet />
    </OrOriginPalette>
  );
}
