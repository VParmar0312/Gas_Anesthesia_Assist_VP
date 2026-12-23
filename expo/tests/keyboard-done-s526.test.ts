import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Disk } from "./helpers/iosStorage";
import { appStores, nodes, screen } from "./helpers/screen";

/**
 * S-526: the iPhone's number pad has no Return key, and React Native ties a keyboard bar to the first field with its id
 * only (RCTInputAccessoryComponentView). A second field that shares the id has no Done, and Save stays under the pad.
 */
const ROOT = join(__dirname, "..");
const drawn = (tree: ReturnType<typeof nodes>) => ({
  fields: tree.filter((n) => n.type === "TextInput").map((n) => n.props.inputAccessoryViewID),
  bars: tree.filter((n) => n.type === "KeyboardDone").map((n) => n.props.id),
});

test("S-526: every number field ties a Done bar of its own; a text field ties none", (t) => {
  const { data } = appStores(t, new Disk());
  const kit = screen("components/ui/Field.tsx", data);
  for (const keyboard of ["number-pad", "decimal-pad"]) {
    const { fields, bars } = drawn(kit.draw("Field", { label: "Weight", value: "", keyboard }));
    assert.equal(fields.length, 1);
    assert.ok(fields[0], keyboard);
    assert.deepEqual(bars, fields, keyboard);
  }
  assert.deepEqual(drawn(screen("components/ui/Field.tsx", data).draw("Field", { label: "Note", value: "" })), { fields: [undefined], bars: [] });
});

test("S-526: on the web and Android no number field ties a bar", (t) => {
  const { data } = appStores(t, new Disk());
  const web = {
    "react-native": new Proxy({ Platform: { OS: "web" }, useWindowDimensions: () => ({ width: 375, height: 667 }) } as Record<string, unknown>, {
      get: (o, k) => (typeof k === "string" && k in o ? o[k] : k),
    }),
  };
  const tree = screen("components/ui/Field.tsx", data, web).draw("Field", { label: "Weight", value: "", keyboard: "decimal-pad" });
  assert.deepEqual(drawn(tree), { fields: [undefined], bars: [] });
});

test("S-526: no screen shares a bar between fields or draws a number pad without one", () => {
  const files = ["app", "components", "features"].flatMap((d) =>
    readdirSync(join(ROOT, d), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => join(d, f)),
  );
  assert.ok(files.length > 100);
  const has = (re: RegExp) => files.filter((f) => re.test(readFileSync(join(ROOT, f), "utf8"))).sort();
  // Field and the typed slider value draw the bar beside their own input; every other number field is a Field.
  const own = ["components/ui/AdaptiveSlider.tsx", "components/ui/Field.tsx"];
  assert.deepEqual(has(/<KeyboardDone\b/), own);
  assert.deepEqual(has(/inputAccessoryViewID/), own);
  assert.deepEqual(has(/keyboardType=|inputMode=/), own);
});
