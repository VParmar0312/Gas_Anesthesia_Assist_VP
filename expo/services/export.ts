import { Platform, Share } from "react-native";
import { Directory, File, Paths } from "expo-file-system";
/**
 * Hands a file over: the share sheet on the phone, a download on the web. False when the sheet was closed and nothing
 * was shared. S-097: on iOS the sheet gets a real file; plain text (a block note) stays text, to paste. The copy it
 * reads is not encrypted, so its folder is removed when the sheet closes, with any copy left when Gas was closed.
 */
export async function exportText(
  filename: string,
  text: string,
  mime = "application/json",
): Promise<boolean> {
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
  const share = async (content: { url: string } | { title: string; message: string }) =>
    (await Share.share(content)).action !== Share.dismissedAction;
  if (Platform.OS !== "ios" || mime === "text/plain") return share({ title: filename, message: text });
  const folder = new Directory(Paths.cache, "export");
  const clear = () => {
    if (folder.exists) folder.delete();
  };
  clear();
  try {
    folder.create();
    const file = new File(folder, filename);
    await file.write(text);
    return await share({ url: file.uri });
  } finally {
    clear();
  }
}
