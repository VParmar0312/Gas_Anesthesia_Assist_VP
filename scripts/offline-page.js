// Local web export only. Synthetic workflows must not make live requests.
const path = require("node:path");
const fs = require("node:fs");
const root = path.resolve(process.argv[2] || "expo/dist");
const origin = "https://gas.invalid";
module.exports = async function offlinePage(browser) {
  const page = await browser.newPage({
    viewport: { width: 375, height: 667 },
    reducedMotion: "reduce",
    serviceWorkers: "block",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.resolve(root, "." + decodeURIComponent(url.pathname));
    if (!file.startsWith(root + path.sep)) return route.abort();
    return route.fulfill({
      path: fs.statSync(file, { throwIfNoEntry: false })?.isFile()
        ? file
        : path.join(root, "index.html"),
    });
  });
  const go = (route) => page.goto(origin + route);
  const text = (value) =>
    page.getByText(value, { exact: true }).filter({ visible: true }).last();
  const tap = (value) => text(value).click();
  return { page, errors, go, text, tap, origin };
};
