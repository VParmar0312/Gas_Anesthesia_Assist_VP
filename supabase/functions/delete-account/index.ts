/**
 * C-08 (App Store guideline 5.1.1(v)): the delete-account Edge Function. A signed-in resident sends their Supabase
 * access token (`Authorization: Bearer …`, which supabase.functions.invoke adds); the function deletes that token's
 * auth user with the Auth admin API. The resident's `profiles` and `ai_usage` rows go with it (ON DELETE CASCADE).
 * The request body is never read: the user id comes only from the verified token (_shared/deleteAccount.ts).
 *
 * Secrets: none of its own. SUPABASE_URL and the project's secret key are Supabase's own defaults. Deployed with JWT
 * verification off, like case-build, because this file verifies the token itself. Nothing is logged.
 */
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import {
  deleteAccount,
  type DeleteAccountDeps,
} from "../_shared/deleteAccount.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

// Supabase's default secrets: the new key sets (JSON, name -> key) when present, else the legacy single key.
const key = (set: string, legacy: string) => {
  try {
    const v = JSON.parse(Deno.env.get(set) ?? "{}").default;
    if (typeof v === "string" && v) return v;
  } catch {
    // fall through to the legacy key
  }
  return Deno.env.get(legacy) ?? "";
};
const url = Deno.env.get("SUPABASE_URL") ?? "";
const secret = key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");
const noSession = { persistSession: false, autoRefreshToken: false };
const admin = url && secret ? createClient(url, secret, { auth: noSession }) : null;

const deps: DeleteAccountDeps = {
  verify: async (jwt) => {
    if (!admin) return null;
    const { data, error } = await admin.auth.getUser(jwt);
    return error || !data.user ? null : data.user.id;
  },
  deleteUser: async (userId) => {
    if (!admin) throw new Error("no admin client");
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw new Error(error.code ?? "delete failed");
  },
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!admin) return json({ error: "server not configured" }, 503);
  const r = await deleteAccount(deps, req.method, req.headers.get("Authorization"));
  return json(r.body, r.status);
});
