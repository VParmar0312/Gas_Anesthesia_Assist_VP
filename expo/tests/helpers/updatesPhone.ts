/**
 * S-823: a phone with expo-updates 58.0.25, as its iOS source has it (the lines are pinned in tests/update-hold.test.ts):
 * what is kept over a cold start (the updates with the headers they were first written down with, the override of the
 * headers), which bundle a cold start takes, the build's own among them, which ones it deletes, downloads that are cut off,
 * and calls that wait their turn in one queue. Gas's own services/updateHold.ts runs on it.
 */
import { nativeBinary } from "./nativeBinary";

type Headers = Record<string, string>;
/** `pending`: written down, and its files are not all here. `own`: a build's own bundle. */
type Row = Published & { headers: Headers; failed: number; opened: number; pending?: boolean; own?: true };
export type Published = { id: string; commit: number; runtime?: string };
const same = (a: Headers, b: Headers) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

export type PhoneOptions = {
  /** checkAutomatically, as the module says it. */
  auto?: "ALWAYS" | "NEVER";
  os?: "ios" | "web" | "android";
  installed?: boolean;
  enabled?: boolean;
  /** The headers in the build's Expo.plist. */
  headers?: Headers;
};

export function updatesPhone({ auto = "NEVER", os = "ios", installed = true, enabled = true, headers = { "expo-channel-name": "testflight" } }: PhoneOptions = {}) {
  // Kept over a cold start.
  const rows: Row[] = [];
  /** The build that is installed: its own bundle. `unread`: its manifest cannot be read; `slow`: only after so many steps. */
  type Build = Published & { unread?: boolean; slow?: number };
  let build: Build = { id: "built-in", commit: 0 };
  let override: Headers | null = null;
  const kv = new Map<string, string>();
  const kept: Record<"pages" | "filing" | "crisis", { data: any; error: string | null }> = {
    pages: { data: [], error: null },
    filing: { data: {}, error: null },
    crisis: { data: [], error: null },
  };
  // The server, and what it was asked with.
  // `cut`: an update's address is answered and its files are not. `files`: steps a download takes.
  const server = { latest: null as Published | null, broken: new Set<string>(), online: true, cut: false, files: 3, published: null as (() => void) | null };
  const asked: Headers[] = [];
  const log: string[] = [];
  const inForce = () => override ?? headers;
  const step = () => new Promise<void>((done) => setImmediate(done));

  /** One start of the process. */
  function launch(front: boolean) {
    // The bundle of a build that was replaced does not start (AppLauncherWithDatabase).
    const runtime = build.runtime ?? "2.0.0-n3";
    const pick = () => rows.filter((r) => !r.pending && (r.runtime ?? "2.0.0-n3") === runtime && (r.opened || !r.failed) && same(r.headers, inForce()) && (!r.own || r.id === build.id)).sort((a, b) => b.commit - a.commit)[0];
    let row = pick();
    // The build's own always has the headers of the build: over an update it is taken only while those are in force
    // (LoaderSelectionPolicyFilterAware). It is saved with the ones in force.
    if ((!row || (same(headers, inForce()) && row.commit < build.commit)) && !rows.some((r) => r.id === build.id))
      rows.push({ id: build.id, commit: build.commit, runtime: build.runtime, headers: inForce(), failed: 0, opened: 0, own: true });
    row = pick();
    if (row) {
      // Of the older ones the newest stays, whole or not, and the build's own (ReaperSelectionPolicyFilterAware).
      const older = rows.filter((r) => r.commit < row!.commit && (!r.own || r.id === build.id)).sort((a, b) => b.commit - a.commit);
      const gone = rows.filter((r) => r.commit < row!.commit && r !== older[0] && r.id !== build.id);
      for (const r of gone) rows.splice(rows.indexOf(r), 1);
    }
    let crashed = false;
    if (row && server.broken.has(row.id)) {
      row.failed++;
      // The module starts the next one under the same headers in the same process, or the process ends.
      row = pick();
      crashed = !row;
    }
    if (crashed) return null;
    if (row) row.opened++;
    let alive = true;
    const queue: (() => void)[] = [];
    let turn = false;
    const onQueue = (f: () => void) => {
      queue.push(f);
      if (turn) return;
      turn = true;
      const next = () => {
        if (!alive) return;
        queue.shift()?.();
        if (queue.length) setImmediate(next);
        else turn = false;
      };
      setImmediate(next);
    };
    const wanted = (u: Published, config: Headers) => !row || !same(row.headers, config) || row.commit < u.commit;
    /** AppLoader.startLoading: the row is written before its files are asked for, and one that is there keeps its headers. */
    const written = (u: Published, config: Headers) => {
      const old = rows.find((r) => r.id === u.id);
      if (!old) rows.push({ ...u, headers: config, failed: 0, opened: 0, pending: true });
      return old ?? rows[rows.length - 1];
    };
    const async = <R>(name: string, body: (config: Headers) => Promise<R>) => () =>
      new Promise<R>((yes, no) => onQueue(() => {
        const config = inForce();
        log.push(`${name} ${Object.keys(config).join()}`);
        body(config).then((v) => alive && yes(v), (e) => alive && no(e));
      }));
    const ask = async (config: Headers) => {
      asked.push(config);
      await step();
      if (!server.online) throw new Error("offline");
      return server.latest;
    };
    const native = {
      isEnabled: enabled, checkAutomatically: auto, runtimeVersion: runtime,
      updateId: row?.id.toUpperCase(), isEmbeddedLaunch: row?.id === build.id, isEmergencyLaunch: !row,
      commitTime: row?.commit,
      channel: inForce()["expo-channel-name"] ?? "",
      checkForUpdateAsync: async("check", async (config) => {
        const u = await ask(config);
        const old = u && rows.find((r) => r.id === u.id);
        return u && wanted(u, config) && !(old && old.failed && !old.opened)
          ? { isAvailable: true, manifest: { id: u.id } } : { isAvailable: false };
      }),
      fetchUpdateAsync: async("fetch", async (config) => {
        server.published?.();
        const u = await ask(config);
        if (!u || !wanted(u, config) || !alive) return { isNew: false };
        const mine = written(u, config);
        for (let i = 0; mine.pending && i < server.files; i++) {
          await step();
          if (!alive) return { isNew: false };
          // iOS stops a download soon after the resident leaves Gas.
          if (!server.online || server.cut || AppState.currentState === "background") throw new Error("not all files");
        }
        mine.pending = false;
        return { isNew: true, manifest: { id: u.id } };
      }),
      getExtraParamsAsync: async("params", async () => ({})),
      setUpdateRequestHeadersOverride(h: Headers | null) {
        const known = Object.keys(headers).map((k) => k.toLowerCase());
        if (h && !Object.keys(h).every((k) => known.includes(k.toLowerCase()))) throw new Error("InvalidRequestHeadersOverride");
        override = h;
      },
    };
    if (auto === "ALWAYS" && server.latest && server.online && wanted(server.latest, inForce())) written(server.latest, inForce()).pending = false;

    const store = (of: keyof typeof kept) => {
      let loaded = false;
      const heard = new Set<() => void>();
      const snapshot = () => ({ data: loaded ? kept[of].data : Array.isArray(kept[of].data) ? [] : {}, loaded, error: loaded ? kept[of].error : null });
      return {
        snapshot,
        subscribe: (f: () => void) => (heard.add(f), () => heard.delete(f)),
        load: async () => { if (loaded) return; await step(); if (!alive) return; loaded = true; heard.forEach((f) => f()); },
        put: (data: unknown) => { kept[of].data = data; heard.forEach((f) => f()); },
      };
    };
    const stores = { pages: store("pages"), filing: store("filing"), crisis: store("crisis") };
    const heard = new Set<(s: string) => void>();
    const AppState = {
      currentState: front ? "active" : "background",
      addEventListener: (_: string, f: (s: string) => void) => (heard.add(f), { remove: () => heard.delete(f) }),
    };
    const bin = nativeBinary({
      present: [], os,
      given: {
        expo: { requireOptionalNativeModule: (name: string) => (installed && name === "ExpoUpdates" ? native : null) },
        "react-native": { Platform: { OS: os }, AppState },
        "expo-file-system": {
          Paths: { bundle: "Gas.app" },
          File: class {
            path: string;
            constructor(...parts: string[]) { this.path = parts.join("/"); }
            async text() {
              for (let i = 0; i < (build.slow ?? 0); i++) await step();
              if (this.path !== "Gas.app/EXUpdates.bundle/app.manifest" || build.unread) throw new Error("no such file");
              return JSON.stringify({ id: build.id.toUpperCase(), commitTime: build.commit, assets: [] });
            }
          },
        },
        "services/data": {
          workspaceStore: stores.pages, filingStore: stores.filing, crisisStore: stores.crisis,
          gasStorage: { getItem: async (k: string) => kv.get(k) ?? null, setItem: async (k: string, v: string) => void (alive && kv.set(k, v)) },
        },
      },
    });
    const gas = auto === "ALWAYS" && !front ? null : bin.load("services/updateHold");
    const off = gas?.holdUpdates();
    return {
      running: row?.id ?? "built-in, nothing else would start",
      gas, stores, native,
      app: (s: "active" | "inactive" | "background") => {
        AppState.currentState = s;
        heard.forEach((f) => f(s));
      },
      state: () => gas.updateHold.snapshot(),
      kill: () => {
        alive = false;
        off?.();
        heard.clear();
      },
    };
  }
  type Launch = NonNullable<ReturnType<typeof launch>>;
  let now: Launch | null = null;
  const settle = async (n = 40) => {
    for (let i = 0; i < n; i++) await step();
  };
  return {
    rows, kv, kept, server, asked, log, settle, step,
    /** A module of Gas as this phone loads it, with no start. */
    load: (name: string) => nativeBinary({ present: [], os, given: { expo: { requireOptionalNativeModule: () => null } } }).load(name),
    side: () => Object.keys(inForce())[0] ?? "",
    get gas() { return now!; },
    /** TestFlight puts another build in its place, with the same runtime string unless it says another. */
    install(next: Build) {
      now?.kill();
      build = next;
    },
    /** A cold start, and all it asks for. A process that ended at once is opened again, as a resident does. */
    async open(front = true) {
      now?.kill();
      now = launch(front) ?? launch(front);
      await settle();
      return now!.running;
    },
    /** iOS ends Gas after the resident left it. */
    async leaveAndEnd() {
      now!.app("inactive");
      now!.app("background");
      await settle();
      now!.kill();
    },
  };
}
