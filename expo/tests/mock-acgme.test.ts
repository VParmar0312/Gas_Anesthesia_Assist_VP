/** D-21: the mock ACGME pages are built from the field map and behave like a signed-in case log. Synthetic data. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fieldMap } from "../content/acgme/fieldmap";
import { entryPage, PATHS, signInPage } from "./mock-acgme/pages";
import { defaultLists, startMockAcgme } from "./mock-acgme/server";

test("the entry page shows every map field by its label, with every listed option, and no Gas field names", () => {
  const { html } = entryPage(fieldMap, defaultLists);
  for (const f of fieldMap.fields) {
    assert.ok(html.includes(`>${f.label.replace("<", "&lt;")}</`), f.label);
    if (Array.isArray(f.options))
      for (const o of f.options)
        assert.ok(
          html.includes(`>${o.replace(/</g, "&lt;")}</`),
          `${f.id}: ${o}`,
        );
  }
  for (const name of [
    "caseId",
    "yearInProgram",
    "ageBand",
    "anesthesia",
    "lifeThreatening",
  ])
    assert.ok(
      !html.includes(`"${name}"`),
      `Gas name ${name} leaked into the mock page`,
    );
  assert.equal((html.match(/type="submit"/g) ?? []).length, 1);
});

test("the sign-in page has a password field and no case fields", () => {
  const html = signInPage();
  assert.ok(html.includes('type="password"'));
  assert.ok(!html.includes("Case ID"));
});

test("the mock server signs in, accepts one entry by option code, and lists it with a case number", async () => {
  const m = await startMockAcgme();
  try {
    const first = await fetch(m.url + PATHS.entry, { redirect: "manual" });
    assert.equal(first.status, 303);
    assert.equal(first.headers.get("location"), PATHS.signIn);
    const signIn = await fetch(m.url + PATHS.signIn, {
      method: "POST",
      body: "u=x&p=y",
      redirect: "manual",
    });
    const cookie = signIn.headers.get("set-cookie")!.split(";")[0];
    const { formNames } = entryPage(fieldMap, defaultLists);
    const name = (id: string) =>
      Object.keys(formNames).find((k) => formNames[k].field.id === id)!;
    const body = new URLSearchParams();
    body.set(name("caseId"), "G-7K3Q9");
    body.set(name("caseDate"), "2027-03-04");
    body.set(name("patientAge"), "o2");
    body.set(name("body"), "o0");
    body.append(name("anesthesiaType"), "o0");
    body.append(name("anesthesiaType"), "o3");
    const post = await fetch(m.url + PATHS.entry, {
      method: "POST",
      body: body.toString(),
      headers: { cookie, "content-type": "application/x-www-form-urlencoded" },
      redirect: "manual",
    });
    assert.equal(post.status, 303);
    assert.equal(m.submits, 1);
    assert.deepEqual(m.entries[0].values, {
      "Case ID": "G-7K3Q9",
      "Case Date": "2027-03-04",
      "Patient Age": "3 to <12 years",
      Body: "Procedures",
      "Anesthesia type": ["General", "Epidural"],
    });
    const list = await (
      await fetch(m.url + PATHS.list, { headers: { cookie } })
    ).text();
    assert.ok(list.includes('data-case-number="M-0001"'));
    assert.ok(list.includes("G-7K3Q9"));
  } finally {
    await m.close();
  }
});
