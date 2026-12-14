// Pistenprognosen von SRF Meteo als Grafik mit Reitern (skiworldcup-stmoritz.metweb.ch/mos.html).
// Nur auf dem eigenen Server: quelle.php holt die Bilder, weil metweb.ch sein Zwischenzertifikat nicht mitschickt. claude.ai sperrt fremde Adressen.
const ORTE = [[417309208, 'Salastrains'], [417309596, 'Mast 10'], [417308596, 'Mast 17'], [417308790, 'Free Fall'], [4105211, 'Samedan'], [4105190, 'Piz Corvatsch']]; // Nummern auch in quelle.php
const bild = id => 'quelle.php?q=piste&amp;v=' + id;

export const PISTE_CSS = `
#pisten{scroll-margin-top:16px}.pg{margin-top:14px}.pg .rk{max-width:none;grid-template-columns:repeat(3,1fr)}.pg .rk button{padding:0 4px}.pb{margin-top:12px;overflow-x:auto;overscroll-behavior-x:contain;background:#fff}.pb img{display:block;width:100%;min-width:700px;height:auto;transition:opacity .15s}.pb.laedt img{opacity:.35}.pg .rn{margin-top:10px}.pg button:focus-visible,.pb:focus-visible{outline:2px solid var(--balken);outline-offset:2px}
@media(min-width:760px){.pg .rk{grid-template-columns:repeat(6,1fr)}.pg{max-width:884px;margin-top:20px}.pb img{min-width:0}.pg .wisch{display:none}}`;

export const pisteHtml = server => server ? `<h3 id="pisten">Pistenprognosen</h3><div class="pg"><div class="rk" role="group" aria-label="Ort wählen">${ORTE.map(([id, n], i) => `<button type="button" data-o="${id}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
<div class="pb" tabindex="0" role="region" aria-label="Grafik der Pistenprognose"><img src="${bild(ORTE[0][0])}" loading="lazy" width="884" height="952" alt="Pistenprognose für ${ORTE[0][1]}: Wetter, Temperatur, Feuchte, Wind, Niederschlag und Schnee für die nächsten Tage"></div>
<p class="rn" role="status"></p><p class="rn"><span class="wisch">Grafik seitlich schieben. </span>Quelle: SRF Meteo.</p></div>` : '';

// Beim Wechsel bleibt das alte Bild blass stehen, bis das neue da ist. Nach 15 Minuten wird neu geladen.
export const PISTE_JS = `const pg=document.querySelector('.pg');if(pg){const box=pg.querySelector('.pb'),im=box.querySelector('img'),st=pg.querySelector('[role=status]'),K=[...pg.querySelectorAll('button')];let wahl=K[0],zeit=Date.now(),lauf=0;
const fehlt=()=>{st.textContent='Die Grafik für '+wahl.textContent+' ist zurzeit nicht verfügbar.';box.hidden=true};
const zeigen=async()=>{const n=++lauf,b=new Image;box.classList.add('laedt');zeit=Date.now();b.src='quelle.php?q=piste&v='+wahl.dataset.o+'&t='+Math.floor(zeit/3e5);try{await b.decode();if(n!=lauf)return;im.src=b.src;im.alt=im.alt.replace(/für .*?:/,'für '+wahl.textContent+':');box.hidden=false;st.textContent=''}catch{if(n==lauf)fehlt()}if(n==lauf)box.classList.remove('laedt')};
for(const k of K)k.onclick=()=>{wahl=k;for(const x of K)x.setAttribute('aria-pressed',x==k);zeigen()};
im.onerror=()=>{if(!lauf)fehlt()};if(im.complete&&!im.naturalWidth&&im.currentSrc)fehlt();
const alt=()=>{if(!document.hidden&&Date.now()-zeit>9e5)zeigen()};document.addEventListener('visibilitychange',alt);setInterval(alt,6e4)}`;
