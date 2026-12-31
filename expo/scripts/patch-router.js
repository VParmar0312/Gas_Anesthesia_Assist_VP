// S-900: one effect of expo-router 58.1.2 is put right after `npm ci` and a plain `npm install` ("postinstall" in package.json).
// After `npx expo install`, or npm with a package's name, run it by hand: node scripts/patch-router.js
//
// A tab that is first shown by a link or a button with parameters gets a mark of the router's own beside them. When the page has
// appeared, the router takes the mark off by writing all the parameters back, from a copy made as the page was first shown: what
// the page had taken away since (Wrap up's `wrap`, Library's `focus`) was there again, and the page did it all once more. Now it
// takes away its mark and nothing else, so no copy is written, however the two fall in time.
//
// It stops with an error when the code is not as expected, so that a new version of the router is looked at and never patched blind.
const fs = require("node:fs");
const path = require("node:path");

const FILE = path.join(path.dirname(require.resolve("expo-router/package.json")), "build/useScreens.js");
const MARK = "_navigationParams.INTERNAL_EXPO_ROUTER_NO_ANIMATION_PARAM_NAME";
const PAD = " ".repeat(24);
/** Each change as [published, put right]. */
const CHANGES = [
  [
    `${PAD}navigation.dispatchSync(_native.CommonActions.replaceParams((0, _navigationParams.removeParams)(route?.params, [\n${PAD}    ${MARK}\n${PAD}])));\n`,
    `${PAD}navigation.dispatchSync(_native.CommonActions.setParams({\n${PAD}    [${MARK}]: undefined\n${PAD}}));\n`,
  ],
  // The listener asks whether the mark is there: of the present parameters, not of the first.
  [
    "        }, [\n            navigation\n        ]);\n        const hasRouteKey",
    "        }, [\n            navigation,\n            route?.params\n        ]);\n        const hasRouteKey",
  ],
];
const once = (text, part) => text.split(part).length === 2;

/** The router's file put right; the same text when it already is. */
function patched(text) {
  if (CHANGES.every(([was, is]) => once(text, is) && !text.includes(was))) return text;
  if (!CHANGES.every(([was]) => once(text, was)))
    throw new Error(`S-900: ${FILE} is not the expo-router this fix was written for (58.1.2).`);
  return CHANGES.reduce((now, [was, is]) => now.replace(was, () => is), text);
}

module.exports = { FILE, patched };

if (require.main === module) {
  try {
    const text = fs.readFileSync(FILE, "utf8");
    const next = patched(text);
    if (next !== text) {
      // A new file in its place: another checkout's node_modules may share this one by a hard link.
      fs.writeFileSync(`${FILE}.new`, next);
      fs.renameSync(`${FILE}.new`, FILE);
    }
    console.log(`expo-router: S-900 ${next === text ? "already put right" : "put right in build/useScreens.js"}`);
  } catch (e) {
    console.error(`${e.message}\nNothing was built or sent. Give this message to the coding session: it is to read expo/scripts/patch-router.js and check whether this version of the router still needs the fix.`);
    process.exitCode = 1;
  }
}
