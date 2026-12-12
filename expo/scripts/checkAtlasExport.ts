/** Check a local distribution copy over stdin without recording its filename. */
import { readFileSync } from "node:fs";
import { checkAtlasMetadata } from "./atlasMetadata";

try {
  const data = readFileSync(0);
  checkAtlasMetadata(data[0] === 0xff ? "export.jpg" : "export.png", data);
  console.log(
    "Container check passed. Inspect the pixels, source and rights separately.",
  );
} catch (error) {
  console.error(
    error instanceof Error && error.message.startsWith("Atlas export rejected:")
      ? error.message
      : "Unable to check distribution copy.",
  );
  process.exitCode = 1;
}
