/** npx tsx hang.ts <checkout> : the time of each reader on long input, ms (the best of 3 after a first read). The limit is 100 ms. */
const root = process.argv[2];
const im = async (p: string) => { const m: any = await import(`${root}/expo/${p}`); return { ...(m.default ?? {}), ...m }; };
(async () => {
  const [D, C, P, Q] = [await im("utils/deidentify.ts"), await im("features/capture/readCapture.ts"), await im("content/planCheck.ts"), await im("content/acgme/quickLog.ts")];
  const long = (s: string) => s.repeat(Math.ceil(10000 / s.length)).slice(0, 10000);
  const texts: Record<string, string> = { "2,000 spaces": `TKA${" ".repeat(2000)}Smith 62M`, "10,000 letters": long("a"), "10,000 of 'Aa '": long("Aa "), "10,000 of 'is '": long("is "), "10,000 of '3, '": long("3, "), "10,000 of 'smith, j '": long("smith, j "), "10,000 of commas": long(", "), "10,000 of real words": long("ASA 2, Tellez is 62 for lap chole with Dr. Lee. ") };
  const readers: Record<string, (t: string) => unknown> = { findIdentifiers: (t) => D.findIdentifiers(t, ["Lee"]), cleanText: (t) => P.cleanText(t, ["Lee"], "12 to <65 years"), own: (t) => Q.cleanPrivateFields({ note: t }, ["Lee"]), readCapture: (t) => C.readCapture(t, ["Lee"]) };
  for (const f of Object.values(readers)) f("ASA 2, Smith 62M TKA");
  console.log(["text", ...Object.keys(readers)].join(" | "));
  for (const [k, t] of Object.entries(texts)) console.log([k, ...Object.values(readers).map((f) => { let best = 1e9; for (let i = 0; i < 3 && best > 100; i++) { const a = performance.now(); f(t + " ".repeat(i)); best = Math.min(best, performance.now() - a); if (best > 5000) break; } return best.toFixed(0); })].join(" | "));
})();
