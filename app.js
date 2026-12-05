(()=>{
const bank=Array.isArray(window.QUESTION_BANK)?window.QUESTION_BANK:[], app=document.getElementById('app');
const SUPABASE_URL='https://iolwuuvevuzvjzgerhwr.supabase.co',SUPABASE_PUBLISHABLE_KEY='sb_publishable_nMscRf98-BsZtV2DCgSLXg_4lNtrlpM',SUPABASE_SESSION_KEY='hg-supabase-session';let supabaseSession=null;
const VISITOR_ENDPOINT=SUPABASE_URL+'/functions/v1/visitor-analytics';
function visitorUuid(){try{if(crypto?.randomUUID)return crypto.randomUUID()}catch{}return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16)})}
function visitorIdentity(key,store){try{let value=store.getItem(key);if(!/^[0-9a-f-]{36}$/i.test(value||'')){value=visitorUuid();store.setItem(key,value)}return value}catch{return visitorUuid()}}
const visitorId=visitorIdentity('hg-visitor-id-v1',localStorage),visitorSessionId=visitorIdentity('hg-visitor-session-v1',sessionStorage);
let visitorLastPing=0;
function pingVisitor(force=false){if(document.visibilityState==='hidden')return;const now=Date.now();if(!force&&now-visitorLastPing<45000)return;visitorLastPing=now;fetch(VISITOR_ENDPOINT,{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({action:'track',visitorId,sessionId:visitorSessionId}),cache:'no-store',keepalive:true}).catch(()=>{})}
pingVisitor(true);
['pointerdown','keydown','touchstart','scroll'].forEach(type=>window.addEventListener(type,()=>pingVisitor(false),{passive:true}));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')pingVisitor(true)});
try{supabaseSession=JSON.parse(sessionStorage.getItem(SUPABASE_SESSION_KEY)||'null')}catch{}
async function getSupabaseAccessToken(force=false){if(!force&&supabaseSession?.access_token&&Number(supabaseSession.expires_at)>Date.now()+60000)return supabaseSession.access_token;if(!supabaseSession?.refresh_token)throw new Error('Yönetici oturumu sona erdi. Yeniden giriş yap.');const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:supabaseSession.refresh_token}),cache:'no-store'}),d=await r.json();if(!r.ok||!d.access_token||!d.refresh_token){supabaseSession=null;sessionStorage.removeItem(SUPABASE_SESSION_KEY);throw new Error(d.msg||d.error_description||'Yeniden giriş yap.')}supabaseSession={access_token:d.access_token,refresh_token:d.refresh_token,expires_at:Date.now()+(Number(d.expires_in)||3600)*1000};sessionStorage.setItem(SUPABASE_SESSION_KEY,JSON.stringify(supabaseSession));return supabaseSession.access_token}
if(!bank.length){if(app)app.innerHTML='<section class="panel"><h2>İçerik yüklenemedi</h2><p class="muted">Soru verileri tarayıcıya ulaşmadı. Sayfayı yenileyin; sorun sürerse bağlantınızı kontrol edin.</p><button class="btn btn-primary btn-block" onclick="location.reload()">Yeniden yükle</button></section>';console.error('AeroGuard: QUESTION_BANK is missing or empty.');return;}
const examNotesData=Array.isArray(window.__HGSS_REMOTE_NOTES__)?JSON.parse(JSON.stringify(window.__HGSS_REMOTE_NOTES__)):[];
const defaultContentSnapshot={bank:JSON.parse(JSON.stringify(window.__HGSS_BUNDLED_BANK__||bank)),lessons:null};
async function saveContentOverrides(){if(!window.__HGSS_CONTENT_SYNC_READY__)throw new Error('GitHub içeriği doğrulanamadı. Sayfayı yenileyip tekrar deneyin.');const payload={action:'save',bank:JSON.parse(JSON.stringify(bank)),notes:JSON.parse(JSON.stringify(examNotesData)),lessons:JSON.parse(JSON.stringify(lessonSources))};let token=await getSupabaseAccessToken();let r=await fetch(SUPABASE_URL+'/functions/v1/content-sync',{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});if(r.status===401){token=await getSupabaseAccessToken(true);r=await fetch(SUPABASE_URL+'/functions/v1/content-sync',{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'})}let d={};try{d=await r.json()}catch{}if(!r.ok||!d.ok)throw new Error(d.error||'GitHub kaydı tamamlanamadı. HTTP '+r.status);try{localStorage.setItem('hg-admin-last-sync',new Date().toISOString())}catch{}return d}

function resetContentOverrides(){bank.splice(0,bank.length,...JSON.parse(JSON.stringify(defaultContentSnapshot.bank)))}
let state={page:window.__HGSS_MAINTENANCE_ADMIN_LOGIN__?'admin':'home',mode:'learn',list:bank.map(q=>q.id),index:0,selected:null,checked:false,answers:{},learningCorrectCount:0,runAnswers:{},runTimes:{},reviewCards:{},reviewDismissed:{},topicStats:{},reviewIndex:0,reviewTotal:0,reviewFlipped:false,markedIndex:0,markedFlipped:false,markedQuestions:{},markedPool:{},visited:{},navPage:0,markedPage:1,markedSearch:'',markedCategory:'Tümü',dailyRun:false,filter:'Tümü',started:false,questionStartedAt:0,optionSeed:1};
const $=s=>document.querySelector(s);
function recordTopicResult(q,correct){const key=String(q.id),v=state.topicStats[key]||{correct:0,wrong:0,attempts:0};v.attempts++;if(correct)v.correct++;else v.wrong++;v.lastAt=Date.now();state.topicStats[key]=v}
function topicMapData(){const ids=bank.map(q=>q.id),g={name:'Tüm sorular',ids,correct:0,wrong:0,attempts:0};ids.forEach(id=>{const v=state.topicStats[String(id)]||{};g.correct+=v.correct||0;g.wrong+=v.wrong||0;g.attempts+=v.attempts||0});return [{...g,total:ids.length,rate:g.attempts?Math.round(g.correct/g.attempts*100):0,coverage:ids.filter(id=>(state.topicStats[String(id)]?.attempts||0)>0).length}]}
function topicStatus(g){if(!g.attempts)return {label:'Henüz çalışılmadı',tone:'neutral',color:'#8793a5'};if(g.rate>=80)return {label:'Güçlü',tone:'good',color:'#2dbb83'};if(g.rate>=60)return {label:'Gelişiyor',tone:'mid',color:'#e5a83b'};return {label:'Çalışılmalı',tone:'weak',color:'#ed6a68'}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function highlightText(s){
 const terms=['kabul edilmemektedir','uygulanmamalıdır','yapılmamalıdır','taşınmamalıdır','bulunmamaktadır','belirtilmemiştir','yer almamaktadır','doğru olmayan','yanlış olan','doğru değildir','yanlış değildir','mevcut değildir','geçerli değildir','uygun değildir','zorunlu değildir','gerekli değildir','mümkün değildir','ifade edilemez','yer almayan','yer almaz','söylenemez','kabul edilmez','verilemez','yapılamaz','bulunmaz','hatalıdır','yanlıştır','taşınmaz','kullanılmaz','uygulanmaz','yapılmaz','edilemez','verilmez','alınmaz','yasaktır','hariçtir','istisnadır','değildir','yanlış','hatalı','olamaz','yoktur','edilmez','almaz','değil'];
 const pattern=terms.sort((a,b)=>b.length-a.length).join('|');
 const safe=esc(s);
 return safe.replace(new RegExp('(^|[^\\p{L}\\p{N}_])('+pattern+')(?=$|[^\\p{L}\\p{N}_])','giu'),(m,prefix,term)=>prefix+'<span class="question-emphasis">'+term+'</span>');
}
function highlightQuestion(s){return highlightText(s)}
function load(){try{return JSON.parse(localStorage.getItem('hg-progress')||'{}')}catch{return {}}}
let saved=load();state.answers=saved.answers||{};state.markedPool=saved.markedPool||{};state.learningCorrectCount=Math.max(0,Number(saved.learningCorrectCount)||0);state.mistakes=saved.mistakes||{};state.reviewCards=saved.reviewCards||{};state.reviewDismissed=saved.reviewDismissed||{};state.topicStats=saved.topicStats||{};if(!Object.keys(state.topicStats).length){bank.forEach(q=>{const old=state.answers[String(q.id)]||state.answers[q.id];if(old&&typeof old.correct==='boolean')state.topicStats[String(q.id)]={correct:old.correct?1:0,wrong:old.correct?0:1,attempts:1,lastAt:0}})}let savedSession=saved.session&&saved.session.mode==='learn'?saved.session:null;
function persist(preserveSession=false){
  let session=(state.page==='practice'&&state.started)||(preserveSession&&state.started)?{mode:'learn',list:state.list,index:state.index,selected:state.selected,checked:state.checked,runAnswers:state.runAnswers,runTimes:state.runTimes,questionStartedAt:state.questionStartedAt,optionSeed:state.optionSeed,visited:state.visited,navPage:state.navPage}:null;
  localStorage.setItem('hg-progress',JSON.stringify({answers:state.answers,learningCorrectCount:state.learningCorrectCount,mistakes:state.mistakes,reviewCards:state.reviewCards,reviewDismissed:state.reviewDismissed,topicStats:state.topicStats,markedPool:state.markedPool,session}));
  savedSession=session
 }
 function mistakeIds(){return bank.filter(q=>(state.mistakes[q.id]||state.mistakes[String(q.id)]||0)>0).map(q=>q.id)}
// Keep an active study session available when the tab is refreshed, closed, or backgrounded.
window.addEventListener('pagehide',()=>{if(state.started)persist(true)});
window.addEventListener('beforeunload',()=>{if(state.started)persist(true)});
function recordReviewCard(q,correct,elapsed){
 if(correct&&elapsed<30)return;
 const key=String(q.id),old=state.reviewCards[key]||{};delete state.reviewDismissed[key];
 const option=q.options.find(o=>o.key===q.answer);
 state.reviewCards[key]={id:q.id,question:q.question,answer:q.answer,answerText:option?option.text:'',explanation:q.explanation,createdAt:old.createdAt||Date.now(),updatedAt:Date.now(),attempts:(old.attempts||0)+1,reason:!correct?'Yanlış cevap': 'Yanıtlarken zorlanıldı',interval:old.interval||0,repetitions:old.repetitions||0,dueAt:Math.min(old.dueAt||Date.now(),Date.now()),lastReviewed:old.lastReviewed||null};
}
function reviewCardList(){return Object.values(state.reviewCards||{}).sort((a,b)=>(a.dueAt||0)-(b.dueAt||0))}
function dueReviewCards(){let now=Date.now();return reviewCardList().filter(card=>(card.dueAt||0)<=now&&!state.reviewDismissed[String(card.id)])}
function doneCount(){return Object.keys(state.answers).length}
function correctCount(){return Object.values(state.answers).filter(a=>a.correct).length}
function uniqueCorrectCount(){return bank.filter(q=>{const v=state.topicStats[String(q.id)]||{};const a=state.answers[String(q.id)]||state.answers[q.id];return Number(v.correct)>0||!!(a&&a.correct)}).length}
function uniqueAttemptedCount(){return bank.filter(q=>{const v=state.topicStats[String(q.id)]||{};const a=state.answers[String(q.id)]||state.answers[q.id];return Number(v.attempts)>0||!!a}).length}
let adminUnlocked=false,lastAdminAuthError='';async function verifyAdminPassword(value){try{const r=await fetch(SUPABASE_URL+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({email:'722heas@gmail.com',password:value}),cache:'no-store'}),d=await r.json();if(!r.ok||!d.access_token||!d.refresh_token){lastAdminAuthError=(r.status===400||r.status===401||d.error==='invalid_grant'||/invalid login credentials|invalid credentials/i.test([d.msg,d.error_description,d.message].filter(Boolean).join(' ')))?'Şifre hatalı. Lütfen doğru şifreyi girerek tekrar deneyin.':'Giriş doğrulanamadı. Lütfen bağlantınızı kontrol edip tekrar deneyin.';return false}supabaseSession={access_token:d.access_token,refresh_token:d.refresh_token,expires_at:Date.now()+(Number(d.expires_in)||3600)*1000};sessionStorage.setItem(SUPABASE_SESSION_KEY,JSON.stringify(supabaseSession));lastAdminAuthError='';return true}catch(e){lastAdminAuthError='Supabase bağlantısı kurulamadı.';return false}}
function showAdminLogin(){
 app.innerHTML=`<section class="panel admin-login-panel"><div class="admin-login-symbol"><svg viewBox="0 0 24 24" width="29" height="29" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 20 6v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6l8-3Z"/><rect x="8.5" y="10.5" width="7" height="5.5" rx="1.2"/><path d="M10 10.5V8.8a2 2 0 0 1 4 0v1.7"/></svg></div><div class="eyebrow">HGSS / KORUMALI ALAN</div><h1 class="page-title">Yönetici doğrulaması</h1><form id="adminLoginForm" class="admin-login-form"><label for="adminPasswordInput">Yönetici şifresi</label><div class="admin-password-wrap"><input id="adminPasswordInput" type="password" autocomplete="current-password" required maxlength="128" placeholder="Şifreni gir"><button type="button" id="toggleAdminPassword" class="admin-password-toggle" aria-label="Şifreyi göster" aria-pressed="false"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><p id="adminLoginError" class="admin-login-error" role="alert" aria-live="polite"></p><button class="btn btn-primary btn-block" id="adminLoginSubmit" type="submit">Yönetim paneline gir</button><button class="btn btn-secondary btn-block" id="adminLoginCancel" type="button">Geri dön</button></form></section>`;
 const form=$('#adminLoginForm'),input=$('#adminPasswordInput'),submit=$('#adminLoginSubmit'),error=$('#adminLoginError'),toggle=$('#toggleAdminPassword');
 const eye='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
 const hiddenEye='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A11 11 0 0 1 12 5c6.4 0 10 7 10 7a16 16 0 0 1-3.1 3.8M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10 10 0 0 0 4.2-.9"/></svg>';
 toggle.onclick=()=>{const visible=input.type==='password';input.type=visible?'text':'password';toggle.setAttribute('aria-label',visible?'Şifreyi gizle':'Şifreyi göster');toggle.setAttribute('aria-pressed',String(visible));toggle.innerHTML=visible?hiddenEye:eye;};
 form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;submit.disabled=true;submit.textContent='Kontrol ediliyor…';error.textContent='';const valid=await verifyAdminPassword(input.value);if(valid){adminUnlocked=true;startAdminSession();state.page='admin';adminContentTab='home';adminContentView='list';adminSelectedId=null;pushAdminRoute();document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page==='admin'));render()}else{error.textContent=lastAdminAuthError||'Şifre hatalı. Lütfen tekrar dene.';input.value='';input.focus();submit.disabled=false;submit.textContent='Yönetim paneline gir'}};
 $('#adminLoginCancel').onclick=()=>go('home');
 input.focus();
}
function go(page){if(page==='admin'&&!adminUnlocked){state.page='admin';history.pushState({page:'admin'},'','#admin/home');showAdminLogin();return}if(state.started&&state.page==='practice'&&page!=='practice')persist(true);if(page==='review'){state.reviewIndex=0;state.reviewTotal=dueReviewCards().length;state.reviewFlipped=false}state.page=page;if(page==='admin'){adminContentTab='home';adminContentView='list';adminSelectedId=null;pushAdminRoute()}else{const target='#'+page;if(location.hash!==target){location.hash=page;return}}document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));render()}
function current(){return bank.find(q=>q.id===state.list[state.index])}
function displayOptions(q){let items=q.options.slice(),h=2166136261;for(const ch of String(state.optionSeed||1)+':'+String(q.id)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}let seed=h>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};for(let i=items.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}return items.map((o,i)=>({...o,label:String.fromCharCode(65+i)}))}
function render(){if(window.__HGSS_MAINTENANCE_ACTIVE__&&!adminUnlocked){if(state.page==='admin')showAdminLogin();else if(window.__HGSS_RENDER_MAINTENANCE__)window.__HGSS_RENDER_MAINTENANCE__();return}if(state.page==='admin'&&!adminUnlocked){showAdminLogin();return}if(state.page==='home')home();else if(state.page==='stats')stats();else if(state.page==='training')training();else if(state.page==='practice')practice();else if(state.page==='result')result();else if(state.page==='review')review();else if(state.page==='marked')markedQuestionsPage();else if(state.page==='practical')practicalPage();else if(state.page==='lessons')lessonsPage();else if(state.page==='admin')adminPanel();else home()}



