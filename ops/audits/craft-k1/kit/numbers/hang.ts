/** tsx hang.ts <checkout>: the longest time in ms of each reader on long and empty text; the rule is under 100 ms for each. */
const root = process.argv[2], im = (p: string) => import(`${root}/expo/${p}`).then((m) => ({ ...(m.default ?? {}), ...m }));
(async () => {
  const [C, B, P, D, Q] = await Promise.all(["features/capture/readCapture.ts", "content/acgme/board.ts", "content/acgme/parsePlan.ts", "utils/deidentify.ts", "content/acgme/parseCaseText.ts"].map(im));
  const fill = (s: string, n = 10000) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
  const texts: Record<string, string> = { "2,000 spaces": `T&A 4yo${" ".repeat(2000)}17 kg`, "2,000 spaces after mom": `T&A 4yo, mom${" ".repeat(2000)}80 kg`, "10,000 x": fill("x"), "10,000 of 'mom '": fill("mom "), "10,000 of '17 kg '": fill("17 kg "), "10,000 of '4yo '": fill("4yo "), "10,000 of 'father MI at '": fill("father MI at "), "10,000 of 'no spinal '": fill("no spinal "), "10,000 digits": fill("7"), "a note of 10,000": fill("T&A 4yo 17 kg GETA, mom at bedside, asa 2. NPO since midnight\n") };
  const readers: Record<string, (t: string) => unknown> = { weightSaid: P.weightSaid, ageSaid: B.ageSaid, ownAges: P.ownAges, parseCaseText: Q.parseCaseText, parseBoardLine: (t) => B.parseBoardLine(t, []), deidentify: (t) => D.deidentify(t, []), readCapture: (t) => C.readCapture(t, []) };
  readers.readCapture("T&A 4yo 17 kg");
  console.log(["text", ...Object.keys(readers)].join("\t"));
  for (const [name, t] of Object.entries(texts)) console.log([name, ...Object.values(readers).map((f) => { const at = performance.now(); try { f(t); } catch (e) { return `error ${(e as Error).message.slice(0, 40)}`; } return String(Math.round(performance.now() - at)); })].join("\t"));
})();
