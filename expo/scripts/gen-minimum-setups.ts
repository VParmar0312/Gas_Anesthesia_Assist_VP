/** S-095: writes content/acgme/minimumSetups.ts (scripts/minimumSetups.ts). Run after changing the setups or the board parser. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { minimumSetupsFile } from "./minimumSetups";

writeFileSync(join(__dirname, "..", "content", "acgme", "minimumSetups.ts"), minimumSetupsFile());
console.log("wrote content/acgme/minimumSetups.ts");
