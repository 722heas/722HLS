(async()=>{
  const url='https://iolwuuvevuzvjzgerhwr.supabase.co/functions/v1/content-public';
  const key='sb_publishable_nMscRf98-BsZtV2DCgSLXg_4lNtrlpM';
  try{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),7000);
    let response,data;
    try{
      response=await fetch(url,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action:'load'}),cache:'no-store',signal:controller.signal});
      data=await response.json();
    }finally{clearTimeout(timeout)}
    if(response.ok&&Array.isArray(data.bank)&&data.bank.length)window.QUESTION_BANK=data.bank;
    else console.warn('Uzak soru havuzu alınamadı; yerel soru dosyası kullanılacak.');
  }catch(error){console.warn('Uzak soru havuzuna ulaşılamadı; yerel soru dosyası kullanılacak.',error)}
  const script=document.createElement('script');
  script.src='soru.js';
  script.onerror=()=>{const root=document.getElementById('desktop-question-app');if(root)root.innerHTML='<section class="q-complete"><h2>Soru havuzu açılamadı</h2><p>Önizleme dosyası yüklenemedi. Sayfayı yenileyin.</p></section>'};
  document.body.appendChild(script);
})();