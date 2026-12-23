/**
 * D-21: a local mock of the ACGME sign-in, case entry and case list pages (pages.ts), for the fill script (D-23),
 * read-back (D-24, D-25) and the end-to-end test (D-41). Runs on 127.0.0.1 only. It records every Submit so a test
 * can prove that submits equal the cases the resident confirmed (ADR-001 §10).
 *
 * Run by hand: npx tsx tests/mock-acgme/server.ts [port]
 */
import http from "node:http";
import { AddressInfo } from "node:net";
import { fieldMap, FieldMap } from "../../content/acgme/fieldmap";
import {
  entryPage,
  listPage,
  MockEntry,
  PATHS,
  ProgramLists,
  signInPage,
} from "./pages";

export type MockAcgme = {
  url: string;
  entries: MockEntry[];
  submits: number;
  signIns: number;
  close: () => Promise<void>;
};

export const defaultLists: ProgramLists = {
  sites: ["Main OR", "Children's", "Ambulatory"],
  attendings: ["Attending A", "Attending B"],
};

/**
 * S-360: the same people and places in another spelling, for the simulator: `MOCK_ACGME_NAMES=other npm run sim:metro` (or
 * `npm run mock:acgme`). The line, airway and monitor words differ from Gas's in every mock (pages.ts pageOptions).
 */
export const otherLists: ProgramLists = {
  sites: ["Main Operating Room", "Children's Hospital", "Ambulatory Surgery Center"],
  attendings: ["A, Attending", "B, Attending"],
};
const startLists = () => (process.env.MOCK_ACGME_NAMES === "other" ? otherLists : defaultLists);

const SESSION = "mock_session=ok";

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (c) => (data += c));
    req.on("end", () => resolve(data));
  });
}

export function startMockAcgme(
  port = 0,
  map: FieldMap = fieldMap,
  lists: ProgramLists = startLists(),
  /** S-246: answer Submit on the form's own address, with no redirect; reloading that page sends the form again. */
  direct = false,
): Promise<MockAcgme> {
  const { html, formNames } = entryPage(map, lists);
  const state = { entries: [] as MockEntry[], submits: 0, signIns: 0 };
  const send = (
    res: http.ServerResponse,
    code: number,
    body: string,
    headers: Record<string, string> = {},
  ) => {
    res.writeHead(code, {
      "content-type": "text/html; charset=utf-8",
      ...headers,
    });
    res.end(body);
  };
  const server = http.createServer(async (req, res) => {
    const path = (req.url ?? "/").split("?")[0];
    const signedIn = (req.headers.cookie ?? "").includes(SESSION);
    // U3.1 (S-081): counts only, for a script or the lead to check a simulator filing. Never the entries' values.
    if (path === "/mock/state" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(
        JSON.stringify({
          submits: state.submits,
          signIns: state.signIns,
          entries: state.entries.length,
        }),
      );
    }
    if (path === PATHS.signIn) {
      if (req.method === "POST") {
        await readBody(req);
        state.signIns++;
        return send(res, 303, "", {
          location: PATHS.entry,
          "set-cookie": `${SESSION}; Path=/; HttpOnly`,
        });
      }
      return send(res, 200, signInPage());
    }
    if (!signedIn) return send(res, 303, "", { location: PATHS.signIn });
    if (path === PATHS.entry && req.method === "POST") {
      const form = new URLSearchParams(await readBody(req));
      const values: Record<string, string | string[]> = {};
      for (const name of new Set(form.keys())) {
        const known = formNames[name];
        if (!known) continue;
        const labels = form.getAll(name).map((v) => {
          const m = /^o(\d+)$/.exec(v);
          return m ? (known.options[Number(m[1])] ?? v) : v;
        });
        values[known.field.label] =
          known.field.type === "checkbox" ? labels : labels[0];
      }
      state.submits++;
      state.entries.push({
        caseNumber: `M-${String(state.entries.length + 1).padStart(4, "0")}`,
        values,
      });
      if (direct) return send(res, 200, "<p>Saved.</p>");
      return send(res, 303, "", { location: PATHS.list });
    }
    if (path === PATHS.entry) return send(res, 200, html);
    if (path === PATHS.list)
      return send(res, 200, listPage(map, state.entries));
    return send(res, 404, "Not found");
  });
  // S-162: a port already in use (EADDRINUSE) rejects instead of crashing the process with an unhandled error.
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const { port: p } = server.address() as AddressInfo;
      resolve({
        url: `http://127.0.0.1:${p}`,
        get entries() {
          return state.entries;
        },
        get submits() {
          return state.submits;
        },
        get signIns() {
          return state.signIns;
        },
        close: () => new Promise((r) => server.close(() => r())),
      });
    });
  });
}

if (process.argv[1]?.endsWith("server.ts")) {
  startMockAcgme(Number(process.argv[2] ?? 8790)).then((m) =>
    console.log(`Mock ACGME at ${m.url}${PATHS.signIn}`),
  );
}
