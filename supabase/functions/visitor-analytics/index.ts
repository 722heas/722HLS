import { createClient } from "npm:@supabase/supabase-js@2";

const origin = "https://722heas.github.io";
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });

const RATE_LIMIT_PER_MINUTE = 600;

function istanbulDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return part("year") + "-" + part("month") + "-" + part("day");
}

function shiftDate(value: string, days: number) {
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

const isUuid = (value: unknown): value is string =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

async function hashClientIp(ip: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req: Request) => {
  const requestOrigin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (requestOrigin !== origin) return new Response("Origin not allowed", { status: 403 });
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (requestOrigin !== origin) return json({ error: "Origin not allowed" }, 403);

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 2048) return json({ error: "İstek çok büyük." }, 413);

  try {
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "Geçersiz istek." }, 400);
    }

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) {
      throw new Error("Sunucu veritabanı yapılandırması eksik.");
    }

    if (body.action === "track") {
      if (!isUuid(body.visitorId) || !isUuid(body.sessionId)) {
        return json({ error: "Geçersiz ziyaretçi oturumu." }, 400);
      }

      // Supabase-hosted requests pass through Cloudflare. Do not trust a
      // caller-controlled X-Forwarded-For value for security decisions.
      const clientIp = req.headers.get("cf-connecting-ip")?.trim() || "";
      if (!clientIp || clientIp.length > 64 || clientIp.includes(",")) {
        return json({ error: "Ziyaretçi doğrulaması şu anda yapılamıyor." }, 503);
      }

      const db = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const keyHash = await hashClientIp(clientIp, serviceKey);
      const windowStart = new Date(Math.floor(Date.now() / 60_000) * 60_000).toISOString();
      const { data: requestCount, error: limitError } = await db.rpc(
        "consume_visitor_rate_limit",
        {
          p_key_hash: keyHash,
          p_window_start: windowStart,
          p_limit: RATE_LIMIT_PER_MINUTE,
        },
      );
      if (limitError) throw limitError;
      if (Number(requestCount) > RATE_LIMIT_PER_MINUTE) {
        return json(
          { error: "Çok sık istek gönderildi. Lütfen kısa süre sonra tekrar deneyin." },
          429,
          { "Retry-After": String(60 - Math.floor((Date.now() % 60_000) / 1000)) },
        );
      }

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
      if (!token || token === auth) {
        return json({ error: "Yönetici oturumu gerekli." }, 401);
      }

      const authClient = createClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: { user }, error: authError } = await authClient.auth.getUser(token);
      const adminEmail = (Deno.env.get("ADMIN_EMAIL") || "").toLowerCase();
      if (
        authError || !user || !adminEmail ||
        (user.email || "").toLowerCase() !== adminEmail
      ) {
        return json({ error: "Yönetici yetkisi doğrulanamadı." }, 403);
      }

      const today = istanbulDate();
      const since = shiftDate(today, -6);
      const db = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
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
    return json(
      { error: error instanceof Error ? error.message : "Beklenmeyen sunucu hatası." },
      500,
    );
  }
});
