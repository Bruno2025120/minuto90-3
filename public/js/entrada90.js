(()=>{'use strict';
if(window.__m90EntranceLoaded)return;window.__m90EntranceLoaded=true;
// Only the public landing page; no replays during internal navigation.
if(!['/','/index.html'].includes(location.pathname))return;
try{if(document.referrer&&new URL(document.referrer).origin===location.origin&&performance.getEntriesByType('navigation')[0]?.type!=='reload')return;}catch(_){}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const previous=document.activeElement;
const el=document.createElement('div');el.id='m90Entrance';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Entrada Minuto 90+3');
el.innerHTML=`<div class="m90-grid" aria-hidden="true"></div><div class="m90-ring" aria-hidden="true"></div><svg class="m90-bolts" viewBox="0 0 1000 650" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 50 L160 130 120 175 290 225 240 270 420 300 M160 130 L220 80 275 95 M290 225 L350 165 420 175"/><path d="M1000 35 L820 120 875 175 690 220 755 265 580 300 M820 120 L755 65 690 85 M690 220 L650 155 565 145"/></svg><div class="m90-core"><img class="m90-logo" src="/img/logo-minuto90.png" alt="Minuto 90+3"><div class="m90-tag">O futebol não acaba aos 90</div><div class="m90-line" aria-hidden="true"></div><button type="button">Entrar / Saltar intro</button></div>`;
const oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';document.body.append(el);document.documentElement.classList.add('m90-intro-open'); // m90IntroFix2
const siblings=[...document.body.children].filter(x=>x!==el&&!['SCRIPT','STYLE','LINK'].includes(x.tagName));const old=siblings.map(x=>[x,x.inert]);siblings.forEach(x=>x.inert=true);
let done=false;let timer;function close(){if(done)return;done=true;clearTimeout(timer);document.removeEventListener('keydown',key);el.classList.add('m90-exit');document.documentElement.classList.remove('m90-intro-open');document.body.style.overflow=oldOverflow;old.forEach(([x,v])=>x.inert=v);if(previous&&previous!==document.body)previous.focus();setTimeout(()=>el.remove(),reduced?0:560);}
function key(e){if(e.key==='Escape'){e.preventDefault();window.__m90AnthemSingleton?.resume?.();close();}if(e.key==='Tab'){e.preventDefault();el.querySelector('button').focus();}}
el.querySelector('button').addEventListener('click',()=>{window.__m90AnthemSingleton?.resume?.();close();});document.addEventListener('keydown',key);el.querySelector('button').focus({preventScroll:true});timer=setTimeout(close,reduced?650:3400);
})();
