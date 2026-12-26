/* PleXity 6.8 Ty: lapisan interaktif bersama. Tanpa ketergantungan, aman jika elemen halaman berubah. */
(function(){
"use strict";
if(window.__pxui)return;window.__pxui=1;
var d=document,$=function(s,r){return(r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
var isC=!!($("#bRun")&&$("#editor")&&$("#gutter"));
var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var path=location.pathname;

/* ===== pengaturan (6.9 Ty) ===== */
var KEY="plexity-ui-settings",VER="13.9 zTz";
var DEF={accent:"ungu",zoom:100,density:"nyaman",radius:"normal",bg:true,contrast:false,links:false,focus:false,motion:"otomatis",reveal:true,progress:true,fab:true,confetti:true,sound:false,haptic:false,csz:"auto",cfont:"bawaan",clh:"normal",ln:true,wrapcode:false,rt:true,clear:false,autorun:0,open:"otomatis",wide:false,anchors:true,stick:true};
var S=(function(){var o={};try{o=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){}var r={};for(var k in DEF)r[k]=(k in o&&typeof o[k]===typeof DEF[k])?o[k]:DEF[k];return r})();
function persist(){var o={};for(var k in DEF)if(S[k]!==DEF[k])o[k]=S[k];try{if(Object.keys(o).length)localStorage.setItem(KEY,JSON.stringify(o));else localStorage.removeItem(KEY)}catch(e){}}
var standalone=(window.matchMedia&&(matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches||matchMedia("(display-mode: minimal-ui)").matches))||navigator.standalone===true;
function sameWin(){return S.open==="sama"||(S.open==="otomatis"&&standalone)}
d.addEventListener("click",function(e){if(!sameWin()||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;var a=e.target.closest&&e.target.closest("a[target]");if(!a||String(a.getAttribute("target")).toLowerCase()!=="_blank")return;var u;try{u=new URL(a.href,location.href)}catch(_){return}if(u.origin!==location.origin)return;e.preventDefault();location.href=u.href},true);
var _open=window.open;window.open=function(u,t){try{if(sameWin()&&u!=null&&u!==""){var x=new URL(u,location.href);if(x.origin===location.origin&&(!t||String(t).toLowerCase()==="_blank")){location.href=x.href;return null}}}catch(_){}return _open.apply(window,arguments)};
function attr(n,v){var h=d.documentElement;if(v==null||v===false)h.removeAttribute(n);else h.setAttribute(n,v===true?"on":v)}
var CSZ_ON=function(v){return v!=="auto"};
function applySet(){var h=d.documentElement;
  attr("data-accent",S.accent==="ungu"?null:S.accent);attr("data-density",S.density==="nyaman"?null:S.density);attr("data-radius",S.radius==="normal"?null:S.radius);
  attr("data-bg",S.bg?null:"polos");attr("data-contrast",S.contrast?"tinggi":null);attr("data-links",S.links?"garis":null);attr("data-focus",S.focus?"tebal":null);
  attr("data-motion",S.motion==="mati"?"mati":null);attr("data-reveal",S.reveal?null:"off");attr("data-prog",S.progress?null:"off");attr("data-fab",S.fab?null:"off");
  attr("data-cfont",S.cfont==="bawaan"?null:S.cfont);attr("data-ln",S.ln?null:"off");attr("data-wrap",S.wrapcode?"on":null);attr("data-rt",S.rt?null:"off");
  attr("data-wide",S.wide?"on":null);attr("data-anchors",S.anchors?null:"off");attr("data-stick",S.stick?null:"on-static");
  if(isC)h.setAttribute("data-app","compiler");
  if(S.zoom!==100)h.style.setProperty("--px-zoom",String(S.zoom/100));else h.style.removeProperty("--px-zoom");
  if(CSZ_ON(S.csz)){attr("data-csz","on");h.style.setProperty("--px-csz",S.csz+"px")}else{attr("data-csz",null);h.style.removeProperty("--px-csz")}
  var lh={rapat:"1.4",normal:null,longgar:"1.85"}[S.clh];
  if(lh){attr("data-lh","on");h.style.setProperty("--px-lh",lh);if(isC)h.style.setProperty("--lh",lh)}else{attr("data-lh",null);h.style.removeProperty("--px-lh");if(isC)h.style.removeProperty("--lh")}
}
applySet();
function themeGet(){var v=null;try{v=localStorage.getItem("plexity-theme")}catch(e){}return v==="dark"||v==="light"?v:"auto"}
function themeSet(v){try{if(v==="auto")localStorage.removeItem("plexity-theme");else localStorage.setItem("plexity-theme",v)}catch(e){}var t=v==="auto"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):v;d.documentElement.setAttribute("data-theme",t)}
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){if(!isC&&themeGet()==="auto")themeSet("auto")})}catch(e){}
function beep(f,ms){try{var A=window.AudioContext||window.webkitAudioContext;if(!A)return;var c=new A(),o=c.createOscillator(),g=c.createGain();o.frequency.value=f;o.type="sine";g.gain.value=.06;o.connect(g);g.connect(c.destination);o.start();setTimeout(function(){o.stop();c.close()},ms)}catch(e){}}
function fx(ok){if(S.sound){beep(ok===false?220:660,ok===false?160:110);if(ok!==false)setTimeout(function(){beep(880,120)},120)}if(S.haptic&&navigator.vibrate)try{navigator.vibrate(ok===false?[60,40,60]:25)}catch(e){}}
var isDocs=function(){return !!($(".sidebar")&&$("main"))};
var OPT=function(a){return a.map(function(v){return[v,String(v)]})};
var GROUPS=[
{id:"tampilan",t:"Tampilan",items:[
 {k:"theme",l:"Tema",d:"Otomatis mengikuti pengaturan perangkat.",ty:"seg",o:[["auto","Otomatis"],["light","Terang"],["dark","Gelap"]],app:"!c",get:themeGet,set:themeSet},
 {k:"accent",l:"Warna aksen",d:"Warna tombol, tautan, dan sorotan.",ty:"sw",o:[["ungu","#7c3aed"],["biru","#2563eb"],["hijau","#16a34a"],["jingga","#ea580c"],["pink","#db2777"],["cyan","#0891b2"]]},
 {k:"zoom",l:"Ukuran tampilan",d:"Memperbesar atau memperkecil seluruh halaman.",ty:"seg",o:[[90,"90%"],[100,"100%"],[110,"110%"],[125,"125%"],[140,"140%"]],app:"!c"},
 {k:"density",l:"Kepadatan",d:"Ringkas memuat lebih banyak isi per layar.",ty:"seg",o:[["nyaman","Nyaman"],["ringkas","Ringkas"]]},
 {k:"radius",l:"Sudut elemen",d:"Bentuk sudut kartu, tombol, dan blok kode.",ty:"seg",o:[["tajam","Tajam"],["normal","Normal"],["bulat","Bulat"]]},
 {k:"bg",l:"Latar bergradasi",d:"Matikan untuk latar polos.",ty:"tg"},
 {k:"contrast",l:"Kontras tinggi",d:"Teks dan garis tepi lebih tegas.",ty:"tg"},
 {k:"links",l:"Garis bawah pada tautan",d:"Memudahkan membedakan tautan dari teks biasa.",ty:"tg"},
 {k:"focus",l:"Cincin fokus tebal",d:"Penanda tombol yang sedang dipilih (keyboard) lebih jelas.",ty:"tg"}]},
{id:"gerak",t:"Gerak dan efek",items:[
 {k:"motion",l:"Animasi",d:"Otomatis mengikuti permintaan kurangi gerak dari perangkat.",ty:"seg",o:[["otomatis","Otomatis"],["mati","Matikan semua"]]},
 {k:"reveal",l:"Animasi muncul saat digulir",d:"Kartu dan contoh muncul perlahan saat masuk layar.",ty:"tg",app:"!c"},
 {k:"progress",l:"Bilah progres gulir",d:"Garis warna di atas halaman.",ty:"tg",app:"!c"},
 {k:"fab",l:"Tombol melayang",d:"Tombol paleta, pengaturan, dan kembali ke atas.",ty:"tg",app:"!c"},
 {k:"confetti",l:"Konfeti saat tes lulus",d:"Berlaku di Belajar dan Tantangan.",ty:"tg",app:"res"},
 {k:"sound",l:"Efek suara",d:"Bunyi pendek saat program selesai atau tes lulus.",ty:"tg"},
 {k:"haptic",l:"Getaran",d:"Getar singkat saat program selesai (jika didukung perangkat).",ty:"tg"}]},
{id:"kode",t:"Kode dan editor",items:[
 {k:"csz",l:"Ukuran huruf kode",d:"Untuk blok kode dan editor di dokumentasi, Belajar, dan Tantangan. Compiler punya pengaturan sendiri.",ty:"seg",o:[["auto","Bawaan"],["12","12"],["14","14"],["16","16"],["18","18"],["20","20"]],app:"!c"},
 {k:"cfont",l:"Gaya huruf kode",d:"Mengganti keluarga huruf monospace.",ty:"seg",o:[["bawaan","Bawaan"],["klasik","Klasik"],["lebar","Lebar"]]},
 {k:"clh",l:"Jarak antarbaris kode",d:"Rapat, normal, atau longgar.",ty:"seg",o:[["rapat","Rapat"],["normal","Normal"],["longgar","Longgar"]]},
 {k:"ln",l:"Nomor baris",d:"Tampilkan kolom nomor di editor.",ty:"tg",app:"ed"},
 {k:"wrapcode",l:"Bungkus baris kode panjang",d:"Di blok contoh, baris panjang turun ke baris berikutnya.",ty:"tg",app:"!c"},
 {k:"rt",l:"Tampilkan lama eksekusi",d:"Keterangan waktu di bilah output.",ty:"tg",app:"c"}]},
{id:"perilaku",t:"Perilaku",items:[
 {k:"clear",l:"Bersihkan output sebelum menjalankan",d:"Output lama dihapus setiap kali program dijalankan.",ty:"tg",app:"c"},
 {k:"autorun",l:"Jalankan otomatis setelah berhenti mengetik",d:"Tidak disarankan untuk program yang meminta input atau berjalan lama.",ty:"seg",o:[[0,"Mati"],[1,"1 dtk"],[2,"2 dtk"],[3,"3 dtk"]],app:"c"},
 {k:"open",l:"Tautan antarhalaman PleXity",d:"Otomatis: jendela yang sama saat dipasang sebagai aplikasi, tab baru di browser.",ty:"seg",o:[["otomatis","Otomatis"],["sama","Jendela sama"],["baru","Tab baru"]]}]},
{id:"dok",t:"Dokumentasi",app:"docs",items:[
 {k:"wide",l:"Lebar konten penuh",d:"Memakai seluruh lebar layar untuk isi dokumentasi.",ty:"tg"},
 {k:"anchors",l:"Tautan judul (#)",d:"Tanda # untuk menyalin tautan bagian.",ty:"tg"},
 {k:"stick",l:"Filter modul menempel",d:"Kotak cari modul tetap terlihat saat digulir.",ty:"tg"}]},
{id:"data",t:"Data dan aplikasi",items:[]}
];
function appOK(it){var a=it.app;if(!a)return true;if(a==="c")return isC;if(a==="!c")return !isC;if(a==="docs")return isDocs();if(a==="res")return !!$("#res");if(a==="ed")return isC||!!$(".ed");return true}
function getV(it){return it.get?it.get():S[it.k]}
function setV(it,v){if(it.set)it.set(v);else{S[it.k]=(typeof DEF[it.k]==="number"?Number(v):(typeof DEF[it.k]==="boolean"?!!v:v));persist();applySet();if(it.k==="autorun")armAuto()}}
function exportObj(){var o={versi:VER,tema:themeGet()};for(var k in DEF)o[k]=S[k];return o}
function importObj(o){if(!o||typeof o!=="object")return false;var n=0;for(var k in DEF){if(k in o&&typeof o[k]===typeof DEF[k]){S[k]=o[k];n++}}if(o.tema==="auto"||o.tema==="dark"||o.tema==="light"){themeSet(o.tema);n++}persist();applySet();return n}
function resetUI(){S=(function(){var r={};for(var k in DEF)r[k]=DEF[k];return r})();persist();applySet()}
function refreshApp(){var p=[];if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)p.push(navigator.serviceWorker.getRegistrations().then(function(rs){return Promise.all(rs.map(function(r){return r.unregister()}))}));if(window.caches&&caches.keys)p.push(caches.keys().then(function(ks){return Promise.all(ks.map(function(k){return caches.delete(k)}))}));return Promise.all(p)}
function wipeAll(){var ks=[];try{for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(/^plexity/i.test(k))ks.push(k)}ks.forEach(function(k){localStorage.removeItem(k)})}catch(e){}return ks.length}
/* aksi compiler */
var autoT=0;function armAuto(){}

