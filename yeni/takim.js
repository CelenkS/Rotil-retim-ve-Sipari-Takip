/* yeni/takim.js — Yeni · Sakin (deneme) "Takımlar ve elmaslar" ekranı (#tools).
   Yalnızca html[data-yeni="b"] iken çalışır. SADECE SUNUM: veri yazmaz, hesap yapmaz.
   Uygulamanın kendi takım ekranı çizilir; bu dosya büyük siyah başlık kartını kaldırıp ekranı tam genişliğe açar,
   ".kbx" sınıflı ek parçaları (ince özet şeridi, tek satır araç çubuğu, tablo başlığı, tür / stok / makine / ürün / fiyat hücreleri)
   gösterir ve listeyi masaüstünde tabloya, telefonda kart listesine çevirir. Tüm tıklamalar uygulamanın kendi data-* özniteliklerine gider.
   Yazı tipi uygulamadan miras alınır (Outfit). */
(function(){
  "use strict";
  var R=document.documentElement;
  function $(id){return document.getElementById(id)}
  function on(){return R.getAttribute("data-yeni")==="b"}
  var H='html:root:root:root:root:root:root:root:root[data-yeni="b"]';
  var P=H+' #tools.ytk';
  var SH='0 1px 2px rgba(29,28,26,.03),0 6px 20px -14px rgba(29,28,26,.14)';
  var CSS=[
  P+'{--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-sel:#ece9e3;--y-blue:#2f5fd8;--y-org:#e8892b;--y-org2:#b8661a;--y-red:#d6452c;--y-green:#2e7a47;--surface:#fbfaf8;--line:#e2ded8;--ink:#1d1c1a;--ink2:#7d786f;--soft:#f3f1ed;--bad:#d6452c;display:block!important;max-width:1600px!important;color:var(--y-ink);container:ytk/inline-size}',
  P+'[hidden]{display:none!important}',
  P+'>.hero,'+P+'>.ohero{display:none!important}',
  P+' *{box-sizing:border-box}',
  P+' .kbx{display:revert}',
  P+' .tlold{display:none!important}',
  P+' button:focus-visible,'+P+' [role=button]:focus-visible{outline:2px solid var(--y-blue)!important;outline-offset:2px}',
  /* başlık + ince özet şeridi */
  P+' .tlkbh{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin:6px 0 16px}',
  P+' .tlkbh .hx{margin-right:auto;min-width:0;text-align:left}',
  P+' .tlkbh h1{margin:0;font-size:30px;line-height:1.1;font-weight:600;letter-spacing:-.02em;color:var(--y-ink);text-align:left}',
  P+' .tlkbh p{margin:6px 0 0;color:var(--y-mut);font-size:14px}',
  P+' .tlkbh .st{display:flex;gap:8px;flex-wrap:wrap}',
  P+' .tlkbh .st>*{display:inline-flex;align-items:baseline;gap:6px;padding:8px 14px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);font:inherit;font-size:13px;color:var(--y-mut);text-transform:none;cursor:pointer}',
  P+' .tlkbh .st span{cursor:default}',
  P+' .tlkbh .st button:hover{border-color:#cfc9bf}',
  P+' .tlkbh .st b{font-size:17px;font-weight:600;color:var(--y-ink);font-variant-numeric:tabular-nums}',
  P+' .tlkbh .st .r{background:#fdf3f0;border-color:#f0c9bf}'+P+' .tlkbh .st .r b{color:var(--y-red)}',
  /* bölüm + sekmeler: segmentli, tek satır */
  P+' .tlnav{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}',
  P+' .tlnav .stkdivs{display:inline-flex!important;flex-wrap:wrap;gap:3px!important;padding:4px!important;margin:0!important;border-radius:14px!important;background:#e6e3dd!important;border:0!important;grid-template-columns:none!important;width:auto!important}',
  P+' .tlnav .stkdivs button{flex:0 0 auto!important;height:38px!important;min-height:0!important;padding:0 14px!important;border-radius:10px!important;background:transparent!important;border:0!important;box-shadow:none!important;color:var(--y-ink2)!important;font-size:13.5px!important;font-weight:500!important;width:auto!important}',
  P+' .tlnav .stkdivs button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important}',
  P+' .tlnav .stkdivs button i{width:8px!important;height:8px!important}',
  P+' .tlnav .stkdivs button em{font-style:normal;font-size:12px;opacity:.7}',
  P+' .tltabs{display:inline-flex!important;flex:1 1 420px;gap:3px!important;padding:4px!important;margin:0!important;border-radius:14px!important;background:#e6e3dd!important;border:0!important;box-shadow:none!important}',
  P+' .tltabs button{white-space:nowrap;flex:1 1 0!important;height:38px!important;border-radius:10px!important;border:0!important;background:transparent!important;box-shadow:none!important;color:var(--y-ink2)!important;font-size:14px!important;font-weight:600!important;justify-content:center;text-transform:none}',
  P+' .tltabs button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important}',
  P+' .tltabs em{background:var(--y-red)!important;font-weight:600!important}',
  /* araç çubuğu: arama + tür + kategori + sadece kritik + ekle, tek satır */
  P+' .tlkbar{display:flex!important;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 4px}',
  P+' .tlkbar .search{flex:1 1 280px;height:46px!important;margin:0!important}',
  P+' .tlkbar select{flex:0 0 auto;width:auto;min-width:150px;height:46px!important;margin:0!important}',
  P+' .tlkbar .sp{flex:1 1 0}',
  P+' .tlkbar .btn{flex:none;height:46px!important;min-height:0;padding:0 16px!important;width:auto!important;margin:0!important}',
  P+' .search,'+P+' .fin{background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:14px!important;box-shadow:none!important;color:var(--y-ink)!important}',
  P+' .search:focus,'+P+' .fin:focus{border-color:var(--y-blue)!important;box-shadow:0 0 0 3px rgba(47,95,216,.15)!important}',
  P+' .btn{border-radius:14px!important;background:var(--y-blue)!important;color:#fff!important;box-shadow:none!important;border:0!important;font-weight:600!important}',
  P+' .btn.ghost{background:var(--y-card)!important;color:var(--y-ink)!important;border:1px solid var(--y-line)!important}',
  P+' .btn.tlnewe{background:var(--y-ink)!important}',
  P+' .tllow{display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 14px;border-radius:14px;border:1px solid var(--y-line);background:var(--y-card);color:var(--y-ink);font:inherit;font-size:14px;cursor:pointer;text-transform:none}',
  P+' .tllow i{width:18px;height:18px;border-radius:6px;border:1.5px solid #c9c3b9;background:#fff}',
  P+' .tllow[aria-pressed=true]{border-color:#f0c9bf;background:#fdf3f0;color:var(--y-red)}',
  P+' .tllow[aria-pressed=true] i{background:var(--y-red);border-color:var(--y-red);box-shadow:inset 0 0 0 3px #fff}',
  /* liste: tablo */
  P+' #tllist{container:ytl/inline-size}',
  P+' #tllist .tlhd,'+P+' #tllist .tlrow{display:grid;grid-template-columns:56px minmax(170px,1.8fr) 96px 112px minmax(130px,1fr) minmax(150px,1.3fr) 96px 262px;grid-template-areas:"im nm kd sk mc pr fy ac";gap:12px;align-items:center}',
  P+' #tllist{background:var(--y-card);border:1px solid var(--y-line);border-radius:20px;box-shadow:'+SH+';overflow:hidden;margin-top:12px!important}',
  P+' #tllist:has(>.empty){background:transparent;border:0;box-shadow:none}',
  P+' #tllist .tlhd{padding:12px 18px;background:var(--y-soft);font-size:12.5px;color:var(--y-mut);font-weight:500;letter-spacing:.02em}',
  P+' #tllist .tlhd span:nth-child(7){text-align:right}',
  P+' #tllist .tlrow{margin:0!important;padding:12px 18px!important;border:0!important;border-top:1px solid var(--y-line)!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;flex-direction:unset}',
  P+' #tllist .tlrow:hover{background:var(--y-soft)!important}',
  P+' #tllist .tlrow.low{box-shadow:inset 3px 0 0 var(--y-red)!important}',
  P+' #tllist .tlr1{display:contents}',
  P+' #tllist .tlrow .tlth{grid-area:im;width:56px!important;height:48px!important;border-radius:12px!important}',
  P+' #tllist .tlrow .tlt{grid-area:nm}',
  P+' #tllist .tlrow .tlt b{font-size:15px!important;font-weight:600!important;color:var(--y-ink)!important;font-family:inherit!important}',
  P+' #tllist .tlrow .tlt small{font-size:12.5px!important;color:var(--y-mut)!important;font-weight:400!important;display:block!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' #tllist .tlrow .tlt .stkdv{font-size:10.5px!important;padding:1px 7px!important;margin-left:6px;vertical-align:middle}',
  P+' #tllist .tlrow .tlstk,'+P+' #tllist .tlrow .tlmeta{display:none!important}',
  P+' .tlx{min-width:0}',
  P+' .tlx-k{grid-area:kd;display:flex!important;flex-direction:column;gap:3px}',
  P+' .tlkd{font-style:normal;align-self:flex-start;font-size:12px;font-weight:600;padding:3px 10px;border-radius:99px;background:var(--y-soft);color:var(--y-ink2)}',
  P+' .tlkd.e{background:#e7eefc;color:var(--y-blue)}',
  P+' .tlx-k small{font-size:12px;color:var(--y-mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  P+' .tlx-s{grid-area:sk;display:flex!important;align-items:baseline;flex-wrap:wrap;gap:4px}',
  P+' .tlx-s b{font-size:19px;font-weight:600;font-variant-numeric:tabular-nums}'+P+' .tlx-s b.lo{color:var(--y-red)}',
  P+' .tlx-s em{font-style:normal;font-size:13px;color:var(--y-mut)}',
  P+' .tlbad{font-style:normal;font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px;background:#fbe3dc;color:var(--y-red)}',
  P+' .tlx-m{grid-area:mc;display:flex!important;flex-wrap:wrap;gap:4px}',
  P+' .tlmc{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:#e5f1e8;color:var(--y-green);font-size:12.5px;font-weight:600;white-space:nowrap}',
  P+' .tlmc i{width:7px;height:7px;border-radius:50%;background:currentColor}',
  P+' .tlmc.warn{background:#fbeedd;color:var(--y-org2)}'+P+' .tlmc.bad{background:#fbe3dc;color:var(--y-red)}',
  P+' .tlnil{font-style:normal;font-size:12.5px;color:#a8a299}',
  P+' .tlx-p{grid-area:pr;display:block!important}',
  P+' .tlpbtn{display:flex;flex-wrap:wrap;gap:4px;align-items:center;width:100%;min-height:34px;padding:3px;border-radius:12px;border:1px dashed transparent;background:transparent;cursor:pointer;text-align:left;font:inherit;text-transform:none}',
  P+' .tlpbtn:hover{border-color:#cfc9bf;background:#fff}',
  P+' .tlpbtn .tlnil{color:var(--y-blue);font-weight:500}',
  P+' .tlpc2{background:#fff!important;border-color:var(--y-line)!important;font-weight:500!important;font-size:12px!important}',
  P+' .tlpc2 img{border:1px solid var(--y-line);padding:1px}',
  P+' .tlx-f{grid-area:fy;display:block!important;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}'+P+' .tlx-f b{font-weight:600;font-size:14px}',
  P+' #tllist .tlrow .tlact{grid-area:ac;display:flex;gap:6px;justify-content:flex-end}',
  P+' #tllist .tlrow .tlact button{flex:0 0 auto!important;height:36px;padding:0 12px!important;border-radius:10px!important;border:1px solid var(--y-line)!important;background:var(--y-card)!important;color:var(--y-ink)!important;font-size:13px!important;font-weight:500!important;white-space:nowrap}',
  P+' #tllist .tlrow .tlact button:hover{border-color:#cfc9bf!important}',
  P+' #tllist .tlrow .tlact button.tled{width:36px;padding:0!important}',
  /* orta genişlik: fiyat ve tür sütunu gizlenir */
  '@container ytl (max-width:1180px){'+P+' #tllist .tlhd,'+P+' #tllist .tlrow{grid-template-columns:58px minmax(160px,2fr) 116px minmax(130px,1.2fr) minmax(150px,1.4fr) 176px;grid-template-areas:"im nm sk mc pr ac"}'+P+' #tllist .tlhd span:nth-child(3),'+P+' #tllist .tlhd span:nth-child(7),'+P+' .tlx-k,'+P+' .tlx-f{display:none!important}'+P+' #tllist .tlrow .tlth{width:58px!important;height:48px!important}'+P+' #tllist .tlrow .tlact button[data-tlin]{display:none}}',
  /* telefon: kart listesi */
  '@container ytl (max-width:719.98px){'+P+' #tllist{background:transparent;border:0;box-shadow:none;overflow:visible;display:flex;flex-direction:column;gap:10px}'+P+' #tllist .tlhd{display:none!important}'+
    P+' #tllist .tlrow{grid-template-columns:64px minmax(0,1fr) auto!important;grid-template-areas:"im nm nm" "im sk kd" "mc mc mc" "pr pr pr" "ac ac ac"!important;gap:8px 12px!important;padding:14px!important;border:1px solid var(--y-line)!important;border-radius:18px!important;background:var(--y-card)!important;box-shadow:'+SH+'!important}'+
    P+' #tllist .tlrow.low{border-color:#f0c9bf!important;box-shadow:inset 3px 0 0 var(--y-red),'+SH+'!important}'+
    P+' .tlx-k{display:flex!important;flex-direction:row;align-items:center;justify-content:flex-end}'+P+' .tlx-k small{display:none}'+
    P+' .tlx-m::before,'+P+' .tlx-p::before{content:attr(data-l);display:block;width:100%;font-size:11.5px;color:var(--y-mut);margin-bottom:2px}'+
    P+' #tllist .tlrow .tlact{justify-content:stretch}'+P+' #tllist .tlrow .tlact button{flex:1 1 0!important;height:40px}'+P+' #tllist .tlrow .tlact button[data-tlin]{display:inline-flex;justify-content:center;align-items:center}'+P+' #tllist .tlrow .tlact button.tled{flex:0 0 40px!important;width:40px}}',
  /* makine türü çipleri + gruplu görünüm (dosya kartı) */
  P+' .tlmch{margin:10px 0 0!important;gap:6px}',
  P+' .tlmch button{height:36px;padding:0 14px!important;border-radius:10px!important;border:1px solid var(--y-line)!important;background:var(--y-card)!important;color:var(--y-ink2)!important;font:500 13.5px inherit!important;font-family:inherit!important}',
  P+' .tlmch button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important;border-color:var(--y-ink)!important}',
  P+' .tltg{margin-top:5px}'+P+' .tlmt,'+P+' .tlsh,'+P+' .tlgp{font-family:inherit;font-weight:600;font-size:11px}',
  P+' #tllist .tlgrp{margin:0;border:0;border-top:1px solid var(--y-line);border-radius:0;background:transparent}',
  P+' #tllist .tlgrp.low .tlghw{box-shadow:inset 3px 0 0 var(--y-red)}',
  P+' #tllist .tlgh{padding:14px 18px}'+P+' #tllist .tlgh:hover{background:var(--y-soft)}',
  P+' .tlgt .tlpc2,'+P+' .tlgt .tlpc2 b{font-size:12px!important;font-weight:500!important}',
  P+' .tlgi{width:56px;height:48px}'+P+' .tlgt b{font-weight:600;font-family:inherit}'+P+' .tlgc{color:var(--y-blue)}',
  P+' #tllist .tlgin{padding:0 0 0 18px;background:var(--y-soft)}'+P+' #tllist .tlgin .tlrow{background:var(--y-card)!important}',
  '@container ytl (max-width:719.98px){'+P+' #tllist .tlgrp{border:1px solid var(--y-line);border-radius:18px;background:var(--y-card)}'+P+' #tllist .tlgin{padding:8px;display:flex;flex-direction:column;gap:8px}}',
  /* görsel: kırpılmaz, beyaz zemin; görsel yoksa türe göre simge */
  P+' img.tlth{object-fit:contain!important;background:#fff!important;border:1px solid var(--y-line)!important;padding:3px}',
  P+' .tlth.ph{background:var(--y-soft)!important;color:#6b6862!important;border:1px solid var(--y-line)!important}',
  P+' .tlth.ph.dm{background:#eef2fb!important;color:var(--y-blue)!important}',
  /* diğer sekmeler */
  P+' .tlinst,'+P+' .tlmv,'+P+' .tlcr,'+P+' .tlsum>div{background:var(--y-card)!important;border:1px solid var(--y-line)!important;box-shadow:none!important}',
  P+' #tllist:has(.tlinst),'+P+' #tllist:has(.tlmoves),'+P+' #tllist:has(.tltab),'+P+' #tllist:has(.tlsum){background:transparent;border:0;box-shadow:none;overflow:visible}',
  P+' .tlcr{border-radius:16px!important;padding:12px 14px!important}',
  P+' .tlcr .tlt b{font-weight:600!important;font-family:inherit!important}'+P+' .tlcr .tlt small{color:var(--y-mut)!important;font-weight:400!important}',
  P+' .tlcr .v{flex:none;text-align:right}'+P+' .tlcr .v b{display:block;font-size:16px;font-weight:600}'+P+' .tlcr .v small{display:block;font-size:11.5px;color:var(--y-mut)}',
  P+' .tlsa{background:#fdf3f0;border:1px solid #f0c9bf;border-radius:16px;padding:12px 14px;margin-bottom:10px!important}',
  P+' .tlsa .note{color:var(--y-ink2)!important;text-align:left!important}',
  P+' .tlchip{font-weight:500!important}',
  P+' .tlh{font-weight:600!important;font-family:inherit!important}',
  /* sürükleyerek sıralama tutamağı (satırın sol kenarında), siparişte rozeti, grup ipucu */
  P+' #tllist .tlrow .tlact button.tldrag{position:absolute;left:0;top:50%;transform:translateY(-50%);width:18px!important;height:44px;border:0!important;background:transparent!important;padding:0!important;color:#c2bcb2!important;border-radius:6px!important}',
  P+' #tllist .tlrow:hover .tlact button.tldrag,'+P+' #tllist .tlrow .tlact button.tldrag:focus-visible{color:var(--y-ink2)!important}',
  P+' #tllist .tlrow.tldragging{background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:14px!important;box-shadow:0 18px 40px -12px rgba(29,28,26,.35)!important}',
  P+' #tllist .tldph{margin:0;border-radius:12px}',
  P+' .tloo{background:#e7eefc;color:var(--y-blue)}',
  P+' .tlkbh .st .o{background:#eef3fd;border-color:#c9d7f6}'+P+' .tlkbh .st .o b{color:var(--y-blue)}',
  P+' #tllist .tlghint{border-bottom:1px solid var(--y-line);background:#eef6f0;color:var(--y-green)}',
  P+' .tlsum.tlosum{grid-template-columns:repeat(4,minmax(0,1fr))!important}'+P+' .tlosum>div{padding:10px 14px!important}',
  P+' .tlor{padding:10px 14px!important}'+P+' .tlgeldi{border-radius:12px}',
  '@container ytl (max-width:719.98px){'+P+' #tllist .tlrow{padding-left:22px!important}'+P+' #tllist .tlrow .tlact button.tldrag{flex:0 0 auto!important;top:14px;transform:none;height:56px;width:18px!important}'+P+' #tllist .tlghint{border:1px solid var(--y-line);border-radius:16px;padding:12px 14px}'+P+' #tllist .tlgbar{border:1px solid var(--y-line);border-radius:16px;padding:8px 8px 8px 14px;background:var(--y-card)}}',
  '@media (max-width:760px){'+P+' .tlsum.tlosum{grid-template-columns:repeat(2,minmax(0,1fr))!important}'+P+' .tlor{flex-wrap:wrap}'+P+' .tlor .tlgeldi,'+P+' .tlor .tlgok{width:100%;text-align:center}}',
  '@media (max-width:760px){'+P+' .tlkbh{margin:0 0 12px}'+P+' .tlkbh h1{font-size:26px}'+P+' .tlkbh p{display:none}'+P+' .tlkbh .st{width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}'+P+' .tlkbh .st>*{flex:none;padding:6px 10px}'+
    P+' .tlnav .stkdivs{width:100%!important;display:flex!important}'+P+' .tlnav .stkdivs button{flex:1 1 0!important;padding:0 6px!important}'+P+' .tltabs{flex:1 1 100%;overflow-x:auto;scrollbar-width:none}'+P+' .tltabs button{font-size:13px!important;padding:0 6px!important}'+
    P+' .tlkbar .search{flex:1 1 100%}'+P+' .tlkbar select{flex:1 1 calc(50% - 4px);min-width:0}'+P+' .tlkbar .sp{display:none}'+P+' .tlkbar .btn{flex:1 1 0;padding:0 8px!important}'+P+' .tlkbar .btn.ghost{flex:0 0 auto}'+P+' .tllow{flex:1 1 auto;justify-content:center}'+P+' .tltabs em{padding:1px 6px!important}}'
  ].join("\n");
  function inject(){
    if($("ytk-css"))return;
    var st=document.createElement("style"); st.id="ytk-css"; st.textContent=CSS; document.head.appendChild(st);
  }
  function apply(){
    var el=$("tools"); if(!el)return;
    if(!on()){el.classList.remove("ytk"); return}
    inject(); el.classList.add("ytk");
  }
  function start(){
    apply();
    try{new MutationObserver(apply).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start); else start();
})();
