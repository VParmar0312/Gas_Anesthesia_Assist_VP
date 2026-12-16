/**
 * C-06: the parts of the Supabase client set-up that need no React Native, so the Node tests can run them: the
 * chunked Keychain storage, the build's backend configuration and the client factory.
 */
import {
  createClient,
  processLock,
  FunctionsHttpError,
  SupabaseClient,
} from "@supabase/supabase-js";

export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** Keychain item names allow letters, digits, ".", "-" and "_" only. */
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, "_");

/**
 * Splits each value across `key.0`, `key.1`, … with the count in `key.n`, so no single item passes `size`. Writing a
 * shorter value removes the chunks the longer one left behind.
 */
export function chunkedStore(base: KeyValue, size = 1800): KeyValue {
  const count = async (key: string) =>
    Number((await base.getItem(`${safe(key)}.n`)) ?? 0) || 0;
  // C-06a review (run 140): one value is several Keychain calls, so a read that overlaps a write could join chunks of
  // two sessions. Every get, set and remove of a key waits for the one before it on that key.
  const queues = new Map<string, Promise<unknown>>();
  const inTurn = <T>(key: string, op: () => Promise<T>): Promise<T> => {
    const run = (queues.get(key) ?? Promise.resolve()).then(op, op);
    const tail = run.catch(() => undefined);
    queues.set(key, tail);
    void tail.then(() => {
      if (queues.get(key) === tail) queues.delete(key);
    });
    return run;
  };
  const store: KeyValue = {
    async getItem(key) {
      const n = await count(key);
      if (!n) return null;
      const parts: string[] = [];
      for (let i = 0; i < n; i++) {
        const p = await base.getItem(`${safe(key)}.${i}`);
        if (p === null) return null;
        parts.push(p);
      }
      return parts.join("");
    },
    async setItem(key, value) {
      const before = await count(key);
      const n = Math.max(1, Math.ceil(value.length / size));
      for (let i = 0; i < n; i++)
        await base.setItem(
          `${safe(key)}.${i}`,
          value.slice(i * size, (i + 1) * size),
        );
      for (let i = n; i < before; i++)
        await base.removeItem(`${safe(key)}.${i}`);
      await base.setItem(`${safe(key)}.n`, String(n));
    },
    async removeItem(key) {
      const n = await count(key);
      for (let i = 0; i < n; i++) await base.removeItem(`${safe(key)}.${i}`);
      await base.removeItem(`${safe(key)}.n`);
    },
  };
  return {
    getItem: (key) => inTurn(key, () => store.getItem(key)),
    setItem: (key, value) => inTurn(key, () => store.setItem(key, value)),
    removeItem: (key) => inTurn(key, () => store.removeItem(key)),
  };
}

export interface BackendConfig {
  url: string;
  publishableKey: string;
}

/** Both values, or null; a half-configured build behaves as unconfigured. */
export function backendConfig(
  env: Record<string, string | undefined> = {
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  },
): BackendConfig | null {
  const url = env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey || !/^https:\/\//.test(url)) return null;
  return { url, publishableKey };
}

/** A client for the given backend; tests pass their own storage and fetch. */
export function makeClient(
  config: BackendConfig,
  storage: KeyValue,
  fetchImpl?: typeof fetch,
): SupabaseClient {
  return createClient(config.url, config.publishableKey, {
    auth: {
      storage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      // C-06a: kept until the lockless path (auth-js 2.107+, required by v3) is checked on a phone. Without it a read
      // can return a session older than one another caller already rotated (stranger review, run 140).
      lock: processLock,
    },
    ...(fetchImpl ? { global: { fetch: fetchImpl } } : {}),
  });
}

/**
 * E-33e: an Edge Function call as `{ status, body }`, so callers can tell a refusal (401, 422, 429) from an outage.
 * Status 0 means the function could not be reached. Calls only with a signed-in session: supabase-js would otherwise
 * send the publishable key in its place, which the function refuses anyway, so no request is made.
 */
export function functionInvoker(client: SupabaseClient, name: string) {
  return async (
    body: Record<string, unknown>,
  ): Promise<{ status: number; body: unknown }> => {
    const { data: s } = await client.auth.getSession();
    if (!s.session) return { status: 401, body: null };
    const { data, error } = await client.functions.invoke(name, { body });
    if (!error) return { status: 200, body: data };
    if (error instanceof FunctionsHttpError) {
      const res = error.context as Response;
      let parsed: unknown = null;
      try {
        parsed = await res.json();
      } catch {
        parsed = null;
      }
      return { status: res.status, body: parsed };
    }
    return { status: 0, body: null };
  };
}
