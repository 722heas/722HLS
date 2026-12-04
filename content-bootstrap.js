(async()=>{
const U='https://iolwuuvevuzvjzgerhwr.supabase.co',K='sb_publishable_nMscRf98-BsZtV2DCgSLXg_4lNtrlpM';
const bundled=Array.isArray(window.QUESTION_BANK)?JSON.parse(JSON.stringify(window.QUESTION_BANK)):[];
window.__HGSS_BUNDLED_BANK__=bundled;
window.QUESTION_BANK=bundled;
window.__HGSS_CONTENT_SYNC_READY__=false;
try{
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000);
 let r,d;
 try{r=await fetch(U+'/functions/v1/content-public',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({action:'load'}),cache:'no-store',signal:controller.signal});d=await r.json()}finally{clearTimeout(timeout)}
 if(!r.ok||!Array.isArray(d.bank)||!d.bank.length||!Array.isArray(d.notes)||!Array.isArray(d.lessons))throw Error(d.error||'Uzak içerik geçerli değil; yerel yedek kullanılacak.');
 window.QUESTION_BANK=d.bank;window.__HGSS_REMOTE_NOTES__=d.notes;window.__HGSS_REMOTE_LESSONS__=d.lessons;window.__HGSS_CONTENT_SYNC_READY__=true;
}catch(e){console.error('Uzak içerik yüklenemedi; yerel soru yedeği kullanılacak.',e);try{const local=await fetch('./lessons.json',{cache:'no-store'});if(local.ok)window.__HGSS_REMOTE_LESSONS__=await local.json()}catch{}}
const s=document.createElement('script');s.src='./app.js?v=177';s.onerror=()=>{const a=document.getElementById('app');if(a)a.innerHTML='<section class="panel"><h2>Uygulama yüklenemedi</h2><p class="muted">Uygulama dosyası yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p><button class="btn btn-primary btn-block" onclick="location.reload()">Yeniden yükle</button></section>'};document.body.appendChild(s);
})();