let practicalView='home',practicalSearchTerm='';
const practicalAnnexes=[
['1','Millî Sivil Havacılık Güvenliği Kalite Kontrol Programı','GİZLİ'],
['2','Örnek Havaalanı Güvenlik Programı'],
['3','Örnek Havaalanı Muhtemel Hareket Tarzı Planı'],
['4','Resmi olarak boş bırakılmıştır','BOŞ'],
['5','Örnek Havayolu İşletmeleri Güvenlik Planı'],
['6','Yasadışı Müdahale Eylemlerine Karşı Yapılacak İşlemler Yönergesi','GİZLİ'],
['7','Yasadışı Müdahale Eylem Raporları (7A, 7B, 7C)'],
['8','Güvenlik (Giriş) Kontrol Noktası İşletim Talimatı'],
['9','Havaalanı Çalışanları İçin Kart Kullanım ve Güvenlik Talimatı'],
['10','Havaalanı Güvenlik Sistem ve Cihazları (Lahika 2 ve 3)','GİZLİ'],
['11','Hareket Yeteneği Kısıtlı Şahıslara Uygulanacak Kontrol Prensipleri'],
['12','Genel Havacılık Faaliyetleri ve Küçük/Kontrolsüz Alanlar'],
['13','Davranış Tespiti İle İlgili Temel Prensipler'],
['14','Havaalanı Yapısal Güvenlik Unsurları'],
['15','Havaalanları Güvenlik Risk Tehdit Değerlendirme ve Alarm Planı'],
['16','Uçuş Tedariklerinin Yetkili Tedarikçisi'],
['17','Güvenlik Tahditli Alanlarda Bulundurulması Yasaklı Maddeler ile Yolcu/Kabin Ekibi Tarafından Taşınabilen Tehlikeli Maddeler'],
['18','Havaalanları Dışında Biniş Kaydı (Check-in) İşlemi'],
['19','Siber Tehditlere Karşı Yapılacak İşlemler Talimatı'],
['20','Havaalanı Tedariklerinin Bilinen Tedarikçisi'],
['21','Güvenlik İrtibat Noktaları Listesi'],
['22','Kara Tarafı Güvenlik Tedbir ve Kontrolleri (Lahika-1)','GİZLİ'],
['23','Ulusal ve Uluslararası Dokümanların Dağıtım Prosedürü'],
['24','Yüksek Riskli Kargo ve Posta Kapsamında Tanımlanan Ülkeler','GİZLİ'],
['25','MSHGP ve Uluslararası Havacılık Güvenliği Standartlarına Eş Ülkelerin Listesi'],
['26a','Korumalarına Kabinde Silah Taşımasına İzin Verilen Protokol Listesi'],
['26b','VIP Uçak İçi Koruma Görevlisi Taahhüt Beyanı'],
['26c','VIP Uçak İçi Koruma Görevlisi Eğitim İçeriği'],
['27','Yerli Havayolu İşletmeleri İçin Yeni Hat Uçuş İzni Gereklilikleri Kontrol Formu'],
['28','Sivil Havacılık Güvenliği Risk Tehdit Değerlendirme Komisyonu Çalışma Talimatı'],
['29','Muafiyetler']
];
const practicalLaws=[
['SHY-Güvenlik','Sivil Havacılık Güvenliği Yönetmeliği'],
['SHT-Tedarik','Tedarik Zinciri Güvenliği Talimatı'],
['SHT-Eğitim','Sivil Havacılık Güvenliği Eğitim ve Sertifikasyon Talimatı'],
['SHT-18','Tehlikeli Maddelerin Havayoluyla Taşınması Hakkında Talimat'],
['SHT-17.1','Tüm Havalimanları Giriş Kartı ve Havaalanı Güvenliği Talimatı'],
['SHT-17.5','Tarayıcı Personel Sertifikalandırma Sınav Talimatı'],
['SHT-17.6','Hava Kargo ve Posta Güvenliği Talimatı'],
['SHT-17.3','Havacılık İşletmeleri Güvenlik Yönetim Sistemi (SeMS) Talimatı'],
['Ek-1 (MSHGKKP)','Millî Sivil Havacılık Güvenliği Kalite Kontrol Programı'],
['GEADB','Güvenlik Eğitim Araştırma ve Denetleme Birimi']
];
function markPracticalText(value,term){const safe=esc(value),needle=esc(term).toLocaleLowerCase('tr-TR');if(!needle)return safe;const lower=safe.toLocaleLowerCase('tr-TR');let out='',from=0,pos;while((pos=lower.indexOf(needle,from))!==-1){out+=safe.slice(from,pos)+'<mark class="practical-search-hit">'+safe.slice(pos,pos+needle.length)+'</mark>';from=pos+needle.length}return out+safe.slice(from)}
let lessonSources=Array.isArray(window.__HGSS_REMOTE_LESSONS__)?JSON.parse(JSON.stringify(window.__HGSS_REMOTE_LESSONS__)):[];
defaultContentSnapshot.lessons=JSON.parse(JSON.stringify(window.__HGSS_BUNDLED_LESSONS__||lessonSources));
function lessonsPage(){
 const source=lessonSources.find(x=>x.published!==false)||lessonSources[0],total=source?.questions?.length||0,key='hg-lessons-study-v1';let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 if(!source||!total||source.published===false){app.innerHTML='<section class="panel"><h2>Ders notları henüz yayınlanmadı</h2><p class="muted">Yeni içerikler yayınlandığında burada görünecek.</p></section>';return} let index=Math.max(0,Math.min(total-1,Number(saved.index)||0)),revealed=Array.isArray(saved.revealed)?saved.revealed:[],marked=Array.isArray(saved.marked)?saved.marked:[],visited=Array.isArray(saved.visited)?saved.visited:[],matches=source.questions.map((_,i)=>i);
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify({index,revealed,marked,visited}))}catch{}},has=(a,i)=>a.includes(i),el=id=>document.getElementById(id);
 app.innerHTML=['<div class="lessons-page"><section class="lessons-hero"><div class="lessons-hero-orbit"></div><div class="lessons-kicker"><span class="lessons-kicker-dot"></span> HG 722 · ÇALIŞMA KÜTÜPHANESİ</div><div class="lessons-hero-main"><div class="lessons-hero-copy"><h1>Ders <em>Notları</em></h1><p>Eğitimde görülen konulardan hazırlanan ders içeriklerini tek yerde incele ve sınava planlı şekilde hazırlan.</p></div><div class="lessons-hero-art"><div class="lessons-art-ring"></div><div class="lessons-aviation-scene"><div class="lessons-aviation-radar"></div><div class="lessons-aviation-shield"><span>✦</span></div><div class="lessons-aviation-plane">✈</div><div class="lessons-aviation-scan"></div></div><span class="lessons-art-book">▤</span></div></div><div class="lessons-hero-foot"><span>OKU</span><i></i><span>ÖĞREN</span><i></i><span>TEKRAR ET</span></div></section>',
 '<section class="lessons-study-card"><div class="lessons-study-top"><div><span class="lessons-study-kicker">ÇALIŞMA MODU</span><b id="lessonsCounter">SORU 01 / 17</b></div><button type="button" class="lessons-bookmark" id="lessonsBookmark"><span>☆</span> İşaretle</button></div>',
 '<div class="lessons-progress-meta"><span>İlerleme</span><b id="lessonsProgressText">1 / 17</b></div><div class="lessons-progress-track"><span id="lessonsProgressBar"></span></div>',
 '<article class="lessons-question-box"><div class="lessons-box-label"><span class="lessons-box-icon">?</span> SORU</div><p id="lessonsQuestionText"></p></article>',
 '<section class="lessons-answer-box" id="lessonsAnswerBox"><div class="lessons-box-label"><span class="lessons-box-icon">✓</span> CEVAP</div><p id="lessonsAnswerText"></p></section>',
 '<button type="button" class="lessons-reveal-btn" id="lessonsReveal">◉ Cevabı Göster</button>',
 '<div class="lessons-study-controls"><button type="button" class="lessons-prev" id="lessonsPrev">← <span>Önceki</span></button><span class="lessons-control-hint" id="lessonsControlHint"></span><button type="button" class="lessons-next" id="lessonsNext"><span>Sonraki</span> →</button></div>',
 '<div class="lessons-jump-head"><b>Soru numaraları</b><span>Doğrudan geçiş yap</span></div><div class="lessons-jump-grid" id="lessonsJumpGrid"></div><div class="lessons-jump-pagination" id="lessonsJumpPagination" hidden></div></section>',
 '<p class="lessons-source-note"><b>Kaynak notu:</b> '+esc(source.note)+'</p><section class="lessons-note"><span>i</span><p><b>Kaynak doğruluğu</b> Sorular ve cevaplar gönderdiğin PDF esas alınarak aktarılmıştır. PDF’de eksik bırakılan 16. soru kökü ayrıca tamamlanmamıştır.</p></section></div>'].join('');
 const position=()=>Math.max(0,matches.indexOf(index));
 function render(){const q=source.questions[index],pos=position(),alwaysOpen=index===5,open=alwaysOpen||has(revealed,index);visited=Array.from(new Set([...visited,index]));persist();
  el('lessonsCounter').textContent='SORU '+String(index+1).padStart(2,'0')+' / '+String(total).padStart(2,'0');el('lessonsProgressText').textContent=(pos+1)+' / '+matches.length;el('lessonsProgressBar').style.width=(matches.length?Math.round((pos+1)/matches.length*100):0)+'%';
  el('lessonsQuestionText').textContent=q[0];el('lessonsAnswerText').textContent=q[1];el('lessonsAnswerBox').classList.toggle('is-visible',open);el('lessonsReveal').hidden=alwaysOpen;el('lessonsReveal').textContent=open?'◉ Cevabı Gizle':'◉ Cevabı Göster';el('lessonsReveal').setAttribute('aria-expanded',String(open));
  el('lessonsBookmark').classList.toggle('is-marked',has(marked,index));el('lessonsBookmark').setAttribute('aria-pressed',String(has(marked,index)));el('lessonsBookmark').innerHTML=has(marked,index)?'<span>★</span> İşaretlendi':'<span>☆</span> İşaretle';
  el('lessonsPrev').disabled=pos===0;el('lessonsNext').disabled=pos>=matches.length-1;el('lessonsControlHint').textContent=(pos+1)+' / '+matches.length+' eşleşme';
  const pageSize=25,pageCount=Math.ceil(total/pageSize),page=Math.floor(index/pageSize),start=page*pageSize,end=Math.min(total,start+pageSize);
   el('lessonsJumpGrid').innerHTML=source.questions.slice(start,end).map((_,offset)=>{const i=start+offset;return '<button type="button" class="lessons-jump'+(i===index?' is-current':'')+(has(marked,i)?' is-marked':'')+(has(visited,i)?' is-visited':'')+'" data-lesson-index="'+i+'">'+String(i+1).padStart(2,'0')+'</button>'}).join('');
   const pager=el('lessonsJumpPagination');pager.hidden=pageCount<=1;pager.innerHTML=pageCount>1?'<button type="button" class="lessons-page-step" data-lesson-page="'+(page-1)+'" '+(page===0?'disabled':'')+'>‹</button>'+Array.from({length:pageCount},(_,p)=>'<button type="button" class="lessons-page-number'+(p===page?' is-active':'')+'" data-lesson-page="'+p+'" aria-label="'+(p+1)+'. sayfa" aria-current="'+(p===page?'page':'false')+'">'+(p+1)+'</button>').join('')+'<button type="button" class="lessons-page-step" data-lesson-page="'+(page+1)+'" '+(page===pageCount-1?'disabled':'')+'>›</button>':'';
 }
 function move(dir){const target=matches[position()+dir];if(target===undefined)return;index=target;render()}

 el('lessonsPrev').addEventListener('click',()=>move(-1));el('lessonsNext').addEventListener('click',()=>move(1));
 el('lessonsReveal').addEventListener('click',()=>{revealed=has(revealed,index)?revealed.filter(i=>i!==index):[...revealed,index];render()});
 el('lessonsBookmark').addEventListener('click',()=>{marked=has(marked,index)?marked.filter(i=>i!==index):[...marked,index];render()});
 el('lessonsJumpGrid').addEventListener('click',e=>{const btn=e.target.closest('[data-lesson-index]');if(!btn)return;const n=Number(btn.dataset.lessonIndex);if(matches.includes(n)){index=n;render()}});
  el('lessonsJumpPagination').addEventListener('click',e=>{const btn=e.target.closest('[data-lesson-page]');if(!btn||btn.disabled)return;const page=Number(btn.dataset.lessonPage),target=page*25;if(Number.isInteger(page)&&target>=0&&target<total){index=target;render()}});
 render();
}
function practicalPage(){
 const view=practicalView, isAnnex=view==='annexes', isLaw=view==='laws', isAlarm=view==='alarms', isAbbr=view==='abbreviations';
 const title=isAnnex?'MSHGP Ekler Listesi':isLaw?'İlgili Mevzuat ve Ders Notları':isAbbr?'Havacılık Güvenliği Kısaltmaları':'Güvenlik Alarm Durumları';
 const abbreviationRows=[['KTMD','Kapı Tipi Metal Dedektörü'],['ETMD','El Tipi Metal Dedektörü'],['PİT / ETD','Patlayıcı İz Tespiti'],['EDS','Patlayıcı Tespit Sistemi'],['EDSCB','Kabin Bagajı Patlayıcı Tespit Sistemi'],['LEDS','Sıvı Patlayıcı Tespit Sistemi'],['SED','Ayakkabı Patlayıcı İz Tespiti'],['SMD','Ayakkabı Metal Tespiti'],['SSc','Milimetrik Dalga Güvenlik Tarayıcısı'],['TİP','Tehdit Unsurlarının Görüntülenmesi'],['FTİ','Kurgusal Tehdit Görüntüsü'],['CTİ','Kombine Tehdit Görüntüsü'],['SAJ','Sıvı, Aerosol ve Jeller'],['EDD','Patlayıcı Tespit Köpekleri'],['HKK / PRM','Hareket Kabiliyeti Kısıtlı Yolcu'],['WCHR / WCHS','Tekerlekli Sandalye Kodları'],['BLND','Görme Engelli Yolcu']];
 const rows=isAnnex?practicalAnnexes:isAbbr?abbreviationRows:practicalLaws;
 const alarmCards=[
  {name:'BEYAZ',range:'%10–%20',desc:'Araç, kişi, bagaj ve kargonun',width:20,color:'#AEB7C2',tone:'white'},
  {name:'SARI',range:'%40',desc:'Araç, kişi ve bagajın',width:40,color:'#E9C928',tone:'yellow'},
  {name:'TURUNCU',range:'%60',desc:'Araç, kişi ve bagajın',width:60,color:'#E9872D',tone:'orange'},
  {name:'KIRMIZI',range:'%100',desc:'Araç, kişi, bagaj ve her türlü malzemenin',width:100,color:'#D9434B',tone:'red'}
 ];
 if(view==='home'){
  app.innerHTML='<div class="practical-page-shell practical-home-v3"><section class="practical-hero practical-hero-premium"><h1>Pratik Bilgiler</h1><p>Sivil havacılık güvenliği bilgi ve kaynak merkezi. Aradığın bilgiye hızlıca ulaş.</p><label class="practical-search-wrap practical-search-hero"><span aria-hidden="true">⌕</span><input id="practicalSearchHome" type="search" placeholder="Mevzuat, ek numarası veya bilgi ara..." aria-label="Pratik bilgilerde ara"></label><div id="practicalSearchResults" class="practical-search-results practical-search-results-top" hidden></div><div class="practical-hero-foot"><span>✈</span> SİVİL HAVACILIK GÜVENLİĞİ KAYNAKLARI</div></section><div class="practical-stats-strip"><div><strong>29</strong><span>MSHGP ek başlığı</span></div><div><strong>10</strong><span>Mevzuat kaydı</span></div><div><strong>17</strong><span>Güvenlik kısaltması</span></div></div><div class="practical-section-heading"><div><span class="practical-section-kicker">KEŞFET</span><h2>Bilgi kategorileri</h2></div><span class="practical-section-count">04 BÖLÜM</span></div><div class="practical-visual-grid"><button type="button" class="practical-visual-card visual-annex" data-practical-view="annexes"><span class="practical-visual-art" aria-hidden="true"><span class="art-orbit"></span><span class="art-plane">✈</span><span class="art-shield">⬡</span><span class="art-doc">▤</span></span><span class="practical-visual-copy"><span class="practical-visual-kicker">01 · PROGRAMLAR</span><b>MSHGP Ekleri</b><small>Millî Sivil Havacılık Güvenliği Programı ve ekleri.</small><span class="practical-visual-action">29 ek başlığını incele <i>↗</i></span></span></button><button type="button" class="practical-visual-card visual-laws" data-practical-view="laws"><span class="practical-visual-art" aria-hidden="true"><span class="art-orbit"></span><span class="art-book">▤</span><span class="art-scale">⚖</span><span class="art-doc">§</span></span><span class="practical-visual-copy"><span class="practical-visual-kicker">02 · YASAL KAYNAKLAR</span><b>İlgili Mevzuatlar</b><small>Yönetmelikler, talimatlar ve kısaltmalar.</small><span class="practical-visual-action">Mevzuat listesini aç <i>↗</i></span></span></button><button type="button" class="practical-visual-card visual-alarms" data-practical-view="alarms"><span class="practical-visual-art" aria-hidden="true"><span class="art-orbit"></span><span class="art-shield">⬡</span><span class="art-bell">◉</span><span class="art-signal">)))</span></span><span class="practical-visual-copy"><span class="practical-visual-kicker">03 · GÜVENLİK</span><b>Güvenlik Alarm Durumları</b><small>Beyaz, sarı, turuncu ve kırmızı alarm seviyeleri.</small><span class="practical-visual-action">Alarm seviyelerini incele <i>↗</i></span></span></button><button type="button" class="practical-visual-card visual-abbreviations" data-practical-view="abbreviations"><span class="practical-visual-art" aria-hidden="true"><span class="art-orbit"></span><span class="art-scan">⌗</span><span class="art-device">▥</span><span class="art-code">ABC</span></span><span class="practical-visual-copy"><span class="practical-visual-kicker">04 · KISALTMALAR</span><b>Havacılık Güvenliği Kısaltmaları</b><small>Cihazlar, güvenlik yöntemleri ve yolcu kodları.</small><span class="practical-visual-action">Kısaltmaları incele <i>↗</i></span></span></button></div><section class="practical-note-premium"><span>i</span><div><b>Bilgi köşesi</b><p>Önemli güvenlik bilgilerine, mevzuatlara ve program eklerine tek noktadan ulaş.</p></div></section></div>';
  const input=$('#practicalSearchHome'),results=$('#practicalSearchResults');
  input.addEventListener('input',()=>{const raw=input.value.trim(),term=raw.toLocaleLowerCase('tr-TR');if(!term){results.hidden=true;results.innerHTML='';return}const found=[...practicalAnnexes.map(x=>({kind:'annexes',code:'EK '+x[0],name:x[1]})),...practicalLaws.map(x=>({kind:'laws',code:x[0],name:x[1]})),...alarmCards.map(x=>({kind:'alarms',code:x.name,name:'Güvenlik Alarm Durumu '+x.name+' '+x.range})),...abbreviationRows.map(x=>({kind:'abbreviations',code:x[0],name:x[1]}))].filter(x=>(x.code+' '+x.name).toLocaleLowerCase('tr-TR').includes(term)).slice(0,12);results.hidden=false;results.innerHTML=found.length?'<div class="practical-search-results-head">'+found.length+' eşleşen sonuç</div>'+found.map(x=>'<button type="button" class="practical-search-result" data-practical-view="'+x.kind+'"><b>'+markPracticalText(x.code,raw)+'</b><span>'+markPracticalText(x.name,raw)+'</span><i>›</i></button>').join(''):'<p class="practical-search-no-result">Eşleşen kayıt bulunamadı.</p>';results.querySelectorAll('[data-practical-view]').forEach(b=>b.onclick=()=>{practicalSearchTerm=raw;practicalView=b.dataset.practicalView;practicalPage()})});
  app.querySelectorAll('[data-practical-view]').forEach(b=>b.onclick=()=>{practicalSearchTerm='';practicalView=b.dataset.practicalView;practicalPage()});
  return;
 }
 app.innerHTML='<div class="practical-page-shell practical-detail-v2"><div class="practical-kicker"><span>PRATİK BİLGİLER / KAYNAKLAR</span><span class="practical-kicker-mark">✦</span></div><button type="button" class="btn btn-secondary practical-back" id="practicalBack">← Pratik Bilgiler</button><h1 class="page-title practical-detail-title">'+title+'</h1><p class="practical-intro">'+(isAnnex?'MSHGP 13. Baskı, Rev. No: 00 · PDF’deki ek adları':isLaw?'PDF’de yer alan mevzuat ve kısaltma açıklamaları':isAbbr?'Cihazlar, güvenlik yöntemleri ve yolcu durumlarına ilişkin 17 kısaltma.':'Görselde belirtilen alarm seviyelerine göre kontrol oranları')+'</p>'+(isAlarm?'<div class="practical-alarm-list">'+alarmCards.map(a=>'<article class="practical-alarm-card alarm-'+a.tone+'"><div class="practical-alarm-top"><div class="practical-alarm-name"><span class="practical-alarm-dot"></span><b>'+a.name+'</b></div><strong>'+a.range+'</strong></div><p>'+a.desc+'</p><div class="practical-alarm-track"><span style="width:'+a.width+'%;background:'+a.color+'"></span></div></article>').join('')+'</div><p class="practical-source-note">Kaynak: gönderdiğin “Güvenlik Alarm Durumlarının” görseli.</p>':isAbbr?'<div class="practical-list-meta"><b>17 kısaltma</b><span>3 KATEGORİ</span></div><div class="practical-abbreviation-groups">'+[{name:'MAVİ ZON · CİHAZLAR VE TEKNOLOJİ',tone:'blue',items:abbreviationRows.slice(0,9)},{name:'YEŞİL ZON · YÖNTEMLER',tone:'green',items:abbreviationRows.slice(9,14)},{name:'TURUNCU ZON · KİŞİLER VE DURUMLAR',tone:'orange',items:abbreviationRows.slice(14)}].map(group=>'<section class="practical-abbr-group abbr-'+group.tone+'"><h2><span>'+group.name+'</span><small>'+group.items.length+' KAYIT</small></h2><div class="practical-abbr-rows">'+group.items.map(row=>'<article class="practical-entry practical-abbr-row" data-search="'+esc((row[0]+' '+row[1]).toLocaleLowerCase('tr-TR'))+'"><b class="practical-abbr-code">'+esc(row[0])+'</b><span class="practical-abbr-description">'+markPracticalText(row[1],practicalSearchTerm)+'</span></article>').join('')+'</div></section>').join('')+'</div><p class="practical-empty" id="practicalEmpty" hidden>Aramanla eşleşen kayıt bulunamadı.</p>':'<label class="practical-search-wrap practical-search-detail"><span aria-hidden="true">⌕</span><input id="practicalSearch" type="search" placeholder="'+(isAnnex?'Ek numarası veya başlık ara...':isAbbr?'Kısaltma veya açıklama ara...':'Mevzuat veya kısaltma ara...')+'" aria-label="'+title+' içinde ara"></label><div class="practical-list-meta"><b id="practicalResultCount">'+rows.length+' kayıt</b><span>PDF KAYNAKLI LİSTE</span></div><div class="practical-entry-list" id="practicalEntryList">'+rows.map(row=>'<article class="practical-entry" data-search="'+esc((row[0]+' '+row[1]).toLocaleLowerCase('tr-TR'))+'"><span class="practical-entry-number'+(isAnnex?'':' practical-law-number')+'">'+esc(row[0])+'</span><div class="practical-entry-copy"><b>'+(isAnnex?'EK '+esc(row[0]):isAbbr?'KISALTMA':'MEVZUAT KAYDI')+'</b><p>'+markPracticalText(row[1],practicalSearchTerm)+'</p></div>'+(row[2]==='GİZLİ'?'<span class="practical-tag is-secret">GİZLİ</span>':row[2]==='BOŞ'?'<span class="practical-tag">BOŞ</span>':'')+'</article>').join('')+'</div><p class="practical-empty" id="practicalEmpty" hidden>Aramanla eşleşen kayıt bulunamadı.</p>')+'</div>';
 $('#practicalBack').onclick=()=>{practicalSearchTerm='';practicalView='home';practicalPage()};
 if(!isAlarm){const input=$('#practicalSearch');if(input){const entries=[...app.querySelectorAll('.practical-entry')],count=$('#practicalResultCount'),empty=$('#practicalEmpty');const normalize=value=>String(value||'').toLocaleLowerCase('tr-TR').normalize('NFC').replace(/\s+/g,' ').trim();const applyFilter=()=>{const term=normalize(input.value);let visible=0;entries.forEach(el=>{const show=!term||normalize(el.dataset.search).includes(term);el.hidden=!show;if(show)visible++});count.textContent=visible+' / '+entries.length+' kayıt';empty.hidden=visible!==0};input.value=practicalSearchTerm;input.addEventListener('input',applyFilter);input.addEventListener('search',applyFilter);applyFilter()}practicalSearchTerm=''}
}


