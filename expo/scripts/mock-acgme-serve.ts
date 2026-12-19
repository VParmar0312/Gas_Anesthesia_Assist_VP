/**
 * U3.1 (S-081): the local mock ACGME server for a simulator on a development build (`npm run mock:acgme`, or started
 * by `npm run sim:metro`). Listens on 127.0.0.1:8137 only; the pages are synthetic (tests/mock-acgme/pages.ts) and
 * GET /mock/state prints the counts. Stop it with Ctrl-C.
 */
import { PATHS } from "../tests/mock-acgme/pages";
import { startMockAcgme } from "../tests/mock-acgme/server";

const PORT = 8137;

startMockAcgme(PORT).then((m) => {
  console.log(`Mock ACGME at ${m.url} (sign in: ${m.url}${PATHS.signIn}, counts: ${m.url}/mock/state)`);
});
