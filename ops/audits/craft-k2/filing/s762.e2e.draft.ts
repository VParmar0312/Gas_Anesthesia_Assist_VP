/**
 * NOT RUN (no browser in the preparation). For tests/e2e/filing-stuck.e2e.ts, after the S-698 tests; it uses that file's own
 * then, open, row, says, shut, readCard, SITE and until.
 */
/* S-762 */
test("S-762 (D-13): a list with no name on ACGME's form is To check with the reason and Submit stays shut; with its name it is sent", async (t) => {
  const p = await phone(t, [ID], { form: then(`${SITE}.setAttribute("data-was", ${SITE}.name); ${SITE}.removeAttribute("name");`) });
  const f = await open(p);
  assert.deepEqual(says(f, "Site"), ["check", "ACGME's page gives this field no name, so ACGME would not get Main OR.", false]);
  await shut(p, f);
  await js(f, `${SITE}.name = ${SITE}.getAttribute("data-was");`);
  await readCard(f);
  await f.ready();
  await js(f, `${SITE}.removeAttribute("name");`);
  await f.card().onSubmit();
  await until("stopped", () => /Gas pressed nothing/.test(f.said()));
  assert.deepEqual([p.mock.submits, p.status()], [0, undefined]);
  await js(f, `${SITE}.name = ${SITE}.getAttribute("data-was");`);
  await f.press("Check the form again");
  await f.ready();
  void f.card().onSubmit();
  await until("sent", () => p.mock.submits === 1);
  assert.equal(p.mock.entries[0].values.Site, "Main OR");
});
