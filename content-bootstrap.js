(async()=>{
const U='https://iolwuuvevuzvjzgerhwr.supabase.co',K='sb_publishable_nMscRf98-BsZtV2DCgSLXg_4lNtrlpM';
const maintenanceEndpoint=U+'/functions/v1/maintenance-control';
function renderMaintenanceNotice(data){
 document.body.classList.add('maintenance-active');
 const root=document.createElement('main');root.className='maintenance-screen';root.innerHTML=
 '<div class="maintenance-orbit maintenance-orbit-one"></div><div class="maintenance-orbit maintenance-orbit-two"></div>'+
 '<section class="maintenance-card" aria-labelledby="maintenanceHeading">'+
 '<div class="maintenance-brand"><span class="maintenance-mark">✈</span><span><b>HG 722</b><small>Soru havuzu ve notlar</small></span></div>'+
 '<div class="maintenance-symbol" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none"><path d="M25 9h14l2 8 8 5-3 8 6 7-6 7-8 2-2 9H25l-2-9-8-2-6-7 6-7-3-8 8-5 5-8Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="m25 33 5 5 10-12" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'+
 '<div class="maintenance-eyebrow">GEÇİCİ OLARAK HİZMET DIŞI</div><h1 id="maintenanceHeading"></h1><p class="maintenance-message"></p>'+
 '<div class="maintenance-divider"></div><div class="maintenance-note"><span class="maintenance-pulse"></span><span>Çalışmalarımız tamamlandığında yeniden görüşmek üzere.</span></div>'+
 '<div class="maintenance-footer">Anlayışınız için teşekkür ederiz.<br><b>HG 722</b> · Havacılık Güvenliği</div>'+
 '<a class="maintenance-admin-link" href="?admin=1#admin/home">Yönetici girişi</a></section>';
 root.querySelector('h1').textContent=data.title||'Bakım ve güncelleme çalışması';
 root.querySelector('.maintenance-message').textContent=data.message||'Daha iyi bir HG 722 deneyimi için çalışmalarımız devam ediyor. Anlayışınız için teşekkür ederiz.';
 document.body.replaceChildren(root);
}
window.__HGSS_RENDER_MAINTENANCE__=()=>renderMaintenanceNotice(window.__HGSS_MAINTENANCE_DATA__||{});
let maintenanceActive=false;
try{
 const maintenanceCheck=new AbortController(),maintenanceTimeout=setTimeout(()=>maintenanceCheck.abort(),5000);
 let response;try{response=await fetch(maintenanceEndpoint,{headers:{apikey:K},cache:'no-store',signal:maintenanceCheck.signal})}finally{clearTimeout(maintenanceTimeout)}
 if(response.ok){
  const data=await response.json();
  if(data.enabled){
   maintenanceActive=true;window.__HGSS_MAINTENANCE_ACTIVE__=true;window.__HGSS_MAINTENANCE_DATA__=data;
   const adminLogin=new URLSearchParams(location.search).get('admin')==='1';
   if(!adminLogin){renderMaintenanceNotice(data);const monitor=setInterval(async()=>{try{const check=await fetch(maintenanceEndpoint,{headers:{apikey:K},cache:'no-store'});if(check.ok){const latest=await check.json();if(!latest.enabled){clearInterval(monitor);location.reload()}}}catch{}},30000);return}
   window.__HGSS_MAINTENANCE_ADMIN_LOGIN__=true;document.body.classList.remove('maintenance-pending');
  }else{document.body.classList.remove('maintenance-pending')}
 }else{document.body.classList.remove('maintenance-pending')}
}catch(error){document.body.classList.remove('maintenance-pending');console.warn('Bakım durumu kontrol edilemedi; normal uygulama yüklemesi sürdürülecek.',error)}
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
const adminEntry=new URLSearchParams(location.search).get('admin')==='1';if(!window.__HGSS_MAINTENANCE_ACTIVE__&&!adminEntry){setInterval(async()=>{try{const check=await fetch(maintenanceEndpoint,{headers:{apikey:K},cache:'no-store'});if(check.ok){const latest=await check.json();if(latest.enabled)location.reload()}}catch{}},30000)}
const s=document.createElement('script');s.src='./app.js?v=178';s.onerror=()=>{const a=document.getElementById('app');if(a)a.innerHTML='<section class="panel"><h2>Uygulama yüklenemedi</h2><p class="muted">Uygulama dosyası yüklenemedi. İnternet bağlantınızı kontrol edip sayfayı yenileyin.</p><button class="btn btn-primary btn-block" onclick="location.reload()">Yeniden yükle</button></section>'};document.body.appendChild(s);
})();