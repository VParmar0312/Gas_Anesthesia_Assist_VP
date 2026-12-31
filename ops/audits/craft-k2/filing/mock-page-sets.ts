/**
 * S-524, simulator half: the mock ACGME host on 127.0.0.1:8137 with other names, whose entry form sets three answers by its own
 * script AFTER_S seconds after it opens (default 25), and says so at the top of the page. No finger did it, so Gas must not offer
 * "Use ACGME's spelling". Run it in place of the mock that sim:metro starts. Synthetic data only.
 *   AFTER_S=25 npx tsx mock-page-sets.ts
 */
import http from "node:http";
import { startMockAcgme, otherLists } from "../../../../expo/tests/mock-acgme/server";
import { fieldMap } from "../../../../expo/content/acgme/fieldmap";
import { PATHS } from "../../../../expo/tests/mock-acgme/pages";

export const pageSets = (ms: number) => `(function () {
  var named = function (what, t) { return [].filter.call(document.querySelectorAll(what), function (x) { return x.textContent.trim() === t; })[0]; };
  setTimeout(function () {
    ["Site", "Attending"].forEach(function (l) {
      var s = named("label", l).control;
      s.selectedIndex = 1;
      s.dispatchEvent(new Event("input", { bubbles: true }));
      s.dispatchEvent(new Event("change", { bubbles: true }));
    });
    named("label", "Access A").control.click();
    var p = document.querySelector("p");
    if (p) p.textContent = "THE PAGE SET Site, Attending and Access A by itself.";
  }, ${ms});
})();`;

export async function serve(port: number, ms: number) {
  const mock = await startMockAcgme(0, fieldMap, otherLists);
  const server = http.createServer((req, res) => {
    const to = http.request(mock.url + req.url, { method: req.method, headers: req.headers }, (r) => {
      const parts: Buffer[] = [];
      r.on("data", (d) => parts.push(d));
      r.on("end", () => {
        let body = Buffer.concat(parts).toString("utf8");
        if (req.method === "GET" && req.url === PATHS.entry && r.statusCode === 200) body = body.replace("</body>", () => `<script>${pageSets(ms)}</script></body>`);
        const { "content-length": _l, "transfer-encoding": _t, ...headers } = r.headers;
        res.writeHead(r.statusCode ?? 500, headers);
        res.end(body);
      });
    });
    req.pipe(to);
  });
  await new Promise<void>((ok, no) => { server.once("error", no); server.listen(port, "127.0.0.1", ok); });
  return { mock, port: (server.address() as { port: number }).port, close: async () => { server.closeAllConnections(); await new Promise((r) => server.close(r)); await mock.close(); } };
}
if (process.argv[1]?.endsWith("mock-page-sets.ts"))
  void serve(8137, Number(process.env.AFTER_S ?? 25) * 1000).then((s) => console.log(`Mock ACGME that sets answers by itself: http://127.0.0.1:${s.port}${PATHS.signIn}`));
