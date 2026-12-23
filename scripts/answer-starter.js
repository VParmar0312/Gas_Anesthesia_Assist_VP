// Shared by the browser checks that log a case from a built-in starter. Synthetic answers only.
const answerStarter = async (page) => {
  // S-436: a built-in starter holds no ASA class or age; the case asks for both.
  for (const [name, all] of [["ASA: 2", /^ASA: \d$/], ["Patient age: 12 to <65 years", /^Patient age: /]]) {
    const chip = page.getByRole("button", { name, exact: true }).filter({ visible: true }).first();
    await chip.waitFor();
    if (await page.getByRole("button", { name: all, pressed: true }).filter({ visible: true }).count())
      throw new Error(`${name}: the starter opened with an answer nobody gave`);
    await chip.click();
  }
};
module.exports = answerStarter;
