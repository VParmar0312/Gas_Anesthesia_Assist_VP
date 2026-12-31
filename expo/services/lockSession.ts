import { lockedOnReturn, type LockSetting } from "../content/appLock";

type LockState = {
  locked: boolean;
  hidden: boolean;
  canLock: boolean;
  ready: boolean;
};

/** One session shared by the root cover, personal cards and Preferences. */
export class LockSession {
  private state: LockState;
  private listeners = new Set<() => void>();
  private leftAt: number | null = null;
  private backgroundCount = 0;
  private asking = false;
  private attempted = false;

  constructor(native: boolean) {
    this.state = {
      locked: native,
      hidden: false,
      canLock: native,
      ready: !native,
    };
  }

  snapshot = () => this.state;
  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => {
      this.listeners.delete(f);
    };
  };

  private set(update: Partial<LockState>) {
    this.state = { ...this.state, ...update };
    this.listeners.forEach((f) => f());
  }

  start(setting: LockSetting, canLock: boolean) {
    if (this.state.ready) return;
    this.set({
      ready: true,
      canLock,
      locked: lockedOnReturn(setting, canLock, null, Date.now()),
    });
  }

  disable() {
    this.set({ locked: false });
  }

  /**
   * What the app switcher may not show: with the lock on, any page; with it off, a sheet that holds typed text (`typed`,
   * S-834, D-153) with the page under it.
   */
  hides = (setting: LockSetting, typed: boolean) => typed || (setting.enabled && this.state.canLock);

  onAppState(status: string, setting: LockSetting, now: number, typed = false) {
    // Face ID and passcode sheets can send inactive → active in either order
    // relative to the result. Cover the snapshot, but time only real exits.
    if (status !== "active") {
      if (status === "background" && this.leftAt === null) {
        this.leftAt = now;
        this.backgroundCount++;
      }
      this.set({ hidden: this.hides(setting, typed) });
      return;
    }
    const relock =
      this.leftAt !== null &&
      lockedOnReturn(setting, this.state.canLock, this.leftAt, now);
    this.leftAt = null;
    if (relock && !this.state.locked) this.attempted = false;
    this.set({ hidden: false, locked: this.state.locked || relock });
  }

  /**
   * `check` answers true (passed), false (failed or cancelled) or "no-lock": the phone has no passcode, so there is
   * nothing to check against (L-30). That happens when the capability query at start failed and fell back to locking;
   * the phone then gets what a phone with no passcode gets at start: no lock.
   */
  async authenticate(
    purpose: "automatic" | "unlock" | "settings",
    check: () => Promise<boolean | "no-lock">,
  ): Promise<boolean> {
    if (!this.state.ready || this.state.hidden || this.asking) return false;
    if (purpose !== "settings") {
      if (!this.state.locked || (purpose === "automatic" && this.attempted))
        return false;
      // Consume the automatic attempt before opening the native sheet.
      // After a cancellation or failure only the Unlock button may retry.
      this.attempted = true;
    }
    const started = this.backgroundCount;
    this.asking = true;
    try {
      const result = await check();
      if (result === "no-lock") {
        this.set({ canLock: false, locked: false, hidden: false });
        return true;
      }
      if (!result || started !== this.backgroundCount) return false;
      if (purpose !== "settings") this.set({ locked: false });
      return true;
    } finally {
      this.asking = false;
    }
  }
}
