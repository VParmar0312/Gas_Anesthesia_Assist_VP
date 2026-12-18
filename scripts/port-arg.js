/**
 * UltraCode Step 0.4: `--port <n>` for the browser scripts, so several can run at once (builders in worktrees, the
 * lead's gate). Takes the pair out of process.argv before the script reads its own arguments, so positional arguments
 * keep their places. Without --port the script's old fixed port is used; `--port 0` asks the system for any free port
 * (read it back with server.address().port).
 */
module.exports = function takePort(dflt) {
  const i = process.argv.indexOf("--port");
  if (i < 0) return dflt;
  const raw = process.argv[i + 1];
  const n = Number(raw);
  if (raw === undefined || !Number.isInteger(n) || n < 0 || n > 65535) {
    console.error(`--port needs a whole number from 0 to 65535 (got ${raw === undefined ? "nothing" : JSON.stringify(raw)})`);
    process.exit(2);
  }
  process.argv.splice(i, 2);
  return n;
};
