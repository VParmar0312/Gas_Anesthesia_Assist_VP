/**
 * U1.2 (S-072): print a synthetic scene as JSON ({ storageKey: value }) for the web scripts (scripts/synthetic-lists.js
 * sceneSeed). Synthetic data only.
 *
 *   expo/node_modules/.bin/tsx expo/scripts/dev-scene.ts demo [YYYY-MM-DD]
 */
import { isSceneName, scene } from "../content/devScenes";
import { localDate } from "../content/serviceDay";

const [name, today = localDate()] = process.argv.slice(2);
if (!isSceneName(name)) {
  console.error("usage: tsx expo/scripts/dev-scene.ts demo|v1|empty [YYYY-MM-DD]");
  process.exit(2);
}
process.stdout.write(JSON.stringify(scene(name, today)));
