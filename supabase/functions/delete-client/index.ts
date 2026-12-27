import { createClient } from "npm:@supabase/supabase-js@2.119.0";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: object, status = 200) => Response.json(body, { status, headers: cors });

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return reply({ error: "Sign in required" }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !serviceKey || !publicKey) return reply({ error: "Service unavailable" }, 503);
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const service = createClient(url, serviceKey, options);
  const caller = createClient(url, publicKey, {
    ...options, global: { headers: { Authorization: authorization } },
  });
  try {
    const { data: auth, error: authError } = await caller.auth.getUser();
    if (authError || !auth.user) return reply({ error: "Sign in required" }, 401);
    const { data: allowed, error: permissionError } = await caller.rpc("is_afterhours_admin");
    if (permissionError || allowed !== true) return reply({ error: "Administrator access required" }, 403);
    let body: unknown;
    try { body = await request.json(); } catch { return reply({ error: "Invalid request" }, 400); }
    const target = body && typeof body === "object" && "clientId" in body ? body.clientId : null;
    if (typeof target !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target)) {
      return reply({ error: "Invalid client ID" }, 400);
    }
    if (target === auth.user.id) return reply({ error: "You cannot delete your own account" }, 403);
    const { data: admin, error: adminError } = await service.from("app_admins").select("user_id").eq("user_id", target).maybeSingle();
    if (adminError) throw adminError;
    if (admin) return reply({ error: "Administrator accounts cannot be deleted here" }, 403);
    const { data: account, error: lookupError } = await service.auth.admin.getUserById(target);
    if (lookupError || !account.user) return reply({ error: "Client account not found" }, 404);
    // Soft deletion disables authentication while preserving project/message foreign keys.
    const { error: deleteError } = await service.auth.admin.deleteUser(target, true);
    if (deleteError) throw deleteError;
    const { error: cleanupError } = await service.from("push_tokens").delete().eq("user_id", target);
    if (cleanupError) console.error("Deleted client push cleanup failed", cleanupError.code);
    return reply({ success: true, warning: cleanupError ? "Client deleted, but device-token cleanup needs attention." : null });
  } catch {
    return reply({ error: "Unable to delete client. Refresh and try again." }, 500);
  }
});
