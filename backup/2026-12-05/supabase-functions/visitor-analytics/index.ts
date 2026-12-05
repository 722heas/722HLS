import { createClient } from "npm:@supabase/supabase-js@2";

const origin = "https://722heas.github.io";
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

function istanbulDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value || "";
  return part("year") + "-" + part("month") + "-" + part("day");
}
function shiftDate(value: string, days: number) {
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}
const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (req.headers.get("origin") && req.headers.get("origin") !== origin) return json({ error: "Origin not allowed" }, 403);

  try {
    const body = await req.json();
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!serviceKey) throw new Error("Sunucu veritabanı anahtarı yapılandırılmadı.");

    if (body.action === "track") {
      if (!isUuid(body.visitorId) || !isUuid(body.sessionId)) return json({ error: "Geçersiz ziyaretçi oturumu." }, 400);
      const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const now = new Date().toISOString();
      const day = istanbulDate();
      const { error: insertError } = await db.from("visitor_sessions").upsert({
        session_id: body.sessionId,
        visitor_id: body.visitorId,
        visit_date: day,
        started_at: now,
        last_seen_at: now,
      }, { onConflict: "session_id", ignoreDuplicates: true });
      if (insertError) throw insertError;
      const { error: updateError } = await db.from("visitor_sessions")
        .update({ last_seen_at: now })
        .eq("session_id", body.sessionId)
        .eq("visitor_id", body.visitorId);
      if (updateError) throw updateError;
      const { error: uniqueError } = await db.from("visitor_daily_uniques").upsert({
        visitor_id: body.visitorId,
        visit_date: day,
      }, { onConflict: "visitor_id,visit_date", ignoreDuplicates: true });
      if (uniqueError) throw uniqueError;
      return json({ ok: true });
    }

    if (body.action === "stats") {
      const auth = req.headers.get("Authorization") || "";
      const token = auth.replace(/^Bearer\s+/i, "");
      if (!token || token === auth) return json({ error: "Yönetici oturumu gerekli." }, 401);
      const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data: { user }, error: authError } = await authClient.auth.getUser(token);
      const adminEmail = (Deno.env.get("ADMIN_EMAIL") || "").toLowerCase();
      if (authError || !user || !adminEmail || (user.email || "").toLowerCase() !== adminEmail) {
        return json({ error: "Yönetici yetkisi doğrulanamadı." }, 403);
      }
      const today = istanbulDate();
      const since = shiftDate(today, -6);
      const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await db.rpc("visitor_analytics_summary", {
        p_today: today,
        p_since: since,
        p_active_since: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });
      if (error) throw error;
      return json(data || {});
    }

    return json({ error: "Geçersiz işlem." }, 400);
  } catch (error) {
    console.error("visitor-analytics error", error);
    return json({ error: error instanceof Error ? error.message : "Beklenmeyen sunucu hatası." }, 500);
  }
});
