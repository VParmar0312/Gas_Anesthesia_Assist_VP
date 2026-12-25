// node engine-assert.js <file.map> : where "react-native-reanimated/src" and "react-native-worklets/src" occur in a source map.
// The protocol's `grep -c` counts lines, and the map is one line whose sourcesContent holds gesture-handler's own
// require() text, so grep prints 1 with no Reanimated file bundled. This counts `sources` entries and, separately,
// sourcesContent bodies that only mention the string.
const fs = require("fs");
const map = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const maps = map.sections ? map.sections.map((s) => s.map) : [map];
for (const needle of ["react-native-reanimated/src", "react-native-worklets/src", "node_modules/react-native-reanimated/", "node_modules/react-native-worklets/", "shims/notInstalled"]) {
  let inSources = 0;
  const mentions = [];
  for (const m of maps) (m.sources || []).forEach((src, i) => {
    if (src.includes(needle)) inSources += 1;
    const body = m.sourcesContent && m.sourcesContent[i];
    if (body && body.includes(needle)) mentions.push(src.replace(/^.*node_modules\//, "node_modules/"));
  });
  console.log(`${needle}\tsources entries: ${inSources}\tmentioned in the text of ${mentions.length} file(s)${mentions.length ? ": " + mentions.join(", ") : ""}`);
}
