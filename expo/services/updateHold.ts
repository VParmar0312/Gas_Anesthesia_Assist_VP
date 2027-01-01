/**
 * S-823 (D-150): takes an update over the air only when a cold start may: no case In room, nothing being filed, no crisis
 * event running (content/updateMoment.ts). It checks, fetches and holds. It never restarts Gas.
 *
 * Read in expo-updates 58.0.25 (ios/EXUpdates; tests/update-hold.test.ts pins the lines this rests on):
 * - A cold start takes the newest update on the phone whose saved request headers equal the headers in force
 *   (LauncherSelectionPolicyFilterAware). JavaScript of the old bundle cannot stop it: it does not run before it.
 * - setUpdateRequestHeadersOverride changes the headers in force, at once and for the next start, when it names only
 *   headers the build has, whatever their capitals. The name of an HTTP header has no case, so the server is asked the same.
 * - An update is written down with the headers in force before its files are asked for (AppLoader.startLoading), and nothing
 *   changes them after that, also when the download is cut off and ends days later, while another update runs.
 * So every update has its own spelling of the channel's header, made from its id (`nameFor`): whichever try finishes it, and
 * whatever runs by then, it waits under that name. The name in force decides at the next start: the running bundle's, but
 * for the time Gas is out of sight with nothing under way.
 *
 * The bundle inside the installed build belongs to the name as the build has it (GIVEN). Over an update under another name
 * the module refuses it, also when it is newer (LoaderSelectionPolicyFilterAware, EmbeddedUpdate). So a start on an update
 * reads when that bundle was made, and a newer one waits like an update: it is let go by going back to GIVEN. With no
 * update to start (a build with another runtime string), the module saves the build's bundle under the name in force.
 */
import { requireOptionalNativeModule } from "expo";
import { AppState, Platform } from "react-native";
import { filingScreenOpen } from "../content/acgme/filingRun";
import { BUILT_IN, busyNow, heldBy, isTab, PREVIOUS, type Busy, type Waiting } from "../content/updateMoment";
import { crisisStore, filingStore, gasStorage, workspaceStore } from "./data";

/** The channel of the builds that take updates (eas.json). */
export const CHANNEL = "testflight";
/** The header's name as the build has it: no override. */
export const GIVEN = "expo-channel-name";
/**
 * The name of an update, for ever: another bundle of Gas must find the same one. The first letter is always a capital, so it
 * is never GIVEN; the other 14 follow the end of the id, which is random. Two updates share one in 1 of 16,384.
 */
export function nameFor(id: string): string {
  const bits = parseInt(id.slice(-4), 16) || 0;
  let at = 0;
  return `E${GIVEN.slice(1).replace(/[a-z]/g, (c) => ((bits >> at++) & 1 ? c.toUpperCase() : c))}`;
}

export const WAITING_KEY = "gas:update-waiting:v1";
/** Gas looks when it opens and when it comes back, at most this often. A product value. */
export const LOOK_EVERY_MS = 30 * 60_000;

type Found = { isAvailable?: boolean; isNew?: boolean; manifest?: { id?: string } };
export type UpdatesNative = {
  isEnabled?: boolean;
  updateId?: string | null;
  isEmbeddedLaunch?: boolean;
  /** When the running bundle was made, ms. */
  commitTime?: number | string;
  channel?: string;
  checkAutomatically?: string;
  isEmergencyLaunch?: boolean;
  checkForUpdateAsync(): Promise<Found>;
  fetchUpdateAsync(): Promise<Found>;
  getExtraParamsAsync(): Promise<unknown>;
  setUpdateRequestHeadersOverride(headers: Record<string, string> | null): void;
};
export type HoldDeps = {
  busy(): Busy | null;
  now(): number;
  /** The manifest of the bundle inside the installed build. */
  own(): Promise<string>;
  read(): Promise<string | null>;
  write(text: string): Promise<void>;
};
/** Kept over a start: the bundle that runs, its name and age; what waits (`build`: it is the build's own); the name in force. */
type Kept = { from: string; side: string; at: number; id?: string; build?: boolean; now: string; bad?: string[] };
/** `passed`: the server's newest is one this version must not fetch. */
export type HoldState = { on: boolean; waiting: Waiting; busy: Busy | null; passed: boolean };

export class UpdateHold {
  private readonly running: string;
  private readonly madeAt: number;
  /** The running bundle's name. */
  private side = GIVEN;
  private inForce = "";
  private kept!: Kept;
  /** The version before one that could not start waits, unless something newer does. */
  private rest: Waiting = null;
  private front = false;
  private ready = false;
  /** The module is about to read the name in force: nothing else sets it. */
  private handing = false;
  private looking = false;
  private lookedAt = -Infinity;
  /** Bundles that did not start, or whose name is not certain: not taken. Kept as long as Gas's data. */
  private bad: string[] = [];
  private state: HoldState;
  private listeners = new Set<() => void>();

