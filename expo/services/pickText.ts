/**
 * D-10a, D-34a: open a text file (calendar .ics, CSV, tab-separated) from Files, iCloud Drive or another app.
 *
 * Privacy (D-07, ADR-002 P0): a picked case list can hold identifiers, so the text is read into memory only. On the
 * phone the picker copies the file into the app's cache so it can be read; Gas deletes that copy straight after
 * reading, whether or not the read worked. Nothing is stored until the screen's own de-identified "Add" step.
 */
import { Platform } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { PICK_TYPES, PickKind, refusePicked } from "../utils/pickRules";

/** Opens the system file picker. Resolves to null when the person cancels; throws with a readable reason. */
export async function pickTextFile(
  kind: PickKind,
): Promise<{ name: string; text: string } | null> {
  const r = await DocumentPicker.getDocumentAsync({
    type: PICK_TYPES[kind],
    multiple: false,
    copyToCacheDirectory: true,
    base64: false,
  });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  const cached = Platform.OS === "web" ? null : new File(a.uri);
  try {
    const refused = refusePicked(kind, a.name, a.size);
    if (refused) throw Error(refused);
    const text = a.file ? await a.file.text() : await cached!.text();
    return { name: a.name, text };
  } finally {
    // Remove the cache copy even when reading failed.
    try {
      if (cached?.exists) cached.delete();
    } catch {
      /* the copy may already be gone; nothing else to do */
    }
  }
}
