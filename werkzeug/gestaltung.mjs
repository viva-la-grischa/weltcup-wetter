// Gestaltung der Abschnitte, angelehnt an skiweltcup-stmoritz.ch: feine Rahmen, eckige Kästen, breite Titel, wechselnde Flächen
import { SCHRIFT } from './schrift.mjs';
export const ABSCHNITT_CSS = `
@font-face{font-family:Titel;src:url(${SCHRIFT}) format('woff2');font-weight:800;font-display:swap}
@font-face{font-family:Akira;src:url(akira.woff2) format('woff2');font-weight:800;font-display:swap}
@font-face{font-family:Akira;src:url(akira-bold.woff2) format('woff2');font-weight:700;font-display:swap}
:root{--rahmen:light-dark(#c5ceeb,#33476f);--flaeche:light-dark(#e2e7f6,#16284c);--gelb:#ffd800}
body *:not(.dot,.rs button){border-radius:0!important}
h1,h2,h3,.ue .pt th{font-family:Akira,Titel,"Arial Black",sans-serif;font-weight:800;text-transform:uppercase;letter-spacing:0;overflow-wrap:break-word}
h3,.ue .pt th{font-weight:700}.ls h3 small{white-space:nowrap}
h3 small,h3 span,.ue .pt span{font-family:"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;text-transform:none}
.kopf h1{font-weight:800;font-size:clamp(21px,6.3vw,38px);line-height:1.14}h2{font-size:clamp(20px,6.5vw,28px);line-height:1.14}h3{font-size:15px;line-height:1.35}.ue .pt th{font-size:16px}
main>section,main>section:first-child{padding-block:20px;border-top:0}
/* Abstand zu den Seitenrändern: auf dem Handy 4,5 %, am Computer 6 %, Inhalt höchstens 1088 px breit */
:root{--rand:4.5vw}.kopf .w,main>section>.w,footer .w{max-width:none;padding-inline:max(var(--rand),(100% - 1088px)/2)}
.sk{padding:30px 12px 26px}.sk .u{margin-top:10px;font-size:15px}.sb{padding:24px 12px 30px}.sb>:first-child{margin-top:0}.sb>.ue:first-child tr.pt:first-child th{padding-top:0}
/* Titelbild: Foto mit dunklem Verlauf, damit der weisse Text gut lesbar ist */
.kopf{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:space-between;min-height:560px}.kopf::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(13,26,52,.94),rgba(13,26,52,.8) 42%,rgba(13,26,52,.12) 72%,rgba(13,26,52,.42))}.kopf img{height:auto;min-height:0;object-fit:contain}.kopf .tb{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;object-position:41% 50%}
.kopf .lo{display:flex;justify-content:space-between;align-items:flex-start;width:100%;padding-block:18px 0}.kopf .lo img{width:72px}.kopf .lo .pa{display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;width:170px;height:84px;--p:6px;--u:2.1px}.kopf .lo .pa img{width:100%}.kopf .lo .pl{display:none;width:100%;justify-content:space-between;margin-bottom:auto}.kopf .lo .pl a{transition:opacity .2s}.kopf .lo .pa>a{display:block;width:100%;padding:var(--p) 0;transition:opacity .2s}.kopf .lo .pa>a+a{width:99.27%;margin-bottom:calc(0px - var(--p) - var(--u))}.kopf .lo .pa a:hover{opacity:.7}@media(min-width:760px){.kopf .lo .pa{width:362px;--p:3.5px;--u:1.3px}.kopf .lo .pl{display:flex}.kopf .lo .pa>a{width:31.2%}.kopf .lo .pa>a+a{width:30.97%}}@media(min-width:1000px){.kopf .lo .pa{width:480px;--u:1.8px}}.kopf .ti{width:100%;padding-block:150px 20px}.kopf p{color:#e3ebf6}
/* Menü: weiss mit feinen Linien */
html{scroll-padding-top:50px}#radar{scroll-margin-top:16px}@media(min-width:760px){html{scroll-padding-top:54px}}
nav{background:var(--bg);box-shadow:none;border-bottom:1px solid var(--rahmen)}nav a{color:var(--leise);font-weight:500}nav a[aria-current]{color:var(--titel);background:light-dark(#f1f4fb,#16284c);font-weight:600}nav a+a::before,nav .w>a:first-of-type::after,nav .w>a:last-of-type::after{background:var(--rahmen)!important}nav .i{height:2px;background:var(--titel)}nav a:focus-visible{outline-color:var(--titel)}
@media(hover:hover){nav a:hover{color:var(--titel);background:light-dark(#f7f9fd,#12213f)}nav a[aria-current]:hover{background:light-dark(#f1f4fb,#16284c)}}
/* Weiss mit Rahmen: Übersicht, Modelle, Wetterdienste */
#uebersicht .sk,#modelle .sk{border:1px solid var(--rahmen);border-bottom:0}#uebersicht .sb,#modelle .sb{border:1px solid var(--rahmen)}
/* Dunkelblau: Livewetter */
#livewetter{color-scheme:dark;background:#1a345c;color:#fff;--titel:#fff;--ink:#fff;--leise:#ccd7e8;--linie:rgba(255,255,255,.26);--feld:rgba(255,255,255,.09);--balken:#8fc3f5;--rosa:#ffb3d1}
#livewetter .sk{border:1px solid rgba(255,255,255,.55);border-bottom:0}#livewetter .sb{border:1px solid rgba(255,255,255,.55)}
#livewetter .lb,#livewetter .ll a,#livewetter .rp{background:#fff;color:#1a345c}#livewetter .ll a small{color:#4a5a70}#livewetter .ll a::after{border-color:#1a345c}#livewetter .rk button[aria-pressed=true]{background:#fff;color:#1a345c}#livewetter .ll a:active{background:#d6e1f0}#livewetter .rl input{accent-color:#fff}#livewetter :focus-visible{outline-color:var(--gelb)}
#livewetter .ls{border:1px solid var(--linie)}
/* Hellblaue Fläche mit weissem Kasten: Schneefall, Berechnung */
#schneefall,#berechnung{background:var(--flaeche)}#schneefall .sb,#berechnung .sb{background:var(--bg)}#schneefall .sk,#berechnung .sk{padding-inline:2px}
/* Gelber Titel: Wetterdienste */
#wetterdienste :is(.sk,.sb){border:solid var(--gelb);border-width:0 6px}#wetterdienste .sk{border-top-width:6px}#wetterdienste .sb{border-bottom-width:6px;padding-top:0}.neu-laden{background:var(--gelb)}
/* Texte als Kästchen nebeneinander */
.wort{gap:0;margin-top:36px;border:1px solid var(--rahmen);border-width:1px 0 0 1px}.wort>div{padding:18px 14px 20px;border:1px solid var(--rahmen);border-width:0 1px 1px 0}.wort p{margin-top:8px}
.sb>.fuss:last-child{margin-bottom:0}footer{border-top:1px solid rgba(255,255,255,.35)}
@media(max-width:759px){#uebersicht :is(.sk,.sb),#wetterdienste :is(.sk,.sb),#modelle :is(.sk,.sb){padding-inline:8px}#wetterdienste :is(.sk,.sb){padding-inline:6px}.gi>div:first-child h3{margin-top:0}#livewetter .sb>.ra .rb{margin-inline:-12px}}
@media(max-width:345px){.ls dl{grid-template-columns:1fr}}
@media(min-width:1080px){.ls h3{flex-direction:column;gap:2px}}
@media(hover:hover){#livewetter .lb:hover,#livewetter .ll a:hover{background:#dfe9f6}.neu-laden:not(:disabled):hover{background:#ffe34d}}
@media(min-width:760px){.kopf{min-height:540px}.kopf::before{background:linear-gradient(to right,rgba(13,26,52,.72),rgba(13,26,52,.3) 55%,transparent 80%),linear-gradient(to top,rgba(13,26,52,.55),transparent 55%,rgba(13,26,52,.35))}.kopf .tb{object-position:50% 100%}.kopf .ti{grid-template-columns:1fr;gap:16px;padding-block:130px 26px}.kopf .stand{align-items:flex-start;gap:12px}.kopf h1{font-size:44px;max-width:17em}main>section,main>section:first-child{padding-block:36px}:root{--rand:6vw}nav .w{max-width:none;padding-inline:max(var(--rand),(100% - 1088px)/2)}.gi>div:nth-child(-n+2) h3,.tabs.nurh+.tag h3{margin-top:0!important}.sk{padding:52px 32px 40px}.sk .u{font-size:17px;margin-top:12px}.sb{padding:40px 32px 48px}h2{font-size:40px}h3{font-size:19px}.ue .pt th{font-size:20px}.ls h3,.wort h3,.gi h3{font-size:16px}.wort{margin-top:56px}.wort>div{padding:24px 22px 28px}#schneefall .sk,#berechnung .sk{padding-inline:0}#wetterdienste :is(.sk,.sb){border-inline-width:10px}#wetterdienste .sk{border-top-width:10px}#wetterdienste .sb{border-bottom-width:10px;padding-top:0}}
@media(min-width:760px) and (max-height:900px){.ra{display:grid}.rs{order:1}.rb{order:2}.rg{order:3}.rn{order:4}}
@media(min-width:760px) and (max-width:1000px){.wort{grid-template-columns:1fr 1fr}}`;

// Fasst Titel und Inhalt jedes Abschnitts in eigene Kästen
export const kaesten = html => html.replace(/(<section id="[a-z]+">)(<h2>[^<]*<\/h2>(?:<p class="u">[^<]*<\/p>)?)([\s\S]*?)<\/section>/g, '$1<div class="w"><div class="sk">$2</div><div class="sb">$3</div></div></section>');
