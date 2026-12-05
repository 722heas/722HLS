import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!url || !anonKey || !serviceKey) return json({ error: "Sunucu yapılandırması eksik." }, 500);

  const adminDb = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  if (req.method === "GET") {
    const { data, error } = await adminDb.from("maintenance_control")
      .select("enabled,title,message,updated_at").eq("id", true).maybeSingle();
    if (error) return json({ error: "Bakım durumu okunamadı." }, 503);
    return json({ enabled: !!data?.enabled, title: data?.title ?? "Bakım ve güncelleme çalışması", message: data?.message ?? "Daha iyi bir HG 722 deneyimi için çalışmalarımız devam ediyor. Anlayışınız için teşekkür ederiz.", updated_at: data?.updated_at ?? null });
  }

  if (req.method !== "POST") return json({ error: "Yöntem desteklenmiyor." }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "Yönetici oturumu gerekli." }, 401);

  const authClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || authData.user?.email?.toLowerCase() !== "722heas@gmail.com") {
    return json({ error: "Bu işlem için yönetici yetkisi gerekli." }, 403);
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Geçersiz istek." }, 400); }
  if (typeof body.enabled !== "boolean") return json({ error: "Bakım durumu belirtilmedi." }, 400);
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "Bakım ve güncelleme çalışması";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, 600) : "";
  if (!title || !message) return json({ error: "Başlık ve bilgilendirme metni boş bırakılamaz." }, 400);

  const { data, error } = await adminDb.from("maintenance_control")
    .upsert({ id: true, enabled: body.enabled, title, message, updated_at: new Date().toISOString() }, { onConflict: "id" })
    .select("enabled,title,message,updated_at").single();
  if (error) return json({ error: "Bakım ayarı kaydedilemedi." }, 500);
  return json({ ok: true, ...data });
});
