// Web exports load their route chunks after the shell. Network idle can occur
// before the first paint. Never count a blank or loading-only page as tested.
module.exports = async function waitForScreen(page, route) {
  try {
    await page.waitForFunction(() => {
      const text = document.body.innerText.trim();
      return text.length > 0 && !/^(loading|opening|starting)(?:…|\.{3})?$/i.test(text)
        && [...document.querySelectorAll('[dir="auto"]')].some(el => {
          const r = el.getBoundingClientRect();
          return r.width && r.height && el.innerText.trim() && getComputedStyle(el).visibility !== "hidden";
        });
    }, null, { timeout: 15000 });
  } catch (error) {
    throw new Error(`No rendered screen for ${route}: ${error.message}`);
  }
};