  constructor(
    private readonly native: UpdatesNative | null,
    private readonly deps: HoldDeps,
  ) {
    this.running = native?.updateId?.toLowerCase() ?? "";
    this.madeAt = Number(native?.commitTime ?? 0);
    // A build that checks by itself fetches under the running name, where nothing can be held.
    const on = !!native?.isEnabled && native.checkAutomatically === "NEVER" && ["", CHANNEL].includes(native.channel ?? "-");
    this.state = { on, waiting: null, busy: "unread", passed: false };
  }
  snapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  private say(next: Partial<HoldState>) {
    if (Object.entries(next).every(([k, v]) => this.state[k as keyof HoldState] === v)) return;
    this.state = { ...this.state, ...next };
    this.listeners.forEach((f) => f());
  }

  /** Once per launch. `front`: Gas is on screen. Until it has read what is kept, the name this start came from stays. */
  async start(front: boolean) {
    this.front = front;
    if (!this.state.on) return;
    const { running, madeAt } = this;
    const { isEmergencyLaunch: fell, isEmbeddedLaunch, channel } = this.native!;
    const last = parse(await this.deps.read().catch(() => null));
    this.bad = last?.bad ?? [];
    // Nothing would start under the name in force (`fell`): the build's bundle runs without one, and goes on under its own.
    this.side =
      fell || channel === CHANNEL ? GIVEN : last?.from === running ? last.side : isEmbeddedLaunch ? (last?.now ?? GIVEN) : nameFor(running);
    const tried = !!last?.id && last.id !== running && (fell || last.from !== running) && last.now === (last.build ? GIVEN : nameFor(last.id));
    if (tried) this.spoil(last.id!);
    // An older bundle than the one that ran, which is on the phone still. Not when that one was let go and did not start.
    const older = last && last.side !== this.side && last.now !== last.side && ![last.from, last.id].includes(running);
    // The build's bundle under an update's name: another runtime string, where the one that ran cannot start.
    const another = isEmbeddedLaunch && this.side !== GIVEN;
    if (older && (fell || (madeAt < last.at && !another))) {
      this.rest = PREVIOUS;
      this.kept = { ...last, id: tried ? undefined : last.id, build: undefined };
    } else {
      const id = last?.from === running && last.id !== running && !last.build && !tried ? last.id : undefined;
      this.kept = { from: running, side: this.side, at: madeAt, id, now: this.side };
    }
    const own = this.side !== GIVEN ? parseOwn(await this.deps.own().catch(() => null)) : null;
    const newer = !!own && own.at > madeAt && own.id !== running && !this.bad.includes(own.id);
    if (newer) Object.assign(this.kept, { id: own.id, build: true });
    try {
      // A name like no update's: refused by a build without the channel's header, which nothing else tells from here.
      if (channel !== CHANNEL && this.side === GIVEN) this.native!.setUpdateRequestHeadersOverride(headers(nameFor("")));
      this.native!.setUpdateRequestHeadersOverride(headers(this.side));
    } catch {
      // A build without the channel's header.
      return this.say({ on: false });
    }
    this.kept.now = this.inForce = this.side;
    this.ready = true;
    this.say({ waiting: newer ? BUILT_IN : (this.kept.id ?? this.rest) });
    await this.save().catch(() => {});
    this.settle();
  }
  app(front: boolean) {
    this.front = front;
    this.settle();
  }
  /** Something this rests on changed. */
  settle = () => {
    if (!this.state.on || this.handing) return;
    const busy = this.busy();
    this.say({ busy });
    if (!this.ready) return;
    const { waiting } = this.state;
    this.put(waiting && !heldBy(waiting, busy) && !this.front ? this.nameOf(waiting) : this.side);
    void this.look();
  };
  private nameOf(waiting: string) {
    return waiting === BUILT_IN ? GIVEN : waiting === PREVIOUS ? this.kept.side : nameFor(waiting);
  }
  private put(name: string) {
    if (name !== this.inForce) this.native!.setUpdateRequestHeadersOverride(headers(name));
    this.inForce = name;
    if (this.kept.now === name) return;
    this.kept.now = name;
    void this.save().catch(() => {});
  }
  /** It runs inside the stores' own calls: a record it cannot judge never stops a save. */
  private busy(): Busy | null {
    try {
      return this.deps.busy();
    } catch {
      return "damaged";
    }
  }
  private quiet = () => this.front && !this.busy();
  private async look() {
    // The build's own bundle comes first: it looks for what is newer when it runs.
    if (this.looking || this.state.waiting === BUILT_IN || !this.quiet() || Math.abs(this.deps.now() - this.lookedAt) < LOOK_EVERY_MS) return;
    this.looking = true;
    this.lookedAt = this.deps.now();
    try {
      const native = this.native!;
      const found = await this.hand(this.side, () => native.checkForUpdateAsync());
      if (!found) return;
      const id = found.isAvailable ? found.manifest?.id?.toLowerCase() : undefined;
      // An update under the running name would be taken at any start.
      const passed = !!id && id !== this.running && (this.bad.includes(id) || nameFor(id) === this.side);
      this.say({ passed });
      if (!id || id === this.running) this.keep(undefined);
      else if (!passed && id !== this.state.waiting) {
        // One that waits already goes on waiting under its own name, until this one is whole.
        const got = await this.hand(nameFor(id), () => native.fetchUpdateAsync());
        const whole = got?.isNew ? (got.manifest?.id?.toLowerCase() ?? id) : undefined;
        if (whole === id) this.keep(id);
        else if (whole) {
          // Published between the two calls: it is under the other's name now.
          this.spoil(id, whole);
          this.say({ passed: true });
          await this.save();
        }
      }
    } catch {
      // No connection, a download cut off, or the server refused: at a later look.
    } finally {
      this.looking = false;
      this.settle();
    }
  }
  /**
   * One call to the module with `name` in force; null when something began before it. The module reads the headers when it
   * takes the call from its queue; the next call in the same queue answers only after that, and then the name goes back.
   */
  private async hand(name: string, call: () => Promise<Found>): Promise<Found | null> {
    this.handing = true;
    let answer: Promise<Found>;
    try {
      if (name !== this.side) {
        // Ended in this turn, the next start must know that this name was in force and that nothing was let go.
        this.kept.now = name;
        await this.save();
      }
      if (!this.quiet()) return null;
      this.put(name);
      answer = call();
      answer.catch(() => {});
      await this.native!.getExtraParamsAsync().catch(() => {});
    } finally {
      this.handing = false;
      this.settle();
    }
    return answer;
  }
  private keep(id: string | undefined) {
    if (id === this.kept.id) return;
    this.kept.id = id;
    this.say({ waiting: id ?? this.rest });
    void this.save().catch(() => {});
    this.settle();
  }
  private spoil(...ids: string[]) {
    this.bad = [...new Set([...this.bad, ...ids])];
  }
  private save = async () => this.deps.write(JSON.stringify({ ...this.kept, bad: this.bad.length ? this.bad : undefined }));
}

