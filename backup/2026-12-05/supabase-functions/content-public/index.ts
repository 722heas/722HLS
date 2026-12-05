import JSON5 from "npm:json5@2.2.3";
const cors = {
  "Access-Control-Allow-Origin": "https://722heas.github.io",
  "Access-Control-Allow-Headers": "apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const PUBLISHABLE_KEY = "sb_publishable_nMscRf98-BsZtV2DCgSLXg_4lNtrlpM";
const OWNER = "722heas", REPO = "722HLS", BRANCH = "main";
const API = "https://api.github.com";
async function github(path: string, token: string) {
  const response = await fetch(API + path, {
    headers: { "Accept": "application/vnd.github+json", "Authorization": `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28" },
  });
  const raw = await response.text();
  let body: any = null;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${body?.message || raw || "İstek başarısız"}`);
  return body;
}
function decodeContent(file: any) {
  if (!file || file.encoding !== "base64" || typeof file.content !== "string") throw new Error("GitHub dosyası okunamadı.");
  return new TextDecoder().decode(Uint8Array.from(atob(file.content.replace(/\n/g, "")), c => c.charCodeAt(0)));
}
function extractBank(source: string) {
  const prefix = "window.QUESTION_BANK = ", start = source.indexOf(prefix), end = source.lastIndexOf(";");
  if (start < 0 || end < start) throw new Error("questions.js veri alanı bulunamadı.");
  return JSON.parse(source.slice(start + prefix.length, end));
}
function extractNotes(source: string) {
  const a = "/*__HGSS_NOTES_START__*/", b = "/*__HGSS_NOTES_END__*/";
  const start = source.indexOf(a), end = source.indexOf(b);
  if (start < 0 || end < start) return [];
  const match = source.slice(start + a.length, end).trim().match(/^const\s+examNotesData\s*=\s*([\s\S]*);$/);
  if (!match) throw new Error("Sınav notları ayrıştırılamadı.");
  return JSON5.parse(match[1]);
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (req.headers.get("apikey") !== PUBLISHABLE_KEY) return json({ error: "Geçersiz uygulama anahtarı." }, 401);
  try {
    const body = await req.json();
    if (body.action !== "load") return json({ error: "Bu uç nokta yalnızca okuma yapabilir." }, 405);
    const githubToken = Deno.env.get("GITHUB_TOKEN");
    if (!githubToken) return json({ error: "Sunucu GitHub anahtarı yapılandırılmadı." }, 503);
    const [qFile, aFile, lFile] = await Promise.all([
      github(`/repos/${OWNER}/${REPO}/contents/questions.js?ref=${BRANCH}`, githubToken),
      github(`/repos/${OWNER}/${REPO}/contents/app.js?ref=${BRANCH}`, githubToken),
      github(`/repos/${OWNER}/${REPO}/contents/lessons.json?ref=${BRANCH}`, githubToken),
    ]);
    return json({ bank: extractBank(decodeContent(qFile)), notes: extractNotes(decodeContent(aFile)), lessons: JSON.parse(decodeContent(lFile)) });
  } catch (error) {
    console.error("content-public error", error);
    return json({ error: error instanceof Error ? error.message : "İçerik yüklenemedi." }, 500);
  }
});