/**
 * U3.1 (S-081): the local mock ACGME server for a simulator on a development build (`npm run mock:acgme`, or started
 * by `npm run sim:metro`). Listens on 127.0.0.1:8137 only; the pages are synthetic (tests/mock-acgme/pages.ts) and
 * GET /mock/state prints the counts. Stop it with Ctrl-C. S-360: with MOCK_ACGME_NAMES=other in front, its sites and
 * attendings are spelled another way than the demo cases have them.
 *
 * S-162: when the port is already taken it prints which port and exits 1, so `npm run sim:metro` stops instead of
 * starting Metro against a mock that is not there. Importing this file starts nothing (tests call serveMock).
 */
import { PATHS } from "../tests/mock-acgme/pages";
import { MockAcgme, startMockAcgme } from "../tests/mock-acgme/server";

const PORT = 8137;

export type ServeIo = {
  log: (line: string) => void;
  error: (line: string) => void;
  exit: (code: number) => void;
};

const processIo: ServeIo = {
  log: (line) => console.log(line),
  error: (line) => console.error(line),
  exit: (code) => process.exit(code),
};

/** Reports a started mock, or names the port and exits 1 when it could not start. */
export function serveMock(started: Promise<MockAcgme>, port: number, io: ServeIo = processIo): Promise<void> {
  return started.then(
    (m) => {
      io.log(`Mock ACGME at ${m.url} (sign in: ${m.url}${PATHS.signIn}, counts: ${m.url}/mock/state)`);
    },
    (e: NodeJS.ErrnoException) => {
      io.error(
        e?.code === "EADDRINUSE"
          ? `Port ${port} is in use, so the mock ACGME server did not start. Stop whatever holds 127.0.0.1:${port} ` +
              `(lsof -nP -iTCP:${port} -sTCP:LISTEN shows it), then run the command again.`
          : `The mock ACGME server did not start on port ${port}: ${e?.message ?? String(e)}`,
      );
      io.exit(1);
    },
  );
}

if (require.main === module) void serveMock(startMockAcgme(PORT), PORT);