const headers = (name: string) => (name === GIVEN ? null : { [name]: CHANNEL });

function parse(text: string | null): Kept | null {
  try {
    const v = JSON.parse(text || "null");
    const name = (n: unknown) => typeof n === "string" && n.toLowerCase() === GIVEN;
    if (typeof v?.from !== "string" || !Number.isFinite(v.at) || !name(v.side) || !name(v.now)) return null;
    const bad = Array.isArray(v.bad) ? v.bad.filter((id: unknown) => typeof id === "string") : [];
    return { from: v.from, side: v.side, at: v.at, id: typeof v.id === "string" ? v.id : undefined, build: v.build === true, now: v.now, bad };
  } catch {
    return null;
  }
}
/** app.manifest, as expo-updates writes it into a build. */
function parseOwn(text: string | null): { id: string; at: number } | null {
  try {
    const v = JSON.parse(text || "null");
    return typeof v?.id === "string" && Number.isFinite(v?.commitTime) ? { id: v.id.toLowerCase(), at: v.commitTime } : null;
  } catch {
    return null;
  }
}

let path = "";
let tab = "";
/** The root layout tells every path. A page that is no tab lies over the tab told last. */
export const updatePath = (now: string) => {
  path = now;
  if (isTab(now)) tab = now;
  // Told after iOS said that Gas is out of sight, a case just opened holds all the same.
  updateHold.settle();
};

export const updateHold = new UpdateHold(
  Platform.OS === "ios" ? requireOptionalNativeModule<UpdatesNative>("ExpoUpdates") : null,
  {
    busy: () =>
      busyNow(
        { pages: workspaceStore.snapshot(), filing: filingStore.snapshot(), crisis: crisisStore.snapshot(), filingOpen: filingScreenOpen(), path, tab },
        Date.now(),
      ),
    now: () => Date.now(),
    own: async () => {
      // Asked for only here: a start on the build's own side never loads it, and a failure is caught.
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { File, Paths } = require("expo-file-system") as typeof import("expo-file-system");
      return new File(Paths.bundle, "EXUpdates.bundle", "app.manifest").text();
    },
    read: () => gasStorage.getItem(WAITING_KEY),
    write: (text) => gasStorage.setItem(WAITING_KEY, text),
  },
);

/** For the root layout, once. */
export function holdUpdates(): () => void {
  if (!updateHold.snapshot().on) return () => {};
  const stores = [workspaceStore, filingStore, crisisStore];
  const off = stores.map((s) => s.subscribe(updateHold.settle));
  stores.forEach((s) => void s.load());
  const sub = AppState.addEventListener("change", (s) => updateHold.app(s === "active"));
  void updateHold.start(AppState.currentState === "active");
  return () => {
    sub.remove();
    off.forEach((f) => f());
  };
}
