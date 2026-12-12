import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crisisProtocols } from "../content/appstore/crisisProtocols.v1";
import { crisisV1Sources } from "../content/crisisV1Sources";
import { sources } from "../content/sources";

test("V-D52l: every v1 crisis protocol names at least one source, and every id resolves", () => {
  assert.deepEqual(
    Object.keys(crisisV1Sources).sort(),
    crisisProtocols.map((p) => p.id).sort(),
  );
  for (const [id, ids] of Object.entries(crisisV1Sources)) {
    assert.ok(ids.length > 0, id);
    for (const s of ids)
      assert.ok(sources[s], `${id} cites unknown source ${s}`);
  }
});

test("V-D52l: the sources behind the V-D52c rulings are cited on their protocols", () => {
  assert.ok(crisisV1Sources["failed-airway"].includes("das-2015"));
  assert.ok(crisisV1Sources.hypoxia.includes("lit-laan2016"));
  assert.ok(crisisV1Sources["pulmonary-embolism"].includes("lit-raschke1993"));
  assert.ok(crisisV1Sources.last.includes("lit-leesohn2023"));
});

test("V-D52l: the v1 crisis screen shows the panel after the steps", () => {
  const screen = readFileSync("app/appstore/crisis/[protocolId].tsx", "utf8");
  assert.match(
    screen,
    /<CitationPanel ids=\{crisisV1Sources\[protocol\.id\] \?\? \[\]\} \/>/,
  );
  assert.ok(
    screen.indexOf("<CitationPanel") > screen.indexOf("protocol.steps.map"),
  );
});
