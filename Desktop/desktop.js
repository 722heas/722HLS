(()=>{
const themeBtn=document.querySelector("[data-theme-toggle]");
if(themeBtn){const label=themeBtn.querySelector(".theme-label");const icon=themeBtn.querySelector(".theme-icon");const apply=dark=>{document.body.classList.toggle("dark",dark);if(label)label.textContent=dark?"Açık tema":"Koyu tema";if(icon)icon.textContent=dark?"☼":"◐"};themeBtn.addEventListener("click",()=>{const dark=!document.body.classList.contains("dark");apply(dark);try{localStorage.setItem("hg722-desktop-theme",dark?"dark":"light")}catch(e){}});try{apply(localStorage.getItem("hg722-desktop-theme")==="dark")}catch(e){apply(false)}}
const menus=[...document.querySelectorAll(".nav-menu")];
const closeMenus=except=>menus.forEach(menu=>{if(menu!==except){menu.classList.remove("open");menu.querySelector(".nav-menu-trigger")?.setAttribute("aria-expanded","false")}});
menus.forEach(menu=>{const trigger=menu.querySelector(".nav-menu-trigger");trigger?.addEventListener("click",event=>{event.stopPropagation();const willOpen=!menu.classList.contains("open");closeMenus(menu);menu.classList.toggle("open",willOpen);trigger.setAttribute("aria-expanded",String(willOpen))});menu.querySelectorAll(".nav-dropdown a").forEach(link=>link.addEventListener("click",()=>closeMenus()));});
document.addEventListener("click",event=>{if(!event.target.closest(".nav-menu"))closeMenus()});
document.addEventListener("keydown",event=>{if(event.key==="Escape")closeMenus()});
})();