function ready(f){if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",f);else f()}
function el(t,a,h){var e=d.createElement(t);if(a)for(var k in a)e.setAttribute(k,a[k]);if(h!=null)e.innerHTML=h;return e}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}
function toast(m){var t=$("#px-toast");if(!t){t=el("div",{id:"px-toast",role:"status","aria-live":"polite"});d.body.appendChild(t)}t.textContent=m;t.classList.add("on");clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove("on")},1900)}
window.plxToast=toast;
function copy(text){if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(text);return new Promise(function(ok,no){try{var a=el("textarea");a.value=text;a.style.cssText="position:fixed;opacity:0";d.body.appendChild(a);a.select();d.execCommand("copy");a.remove();ok()}catch(e){no(e)}})}
function click(sel){var b=$(sel);if(b){b.click();return true}return false}
var ICON={search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',up:'<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'};
ready(function(){
  if(isC)d.body.classList.add("px-compiler");
  /* progres gulir dan tombol atas */
  if(!isC){
    var pg=el("div",{id:"px-progress"});d.body.appendChild(pg);
    var top=el("button",{id:"px-top","class":"px-fab","aria-label":"Kembali ke atas"},ICON.up);d.body.appendChild(top);
    top.addEventListener("click",function(){window.scrollTo({top:0,behavior:reduce?"auto":"smooth"})});
    var tick=false;function onScroll(){if(tick)return;tick=true;requestAnimationFrame(function(){tick=false;var h=d.documentElement,max=h.scrollHeight-h.clientHeight,y=h.scrollTop||d.body.scrollTop;pg.style.width=(max>0?Math.min(100,y/max*100):0)+"%";top.classList.toggle("on",y>500)})}
    addEventListener("scroll",onScroll,{passive:true});onScroll();
    var fab=el("button",{id:"px-pal-btn","class":"px-fab","aria-label":"Buka paleta perintah (Ctrl+K)"},ICON.search);d.body.appendChild(fab);
    fab.addEventListener("click",function(){openPal()});
  }
  /* animasi muncul saat digulir */
  if(!isC&&"IntersectionObserver"in window&&!reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -6% 0px",threshold:.05});
    var scan=function(){$$(".card:not(.px-rv),.hero:not(.px-rv),.example:not(.px-rv),main>section>table:not(.px-rv),.tw:not(.px-rv),.note:not(.px-rv),.playground:not(.px-rv)").forEach(function(e){if(e.closest("#px-pal,.modal"))return;e.classList.add("px-rv");io.observe(e)})};
    scan();var t0;new MutationObserver(function(){clearTimeout(t0);t0=setTimeout(scan,120)}).observe(d.body,{childList:true,subtree:true});
  }
  /* docs: tautan judul, filter modul */
  if($(".sidebar")&&$("main")){
    var used={};$$("main h2,main h3").forEach(function(h){var id=h.id||(h.closest("section")&&h.tagName==="H2"?h.closest("section").id:"");if(!id){id="b-"+(h.textContent||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");if(used[id])id+="-"+(used[id]++);else used[id]=1;h.id=id}
      var a=el("a",{"class":"px-anchor",href:"#"+id,"aria-label":"Salin tautan bagian ini"},"#");a.addEventListener("click",function(ev){ev.preventDefault();var u=location.href.split("#")[0]+"#"+id;history.replaceState(null,"","#"+id);copy(u).then(function(){toast("Tautan bagian disalin")},function(){toast(u)})});h.appendChild(a)});
    var sec=$("#modul-bawaan");
    if(sec){
      var h3s=$$("h3",sec).filter(function(h){return $("code",h)});
      var box=el("div",{"class":"px-filter"},'<div class="row"><input id="px-mf" type="search" placeholder="Cari modul atau fungsi, misalnya groupby, erf, sympxy" aria-label="Cari modul atau fungsi" autocomplete="off"><span class="cnt" id="px-mfc"></span></div><div class="px-chips" id="px-chips"></div>');
      var first=h3s[0];if(first)first.parentNode.insertBefore(box,first);else sec.appendChild(box);
      var groups=h3s.map(function(h){var nodes=[h],n=h.nextElementSibling;while(n&&n.tagName!=="H3"&&n.tagName!=="H2"){nodes.push(n);n=n.nextElementSibling}return{h:h,nodes:nodes,name:($("code",h).textContent||"").trim()}});
      groups.forEach(function(g){g.rows=[];g.nodes.forEach(function(x){$$("tbody tr",x).forEach(function(r){g.rows.push({r:r,t:(r.textContent||"").toLowerCase()})})})});
      var chips=$("#px-chips");
      groups.forEach(function(g){var b=el("button",{type:"button"},esc(g.name));b.addEventListener("click",function(){$("#px-mf").value="";apply();g.h.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});toast("Modul "+g.name)});chips.appendChild(b)});
      var apply=function(){var q=($("#px-mf").value||"").toLowerCase().trim().split(/\s+/).filter(Boolean),shown=0,mods=0;
        groups.forEach(function(g){var all=!q.length,modHit=q.length&&q.every(function(w){return g.name.toLowerCase().indexOf(w)>=0}),any=false;g.rows.forEach(function(o){var ok=all||modHit||q.every(function(w){return o.t.indexOf(w)>=0});o.r.classList.toggle("px-hide",!ok);if(ok){any=true;shown++}});
          var vis=all||any||modHit;g.nodes.forEach(function(x){x.classList.toggle("px-hide",!vis)});if(vis&&q.length)mods++});
        $("#px-mfc").textContent=q.length?shown+" hasil di "+mods+" modul":groups.length+" modul";
        $$("button",chips).forEach(function(b,i){b.classList.toggle("on",!!q.length&&!groups[i].nodes[0].classList.contains("px-hide")&&mods===1)})};
      $("#px-mf").addEventListener("input",apply);apply();
    }
  }
  /* pintasan keyboard halaman */
  d.addEventListener("keydown",function(e){
    var mod=e.ctrlKey||e.metaKey;
    if(mod&&(e.key==="k"||e.key==="K")){e.preventDefault();togglePal();return}
    if(mod&&e.key==="Enter"){if(isC)return;var tag=(e.target&&e.target.tagName)||"";if(e.shiftKey&&click("#bCheck")){e.preventDefault();return}if($("#bRun")){e.preventDefault();click("#bRun")}return}
    if(e.key==="Escape"&&pal.on)closePal();
  });
  /* umpan balik tombol salin */
  d.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");if(!b||b.closest("#px-pal"))return;var t=(b.textContent||"").trim();if(t==="Salin"){toast("Tersalin ke papan klip");if(b.closest(".example")){b.classList.add("px-ok");var o=b.textContent;b.textContent="Tersalin";setTimeout(function(){b.classList.remove("px-ok");b.textContent=o},1300)}}},true);
  /* konfeti saat semua tes lulus */
  var lastSig="";
  function confetti(){fx(true);if(reduce||!S.confetti||S.motion==="mati")return;var c=el("canvas",{id:"px-confetti"});d.body.appendChild(c);var w=c.width=innerWidth,h=c.height=innerHeight,x=c.getContext("2d"),cols=["#a78bfa","#c026d3","#06b6d4","#22c55e","#fbbf24","#f472b6"],ps=[];for(var i=0;i<110;i++)ps.push({x:w/2+(Math.random()-.5)*w*.3,y:h*.55,vx:(Math.random()-.5)*11,vy:-Math.random()*13-4,s:4+Math.random()*6,r:Math.random()*6.28,vr:(Math.random()-.5)*.4,c:cols[i%cols.length]});
    var t0=performance.now();(function f(t){var k=t-t0;x.clearRect(0,0,w,h);ps.forEach(function(p){p.vy+=.32;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.globalAlpha=Math.max(0,1-k/2200);x.fillRect(-p.s/2,-p.s/3,p.s,p.s*.6);x.restore()});if(k<2200)requestAnimationFrame(f);else c.remove()})(t0)}
  window.plxConfetti=confetti;
  var resBox=$("#res");
  if(resBox){var tm;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(function(){var ok=$$(".t.p",resBox).length,bad=$$(".t.f",resBox).length,sig=ok+"/"+bad;if(ok>0&&bad===0&&sig!==lastSig){lastSig=sig;confetti();toast("Semua tes lulus")}else if(bad>0)lastSig=sig},250)}).observe(resBox,{childList:true,subtree:true})}

  /* panel pengaturan */
  var sp=el("div",{id:"px-set",role:"dialog","aria-modal":"true","aria-label":"Pengaturan"},'<div class="box"><div class="hd"><b>Pengaturan</b><span class="ver">'+VER+'</span><button type="button" class="x" data-x="1" aria-label="Tutup">&times;</button></div><input id="px-sq" type="search" placeholder="Cari pengaturan" aria-label="Cari pengaturan" autocomplete="off"><div class="tabs" id="px-st"></div><div class="bd" id="px-sb"></div><div class="ft">Perubahan langsung diterapkan dan disimpan di perangkat ini.</div></div>');
  d.body.appendChild(sp);sp.on=false;
  var sq=$("#px-sq"),sb=$("#px-sb"),st=$("#px-st");
  function ctl(it){var v=getV(it);
    if(it.ty==="tg")return'<label class="px-tg"><input type="checkbox" data-k="'+it.k+'"'+(v?" checked":"")+' aria-label="'+esc(it.l)+'"><i></i></label>';
    if(it.ty==="sw")return'<div class="px-swc">'+it.o.map(function(o){return'<button type="button" data-k="'+it.k+'" data-v="'+o[0]+'" class="'+(String(v)===String(o[0])?"on":"")+'" style="background:'+o[1]+'" aria-label="'+o[0]+'"></button>'}).join("")+"</div>";
    return'<div class="px-seg">'+it.o.map(function(o){return'<button type="button" data-k="'+it.k+'" data-v="'+o[0]+'" class="'+(String(v)===String(o[0])?"on":"")+'">'+esc(o[1])+"</button>"}).join("")+"</div>"}
  function infoRows(){var rows=[["Versi",VER],["Mode",standalone?"Aplikasi terpasang":"Browser"],["Jaringan",navigator.onLine?"Daring":"Luring"],["Penyimpanan","memuat..."],["Service worker",navigator.serviceWorker&&navigator.serviceWorker.controller?"Aktif":"Belum aktif"]];return rows}
  function renderSettings(){var q=(sq.value||"").toLowerCase().trim().split(/\s+/).filter(Boolean),html="",tabs="";
    GROUPS.forEach(function(g){if(g.app&&!appOK(g))return;var rows="";
      g.items.forEach(function(it){if(!appOK(it))return;var s=(it.l+" "+it.d+" "+g.t).toLowerCase();if(q.length&&!q.every(function(w){return s.indexOf(w)>=0}))return;rows+='<div class="px-row" data-k="'+it.k+'"><div class="t"><b>'+esc(it.l)+"</b><small>"+esc(it.d)+"</small></div>"+ctl(it)+"</div>"});
      if(g.id==="data"){var ds="data penyimpanan ekspor impor atur ulang cache hapus versi aplikasi";if(!q.length||q.every(function(w){return ds.indexOf(w)>=0||"data dan aplikasi".indexOf(w)>=0})){rows+='<div class="px-info" id="px-info">'+infoRows().map(function(r){return"<span>"+esc(r[0])+"</span><b>"+esc(r[1])+"</b>"}).join("")+'</div><div class="px-acts"><button type="button" data-act="export">Salin pengaturan</button><button type="button" data-act="download">Unduh berkas</button><button type="button" data-act="import">Impor pengaturan</button><button type="button" data-act="reset">Atur ulang tampilan</button><button type="button" data-act="refresh">Segarkan cache aplikasi</button><button type="button" class="danger" data-act="wipe">Hapus semua data lokal</button></div>'}}
      if(!rows)return;tabs+='<button type="button" data-g="'+g.id+'">'+esc(g.t)+"</button>";html+='<section data-g="'+g.id+'"><h4>'+esc(g.t)+"</h4>"+rows+"</section>"});
    sb.innerHTML=html||'<div class="px-empty">Tidak ada pengaturan yang cocok</div>';st.innerHTML=q.length?"":tabs;
    if($("#px-info")&&navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(function(e){var el2=$("#px-info");if(!el2)return;var b=el2.querySelectorAll("b");if(b[3])b[3].textContent=(e.usage/1048576).toFixed(1)+" MB dari "+Math.round(e.quota/1048576)+" MB"}).catch(function(){});else if($("#px-info")){var b0=$("#px-info").querySelectorAll("b");if(b0[3])b0[3].textContent="tidak tersedia"}}
  function openSettings(q){sq.value=q||"";renderSettings();sp.classList.add("on");sp.on=true;setTimeout(function(){sq.focus()},30);if(pal&&pal.on)closePal()}
  function closeSettings(){sp.classList.remove("on");sp.on=false}
  window.plxSettings={open:openSettings,close:closeSettings,get:function(k){return S[k]},set:function(k,v){if(k in DEF){S[k]=v;persist();applySet()}}};
  sq.addEventListener("input",renderSettings);
  st.addEventListener("click",function(e){var b=e.target.closest("button[data-g]");if(!b)return;var s=sb.querySelector('section[data-g="'+b.getAttribute("data-g")+'"]');if(s)sb.scrollTo({top:s.offsetTop-sb.offsetTop-4,behavior:reduce?"auto":"smooth"})});
  function findItem(k){var r=null;GROUPS.forEach(function(g){g.items.forEach(function(it){if(it.k===k)r=it})});return r}
  sp.addEventListener("click",function(e){
    if(e.target===sp||e.target.closest("[data-x]")){closeSettings();return}
    var b=e.target.closest("button[data-k]");if(b){var it=findItem(b.getAttribute("data-k"));if(it){var raw=b.getAttribute("data-v");var v=typeof DEF[it.k]==="number"?Number(raw):raw;if(it.k==="csz"&&raw==="auto")v="auto";setV(it,v);var row=b.closest(".px-row");$$("button[data-k]",row).forEach(function(x){x.classList.toggle("on",x===b)})}return}
    var a=e.target.closest("button[data-act]");if(!a)return;var act=a.getAttribute("data-act");
    if(act==="export"){var t=JSON.stringify(exportObj());copy(t).then(function(){toast("Pengaturan disalin")},function(){window.prompt("Salin pengaturan:",t)})}
    else if(act==="download"){var bl=new Blob([JSON.stringify(exportObj(),null,2)],{type:"application/json"}),u=URL.createObjectURL(bl),l=el("a",{href:u,download:"plexity-pengaturan.json"});d.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},2000);toast("Berkas pengaturan diunduh")}
    else if(act==="import"){var tx=window.prompt("Tempel pengaturan (JSON):");if(!tx)return;var o;try{o=JSON.parse(tx)}catch(_){toast("JSON tidak valid");return}var n=importObj(o);if(n){renderSettings();toast(n+" pengaturan diimpor")}else toast("Tidak ada pengaturan yang dikenali")}
    else if(act==="reset"){if(!window.confirm("Atur ulang semua pengaturan tampilan dan perilaku? Tema, kode, dan data belajarmu tidak terhapus."))return;resetUI();renderSettings();toast("Pengaturan diatur ulang")}
    else if(act==="refresh"){toast("Menyegarkan cache...");refreshApp().then(function(){setTimeout(function(){location.reload()},500)},function(){location.reload()})}
    else if(act==="wipe"){if(!window.confirm("Hapus SEMUA data lokal PleXity di browser ini (berkas compiler, kemajuan belajar, riwayat, dan pengaturan)? Tindakan ini tidak bisa dibatalkan."))return;var n2=wipeAll();toast(n2+" data dihapus");refreshApp().then(function(){setTimeout(function(){location.reload()},600)},function(){location.reload()})}
  });
  sp.addEventListener("change",function(e){var c=e.target.closest("input[data-k]");if(!c)return;var it=findItem(c.getAttribute("data-k"));if(it)setV(it,c.checked)});
  d.addEventListener("keydown",function(e){if(e.key==="Escape"&&sp.on)closeSettings();if((e.ctrlKey||e.metaKey)&&e.key===","){e.preventDefault();sp.on?closeSettings():openSettings()}});
  if(!isC){var gear=el("button",{id:"px-set-btn","class":"px-fab","aria-label":"Pengaturan (Ctrl+,)"},'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>');d.body.appendChild(gear);gear.addEventListener("click",function(){openSettings()})}
  /* compiler: bersihkan sebelum jalan, jalan otomatis, efek selesai */
  if(isC){
    var runBtn=$("#bRun"),ta2=$("#code"),con=$("#console"),autoTm=0;
    var running=function(){return runBtn&&runBtn.classList.contains("runon")};
    var pre=function(){if(S.clear&&!running())click("#clear")};
    if(runBtn)runBtn.addEventListener("click",pre,true);
    d.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey||e.altKey)&&e.key==="Enter")pre()},true);
    armAuto=function(){};
    if(ta2)ta2.addEventListener("input",function(){clearTimeout(autoTm);if(!S.autorun)return;autoTm=setTimeout(function(){if(!running()&&S.autorun)click("#bRun")},S.autorun*1000)});
    var lastN=0;if(con)new MutationObserver(function(){var n=((con.textContent||"").match(/\[selesai/g)||[]).length;if(n>lastN)fx(true);lastN=n}).observe(con,{childList:true,subtree:true,characterData:true});
  }

  /* paleta perintah */
  var pal=el("div",{id:"px-pal",role:"dialog","aria-modal":"true","aria-label":"Paleta perintah"},'<div class="box"><input id="px-pi" placeholder="Ketik perintah, halaman, bagian, atau fungsi" autocomplete="off" aria-label="Cari perintah"><ul id="px-pl" role="listbox"></ul><div class="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span><kbd>Esc</kbd> tutup</span></div></div>');
  d.body.appendChild(pal);pal.on=false;
  var pi=$("#px-pi"),pl=$("#px-pl"),items=[],sel=0,cur=[];
  function themeBtn(){return $("#theme-btn")||$$("#nav button,.nav button,header button").filter(function(b){return/tema|theme/i.test((b.getAttribute("aria-label")||"")+(b.title||"")+(b.id||""))})[0]}
  function build(){
    var L=[];var here=function(p){return p==="/"?(path==="/"||path==="/index.html"):path.indexOf(p)===0};
    [["Dokumentasi","/","📘"],["Compiler online","/plexity-compiler/","▶"],["Belajar interaktif","/plexity-belajar/","🎓"],["Galeri contoh","/plexity-galeri/","🖼"],["Tantangan harian","/plexity-tantangan/","🏆"],["Terminal","/plexity-terminal/","⌨"]].forEach(function(p){if(!here(p[1]))L.push({l:p[0],h:"Buka halaman",i:p[2],f:function(){location.href=p[1]}})});
    var tb=themeBtn();if(tb)L.push({l:"Ganti tema terang atau gelap",h:"Tampilan",i:"🌓",f:function(){tb.click()}});
    var acts=[["#bRun","Jalankan kode","Ctrl+Enter","▶"],["#bCheck","Periksa jawaban","Ctrl+Shift+Enter","✓"],["#bHint","Tampilkan petunjuk","","💡"],["#bReset","Kembalikan kode awal","","↺"],["#bNext","Pelajaran berikutnya","","→"],["#bPrev","Pelajaran sebelumnya","","←"],["#bSend","Kirim jawaban","","📨"],["#bSol","Lihat contoh solusi","","🔑"],["#bComp","Buka di compiler","","↗"],["#copyout","Salin output","","📋"],["#clear","Bersihkan output","","🧹"],["#fPlus","Perbesar huruf output","","A+"],["#fMinus","Perkecil huruf output","","A−"],["#bMenu","Buka menu berkas","","☰"]];
    acts.forEach(function(a){if($(a[0])&&!$(a[0]).disabled)L.push({l:a[1],h:a[2]||"Aksi",i:a[3],f:function(){click(a[0])}})});
    if($("#q"))L.push({l:"Cari contoh",h:"Galeri",i:"🔎",f:function(){$("#q").focus()}});
    if($(".sidebar")){
      $$("main section[id]").forEach(function(s){var h=$("h2",s);if(h)L.push({l:h.childNodes[0]?(h.textContent||"").replace(/#$/,"").trim():s.id,h:"Bagian",i:"§",f:function(){s.scrollIntoView({behavior:reduce?"auto":"smooth"});history.replaceState(null,"","#"+s.id)}})});
      var mods=$$("#modul-bawaan h3").filter(function(h){return $("code",h)});
      mods.forEach(function(h){var n=($("code",h).textContent||"").trim();L.push({l:"Modul "+n,h:"Modul bawaan",i:"📦",f:function(){h.scrollIntoView({behavior:reduce?"auto":"smooth"})}});
        var n2=h.nextElementSibling,mod=n;while(n2&&n2.tagName!=="H3"&&n2.tagName!=="H2"){$$("tbody tr",n2).forEach(function(r){var c=r.cells&&r.cells[0];if(!c)return;var t=(c.textContent||"").trim().replace(/\s+/g," ");L.push({l:t.length>70?t.slice(0,68)+"…":t,h:mod,i:"ƒ",s:t.toLowerCase()+" "+mod,f:function(){var gs=$("#px-mf");if(gs){gs.value="";gs.dispatchEvent(new Event("input"))}r.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});r.classList.remove("px-flash");void r.offsetWidth;r.classList.add("px-flash")}})});n2=n2.nextElementSibling}});
    }
    L.push({l:"Pengaturan",h:"Ctrl+,",i:"⚙",f:function(){openSettings()}});
    GROUPS.forEach(function(g){if(g.app&&!appOK(g))return;g.items.forEach(function(it){if(appOK(it))L.push({l:"Pengaturan: "+it.l,h:g.t,i:"⚙",s:("pengaturan "+it.l+" "+it.d).toLowerCase(),f:function(){openSettings(it.l)}})})});
    L.push({l:"Pintasan keyboard",h:"Bantuan",i:"⌨",f:function(){toast("Ctrl+K paleta · Ctrl+, pengaturan · Ctrl+Enter jalankan · / cari (dokumentasi) · Esc tutup")}});
    return L}
  function score(it,q){var s=(it.s||it.l).toLowerCase(),l=it.l.toLowerCase();if(!q.length)return 1;var sc=0;for(var i=0;i<q.length;i++){var w=q[i],p=s.indexOf(w);if(p<0)return 0;sc+=p===0?30:(s.charAt(p-1)===" "?20:8);if(l.indexOf(w)===0)sc+=15}return sc}
  function render(){var q=pi.value.toLowerCase().trim().split(/\s+/).filter(Boolean);cur=items.map(function(it){return{it:it,s:score(it,q)}}).filter(function(x){return x.s>0});if(q.length)cur.sort(function(a,b){return b.s-a.s});cur=cur.slice(0,q.length?14:9).map(function(x){return x.it});sel=0;
    pl.innerHTML=cur.length?cur.map(function(it,i){return'<li role="option" data-i="'+i+'" class="'+(i===0?"sel":"")+'"><i>'+esc(it.i)+"</i><b>"+esc(it.l)+"</b><small>"+esc(it.h)+"</small></li>"}).join(""):'<div class="empty">Tidak ada hasil</div>'}
  function mark(){$$("li",pl).forEach(function(li,i){li.classList.toggle("sel",i===sel);if(i===sel)li.scrollIntoView({block:"nearest"})})}
  function run(i){var it=cur[i];if(!it)return;closePal();setTimeout(function(){it.f()},30)}
  function openPal(){items=build();pal.classList.add("on");pal.on=true;pi.value="";render();setTimeout(function(){pi.focus()},10)}
  function closePal(){pal.classList.remove("on");pal.on=false}
  function togglePal(){pal.on?closePal():openPal()}
  window.plxPalette=togglePal;
  pi.addEventListener("input",render);
  pi.addEventListener("keydown",function(e){if(e.key==="ArrowDown"){e.preventDefault();sel=Math.min(cur.length-1,sel+1);mark()}else if(e.key==="ArrowUp"){e.preventDefault();sel=Math.max(0,sel-1);mark()}else if(e.key==="Enter"){e.preventDefault();run(sel)}else if(e.key==="Escape"){closePal()}});
  pl.addEventListener("click",function(e){var li=e.target.closest("li");if(li)run(+li.getAttribute("data-i"))});
  pl.addEventListener("mousemove",function(e){var li=e.target.closest("li");if(li){sel=+li.getAttribute("data-i");mark()}});
  pal.addEventListener("mousedown",function(e){if(e.target===pal)closePal()});
});
})();