function learningMap(){
 const groups=topicMapData(),attempts=groups.reduce((n,g)=>n+g.attempts,0),studied=groups.reduce((n,g)=>n+g.coverage,0),weak=groups.filter(g=>g.attempts&&g.rate<80).sort((a,b)=>a.rate-b.rate);
 app.innerHTML='<div class="eyebrow">ÖĞRENME ANALİZİ / GENEL İLERLEME</div><h1 class="page-title">Genel öğrenme haritası</h1><p class="muted">Genel doğru cevap oranını ve çalışma kapsamını takip et.</p><div class="map-summary"><div><strong>'+studied+' / '+bank.length+'</strong><span>ÇALIŞILAN SORU</span></div><div><strong>'+attempts+'</strong><span>TOPLAM YANIT</span></div><div><strong>'+weak.length+'</strong><span>GELİŞİM ALANI</span></div></div><div class="map-legend"><span><i class="good"></i> Güçlü ≥ %80</span><span><i class="mid"></i> Gelişiyor %60–79</span><span><i class="weak"></i> Çalışılmalı < %60</span><span><i class="neutral"></i> Veri yok</span></div><div class="topic-map-grid">'+groups.map(g=>{const st=topicStatus(g);const pct=g.attempts?g.rate:0;return '<article class="topic-map-card '+st.tone+'"><div class="topic-map-top"><span class="topic-dot" style="--topic-color:'+st.color+'"></span><span class="topic-status">'+st.label+'</span></div><h3>'+esc(g.name)+'</h3><div class="topic-rate"><strong>'+ (g.attempts?'%'+g.rate:'—') +'</strong><small>'+g.correct+' doğru · '+g.wrong+' yanlış</small></div><div class="topic-bar"><i style="width:'+pct+'%;--topic-color:'+st.color+'"></i></div><div class="topic-foot"><span>'+g.coverage+' / '+g.total+' soru çalışıldı</span><span>'+g.attempts+' yanıt</span></div><button class="btn '+(g.attempts&&g.rate<80?'btn-primary':'btn-secondary')+' btn-block" data-topic-start="'+g.name.replace(/"/g,'&quot;')+'">Bu konuda çalış ↗</button></article>'}).join('')+'</div>'+(weak.length?'<section class="panel topic-focus"><div class="eyebrow">KİŞİSEL GELİŞİM ODAĞI</div><h2>Öncelikli gelişim alanın</h2><p class="muted small">En düşük başarı oranına sahip konudan başlayarak eksiklerini güçlendir.</p><button class="btn btn-primary btn-block" id="startWeakTopic">En zayıf konuya çalış: '+esc(weak[0].name)+'</button></section>':'<section class="panel topic-focus"><h2>Güzel gidiyorsun!</h2><p class="muted small">'+(attempts?'Çalıştığın konularda başarı oranların güçlü. Düzenli tekrarlarla seviyeni koru.':'Haritan henüz boş. İlk öğrenme oturumundan sonra konu bazlı ilerlemen burada görünecek.')+'</p><button class="btn btn-primary btn-block" id="mapStartTraining">Öğrenmeye başla</button></section>');
 app.querySelectorAll('[data-topic-start]').forEach(btn=>btn.onclick=()=>{const g=groups.find(x=>x.name===btn.dataset.topicStart);if(g)start('learn',g.ids)});
 if($('#startWeakTopic'))$('#startWeakTopic').onclick=()=>start('learn',weak[0].ids);
 if($('#mapStartTraining'))$('#mapStartTraining').onclick=()=>go('training');
}
let adminContentTab='home',adminSelectedId=null,adminContentSearch='',adminContentView='list',adminContentPage=1;
const ADMIN_SESSION_KEY='hg-admin-session',ADMIN_IDLE_MS=5*60*1000;

let adminIdleTimer=null;
const ADMIN_HISTORY_KEY='hg-admin-history';
let adminPendingUndo=null,adminUndoTimer=null,adminNewRecord=false;
function adminHistoryRead(){try{const v=JSON.parse(localStorage.getItem(ADMIN_HISTORY_KEY)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function adminHistoryLog(action,tab,item,detail=''){const entries=adminHistoryRead();entries.unshift({id:Date.now()+'-'+Math.random().toString(36).slice(2,7),action,tab,recordId:item?.id??'',question:String(item?.question||'').slice(0,180),detail,at:Date.now()});try{localStorage.setItem(ADMIN_HISTORY_KEY,JSON.stringify(entries.slice(0,100)))}catch(error){console.warn('İşlem geçmişi kaydedilemedi.',error)}}
function adminHistoryLabel(entry){return ({add:'Kayıt eklendi',edit:'Kayıt düzenlendi',delete:'Kayıt silindi',restore:'Kayıt geri alındı',reset:'Havuz sıfırlandı',reorder:'Soru sırası değiştirildi',shuffle:'Soru havuzu karıştırıldı',orderRestore:'Varsayılan soru sırası geri yüklendi'})[entry.action]||'İşlem'}
function adminFormatDate(timestamp){try{return new Date(timestamp).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'})}catch{return ''}}
function normalizeAdminQuestion(value){return String(value||'').normalize('NFKC').toLocaleLowerCase('tr-TR').replace(/[ıİ]/g,'i').replace(/[çÇ]/g,'c').replace(/[ğĞ]/g,'g').replace(/[öÖ]/g,'o').replace(/[şŞ]/g,'s').replace(/[üÜ]/g,'u').replace(/[\p{P}\p{S}\s]/gu,'')}
function findDuplicateQuestion(value,target,excludeId=null){const normalized=normalizeAdminQuestion(value);if(!normalized)return null;return target.find(record=>String(record.id)!==String(excludeId)&&normalizeAdminQuestion(record.question)===normalized)||null}
function showAdminUndoToast(){let old=document.getElementById('adminUndoToast');if(old)old.remove();const toast=document.createElement('div');toast.id='adminUndoToast';toast.setAttribute('role','status');toast.style.cssText='position:fixed;z-index:10050;left:50%;bottom:calc(22px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(calc(100% - 28px),520px);box-sizing:border-box;padding:13px 15px;border:1px solid var(--line);border-radius:14px;background:var(--surface,#172536);box-shadow:0 12px 36px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:space-between;gap:12px;color:var(--text,#fff);font-size:13px';toast.innerHTML='<span>🗑️ Kayıt silindi</span><button type="button" id="adminUndoDelete" class="btn btn-primary" style="padding:9px 14px;white-space:nowrap">Geri al</button>';document.body.appendChild(toast);toast.querySelector('#adminUndoDelete').onclick=async()=>{if(!adminPendingUndo)return;if(adminUndoTimer)clearTimeout(adminUndoTimer);const pending=adminPendingUndo,target=pending.tab==='bank'?bank:examNotesData;if(target.some(x=>String(x.id)===String(pending.item.id)))return;target.splice(Math.min(pending.index,target.length),0,pending.item);try{await saveContentOverrides();adminPendingUndo=null;toast.remove();adminHistoryLog('restore',pending.tab,pending.item);adminSelectedId=pending.item.id;adminPanel()}catch(e){const at=target.indexOf(pending.item);if(at>=0)target.splice(at,1);adminPendingUndo=pending;alert('Geri alma GitHub’a kaydedilemedi: '+e.message)}};if(adminUndoTimer)clearTimeout(adminUndoTimer);adminUndoTimer=setTimeout(()=>{adminPendingUndo=null;adminUndoTimer=null;toast.remove()},8000)}

function adminRoute(){return 'admin/'+adminContentTab+(adminContentTab==='home'?'':'/'+adminContentView)+(adminContentView==='edit'&&adminSelectedId!==null?'/'+encodeURIComponent(String(adminSelectedId)):'')}
function saveAdminSession(){try{const old=JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY)||'{}');if(adminUnlocked)localStorage.setItem(ADMIN_SESSION_KEY,JSON.stringify({...old,expiresAt:Date.now()+ADMIN_IDLE_MS,route:adminRoute(),tab:adminContentTab,view:adminContentView,selectedId:adminSelectedId,search:adminContentSearch,}))}catch{}}
function startAdminSession(){adminUnlocked=true;window.__HGSS_ADMIN_ACTIVE__=true;saveAdminSession();armAdminIdleTimer()}
function clearAdminSession(){adminUnlocked=false;window.__HGSS_ADMIN_ACTIVE__=false;supabaseSession=null;try{localStorage.removeItem(ADMIN_SESSION_KEY);sessionStorage.removeItem(SUPABASE_SESSION_KEY)}catch{}if(adminIdleTimer)clearTimeout(adminIdleTimer);adminIdleTimer=null}
function armAdminIdleTimer(){if(adminIdleTimer)clearTimeout(adminIdleTimer);if(!adminUnlocked)return;adminIdleTimer=setTimeout(()=>{const session=readAdminSession();if(!session||session.expiresAt<=Date.now()){clearAdminSession();state.page='admin';history.replaceState({page:'admin'},'','#admin/login');showAdminLogin()}else armAdminIdleTimer()},Math.max(250,readAdminSession()?.expiresAt-Date.now()||0))}
function readAdminSession(){try{const v=JSON.parse(localStorage.getItem(ADMIN_SESSION_KEY)||'null');return v&&Number(v.expiresAt)>Date.now()?v:null}catch{return null}}
function pushAdminRoute(){saveAdminSession();history.pushState({page:'admin',adminRoute:adminRoute()},'', '#'+adminRoute())}
function adminNavigate(tab,view='list',id=null){adminContentTab=tab;adminContentView=view;adminSelectedId=id;pushAdminRoute();adminPanel()}
function restoreAdminRoute(route){const parts=String(route||'').replace(/^#/,'').split('/');if(parts[0]!=='admin')return false;const tab=['home','bank','reports','lessons','visitors'].includes(parts[1])?parts[1]:'home';adminContentTab=tab;adminContentView=tab==='home'?'list':(parts[2]==='edit'?'edit':'list');adminSelectedId=adminContentView==='edit'&&parts[3]?decodeURIComponent(parts[3]):null;const saved=readAdminSession();if(saved){adminContentSearch=saved.search||'';}return true}
app.addEventListener('click',e=>{const crumb=e.target.closest('[data-admin-crumb]');if(crumb)adminNavigate(crumb.dataset.adminCrumb,'list',null)});
function touchAdminSession(){if(!adminUnlocked)return;const session=readAdminSession();if(!session){clearAdminSession();state.page='admin';showAdminLogin();return}saveAdminSession();armAdminIdleTimer()}
['pointerdown','touchstart','keydown','click','input'].forEach(type=>window.addEventListener(type,()=>{if(adminUnlocked)touchAdminSession()},{passive:true}));
window.addEventListener('storage',e=>{if(e.key===ADMIN_SESSION_KEY&&!readAdminSession()&&adminUnlocked){clearAdminSession();state.page='admin';showAdminLogin()}});

async function renderQuestionReports(styles,top){
 app.innerHTML=styles+'<div class="adm-wrap">'+top+'<section class="panel adm-wrap"><div class="adm-list-head"><div><h2 class="adm-section-title">Kullanıcı bildirimleri</h2><span class="muted small">Gönderilen hatalı soru bildirimlerini incele ve durumlarını güncelle.</span></div><button type="button" class="btn btn-secondary" id="refreshQuestionReports">Yenile</button></div><div id="questionReportsLoading" class="adm-empty">Bildirimler yükleniyor…</div></section></div>';
 const list=$('#questionReportsLoading');
 try{
  const token=await getSupabaseAccessToken();
  const response=await fetch(SUPABASE_URL+'/rest/v1/question_reports?select=*&order=created_at.desc&limit=250',{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token},cache:'no-store'});
  let reports=[];if(!response.ok){let d={};try{d=await response.json()}catch{}throw new Error(d.message||d.error||'Bildirimler alınamadı. HTTP '+response.status)}
  reports=await response.json();if(!Array.isArray(reports))throw new Error('Bildirim verisi beklenen biçimde değil.');
  const statuses=[['new','Yeni'],['reviewing','İnceleniyor'],['resolved','Çözüldü'],['dismissed','Geçersiz']];
  app.innerHTML=styles+'<div class="adm-wrap">'+top+'<section class="panel adm-wrap"><div class="adm-list-head"><div><h2 class="adm-section-title">Kullanıcı bildirimleri</h2><span class="muted small">'+reports.length+' bildirim listeleniyor</span></div><button type="button" class="btn btn-secondary" id="refreshQuestionReports">Yenile</button></div><div class="adm-filters"><input class="adm-field" id="reportSearch" type="search" placeholder="Soru veya açıklama ara..."><select class="adm-field" id="reportStatusFilter"><option value="">Tüm durumlar</option>'+statuses.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('')+'</select></div><div class="adm-items" id="questionReportsList"></div></section></div>';
  const target=$('#questionReportsList'),search=$('#reportSearch'),filter=$('#reportStatusFilter');
  const draw=()=>{
   const q=search.value.trim().toLocaleLowerCase('tr'),st=filter.value;
   const shown=reports.filter(r=>(!st||r.status===st)&&[r.question_id,r.question_text,r.reason,r.details,r.admin_note].join(' ').toLocaleLowerCase('tr').includes(q));
   target.innerHTML=shown.map(r=>{
    const statusOptions=statuses.map(x=>'<option value="'+x[0]+'" '+(r.status===x[0]?'selected':'')+'>'+x[1]+'</option>').join('');
    return '<article class="adm-item report-admin-item" data-report-id="'+esc(r.id)+'"><div class="adm-item-top"><span class="adm-item-meta">SORU #'+esc(r.question_id)+' · '+esc(new Date(r.created_at).toLocaleString('tr-TR'))+'</span><span class="adm-pill">'+esc(statuses.find(x=>x[0]===r.status)?.[1]||r.status)+'</span></div><h3>'+esc(r.question_text)+'</h3><div><span class="adm-pill">'+esc(r.reason)+'</span></div><p class="muted small" style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere">'+esc(r.details)+'</p><label class="adm-muted small">Bildirim durumu<select class="adm-field report-status-select" style="margin-top:5px">'+statusOptions+'</select></label><label class="adm-muted small">Yönetici notu<textarea class="adm-field report-admin-note" rows="2" maxlength="1200" style="margin-top:5px">'+esc(r.admin_note||'')+'</textarea></label><div class="adm-item-actions"><button type="button" class="btn btn-primary report-save">Durumu kaydet</button></div></article>';
   }).join('')||'<div class="adm-empty">'+(reports.length?'Filtreyle eşleşen bildirim yok.':'Henüz hatalı soru bildirimi gelmedi.')+'</div>';
   target.querySelectorAll('.report-save').forEach(btn=>btn.onclick=async()=>{
    const card=btn.closest('[data-report-id]'),id=card.dataset.reportId,record=reports.find(x=>x.id===id);if(!record)return;
    const status=card.querySelector('.report-status-select').value,note=card.querySelector('.report-admin-note').value.trim();
    btn.disabled=true;btn.textContent='Kaydediliyor…';
    try{
     const token=await getSupabaseAccessToken();
     const update=await fetch(SUPABASE_URL+'/rest/v1/question_reports?id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({status,admin_note:note,updated_at:new Date().toISOString()}),cache:'no-store'});
     if(!update.ok){let d={};try{d=await update.json()}catch{}throw new Error(d.message||d.error||'Güncelleme başarısız. HTTP '+update.status)}
     record.status=status;record.admin_note=note;draw();
    }catch(err){alert('Bildirim güncellenemedi: '+err.message);btn.disabled=false;btn.textContent='Durumu kaydet'}
   });
  };
  search.oninput=draw;filter.onchange=draw;draw();
  $('#refreshQuestionReports').onclick=()=>renderQuestionReports(styles,top);
 }catch(err){
  app.innerHTML=styles+'<div class="adm-wrap">'+top+'<section class="panel"><h2 class="adm-section-title">Bildirimler yüklenemedi</h2><p class="muted small">'+esc(err.message)+'</p><button type="button" class="btn btn-primary" id="retryQuestionReports">Tekrar dene</button></section></div>';
  $('#retryQuestionReports').onclick=()=>renderQuestionReports(styles,top);
 }
}
function adminLessonsPanel(){
 const safe=esc, data=lessonSources, id=Number(adminSelectedId)||0, item=adminContentView==='edit'?data.find(x=>Number(x.id)===id):null;
 const css='<style>.al-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}.al-stat,.al-card{border:1px solid var(--line);border-radius:14px;padding:13px;background:var(--surface,rgba(255,255,255,.025))}.al-stat b{display:block;font-size:23px}.al-stat small,.al-muted{color:var(--muted);font-size:11px}.al-list{display:grid;gap:9px}.al-q{border:1px solid var(--line);border-radius:13px;padding:12px;display:grid;gap:8px}.al-q p{margin:0;font-size:12px;line-height:1.5}.al-q button{border:1px solid var(--line);border-radius:9px;background:var(--surface-2,transparent);color:inherit;padding:8px;font-weight:700}.al-form{display:grid;gap:11px}.al-form label{font-size:12px;font-weight:700}.al-form input,.al-form textarea{display:block;width:100%;box-sizing:border-box;margin-top:6px;border:1px solid var(--line);border-radius:11px;padding:12px;background:var(--surface-2,rgba(255,255,255,.04));color:inherit;font:inherit}.al-form textarea{resize:vertical;line-height:1.5}.al-actions{display:flex;gap:8px;flex-wrap:wrap}.al-actions .btn{flex:1 1 130px}@media(max-width:380px){.al-stats{gap:5px}.al-stat{padding:9px}.al-stat b{font-size:19px}}</style>';
 const top='<nav class="adm-breadcrumb"><button type="button" data-admin-crumb="home">Yönetim</button><span>›</span><span class="adm-breadcrumb-current">Ders Notları</span></nav><div class="adm-hero"><div><div class="eyebrow">HGSS / İÇERİK YÖNETİMİ</div><h1 class="page-title">Ders Notları Yönetimi</h1><p class="muted adm-sub">Ders içeriklerini, soru-cevapları ve yayın durumunu yönet.</p></div><span class="admin-role">YÖNETİCİ</span></div>';
 const total=data.reduce((n,x)=>n+(x.questions||[]).length,0), live=data.filter(x=>x.published!==false).length;
 const list=data.map(x=>'<article class="adm-item"><div class="adm-item-top"><b>'+safe(x.title)+'</b><span class="adm-pill '+(x.published===false?'':'answer')+'">'+(x.published===false?'Taslak':'Yayında')+'</span></div><div class="al-muted">'+(x.questions||[]).length+' soru · '+safe(x.subtitle||'Alt başlık yok')+'</div><div class="adm-item-actions"><button class="adm-action-btn edit" data-al-edit="'+x.id+'">Düzenle</button><button class="adm-action-btn delete" data-al-delete="'+x.id+'">Sil</button></div></article>').join('');
 const editor=item?'<form id="alMeta" class="al-form"><label>Ders başlığı<input name="title" required value="'+safe(item.title)+'"></label><label>Alt başlık<input name="subtitle" value="'+safe(item.subtitle||'')+'"></label><label>Kaynak notu<textarea name="note" rows="2">'+safe(item.note||'')+'</textarea></label><label><input name="published" type="checkbox" style="display:inline;width:auto" '+(item.published===false?'':'checked')+'> Yayında göster</label><div class="al-actions"><button class="btn btn-primary">Ders bilgilerini kaydet</button><button class="btn btn-secondary" type="button" id="alBack">Listeye dön</button></div></form><div class="section-head"><h2>Soru ve cevaplar</h2><button class="btn btn-primary" type="button" id="alAddQ">+ Soru ekle</button></div><div class="al-list">'+item.questions.map((q,i)=>'<article class="al-q"><span class="al-muted">SORU '+String(i+1).padStart(2,'0')+'</span><p><b>'+safe(q[0])+'</b></p><p class="al-muted">'+safe(q[1])+'</p><div class="al-actions"><button type="button" data-al-up="'+i+'">↑</button><button type="button" data-al-down="'+i+'">↓</button><button type="button" data-al-editq="'+i+'">Düzenle</button><button type="button" data-al-delq="'+i+'">Sil</button></div></article>').join('')+'</div>':'<div class="al-list">'+(list||'<div class="adm-empty">Henüz ders içeriği yok.</div>')+'</div>';
 app.innerHTML=css+'<div class="adm-wrap">'+top+'<div class="al-stats"><div class="al-stat"><b>'+data.length+'</b><small>Ders içeriği</small></div><div class="al-stat"><b>'+total+'</b><small>Toplam soru</small></div><div class="al-stat"><b>'+live+'</b><small>Yayında</small></div></div><section class="panel adm-wrap"><div class="adm-list-head"><h2 class="adm-section-title">'+(item?'Ders düzenleme':'İçerik listesi')+'</h2><button class="btn btn-primary" type="button" id="alAdd">+ Yeni ders</button></div>'+editor+'<div class="al-actions"><button class="btn btn-secondary" type="button" id="alExport">JSON yedeği indir</button><label class="btn btn-secondary" style="cursor:pointer">JSON yedeği yükle<input id="alImport" type="file" accept=".json,application/json" hidden></label></div></section></div>';
 const save=async()=>{try{await saveContentOverrides();adminLessonsPanel()}catch(e){alert('Kaydedilemedi: '+e.message);adminLessonsPanel()}};
 const add=$('#alAdd');if(add)add.onclick=()=>{const nid=data.reduce((m,x)=>Math.max(m,Number(x.id)||0),0)+1;data.push({id:nid,title:'Yeni ders',subtitle:'',note:'',published:false,questions:[]});adminSelectedId=nid;adminContentView='edit';adminLessonsPanel()};
 app.querySelectorAll('[data-al-edit]').forEach(b=>b.onclick=()=>{adminSelectedId=Number(b.dataset.alEdit);adminContentView='edit';adminLessonsPanel()});
 app.querySelectorAll('[data-al-delete]').forEach(b=>b.onclick=async()=>{const x=data.find(v=>v.id===Number(b.dataset.alDelete));if(!x||!confirm('“'+x.title+'” silinsin mi?'))return;const i=data.indexOf(x);data.splice(i,1);try{await saveContentOverrides();adminSelectedId=null;adminLessonsPanel()}catch(e){data.splice(i,0,x);alert(e.message);adminLessonsPanel()}});
 const back=$('#alBack');if(back)back.onclick=()=>{adminSelectedId=null;adminContentView='list';adminLessonsPanel()};
 const form=$('#alMeta');if(form)form.onsubmit=async e=>{e.preventDefault();const f=new FormData(form);item.title=String(f.get('title')||'').trim();item.subtitle=String(f.get('subtitle')||'').trim();item.note=String(f.get('note')||'').trim();item.published=f.get('published')==='on';if(!item.title)return alert('Ders başlığı zorunludur.');await save()};
 const aq=$('#alAddQ');if(aq)aq.onclick=async()=>{const q=prompt('Soru metni:');if(!q||!q.trim())return;const a=prompt('Cevap:');if(!a||!a.trim())return;item.questions.push([q.trim(),a.trim()]);await save()};
 app.querySelectorAll('[data-al-editq]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.alEditq),q=prompt('Soru metni:',item.questions[i][0]);if(q===null)return;const a=prompt('Cevap:',item.questions[i][1]);if(a===null)return;item.questions[i]=[q.trim(),a.trim()];await save()});
 app.querySelectorAll('[data-al-delq]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.alDelq);if(!confirm('Bu soru silinsin mi?'))return;item.questions.splice(i,1);await save()});
 app.querySelectorAll('[data-al-up],[data-al-down]').forEach(b=>b.onclick=async()=>{const i=Number(b.dataset.alUp??b.dataset.alDown),j=b.hasAttribute('data-al-up')?i-1:i+1;if(j<0||j>=item.questions.length)return;[item.questions[i],item.questions[j]]=[item.questions[j],item.questions[i]];await save()});
 const ex=$('#alExport');if(ex)ex.onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ders-notlari-yedek.json';a.click();URL.revokeObjectURL(url)};
 const im=$('#alImport');if(im)im.onchange=async()=>{const file=im.files&&im.files[0];if(!file)return;try{const v=JSON.parse(await file.text());if(!Array.isArray(v)||v.some(x=>!x||typeof x.title!=='string'||!Array.isArray(x.questions)||x.questions.some(q=>!Array.isArray(q)||q.length!==2)))throw Error('Yedek dosyası biçimi geçersiz.');if(!confirm('Mevcut ders notlarının tamamı yedekle değiştirilsin mi?'))return;lessonSources.splice(0,lessonSources.length,...v);await save();}catch(e){alert('Yedek yüklenemedi: '+e.message)}};
}
function adminLessonsPanel(){
 const source=lessonSources[0],questions=source.questions;
 let editIndex=null;
 const css='<style>.adm-lm{display:grid;gap:14px}.adm-lm-row{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:9px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:13px}.adm-lm-no{font-weight:800;color:var(--accent)}.adm-lm-copy{min-width:0}.adm-lm-copy b{display:block;font-size:13px;line-height:1.45}.adm-lm-copy small{display:block;color:var(--muted);font-size:11px;line-height:1.4;margin-top:4px}.adm-lm-actions{display:flex;gap:5px;flex-wrap:wrap}.adm-lm-actions button{border:1px solid var(--line);border-radius:8px;padding:7px 9px;background:var(--surface-2);color:var(--text);font-weight:700}.adm-lm-actions button:disabled{opacity:.35}.adm-lm-order{display:flex;gap:8px;flex-wrap:wrap;padding:12px;border:1px solid var(--line);border-radius:13px;background:var(--surface,rgba(255,255,255,.02))}.adm-lm-order p{flex:1 1 100%;margin:0;color:var(--muted);font-size:11px;line-height:1.5}.adm-lm-order .btn{min-height:40px}.adm-lm-move{display:flex;align-items:center;gap:5px}.adm-lm-move input{width:62px;min-height:34px;padding:6px;border:1px solid var(--line);border-radius:8px;background:var(--surface-2);color:var(--text);font:inherit;font-size:12px}.adm-lm-move button{min-height:34px}.adm-lm-form{display:grid;gap:10px}.adm-lm-form label{display:grid;gap:6px;font-size:12px;font-weight:700}.adm-lm-form input,.adm-lm-form textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:11px;background:var(--surface-2);color:var(--text);font:inherit;line-height:1.5}.adm-lm-form textarea{resize:vertical}@media(max-width:480px){.adm-lm-row{grid-template-columns:28px minmax(0,1fr)}.adm-lm-actions{grid-column:2}}</style>';
 const header='<nav class="adm-breadcrumb"><button type="button" data-admin-crumb="home">Yönetim</button><span>›</span><b>Ders Notları</b></nav><div class="adm-hero"><div><div class="eyebrow">HGSS / İÇERİK YÖNETİMİ</div><h1 class="page-title">Ders Notları Yönetimi</h1><p class="muted adm-sub">Soru ve cevapları düzenle, sırala ve tüm kullanıcılara yayınla.</p></div><span class="admin-role">YÖNETİCİ</span></div>';
 function draw(){
  const term=(document.getElementById('admLessonSearch')?.value||'').toLocaleLowerCase('tr');
  const rows=questions.map((q,i)=>({q,i})).filter(x=>(x.q[0]+' '+x.q[1]).toLocaleLowerCase('tr').includes(term));
  app.innerHTML=css+'<div class="adm-lm">'+header+
   '<section class="panel adm-lm-form"><div class="adm-list-head"><h2 class="adm-section-title">Ders bilgileri</h2><button class="btn btn-secondary" id="admLessonPreview" type="button">Önizle ↗</button></div>'+
   '<label>Ders başlığı<input id="admLessonTitle" maxlength="180" value="'+esc(source.title||'')+'"></label>'+
   '<label>Alt başlık<input id="admLessonSubtitle" maxlength="240" value="'+esc(source.subtitle||'')+'"></label>'+
   '<label>Kaynak notu<textarea id="admLessonNote" rows="2" maxlength="1200">'+esc(source.note||'')+'</textarea></label>'+
   '<div class="adm-editor-actions"><button class="btn btn-primary" type="button" id="admLessonSave">Değişiklikleri kaydet ve yayınla</button><button class="btn btn-secondary" type="button" id="admLessonExport">JSON yedeği indir</button><button class="btn btn-secondary" type="button" id="admLessonImport">JSON yedeği yükle</button><input id="admLessonFile" type="file" accept=".json,application/json" hidden></div>'+
   '<p class="muted small">Yayınlama GitHub üzerinden yapılır. Mevcut kullanıcıların ders ilerleme ve işaretleme kayıtları korunur.</p></section>'+
   '<section class="panel adm-lm"><div class="adm-list-head"><div><h2 class="adm-section-title">Soru ve cevaplar</h2><span class="muted small">'+questions.length+' soru · sıralama ders sayfasına yansır</span></div><button class="btn btn-primary" type="button" id="admLessonAdd">+ Yeni soru</button></div>'+
   '<div class="adm-lm-order"><p>Soruların sırasını tek tek değiştirebilir, tüm listeyi karıştırabilir veya varsayılan sırasına döndürebilirsin. Sıralama değişiklikleri otomatik kaydedilir.</p><button class="btn btn-secondary" type="button" id="admLessonShuffle">⤨ Soruları karıştır</button><button class="btn btn-secondary" type="button" id="admLessonRestore">↺ Varsayılan sıraya dön</button></div><input class="adm-field" id="admLessonSearch" type="search" placeholder="Soru veya cevap ara...">'+
   '<div class="adm-items">'+(rows.map(x=>'<article class="adm-lm-row"><span class="adm-lm-no">'+String(x.i+1).padStart(2,'0')+'</span><div class="adm-lm-copy"><b>'+esc(x.q[0])+'</b><small>'+esc(x.q[1])+'</small></div><div class="adm-lm-actions"><div class="adm-lm-move"><input type="number" inputmode="numeric" min="1" max="'+questions.length+'" value="'+(x.i+1)+'" aria-label="Sorunun yeni sıra numarası"><button type="button" data-lm-move="'+x.i+'">Taşı</button></div><button type="button" data-lm-up="'+x.i+'" '+(x.i===0?'disabled':'')+'>↑</button><button type="button" data-lm-down="'+x.i+'" '+(x.i===questions.length-1?'disabled':'')+'>↓</button><button type="button" data-lm-edit="'+x.i+'">Düzenle</button><button type="button" data-lm-del="'+x.i+'">Sil</button></div></article>').join('')||'<div class="adm-empty">Eşleşen soru yok.</div>')+'</div></section>'+
   (editIndex!==null?'<section class="panel adm-lm-form"><h2 class="adm-section-title">'+(editIndex<0?'Yeni soru':'Soru '+(editIndex+1)+' düzenle')+'</h2><form id="admLessonEditForm"><label>Soru<textarea id="admLessonQ" rows="3" required>'+esc(editIndex<0?'':questions[editIndex][0])+'</textarea></label><label>Cevap<textarea id="admLessonA" rows="4" required>'+esc(editIndex<0?'':questions[editIndex][1])+'</textarea></label><div class="adm-editor-actions"><button class="btn btn-primary" type="submit">Uygula</button><button class="btn btn-secondary" type="button" id="admLessonCancel">Vazgeç</button></div></form></section>':'')+'</div>';
  const persistLessonOrder=async(nextOrder,action,detail)=>{
   const previous=questions.map(q=>q.slice());
   questions.splice(0,questions.length,...nextOrder.map(q=>q.slice()));
   const shuffleButton=document.getElementById('admLessonShuffle'),restoreButton=document.getElementById('admLessonRestore');
   if(shuffleButton)shuffleButton.disabled=true;if(restoreButton)restoreButton.disabled=true;
   try{await saveContentOverrides();adminHistoryLog(action,'lessons',{id:source.id||'lessons',question:source.title},detail);draw();}
   catch(error){questions.splice(0,questions.length,...previous);alert('Ders notlarının sırası GitHub’a kaydedilemedi; önceki sıra korundu. '+error.message);draw();}
  };
  const shuffleLessons=document.getElementById('admLessonShuffle');
  if(shuffleLessons)shuffleLessons.onclick=()=>{
   if(questions.length<2)return;
   if(!confirm('Ders notlarındaki '+questions.length+' soru rastgele karıştırılsın mı?'))return;
   const shuffled=questions.map(q=>q.slice());
   for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
   persistLessonOrder(shuffled,'shuffle','Ders notları: '+questions.length+' soru rastgele karıştırıldı.');
  };
  const restoreLessons=document.getElementById('admLessonRestore');
  if(restoreLessons)restoreLessons.onclick=()=>{
   if(!confirm('Ders notları varsayılan sırasına döndürülsün mü? Sonradan eklenen veya varsayılan listede bulunmayan sorular silinmeden listenin sonunda korunur.'))return;
   const baseline=(defaultContentSnapshot.lessons||[]).find(x=>String(x.id)===String(source.id))||(defaultContentSnapshot.lessons||[])[0];
   if(!baseline||!Array.isArray(baseline.questions)){alert('Varsayılan ders notu sırası bulunamadı.');return;}
   const queues=new Map();
   questions.forEach(q=>{const key=String(q[0]||'').normalize('NFKC').toLocaleLowerCase('tr-TR');if(!queues.has(key))queues.set(key,[]);queues.get(key).push(q);});
   const restored=[];
   baseline.questions.forEach(q=>{const key=String(q[0]||'').normalize('NFKC').toLocaleLowerCase('tr-TR'),matches=queues.get(key);if(matches&&matches.length)restored.push(matches.shift());});
   const retained=new Set(restored);
   restored.push(...questions.filter(q=>!retained.has(q)));
   if(restored.length===questions.length&&restored.every((q,i)=>q===questions[i])){alert('Ders notları zaten varsayılan sırada.');return;}
   persistLessonOrder(restored,'orderRestore','Ders notlarının varsayılan sırası geri yüklendi.');
  };
  app.querySelectorAll('[data-lm-move]').forEach(b=>b.onclick=()=>{
   const from=Number(b.dataset.lmMove),input=b.closest('.adm-lm-actions')?.querySelector('input'),requested=Number(input?.value);
   if(!Number.isInteger(from)||from<0||from>=questions.length||!Number.isInteger(requested)||requested<1||requested>questions.length){alert('1 ile '+questions.length+' arasında geçerli bir sıra numarası gir.');input?.focus();return;}
   const to=requested-1;if(from===to)return;
   const reordered=questions.map(q=>q.slice()),[moved]=reordered.splice(from,1);reordered.splice(to,0,moved);
   persistLessonOrder(reordered,'reorder','Ders notu sorusu '+(from+1)+'. sıradan '+requested+'. sıraya taşındı.');
  });
  const search=document.getElementById('admLessonSearch');search.value=term;search.oninput=()=>{const v=search.value;draw();const n=document.getElementById('admLessonSearch');n.focus();n.setSelectionRange(v.length,v.length)};
  document.getElementById('admLessonPreview').onclick=()=>go('lessons');
  document.getElementById('admLessonAdd').onclick=()=>{editIndex=-1;draw();document.getElementById('admLessonQ').focus()};
  app.querySelectorAll('[data-lm-edit]').forEach(b=>b.onclick=()=>{editIndex=Number(b.dataset.lmEdit);draw();document.getElementById('admLessonQ').focus()});
  app.querySelectorAll('[data-lm-up],[data-lm-down]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.lmUp??b.dataset.lmDown),j=b.hasAttribute('data-lm-up')?i-1:i+1;if(j<0||j>=questions.length)return;[questions[i],questions[j]]=[questions[j],questions[i]];draw()});
  app.querySelectorAll('[data-lm-del]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.lmDel);if(!confirm('Bu soru silinsin mi?'))return;questions.splice(i,1);editIndex=null;draw()});
  document.getElementById('admLessonCancel')?.addEventListener('click',()=>{editIndex=null;draw()});
  document.getElementById('admLessonEditForm')?.addEventListener('submit',e=>{e.preventDefault();const q=document.getElementById('admLessonQ').value.trim(),a=document.getElementById('admLessonA').value.trim();if(!q||!a){alert('Soru ve cevap boş bırakılamaz.');return}if(editIndex<0)questions.push([q,a]);else questions[editIndex]=[q,a];editIndex=null;draw()});
  document.getElementById('admLessonSave').onclick=async()=>{const before=JSON.parse(JSON.stringify(lessonSources));source.title=document.getElementById('admLessonTitle').value.trim();source.subtitle=document.getElementById('admLessonSubtitle').value.trim();source.note=document.getElementById('admLessonNote').value.trim();if(!source.title||!questions.length||questions.some(x=>!Array.isArray(x)||!String(x[0]||'').trim()||!String(x[1]||'').trim())){alert('Ders başlığı, soru ve cevap alanları zorunludur.');return}const btn=document.getElementById('admLessonSave');btn.disabled=true;btn.textContent='Yayınlanıyor…';try{await saveContentOverrides();adminHistoryLog('edit','lessons',{id:source.id||'lessons',question:source.title},questions.length+' soru');alert('Ders Notları tüm kullanıcılara yayınlandı.');draw()}catch(err){Object.assign(source,before[0]);questions.splice(0,questions.length,...before[0].questions);source.questions=questions;alert('Kaydetme başarısız; önceki içerik korundu. '+err.message);draw()}};
  document.getElementById('admLessonExport').onclick=()=>{const blob=new Blob([JSON.stringify({format:'HGSS-LESSONS-BACKUP',version:1,lessons:lessonSources},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='HGSS-Ders-Notlari-Yedek.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  document.getElementById('admLessonImport').onclick=()=>document.getElementById('admLessonFile').click();
  document.getElementById('admLessonFile').onchange=async()=>{const file=document.getElementById('admLessonFile').files?.[0];document.getElementById('admLessonFile').value='';if(!file)return;try{const d=JSON.parse(await file.text()),l=d.lessons;if(d.format!=='HGSS-LESSONS-BACKUP'||d.version!==1||!Array.isArray(l)||l.length!==1||!Array.isArray(l[0].questions)||!l[0].questions.length||l[0].questions.some(x=>!Array.isArray(x)||typeof x[0]!=='string'||typeof x[1]!=='string'||!x[0].trim()||!x[1].trim()))throw new Error('Yedek biçimi veya soru verileri geçersiz.');Object.assign(source,l[0]);questions.splice(0,questions.length,...l[0].questions.map(x=>[x[0],x[1]]));source.questions=questions;draw();alert('Yedek yüklendi. Yayınlamak için kaydet düğmesine bas.')}catch(err){alert('Yedek yüklenemedi: '+err.message)}};
 }
 draw();
}

let visitorStatsRefreshTimer=null;
async function adminVisitorsPanel(styles,top){
 if(visitorStatsRefreshTimer)clearInterval(visitorStatsRefreshTimer);
 const safe=esc;
 const formatDay=value=>{try{return new Date(value+'T12:00:00+03:00').toLocaleDateString('tr-TR',{weekday:'short',day:'2-digit',month:'short'})}catch{return value}};
 app.innerHTML=styles+'<div class="adm-wrap">'+top+
  '<section class="panel adm-wrap"><div class="adm-list-head"><div><h2 class="adm-section-title">Ziyaretçi özeti</h2><span class="muted small">Anlık aktiflik son 5 dakikadaki hareketlere göre hesaplanır.</span></div><button type="button" class="btn btn-secondary" id="visitorStatsRefresh">↻ Yenile</button></div>'+
  '<div id="visitorStatsContent" class="adm-empty">Ziyaretçi verileri yükleniyor…</div></section>'+
  '<section class="panel"><h2 class="adm-section-title">Ölçüm hakkında</h2><p class="muted small" style="line-height:1.7;margin:8px 0 0">Tekil kişi, anonim tarayıcı kimliğiyle günlük bazda sayılır. Toplam ziyaret, açılan oturumları gösterir. Aynı kişi farklı cihaz veya tarayıcı kullanırsa ayrı tekil ziyaretçi olarak görünebilir. İsim, e-posta ve IP adresi kaydedilmez.</p></section></div>';
 const content=$('#visitorStatsContent'),refresh=$('#visitorStatsRefresh');
 const load=async()=>{
  refresh.disabled=true;refresh.textContent='Yükleniyor…';content.textContent='Ziyaretçi verileri yükleniyor…';
  try{
   let token=await getSupabaseAccessToken();
   let response=await fetch(VISITOR_ENDPOINT,{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'stats'}),cache:'no-store'});
   if(response.status===401){token=await getSupabaseAccessToken(true);response=await fetch(VISITOR_ENDPOINT,{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({action:'stats'}),cache:'no-store'})}
   let data={};try{data=await response.json()}catch{}
   if(!response.ok)throw new Error(data.error||'İstatistikler alınamadı. HTTP '+response.status);
   const days=Array.isArray(data.days)?data.days:[],max=Math.max(1,...days.map(d=>Number(d.visits)||0));
   const metric=(label,value,note)=>'<div class="adm-card visitor-metric"><small>'+label+'</small><span class="adm-count">'+Number(value||0).toLocaleString('tr-TR')+'</span><small>'+note+'</small></div>';
   content.innerHTML='<div class="adm-grid visitor-metrics">'+
    metric('Şu an aktif tekil kişi',data.activeUnique,'Son 5 dakika içinde aktif')+
    metric('Açık oturum',data.activeSessions,'Son 5 dakika içinde hareket eden')+
    metric('Bugün tekil kişi',data.todayUnique,'Günlük benzersiz tarayıcı')+
    metric('Bugün toplam ziyaret',data.todaySessions,'Açılan oturum sayısı')+
    '</div><div class="visitor-days"><div class="adm-list-head"><h3 class="adm-section-title">Son 7 gün</h3><span class="muted small">Türkiye saati</span></div>'+
    days.slice().reverse().map(d=>'<div class="visitor-day"><div class="visitor-day-top"><b>'+safe(formatDay(d.date))+'</b><span>'+Number(d.uniqueVisitors||0).toLocaleString('tr-TR')+' tekil · '+Number(d.visits||0).toLocaleString('tr-TR')+' ziyaret</span></div><div class="visitor-bar"><i style="width:'+Math.round((Number(d.visits)||0)/max*100)+'%"></i></div></div>').join('')+
    '</div><p class="muted small" style="margin:10px 0 0">Anlık sayılar yenilendiği anda hesaplanır; sayfayı açık tutan ancak son 5 dakikada etkileşim göstermeyen ziyaretçiler aktif sayılmaz.</p>';
  }catch(error){content.innerHTML='<div class="adm-empty">İstatistikler yüklenemedi.<br><small>'+safe(error.message||'Bağlantıyı kontrol edip tekrar deneyin.')+'</small></div>'}
  finally{refresh.disabled=false;refresh.textContent='↻ Yenile'}
 };
 refresh.onclick=load;visitorStatsRefreshTimer=setInterval(()=>{if(state.page==='admin'&&adminContentTab==='visitors')load()},60000);await load();
}


async function loadMaintenanceAdmin(){
 const status=$('#maintenanceCurrentStatus'),enabled=$('#maintenanceEnabled'),title=$('#maintenanceTitle'),message=$('#maintenanceMessage'),save=$('#maintenanceSave'),info=$('#maintenanceSaveInfo');
 if(!status||!enabled||!title||!message||!save||!info)return;
 const endpoint=SUPABASE_URL+'/functions/v1/maintenance-control';
 const showStatus=value=>{status.textContent=value?'BAKIM AÇIK':'SİTE AÇIK';status.style.background=value?'rgba(220,150,45,.16)':'rgba(45,187,131,.14)';status.style.color=value?'#d69a35':'#2dbb83'};
 try{
  const response=await fetch(endpoint,{headers:{apikey:SUPABASE_PUBLISHABLE_KEY},cache:'no-store'});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Bakım durumu alınamadı.');
  enabled.value=String(!!data.enabled);title.value=data.title||'Bakım ve güncelleme çalışması';message.value=data.message||'';showStatus(!!data.enabled);
 }catch(error){status.textContent='DURUM ALINAMADI';info.textContent=error.message||'Bağlantıyı kontrol edin.';return}
 save.onclick=async()=>{
  const turnOn=enabled.value==='true';
  if(turnOn&&!confirm('Bakım modunu etkinleştirmek istiyor musun? Ziyaretçiler uygulama yerine bakım ekranını görecek.'))return;
  if(!turnOn&&!confirm('Bakım modunu kapatıp siteyi ziyaretçilere yeniden açmak istiyor musun?'))return;
  save.disabled=true;save.textContent='Kaydediliyor…';info.textContent='';
  try{
   const token=await getSupabaseAccessToken();
   const response=await fetch(endpoint,{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({enabled:turnOn,title:title.value,message:message.value}),cache:'no-store'});
   const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error||'Ayar kaydedilemedi.');
   showStatus(!!data.enabled);info.textContent=data.enabled?'Bakım modu etkinleştirildi. Ziyaretçiler bilgilendirme ekranını görecek.':'Bakım modu kapatıldı. Site ziyaretçilere açık.';info.style.color=data.enabled?'#d69a35':'#2dbb83';
  }catch(error){info.textContent=error.message||'Kaydetme başarısız.';info.style.color='#e36b6b'}
  finally{save.disabled=false;save.textContent='Bakım ayarlarını kaydet'}
 };
}

function adminPanel(){
 const db=window.AeroGuardLocalDB;
 if(!db){app.innerHTML='<div class="panel"><h2>Yönetim verisi kullanılamıyor</h2><p class="muted">Yerel veri modülü yüklenemedi.</p></div>';return}
 const user=db.currentUser();
 if(!user||user.role!=='admin'){app.innerHTML='<div class="panel admin-denied"><div class="eyebrow">YETKİLİ ERİŞİMİ GEREKLİ</div><h1>Yönetim erişimi gerekli</h1><p class="muted">Bu ekran yalnızca Yönetici rolündeki yerel profil için gösterilir.</p><button class="btn btn-secondary" id="adminHome">Kontrol merkezine dön</button></div>';$('#adminHome').onclick=()=>go('home');return}
 if(adminContentTab==='lessons'){adminLessonsPanel();return;}
 if(adminContentTab==='lessons'){adminLessonsPanel();return}
 const isBank=true,data=bank;
 const label=adminContentTab==='reports'?'Hatalı Soru Bildirimleri':adminContentTab==='visitors'?'Ziyaretçi İstatistikleri':'Soru Havuzu',count=data.length;
 const safe=esc;
 const categoryKey='bank';
  const filtered=data.filter(item=>{
  const hay=[item.question,item.answer,item.explanation,item.kind,...(item.options||[]).map(o=>o.text)].filter(Boolean).join(' ');
  return hay.toLocaleLowerCase('tr').includes(adminContentSearch.toLocaleLowerCase('tr'));
 });
 const adminPageSize=10,adminPageCount=Math.max(1,Math.ceil(filtered.length/adminPageSize));adminContentPage=Math.min(Math.max(1,adminContentPage),adminPageCount);const visibleItems=filtered.slice((adminContentPage-1)*adminPageSize,adminContentPage*adminPageSize);
 if(!data.some(x=>String(x.id)===String(adminSelectedId)))adminSelectedId=data[0]?.id??null;
 const selected=data.find(x=>String(x.id)===String(adminSelectedId))||filtered[0]||null;
 if(selected)adminSelectedId=selected.id;
 const styles='<style>'+
 '.adm-breadcrumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:var(--muted);margin:0 0 2px}.adm-breadcrumb button{border:0;background:transparent;color:var(--accent,#6eb5ff);font:inherit;font-weight:700;padding:4px 0;cursor:pointer}.adm-breadcrumb-current{font-weight:700;color:var(--text)}'+
 '.adm-wrap{display:grid;gap:16px}.adm-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.adm-hero h1{margin:4px 0 6px}.adm-sub{margin:0;max-width:620px}.adm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}.adm-card{border:1px solid var(--line,rgba(148,163,184,.22));border-radius:17px;padding:18px;background:var(--surface,rgba(255,255,255,.025));color:inherit;text-align:left;display:flex;flex-direction:column;gap:9px;min-width:0;cursor:pointer;transition:border-color .18s,transform .18s}.adm-card:active{transform:scale(.99)}.adm-card:hover{border-color:var(--accent,#70d9d0)}.adm-card-icon{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:rgba(76,184,200,.12);color:#54bdc8;font-size:21px}.adm-card.notes .adm-card-icon{background:rgba(69,185,139,.12);color:#45b98b}.adm-card strong{font-size:16px}.adm-count{font-size:28px;font-weight:800;letter-spacing:-1px}.adm-card small,.adm-muted{color:var(--muted,#91a0b4)}.adm-card-link{font-size:12px;font-weight:700;color:var(--accent,#70d9d0);margin-top:3px}.adm-section-title{font-size:15px;margin:0 0 4px}.adm-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.adm-tool{border:1px solid var(--line,rgba(148,163,184,.2));border-radius:13px;padding:13px;display:flex;align-items:center;gap:11px;background:transparent;color:inherit;text-align:left;min-width:0}.adm-tool-icon{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--surface-2,rgba(255,255,255,.05));font-size:17px;flex:0 0 auto}.adm-tool b{display:block;font-size:13px}.adm-tool small{display:block;color:var(--muted,#91a0b4);font-size:11px;margin-top:3px;line-height:1.4}.adm-list-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.adm-filters{display:grid;grid-template-columns:minmax(0,1fr) 190px;gap:9px}.adm-field{width:100%;box-sizing:border-box;border:1px solid var(--line,rgba(148,163,184,.24));border-radius:12px;padding:12px;background:var(--surface-2,rgba(255,255,255,.04));color:inherit;font:inherit;min-width:0}.adm-items{display:grid;gap:9px}.adm-pagination{display:flex;align-items:center;justify-content:center;gap:14px;padding-top:8px}.adm-pagination span{font-size:12px;font-weight:800;color:var(--muted,#91a0b4);font-variant-numeric:tabular-nums}.adm-pagination .btn{min-width:112px}.adm-item{border:1px solid var(--line,rgba(148,163,184,.2));border-radius:14px;padding:14px;display:grid;gap:10px;background:var(--surface,rgba(255,255,255,.02))}.adm-move{position:relative;display:flex;align-items:center;gap:7px;margin-right:auto}.adm-move summary{list-style:none;display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:7px 11px;border:1px solid var(--line);border-radius:10px;color:var(--text);font-size:11px;font-weight:800;cursor:pointer;white-space:nowrap}.adm-move summary::-webkit-details-marker{display:none}.adm-move[open]{flex-wrap:wrap}.adm-move-controls{display:flex;align-items:center;gap:6px}.adm-move-controls input{width:72px;min-height:38px;padding:7px 8px;border:1px solid var(--line);border-radius:9px;background:var(--surface-2,var(--surface));color:var(--text);font:inherit;font-size:12px;font-weight:700}.adm-move-controls button{min-height:38px;padding:7px 11px;border:1px solid rgba(76,184,200,.35);border-radius:9px;background:rgba(76,184,200,.12);color:var(--accent,#55bdc9);font:inherit;font-size:11px;font-weight:800;cursor:pointer}.adm-order-tools{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:12px;border:1px solid var(--line);border-radius:13px;background:var(--surface,rgba(255,255,255,.02))}.adm-order-tools p{flex:1 1 100%;margin:0;color:var(--muted);font-size:11px;line-height:1.5}.adm-order-tools .btn{min-height:40px}.adm-item-top,.adm-item-actions{display:flex;align-items:center;justify-content:space-between;gap:10px}.adm-item h3{font-size:14px;line-height:1.5;margin:0;font-weight:650}.adm-item-meta{font-size:11px;color:var(--muted,#91a0b4)}.adm-item-actions{justify-content:flex-end;border-top:1px solid var(--line,rgba(148,163,184,.14));padding-top:11px;gap:9px}.adm-action-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:104px;min-height:42px;padding:8px 13px;border:1px solid transparent;border-radius:11px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;transition:transform .16s ease,filter .16s ease,background .16s ease}.adm-action-btn:active{transform:scale(.96)}.adm-action-btn svg{width:17px;height:17px;flex:0 0 auto;stroke:currentColor;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}.adm-action-btn.edit{color:#75c8ff;background:rgba(53,151,224,.15);border-color:rgba(83,173,239,.34)}.adm-action-btn.delete{color:#ff9292;background:rgba(225,75,75,.14);border-color:rgba(238,105,105,.35)}.adm-action-btn:hover{filter:brightness(1.14)}body.light .adm-action-btn.edit{color:#176da9;background:#e8f4fc;border-color:#b8d9ef}body.light .adm-action-btn.delete{color:#b52f3a;background:#fff0f0;border-color:#f1c1c4}@media(max-width:380px){.adm-action-btn{min-width:0;flex:1;padding:8px 9px}}.adm-editor{display:grid;gap:14px}.adm-editor .adm-field{margin-top:6px}.adm-editor label{display:block;font-size:12px;font-weight:700;color:var(--text,#e8eef6)}.adm-editor textarea{resize:vertical;line-height:1.55}.adm-editor-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.adm-editor-actions{display:flex;gap:9px;flex-wrap:wrap}.adm-editor-actions .btn{flex:1 1 140px}.adm-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.adm-option-label{display:flex;align-items:center;gap:8px}.adm-option-label span{font-weight:800;color:var(--accent,#70d9d0);min-width:16px}.adm-advanced{border:1px solid var(--line,rgba(148,163,184,.2));border-radius:13px;padding:13px}.adm-advanced summary{font-weight:700;font-size:13px;cursor:pointer}.adm-advanced-body{display:grid;gap:10px;padding-top:13px}.adm-export-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.adm-export-grid .btn{width:100%}.adm-empty{padding:24px 12px;text-align:center;color:var(--muted,#91a0b4)}.adm-pill{font-size:10px;padding:5px 8px;border-radius:20px;background:rgba(76,184,200,.12);color:#55bdc9;font-weight:800}.adm-pill.answer{background:rgba(69,185,139,.12);color:#45b98b}@media(max-width:600px){.adm-grid{gap:9px}.adm-card{padding:14px}.adm-count{font-size:25px}.adm-tools{grid-template-columns:1fr}.adm-filters{grid-template-columns:1fr}.adm-editor-grid,.adm-options{grid-template-columns:1fr}.adm-hero{align-items:center}.adm-hero .admin-role{display:none}}'+
 '</style>';
 const crumb='<nav class="adm-breadcrumb" aria-label="Yönetim konumu"><button type="button" data-admin-crumb="home">Yönetim</button>'+(adminContentTab!=='home'?'<span>›</span><button type="button" data-admin-crumb="'+adminContentTab+'">'+(adminContentTab==='bank'?'Soru Havuzu':adminContentTab==='lessons'?'Ders Notları':adminContentTab==='visitors'?'Ziyaretçi İstatistikleri':'Hatalı Soru Bildirimleri')+'</button>':'')+(adminContentView==='edit'?'<span>›</span><span class="adm-breadcrumb-current">Soru Düzenle</span>':'')+'</nav>';const top=crumb+'<div class="adm-hero"><div><div class="eyebrow">HGSS / YÖNETİM</div><h1 class="page-title">'+(adminContentTab==='home'?'İçerik yönetimi':label)+'</h1><p class="muted adm-sub">'+(adminContentTab==='home'?'Soru havuzunu kolayca düzenle.':adminContentTab==='visitors'?'Uygulamanın anlık ve günlük ziyaretçi hareketlerini incele.':'Kayıtlarını ara, incele ve düzenle.')+'</p></div><span class="admin-role">YÖNETİCİ</span></div>';
  if(adminContentTab==='visitors'){adminVisitorsPanel(styles,top);return;}
 if(adminContentTab==='home'){
  app.innerHTML=styles+'<div class="adm-wrap">'+top+
   '<div class="adm-grid">'+
   '<button type="button" class="adm-card" data-open-content="bank"><span class="adm-card-icon">▤</span><strong>Soru Havuzu</strong><span class="adm-count">'+bank.length.toLocaleString('tr-TR')+'</span><small>Toplam soru</small><span class="adm-card-link">Soruları yönet →</span></button>'+'<button type="button" class="adm-card notes" data-open-lessons><span class="adm-card-icon">▧</span><strong>Ders Notları</strong><span class="adm-count">'+(lessonSources[0]?.questions?.length||0).toLocaleString('tr-TR')+'</span><small>Çalışma soruları ve cevapları</small><span class="adm-card-link">Ders içeriklerini yönet →</span></button>'+
   '<button type="button" class="adm-card" data-open-reports><span class="adm-card-icon">⚑</span><strong>Hatalı Soru Bildirimleri</strong><span class="adm-count">↗</span><small>Kullanıcı bildirimlerini incele</small><span class="adm-card-link">Bildirimleri kontrol et →</span></button>'+'<button type="button" class="adm-card" data-open-visitors><span class="adm-card-icon">◉</span><strong>Ziyaretçi İstatistikleri</strong><span class="adm-count">↗</span><small>Anlık ve günlük ziyaretçi sayıları</small><span class="adm-card-link">İstatistikleri görüntüle →</span></button>'+
   '</div>'+
   '<section class="panel" id="adminSystemStatus"><div class="adm-list-head"><div><h2 class="adm-section-title">Güvenlik ve Sistem Durumu</h2></div><button type="button" class="btn btn-secondary" id="adminSystemRefresh">Bağlantıyı kontrol et</button></div>'+
   '<div class="adm-grid" style="margin-top:12px">'+
   '<div class="adm-card"><strong>GitHub içerik bağlantısı</strong><span class="adm-count" id="adminSyncStatus" style="font-size:18px">'+(window.__HGSS_CONTENT_SYNC_READY__?'Hazır':'Kontrol gerekli')+'</span><small id="adminSyncDetail">'+(window.__HGSS_CONTENT_SYNC_READY__?'Uzak içerik başarıyla yüklendi':'Uzak içerik doğrulanamadı')+'</small></div>'+
   '</div></section>'+
   '<section class="panel" id="maintenanceAdminPanel"><div class="adm-list-head"><div><h2 class="adm-section-title">Bakım ve Güncelleme Modu</h2><span class="muted small">Ziyaretçilerin uygulamaya erişimini buradan yönet.</span></div><span class="admin-role" id="maintenanceCurrentStatus">Durum yükleniyor</span></div>'+
   '<div style="display:grid;gap:12px;margin-top:14px"><label class="adm-field-label">Bakım modu<select class="adm-field" id="maintenanceEnabled"><option value="false">Kapalı · Site ziyaretçilere açık</option><option value="true">Açık · Ziyaretçiler bakım ekranını görür</option></select></label>'+
   '<label class="adm-field-label">Ekran başlığı<input class="adm-field" id="maintenanceTitle" maxlength="100" value="Bakım ve güncelleme çalışması"></label>'+
   '<label class="adm-field-label">Ziyaretçilere gösterilecek açıklama<textarea class="adm-field" id="maintenanceMessage" rows="4" maxlength="600">Daha iyi bir HG 722 deneyimi için çalışmalarımız devam ediyor. Uygulamamız kısa süreliğine hizmet dışıdır. Çalışmalar tamamlandığında yeniden erişime açılacaktır. Anlayışınız için teşekkür ederiz.</textarea></label>'+
   '<button type="button" class="btn btn-primary" id="maintenanceSave">Bakım ayarlarını kaydet</button><p class="muted small" id="maintenanceSaveInfo" role="status" aria-live="polite">Bakım modu varsayılan olarak kapalıdır. Kaydettiğinde ayar tüm ziyaretçiler için geçerli olur.</p></div></section>'+
   '<section class="panel"><h2 class="adm-section-title">Yedekleme ve yayınlama</h2><p class="muted small">İçeriklerini cihazına indir veya tüm kullanıcılar için yayınlanmaya hazırla.</p><div class="adm-tools">'+
   '<button type="button" class="adm-tool" data-export="bank-json"><span class="adm-tool-icon">↓</span><span><b>Soru havuzu JSON</b><small>Soru verilerini indir</small></span></button>'+
   '<button type="button" class="adm-tool" data-export="bank-pdf"><span class="adm-tool-icon">▤</span><span><b>Soru havuzu PDF</b><small>Yazdır veya PDF kaydet</small></span></button>'+
   '</div><div class="adm-export-grid" style="margin-top:12px">'+
   '<button type="button" class="btn btn-primary" id="adminFullBackup">↓ Tüm verileri yedekle</button>'+
   '<button type="button" class="btn btn-secondary" id="adminImportBackup">↑ Yedekten geri yükle</button>'+
   '<input type="file" id="adminBackupFile" accept=".json,application/json" hidden>'+
   '</div><p class="muted small" style="margin:8px 0 0">Yedek; soru havuzunu tek JSON dosyasında saklar. Geri yükleme soru havuzunu değiştirir ve GitHub’a kaydeder.</p><div style="margin-top:13px"><p class="muted small" style="margin:8px 0 0">Soru havuzundaki değişiklikler kaydedildiğinde GitHub deposuna otomatik eşitlenir.</p></div></section>'+
   '<details class="adm-advanced"><summary>Gelişmiş işlemler</summary><div class="adm-advanced-body"><p class="muted small">Bir havuzu ilk hâline döndürmek, o havuzdaki yerel ekleme, düzenleme ve silmeleri kaldırır.</p><div class="adm-export-grid"><button class="btn btn-secondary" type="button" data-reset="bank">Soru havuzunu sıfırla</button></div></div></details>'+
   '<section class="panel"><div class="adm-list-head"><div><h2 class="adm-section-title">İşlem geçmişi</h2><span class="muted small">Son yönetim işlemleri bu cihazda saklanır.</span></div><button type="button" class="btn btn-secondary" id="adminClearHistory">Geçmişi temizle</button></div><div style="display:grid;gap:10px;margin-top:12px">'+(adminHistoryRead().length?adminHistoryRead().slice(0,20).map(entry=>'<div style="display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--line);padding-top:9px"><span style="min-width:0"><b style="font-size:12px">'+safe(adminHistoryLabel(entry))+'</b><small class="adm-muted" style="display:block;overflow-wrap:anywhere">'+safe(entry.question||entry.detail||((entry.tab==='bank'?'Soru Havuzu':'İçerik')+' · #'+entry.recordId))+'</small></span><small class="adm-muted" style="white-space:nowrap">'+safe(adminFormatDate(entry.at))+'</small></div>').join(''):'<p class="adm-muted small">Henüz işlem kaydı yok.</p>')+'</div></section>'+'</div>';
  app.querySelectorAll('[data-open-content]').forEach(btn=>btn.onclick=()=>{adminContentSearch='';adminNavigate(btn.dataset.openContent,'list',null)});
  const openReports=$('[data-open-reports]');if(openReports)openReports.onclick=()=>adminNavigate('reports','list',null);
   const openVisitors=$('[data-open-visitors]');if(openVisitors)openVisitors.onclick=()=>adminNavigate('visitors','list',null);
  const openLessons=$('[data-open-lessons]');if(openLessons)openLessons.onclick=()=>adminNavigate('lessons','list',null);
  loadMaintenanceAdmin();
  const clearHistory=$('#adminClearHistory');if(clearHistory)clearHistory.onclick=()=>{if(!confirm('İşlem geçmişinin tamamı silinsin mi?'))return;localStorage.removeItem(ADMIN_HISTORY_KEY);adminPanel()};
 }else if(adminContentTab==='reports'){
  renderQuestionReports(styles,top);
  return;
 }else{
  const selectedIsVisible=selected&&filtered.some(x=>String(x.id)===String(selected.id));
  let editor='';
  if(adminContentView==='edit'){
   const item=selected;
   if(!item){adminContentView='list';adminPanel();return}
   if(isBank){
    editor='<form id="adminContentForm" class="adm-editor"><label>Soru metni<textarea class="adm-field" name="question" rows="4" required>'+safe(item.question)+'</textarea></label><div><div class="eyebrow" style="margin-bottom:9px">CEVAP ŞIKLARI</div><div class="adm-options">'+item.options.map(o=>'<label class="adm-option-label"><span>'+safe(o.key)+'</span><input class="adm-field" name="option_'+safe(o.key)+'" value="'+safe(o.text)+'" required></label>').join('')+'</div></div><div class="adm-editor-grid"><label>Doğru cevap<select class="adm-field" name="answer">'+item.options.map(o=>'<option value="'+safe(o.key)+'" '+(o.key===item.answer?'selected':'')+'>'+safe(o.key)+' şıkkı</option>').join('')+'</select></label></div><label>Açıklama / bilgi notu<textarea class="adm-field" name="explanation" rows="4">'+safe(item.explanation||'')+'</textarea></label><div class="adm-editor-actions"><button class="btn btn-primary" type="submit">Değişiklikleri kaydet</button><button class="btn btn-secondary" type="button" id="adminCancelEdit">Vazgeç</button></div></form>';
   }else{
    editor='<form id="adminContentForm" class="adm-editor"><label>Soru / hatırlatma<textarea class="adm-field" name="question" rows="4" required>'+safe(item.question)+'</textarea></label><div class="adm-editor-grid"><label>Kayıt türü<select class="adm-field" name="kind"><option value="Not" '+(item.kind==='Not'?'selected':'')+'>Not</option><option value="Cevap" '+(item.kind==='Cevap'?'selected':'')+'>Cevap</option></select></label></div><label>Cevap / açıklama<textarea class="adm-field" name="answer" rows="6" required>'+safe(item.answer)+'</textarea></label><div class="adm-editor-actions"><button class="btn btn-primary" type="submit">Değişiklikleri kaydet</button><button class="btn btn-secondary" type="button" id="adminCancelEdit">Vazgeç</button></div></form>';
   }
  }
  const listHtml=visibleItems.map(item=>{
   const isSelected=selected&&String(selected.id)===String(item.id);
      const type=!isBank?'<span class="adm-pill '+(item.kind==='Cevap'?'answer':'')+'">'+safe(item.kind||'Not')+'</span>':'';
   return '<article class="adm-item"><div class="adm-item-top"><span class="adm-item-meta">'+(isBank?'SIRA '+(bank.indexOf(item)+1)+' · ':'')+'KAYIT #'+safe(item.id)+'</span>'+type+'</div><h3>'+safe(item.question)+'</h3><div class="adm-item-actions">'+(isBank?'<details class="adm-move"><summary>↕ Sırayı değiştir</summary><div class="adm-move-controls"><input type="number" inputmode="numeric" min="1" max="'+bank.length+'" value="'+(bank.indexOf(item)+1)+'" aria-label="Sorunun yeni sıra numarası"><button type="button" data-move-id="'+safe(item.id)+'">Taşı</button></div></details>':'')+'<button type="button" class="adm-action-btn edit" data-edit-id="'+safe(item.id)+'" title="Kaydı düzenle" aria-label="Kaydı düzenle"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg><span>Düzenle</span></button><button type="button" class="adm-action-btn delete" data-delete-id="'+safe(item.id)+'" title="Kaydı sil" aria-label="Kaydı sil"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg><span>Sil</span></button></div></article>';
  }).join('')||'<div class="adm-empty">Aramanla eşleşen kayıt bulunamadı.</div>';
  app.innerHTML=styles+'<div class="adm-wrap">'+top+
   (adminContentView==='edit'?'<section class="panel"><div class="adm-list-head"><div><div class="eyebrow">KAYIT DÜZENLEME</div><h2 style="margin:4px 0 0">Kayıt #'+safe(selected?.id??'')+'</h2></div><button type="button" class="btn btn-secondary" id="adminCancelEdit">← Listeye dön</button></div><div style="height:15px"></div>'+editor+'</section>':
   '<section class="panel adm-wrap" style="gap:13px"><div class="adm-list-head"><div><h2 class="adm-section-title">'+label+'</h2><span class="muted small">'+count+' kayıt bulunuyor</span></div><button type="button" class="btn btn-primary" id="adminAddContent">+ Yeni '+(isBank?'soru':'not')+'</button></div><div class="adm-filters" style="grid-template-columns:1fr"><input class="adm-field" id="adminContentSearch" type="search" placeholder="'+(isBank?'Soru veya şık ara...':'Not veya cevap ara...')+'" value="'+safe(adminContentSearch)+'"></div>'+(isBank?'<div class="adm-order-tools"><p>Soruların sırasını tek tek değiştirebilir veya tüm havuzu karıştırabilirsin. İşlemler kaydedildiğinde tüm kullanıcılara yansır.</p><button type="button" class="btn btn-secondary" id="adminShuffleQuestions">⤨ Soruları karıştır</button><button type="button" class="btn btn-secondary" id="adminRestoreQuestionOrder">↺ Varsayılan sıraya dön</button></div>':'')+'<div class="adm-item-meta">'+filtered.length+' kayıt · '+(filtered.length?((adminContentPage-1)*adminPageSize+1):0)+'–'+Math.min(adminContentPage*adminPageSize,filtered.length)+' arası gösteriliyor</div><div class="adm-items">'+listHtml+'</div>'+(adminPageCount>1?'<nav class="adm-pagination" aria-label="Liste sayfaları"><button type="button" class="btn btn-secondary" data-admin-page="'+(adminContentPage-1)+'" '+(adminContentPage===1?'disabled':'')+'>← Önceki</button><span>'+adminContentPage+' / '+adminPageCount+'</span><button type="button" class="btn btn-secondary" data-admin-page="'+(adminContentPage+1)+'" '+(adminContentPage===adminPageCount?'disabled':'')+'>Sonraki →</button></nav>':'')+'</section>')+
   '</div>';
  const cancel=()=>adminNavigate(adminContentTab,'list',null);
  app.querySelectorAll('#adminCancelEdit').forEach(btn=>btn.onclick=cancel);
  const addButton=$('#adminAddContent');
  if(addButton)addButton.onclick=()=>{
   const target=isBank?bank:examNotesData,id=target.reduce((max,item)=>Math.max(max,Number(item.id)||0),0)+1;
   const item=isBank?{id,category:bank[0]?.category||'Havacılık Güvenliğinde Tarama Uygulamaları',question:'',options:['A','B','C','D','E'].map(key=>({key,text:''})),answer:'A',explanation:''}:{id,topic:'',question:'',kind:'Not',answer:''};
   if(isBank)target.unshift(item);else target.push(item);adminNewRecord=true;adminContentSearch='';adminContentPage=1;adminNavigate(adminContentTab,'edit',id);
   const first=$('#adminContentForm [name="question"]');if(first)first.focus();
  };
  app.querySelectorAll('[data-edit-id]').forEach(btn=>btn.onclick=()=>adminNavigate(adminContentTab,'edit',btn.dataset.editId));
  app.querySelectorAll('[data-delete-id]').forEach(btn=>btn.onclick=async()=>{
   const target=isBank?bank:examNotesData,item=target.find(x=>String(x.id)===String(btn.dataset.deleteId));if(!item)return;if(!confirm('“'+String(item.question).slice(0,90)+'” kaydını silmek istediğine emin misin?'))return;
   const at=target.indexOf(item),prev=adminSelectedId;target.splice(at,1);adminSelectedId=target[Math.min(at,target.length-1)]?.id??null;
   try{await saveContentOverrides();adminPendingUndo={tab:categoryKey,item:JSON.parse(JSON.stringify(item)),index:at};adminHistoryLog('delete',categoryKey,item);adminPanel();showAdminUndoToast()}catch(e){target.splice(at,0,item);adminSelectedId=prev;adminPanel();alert('GitHub kaydı başarısız; silme geri alındı. '+e.message)}
  });
  const search=$('#adminContentSearch');if(search)search.oninput=()=>{adminContentSearch=search.value;adminContentPage=1;const pos=search.selectionStart;adminPanel();const next=$('#adminContentSearch');if(next){next.focus();next.setSelectionRange(pos,pos)}};
  
  const persistBankOrder=async(nextOrder,action,detail)=>{
   const previous=bank.slice();
   bank.splice(0,bank.length,...nextOrder);
   try{await saveContentOverrides();adminHistoryLog(action,'bank',null,detail);adminPanel();}
   catch(error){bank.splice(0,bank.length,...previous);adminPanel();alert('Soru sırası GitHub’a kaydedilemedi; önceki sıra korundu. '+error.message);}
  };
  const shuffleQuestions=$('#adminShuffleQuestions');
  if(shuffleQuestions)shuffleQuestions.onclick=()=>{
   if(bank.length<2)return;
   if(!confirm('Soru havuzundaki '+bank.length+' sorunun sırası rastgele karıştırılsın mı?'))return;
   const shuffled=bank.slice();
   for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
   persistBankOrder(shuffled,'shuffle',bank.length+' soru rastgele karıştırıldı.');
  };
  const restoreQuestionOrder=$('#adminRestoreQuestionOrder');
  if(restoreQuestionOrder)restoreQuestionOrder.onclick=()=>{
   if(!confirm('Sorular varsayılan sırasına döndürülsün mü? Sonradan eklenen sorular silinmeden listenin sonuna taşınır.'))return;
   const byId=new Map(bank.map(item=>[String(item.id),item]));
   const restored=defaultContentSnapshot.bank.map(item=>byId.get(String(item.id))).filter(Boolean);
   const included=new Set(restored.map(item=>String(item.id)));
   restored.push(...bank.filter(item=>!included.has(String(item.id))));
   if(restored.every((item,index)=>item===bank[index])){alert('Soru havuzu zaten varsayılan sırada.');return;}
   persistBankOrder(restored,'orderRestore','Varsayılan sıra geri yüklendi; yeni sorular listenin sonunda korundu.');
  };
  app.querySelectorAll('[data-move-id]').forEach(btn=>btn.onclick=()=>{
   const item=bank.find(q=>String(q.id)===String(btn.dataset.moveId));
   const card=btn.closest('.adm-item'),input=card?.querySelector('.adm-move-controls input');
   if(!item||!input)return;
   const requested=Number(input.value);
   if(!Number.isInteger(requested)||requested<1||requested>bank.length){alert('1 ile '+bank.length+' arasında geçerli bir sıra numarası gir.');input.focus();return;}
   const from=bank.indexOf(item),to=requested-1;
   if(from===to){card.querySelector('.adm-move')?.removeAttribute('open');return;}
   const reordered=bank.slice(),[moved]=reordered.splice(from,1);reordered.splice(to,0,moved);
   persistBankOrder(reordered,'reorder','Soru #'+item.id+' · '+(from+1)+'. sıradan '+requested+'. sıraya taşındı.');
  });
  app.querySelectorAll('[data-admin-page]').forEach(btn=>btn.onclick=()=>{adminContentPage=Number(btn.dataset.adminPage)||1;adminPanel()});
  const form=$('#adminContentForm');if(form)form.onsubmit=async e=>{
   e.preventDefault();const fd=new FormData(form),item=data.find(x=>String(x.id)===String(adminSelectedId));if(!item)return;const before=JSON.parse(JSON.stringify(item));
   const proposedQuestion=String(fd.get('question')||'').trim(),duplicate=findDuplicateQuestion(proposedQuestion,data,item.id);
   if(duplicate){alert('Bu soru havuzunda aynı soru zaten bulunuyor (Kayıt #'+duplicate.id+'). Lütfen soru metnini kontrol et.');return}
   if(isBank){
    const options=item.options.map(o=>({...o,text:String(fd.get('option_'+o.key)||'').trim()}));
    if(options.some(o=>!o.text)){alert('Tüm cevap şıkları doldurulmalıdır.');return}
    item.question=String(fd.get('question')||'').trim();item.options=options;item.answer=String(fd.get('answer')||'A');item.explanation=String(fd.get('explanation')||'').trim();
   }else{item.question=String(fd.get('question')||'').trim();item.kind=String(fd.get('kind')||'Not');item.answer=String(fd.get('answer')||'').trim()}
   if(!item.question||!(isBank?item.options.every(o=>o.text):item.answer)){alert('Lütfen zorunlu alanları doldur.');return}
   try{await saveContentOverrides();adminHistoryLog(adminNewRecord?'add':'edit',categoryKey,item);adminNewRecord=false;alert('Değişiklikler GitHub’a kaydedildi ve tüm kullanıcılara yayınlandı.');adminNavigate(adminContentTab,'list',null)}catch(error){Object.keys(item).forEach(k=>delete item[k]);Object.assign(item,before);alert('GitHub kaydı başarısız; değişiklik geri alındı. '+error.message)}
  };
 }
 const exportButtons=app.querySelectorAll('[data-export]');
 exportButtons.forEach(btn=>btn.addEventListener('click',()=>{
  const type=btn.dataset.export,exportBank=type.startsWith('bank'),isPdf=type.endsWith('pdf'),title='Soru Havuzu',records=exportBank?bank:examNotesData,date=new Date().toISOString().slice(0,10);
  if(!isPdf){const blob=new Blob([JSON.stringify({title,exportDate:date,questions:records},null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(exportBank?'Soru-Havuzu':'Sinav-Notlari-Havuzu')+'.json';a.click();URL.revokeObjectURL(url);return}
  const eh=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rows=records.map((q,i)=>exportBank?'<article class="q"><h2>'+(i+1)+'. '+eh(q.question)+'</h2><ol type="A">'+(q.options||[]).map(o=>'<li>'+eh(o.text)+'</li>').join('')+'</ol><p><b>Doğru cevap:</b> '+eh(q.answer)+'</p>'+(q.explanation?'<p><b>Açıklama:</b> '+eh(q.explanation)+'</p>':'')+'</article>':'<article class="q"><h2>'+(i+1)+'. '+eh(q.question)+'</h2><p class="topic">'+eh(q.kind)+'</p><p><b>Cevap:</b> '+eh(q.answer)+'</p></article>').join('');
  const w=window.open('','_blank');if(!w){alert('PDF hazırlamak için açılır pencereye izin ver.');return}
  w.document.write('<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>'+title+'</title><style>@page{size:A4;margin:18mm}body{font-family:Arial,sans-serif;color:#172033;line-height:1.5;font-size:11pt}.q{break-inside:avoid;border-bottom:1px solid #dbe2ea;padding-bottom:14px;margin-bottom:16px}h2{font-size:13pt}.topic{color:#64748b;font-size:9pt}.actions{position:sticky;top:0;background:#fff;padding:12px 0}@media print{.actions{display:none}}</style></head><body><div class="actions"><button onclick="window.print()">PDF olarak kaydet / Yazdır</button></div><h1>'+title+'</h1><p>Toplam '+records.length+' kayıt · '+date+'</p>'+rows+'</body></html>');w.document.close();w.focus();setTimeout(()=>w.print(),400);
 }));
 const systemRefresh=$('#adminSystemRefresh');if(systemRefresh)systemRefresh.onclick=async()=>{const status=$('#adminSyncStatus'),detail=$('#adminSyncDetail');systemRefresh.disabled=true;systemRefresh.textContent='Kontrol ediliyor…';if(status)status.textContent='Kontrol ediliyor';if(detail)detail.textContent='GitHub’dan güncel içerik okunuyor';try{const response=await fetch(SUPABASE_URL+'/functions/v1/content-public',{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json'},body:JSON.stringify({action:'load'}),cache:'no-store'});const result=await response.json();if(!response.ok||!Array.isArray(result.bank))throw new Error(result.error||'Uzak içerik okunamadı');if(status)status.textContent='Bağlantı başarılı';if(detail)detail.textContent='GitHub’dan '+result.bank.length.toLocaleString('tr-TR')+' soru okundu';}catch(error){if(status)status.textContent='Bağlantı hatası';if(detail)detail.textContent=String(error.message||error)}finally{systemRefresh.disabled=false;systemRefresh.textContent='Yeniden kontrol et'}};
 const fullBackupButton=$('#adminFullBackup'),importBackupButton=$('#adminImportBackup'),backupFileInput=$('#adminBackupFile');
 if(fullBackupButton)fullBackupButton.onclick=()=>{
  const payload={format:'HGSS-CONTENT-BACKUP',version:1,createdAt:new Date().toISOString(),bank:JSON.parse(JSON.stringify(bank)),notes:JSON.parse(JSON.stringify(examNotesData))};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='HGSS-Tam-Yedek-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);try{localStorage.setItem('hg-admin-last-backup',new Date().toISOString());const stamp=$('#adminLastBackup');if(stamp)stamp.textContent=adminFormatDate(Date.now())}catch{}
 };
 if(importBackupButton&&backupFileInput){
  importBackupButton.onclick=()=>backupFileInput.click();
  backupFileInput.onchange=async()=>{
   const file=backupFileInput.files&&backupFileInput.files[0];backupFileInput.value='';if(!file)return;
   if(file.size>25*1024*1024){alert('Yedek dosyası 25 MB sınırını aşıyor.');return}
   let parsed;try{parsed=JSON.parse(await file.text())}catch{alert('Dosya okunamadı. Geçerli bir JSON yedek dosyası seç.');return}
   if(!parsed||parsed.format!=='HGSS-CONTENT-BACKUP'||parsed.version!==1||!Array.isArray(parsed.bank)||!Array.isArray(parsed.notes)){alert('Yedek biçimi tanınmadı. Yalnızca HGSS tam yedek dosyaları kullanılabilir.');return}
   const validIdList=items=>items.every(x=>x&&((typeof x.id==='string'&&x.id.trim())||(typeof x.id==='number'&&Number.isFinite(x.id))))&&new Set(items.map(x=>String(x.id))).size===items.length;
   const validBank=parsed.bank.length>0&&validIdList(parsed.bank)&&parsed.bank.every(q=>q&&typeof q.question==='string'&&q.question.trim()&&Array.isArray(q.options)&&q.options.length>=2&&q.options.length<=10&&q.options.every(o=>o&&typeof o.key==='string'&&o.key.trim()&&typeof o.text==='string'&&o.text.trim())&&new Set(q.options.map(o=>o.key)).size===q.options.length&&q.options.some(o=>o.key===q.answer));
   const validNotes=parsed.notes.length>0&&validIdList(parsed.notes)&&parsed.notes.every(n=>n&&typeof n.question==='string'&&n.question.trim()&&typeof n.answer==='string'&&n.answer.trim());
   if(!validBank||!validNotes){alert('Yedek dosyasındaki veriler doğrulanamadı. Mevcut içerik korunmuştur; dosyada eksik veya hatalı kayıt olabilir.');return}
   if(!confirm('Yedek doğrulandı.\n\nSoru: '+parsed.bank.length+'\nSınav notu: '+parsed.notes.length+'\n\nMevcut iki havuz bu yedekteki verilerle değiştirilecek ve GitHub’a kaydedilecek. Devam edilsin mi?'))return;
   const oldBank=JSON.parse(JSON.stringify(bank)),oldNotes=JSON.parse(JSON.stringify(examNotesData));
   bank.splice(0,bank.length,...JSON.parse(JSON.stringify(parsed.bank)));
   examNotesData.splice(0,examNotesData.length,...JSON.parse(JSON.stringify(parsed.notes)));
   try{
    await saveContentOverrides();
    adminHistoryLog('restore','bank',{id:'yedek',question:'Tam yedekten geri yükleme'},'Soru: '+bank.length+' · Not: '+examNotesData.length);
    alert('Yedek başarıyla geri yüklendi ve GitHub’a kaydedildi. Tüm kullanıcılar güncel verileri alacak.');
    adminNavigate('home','list',null);
   }catch(error){
    bank.splice(0,bank.length,...oldBank);examNotesData.splice(0,examNotesData.length,...oldNotes);
    alert('Geri yükleme GitHub’a kaydedilemedi. Önceki içerik geri yüklendi. '+error.message);
   }
  };
 }
 app.querySelectorAll('[data-reset]').forEach(btn=>btn.onclick=async()=>{const tab=btn.dataset.reset,label='soru havuzunu',target=bank,before=JSON.parse(JSON.stringify(target));if(!confirm('Tüm '+label+' varsayılan ilk hâline döndürülecek. Devam edilsin mi?'))return;resetContentOverrides();try{await saveContentOverrides();adminHistoryLog('reset',tab,{id:'—',question:''},label);adminNavigate('home','list',null)}catch(e){target.splice(0,target.length,...before);alert('GitHub kaydı başarısız; sıfırlama geri alındı. '+e.message)}});
}
function badgeDefinitions(){let answered=doneCount(),topics=topicMapData(),mastered=topics.filter(g=>g.attempts>=5&&g.rate>=80).length;return [{icon:'✈',name:'İlk Adım',desc:'İlk 5 sorunu cevapla',ok:answered>=5},{icon:'◈',name:'25 Soru',desc:'25 farklı soruyu cevapla',ok:answered>=25},{icon:'◆',name:'100 Soru',desc:'100 farklı soruyu cevapla',ok:answered>=100},{icon:'★',name:'250 Soru',desc:'250 farklı soruyu cevapla',ok:answered>=250},{icon:'◎',name:'Güçlü Başlangıç',desc:'En az 5 soru yanıtla ve güçlü başarıya ulaş',ok:answered>=5&&mastered>=1}]}
function chooseQuestionCount(){
 const options=[20,30,40,50];
 const available=bank.length;
 const m=showModal('<div class="ag-modal-icon">?</div><h3>Kaç soru çözmek istersin?</h3><p>Çalışma uzunluğunu seç. Sorular soru havuzundan rastgele belirlenir.</p><div class="question-count-grid">'+options.map(n=>'<button type="button" class="question-count-option" data-question-count="'+n+'" '+(n>available?'disabled':'')+'><strong>'+n+'</strong><span>Soru</span>'+(n>available?'<small>Havuzda yeterli soru yok</small>':'')+'</button>').join('')+'</div><button type="button" class="question-count-all" data-question-count="all"><span class="question-count-all-label"><span class="question-count-all-icon" aria-hidden="true">▤</span>Tüm Soruları Çöz</span><span class="question-count-all-count">('+available+')</span></button><button type="button" class="btn btn-secondary btn-block" id="cancelQuestionCount" style="margin-top:10px">Vazgeç</button>');
 m.querySelectorAll('[data-question-count]').forEach(btn=>btn.addEventListener('click',()=>{if(btn.disabled)return;let ids=bank.map(q=>q.id);const amount=btn.dataset.questionCount==='all'?ids.length:Number(btn.dataset.questionCount);start('learn',ids.slice(0,amount));m.remove()}));
 m.querySelector('#cancelQuestionCount').onclick=()=>m.remove();
}
function start(mode='learn',ids=bank.map(q=>q.id)){
 const selectedIds=new Set(ids.map(id=>String(id)));
 const ordered=bank.map(q=>q.id).filter(id=>selectedIds.has(String(id)));
 state.mode='learn';state.list=ordered;state.index=0;state.selected=null;state.checked=false;state.runAnswers={};state.runTimes={};state.questionStartedAt=Date.now();state.started=true;state.optionSeed=Math.floor(Math.random()*2147483646)+1;state.visited={[String(ordered[0])]:true};state.navPage=0;state.page='practice';persist();render();
}
function home(){
 let resumeSession=null;
 try{
  const stored=JSON.parse(localStorage.getItem('hg-progress')||'{}');
  const candidate=stored.session;
  if(candidate&&candidate.mode==='learn'&&Array.isArray(candidate.list)&&candidate.list.length){
   const validList=candidate.list.filter(id=>bank.some(q=>String(q.id)===String(id)));
   if(validList.length){
    resumeSession={...candidate,list:validList,index:Math.min(Math.max(0,Number(candidate.index)||0),validList.length-1)};
    savedSession=resumeSession;
   }
  }
 }catch{}
 const hasResume=!!resumeSession;
 app.innerHTML='<section class="learning-launch-card home-learning-launch-card"><div class="learning-launch-copy"><span class="learning-mode-label"><i></i> HGSS / HG-722</span><h2>Soru havuzunu<br><em>keşfet.</em></h2><p>Konu bazlı sorularla çalış, cevaplarını değerlendir ve gelişimini takip et.</p><div class="home-action-stack">'+(hasResume?'<button class="btn btn-primary btn-block home-resume-btn" id="resumeHome">↗ Kaldığın yerden devam et</button>':'')+'<button class="btn btn-secondary btn-block home-new-btn" id="newHome">＋ Yeni çalışma başlat</button></div></div> <div class="learning-launch-art" aria-hidden="true">   <svg viewBox="0 0 190 172" role="img">    <defs><linearGradient id="learnShield" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#70e5d0"/><stop offset="1" stop-color="#319fc1"/></linearGradient><linearGradient id="learnPaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7ffff"/><stop offset="1" stop-color="#dceef0"/></linearGradient></defs>    <circle cx="105" cy="83" r="69" fill="#6ce3d2" opacity=".07"/><circle cx="105" cy="83" r="55" fill="none" stroke="#7de4d5" stroke-dasharray="3 7" opacity=".3"/>    <g transform="translate(39 20) rotate(-7 53 65)"><rect x="7" y="5" width="102" height="133" rx="13" fill="#071827" stroke="#5fc9c6" stroke-width="2"/><rect x="16" y="14" width="84" height="115" rx="8" fill="url(#learnPaper)"/><rect x="42" y="9" width="32" height="5" rx="2.5" fill="#7ed9d0"/>     <rect x="27" y="29" width="61" height="8" rx="3" fill="#b8d7dc"/><path d="m28 53 5 5 9-11m9 7h33M28 77l5 5 9-11m9 7h33M28 101l5 5 9-11m9 7h25" fill="none" stroke="#258f91" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>    </g>    <g transform="translate(108 86)"><circle cx="28" cy="28" r="29" fill="#102f43" stroke="#65d8ca" stroke-width="2"/><path d="M28 7 45 14v13c0 13-8 22-17 27-9-5-17-14-17-27V14z" fill="url(#learnShield)"/><path d="m19 28 6 6 13-14" fill="none" stroke="#0e3442" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>    <path d="m14 47 20-7-8 9 16 4-2 4-17-3-6 8-3-1 3-10-6-2z" fill="#9ce9df" opacity=".8"/>    <circle cx="157" cy="25" r="4" fill="#7be1d2"/><circle cx="24" cy="132" r="3" fill="#7be1d2" opacity=".7"/>   </svg>   <span class="learning-art-caption">HG-722 <i>•</i> ÖĞREN VE GELİŞ</span>  </div>  <span class="learning-card-corner" aria-hidden="true">✦</span></section><button type="button" class="learning-launch-card home-lessons-launch-card" id="homeLessons" aria-label="Ders Notları sayfasını aç"><div class="learning-launch-copy"><span class="learning-mode-label"><i></i> HGSS / EĞİTİM</span><h2>Ders <em>notları.</em></h2><p>Eğitimde görülen konuları, önemli bilgileri ve çalışma notlarını incele.</p><span class="home-lessons-link">Ders notlarına göz at</span></div><div class="learning-launch-art" aria-hidden="true"><svg viewBox="0 0 190 160" role="img"><defs><linearGradient id="lessonBook" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ce9d9"/><stop offset="1" stop-color="#3ba9b8"/></linearGradient></defs><circle cx="98" cy="78" r="65" fill="#6ce3d2" opacity=".08"/><circle cx="98" cy="78" r="52" fill="none" stroke="#7de4d5" stroke-dasharray="3 7" opacity=".35"/><g transform="translate(34 24) rotate(-5 62 55)"><path d="M10 15Q39 4 65 20Q91 4 120 15V111Q91 101 65 117Q39 101 10 111Z" fill="#0b2435" stroke="#73dfd0" stroke-width="2.5"/><path d="M65 20V117" stroke="#73dfd0" stroke-width="2"/><path d="M20 32Q42 26 55 35M20 48Q42 42 55 51M20 64Q42 58 55 67M75 35Q94 26 110 32M75 51Q94 42 110 48M75 67Q94 58 110 64" fill="none" stroke="url(#lessonBook)" stroke-width="4" stroke-linecap="round"/><path d="M20 82Q42 76 55 85M75 85Q94 76 110 82" fill="none" stroke="#8ce9d9" stroke-width="3" stroke-linecap="round" opacity=".7"/></g><path d="m145 20 5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z" fill="#8ce9d9" opacity=".8"/></svg><span class="learning-art-caption">ÖĞREN · PEKİŞTİR · GELİŞ</span></div><span class="learning-card-corner" aria-hidden="true">✦</span></button><button type="button" class="learning-launch-card home-practical-launch-card" id="homePractical" aria-label="Pratik Bilgiler sayfasını aç"><div class="learning-launch-copy"><span class="learning-mode-label"><i></i> HGSS / BİLGİ MERKEZİ</span><h2>Pratik <em>bilgiler.</em></h2><p>MSHGP ekleri, ilgili mevzuatlar, güvenlik alarm durumları ve havacılık kısaltmalarını keşfet.</p><span class="home-practical-link">Pratik bilgilere göz at</span></div><div class="learning-launch-art" aria-hidden="true"><svg viewBox="0 0 190 160" role="img"><defs><linearGradient id="practicalShield" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9bd8ff"/><stop offset="1" stop-color="#438fca"/></linearGradient></defs><circle cx="98" cy="78" r="65" fill="#75bce9" opacity=".09"/><circle cx="98" cy="78" r="52" fill="none" stroke="#8bc9f0" stroke-dasharray="3 7" opacity=".42"/><g transform="translate(35 20) rotate(-5 58 60)"><rect x="12" y="8" width="100" height="126" rx="13" fill="#0b263a" stroke="#8bc9f0" stroke-width="2.5"/><rect x="23" y="20" width="78" height="101" rx="7" fill="#f3f9ff"/><path d="M37 42h49M37 58h49M37 74h34" stroke="#9ab7ce" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="92" r="7" fill="#3b9c85"/><path d="m39 92 2 2 4-5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M56 92h28" stroke="#9ab7ce" stroke-width="4" stroke-linecap="round"/></g><path d="M139 23 151 28 163 23 161 37 169 47 155 50 148 62 141 50 127 47 135 37Z" fill="url(#practicalShield)" opacity=".95"/><circle cx="25" cy="124" r="4" fill="#8bc9f0"/><circle cx="157" cy="116" r="3" fill="#8bc9f0"/></svg><span class="learning-art-caption">BİLGİ · MEVZUAT · GÜVENLİK</span></div><span class="learning-card-corner" aria-hidden="true">✦</span></button><section class="panel exam-info-card" role="note" aria-label="Önemli bilgilendirme"><span class="exam-info-glow" aria-hidden="true"></span><div class="exam-info-copy"><div class="exam-info-kicker">BİLGİLENDİRME</div><p>Sorular; eğitim sürecinde işlenen konular ve daha önce sınava giren kişilerin hatırlayarak paylaştığı sorular esas alınarak hazırlanmıştır.</p><strong class="exam-info-warning">Gerçek sınavda farklı sorularla karşılaşabilirsiniz.</strong></div></section><section class="panel how-to-card" aria-label="Nasıl ilerleyeceksin?"><div class="how-to-kicker">ÇALIŞMA REHBERİ</div><h3>Nasıl ilerleyeceksin?</h3><p class="how-to-description">Soruları çöz, her yanıtın ardından açıklamaları incele. Daha sonra gözatmak istediğiniz sorular için <span class="how-to-action-word">“Soruyu işaretle”</span> butonuna tıklayabilirsiniz.</p><p class="how-to-reminder"><span class="how-to-reminder-mark" aria-hidden="true">✓</span><strong>Zorlandığın sorular otomatik olarak tekrar kartlarına eklenir.</strong></p><button class="btn btn-secondary btn-block" id="homeTopics">Konulara göz at</button></section>';
 $('#newHome').onclick=()=>chooseQuestionCount();
 $('#homeTopics').onclick=()=>go('training');
 $('#homeLessons').onclick=()=>go('lessons');
 $('#homePractical').onclick=()=>{practicalView='home';practicalSearchTerm='';go('practical')};
 if(hasResume)$('#resumeHome').onclick=()=>{
  const session=resumeSession;
   Object.assign(state,{page:'practice',mode:'learn',list:[...session.list],index:session.index,selected:session.selected??null,checked:!!session.checked,runAnswers:session.runAnswers||{},runTimes:session.runTimes||{},questionStartedAt:session.questionStartedAt||Date.now(),optionSeed:session.optionSeed||1,started:true});
  render();
 };
}
function stats(){
 const total=bank.length,studied=uniqueAttemptedCount(),correct=uniqueCorrectCount(),unanswered=Math.max(0,total-studied);
 const totalCorrect=Object.values(state.topicStats||{}).reduce((sum,v)=>sum+(Number(v.correct)||0),0);
 const totalWrong=Object.values(state.topicStats||{}).reduce((sum,v)=>sum+(Number(v.wrong)||0),0);
 const totalAnswers=totalCorrect+totalWrong,answerAccuracy=totalAnswers?Math.round(totalCorrect/totalAnswers*100):0;
 const wrongQuestions=bank.filter(q=>(Number(state.topicStats[String(q.id)]?.wrong)||0)>0||(Number(state.mistakes?.[q.id])||0)>0).length;
 const poolRate=total?Math.round(correct/total*100):0,coverage=total?Math.round(studied/total*100):0;
 app.innerHTML=`<div class="eyebrow">KİŞİSEL GELİŞİM TAKİBİ</div><h1 class="page-title">İstatistiklerim</h1>
 <p class="muted stats-intro">Soru havuzundaki ilerlemeni, doğru ve yanlış cevaplarını tek ekrandan takip et.</p>
 <section class="stats-overview-card">
  <div class="stats-overview-heading"><div><span class="stats-section-kicker">GENEL İLERLEMEN</span><h2>Çalışma özeti</h2></div><span class="stats-overview-icon" aria-hidden="true">▥</span></div>
  <div class="stats-grid progress-stats-grid stats-overview-grid">
   <div class="stat"><div class="stat-value-row"><span class="progress-stat-icon" aria-hidden="true">▦</span><strong>${total}</strong></div><span>HAVUZDAKİ SORU</span></div>
   <div class="stat"><div class="stat-value-row"><span class="progress-stat-icon" aria-hidden="true">▤</span><strong>${studied}</strong></div><span>ÇÖZÜLEN FARKLI SORU</span></div>
   <div class="stat"><div class="stat-value-row"><span class="progress-stat-icon" aria-hidden="true">✓</span><strong>${correct}</strong></div><span>DOĞRU YANITLANAN SORU</span></div>
   <div class="stat"><div class="stat-value-row"><span class="progress-stat-icon" aria-hidden="true">↗</span><strong>${wrongQuestions}</strong></div><span>YANLIŞ YANITLANAN SORU</span></div>
   <div class="stat"><div class="stat-value-row"><span class="progress-stat-icon" aria-hidden="true">○</span><strong>${unanswered}</strong></div><span>HENÜZ ÇÖZÜLMEYEN</span></div>
   <div class="stat stat-success"><div class="stat-value-row"><span class="progress-stat-icon" aria-hidden="true">％</span><strong>${poolRate}%</strong></div><span>GENEL HAVUZ BAŞARISI</span></div>
  </div>
  <div class="stats-progress-block"><div class="stats-progress-meta"><b>Çalışma kapsamı</b><strong>${coverage}%</strong></div><div class="stats-progress-track"><i style="width:${coverage}%"></i></div><p>Havuzdaki ${total} sorunun ${studied} farklı tanesini en az bir kez yanıtladın.</p></div>
 </section>
 <section class="stats-detail-card">
  <div class="stats-detail-head"><div><span class="stats-section-kicker">CEVAP PERFORMANSI</span><h2>Yanıt doğruluğu</h2></div><strong>${answerAccuracy}%</strong></div>
  <div class="stats-progress-track accuracy"><i style="width:${answerAccuracy}%"></i></div>
  <div class="stats-answer-breakdown"><span><i class="is-correct"></i>${totalCorrect} doğru yanıt</span><span><i class="is-wrong"></i>${totalWrong} yanlış yanıt</span><span>${totalAnswers} toplam yanıt</span></div>
  <p>Bu oran, tekrar denemelerin dâhil olmak üzere verdiğin tüm yanıtlar üzerinden hesaplanır. Genel havuz başarısı ise doğru yanıtladığın farklı soru sayısını toplam soru sayısına böler.</p>
 </section>
 <section class="panel pool-rate-note"><b>İstatistikler nasıl hesaplanır?</b><p class="muted small">Bir soruyu birden fazla kez çözmen, çözülen farklı soru sayısını artırmaz. Doğru yanıtlanan soru sayısı, en az bir denemede doğru cevap verdiğin farklı soruları gösterir. İlerleme kayıtların bu cihazdaki mevcut çalışma verilerinden alınır.</p></section>`;
}
function review(){
 const cards=dueReviewCards();
 if(!cards.length){
  state.reviewIndex=0;state.reviewFlipped=false;
  app.innerHTML=`<div class="eyebrow">TEKRAR / PEKİŞTİRME</div><h1 class="page-title">Tekrar kartları</h1><p class="muted">Yanlış yaptığın veya tekrar etmen gereken sorular burada.</p><section class="panel review-empty"><div class="review-empty-mark">✧</div><h2>Şimdilik kartın yok</h2><p class="muted">Soru çözdükçe tekrar etmen gereken kartlar burada birikecek.</p></section>`;
  return;
 }
 state.reviewIndex=Math.min(Math.max(0,state.reviewIndex),cards.length-1);
 const card=cards[state.reviewIndex],number=state.reviewIndex+1;
 const reviewedCount=cards.filter(item=>!!item.lastReviewed).length;
 const answer=card.answerText||card.answer||'Cevap bilgisi bulunamadı.';
 const note=String(card.explanation||'').trim();
 app.innerHTML=`<div class="eyebrow">TEKRAR / PEKİŞTİRME</div><h1 class="page-title">Tekrar kartları</h1><p class="muted">Kartın ön yüzündeki soruyu düşün. Cevabı görmek için karta dokun.</p>
 <section class="review-deck">
  <div class="review-deck-top"><span class="review-total-label">TOPLAM KART</span><strong>${cards.length} <small>KART</small></strong></div>
  <div class="review-progress-track"><i style="width:${number/cards.length*100}%"></i></div>
  <div class="review-counter"><span>TEKRAR SORUSU</span><b>${number} <i>/</i> ${cards.length}</b></div>
  <div class="review-status-row"><span class="review-status-pill ${card.lastReviewed?'is-reviewed':'is-pending'}" id="reviewCardStatus">${card.lastReviewed?'✓ Daha önce incelendi':'○ Henüz incelenmedi'}</span><span class="review-status-count" id="reviewStatusCount">${reviewedCount} / ${cards.length} incelendi</span></div>
  <button type="button" class="review-flashcard ${state.reviewFlipped?'is-flipped':''}" id="reviewFlipCard" aria-label="${state.reviewFlipped?'Soruyu görmek için':'Cevabı görmek için'} karta dokun">
   <span class="review-card-inner">
    <span class="review-card-face review-card-front">
     <span class="review-face-kicker"><span class="review-face-dot"></span> SORU</span>
     <span class="review-question">${highlightQuestion(card.question||'Soru bilgisi bulunamadı.')}</span>
     <span class="review-tap-hint">↻ <span>Cevabı görmek için dokun</span></span>
    </span>
    <span class="review-card-face review-card-back">
     <span class="review-face-kicker"><span class="review-face-dot"></span> DOĞRU CEVAP</span>
     <span class="review-answer-text">${highlightText(answer)}</span>
     ${note?'<span class="review-note"><b>BİLGİ NOTU</b><span>'+highlightText(note)+'</span></span>':'<span class="review-no-note">Bu soru için ek bilgi notu bulunmuyor.</span>'}
     <span class="review-tap-hint">↻ <span>Soruyu görmek için dokun</span></span>
    </span>
   </span>
  </button>
  <div class="review-card-remove-row"><button type="button" class="btn btn-secondary" id="reviewRemove">✕ Kartı kaldır</button><span>Yalnızca tekrar listesinden kaldırılır.</span></div>\n  <div class="review-navigation"><button type="button" class="btn btn-secondary" id="reviewPrev" ${number===1?'disabled':''}>← Önceki</button><span>${number} / ${cards.length}</span><button type="button" class="btn btn-primary" id="reviewNext" ${number===cards.length?'disabled':''}>Sonraki →</button></div>
 </section>`;
 $('#reviewFlipCard').onclick=()=>{
  state.reviewFlipped=!state.reviewFlipped;
  if(state.reviewFlipped){
   const stored=state.reviewCards[String(card.id)];
   if(stored){stored.lastReviewed=Date.now();persist()}
   const status=$('#reviewCardStatus'),count=$('#reviewStatusCount');
   if(status){status.textContent='✓ İncelendi';status.classList.remove('is-pending');status.classList.add('is-reviewed')}
   if(count)count.textContent=(reviewedCount+(card.lastReviewed?0:1))+' / '+cards.length+' incelendi';
  }
  $('#reviewFlipCard').classList.toggle('is-flipped',state.reviewFlipped);
  $('#reviewFlipCard').setAttribute('aria-label',state.reviewFlipped?'Soruyu görmek için karta dokun':'Cevabı görmek için karta dokun')
 };
 $('#reviewRemove').onclick=()=>{if(!confirm('Bu kartı tekrar listesinden kaldırmak istiyor musun? Soru havuzu ve performans kayıtların korunur.'))return;state.reviewDismissed[String(card.id)]=true;persist();state.reviewFlipped=false;review()};
 $('#reviewPrev').onclick=()=>{if(state.reviewIndex>0){state.reviewIndex--;state.reviewFlipped=false;review()}};
 $('#reviewNext').onclick=()=>{if(state.reviewIndex<cards.length-1){state.reviewIndex++;state.reviewFlipped=false;review()}};
}
function markedQuestionsPage(){
 const allIds=Object.keys(state.markedPool||{}).filter(id=>state.markedPool[id]);
 const items=allIds.map(id=>bank.find(q=>String(q.id)===String(id))).filter(Boolean);
 if(state.markedIndex===undefined)state.markedIndex=0;
 state.markedIndex=Math.min(Math.max(0,state.markedIndex),Math.max(0,items.length-1));
 const n=state.markedIndex+1,q=items[state.markedIndex];
 app.innerHTML=`<section class="marked-info-card" role="note" aria-label="Bilgilendirme"><span class="marked-info-icon" aria-hidden="true">i</span><div><b>BİLGİLENDİRME</b><p>Kaydettiğin soruları tek tek incele. Kartı çevirerek seçenekleri ve bilgi notunu gör.</p></div></section>
 ${q?`<section class="review-deck marked-deck">
  <div class="review-deck-top"><span class="review-total-label">İŞARETLİ SORU</span><strong>${items.length} <small>SORU</small></strong></div>
  <div class="review-progress-track"><i style="width:${n/items.length*100}%"></i></div>
  <div class="review-counter"><span>İŞARETLİ SORU</span><b>${n} <i>/</i> ${items.length}</b></div>
  <button type="button" class="review-flashcard ${state.markedFlipped?'is-flipped':''}" id="markedFlipCard" aria-label="${state.markedFlipped?'Soruyu görmek için':'Seçenekleri görmek için'} karta dokun">
   <span class="review-card-inner">
    <span class="review-card-face review-card-front">
     <span class="review-face-kicker"><span class="review-face-dot"></span> SORU</span>
     <span class="review-question">${highlightQuestion(q.question)}</span>
     <span class="review-tap-hint">↻ <span>Seçenekleri görmek için dokun</span></span>
    </span>
    <span class="review-card-face review-card-back">
     <span class="review-face-kicker"><span class="review-face-dot"></span> CEVAP ŞIKLARI</span>
     <span class="marked-options">${q.options.map(o=>'<span class="marked-option '+(o.key===q.answer?'is-correct':'')+'"><b>'+esc(o.key)+'</b><span>'+highlightText(o.text)+'</span>'+(o.key===q.answer?'<i>DOĞRU CEVAP</i>':'')+'</span>').join('')}</span>
     ${q.explanation?'<span class="review-note"><b>BİLGİ NOTU</b><span>'+highlightText(q.explanation)+'</span></span>':''}
     <span class="review-tap-hint">↻ <span>Soruyu görmek için dokun</span></span>
    </span>
   </span>
  </button>
  <div class="marked-card-actions"><button type="button" class="btn btn-secondary" id="markedRemove">☆ İşareti kaldır</button></div>
  <div class="review-navigation"><button type="button" class="btn btn-secondary" id="markedPrev" ${n===1?'disabled':''}>← Önceki</button><span>${n} / ${items.length}</span><button type="button" class="btn btn-primary" id="markedNext" ${n===items.length?'disabled':''}>Sonraki →</button></div>
 </section>`:'<section class="panel marked-empty"><div class="review-empty-mark">☆</div><h2>Henüz işaretlenmiş soru yok</h2><p class="muted">Soru çözerken işaretlediğin sorular burada saklanır.</p></section>'}
 `;
 if(!q)return;
 $('#markedFlipCard').onclick=()=>{state.markedFlipped=!state.markedFlipped;$('#markedFlipCard').classList.toggle('is-flipped',state.markedFlipped);$('#markedFlipCard').setAttribute('aria-label',state.markedFlipped?'Soruyu görmek için karta dokun':'Seçenekleri görmek için karta dokun')};
 $('#markedPrev').onclick=()=>{if(state.markedIndex>0){state.markedIndex--;state.markedFlipped=false;markedQuestionsPage()}};
 $('#markedNext').onclick=()=>{if(state.markedIndex<items.length-1){state.markedIndex++;state.markedFlipped=false;markedQuestionsPage()}};
 $('#markedRemove').onclick=()=>{delete state.markedPool[String(q.id)];persist();state.markedFlipped=false;markedQuestionsPage()};
}
function training(){
 let missed=mistakeIds(),cards=reviewCardList(),dueCards=dueReviewCards();
 app.innerHTML=`<div class="eyebrow">SORU ÇÖZME ALANI</div><h1 class="page-title">Soru çözme merkezi</h1><div class="panel repeat-panel"><div class="repeat-head"><div><b>Yanlışlarını pekiştir</b><p class="muted small">Daha önce yanlış yaptığın sorular burada birikir. Her birini art arda iki kez doğru cevapladığında tekrar listesinden çıkar.</p></div><strong>${missed.length}</strong></div><button class="btn btn-primary btn-block" id="repeatStart" ${missed.length?'':'disabled'}>Yanlışlarımı tekrar et ↗</button></div><div class="panel repeat-panel"><div class="repeat-head"><div><b>Akıllı tekrar kartları</b><p class="muted small">Yanlış cevapladığın veya uzun süre düşündüğün sorular otomatik kartlara dönüşür. Kısa tekrarlarla kalıcı öğren.</p></div><strong>${cards.length}</strong></div><p class="muted small">${dueCards.length} kart tekrar için hazır · ${cards.length-dueCards.length} kart planlı tekrar zamanını bekliyor</p><button class="btn btn-primary btn-block" id="openSmartReview" ${cards.length?'':'disabled'}>Tekrar kartlarını aç ↗</button></div>`;
 $('#repeatStart').onclick=()=>{let ids=mistakeIds();if(ids.length)start('learn',ids);else training()};
 $('#openSmartReview').onclick=()=>go('review');
}function practice(){
 if(!state.list.length){app.innerHTML='<div class="empty">Bu bölümde soru bulunamadı.</div>';return}
 const q=current(),n=state.index+1,total=state.list.length,chosen=state.selected,pct=Math.round(n/total*100);state.visited=state.visited||{};state.visited[String(q.id)]=true;const navPages=Math.ceil(total/30),navPage=Math.min(Math.max(0,Number(state.navPage)||0),Math.max(0,navPages-1)),navStart=navPage*30,navEnd=Math.min(total,navStart+30),unanswered=state.list.filter(id=>!state.runAnswers[String(id)]&&!state.runAnswers[id]).length;
 const shuffledOptions=displayOptions(q),markedCount=Object.keys(state.markedPool).filter(id=>state.markedPool[id]).length;
 const liveCorrect=state.list.filter(id=>state.runAnswers[String(id)]?.correct||state.runAnswers[id]?.correct).length,liveWrong=state.list.filter(id=>{const answer=state.runAnswers[String(id)]??state.runAnswers[id];return !!answer&&!answer.correct}).length,liveScore=total?liveCorrect/total*100:0;
 app.innerHTML=`<div class="session-progress-layout"><section class="session-progress-card"><div class="session-compact-layout"><div class="session-solved-panel"><div class="session-progress-track" role="progressbar" aria-label="Çözülen soru oranı" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${total-unanswered}"><i style="width:${(total-unanswered)/total*100}%"></i></div><div class="session-progress-underbar"><span class="session-progress-heading">SORU İLERLEMESİ</span><strong>${total-unanswered} / ${total}</strong></div><div class="session-answer-counts"><span class="session-wrong-count">Yanlış Cevap : ${liveWrong}</span><span class="session-correct-count">Doğru Cevap : ${liveCorrect}</span></div></div><div class="session-score-column"><div class="session-score-gauge ${liveScore>=70?'is-success':'is-fail'}" style="--score-angle:${liveScore*3.6}deg" role="img" aria-label="Anlık başarı puanı ${Math.round(liveScore)} puan"><div><strong>${Math.round(liveScore)}</strong><span>PUAN</span></div></div><span class="session-score-status ${liveScore>=70?'is-success':'is-fail'}">${liveScore>=80?'BAŞARILI / ÇOK İYİ':liveScore>=70?'BAŞARILI':'GELİŞTİRİLMELİ'}</span></div></div></section><div class="session-progress-actions"><button type="button" class="session-action-btn report" id="reportQuestion" ${reportAlreadySent(q)?'disabled aria-label="Bu soru için daha önce bildirim gönderildi"':''}><span class="session-action-icon">⚑</span><span>${reportAlreadySent(q)?'Bildirildi':'Hatalı Soru Bildir'}</span></button><button type="button" class="session-action-btn mark ${state.markedPool[q.id]?'is-marked':''}" id="markQuestion" aria-pressed="${!!state.markedPool[q.id]}"><span class="session-action-icon">${state.markedPool[q.id]?'★':'☆'}</span><span>${state.markedPool[q.id]?'İşareti Kaldır':'Soruyu İşaretle'}</span></button></div></div>
 <section class="question-workspace">
 <div class="question-card"><span class="question-quote question-quote-open">“</span><div class="question-card-label question-card-label-current"><span class="question-card-label-kicker">ÇALIŞMA İÇERİĞİ</span><strong>${String(n).padStart(2,'0')}<small>. SORU</small></strong><span class="question-card-label-total">TOPLAM ${total} SORU</span></div><h2 class="question">${highlightQuestion(q.question)}</h2><span class="question-quote question-quote-close">”</span></div>
 
 <div class="choice-grid">${shuffledOptions.map(o=>{let cls='';if(state.checked){if(o.key===q.answer)cls='correct';else if(o.key===chosen)cls='wrong'}else if(o.key===chosen)cls='selected';return `<button type="button" class="choice ${cls}" data-choice="${o.key}" ${state.checked?'disabled':''} aria-pressed="${o.key===chosen}" ${state.checked?'aria-disabled="true"':''}><span class="letter">${o.label}</span><span class="choice-copy">${highlightText(o.text)}</span><span class="choice-state" aria-hidden="true">${state.checked&&o.key===q.answer?'✓':o.key===chosen?'●':''}</span></button>`}).join('')}</div>
 ${state.checked?`<div class="answer-feedback ${chosen===q.answer?'good':'bad'}"><span class="answer-feedback-icon">${chosen===q.answer?'✓':'!'}</span><div><b>${chosen===q.answer?'Doğru cevap':'Bu cevap doğru değil'}</b><small>${chosen===q.answer?'Tebrikler, doğru seçeneği buldun.':'Doğru seçenek yukarıda gösterildi.'}</small></div></div><div class="explanation"><b>Bilgi Notu</b><span>${highlightText(q.explanation)}</span></div>`:''}
 <div class="question-mark-meta"><span>☆ İşaretlenen sorular</span><b>${markedCount} soru</b></div>
 <div class="q-actions learning-mode-actions">${state.index>0?'<button class="btn btn-secondary" id="prev">Önceki</button>':''}${!state.checked?`<button class="btn btn-primary" id="skipNext">${n===total?'Çalışmayı tamamla':'Sonraki Soru'}</button>`: `<button class="btn btn-primary" id="next">${n===total?'Çalışmayı tamamla':'Sonraki Soru'}</button>`}</div><section class="question-navigator" aria-label="Sorular arasında gezinme"><div class="question-navigator-head"><b>Sorular</b><span>${Object.keys(state.runAnswers||{}).length} / ${total} cevaplandı · ${unanswered} boş</span></div><div class="question-navigator-grid">${state.list.slice(navStart,navEnd).map((id,offset)=>{const i=navStart+offset,answered=!!state.runAnswers[String(id)]||!!state.runAnswers[id],visited=!!state.visited[String(id)];const answer=state.runAnswers[String(id)]||state.runAnswers[id],status=answer?(answer.correct?'correct':'incorrect'):'empty';return `<button type="button" class="question-nav-number ${status} ${i===state.index?'current':''}" data-question-index="${i}" aria-label="${i+1}. soru, ${answer?(answer.correct?'doğru cevaplandı':'yanlış cevaplandı'):'boş'}" aria-current="${i===state.index?'step':'false'}">${i+1}</button>`}).join('')}</div><div class="question-navigator-pages"><button type="button" class="btn btn-secondary" id="navPagePrev" ${navPage===0?'disabled':''}>‹ Önceki 30</button><span>${navStart+1}–${navEnd} / ${total} · ${navPage+1}/${navPages}</span><button type="button" class="btn btn-secondary" id="navPageNext" ${navPage>=navPages-1?'disabled':''}>Sonraki 30 ›</button></div><div class="question-navigator-tools"><label for="questionJump">Soruya git</label><input id="questionJump" type="number" min="1" max="${total}" inputmode="numeric" placeholder="No" /><button type="button" class="btn btn-secondary" id="jumpQuestion">Git</button><button type="button" class="btn btn-secondary" id="nextUnanswered" ${unanswered?'':'disabled'}>Sonraki boş</button></div><div class="question-navigator-legend"><span><i class="correct"></i>Doğru</span><span><i class="incorrect"></i>Yanlış</span><span><i class="empty"></i>Boş / Cevaplanmadı</span></div></section></section>
 <button class="btn btn-secondary btn-block exit-session-button" id="exit">Çalışmadan çık</button>`;
 document.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>{if(state.checked)return;state.selected=b.dataset.choice;state.checked=true;save();practice()});
 function save(){if(!state.selected)return;let ok=state.selected===q.answer;if(ok)state.learningCorrectCount=(state.learningCorrectCount||0)+1;recordTopicResult(q,ok);state.runTimes[q.id]=Math.max(0,(Date.now()-state.questionStartedAt)/1000);state.runAnswers[q.id]={choice:state.selected,displayChoice:shuffledOptions.find(o=>o.key===state.selected)?.label||state.selected,correct:ok};state.answers[q.id]=state.runAnswers[q.id];recordReviewCard(q,ok,state.runTimes[q.id]);if(ok){if(state.mistakes[q.id]){state.mistakes[q.id]--;if(state.mistakes[q.id]<=0)delete state.mistakes[q.id]}}else state.mistakes[q.id]=(state.mistakes[q.id]||0)+2;persist()}
 function advance(){if(state.index===total-1){state.page='result';result()}else{state.index++;state.selected=null;state.checked=false;state.questionStartedAt=Date.now();state.visited[String(state.list[state.index])]=true;state.navPage=Math.floor(state.index/30);persist();practice()}}
 if($('#prev'))$('#prev').onclick=()=>{state.index--;const previous=state.runAnswers[state.list[state.index]];state.selected=previous?.choice||null;state.checked=!!previous;practice()};
 if($('#next'))$('#next').onclick=advance;
 if($('#skipNext'))$('#skipNext').onclick=advance;
 if($('#navPagePrev'))$('#navPagePrev').onclick=()=>{state.navPage=Math.max(0,navPage-1);persist();practice()};
 if($('#navPageNext'))$('#navPageNext').onclick=()=>{state.navPage=Math.min(navPages-1,navPage+1);persist();practice()};
 if($('#jumpQuestion'))$('#jumpQuestion').onclick=()=>{const target=Number($('#questionJump')?.value)-1;if(Number.isInteger(target)&&target>=0&&target<total){state.index=target;state.selected=state.runAnswers[String(state.list[target])]?.choice||null;state.checked=!!state.runAnswers[String(state.list[target])];state.visited[String(state.list[target])]=true;state.navPage=Math.floor(target/30);state.questionStartedAt=Date.now();persist();practice()}};
 if($('#questionJump'))$('#questionJump').onkeydown=e=>{if(e.key==='Enter')$('#jumpQuestion')?.click()};
 if($('#nextUnanswered'))$('#nextUnanswered').onclick=()=>{let target=state.list.findIndex((id,i)=>i>state.index&&!state.runAnswers[String(id)]&&!state.runAnswers[id]);if(target<0)target=state.list.findIndex(id=>!state.runAnswers[String(id)]&&!state.runAnswers[id]);if(target>=0){state.index=target;state.selected=null;state.checked=false;state.visited[String(state.list[target])]=true;state.navPage=Math.floor(target/30);state.questionStartedAt=Date.now();persist();practice()}};
 document.querySelectorAll('[data-question-index]').forEach(btn=>btn.onclick=()=>{const target=Number(btn.dataset.questionIndex);if(!Number.isInteger(target)||target<0||target>=total||target===state.index)return;state.index=target;const previous=state.runAnswers[String(state.list[target])]||state.runAnswers[state.list[target]];state.selected=previous?.choice||null;state.checked=!!previous;state.questionStartedAt=Date.now();state.visited[String(state.list[target])]=true;state.navPage=Math.floor(target/30);persist();practice()});
 if($('#markQuestion'))$('#markQuestion').onclick=()=>{if(state.markedPool[q.id])delete state.markedPool[q.id];else state.markedPool[q.id]=true;persist();practice()};
 const reportButton=$('#reportQuestion');if(reportButton&&!reportAlreadySent(q))reportButton.onclick=()=>{if(reportButton.disabled)return;reportButton.disabled=true;reportButton.querySelector('span:last-child').textContent='Açılıyor…';openQuestionReport(q,()=>{rememberQuestionReport(q);reportButton.disabled=true;reportButton.querySelector('span:last-child').textContent='Bildirildi'},()=>{reportButton.disabled=false;reportButton.querySelector('span:last-child').textContent='Hatalı Soru Bildir'})};
 $('#exit').onclick=()=>showExitConfirm();
 }
 function showModal(html){let old=document.querySelector('.ag-modal-overlay');if(old)old.remove();let wrap=document.createElement('div');wrap.className='ag-modal-overlay';wrap.innerHTML='<div class="ag-modal">'+html+'</div>';document.body.appendChild(wrap);return wrap}
function questionReportStorageKey(q){return 'hg-question-report-sent:'+String(q.id)}
function reportAlreadySent(q){try{return localStorage.getItem(questionReportStorageKey(q))==='1'}catch{return false}}
function rememberQuestionReport(q){try{localStorage.setItem(questionReportStorageKey(q),'1')}catch{}}
function openQuestionReport(q,onSuccess=()=>{},onCancel=()=>{}){
 const modal=showModal('<div class="ag-modal-icon">⚑</div><h3>Hatalı soru bildir</h3><p>Bu soruda fark ettiğin hatayı seç ve kısaca açıkla. Bildirimin yönetim paneline iletilecek.</p><form id="questionReportForm" class="report-form"><label for="questionReportReason">Hata türü</label><select id="questionReportReason" class="field" required><option value="">Bir hata türü seç</option><option>Yanlış bilgi / cevap</option><option>Soru metninde yazım hatası</option><option>Şıklar hatalı veya eksik</option><option>Birden fazla doğru cevap</option><option>Bilgi notu hatalı</option><option>Diğer</option></select><label for="questionReportDetails">Açıklama</label><textarea id="questionReportDetails" class="field" rows="4" minlength="8" maxlength="1200" required placeholder="Hatayı kısaca açıkla..."></textarea><div class="report-form-error" id="questionReportError" role="alert"></div><button class="btn btn-primary btn-block" id="questionReportSubmit" type="submit">Bildirimi gönder</button><button class="btn btn-secondary btn-block" id="questionReportCancel" type="button" style="margin-top:8px">Vazgeç</button></form>');
 const form=modal.querySelector('#questionReportForm'),submit=modal.querySelector('#questionReportSubmit'),error=modal.querySelector('#questionReportError');
 modal.querySelector('#questionReportCancel').onclick=()=>{modal.remove();onCancel()};
 form.onsubmit=async e=>{
  e.preventDefault();if(submit.disabled)return;
  const reason=modal.querySelector('#questionReportReason').value,details=modal.querySelector('#questionReportDetails').value.trim();
  if(!reason||details.length<8){error.textContent='Lütfen hata türünü seç ve en az 8 karakterlik açıklama yaz.';return}
  submit.disabled=true;submit.textContent='Gönderiliyor…';error.textContent='';
  try{
   const response=await fetch(SUPABASE_URL+'/rest/v1/question_reports',{method:'POST',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({question_id:String(q.id),question_text:String(q.question||'').slice(0,4000),reason,details}),cache:'no-store'});
   if(!response.ok){let data={};try{data=await response.json()}catch{}throw new Error(data.message||data.error||'Bildirim kaydedilemedi. HTTP '+response.status)}
   onSuccess();const dialog=modal.querySelector('.ag-modal');dialog.innerHTML='<div class="ag-modal-icon">✓</div><h3>Bildirimin alındı</h3><p>Teşekkürler. Bildirimin yönetim paneline iletildi ve incelenmek üzere kaydedildi.</p><button class="btn btn-primary btn-block" id="closeQuestionReport">Tamam</button>';
   dialog.querySelector('#closeQuestionReport').onclick=()=>modal.remove();
  }catch(err){error.textContent=err.message||'Bağlantı kurulamadı. Tekrar deneyebilirsin.';submit.disabled=false;submit.textContent='Bildirimi gönder'}
 };
}
function showExitConfirm(targetPage='home'){
 const m=showModal('<div class="ag-modal-icon">!</div><h3>Çalışmadan çıkılsın mı?</h3><p>Mevcut soru çözme oturumun kapatılacak. Kaydedilmiş ilerlemen korunur; istersen daha sonra kaldığın yerden devam edebilirsin.</p><button class="btn btn-primary btn-block" id="confirmExit">Evet, çık</button><button class="btn btn-secondary btn-block" id="cancelExit" style="margin-top:8px">Çalışmaya devam et</button>');
 m.querySelector('#confirmExit').onclick=()=>{persist(true);state.started=false;m.remove();go(targetPage)};
 m.querySelector('#cancelExit').onclick=()=>m.remove()
}
function result(){
 history.replaceState({page:'result'},'',`#result`);
 
 const total=state.list.length,correct=state.list.filter(id=>state.runAnswers[id]?.correct).length,answered=state.list.filter(id=>state.runAnswers[id]?.choice).length,wrong=state.list.filter(id=>state.runAnswers[id]?.choice&&!state.runAnswers[id]?.correct).length,blank=total-answered,rate=total?correct/total*100:0,scoreText=rate.toFixed(2),rating=rate>=80?'BAŞARILI / ÇOK İYİ':rate>=70?'BAŞARILI':'GELİŞTİRİLMELİ',ratingTone=rate>=70?'success':'developing';
 const wrongIds=state.list.filter(id=>state.runAnswers[id]?.choice&&!state.runAnswers[id]?.correct);
 state.started=false;savedSession=null;persist();
 const wrongCards=wrongIds.map(id=>{const q=bank.find(x=>x.id===id),a=state.runAnswers[id],chosen=q.options.find(o=>o.key===a?.choice),correctOption=q.options.find(o=>o.key===q.answer);return `<article class="panel review-card report-question"><div class="report-question-head"><b>Soru ${id}</b><span class="report-status wrong">Tekrar edilmeli</span></div><p>${highlightQuestion(q.question)}</p><div class="review-answer wrong-answer"><small>VERDİĞİN CEVAP</small><strong>${esc((a?.displayChoice||a?.choice)+' — '+(chosen?.text||''))}</strong></div><div class="review-answer correct-answer"><small>DOĞRU CEVAP</small><strong>${esc((displayOptions(q).find(o=>o.key===q.answer)?.label||q.answer)+' — '+(correctOption?.text||''))}</strong></div><div class="explanation"><b>Bilgi Notu</b>${highlightText(q.explanation)}</div></article>`}).join('');
 app.innerHTML=`<div class="panel result-summary"><div class="eyebrow" style="text-align:center">SORU ÇÖZME TAMAMLANDI</div><h1 style="font:800 25px Manrope;text-align:center;margin:9px 0">Çalışma özeti</h1><div class="result-ring" style="--score:${rate*3.6}deg"><div><strong>${scoreText}</strong><span>BAŞARI PUANI</span></div></div><div class="result-rating ${ratingTone}">${rating}</div><div class="stats-grid"><div class="stat"><strong>${correct}</strong><span>Doğru</span></div><div class="stat"><strong>${wrong}</strong><span>Yanlış</span></div><div class="stat"><strong>${blank}</strong><span>Boş</span></div></div><p class="muted small" style="text-align:center">${total} soruluk oturum · Her soru ${(100/total).toFixed(2)} puan değerinde.</p></div>${wrongCards?'<div class="section-head"><h2>Tekrar etmen gereken sorular</h2></div>'+wrongCards:'<div class="panel empty">Harika! Bu oturumdaki tüm cevapların doğru.</div>'}<button class="btn btn-primary btn-block" id="again">Yeniden soru çöz</button><button class="btn btn-secondary btn-block" id="home" style="margin-top:9px">Ana sayfaya dön</button>`;
 $('#again').onclick=()=>chooseQuestionCount();$('#home').onclick=()=>go('home')
}

 // Header controls: navigation menu and persistent light/dark theme.
 const navMenuBtn=document.getElementById('navMenuBtn');
 const mainNav=document.getElementById('mainNav');
 const themeBtn=document.getElementById('themeBtn');
 const brandHome=document.querySelector('.topbar .brand');
 if(brandHome)brandHome.addEventListener('click',e=>{e.preventDefault();closeNav();go('home');window.scrollTo({top:0,behavior:'smooth'})});
 const sunIcon='<svg class="theme-icon theme-icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.2M12 19.8V22M4.93 4.93l1.56 1.56m11.02 11.02 1.56 1.56M2 12h2.2m15.6 0H22M4.93 19.07l1.56-1.56M17.51 6.49l1.56-1.56"/></svg>';
 const moonIcon='<svg class="theme-icon theme-icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.7 8.7 0 1 0 20.2 15.1Z"/></svg>';
 function closeNav(){if(!mainNav||!navMenuBtn)return;mainNav.classList.remove('open');navMenuBtn.classList.remove('is-open');navMenuBtn.setAttribute('aria-expanded','false');navMenuBtn.setAttribute('aria-label','Menüyü aç')}
 if(navMenuBtn&&mainNav){
  navMenuBtn.addEventListener('click',()=>{const open=!mainNav.classList.contains('open');mainNav.classList.toggle('open',open);navMenuBtn.classList.toggle('is-open',open);navMenuBtn.setAttribute('aria-expanded',String(open));navMenuBtn.setAttribute('aria-label',open?'Menüyü kapat':'Menüyü aç')});
  mainNav.addEventListener('click',e=>{const item=e.target.closest('.nav-item[data-page]');if(!item)return;closeNav();go(item.dataset.page)});
  document.addEventListener('click',e=>{if(mainNav.classList.contains('open')&&!mainNav.contains(e.target)&&!navMenuBtn.contains(e.target))closeNav()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
 }
 function applyTheme(light){document.body.classList.toggle('light',light);if(themeBtn){themeBtn.innerHTML=light?moonIcon:sunIcon;themeBtn.setAttribute('aria-label',light?'Koyu temaya geç':'Açık temaya geç');themeBtn.title=light?'Koyu tema':'Açık tema'}}
 let savedTheme=null;try{savedTheme=localStorage.getItem('hg-theme')}catch{}
 applyTheme(savedTheme!=='dark');
 if(themeBtn)themeBtn.addEventListener('click',()=>{const light=!document.body.classList.contains('light');applyTheme(light);try{localStorage.setItem('hg-theme',light?'light':'dark')}catch{}});

// Restore the current application section from the URL after refresh; hash routing works on GitHub Pages.
const validPages=['home','stats','training','practice','result','review','marked','practical','lessons','admin'];
const initialRoute=location.hash.replace(/^#/,'');
const initialPage=initialRoute.split('/')[0];
if(validPages.includes(initialPage))state.page=initialPage;
if(state.page==='admin'){
 const adminSession=readAdminSession();
 if(adminSession&&supabaseSession?.refresh_token){adminUnlocked=true;window.__HGSS_ADMIN_ACTIVE__=true;getSupabaseAccessToken().catch(()=>{clearAdminSession();state.page='admin';showAdminLogin()});restoreAdminRoute(initialRoute.startsWith('admin/')?initialRoute:adminSession.route||'admin/home');armAdminIdleTimer()}
 else{clearAdminSession();adminUnlocked=false;restoreAdminRoute('admin/home')}
}
if(state.page==='practice'&&savedSession&&Array.isArray(savedSession.list)&&savedSession.list.length){
 const validList=savedSession.list.filter(id=>bank.some(q=>String(q.id)===String(id)));
 if(validList.length){state.list=validList;state.index=Math.min(Math.max(0,Number(savedSession.index)||0),validList.length-1);state.selected=savedSession.selected||null;state.checked=!!savedSession.checked;state.runAnswers=savedSession.runAnswers||{};state.runTimes=savedSession.runTimes||{};state.questionStartedAt=Number(savedSession.questionStartedAt)||Date.now();state.optionSeed=Number(savedSession.optionSeed)||1;state.visited=savedSession.visited||{};state.navPage=Number(savedSession.navPage)||0;state.started=true;}
 else state.page='home';
}else if(state.page==='practice'){state.page='home'}
if(!validPages.includes(location.hash.replace(/^#/,'' ).split('/')[0]))history.replaceState({page:state.page},'',`#${state.page}`);
window.addEventListener('hashchange',()=>{const route=location.hash.replace(/^#/,''),page=route.split('/')[0];if(!validPages.includes(page))return;if(state.started&&state.page==='practice'&&page!=='practice')persist(true);if(page==='admin'){const session=readAdminSession();if(!session){clearAdminSession();adminUnlocked=false;state.page='admin';showAdminLogin();return}adminUnlocked=true;window.__HGSS_ADMIN_ACTIVE__=true;restoreAdminRoute(route);armAdminIdleTimer()}else if(state.page==='admin'&&page!=='admin'){/* Keep the short-lived session so Back can return without another login. */}state.page=page;document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));render()});
window.addEventListener('pagehide',()=>{try{sessionStorage.setItem('hg-scroll-'+state.page,String(window.scrollY))}catch{}});
window.addEventListener('pageshow',()=>{try{const y=Number(sessionStorage.getItem('hg-scroll-'+state.page));if(Number.isFinite(y)&&y>0)window.scrollTo(0,y)}catch{}});
document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===state.page));
render();
})();