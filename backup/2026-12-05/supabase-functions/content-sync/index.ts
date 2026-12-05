import JSON5 from "npm:json5@2.2.3";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://722heas.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const OWNER = "722heas";
const REPO = "722HLS";
const BRANCH = "main";
const API = "https://api.github.com";
const headers = (token: string) => ({
  "Accept": "application/vnd.github+json",
  "Authorization": `Bearer ${token}`,
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
});

async function github(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(API + path, { ...init, headers: { ...headers(token), ...(init.headers || {}) } });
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
  const prefix = "window.QUESTION_BANK = ";
  const start = source.indexOf(prefix), end = source.lastIndexOf(";");
  if (start < 0 || end < start) throw new Error("questions.js veri alanı bulunamadı.");
  return JSON.parse(source.slice(start + prefix.length, end));
}
function replaceBank(source: string, bank: unknown[]) {
  const prefix = "window.QUESTION_BANK = ";
  const start = source.indexOf(prefix), end = source.lastIndexOf(";");
  if (start < 0 || end < start) throw new Error("questions.js veri alanı bulunamadı.");
  return source.slice(0, start) + prefix + JSON.stringify(bank, null, 2) + ";" + source.slice(end + 1);
}
function extractNotes(source: string) {
  const a = "/*__HGSS_NOTES_START__*/", b = "/*__HGSS_NOTES_END__*/";
  const start = source.indexOf(a), end = source.indexOf(b);
  if (start < 0 || end < start) return [];
  const block = source.slice(start + a.length, end).trim();
  const match = block.match(/^const\s+examNotesData\s*=\s*([\s\S]*);$/);
  if (!match) throw new Error("Sınav notları ayrıştırılamadı.");
  return JSON5.parse(match[1]);
}
function replaceNotes(source: string, notes: unknown[]) {
  const a = "/*__HGSS_NOTES_START__*/", b = "/*__HGSS_NOTES_END__*/";
  const start = source.indexOf(a), end = source.indexOf(b);
  if (start < 0 || end < start) return source;
  return source.slice(0, start + a.length) + "const examNotesData=" + JSON.stringify(notes, null, 2) + ";" + source.slice(end);
}
function validatePayload(bank: any, notes: any, lessons: any) {
  if (!Array.isArray(bank) || !Array.isArray(notes) || !Array.isArray(lessons)) throw new Error("Soru ve not listeleri dizi olmalıdır.");
  if (bank.length > 10000 || notes.length > 5000) throw new Error("Kayıt sayısı sınırı aşıldı.");
  if (bank.some(q => !q || !Number.isFinite(Number(q.id)) || typeof q.question !== "string" || !Array.isArray(q.options) || !q.options.every((o: any) => o && typeof o.key === "string" && typeof o.text === "string") || typeof q.answer !== "string")) throw new Error("Soru verilerinde geçersiz kayıt var.");
  if (notes.some(n => !n || !Number.isFinite(Number(n.id)) || typeof n.question !== "string" || typeof n.answer !== "string")) throw new Error("Not verilerinde geçersiz kayıt var.");
  if (lessons.length > 100 || lessons.some((l: any) => !l || !Number.isFinite(Number(l.id)) || typeof l.title !== "string" || !Array.isArray(l.questions) || l.questions.some((q: any) => !Array.isArray(q) || q.length !== 2 || typeof q[0] !== "string" || typeof q[1] !== "string"))) throw new Error("Ders notlarında geçersiz kayıt var.");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const auth = req.headers.get("Authorization") || "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (!token || token === auth) return json({ error: "Oturum gerekli." }, 401);

    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user || (user.email || "").toLowerCase() !== (Deno.env.get("ADMIN_EMAIL") || "").toLowerCase()) {
      return json({ error: "Yönetici yetkisi doğrulanamadı." }, 403);
    }

    const githubToken = Deno.env.get("GITHUB_TOKEN");
    if (!githubToken) return json({ error: "Sunucu GitHub anahtarı henüz yapılandırılmadı." }, 503);
    const body = await req.json();
    const qPath = `/repos/${OWNER}/${REPO}/contents/questions.js?ref=${BRANCH}`;
    const aPath = `/repos/${OWNER}/${REPO}/contents/app.js?ref=${BRANCH}`;
    const lPath = `/repos/${OWNER}/${REPO}/contents/lessons.json?ref=${BRANCH}`;

    if (body.action === "load") {
      const [qFile, aFile, lFile] = await Promise.all([github(qPath, githubToken), github(aPath, githubToken), github(lPath, githubToken)]);
      return json({ bank: extractBank(decodeContent(qFile)), notes: extractNotes(decodeContent(aFile)), lessons: JSON.parse(decodeContent(lFile)) });
    }
    if (body.action !== "save") return json({ error: "Geçersiz işlem." }, 400);

    validatePayload(body.bank, body.notes, body.lessons);
    const [qFile, aFile] = await Promise.all([github(qPath, githubToken), github(aPath, githubToken)]);
    const qContent = replaceBank(decodeContent(qFile), body.bank);
    const aContent = replaceNotes(decodeContent(aFile), body.notes);
    const lContent = JSON.stringify(body.lessons, null, 2);

    const ref = await github(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`, githubToken);
    const parent = await github(`/repos/${OWNER}/${REPO}/git/commits/${ref.object.sha}`, githubToken);
    const [qBlob, aBlob, lBlob] = await Promise.all([
      github(`/repos/${OWNER}/${REPO}/git/blobs`, githubToken, { method: "POST", body: JSON.stringify({ content: qContent, encoding: "utf-8" }) }),
      github(`/repos/${OWNER}/${REPO}/git/blobs`, githubToken, { method: "POST", body: JSON.stringify({ content: aContent, encoding: "utf-8" }) }),
      github(`/repos/${OWNER}/${REPO}/git/blobs`, githubToken, { method: "POST", body: JSON.stringify({ content: lContent, encoding: "utf-8" }) }),
    ]);
    const tree = await github(`/repos/${OWNER}/${REPO}/git/trees`, githubToken, {
      method: "POST",
      body: JSON.stringify({ base_tree: parent.tree.sha, tree: [
        { path: "questions.js", mode: "100644", type: "blob", sha: qBlob.sha },
        { path: "app.js", mode: "100644", type: "blob", sha: aBlob.sha },
        { path: "lessons.json", mode: "100644", type: "blob", sha: lBlob.sha },
      ] }),
    });
    const commit = await github(`/repos/${OWNER}/${REPO}/git/commits`, githubToken, {
      method: "POST",
      body: JSON.stringify({ message: "Soru havuzu ve sınav notları güncellendi", tree: tree.sha, parents: [ref.object.sha] }),
    });
    await github(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, githubToken, {
      method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }),
    });
    return json({ ok: true, commit: commit.sha });
  } catch (error) {
    console.error("content-sync error", error);
    return json({ error: error instanceof Error ? error.message : "Beklenmeyen sunucu hatası." }, 500);
  }
});