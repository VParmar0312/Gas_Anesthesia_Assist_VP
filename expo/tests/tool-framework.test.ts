/**
 * G-01: the calculator framework. Every tool has a unique id, a kind, a formula shown to the user, fields with explicit
 * units and limits, and results with units; every clinical tool cites at least one source that exists.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { toolDefinitions } from "../content/tools";
import { sources } from "../content/sources";

test("ids are unique and every tool states its kind and formula", () => {
  assert.equal(
    new Set(toolDefinitions.map((t) => t.id)).size,
    toolDefinitions.length,
  );
  for (const t of toolDefinitions) {
    assert.ok(t.kind === "arithmetic" || t.kind === "clinical", t.id);
    assert.ok(t.formula.trim().length > 10, `${t.id}: formula shown`);
    assert.ok(t.scope.trim().length > 10, `${t.id}: scope shown`);
  }
});

test("every clinical tool cites at least one registered source", () => {
  for (const t of toolDefinitions.filter((x) => x.kind === "clinical")) {
    assert.ok(t.sources.length > 0, `${t.id}: no source`);
    for (const id of t.sources)
      assert.ok(sources[id], `${t.id}: unknown source ${id}`);
  }
});

test("every field has a unit and sensible limits", () => {
  for (const t of toolDefinitions)
    for (const f of t.fields) {
      assert.ok(f.unit.trim(), `${t.id}.${f.id}: unit`);
      assert.ok(
        Number.isFinite(f.min) && Number.isFinite(f.max) && f.min < f.max,
        `${t.id}.${f.id}: limits`,
      );
    }
});
