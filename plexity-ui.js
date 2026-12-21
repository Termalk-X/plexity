/* PleXity 6.8 Ty: lapisan interaktif bersama. Tanpa ketergantungan, aman jika elemen halaman berubah. */
(function(){
"use strict";
if(window.__pxui)return;window.__pxui=1;
var d=document,$=function(s,r){return(r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
var isC=!!($("#bRun")&&$("#editor")&&$("#gutter"));
var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
var path=location.pathname;
var standalone=(window.matchMedia&&(matchMedia("(display-mode: standalone)").matches||matchMedia("(display-mode: fullscreen)").matches||matchMedia("(display-mode: minimal-ui)").matches))||navigator.standalone===true;
/* aplikasi terpasang: tautan dan window.open ke halaman PleXity sendiri dibuka di jendela yang sama (tanpa bilah URL) */
if(standalone){
  d.addEventListener("click",function(e){if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey)return;var a=e.target.closest&&e.target.closest("a[target]");if(!a||String(a.getAttribute("target")).toLowerCase()!=="_blank")return;var u;try{u=new URL(a.href,location.href)}catch(_){return}if(u.origin!==location.origin)return;e.preventDefault();location.href=u.href},true);
  var _open=window.open;window.open=function(u,t){try{if(u!=null&&u!==""){var x=new URL(u,location.href);if(x.origin===location.origin&&(!t||String(t).toLowerCase()==="_blank")){location.href=x.href;return null}}}catch(_){}return _open.apply(window,arguments)};
}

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
    if(mod&&e.key==="Enter"){var tag=(e.target&&e.target.tagName)||"";if(e.shiftKey&&click("#bCheck")){e.preventDefault();return}if($("#bRun")){e.preventDefault();click("#bRun")}return}
    if(e.key==="Escape"&&pal.on)closePal();
  });
  /* umpan balik tombol salin */
  d.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("button");if(!b||b.closest("#px-pal"))return;var t=(b.textContent||"").trim();if(t==="Salin"){toast("Tersalin ke papan klip");if(b.closest(".example")){b.classList.add("px-ok");var o=b.textContent;b.textContent="Tersalin";setTimeout(function(){b.classList.remove("px-ok");b.textContent=o},1300)}}},true);
  /* konfeti saat semua tes lulus */
  var lastSig="";
  function confetti(){if(reduce)return;var c=el("canvas",{id:"px-confetti"});d.body.appendChild(c);var w=c.width=innerWidth,h=c.height=innerHeight,x=c.getContext("2d"),cols=["#a78bfa","#c026d3","#06b6d4","#22c55e","#fbbf24","#f472b6"],ps=[];for(var i=0;i<110;i++)ps.push({x:w/2+(Math.random()-.5)*w*.3,y:h*.55,vx:(Math.random()-.5)*11,vy:-Math.random()*13-4,s:4+Math.random()*6,r:Math.random()*6.28,vr:(Math.random()-.5)*.4,c:cols[i%cols.length]});
    var t0=performance.now();(function f(t){var k=t-t0;x.clearRect(0,0,w,h);ps.forEach(function(p){p.vy+=.32;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.globalAlpha=Math.max(0,1-k/2200);x.fillRect(-p.s/2,-p.s/3,p.s,p.s*.6);x.restore()});if(k<2200)requestAnimationFrame(f);else c.remove()})(t0)}
  window.plxConfetti=confetti;
  var resBox=$("#res");
  if(resBox){var tm;new MutationObserver(function(){clearTimeout(tm);tm=setTimeout(function(){var ok=$$(".t.p",resBox).length,bad=$$(".t.f",resBox).length,sig=ok+"/"+bad;if(ok>0&&bad===0&&sig!==lastSig){lastSig=sig;confetti();toast("Semua tes lulus")}else if(bad>0)lastSig=sig},250)}).observe(resBox,{childList:true,subtree:true})}
  /* compiler: bagikan kode lewat tautan, muat dari tautan */
  var ta=$("#code");
  function enc(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
  function dec(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return decodeURIComponent(escape(atob(s)))}
  window.plxShare=function(){if(!ta)return;var c=ta.value;if(!c.trim()){toast("Kode masih kosong");return}var e=enc(c);if(e.length>7000){toast("Kode terlalu panjang untuk dibagikan lewat tautan");return}var u=location.href.split("#")[0]+"#kode="+e;copy(u).then(function(){toast("Tautan kode disalin")},function(){toast("Gagal menyalin tautan")})};
  if(ta&&/^#kode=/.test(location.hash)){try{var code=dec(location.hash.slice(6));ta.value=code;ta.dispatchEvent(new Event("input",{bubbles:true}));toast("Kode dimuat dari tautan");history.replaceState(null,"",location.pathname)}catch(e){toast("Tautan kode tidak valid")}}
  /* paleta perintah */
  var pal=el("div",{id:"px-pal",role:"dialog","aria-modal":"true","aria-label":"Paleta perintah"},'<div class="box"><input id="px-pi" placeholder="Ketik perintah, halaman, bagian, atau fungsi" autocomplete="off" aria-label="Cari perintah"><ul id="px-pl" role="listbox"></ul><div class="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> pilih</span><span><kbd>Enter</kbd> buka</span><span><kbd>Esc</kbd> tutup</span></div></div>');
  d.body.appendChild(pal);pal.on=false;
  var pi=$("#px-pi"),pl=$("#px-pl"),items=[],sel=0,cur=[];
  function themeBtn(){return $("#theme-btn")||$$("#nav button,.nav button,header button").filter(function(b){return/tema|theme/i.test((b.getAttribute("aria-label")||"")+(b.title||"")+(b.id||""))})[0]}
  function build(){
    var L=[];var here=function(p){return p==="/"?(path==="/"||path==="/index.html"):path.indexOf(p)===0};
    [["Dokumentasi","/","📘"],["Compiler online","/plexity-compiler/","▶"],["Belajar interaktif","/plexity-belajar/","🎓"],["Galeri contoh","/plexity-galeri/","🖼"],["Tantangan harian","/plexity-tantangan/","🏆"]].forEach(function(p){if(!here(p[1]))L.push({l:p[0],h:"Buka halaman",i:p[2],f:function(){location.href=p[1]}})});
    var tb=themeBtn();if(tb)L.push({l:"Ganti tema terang atau gelap",h:"Tampilan",i:"🌓",f:function(){tb.click()}});
    var acts=[["#bRun","Jalankan kode","Ctrl+Enter","▶"],["#bCheck","Periksa jawaban","Ctrl+Shift+Enter","✓"],["#bHint","Tampilkan petunjuk","","💡"],["#bReset","Kembalikan kode awal","","↺"],["#bNext","Pelajaran berikutnya","","→"],["#bPrev","Pelajaran sebelumnya","","←"],["#bSend","Kirim jawaban","","📨"],["#bSol","Lihat contoh solusi","","🔑"],["#bComp","Buka di compiler","","↗"],["#copyout","Salin output","","📋"],["#clear","Bersihkan output","","🧹"],["#fPlus","Perbesar huruf output","","A+"],["#fMinus","Perkecil huruf output","","A−"],["#bMenu","Buka menu berkas","","☰"]];
    acts.forEach(function(a){if($(a[0])&&!$(a[0]).disabled)L.push({l:a[1],h:a[2]||"Aksi",i:a[3],f:function(){click(a[0])}})});
    if(ta)L.push({l:"Bagikan kode lewat tautan",h:"Salin tautan",i:"🔗",f:window.plxShare});
    if($("#q"))L.push({l:"Cari contoh",h:"Galeri",i:"🔎",f:function(){$("#q").focus()}});
    if($(".sidebar")){
      $$("main section[id]").forEach(function(s){var h=$("h2",s);if(h)L.push({l:h.childNodes[0]?(h.textContent||"").replace(/#$/,"").trim():s.id,h:"Bagian",i:"§",f:function(){s.scrollIntoView({behavior:reduce?"auto":"smooth"});history.replaceState(null,"","#"+s.id)}})});
      var mods=$$("#modul-bawaan h3").filter(function(h){return $("code",h)});
      mods.forEach(function(h){var n=($("code",h).textContent||"").trim();L.push({l:"Modul "+n,h:"Modul bawaan",i:"📦",f:function(){h.scrollIntoView({behavior:reduce?"auto":"smooth"})}});
        var n2=h.nextElementSibling,mod=n;while(n2&&n2.tagName!=="H3"&&n2.tagName!=="H2"){$$("tbody tr",n2).forEach(function(r){var c=r.cells&&r.cells[0];if(!c)return;var t=(c.textContent||"").trim().replace(/\s+/g," ");L.push({l:t.length>70?t.slice(0,68)+"…":t,h:mod,i:"ƒ",s:t.toLowerCase()+" "+mod,f:function(){var gs=$("#px-mf");if(gs){gs.value="";gs.dispatchEvent(new Event("input"))}r.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});r.classList.remove("px-flash");void r.offsetWidth;r.classList.add("px-flash")}})});n2=n2.nextElementSibling}});
    }
    L.push({l:"Pintasan keyboard",h:"Bantuan",i:"⌨",f:function(){toast("Ctrl+K paleta · Ctrl+Enter jalankan · / cari (dokumentasi) · Esc tutup")}});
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
