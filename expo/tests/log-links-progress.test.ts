/**
 * Fresh read of C3 (S-902): the Log tab stands on Progress, and Today's Repeat last, a template, a case to correct or Wrap up
 * brings it something to do. What reads those is drawn under Cases alone, so the tab goes there, at each press; and a resident who then
 * chooses Progress stays there. Synthetic data only.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Disk } from "./helpers/iosStorage";
import { appStores } from "./helpers/screen";
import { underReact } from "./helpers/underReact";

test("S-902: a link with something to do takes the Log tab from Progress to Cases, each time; Progress is free to choose after it", async (t) => {
  const { data } = appStores(t, new Disk());
  await Promise.all(data.allStores.map(({ store }) => store.load()));
  const p = await underReact(t, "app/(tabs)/log/index.tsx", data, (m) => m.default, { "content/onboarding": { logView: () => ({ title: "Log", acgme: true }) } });
  const on = () => (p.parts().some((x) => x.type === "ProgressView") ? "progress" : p.parts().some((x) => x.type === "QuickLogProvider") ? "cases" : "neither");
  const progress = () => p.step("tap", () => p.part("Segmented").onChange("progress"));
  assert.equal(on(), "cases");
  for (const link of [{ repeat: "last" }, { repeat: "last" }, { template: "cardiac-cpb" }, { edit: "case7" }, { wrap: "1" }]) {
    await progress();
    assert.equal(on(), "progress", "nothing in the address: Progress stands");
    await p.link(link);
    assert.equal(on(), "cases", JSON.stringify(link));
    // Not taken away yet, as while a store is still read: the resident's own choice counts.
    await progress();
    assert.equal(on(), "progress", `${JSON.stringify(link)}: chosen after it`);
    await p.link({});
    assert.equal(on(), "progress");
  }
  await p.close();
});
