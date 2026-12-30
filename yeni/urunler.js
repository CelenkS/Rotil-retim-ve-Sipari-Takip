/* yeni/urunler.js — Konsept B "Sakin, yeniden" · ÜRÜNLERİM ekranı (demo görünüm "kb").
   Yalnızca html[data-yeni="b"] iken ve Ürünlerim (#prods) açıkken çalışır.
   SADECE SUNUM: veriyi window.UDY'den okur (salt-okunur köprü), hiçbir şey yazmaz/kaydetmez.
   Eylemler uygulamanın mevcut tıklama dinleyicisine gider: aynı data-prview / data-prcedit / data-prcat /
   data-prccat öznitelikleri kullanılır; "Yeni ürün", "Yeni bileşen", araçlar vb. gizlenen ORİJİNAL düğmelere
   tıklanarak çalıştırılır. Desteklenmeyen sekmelerde (Reçeteliler, Hammaddeler, Fiyat Listeleri, Cıvata
   kataloğu) orijinal liste aynen gösterilir. Yazı tipi/kalınlık/harf aralığı uygulamadan miras alınır. */
(function(){
  "use strict";
  if(window.__yuUrunler)return; window.__yuUrunler=1;
  var R=document.documentElement, D=document;
  var KEY_KL="udy_urunler_klasik", KEY_VW="udy_urunler_gorunum", KEY_SR="udy_urunler_sira";
  function $(id){return D.getElementById(id)}
  function isB(){return R.getAttribute("data-yeni")==="b"}
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k)||""; if(v===null)localStorage.removeItem(k); else localStorage.setItem(k,v)}catch(e){return ""}}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function fold(s){return String(s==null?"":s).replace(/[İIı]/g,"i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
  function tok(hay,q){var t=q.split(/\s+/).filter(Boolean); hay=fold(hay); return t.every(function(x){return hay.indexOf(x)>-1})}
  function tl(n){return (+n||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})+" ₺"}
  function int(n){return Math.round(+n||0).toLocaleString("tr-TR")}
  function pct(n){return "%"+Math.abs(Math.round(n))}

  /* ---- Maliyet: uygulamadaki prodCost ile birebir aynı formül (yalnızca göstermek için okunur) ---- */
  var PI=3.14, RHO=0.00786;
  function pnum(v){var n=parseFloat(String(v==null?"":v).replace(",",".")); return isFinite(n)&&n>0?n:0}
  function pGram(p){return pnum(p.wt)>0?pnum(p.wt)*1000:PI/4*pnum(p.d)*pnum(p.d)*(pnum(p.l)+pnum(p.ek))*RHO}
  function pBrut(p){return pGram(p)*(1+pnum(p.f)/100)}
  var mm=null, mmSrc=null;
  function mat(id){var M=UDY.materials||[]; if(mmSrc!==M){mmSrc=M; mm={}; M.forEach(function(m){mm[m.id]=m})} return id?(mm[id]||null):null}
  /* uygulamadaki partUnit ile aynı: bağlı bileşen fiyatı, yoksa bağlı ürün kartının (pid) reçete maliyeti */
  var pb=null, pbSrc=null, puD=0;
  function prod(id){var P=UDY.products||[]; if(pbSrc!==P){pbSrc=P; pb={}; P.forEach(function(x){pb[x.id]=x})} return id?(pb[id]||null):null}
  function partUnit(p){var u=pnum(p.p); if(!u&&p.m&&p.k!=="made"){var m=mat(p.m); u=m?(+m.p||0):0} if(!u&&p.pid&&p.k==="buy"&&puD<4){var lp=prod(p.pid); if(lp){puD++; try{u=prodCost(lp.parts)}finally{puD--}}} return u}
  function partCost(p){var q=pnum(p.q)||1; return p.k==="made"?pBrut(p)/1000*partUnit(p)*q:p.k==="coat"?pnum(p.wt)*partUnit(p)*q:partUnit(p)*q}
  function prodCost(parts){return (parts||[]).reduce(function(a,p){return a+(p?partCost(p):0)},0)}
  /* uygulamadaki prBreak ile aynı ayrım: malzeme (çelik + satın alınan + kaplama + dövme) · işçilik · masraf */
  function labGroup(p){if(p.lg)return p.lg; var n=fold(p.n||""); if(/iscilik|dis acma/.test(n))return "isc"; if(/dovme/.test(n))return "bil"; return "mas"}
  function isDovAny(p){if(p.k==="buy"&&p.m){var m=mat(p.m); if(m&&m.cat==="Dövme")return true} return (p.k==="lab"&&labGroup(p)==="bil")||(p.k==="buy"&&!p.m&&/dovme/.test(fold(p.n||"")))}
  function brk(parts){
    /* dov: dövme · ham: hammadde (çelik/çubuk/sac) · buy: satın alınan bileşenler (kaplama dahil) · isc: işçilik · mas: masraf; mat = dov+ham+buy */
    var r={mat:0,dov:0,ham:0,buy:0,isc:0,mas:0,miss:0,nb:0,lk:0};
    (parts||[]).forEach(function(p){if(!p)return; var c=partCost(p); if(!(c>0))r.miss++;
      if(p.k==="lab"){var g=labGroup(p); if(g==="isc")r.isc+=c; else if(g==="mas")r.mas+=c; else r.dov+=c}
      else if(p.k==="made")r.ham+=c;
      else if(isDovAny(p))r.dov+=c;
      else{r.buy+=c; if(p.k==="buy"){r.nb++; if(p.m||p.pid)r.lk++}}});
    r.mat=r.dov+r.ham+r.buy; r.tot=r.mat+r.isc+r.mas; return r;
  }
  function n2(n){return (+n||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})}
  /* malzeme / işçilik / masraf çubuğu + değerler */
  /* kırılım kalemleri: Rotil/Cıvata'da dövme var, Rozet'te yok */
  function hasDov(){return window.__DIV!=="rozet"}
  function segs(b){var a=[]; if(hasDov())a.push(["s-d","Dövme","Dövme",b.dov]); a.push(["s-h","Hammadde","Hamm.",b.ham],["s-m","Satın alınan","Satın al.",b.buy],["s-i","İşçilik","İşç.",b.isc]); if(b.mas>0)a.push(["s-x","Masraf","Mas.",b.mas]); return a}
  function segTxt(b){var T=b.tot>0?b.tot:0; return segs(b).map(function(x){return x[1]+" "+n2(x[3])+" ₺"+(T>0&&x[3]>0?" (%"+Math.round(x[3]/T*100)+")":"")}).join(", ")}
  function split(b,cls){
    var T=b.tot>0?b.tot:1, w=function(v){return (v/T*100).toFixed(2)+"%"};
    return '<div class="ynu-split '+(cls||"")+'" role="img" aria-label="'+esc(segTxt(b))+'">'+segs(b).map(function(x){return x[3]>0?'<i class="'+x[0]+'" style="width:'+w(x[3])+'"></i>':''}).join("")+'</div>';
  }
  function pcT(v,b){var T=b.tot>0?b.tot:0; if(!(T>0)||!(v>0))return ""; var p=v/T*100; return '<em class="ynu-pc">%'+(p<10?p.toFixed(1).replace(".",","):Math.round(p))+'</em>'}
  function splitLg(b){
    return '<div class="ynu-splg">'+segs(b).map(function(x){return '<span><i class="'+x[0]+'"></i>'+x[1]+' <b>'+n2(x[3])+'</b>'+pcT(x[3],b)+'</span>'}).join("")+'</div>'+
      '<div class="ynu-sptot"><span>Toplam malzeme <b>'+n2(b.mat)+' ₺</b>'+pcT(b.mat,b)+'</span><span>Toplam işçilik <b>'+n2(b.isc)+' ₺</b>'+pcT(b.isc,b)+'</span></div>';
  }

  /* ---- Satış fiyatı: açık bölüm kataloğundaki birim fiyat, yoksa son siparişin birim fiyatı ---- */
  var prSrc=null, prOrd=null, prMap={};
  function priceMap(){
    var C=UDY.catalog||[], O=UDY.orders||[]; if(prSrc===C&&prOrd===O)return prMap; prSrc=C; prOrd=O; prMap={};
    O.slice().sort(function(a,b){return String(a.od||"").localeCompare(String(b.od||""))||((+a.ts||0)-(+b.ts||0))}).forEach(function(o){
      var k=fold(o.code||"").trim(); if(k&&+o.up>0)prMap[k]={v:+o.up,s:"son sipariş"}});
    C.forEach(function(c){var k=fold(c.code||"").trim(); if(k&&+c.p>0)prMap[k]={v:+c.p,s:"katalog"}});
    return prMap;
  }

  /* ---- simgeler ---- */
  var IC={
    rb:'<circle cx="7" cy="12" r="3.2"/><path d="M10.2 12H21M17 10.2v3.6M19 10.2v3.6"/>',
    rt:'<path d="M7 20h10M9 20l1-6h4l1 6M12 14V9"/><circle cx="12" cy="6.5" r="2.5"/>',
    zr:'<circle cx="5" cy="18.5" r="2"/><circle cx="19" cy="5.5" r="2"/><path d="M6.6 17.2 17.4 6.8M19 3.5v-1M17.5 4l-.8-.6"/>',
    ml:'<path d="M3 12h18M6 9.5v5M18 9.5v5"/>',
    cv:'<path d="M8 3.5h8v3.5H8zM10 7v13h4V7M10 11h4M10 15h4"/>',
    sm:'<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>',
    pl:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    kp:'<path d="M11 21V9.5M14 21V9.5"/><path d="M11 9.5a3 3 0 1 1 3 0"/>',
    sg:'<path d="M16.5 5.2A8 8 0 1 0 19.6 9.4"/><circle cx="18.6" cy="6.4" r="1"/>',
    tz:'<path d="M7 4h10l-2 4 3 4-3 4 2 4H7l2-4-3-4 3-4z"/>',
    yv:'<rect x="4.5" y="8" width="15" height="11" rx="2"/><circle cx="12" cy="13.5" r="2.5"/><path d="M9 8V5.5h6V8"/>',
    am:'<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
    by:'<rect x="7" y="4" width="10" height="16" rx="4"/><path d="M7 9h10M7 15h10"/>'
  };
  function icKey(s){
    var f=fold(s);
    if(/rot basi|rotbasi|dovme/.test(f))return "rb"; if(/z-?rot/.test(f))return "zr"; if(/rotil|govde/.test(f))return "rt"; if(/rot mili|mil\b/.test(f))return "ml";
    if(/civata|cvt/.test(f))return "cv"; if(/somun/.test(f))return "sm"; if(/\bpul/.test(f))return "pl"; if(/kopilya/.test(f))return "kp"; if(/segman/.test(f))return "sg";
    if(/lastik|toz/.test(f))return "tz"; if(/yuva/.test(f))return "yv"; if(/burc/.test(f))return "by"; if(/ambalaj|kutu|poset|koli/.test(f))return "am"; return "";
  }
  function tile(img,keyTxt,ini,nch,pid){
    if(img)return '<span class="ynu-ph ynu-im"><img alt="" loading="lazy"'+(pid?' data-pclazy="'+esc(pid)+'"':'')+' src="'+esc(img)+'"></span>';
    if(nch)return '<span class="ynu-ph ynu-tx ynu-tc" aria-hidden="true">'+esc(String(ini||"?").replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü.]/g,"").slice(0,nch).toUpperCase()||"?")+'</span>';
    var k=icKey(keyTxt);
    if(k)return '<span class="ynu-ph" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">'+IC[k]+'</svg></span>';
    return '<span class="ynu-ph ynu-tx" aria-hidden="true">'+esc(String(ini||"?").replace(/[^0-9A-Za-zÇĞİÖŞÜçğıöşü]/g,"").slice(0,2).toUpperCase()||"?")+'</span>';
  }
  var SV={
    x:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    srch:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    edit:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
    more:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    chev:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>'
  };

  /* ---- stil ---- */
  var P='html:root:root:root:root:root:root:root:root[data-yeni="b"] #ynu', PR='html:root:root:root:root:root:root:root:root[data-yeni="b"] #prods';
  var SH='0 1px 2px rgba(29,28,26,.03),0 6px 20px -14px rgba(29,28,26,.14)';
  var CSS=[
  'html:not([data-yeni="b"]) #ynu,html:not([data-yeni="b"]) #ynuback{display:none!important}',
  PR+'.ynu-on:not(.ynu-pass):not(.ynu-vit)>*:not(#ynu){display:none!important}',
  PR+'.ynu-on.ynu-pass>*:not(#ynu):not(#prsum):not(#prsearch):not(#prfilt):not(#prlist):not(#prstatus){display:none!important}',
  PR+'.ynu-on.ynu-vit>*:not(#ynu):not(#prlist){display:none!important}',
  P+'[hidden],'+P+' [hidden]{display:none!important}',
  PR+'.ynu-on>#ynu{grid-column:1/-1!important}',
  P+'{--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-blue:#2f5fd8;--y-org:#e8892b;--y-red:#d6452c;--y-green:#2e7a47;color:var(--y-ink);font-variant-numeric:tabular-nums;display:block;margin:4px 0 28px;container:ynu/inline-size;text-transform:none;min-width:0}',
  P+' *{box-sizing:border-box;text-transform:none}',
  P+' button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-height:0;min-width:0;width:auto;height:auto;border-radius:0;transform:none}',
  P+' :is(button,input,[tabindex]):focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  P+' svg{display:block;flex:none}',
  /* başlık */
  P+' .ynu-head{display:flex;align-items:flex-end;gap:12px;margin:0 0 20px;flex-wrap:wrap}',
  P+' .ynu-hx{min-width:0;margin-right:auto}',
  P+' .ynu-h1{font-size:30px;line-height:1.1}',
  P+' .ynu-sub{color:var(--y-mut);font-size:14px;margin-top:5px;max-width:640px}',
  P+' .ynu-kl{color:var(--y-blue);margin-left:2px;white-space:nowrap;min-height:28px}',
  P+' .ynu-kl:hover{text-decoration:underline}',
  P+' .ynu-tabs{display:inline-flex;background:#e6e3dd;border-radius:14px;padding:4px;margin-top:14px;max-width:100%;overflow-x:auto;scrollbar-width:none}',
  P+' .ynu-tabs::-webkit-scrollbar{display:none}',
  P+' .ynu-tabs button{padding:0 16px;min-height:36px;border-radius:10px;color:var(--y-ink2);white-space:nowrap}',
  P+' .ynu-tabs button[aria-pressed="true"]{background:var(--y-ink);color:#fff}',
  P+' .ynu-acts{display:flex;gap:10px;align-items:center;flex-wrap:wrap;position:relative}',
  P+' .ynu-b2{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 16px;border:1px solid var(--y-line);background:var(--y-card);border-radius:14px;white-space:nowrap}',
  P+' .ynu-b2:hover{border-color:#cfc9bf}',
  P+' .ynu-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:44px;padding:0 20px;background:var(--y-blue);color:#fff;border-radius:14px;white-space:nowrap}',
  P+' .ynu-cta:hover{background:#2752c2}',
  P+' .ynu-cta2{background:transparent;color:var(--y-blue);border:1.5px solid var(--y-blue);margin-top:10px}',
  P+' .ynu-cta2:hover{background:rgba(39,82,194,.07)}',
  P+' .ynu-ph{display:block;max-width:420px;margin:8px auto 0;font-size:13px;color:#7a756e;line-height:1.45}',
  P+' .ynu-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:30;min-width:270px;background:var(--y-card);border:1px solid var(--y-line);border-radius:18px;padding:6px;box-shadow:0 18px 40px -18px rgba(29,28,26,.35)}',
  P+' .ynu-menu[hidden]{display:none}',
  P+' .ynu-menu button{display:flex;width:100%;align-items:center;min-height:44px;padding:0 12px;border-radius:12px;color:var(--y-ink2)}',
  P+' .ynu-menu button:hover{background:var(--y-soft)}',
  /* düzen */
  P+' .ynu-card{background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;box-shadow:'+SH+';min-width:0}',
  P+' .ynu-lay{display:grid;grid-template-columns:220px minmax(0,1fr);gap:18px;align-items:start}',
  P+' .ynu-cats{padding:10px 8px;position:sticky;top:12px}',
  P+' .ynu-cats .ynu-t{padding:8px 12px 10px}',
  P+' .ynu-cats button{display:flex;width:100%;justify-content:space-between;align-items:center;gap:8px;min-height:40px;padding:0 12px;border-radius:12px;color:var(--y-ink2)}',
  P+' .ynu-cats button span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  P+' .ynu-cats button i{font-style:normal;color:var(--y-mut)}',
  P+' .ynu-cats button:hover{background:var(--y-soft)}',
  P+' .ynu-cats button[aria-pressed="true"]{background:var(--y-ink);color:#fff}'+P+' .ynu-cats button[aria-pressed="true"] i{color:#bdb8af}',
  P+' .ynu-tg{margin:2px 0}',
  P+' .ynu-cats button.ynu-tp span{font-weight:600}',
  P+' .ynu-tc2{margin-left:14px;padding-left:8px;border-left:1px solid var(--y-line)}',
  P+' .ynu-cats button.ynu-tch{min-height:36px;font-size:14px}',
  P+' .ynu-cats button.ynu-t0:not([aria-pressed="true"]) span,'+P+' .ynu-cats button.ynu-t0:not([aria-pressed="true"]) i{color:#a19b93}',
  P+' .ynu-ce{display:flex;flex-direction:column;align-items:center;gap:6px;padding:56px 20px}'+P+' .ynu-ce b{color:var(--y-ink);font-size:17px}'+P+' .ynu-ce .ynu-cta{margin-top:10px}',
  P+' .ynu-mk{display:none;gap:8px;overflow-x:auto;margin:0 0 12px;padding-bottom:2px;scrollbar-width:none}',
  P+' .ynu-mk::-webkit-scrollbar{display:none}',
  P+' .ynu-mk button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border-radius:14px;background:var(--y-card);border:1px solid var(--y-line);white-space:nowrap}',
  P+' .ynu-mk button i{font-style:normal;color:var(--y-mut)}',
  P+' .ynu-mk button[aria-pressed="true"]{background:var(--y-ink);color:#fff;border-color:var(--y-ink)}'+P+' .ynu-mk button[aria-pressed="true"] i{color:#bdb8af}',
  P+' .ynu-tools{display:flex;gap:10px;align-items:center;margin-bottom:12px}',
  P+' .ynu-fld{flex:1;min-width:0;display:flex;align-items:center;gap:10px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;padding:0 14px;min-height:46px;color:var(--y-mut)}',
  P+' .ynu-fld:focus-within{border-color:#bfb8ad}',
  P+' .ynu-fld input{flex:1;min-width:0;border:0!important;background:none!important;outline:0;font:inherit;color:var(--y-ink);padding:10px 0!important;box-shadow:none!important;margin:0!important;min-height:0;height:auto;border-radius:0!important;width:auto!important;-webkit-appearance:none;appearance:none}',
  P+' .ynu-fld input::placeholder{color:var(--y-mut);opacity:1}',
  P+' .ynu-fld input::-webkit-search-cancel-button{display:none}',
  P+' .ynu-fld .ynu-cnt{color:var(--y-mut);font-size:13px;white-space:nowrap}',
  P+' .ynu-fld .ynu-qx{flex:none;display:grid;place-items:center;width:36px;height:36px;margin:0 -6px 0 -4px;border-radius:10px;color:var(--y-mut);background:transparent;border:0;padding:0;cursor:pointer}',
  P+' .ynu-fld .ynu-qx[hidden]{display:none}'+P+' .ynu-fld .ynu-qx:hover{color:var(--y-ink);background:var(--y-soft)}'+P+' .ynu-fld .ynu-qx:focus-visible{outline:2px solid #bfb8ad!important;outline-offset:0}',
  P+' .ynu-seg{display:flex;background:#e6e3dd;border-radius:14px;padding:4px}',
  P+' .ynu-seg button{padding:0 14px;min-height:38px;border-radius:10px;color:var(--y-ink2);white-space:nowrap}',
  P+' .ynu-seg button[aria-pressed="true"]{background:var(--y-ink);color:#fff}',
  /* özet */
  P+' .ynu-sum{display:grid;grid-template-columns:2.1fr 1fr 1fr 1.3fr;padding:16px 22px;margin-bottom:12px}',
  P+' .ynu-sum>div{padding:0 18px;border-left:1px solid var(--y-line);min-width:0}'+P+' .ynu-sum>div:first-child{padding-left:0;border:0}',
  P+' .ynu-sum .ynu-l{color:var(--y-mut);font-size:13.5px}',
  P+' .ynu-sum .ynu-n{font-size:24px;line-height:1.15;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ynu-sum .ynu-s{color:var(--y-mut);font-size:13.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ynu-sum .ynu-s button{color:var(--y-blue);min-height:28px}'+P+' .ynu-sum .ynu-s button:hover{text-decoration:underline}',
  P+' .ynu-dist{display:flex;height:10px;border-radius:6px;overflow:hidden;margin-top:10px;background:var(--y-soft)}',
  P+' .ynu-dist i{display:block;height:100%}',
  P+' .ynu-dist i.ynu-hat{background:repeating-linear-gradient(-45deg,#e2ded8 0 3px,transparent 3px 7px)}',
  P+' .ynu-lg{display:flex;gap:4px 14px;flex-wrap:wrap;color:var(--y-mut);font-size:12.5px;margin-top:9px}',
  P+' .ynu-lg span{white-space:nowrap}',
  P+' .ynu-lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}',
  /* liste */
  P+' .ynu-lst{padding:0;overflow:hidden}',
  P+' .ynu-hdr,'+P+' .ynu-it{display:grid;gap:14px;align-items:center;padding:10px 20px}',
  P+' .ynu-lst.ynu-lpr .ynu-hdr,'+P+' .ynu-lst.ynu-lpr .ynu-it{grid-template-columns:52px minmax(0,1.6fr) 190px minmax(140px,200px) 110px 64px 44px}',
  P+' .ynu-lst.ynu-lcp .ynu-hdr,'+P+' .ynu-lst.ynu-lcp .ynu-it{grid-template-columns:52px minmax(0,1.6fr) 140px minmax(150px,210px) 90px 82px}',
  P+' .ynu-hdr{color:var(--y-mut);font-size:12.5px;padding:14px 20px 8px}',
  P+' .ynu-r{text-align:right}',
  P+' .ynu-it{border-top:1px solid var(--y-line);cursor:pointer;min-height:72px;position:relative}',
  P+' .ynu-it:hover{background:#f6f4f0}',
  P+' .ynu-ph{width:52px;height:46px;border-radius:13px;background:var(--y-soft);display:grid;place-items:center;color:#5f5b55;overflow:hidden;flex:none}',
  P+' .ynu-ph svg{width:28px;height:28px}',
  P+' .ynu-ph.ynu-tx{color:var(--y-mut);font-size:14px}',
  P+' .ynu-ph.ynu-im{background:#fff;border:1px solid var(--y-line)}'+P+' .ynu-ph img{width:100%;height:100%;object-fit:contain}',
  /* grid kutuda height:100% satırı büyütüp görseli kesiyordu: görsel kutuya mutlak yerleşir, her zaman tamamı sığar */
  P+' .ynu-ph.ynu-im{position:relative}'+P+' .ynu-ph.ynu-im img{position:absolute;inset:0}',
  P+' .ynu-nm{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ynu-nm span{color:var(--y-mut);margin-right:7px}',
  P+' .ynu-sb{color:var(--y-mut);font-size:13px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ynu-pr{white-space:nowrap;font-size:15px}',
  P+' .ynu-pr small{display:block;color:var(--y-mut);font-size:12.5px}',
  P+' .ynu-pr.ynu-no{color:var(--y-mut);font-size:13.5px}',
  P+' .ynu-dv{display:flex;align-items:center;gap:10px;min-width:0}',
  P+' .ynu-bar{flex:1;height:8px;background:#ece9e3;border-radius:5px;position:relative;min-width:60px}',
  P+' .ynu-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:var(--y-org)}',
  P+' .ynu-bar em{position:absolute;top:-5px;bottom:-5px;width:2px;margin-left:-1px;border-radius:1px;background:var(--y-ink)}',
  P+' .ynu-dv b{min-width:52px;text-align:right;white-space:nowrap}',
  P+' .ynu-dv.ynu-dn .ynu-bar i{background:var(--y-green)}'+P+' .ynu-dv.ynu-dn b{color:var(--y-green)}',
  P+' .ynu-dv.ynu-hi .ynu-bar i{background:var(--y-red)}'+P+' .ynu-dv.ynu-hi b{color:var(--y-red)}',
  P+' .ynu-dv.ynu-eq .ynu-bar i{background:#d8d3cb}',
  P+' .ynu-dv.ynu-no{color:var(--y-mut);font-size:13.5px}',
  P+' .ynu-mg{white-space:nowrap}'+P+' .ynu-mg.ynu-lo{color:var(--y-red)}'+P+' .ynu-mg.ynu-no{color:var(--y-mut)}',
  P+' .ynu-stk{white-space:nowrap}'+P+' .ynu-stk.ynu-neg{color:var(--y-red)}'+P+' .ynu-stk.ynu-zero{color:var(--y-mut)}',
  P+' .ynu-kul{color:var(--y-ink2);white-space:nowrap}',
  P+' .ynu-ed{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;color:var(--y-ink2)}',
  P+' .ynu-ed:hover{background:var(--y-card);box-shadow:inset 0 0 0 1px var(--y-line)}',
  P+' .ynu-tag{display:inline-block;font-size:12px;padding:1px 8px;border-radius:7px;background:var(--y-soft);color:var(--y-ink2);margin-left:6px;vertical-align:1px}',
  P+' .ynu-tag.org{background:#fcecd9;color:#b8661a}',
  P+' .ynu-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 20px;border-top:1px solid var(--y-line);color:var(--y-mut);font-size:13.5px}',
  P+' .ynu-foot button{color:var(--y-blue);min-height:44px;white-space:nowrap}'+P+' .ynu-foot button:hover{text-decoration:underline}'+P+' .ynu-klf{display:none}',
  P+' .ynu-empty{padding:44px 20px;text-align:center;color:var(--y-mut)}',
  /* kart görünümü (fotoğraf tam sığar, maliyet dağılımı) */
  P+' .ynu-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;padding:16px}',
  P+' .ynu-kc{display:flex;flex-direction:column;padding:0 0 14px;border:1px solid var(--y-line);border-radius:18px;background:#fff;cursor:pointer;position:relative;min-width:0;overflow:hidden}',
  P+' .ynu-kc:hover{border-color:#cfc9bf;box-shadow:0 10px 24px -18px rgba(29,28,26,.35)}',
  P+' .ynu-kimg{aspect-ratio:2/1;background:#fff;border-bottom:1px solid var(--y-line);padding:12px 14px;position:relative;overflow:hidden}',
  P+' .ynu-kimg .ynu-ph{position:absolute;inset:12px 14px;width:auto;height:auto;border:0;border-radius:12px;margin:0}',
  P+' .ynu-kimg .ynu-ph img{position:absolute;inset:0;width:100%;height:100%}',
  P+' .ynu-kimg .ynu-ph.ynu-im{background:#fff;border:0}'+P+' .ynu-kimg .ynu-ph img{object-fit:contain;padding:0!important;border:0!important;background:#fff!important}',
  P+' .ynu-kimg .ynu-ph svg{width:56px;height:56px}',
  P+' .ynu-kimg.ynu-kno{aspect-ratio:auto;height:84px;padding:10px 14px;background:var(--y-soft)}'+P+' .ynu-kimg.ynu-kno .ynu-ph{inset:10px 14px;background:transparent;color:#a39d93}'+P+' .ynu-kimg.ynu-kno .ynu-ph svg{width:40px;height:40px}'+P+' .ynu-kimg.ynu-kno .ynu-ph.ynu-tx{font-size:22px;color:#b5aea3}',
  P+' .ynu-kcost .ynu-dv{margin-top:6px;font-size:13px}',
  P+' .ynu-khd{display:flex;align-items:flex-start;gap:8px;padding:12px 14px 0}'+P+' .ynu-khd>div{flex:1}',
  P+' .ynu-kc .ynu-ed{width:36px;height:36px;border-radius:10px;flex:none;margin:-4px -6px 0 0}',
  P+' .ynu-kc .ynu-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px}',
  P+' .ynu-kcost{margin:12px 14px 0;padding:11px 12px 10px;background:var(--y-soft);border-radius:14px}',
  P+' .ynu-kl2{color:var(--y-mut);font-size:12.5px}',
  P+' .ynu-kv{font-size:18px;white-space:nowrap}',
  P+' .ynu-kempty{color:var(--y-mut);font-size:13px;background:repeating-linear-gradient(-45deg,#efece7 0 4px,#f6f4f0 4px 9px)}',
  P+' .ynu-split{display:flex;gap:2px;height:8px;border-radius:5px;overflow:hidden;background:#e6e2dc;margin:8px 0 7px}',
  P+' .ynu-split i{display:block;height:100%;min-width:0}',
  P+' .ynu-kimg{position:relative}',
  P+' .s-m{background:var(--y-blue)}'+P+' .s-i{background:var(--y-org)}'+P+' .s-x{background:#b5aea3}'+P+' .s-d{background:#7a4b9c}'+P+' .s-h{background:#2a8a7a}',
  P+' .ynu-sptot{display:flex;flex-wrap:wrap;gap:3px 14px;margin-top:6px;padding-top:6px;border-top:1px dashed var(--y-line);font-size:12.5px;color:var(--y-mut)}'+P+' .ynu-sptot b{color:var(--y-ink)}',
  P+' .ynu-pr small.ynu-mi span{white-space:nowrap}'+P+' .ynu-pr small.ynu-mi{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:0 9px;white-space:normal}'+P+' .ynu-pr small.ynu-mt{color:var(--y-mut);font-size:11.5px}'+P+' .ynu-pr small.ynu-mt b{color:var(--y-ink2)}',
  P+' .ynu-split.ynu-sm{height:5px;margin:5px 0 3px 0;gap:1px;min-width:90px;margin-left:auto}',
  P+' .ynu-splg{display:flex;flex-wrap:wrap;gap:3px 12px;font-size:12.5px;color:var(--y-mut)}',
  P+' .ynu-splg span{white-space:nowrap}'+P+' .ynu-splg b{color:var(--y-ink2)}',
  P+' .ynu-pc{font-style:normal;font-size:11.5px;font-weight:600;color:var(--y-ink2);background:rgba(29,28,26,.07);border-radius:999px;padding:1px 6px;margin-left:5px;font-variant-numeric:tabular-nums}',
  P+' .ynu-splg i,'+P+' .ynu-lgd{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:0}',
  P+' .ynu-lgd{margin-left:2px}',
  P+' .ynu-hs{display:block;font-size:11.5px;color:var(--y-mut)}',
  P+' .ynu-grp{display:flex;align-items:baseline;gap:10px;padding:16px 20px 6px;border-top:1px solid var(--y-line);background:var(--y-soft)}'+P+' .ynu-grp span{color:var(--y-mut);font-size:13px}',
  P+' .ynu-grid .ynu-grp{grid-column:1/-1;background:none;border:0;padding:6px 2px 0;border-bottom:1px solid var(--y-line);padding-bottom:6px}'+P+' .ynu-grid .ynu-grp:not(:first-child){margin-top:8px}',
  P+' .ynu-pr small.ynu-mi{white-space:nowrap;font-size:12px}'+P+' .ynu-mi .ynu-lgd{width:7px;height:7px;margin:0 4px 0 6px}'+P+' .ynu-mi .ynu-lgd:first-child{margin-left:0}',
  P+' .ynu-kft{display:flex;justify-content:space-between;align-items:flex-end;gap:8px;padding:12px 14px 0}',
  P+' .ynu-kpr{display:flex;flex-direction:column;gap:1px;min-width:0}'+P+' .ynu-kpr b{white-space:nowrap}',
  P+' .ynu-nop{display:inline-block;margin-top:2px;padding:1px 9px;border:1px dashed #cbc4b9;border-radius:8px;color:var(--y-mut);font-size:13px;width:max-content}',
  P+' .ynu-mgc{flex:none;padding:3px 10px;border-radius:9px;background:#e4efe7;color:var(--y-green);font-size:13px;white-space:nowrap;cursor:help}',
  P+' .ynu-mgc.lo{background:#fcecd9;color:#b8661a}'+P+' .ynu-mgc.neg{background:#f8e1dc;color:var(--y-red)}',
  P+' .ynu-kav{padding:9px 14px 0}',
  P+' .ynu-avc{font-size:12.5px;color:var(--y-mut);cursor:help}'+P+' .ynu-avc::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:#cfc9bf;margin-right:6px;vertical-align:1px}',
  P+' .ynu-avc.hi{color:var(--y-red)}'+P+' .ynu-avc.hi::before{background:var(--y-red)}'+P+' .ynu-avc.dn{color:var(--y-green)}'+P+' .ynu-avc.dn::before{background:var(--y-green)}',
  /* reçeteli ürünler */
  P+' .ynu-lst.ynu-lrc .ynu-hdr,'+P+' .ynu-lst.ynu-lrc .ynu-it{grid-template-columns:72px minmax(0,1.25fr) 150px 140px minmax(200px,1.3fr) 130px;gap:16px}',
  P+' .ynu-lrc .ynu-ph{width:72px;height:50px}'+P+' .ynu-ph.ynu-tc{font-size:11.5px;letter-spacing:.02em;color:#8b867e;background:repeating-linear-gradient(-45deg,#f3f1ed 0 5px,#efece7 5px 10px)}',
  P+' .ynu-lrc .ynu-ph.ynu-im img{padding:4px}',
  P+' .c-cmp{font-size:14px;color:var(--y-ink2);white-space:nowrap}',
  P+' .ynu-lk{font-size:12.5px;color:var(--y-mut);margin-top:2px}'+P+' .ynu-lk i{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--y-green);margin-right:6px;vertical-align:1px}',
  P+' .ynu-lk.no{color:var(--y-red)}'+P+' .ynu-lk.no i{background:var(--y-red)}'+P+' .ynu-lk.na i{display:none}',
  P+' .ynu-stc{display:inline-block;padding:3px 10px;border-radius:9px;font-size:13px;white-space:nowrap}',
  P+' .ynu-stc.ok{background:#e4efe7;color:var(--y-green)}'+P+' .ynu-stc.wn{background:#fcecd9;color:#b8661a}',
  P+' .c-dist{min-width:0}'+P+' .c-dist .ynu-split{margin-top:0}',
  P+' .c-tot{white-space:nowrap}'+P+' .c-tot b{font-size:16px;display:block}'+P+' .c-tot small{display:block;color:var(--y-mut);font-size:12px}',
  P+' .ynu-n.ynu-wn{color:#b8661a}',
  P+' .ynu-foot span .ynu-lgd{margin-left:6px}',
  P+' .ynu-note{margin:4px 2px 0;color:var(--y-mut);font-size:13px}',
  '@media (prefers-reduced-motion:no-preference){'+P+' :is(.ynu-it,.ynu-kc,.ynu-b2,.ynu-cta,.ynu-cats button,.ynu-mk button,.ynu-seg button,.ynu-tabs button){transition:background-color .18s,border-color .18s,color .18s}'+P+' .ynu-bar i{transition:width .35s ease}}',
  /* dar ekran (telefon) */
  '@container ynu (max-width:900px){'+P+' .ynu-lst.ynu-lpr .ynu-hdr,'+P+' .ynu-lst.ynu-lpr .ynu-it{grid-template-columns:52px minmax(0,1.6fr) 170px minmax(110px,170px) 96px 44px}'+P+' .ynu-lst.ynu-lpr .c-mg{display:none}'+P+' .ynu-lst.ynu-lcp .ynu-hdr,'+P+' .ynu-lst.ynu-lcp .ynu-it{grid-template-columns:52px minmax(0,1.6fr) 130px minmax(120px,190px) 84px}'+P+' .ynu-lst.ynu-lcp .c-kul{display:none}'+P+' .ynu-lay{grid-template-columns:190px minmax(0,1fr)}'+P+' .ynu-sum{grid-template-columns:1.8fr 1fr 1fr}'+P+' .ynu-sum>div:nth-child(4){display:none}'+P+' .ynu-lst.ynu-lrc .ynu-hdr,'+P+' .ynu-lst.ynu-lrc .ynu-it{grid-template-columns:64px minmax(0,1.2fr) 120px 120px minmax(150px,1fr) 112px;gap:12px}'+P+' .ynu-lrc .ynu-ph{width:64px}}',
  '@container ynu (max-width:700px){',
  P+' .ynu-head{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px;align-items:stretch}',
  P+' .ynu-hx{grid-column:1/-1;margin:0}',
  P+' .ynu-h1,'+P+' .ynu-subt{display:none}'+P+' .ynu-sub{margin:0;display:none}'+P+'.ynu-m-pass .ynu-sub,'+P+'.ynu-m-vit .ynu-sub{display:flex;justify-content:flex-end}',
  P+' .ynu-tabs{display:flex;margin-top:0;width:100%}'+P+' .ynu-tabs button{flex:1 0 auto;min-height:40px;padding:0 12px}',
  P+' .ynu-kl{display:inline-flex;align-items:center;min-height:44px;margin:0}',
  P+' .ynu-acts{display:contents}',
  P+' .ynu-acts>.ynu-b2,'+P+' .ynu-acts>.ynu-cta{width:100%;padding:0 12px}',
  P+' .ynu-acts>.ynu-cta{order:2}'+P+' .ynu-acts>.ynu-b2.ynu-sec{display:none}'+P+' .ynu-acts>.ynu-b2.ynu-mn{order:1}'+P+' .ynu-acts>.ynu-cta:first-child{grid-column:1/-1}',
  P+' .ynu-menu{left:0;right:0;top:auto;bottom:auto;margin-top:4px;position:relative;grid-column:1/-1;order:4}',
  P+' .ynu-lay{grid-template-columns:1fr}',
  P+' .ynu-cats{display:none}',
  P+' .ynu-mk{display:flex}',
  P+' .ynu-tools{flex-wrap:wrap}'+P+' .ynu-tools .ynu-fld{flex-basis:100%}'+P+' .ynu-tools .ynu-seg{flex:1}'+P+' .ynu-tools .ynu-seg button{flex:1;min-height:40px}'+P+' .ynu-tools .ynu-b2{flex:1}',
  P+' .ynu-sum{grid-template-columns:1fr 1fr;padding:16px;gap:14px 0}',
  P+' .ynu-sum>div:first-child{grid-column:1/-1}'+P+' .ynu-sum>div:nth-child(2){padding-left:0;border:0}'+P+' .ynu-sum>div:nth-child(4){display:none}',
  P+' .ynu-sum .ynu-n{font-size:22px}',
  P+' .ynu-hdr{display:none}',
  P+' .ynu-lst.ynu-lpr .ynu-it,'+P+' .ynu-lst.ynu-lcp .ynu-it{grid-template-columns:48px minmax(0,1fr) auto;gap:4px 12px;padding:14px 16px;align-items:start}',
  P+' .ynu-it .ynu-ph{grid-row:1/4;width:48px;height:48px}',
  P+' .ynu-it .c-nm{grid-column:2;grid-row:1/3}',
  P+' .ynu-it .c-pr{grid-column:3;grid-row:1/3}',
  P+' .ynu-it .ynu-dv{grid-column:2/-1;grid-row:3;margin-top:6px}',
  P+' .ynu-it .ynu-dv.ynu-no{margin-top:2px}',
  P+' .ynu-it .c-cost{grid-column:3;grid-row:1/3}',
  P+' .ynu-lst.ynu-lpr .ynu-it .c-pr{display:none}',
  P+' .ynu-it .c-mg,'+P+' .ynu-it .c-stk,'+P+' .ynu-it .c-kul{display:none}',
  P+' .ynu-it .ynu-ed{display:none}',
  P+' .ynu-it .ynu-pr{font-size:15px}',
  P+' .ynu-it .ynu-mob{display:block}',
  P+' .ynu-foot{flex-direction:column;align-items:flex-start;gap:2px;padding:12px 16px}'+P+' .ynu-klf{display:inline-flex}',
  P+' .ynu-grid{grid-template-columns:1fr 1fr;gap:10px;padding:10px}',
  P+' .ynu-kimg{padding:8px}'+P+' .ynu-khd{padding:10px 10px 0}'+P+' .ynu-kcost{margin:10px 8px 0;padding:9px 9px 8px}'+P+' .ynu-kft{padding:10px 10px 0;flex-direction:column;align-items:flex-start}'+P+' .ynu-kav{padding:8px 10px 0}'+P+' .ynu-kc{padding-bottom:12px}',
  P+' .ynu-kv{font-size:16px}'+P+' .ynu-splg{font-size:11.5px;gap:2px 8px}'+P+' .ynu-kc .ynu-ed{display:none}',
  P+' .ynu-lst.ynu-lrc .ynu-it{grid-template-columns:64px minmax(0,1fr) auto;grid-template-areas:"ph nm tot" "ph cmp st" "dist dist dist";gap:6px 12px;padding:14px 16px;align-items:start}',
  P+' .ynu-lrc .ynu-it .ynu-ph{grid-area:ph;width:64px;height:52px}'+P+' .ynu-lrc .c-nm{grid-area:nm}'+P+' .ynu-lrc .c-tot{grid-area:tot}'+P+' .ynu-lrc .c-cmp{grid-area:cmp;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-size:13px}'+P+' .ynu-lrc .c-cmp .ynu-lk{margin:0}'+P+' .ynu-lrc .c-st{grid-area:st;justify-self:end}'+P+' .ynu-lrc .c-dist{grid-area:dist;margin-top:4px;padding-top:9px;border-top:1px dashed var(--y-line)}',
  P+' .ynu-lrc .ynu-stc{font-size:12px;padding:2px 8px}'+P+' .c-tot b{font-size:15px}',
  '}',
  P+' .smx{display:none}',
  '@container ynu (max-width:700px){'+P+' .lgx{display:none}'+P+' .smx{display:inline}}',
  P+' .ynu-bot{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-top:6px}',
  P+' .ynu-mob{display:none;color:var(--y-mut);font-size:12.5px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '#ynuback{display:flex;justify-content:flex-end;margin:0 0 10px}',
  '#ynuback button{appearance:none;border:1px solid #e2ded8;background:#fbfaf8;color:#2f5fd8;border-radius:14px;min-height:44px;padding:0 16px;cursor:pointer;font:inherit;text-transform:none}'
  ].join("\n");

  /* ---- durum ---- */
  var shown=60, lastKey="", view=ls(KEY_VW)||"liste", sorts={pr:"kod",cp:"ad",rz:"model"}, menuOpen=false, busy=false, pend=0;
  try{var so=JSON.parse(ls(KEY_SR)||"{}"); if(so.pr)sorts.pr=so.pr; if(so.cp)sorts.cp=so.cp; if(so.rz)sorts.rz=so.rz}catch(e){}
  var SORTS={rz:[["model","Model"],["kod","Kod"],["maliyet","Maliyet"],["marj","Kâr marjı"],["fark","Ortalamadan sapma"]],pr:[["kod","Kod"],["maliyet","Maliyet"],["marj","Kâr marjı"],["fark","Ortalamadan sapma"]],cp:[["ad","Ad"],["artis","Artış oranı"],["fiyat","Fiyat"]]};
  var TABS=[["prTabP","prod"],["prTabR","rec"],["prTabC","comp"],["prTabH","raw"],["prTabF","pl"]];

  function curTab(){var t="prod"; TABS.forEach(function(x){var b=$(x[0]); if(b&&b.getAttribute("aria-pressed")==="true")t=x[1]}); return t}
  function chips(){
    var f=$("prfilt"); if(!f)return [];
    return [].slice.call(f.querySelectorAll("button[data-prcat],button[data-prccat],button[data-prrf]")).map(function(b){
      var at=b.hasAttribute("data-prcat")?"data-prcat":b.hasAttribute("data-prrf")?"data-prrf":"data-prccat", i=b.querySelector("i"), n=i?i.textContent:"";
      var l=b.textContent; if(n&&l.slice(-n.length)===n)l=l.slice(0,-n.length);
      if(at==="data-prrf")l=l.replace(/^[^0-9A-Za-zÇĞİÖŞÜçğıöşü]+/,"");
      return {at:at,v:b.getAttribute(at),l:l.trim(),n:n,on:b.getAttribute("aria-pressed")==="true"};
    });
  }
  function hasVitrin(){var f=$("prfilt"); return !!(f&&f.querySelector("[data-rzview]"))}
  function q(){var s=$("prsearch"); return s?fold(String(s.value||"").trim()):""}
  function orig(id){var b=$(id); if(b)b.click()}
  function visible(id){var b=$(id); return !!(b&&!b.hidden)}

  function mode(){
    var t=curTab();
    if(t==="comp")return "cp";
    if(t==="rec")return "rc";
    if(t==="prod"&&window.__DIV!=="civata"){if(view==="vitrin"&&hasVitrin())return "vit"; return "pr"}
    return "pass";
  }

  /* ---- iskelet ---- */
  function ensure(){
    var pr=$("prods"); if(!pr)return null;
    if(!$("ynu-css")){var st=D.createElement("style"); st.id="ynu-css"; st.textContent=CSS; D.head.appendChild(st)}
    var el=$("ynu");
    if(!el){
      el=D.createElement("div"); el.id="ynu";
      el.innerHTML='<div class="ynu-head"><div class="ynu-hx"><div class="ynu-h1">Ürünlerim</div><div class="ynu-sub" id="ynu-sub"></div><div class="ynu-tabs" role="group" aria-label="Ürünler ve bileşenler" id="ynu-tabs"></div></div><div class="ynu-acts" id="ynu-acts"></div></div>'+
        '<div class="ynu-mk" role="group" aria-label="Kategoriler" id="ynu-mk"></div>'+
        '<div class="ynu-lay" id="ynu-lay"><aside class="ynu-card ynu-cats" id="ynu-cats" aria-label="Kategoriler"></aside><div style="min-width:0">'+
        '<div class="ynu-tools" id="ynu-tools"><label class="ynu-fld">'+SV.srch+'<input type="search" id="ynu-q" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Ara"><button type="button" class="ynu-qx" id="ynu-qx" aria-label="Aramayı temizle" title="Aramayı temizle" hidden>'+SV.x+'</button><span class="ynu-cnt" id="ynu-cnt"></span></label><div class="ynu-seg" role="group" aria-label="Görünüm" id="ynu-vw"></div><button type="button" class="ynu-b2" id="ynu-sort"></button></div>'+
        '<section class="ynu-card ynu-sum" id="ynu-sum"></section><section class="ynu-card ynu-lst" id="ynu-lst"></section>'+
        '</div></div><div class="ynu-bot"><div class="ynu-note" id="ynu-note"></div></div>';
      pr.insertBefore(el,pr.firstChild);
      $("ynu-q").addEventListener("input",function(){qxSync(); var s=$("prsearch"); if(!s)return; s.value=this.value; shown=60; try{s.dispatchEvent(new Event("input",{bubbles:true}))}catch(e){} schedule()});
      /* arama temizle (✕) ve Esc: yazıyı siler, filtreyi yeniden çalıştırır, odak aramada kalır */
      $("ynu-qx").addEventListener("click",function(e){e.preventDefault(); e.stopPropagation(); qClear()});
      $("ynu-q").addEventListener("keydown",function(e){if(e.key==="Escape"&&this.value){e.preventDefault(); e.stopPropagation(); qClear()}});
      el.addEventListener("click",onClick);
      el.addEventListener("keydown",function(e){
        if(e.key==="Escape"&&menuOpen){menuOpen=false; paintActs(); var m=$("ynu-more"); if(m)m.focus(); return}
        var t=e.target; if((e.key==="Enter"||e.key===" ")&&t&&t.classList&&(t.classList.contains("ynu-it")||t.classList.contains("ynu-kc"))&&t===e.target){e.preventDefault(); t.click()}
      });
      D.addEventListener("click",function(e){if(!menuOpen)return; var a=$("ynu-acts"), p=e.composedPath?e.composedPath():[]; if(a&&p.indexOf(a)<0&&!a.contains(e.target)){menuOpen=false; paintActs()}});
    }
    return el;
  }
  function qxSync(){var i=$("ynu-q"), x=$("ynu-qx"); if(i&&x)x.hidden=!i.value}
  function qClear(){var i=$("ynu-q"); if(!i)return; i.value=""; try{i.dispatchEvent(new Event("input",{bubbles:true}))}catch(e){} qxSync(); try{i.focus({preventScroll:true})}catch(e){i.focus()}}
  function ensureBack(on){
    var pr=$("prods"), b=$("ynuback");
    if(!on){if(b)b.remove(); return}
    if(!b&&pr){b=D.createElement("div"); b.id="ynuback"; b.innerHTML='<button type="button">Yeni görünüme dön</button>'; pr.insertBefore(b,pr.firstChild);
      b.querySelector("button").addEventListener("click",function(){ls(KEY_KL,null); schedule()})}
  }

  function onClick(e){
    var t=e.target.closest&&e.target.closest("[data-ynu]"); if(!t)return;
    var a=t.getAttribute("data-ynu"), v=t.getAttribute("data-v")||"";
    if(a==="edit"){e.stopPropagation(); try{UDY.act.openProduct(v)}catch(x){} return}
    if(a==="info"){e.stopPropagation(); e.preventDefault(); hvShow(t.closest("[data-prview]"),v,true); return}
    if(a==="zoom"){e.stopPropagation(); e.preventDefault(); try{window.udZoomProduct(v)}catch(x){} return}
    if(a==="tab"){orig(v); shown=60; return}
    if(a==="orig"){menuOpen=false; orig(v); paintActs(); return}
    if(a==="tool"){menuOpen=false; paintActs(); var tb=toolList()[+v]; if(tb)tb.b.click(); return}
    if(a==="more"){menuOpen=!menuOpen; paintActs(); if(menuOpen){var f=D.querySelector("#ynu-menu button"); if(f)f.focus()} return}
    if(a==="klasik"){ls(KEY_KL,"1"); schedule(); return}
    if(a==="view"){view=v; ls(KEY_VW,v); if(v==="vitrin"){var rb=D.querySelector('#prfilt [data-rzview="vitrin"]'); if(rb&&rb.getAttribute("aria-pressed")!=="true"){rb.click(); return}} schedule(); return}
    if(a==="sort"){var m=sortKey(), L=SORTS[m], i=0; L.forEach(function(x,j){if(x[0]===sorts[m])i=j}); sorts[m]=L[(i+1)%L.length][0]; ls(KEY_SR,JSON.stringify(sorts)); schedule(); return}
    if(a==="more-rows"){shown+=60; schedule(); return}
    if(a==="newcat"){try{window.prNewFor(+v)}catch(x){} return}
    if(a==="pullcat"){try{window.prPullCat(+v,t).then(function(n){if(n>0)schedule()})}catch(x){} return}
  }

  /* ---- araçlar (orijinal düğmeler) ---- */
  function toolList(){
    var out=[]; function add(b,l){if(b&&!b.hidden)out.push({b:b,l:(l||b.textContent||"").replace(/^[^0-9A-Za-zÇĞİÖŞÜçğıöşü+]+/,"").trim()})}
    var tab=curTab();
    if(tab==="prod"||tab==="rec")add($("primp"));
    add($("prgram")); add($("prekb"));
    var s=D.querySelector("#prods .prsetb"); if(s)[].slice.call(s.querySelectorAll("button,label")).forEach(function(b){add(b)});
    return out.filter(function(x){return x.l});
  }
  function paintActs(){
    var A=$("ynu-acts"); if(!A)return; var m=mode(), h="";
    if(visible("prdata")&&curTab()==="comp")h+='<button type="button" class="ynu-b2 ynu-sec" data-ynu="orig" data-v="prdata">Fiyat listesi yükle</button>';
    else if(visible("primp"))h+='<button type="button" class="ynu-b2 ynu-sec" data-ynu="orig" data-v="primp">Siparişlerden getir</button>';
    var tl=toolList();
    if(tl.length)h+='<button type="button" class="ynu-b2 ynu-mn" id="ynu-more" data-ynu="more" aria-expanded="'+menuOpen+'" aria-haspopup="true">'+SV.more+'Araçlar</button>';
    if(visible("prcnew"))h+='<button type="button" class="ynu-cta" data-ynu="orig" data-v="prcnew">'+SV.plus+'Yeni bileşen</button>';
    else if(visible("prhnew"))h+='<button type="button" class="ynu-cta" data-ynu="orig" data-v="prhnew">'+SV.plus+'Yeni hammadde</button>';
    else if(visible("prnew"))h+='<button type="button" class="ynu-cta" data-ynu="orig" data-v="prnew">'+SV.plus+'<span class="lgx">Yeni ürün / maliyet</span><span class="smx">Yeni ürün</span></button>';
    if(tl.length)h+='<div class="ynu-menu" id="ynu-menu" role="menu"'+(menuOpen?'':' hidden')+'>'+tl.map(function(x,i){return '<button type="button" role="menuitem" data-ynu="tool" data-v="'+i+'">'+esc(x.l)+'</button>'}).join("")+'</div>';
    A.innerHTML=h; void m;
  }

  /* ---- Rozet: model sırası (tek yardımcı). Klasik, Orkide, Menekşe, Irmak, Açılı Irmak, Kare, sonra diğerleri alfabetik;
     aynı modelin renkleri art arda: Krom, Sarı, Paslanmaz, sonra diğerleri alfabetik. ---- */
  var RZ_M=["klasik","orkide","menekse","irmak","acili irmak","kare"], RZ_C=["krom","sari","paslanmaz"];
  var RZ_CW=["krom","sari","paslanmaz","siyah","saten","beyaz","altin","gumus","bronz","antik","mat","parlak","nikel","kirmizi","mavi","yesil"], RZ_SKIP=["celik","dkp","alm","aluminyum","rozet","tas","pul","vida"];
  function isRz(){return window.__DIV==="rozet"}
  function sortKey(){var m=mode(); return m==="cp"?"cp":isRz()?"rz":"pr"}
  function rzModel(p){
    var tk=String(p.name||p.code||"").split(/\s+/).filter(Boolean), col=[], mdl=[];
    tk.forEach(function(t){var f=fold(t); if(RZ_CW.indexOf(f)>-1)col.push(t); else if(RZ_SKIP.indexOf(f)<0)mdl.push(t)});
    var m=mdl.join(" ")||"Diğer";
    return {m:m,mf:fold(m),c:col.join(" "),cf:fold(col.join(" "))};
  }
  function rzRank(mf){var i=RZ_M.indexOf(mf); return i<0?99:i}
  function rzCmp(a,b){
    var x=rzModel(a), y=rzModel(b), ca=(+a.cat||0), cb=(+b.cat||0);
    if(ca!==cb)return ca-cb;
    var r=rzRank(x.mf)-rzRank(y.mf); if(r)return r;
    if(x.mf!==y.mf)return x.m.localeCompare(y.m,"tr");
    var ia=RZ_C.indexOf(x.cf), ib=RZ_C.indexOf(y.cf); ia=ia<0?9:ia; ib=ib<0?9:ib; if(ia!==ib)return ia-ib;
    return x.c.localeCompare(y.c,"tr")||String(a.code||"").localeCompare(String(b.code||""),"tr",{numeric:true});
  }
  /* Vitrin (uygulamanın rzGroups'u) yalnızca Yeni Sakin'de bu sırayı kullanır */
  window.__yuRz={cmp:rzCmp,on:function(){return isB()&&isRz()},groups:function(ord){
    ord.forEach(function(g){g.vars.sort(function(a,b){return rzCmp(a.p,b.p)})});
    ord.sort(function(a,b){return rzCmp(a.vars[0].p,b.vars[0].p)});
  }};
  function rzHead(list,i){
    var m=rzModel(list[i].p), pv=i?rzModel(list[i-1].p):null, cat=+list[i].p.cat||0;
    if(pv&&pv.mf===m.mf&&(+list[i-1].p.cat||0)===cat)return "";
    var n=0; for(var j=i;j<list.length&&rzModel(list[j].p).mf===m.mf&&(+list[j].p.cat||0)===cat;j++)n++;
    return '<div class="ynu-grp"><b>'+esc(m.m)+'</b><span>'+(list[i].cat?esc(list[i].cat)+' · ':'')+int(n)+' ürün</span></div>';
  }

  /* ---- ürün satırları ---- */
  function prodRows(){
    var ch=chips(), on=ch.filter(function(c){return c.on})[0], k=on?+on.v:-1, qq=q(), favs=[];
    try{favs=JSON.parse(localStorage.getItem("ud_pfav")||"[]")||[]}catch(e){}
    var cn={}, CD=window.PR_CATDEF; ch.forEach(function(c){if(+c.v>=0)cn[c.v]=c.l}); if(CD&&CD.cats)CD.cats.forEach(function(l,i){if(!cn[i])cn[i]=l});
    var pm=priceMap();
    var all=(UDY.products||[]).map(function(p){
      var parts=p.parts||[], c=prodCost(parts), pr=pm[fold(p.code||"").trim()]||null;
      return {p:p,c:c,b:brk(parts),n:parts.length,pr:pr,mg:(pr&&c>0)?(pr.v-c)/pr.v*100:null,cat:cn[String(p.cat||0)]||""};
    });
    var list=all.filter(function(r){var p=r.p;
      if(k===-2&&r.n)return false; if(k===-3&&favs.indexOf(p.id)<0)return false; if(k>=0&&(p.cat||0)!==k)return false; if(k===-10&&(+p.cat||0)>3)return false;
      return !qq||tok([p.code,p.name,p.cust,p.oem,p.veh,p.raf].join(" "),qq)});
    return {all:all,list:list,cat:on?on.l:"Hepsi",k:k};
  }
  function klc(p){try{return window.prKlChips?window.prKlChips(p):""}catch(e){return ""}}
  function avg(a){return a.length?a.reduce(function(s,x){return s+x},0)/a.length:0}
  function prTitle(p){var rz=window.__DIV==="rozet"; return rz?{c:"",n:p.name||p.code||"—"}:{c:p.code||"—",n:p.name||""}}

  function paintProd(){
    var d=prodRows(), list=d.list, cs=list.filter(function(r){return r.c>0}).map(function(r){return r.c}), av=avg(cs), sc=Math.max(av*2,0.01);
    var srt=sorts[sortKey()], grpOn=srt==="model"&&isRz();
    if(grpOn)list=list.slice().sort(function(a,b){return rzCmp(a.p,b.p)});
    else if(srt==="maliyet")list=list.slice().sort(function(a,b){return b.c-a.c});
    else if(srt==="marj")list=list.slice().sort(function(a,b){return (a.mg==null?1e9:a.mg)-(b.mg==null?1e9:b.mg)});
    else if(srt==="fark")list=list.slice().sort(function(a,b){return Math.abs(b.c-av)-Math.abs(a.c-av)});
    $("ynu-cnt").textContent=int(list.length)+" ürün";
    /* özet */
    var all=d.list, nRec=all.filter(function(r){return r.n}).length, nNo=all.length-nRec, nPr=all.filter(function(r){return r.mg!=null}).length,
      nHi=all.filter(function(r){return r.c>0&&av>0&&r.c>av*1.25}).length, mgs=all.filter(function(r){return r.mg!=null}).map(function(r){return r.mg});
    var byCat={}; d.all.forEach(function(r){if(r.c>0&&r.cat){(byCat[r.cat]=byCat[r.cat]||[]).push(r.c)}});
    var top=Object.keys(byCat).map(function(c){return {c:c,a:avg(byCat[c]),n:byCat[c].length}}).sort(function(a,b){return b.a-a.a})[0];
    var T=Math.max(all.length,1), w=function(n){return (n/T*100).toFixed(2)+"%"};
    var nRecNoPr=nRec-nPr; if(nRecNoPr<0)nRecNoPr=0;
    var noChip=chips().filter(function(c){return c.v==="-2"})[0];
    $("ynu-sum").innerHTML=
      '<div><div class="ynu-l">'+(d.cat==="Hepsi"?"Reçete maliyeti":esc(d.cat)+" · reçete maliyeti")+'</div><div class="ynu-n">'+(cs.length?"Ortalama "+tl(av):"Maliyet yok")+'</div>'+
      '<div class="ynu-dist" aria-hidden="true"><i style="width:'+w(nPr)+';background:var(--y-blue)"></i><i style="width:'+w(nRecNoPr)+';background:var(--y-org)"></i><i class="ynu-hat" style="width:'+w(nNo)+'"></i></div>'+
      '<div class="ynu-lg"><span><i style="background:var(--y-blue)"></i>'+int(nPr)+' fiyatı bilinen</span><span><i style="background:var(--y-org)"></i>'+int(nRecNoPr)+' yalnız maliyetli</span><span><i style="background:#e2ded8"></i>'+int(nNo)+' reçetesiz</span></div></div>'+
      '<div><div class="ynu-l">Ortalamanın üstünde</div><div class="ynu-n">'+int(nHi)+'</div><div class="ynu-s">%25’ten fazla pahalı</div></div>'+
      '<div><div class="ynu-l">Reçetesi yok</div><div class="ynu-n">'+int(nNo)+'</div><div class="ynu-s">'+(noChip&&nNo?'<button type="button" data-prcat="-2">Reçete gir</button>':(all.length?"%"+Math.round(nRec/T*100)+" reçeteli":"—"))+'</div></div>'+
      '<div><div class="ynu-l">'+(mgs.length?"Ortalama kâr marjı":"En maliyetli kategori")+'</div><div class="ynu-n">'+(mgs.length?"%"+Math.round(avg(mgs)):(top?esc(top.c):"—"))+'</div><div class="ynu-s">'+(mgs.length?int(mgs.length)+" fiyatlı üründe":(top?"ortalama "+tl(top.a)+", "+top.n+" ürün":""))+'</div></div>';
    /* liste */
    var L=$("ynu-lst"); L.className="ynu-card ynu-lst ynu-lpr";
    if(!list.length){
      var catEmpty=(d.k>=0||d.k===-10)&&!q()&&typeof window.prNewFor==="function";
      L.innerHTML=catEmpty?'<div class="ynu-empty ynu-ce nocap"><b>Henüz ürün yok</b><span>'+esc(d.cat)+' kategorisinde kayıtlı ürün yok.</span><button type="button" class="ynu-cta" data-ynu="newcat" data-v="'+d.k+'">'+SV.plus+'Ürün ekle</button>'+(function(){var n=typeof window.prPullCount==="function"&&d.k>=4?window.prPullCount(d.k):0; return n?'<button type="button" class="ynu-cta ynu-cta2" data-ynu="pullcat" data-v="'+d.k+'">Bileşenlerden çek ('+n+')</button><span class="ynu-ph">Bileşenler listesindeki '+n+' kalem tek parça ürün kartı olur; sadece hammadde ve işçiliğini girersin. Kaydedince maliyeti bileşenin fiyatına yazılır.</span>':''})()+'</div>'
        :'<div class="ynu-empty">'+((UDY.products||[]).length?"Eşleşen ürün yok.":"Henüz ürün kartı yok. “Yeni ürün / maliyet” ile ekleyebilirsin.")+'</div>'; $("ynu-note").textContent=""; return}
    var rows=list.slice(0,shown); HOV={}; list.forEach(function(r){HOV[r.p.id]=r});
    function bar(r){
      if(!(r.c>0))return '<div class="ynu-dv ynu-no">'+(r.n?"Maliyet hesaplanamadı":"Reçete yok")+'</div>';
      var df=av>0?(r.c/av-1)*100:0, cl=df>25?"ynu-hi":df<-25?"ynu-dn":"";
      return '<div class="ynu-dv '+cl+'" title="Ortalama '+esc(tl(av))+'"><div class="ynu-bar"><i style="width:'+Math.min(100,r.c/sc*100).toFixed(1)+'%"></i><em style="left:50%"></em></div><b>'+(Math.abs(df)<1?"ort.":(df>0?"+":"−")+pct(df))+'</b></div>';
    }
    function sub(r){return [r.cat,r.p.cust].filter(Boolean).join(", ")||(r.n?r.n+" parça":"Bilgi girilmedi")}
    function price(r){return r.pr?'<div class="ynu-pr">'+tl(r.pr.v)+'<small>'+esc(r.pr.s)+'</small></div>':'<div class="ynu-pr ynu-no">fiyat yok</div>'}
    function cost(r){return r.c>0?'<div class="ynu-pr" title="'+esc(segTxt(r.b))+' · Toplam malzeme '+n2(r.b.mat)+' ₺ · Toplam işçilik '+n2(r.b.isc)+' ₺">'+tl(r.c)+split(r.b,"ynu-sm")+'<small class="ynu-mi">'+segs(r.b).map(function(x){return '<span><i class="ynu-lgd '+x[0]+'"></i>'+x[2]+' '+n2(x[3])+'</span>'}).join("")+'</small><small class="ynu-mi ynu-mt">Malzeme <b>'+n2(r.b.mat)+'</b> · İşçilik <b>'+n2(r.b.isc)+'</b></small></div>':'<div class="ynu-pr ynu-no">—</div>'}
    var h;
    function avTag(r){
      if(!(r.c>0)||!(av>0))return "";
      var df=(r.c/av-1)*100, cl=df>25?"hi":df<-25?"dn":"eq", tx=Math.abs(df)<1?"Ortalama maliyette":("Ortalamanın "+pct(df)+" "+(df>0?"üstünde":"altında"));
      return '<span class="ynu-avc '+cl+'" title="Bu listenin ortalama maliyeti '+esc(tl(av))+'. Bu ürün '+esc(tl(r.c))+'.">'+tx+'</span>';
    }
    if(view==="kart"){
      h='<div class="ynu-grid">'+rows.map(function(r,ri){var t=prTitle(r.p), b=r.b, gh=grpOn?rzHead(list,ri):"";
        var cost=r.c>0?'<div class="ynu-kcost"><div class="ynu-row"><span class="ynu-kl2">Maliyet</span><b class="ynu-kv">'+tl(r.c)+'</b></div>'+split(b)+splitLg(b)+'</div>'
          :'<div class="ynu-kcost ynu-kempty">'+(r.n?"Maliyet hesaplanamadı: parça fiyatları eksik":"Reçete girilmemiş")+'</div>';
        var price=r.pr?'<div class="ynu-kpr"><span class="ynu-kl2">Satış fiyatı</span><b>'+tl(r.pr.v)+'</b></div>'+(r.mg!=null?'<span class="ynu-mgc'+(r.mg<0?' neg':r.mg<10?' lo':'')+'" title="Kâr marjı = (satış fiyatı − maliyet) ÷ satış fiyatı">Marj '+(r.mg<0?"−":"")+'%'+Math.abs(Math.round(r.mg))+'</span>':'')
          :'<div class="ynu-kpr"><span class="ynu-kl2">Satış fiyatı</span><span class="ynu-nop">Fiyat yok</span></div>';
        return gh+'<div class="ynu-kc" role="button" tabindex="0" data-prview="'+esc(r.p.id)+'" aria-label="'+esc((t.c+" "+t.n).trim())+' aç">'+
          '<div class="ynu-kimg">'+tile(r.p.th||(window.pcDrawSrc?window.pcDrawSrc(r.p):""),r.cat+" "+r.p.name,t.c||t.n,0,r.p.th?r.p.id:"")+(r.p.th?'<button type="button" class="zvmag" data-ynu="zoom" data-v="'+esc(r.p.id)+'" aria-label="'+esc(t.c||t.n)+' görselini büyüt" title="Görseli büyüt">🔍</button>':'')+'</div>'+
          '<div class="ynu-khd"><div style="min-width:0"><div class="ynu-nm">'+(t.c?'<span>'+esc(t.c)+'</span>':'')+'<b>'+esc(t.n||"—")+'</b></div><div class="ynu-sb">'+esc(sub(r))+'</div>'+klc(r.p)+'</div>'+
          '<button type="button" class="ynu-inf" data-ynu="info" data-v="'+esc(r.p.id)+'" aria-label="'+esc(t.c||t.n)+' özeti" title="Özet">i</button><button type="button" class="ynu-ed" data-ynu="edit" data-v="'+esc(r.p.id)+'" aria-label="'+esc(t.c||t.n)+' düzenle" title="Düzenle">'+SV.edit+'</button></div>'+
          cost+'<div class="ynu-kft">'+price+'</div>'+(avTag(r)?'<div class="ynu-kav">'+avTag(r)+'</div>':'')+'</div>'}).join("")+'</div>';
    }else{
      h='<div class="ynu-hdr"><span></span><span>Ürün</span><span class="ynu-r c-cost">Maliyet <small class="ynu-hs">kalem kırılımı</small></span><span>Ortalamaya göre</span><span class="ynu-r c-pr">Satış fiyatı</span><span class="ynu-r c-mg">Marj</span><span></span></div>'+
        rows.map(function(r,ri){var t=prTitle(r.p);
          return (grpOn?rzHead(list,ri):"")+'<div class="ynu-it" role="button" tabindex="0" data-prview="'+esc(r.p.id)+'" aria-label="'+esc((t.c+" "+t.n).trim())+' aç">'+tile(r.p.th||(window.pcDrawSrc?window.pcDrawSrc(r.p):""),r.cat+" "+r.p.name,t.c||t.n,0,r.p.th?r.p.id:"")+
            '<div class="c-nm" style="min-width:0"><div class="ynu-nm">'+(t.c?'<span>'+esc(t.c)+'</span>':'')+'<b>'+esc(t.n||"—")+'</b></div><div class="ynu-sb">'+esc(sub(r))+'</div>'+klc(r.p)+
            '<div class="ynu-mob">'+(r.pr?"Fiyat "+tl(r.pr.v)+(r.mg!=null?" · marj "+(r.mg<0?"−":"")+"%"+Math.abs(Math.round(r.mg)):""):"Satış fiyatı yok")+'</div></div>'+
            '<div class="ynu-r c-cost">'+cost(r)+'</div>'+bar(r)+
            '<div class="ynu-r c-pr">'+price(r)+'</div>'+
            '<div class="ynu-r c-mg"><span class="ynu-mg'+(r.mg==null?' ynu-no':r.mg<10?' ynu-lo':'')+'">'+(r.mg==null?"—":(r.mg<0?"−":"")+"%"+Math.abs(Math.round(r.mg)))+'</span></div>'+
            '<button type="button" class="ynu-inf" data-ynu="info" data-v="'+esc(r.p.id)+'" aria-label="'+esc(t.c||t.n)+' özeti" title="Özet">i</button><button type="button" class="ynu-ed" data-ynu="edit" data-v="'+esc(r.p.id)+'" aria-label="'+esc((t.c||t.n))+' düzenle" title="Düzenle">'+SV.edit+'</button></div>'}).join("");
    }
    h+='<div class="ynu-foot"><span>'+(view==="kart"?'Renkli çubuk maliyetin dağılımı: '+(hasDov()?'<i class="ynu-lgd s-d"></i>dövme, ':'')+'<i class="ynu-lgd s-h"></i>hammadde, <i class="ynu-lgd s-m"></i>satın alınan, <i class="ynu-lgd s-i"></i>işçilik, <i class="ynu-lgd s-x"></i>masraf. Ortalama maliyet '+tl(av)+'.':'Çubuktaki siyah çizgi bu listenin ortalama maliyeti ('+tl(av)+'). Kırmızı: ortalamanın belirgin üstü.')+'</span>'+
      (list.length>rows.length?'<button type="button" data-ynu="more-rows">'+int(rows.length)+' / '+int(list.length)+' gösteriliyor, devamı</button>':'<span>'+int(list.length)+' ürün</span>')+'<button type="button" class="ynu-kl ynu-klf" data-ynu="klasik">Klasik görünüm</button></div>';
    L.innerHTML=h;
    $("ynu-note").textContent="Satış fiyatı: açık bölümün kataloğundaki birim fiyat, yoksa ürünün son siparişindeki birim fiyat.";
  }

  /* ---- bileşen satırları ---- */
  function compPaint(){
    var ch=chips(), on=ch.filter(function(c){return c.on})[0], cat=on?on.v:"", qq=q(), M=UDY.materials||[], P0=UDY.products||[];
    var use={}, img={}; P0.forEach(function(p){var seen={}; (p.parts||[]).forEach(function(x){if(x&&x.m){if(!seen[x.m]){use[x.m]=(use[x.m]||0)+1; seen[x.m]=1} if(x.th&&!img[x.m])img[x.m]=x.th}})});
    function chg(m){return (+m.p>0&&+m.p5>0)?(m.p/m.p5-1)*100:null}
    var scope=M.filter(function(m){return !cat||(m.cat||"Diğer")===cat});
    var list=scope.filter(function(m){return !qq||tok([m.name,m.cat,m.sup].join(" "),qq)});
    var chs=M.map(chg).filter(function(x){return x!==null}), av=avg(chs);
    var srt=sorts.cp;
    if(srt==="artis")list=list.slice().sort(function(a,b){var x=chg(a),y=chg(b); return (y==null?-1e9:y)-(x==null?-1e9:x)});
    else if(srt==="fiyat")list=list.slice().sort(function(a,b){return (+b.p||0)-(+a.p||0)});
    $("ynu-cnt").textContent=int(list.length)+" bileşen";
    var up=0,dn=0,eq=0,np=0,nopr=0; scope.forEach(function(m){var c=chg(m); if(!(+m.p>0))nopr++; if(c===null)np++; else if(Math.round(c)>0)up++; else if(Math.round(c)<0)dn++; else eq++});
    var sav=avg(scope.map(chg).filter(function(x){return x!==null}));
    var bc={}; M.forEach(function(m){var c=chg(m); if(c!==null){var k=m.cat||"Diğer"; (bc[k]=bc[k]||[]).push(c)}});
    var top=Object.keys(bc).map(function(k){return {k:k,a:avg(bc[k]),n:bc[k].length}}).sort(function(a,b){return b.a-a.a})[0];
    var T=Math.max(scope.length,1), w=function(n){return (n/T*100).toFixed(2)+"%"};
    $("ynu-sum").innerHTML=
      '<div><div class="ynu-l">Geçen yıla göre fiyat'+(cat?" · "+esc(cat):"")+'</div><div class="ynu-n">'+(up+dn+eq?"Ortalama %"+Math.abs(Math.round(sav))+(Math.round(sav)>0?" artış":Math.round(sav)<0?" düşüş":" değişim"):"Karşılaştırma yok")+'</div>'+
      '<div class="ynu-dist" aria-hidden="true"><i style="width:'+w(up)+';background:var(--y-org)"></i><i style="width:'+w(dn)+';background:var(--y-green)"></i><i style="width:'+w(eq)+';background:#d8d3cb"></i><i class="ynu-hat" style="width:'+w(np)+'"></i></div>'+
      '<div class="ynu-lg"><span><i style="background:var(--y-org)"></i>'+int(up)+' zamlı</span><span><i style="background:var(--y-green)"></i>'+int(dn)+' indirimli</span><span><i style="background:#d8d3cb"></i>'+int(eq)+' aynı</span><span><i style="background:#ebe7e1"></i>'+int(np)+' karşılaştırılamaz</span></div></div>'+
      '<div><div class="ynu-l">Zamlı bileşen</div><div class="ynu-n">'+int(up)+'</div><div class="ynu-s">%'+Math.round(up/T*100)+'</div></div>'+
      '<div><div class="ynu-l">Fiyatı girilmemiş</div><div class="ynu-n">'+int(nopr)+'</div><div class="ynu-s">'+(nopr?"Satıra dokunup gir":"Hepsi fiyatlı")+'</div></div>'+
      '<div><div class="ynu-l">En çok artan kategori</div><div class="ynu-n">'+(top?esc(top.k):"—")+'</div><div class="ynu-s">'+(top?"ortalama %"+Math.round(top.a)+", "+top.n+" kalem":"")+'</div></div>';
    var L=$("ynu-lst"); L.className="ynu-card ynu-lst ynu-lcp";
    if(!list.length){L.innerHTML='<div class="ynu-empty">'+(M.length?"Eşleşen bileşen yok.":"Henüz bileşen yok. “Fiyat listesi yükle” ya da “Yeni bileşen” ile ekleyebilirsin.")+'</div>'; $("ynu-note").textContent=""; return}
    var mx=0; scope.forEach(function(m){var c=chg(m); if(c!==null&&Math.abs(c)>mx)mx=Math.abs(c)}); var sc=Math.max(10,Math.abs(av)*1.45,Math.min(mx*1.1,Math.abs(av)*3)), rows=list.slice(0,shown);
    function bar(m){var c=chg(m);
      if(c===null)return '<div class="ynu-dv ynu-no">'+(+m.p>0?"Geçen yıl alış yok":"Fiyat girilmemiş")+'</div>';
      var r=Math.round(c), cl=r<0?"ynu-dn":r===0?"ynu-eq":(c>av+3?"ynu-hi":"");
      return '<div class="ynu-dv '+cl+'"><div class="ynu-bar"><i style="width:'+Math.min(100,Math.abs(c)/sc*100).toFixed(1)+'%"></i><em style="left:'+Math.min(100,Math.max(0,av/sc*100)).toFixed(1)+'%"></em></div><b>'+(r===0?"aynı":(r>0?"+":"−")+pct(c))+'</b></div>'}
    function stk(m){if(m.stock==null||m.stock==="")return '<span class="ynu-stk ynu-zero">—</span>'; var s=+m.stock||0; return '<span class="ynu-stk'+(s<0?' ynu-neg':s===0?' ynu-zero':'')+'">'+(s===0?"Yok":(s<0?"−":"")+int(Math.abs(s)))+'</span>'}
    function price(m){return +m.p>0?'<div class="ynu-pr">'+tl(m.p)+'<small>'+(+m.p5>0?"geçen yıl "+tl(m.p5):"ilk fiyat")+'</small></div>':'<div class="ynu-pr ynu-no">fiyat yok</div>'}
    var h;
    if(view==="kart"){
      h='<div class="ynu-grid">'+rows.map(function(m){
        return '<div class="ynu-kc" role="button" tabindex="0" data-prcedit="'+esc(m.id)+'" aria-label="'+esc(m.name||"Bileşen")+' düzenle"><div class="ynu-kimg'+((m.th||img[m.id])?'':' ynu-kno')+'">'+tile(m.th||img[m.id],(m.cat||"")+" "+m.name,m.name)+'</div>'+
          '<div class="ynu-khd"><div style="min-width:0"><div class="ynu-nm"><b>'+esc(m.name||"—")+'</b></div><div class="ynu-sb">'+esc([m.cat||"Diğer",m.sup].filter(Boolean).join(", "))+'</div></div></div>'+
          '<div class="ynu-kcost"><div class="ynu-row"><span class="ynu-kl2">Fiyat</span><b class="ynu-kv">'+(+m.p>0?tl(m.p):"—")+'</b></div>'+bar(m)+'</div></div>'}).join("")+'</div>';
    }else{
      h='<div class="ynu-hdr"><span></span><span>Bileşen</span><span class="ynu-r c-pr">Güncel fiyat</span><span>Geçen yıla göre</span><span class="ynu-r c-stk">Stok</span><span class="ynu-r c-kul">Kullanım</span></div>'+
        rows.map(function(m){
          return '<div class="ynu-it" role="button" tabindex="0" data-prcedit="'+esc(m.id)+'" aria-label="'+esc(m.name||"Bileşen")+' düzenle">'+tile(m.th||img[m.id],(m.cat||"")+" "+m.name,m.name)+
            '<div class="c-nm" style="min-width:0"><div class="ynu-nm"><b>'+esc(m.name||"—")+'</b></div><div class="ynu-sb">'+esc([m.cat||"Diğer",m.sup].filter(Boolean).join(", "))+'</div></div>'+
            '<div class="ynu-r c-pr">'+price(m)+'</div>'+bar(m)+
            '<div class="ynu-r c-stk">'+stk(m)+'</div><div class="ynu-r c-kul"><span class="ynu-kul">'+(use[m.id]?use[m.id]+" üründe":"—")+'</span></div></div>'}).join("");
    }
    h+='<div class="ynu-foot"><span>Çubuktaki siyah çizgi tüm katalogdaki ortalama artış (%'+Math.round(av)+'). Kırmızı: ortalamanın belirgin üstü.</span>'+
      (list.length>rows.length?'<button type="button" data-ynu="more-rows">'+int(rows.length)+' / '+int(list.length)+' gösteriliyor, devamı</button>':'<span>'+int(list.length)+' bileşen</span>')+'<button type="button" class="ynu-kl ynu-klf" data-ynu="klasik">Klasik görünüm</button></div>';
    L.innerHTML=h; $("ynu-note").textContent="";
  }

  /* ---- reçeteli ürünler: sıra/filtre/arama uygulamanın kendi listesinden (#prlist) okunur ---- */
  function recPaint(){
    var P0=UDY.products||[], byId={}; P0.forEach(function(p){byId[p.id]=p});
    var pl=$("prlist"), sb={}, ids=pl?[].slice.call(pl.querySelectorAll("[data-prview]")).map(function(e){var id=e.getAttribute("data-prview"), sm=e.querySelector(".ftx small"); sb[id]=sm?sm.textContent:""; return id}):[];
    var cut=!!(pl&&pl.querySelector(".note"));
    var all=P0.filter(function(p){return p.parts&&p.parts.length}).map(function(p){return {p:p,b:brk(p.parts)}});
    var nMiss=all.filter(function(x){return x.b.miss>0}).length, nFull=all.length-nMiss, nUnl=all.filter(function(x){return x.b.lk<x.b.nb}).length;
    var T=Math.max(all.length,1), w=function(n){return (n/T*100).toFixed(2)+"%"};
    var full=all.filter(function(x){return !x.b.miss&&x.b.tot>0}), sM=0,sI=0,sX=0; full.forEach(function(x){sM+=x.b.mat; sI+=x.b.isc; sX+=x.b.mas});
    var sT=sM+sI+sX, avT=full.length?sT/full.length:0;
    $("ynu-cnt").textContent=int(ids.length)+(cut?"+":"")+" ürün";
    $("ynu-sum").innerHTML=
      '<div><div class="ynu-l">Reçeteli ürün</div><div class="ynu-n">'+int(all.length)+'</div>'+
      '<div class="ynu-dist" aria-hidden="true"><i style="width:'+w(nFull)+';background:var(--y-green)"></i><i style="width:'+w(nMiss)+';background:var(--y-org)"></i></div>'+
      '<div class="ynu-lg"><span><i style="background:var(--y-green)"></i>'+int(nFull)+' fiyatı tam</span><span><i style="background:var(--y-org)"></i>'+int(nMiss)+' fiyat eksik</span>'+(nUnl?'<span><i style="background:#d8d3cb"></i>'+int(nUnl)+' bağlantısız bileşenli</span>':'')+'</div></div>'+
      '<div><div class="ynu-l">Fiyatı tam</div><div class="ynu-n">'+int(nFull)+'</div><div class="ynu-s">%'+Math.round(nFull/T*100)+' hazır</div></div>'+
      '<div><div class="ynu-l">Fiyat eksik</div><div class="ynu-n'+(nMiss?' ynu-wn':'')+'">'+int(nMiss)+'</div><div class="ynu-s">'+(nMiss?'<button type="button" data-prrf="miss">Eksikleri göster</button>':'Hepsi tamam')+'</div></div>'+
      '<div><div class="ynu-l">Ortalama maliyet</div><div class="ynu-n">'+(full.length?tl(avT):"—")+'</div><div class="ynu-s">'+(sT>0?'malzeme %'+Math.round(sM/sT*100)+' · işçilik %'+Math.round(sI/sT*100)+(sX>0?' · masraf %'+Math.round(sX/sT*100):''):'fiyatı tam ürün yok')+'</div></div>';
    var L=$("ynu-lst"); L.className="ynu-card ynu-lst ynu-lrc";
    if(!ids.length){L.innerHTML='<div class="ynu-empty">'+(all.length?"Bu filtreye uyan ürün yok.":"Henüz reçetesi girilmiş ürün yok. Ürünler sekmesinden bir ürüne parça ekleyebilirsin.")+'</div>'; return}
    var rows=ids.slice(0,shown).map(function(id){var p=byId[id]; return p?{p:p,b:brk(p.parts)}:null}).filter(Boolean);
    function grp(p){var t=String(sb[p.id]||"").replace(/^—$/,""); return t||[p.name&&p.name!==p.code?p.name:"",p.cust].filter(Boolean).join(" · ")}
    var h='<div class="ynu-hdr"><span></span><span>Ürün</span><span>Bileşenler</span><span>Fiyat durumu</span><span>Maliyet dağılımı</span><span class="ynu-r">Toplam maliyet</span></div>'+
      rows.map(function(x){var p=x.p, b=x.b, ok=!b.miss, t=prTitle(p);
        var comp='<div class="c-cmp"><b>'+int(p.parts.length)+'</b> kalem'+(b.nb?'<div class="ynu-lk'+(b.lk<b.nb?' no':'')+'"><i></i>'+b.lk+' / '+b.nb+' listeye bağlı</div>':'<div class="ynu-lk na">satın alınan yok</div>')+'</div>';
        var st='<div class="c-st">'+(ok?'<span class="ynu-stc ok">✓ Fiyatlar tam</span>':'<span class="ynu-stc wn">'+b.miss+' fiyat eksik</span>')+'</div>';
        var dist='<div class="c-dist">'+(b.tot>0?split(b)+splitLg(b):'<span class="ynu-sb">Hesaplanamadı</span>')+'</div>';
        return '<div class="ynu-it" role="button" tabindex="0" data-prview="'+esc(p.id)+'" aria-label="'+esc((t.c+" "+t.n).trim())+' aç">'+tile(p.th||(window.pcDrawSrc?window.pcDrawSrc(p):""),"",p.code||p.name,6,p.th?p.id:"")+
          '<div class="c-nm" style="min-width:0"><div class="ynu-nm"><b>'+esc(p.code||p.name||"—")+'</b></div><div class="ynu-sb">'+esc(grp(p)||"—")+'</div></div>'+
          comp+st+dist+'<div class="ynu-r c-tot"><b>'+tl(b.tot)+'</b>'+(ok?'':'<small>eksik fiyatlar hariç</small>')+'</div></div>'}).join("");
    h+='<div class="ynu-foot"><span>'+(hasDov()?'<i class="ynu-lgd s-d"></i>Dövme · ':'')+'<i class="ynu-lgd s-h"></i>Hammadde (çelik/çubuk/sac) · <i class="ynu-lgd s-m"></i>Satın alınan (kaplama dahil) · <i class="ynu-lgd s-i"></i>İşçilik · <i class="ynu-lgd s-x"></i>Masraf · Toplam malzeme = dövme + hammadde + satın alınan</span>'+
      (ids.length>rows.length?'<button type="button" data-ynu="more-rows">'+int(rows.length)+' / '+int(ids.length)+' gösteriliyor, devamı</button>':'<span>'+int(ids.length)+' ürün'+(cut?' (ilk 300; aramayı daralt)':'')+'</span>')+'<button type="button" class="ynu-kl ynu-klf" data-ynu="klasik">Klasik görünüm</button></div>';
    L.innerHTML=h;
  }

  /* ---- Rozet kategori ağacı: Rozet ▸ Çelik / DKP / Alm · Tas · Pul · Vida · Ara parçalar (boşlar da görünür) ---- */
  function catTree(ch){
    var CD=window.PR_CATDEF; if(!CD||!CD.groups||curTab()!=="prod")return null;
    var P=UDY.products||[], cnt={}; P.forEach(function(p){var c=+p.cat||0; cnt[c]=(cnt[c]||0)+1});
    var on=ch.filter(function(c){return c.on})[0], sel=on?String(on.v):"-1";
    function b(v,l,n,cls){return '<button type="button" data-prcat="'+v+'" aria-pressed="'+(sel===String(v))+'"'+(cls?' class="'+cls+'"':'')+'><span>'+esc(l)+'</span><i>'+int(n)+'</i></button>'}
    var top=ch.filter(function(c){return +c.v<0&&c.v!=="-10"}).map(function(c){return b(c.v,c.l,+c.n||0)}).join("");
    var side=top, chips=top;
    CD.groups.forEach(function(g){
      var n=g.c.reduce(function(a,c){return a+(cnt[c]||0)},0);
      if(g.c.length>1){
        side+='<div class="ynu-tg">'+b(g.k,g.n,n,"ynu-tp")+'<div class="ynu-tc2">'+g.c.filter(function(c){return CD.form.indexOf(c)>-1||cnt[c]}).map(function(c){return b(c,CD.cats[c].replace(/\s*rozet$/i,""),cnt[c]||0,"ynu-tch"+(cnt[c]?"":" ynu-t0"))}).join("")+'</div></div>';
        chips+=b(g.k,g.n,n)+g.c.filter(function(c){return cnt[c]}).map(function(c){return b(c,CD.cats[c],cnt[c])}).join("");
      }else{var c0=g.c[0]; side+=b(c0,g.n,cnt[c0]||0,cnt[c0]?"":"ynu-t0"); chips+=b(c0,g.n,cnt[c0]||0)}
    });
    return {side:side,chips:chips};
  }

  /* ---- ana çizim ---- */
  function paint(){
    pend=0;
    var pr=$("prods"); if(!pr)return;
    var act=isB()&&!pr.hidden&&typeof window.UDY==="object";
    if(!act){pr.classList.remove("ynu-on","ynu-pass","ynu-vit"); return}
    if(ls(KEY_KL)==="1"){pr.classList.remove("ynu-on","ynu-pass","ynu-vit"); var y0=$("ynu"); if(y0)y0.hidden=true; ensureBack(true); return}
    ensureBack(false);
    busy=true;
    try{
      var el=ensure(); if(!el)return; el.hidden=false;
      var m=mode(); el.className="ynu-m-"+m; pr.classList.add("ynu-on"); pr.classList.toggle("ynu-pass",m==="pass"); pr.classList.toggle("ynu-vit",m==="vit");
      /* sekmeler */
      $("ynu-tabs").innerHTML=TABS.map(function(x){var b=$(x[0]); if(!b||b.hidden)return ""; return '<button type="button" data-ynu="tab" data-v="'+x[0]+'" aria-pressed="'+(b.getAttribute("aria-pressed")==="true")+'">'+esc(b.textContent.trim())+'</button>'}).join("");
      var tab=curTab();
      $("ynu-sub").innerHTML='<span class="ynu-subt">'+(tab==="rec"?"Reçetesi girilmiş ürünler: bileşen bağlantısı, eksik fiyatlar ve malzeme / işçilik maliyeti.":tab==="comp"?"Bileşen ve hammadde kataloğu. Fiyatlar geçen yılın son alışıyla karşılaştırılır.":tab==="prod"?"Ürün kartları, reçeteler ve maliyet. Çubuk, maliyeti listenin ortalamasıyla karşılaştırır.":"Ürün bilgileri ve reçeteler.")+'</span>'+
        ' <button type="button" class="ynu-kl" data-ynu="klasik">Klasik görünüm</button>';
      paintActs();
      var lay=$("ynu-lay"), mk=$("ynu-mk");
      $("ynu-note").textContent=""; if(m==="pass"){lay.hidden=true; mk.style.display="none"; return}
      mk.style.display="";
      /* kategoriler */
      var ch=chips();
      var cb=function(c){return '<button type="button" '+c.at+'="'+esc(c.v)+'" aria-pressed="'+c.on+'"><span>'+esc(c.l)+'</span><i>'+esc(c.n)+'</i></button>'};
      var tree=catTree(ch);
      $("ynu-cats").innerHTML='<div class="ynu-t"><b>Kategoriler</b></div>'+(tree?tree.side:ch.map(cb).join(""));
      mk.innerHTML=tree?tree.chips:ch.map(cb).join("");
      if(m==="vit")mk.style.display="flex";
      /* arama + görünüm + sıralama */
      var qi=$("ynu-q"), os=$("prsearch");
      qi.placeholder=tab==="comp"?"Ad, kategori veya tedarikçi ara":"Kod, ad veya müşteri ara";
      if(os&&D.activeElement!==qi&&qi.value!==os.value)qi.value=os.value; qxSync();
      var vs=[["liste","Liste"],["kart","Kart"]]; if(tab==="prod"&&hasVitrin())vs.push(["vitrin","Vitrin"]);
      $("ynu-vw").hidden=m==="rc";
      if(!vs.some(function(x){return x[0]===view})&&m!=="vit")view="liste";
      $("ynu-vw").innerHTML=vs.map(function(x){return '<button type="button" data-ynu="view" data-v="'+x[0]+'" aria-pressed="'+(view===x[0])+'">'+x[1]+'</button>'}).join("");
      var sk=sortKey(), sl=SORTS[sk].filter(function(x){return x[0]===sorts[sk]})[0]||SORTS[sk][0];
      var sb=$("ynu-sort"); sb.hidden=m==="vit";
      if(m==="rc"){var os2=D.querySelector("#prfilt [data-prrs]"); sb.removeAttribute("data-ynu"); sb.setAttribute("data-prrs","1"); sb.textContent="Sırala: "+(os2&&/maliyet/i.test(os2.textContent)?"Maliyet":"Kod"); sb.hidden=!os2}
      else{sb.removeAttribute("data-prrs"); sb.setAttribute("data-ynu","sort"); sb.textContent="Sırala: "+sl[1]}
      lay.hidden=false;
      var key=m+"|"+tab+"|"+ch.map(function(c){return c.on?c.v:""}).join("")+"|"+q();
      if(key!==lastKey){lastKey=key; shown=60}
      if(m==="vit"){
        lay.style.gridTemplateColumns="1fr"; $("ynu-cats").hidden=true; $("ynu-sum").hidden=true; $("ynu-lst").hidden=true; $("ynu-note").textContent=""; $("ynu-cnt").textContent=int((UDY.products||[]).length)+" ürün";
        return;
      }
      lay.style.gridTemplateColumns=m==="rc"?"1fr":""; $("ynu-cats").hidden=m==="rc"; $("ynu-sum").hidden=false; $("ynu-lst").hidden=false;
      if(m==="rc"){mk.style.display="flex"; recPaint()}
      else if(m==="cp")compPaint(); else paintProd();
    }catch(e){try{console.warn("yeni/urunler:",e)}catch(x){}}
    finally{busy=false}
  }
  function schedule(){if(pend)return; pend=1; setTimeout(paint,0)}

  /* ---- tetikleyiciler: orijinal renderProds #prfilt/#prlist/#prcount'u yeniden yazar ---- */
  var obs=null;
  function hook(){
    var pr=$("prods"); if(!pr||obs)return !!obs;
    obs=new MutationObserver(function(){if(!busy)schedule()});
    obs.observe(pr,{attributes:true,attributeFilter:["hidden"]});
    ["prfilt","prlist","prcount","prsum"].forEach(function(id){var e=$(id); if(e)obs.observe(e,{childList:true,characterData:true,subtree:id==="prcount"})});
    TABS.forEach(function(x){var b=$(x[0]); if(b)obs.observe(b,{attributes:true,attributeFilter:["aria-pressed","hidden"]})});
    ["prnew","prcnew","prhnew","primp"].forEach(function(id){var b=$(id); if(b)obs.observe(b,{attributes:true,attributeFilter:["hidden"]})});
    return true;
  }
  /* ---- Üzerine gelince özet (masaüstü) / ⓘ ile alttan sayfa (telefon): görsel, maliyet kırılımı, fiyat, aktif sipariş, OEM çipleri ---- */
  var HOV={}, hv={el:null,id:"",t:0,c:0,card:null,sheet:false};
  var HQ='html:root:root:root:root:root:root:root:root[data-yeni="b"] #ynuhov';
  (function(){var st=D.createElement("style"); st.textContent=[
    HQ+'{position:fixed;z-index:9000;width:360px;max-width:calc(100vw - 24px);max-height:calc(100vh - 24px);overflow:auto;background:#fbfaf8;color:#1d1c1a;border:1px solid #e2ded8;border-radius:20px;box-shadow:0 24px 60px rgba(20,18,30,.22),0 2px 6px rgba(20,18,30,.08);font-family:var(--font-ui,inherit);opacity:0;transform:translateY(4px);transition:opacity .14s,transform .14s;--b:#2f5fd8;--o:#e8892b}',
    HQ+'.on{opacity:1;transform:none}',
    HQ+'.sh{left:0!important;right:0;top:auto!important;bottom:0;width:auto;max-width:none;max-height:88vh;border-radius:22px 22px 0 0;padding-bottom:env(safe-area-inset-bottom,0px)}',
    HQ+' .hvim{position:relative;overflow:hidden;height:190px;background:radial-gradient(90% 90% at 50% 45%,#fff,#efece7);display:grid;place-items:center;border-bottom:1px solid #ebe7e1;cursor:zoom-in}',
    HQ+' .hvim img{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;padding:12px;box-sizing:border-box}',
    HQ+' .hvim .ph{font:800 34px var(--font-head,inherit);color:#b9b2a8}',
    HQ+' .hvx{position:absolute;right:10px;top:10px;width:32px;height:32px;border-radius:50%;border:1px solid #e2ded8;background:#fff;font:700 15px inherit;cursor:pointer;display:none}',
    HQ+'.sh .hvx{display:grid;place-items:center}',
    HQ+' .hvb{padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px}',
    HQ+' .hvtag{font:800 10.5px var(--font-ui,inherit);letter-spacing:.7px;text-transform:uppercase;color:#6b5bd6}',
    HQ+' .hvtag span{color:#7d786f;letter-spacing:.3px;text-transform:none;font-weight:600}',
    HQ+' .hvt{display:flex;flex-direction:column;gap:1px}'+HQ+' .hvt small{font:700 12.5px var(--font-num,inherit);color:#7d786f;letter-spacing:.3px}'+HQ+' .hvt b{font:800 18px/1.2 var(--font-head,inherit);overflow-wrap:anywhere}',
    HQ+' .hvk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
    HQ+' .hvk>div{background:#f3f1ed;border-radius:12px;padding:8px 9px;min-width:0}'+HQ+' .hvk small{display:block;font:700 10px var(--font-ui,inherit);letter-spacing:.3px;text-transform:uppercase;color:#7d786f}'+HQ+' .hvk b{font:800 15px var(--font-num,inherit);white-space:nowrap}'+HQ+' .hvk em{display:block;font:700 11px inherit;font-style:normal;color:#2e7a47}'+HQ+' .hvk em.lo{color:#b8661a}'+HQ+' .hvk em.neg{color:#d6452c}',
    HQ+' .ynu-split{display:flex;gap:2px;height:7px;border-radius:5px;overflow:hidden;background:#e6e2dc;margin:2px 0 6px}'+HQ+' .ynu-split i{display:block;height:100%}',
    HQ+' .s-m{background:#2f5fd8}'+HQ+' .s-i{background:#e8892b}'+HQ+' .s-x{background:#b5aea3}'+HQ+' .s-d{background:#7a4b9c}'+HQ+' .s-h{background:#2a8a7a}',
    HQ+' .ynu-splg{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12px;color:#7d786f}'+HQ+' .ynu-splg b{color:#3a3835}'+HQ+' .ynu-splg i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px}',
    HQ+' .ynu-sptot{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:5px;padding-top:5px;border-top:1px dashed #e2ded8;font-size:12px;color:#7d786f}'+HQ+' .ynu-sptot b{color:#1d1c1a}',
    HQ+' .hvsec{font:800 10.5px var(--font-ui,inherit);letter-spacing:.6px;text-transform:uppercase;color:#7d786f;display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}',
    HQ+' .hvsec button{border:0;background:none;color:#2f5fd8;font:800 11.5px inherit;text-transform:none;letter-spacing:0;cursor:pointer;padding:2px 0}',
    HQ+' .hvoem{display:flex;flex-wrap:wrap;gap:6px}',
    HQ+' .hvchip{display:inline-flex;align-items:stretch;border:1px solid #d9d4cc;border-radius:10px;overflow:hidden;background:#fff}',
    HQ+' .hvchip button{border:0;background:none;cursor:pointer;font:800 13px var(--font-num,ui-monospace,monospace);font-variant-numeric:tabular-nums;color:#1d1c1a;padding:6px 9px}',
    HQ+' .hvchip button:hover{background:#eef2fd;color:#2f5fd8}',
    HQ+' .hvchip a{display:grid;place-items:center;padding:0 7px;border-left:1px solid #e6e2dc;color:#7d786f;text-decoration:none;font:700 12px inherit}'+HQ+' .hvchip a:hover{background:#f3f1ed;color:#2f5fd8}',
    HQ+' .hvveh{font-size:12.5px;color:#3a3835;line-height:1.45}'+HQ+' .hvveh b{font-weight:800}',
    HQ+' .hvbt{display:flex;gap:8px}'+HQ+' .hvbt button{flex:1;height:40px;border-radius:12px;font:800 13px var(--font-ui,inherit);cursor:pointer;border:1px solid #e2ded8;background:#fff;color:#1d1c1a}',
    HQ+' .hvbt button.pri{background:#1d1c1a;border-color:#1d1c1a;color:#fff}',
    HQ+' .hvbt button:focus-visible,'+HQ+' .hvchip button:focus-visible{outline:2px solid #2f5fd8;outline-offset:2px}',
    HQ+' .hvtoast{position:sticky;bottom:8px;margin:0 auto;width:max-content;max-width:90%;background:#1d1c1a;color:#fff;font:700 12.5px inherit;border-radius:999px;padding:7px 14px;opacity:0;transition:opacity .15s;pointer-events:none}'+HQ+' .hvtoast.on{opacity:1}',
    'html[data-yeni="b"] #ynuhovbg{position:fixed;inset:0;z-index:8999;background:rgba(20,18,30,.35)}',
    'html[data-yeni="b"] #ynu .ynu-inf{display:none;flex:none;width:30px;height:30px;border-radius:50%;border:1px solid #e2ded8;background:#fff;color:#3a3835;font:800 14px/1 inherit;cursor:pointer;place-items:center;padding:0}',
    '@media (hover:none),(max-width:720px){html[data-yeni="b"] #ynu .ynu-inf{display:grid}}'
  ].join("\n"); D.head.appendChild(st)})();
  function hvOems(p){var s=String(p.oem||"").split(/[,;\n\r]+/).map(function(x){x=x.trim(); var m=x.match(/^[^:]{2,24}:\s*(.+)$/); return (m?m[1]:x).trim()}).filter(Boolean), seen={}; return s.filter(function(x){var k=x.toUpperCase(); if(seen[k])return false; seen[k]=1; return true})}
  function hvActive(p){var k=fold(p.code||"").trim(); if(!k)return {n:0,q:0}; var n=0,q=0; (UDY.orders||[]).forEach(function(o){if(fold(o.code||"").trim()!==k)return; var c=false; try{c=UDY.fn.isComplete(o)}catch(e){} if(c||o.shipped||o.hold==="ars")return; n++; q+=+o.qty||0}); return {n:n,q:q}}
  function hvHtml(id){
    var r=HOV[id], p=r?r.p:prod(id); if(!p)return ""; if(!r)r={p:p,c:prodCost(p.parts||[]),b:brk(p.parts||[]),pr:null,mg:null,cat:""};
    var t=prTitle(p), oe=hvOems(p), a=hvActive(p), rz=window.__DIV==="rozet", veh=String(p.veh||"").trim();
    var h='<div class="hvim" data-hv="zoom" title="Görseli büyüt">'+(p.th?'<img alt="" src="'+esc(p.th)+'">':'<span class="ph">'+esc((t.c||t.n||"?").slice(0,3))+'</span>')+'<button type="button" class="hvx" data-hv="x" aria-label="Kapat">✕</button></div><div class="hvb">';
    h+='<div><div class="hvtag">'+esc(r.cat||"Ürün")+(p.cust?' <span>· '+esc(p.cust)+'</span>':'')+'</div><div class="hvt">'+(t.c?'<small>REF '+esc(t.c)+'</small>':'')+'<b>'+esc(t.n||t.c||"—")+'</b></div></div>';
    h+='<div class="hvk"><div><small>Maliyet</small><b>'+(r.c>0?tl(r.c):"—")+'</b></div><div><small>Satış fiyatı</small><b>'+(r.pr?tl(r.pr.v):"—")+'</b>'+(r.mg!=null?'<em class="'+(r.mg<0?'neg':r.mg<10?'lo':'')+'">marj '+(r.mg<0?'−':'')+'%'+Math.abs(Math.round(r.mg))+'</em>':'')+'</div><div><small>Aktif sipariş</small><b>'+a.n+'</b>'+(a.n?'<em style="color:#7d786f">'+int(a.q)+' adet</em>':'')+'</div></div>';
    if(r.c>0)h+='<div>'+split(r.b)+splitLg(r.b)+'</div>';
    if(!rz&&oe.length)h+='<div><div class="hvsec"><span>OEM / Çapraz · '+oe.length+'</span><button type="button" data-hv="all">Tümünü kopyala</button></div><div class="hvoem">'+oe.map(function(x){return '<span class="hvchip"><button type="button" data-hv="cp" data-v="'+esc(x)+'" title="Kopyala">'+esc(x)+'</button><a href="https://www.google.com/search?q='+encodeURIComponent(x)+'" target="_blank" rel="noopener" title="Google’da ara" aria-label="'+esc(x)+' Google’da ara">G↗</a></span>'}).join("")+'</div></div>';
    if(!rz&&veh)h+='<div><div class="hvsec"><span>Uyumlu araçlar</span></div><div class="hvveh">'+esc(veh.length>220?veh.slice(0,220)+"…":veh).replace(/(^|;\s*)([^:;]{2,20}):/g,'$1<b>$2:</b>')+'</div></div>';
    h+='<div class="hvbt"><button type="button" data-hv="open">Ürünü aç</button><button type="button" class="pri" data-hv="order">＋ Sipariş oluştur</button></div></div><div class="hvtoast" aria-live="polite"></div>';
    return h;
  }
  function hvEl(){if(hv.el&&D.body.contains(hv.el))return hv.el; var e=D.createElement("div"); e.id="ynuhov"; e.setAttribute("role","dialog"); e.setAttribute("aria-label","Ürün özeti"); D.body.appendChild(e); hv.el=e;
    e.addEventListener("mouseenter",function(){clearTimeout(hv.c)}); e.addEventListener("mouseleave",function(){if(!hv.sheet)hvLater()});
    e.addEventListener("focusout",function(ev){if(Date.now()-(hv.lock||0)<400)return; if(!hv.sheet&&!e.contains(ev.relatedTarget)&&!(hv.card&&hv.card.contains(ev.relatedTarget)))hvLater()});
    e.addEventListener("click",hvClick); return e}
  function hvPos(card){
    var e=hv.el, r=card.getBoundingClientRect(), W=innerWidth, H=innerHeight, w=Math.min(360,W-24), gap=12, x;
    if(r.right+gap+w<=W-8)x=r.right+gap; else if(r.left-gap-w>=8)x=r.left-gap-w; else x=Math.max(8,Math.min(W-w-8,r.left));
    e.style.left=x+"px"; e.style.width=w+"px"; var h=e.offsetHeight, y=Math.max(12,Math.min(H-h-12,r.top+r.height/2-h/2)); e.style.top=y+"px";
  }
  function hvShow(card,id,sheet){
    var e=hvEl(); clearTimeout(hv.c); hv.id=id; hv.card=card; hv.sheet=!!sheet; e.innerHTML=hvHtml(id); if(!e.innerHTML)return;
    e.className=sheet?"sh":""; e.style.cssText=""; 
    if(sheet){var bg=D.getElementById("ynuhovbg"); if(!bg){bg=D.createElement("div"); bg.id="ynuhovbg"; bg.addEventListener("click",hvClose); D.body.appendChild(bg)} e.style.left="0"}
    else hvPos(card);
    requestAnimationFrame(function(){e.classList.add("on")});
  }
  function hvClose(){clearTimeout(hv.t); clearTimeout(hv.c); if(hv.el){hv.el.classList.remove("on"); var e=hv.el; setTimeout(function(){if(!e.classList.contains("on")){e.remove(); if(hv.el===e)hv.el=null}},150)} var bg=D.getElementById("ynuhovbg"); if(bg)bg.remove(); hv.id=""; hv.card=null; hv.sheet=false}
  function hvLater(){clearTimeout(hv.c); hv.c=setTimeout(hvClose,180)}
  function hvToast(m){var t=hv.el&&hv.el.querySelector(".hvtoast"); if(!t)return; t.textContent=m; t.classList.add("on"); clearTimeout(t._t); t._t=setTimeout(function(){t.classList.remove("on")},1400)}
  function hvCopy(s,m){var ok=function(){hvToast(m||"Kopyalandı")}, fb=function(){hv.lock=Date.now(); var ta=D.createElement("textarea"); ta.value=s; ta.setAttribute("readonly",""); ta.style.cssText="position:fixed;opacity:0;top:0;left:0"; (hv.el||D.body).appendChild(ta); try{ta.focus({preventScroll:true})}catch(e){} ta.select(); try{D.execCommand("copy")}catch(e){} ta.remove(); ok()}; try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(s).then(ok,fb); else fb()}catch(e){fb()}}
  function hvClick(e){
    var b=e.target.closest("[data-hv]"); if(!b)return; var a=b.getAttribute("data-hv"), id=hv.id, p=prod(id); e.stopPropagation();
    if(a==="x"){hvClose(); return}
    if(a==="cp"){var v=b.getAttribute("data-v"); hvCopy(v,"Kopyalandı: "+v); return}
    if(a==="all"){var l=p?hvOems(p):[]; hvCopy(l.join(", "),l.length+" numara kopyalandı"); return}
    if(a==="zoom"){if(p&&p.th&&window.udZoomProduct){hvClose(); window.udZoomProduct(id)} return}
    if(a==="open"){hvClose(); var x=D.createElement("button"); x.setAttribute("data-prview",id); x.style.display="none"; D.body.appendChild(x); x.click(); x.remove(); return}
    if(a==="order"){hvClose(); try{window.udNewOrderFor(id)}catch(x){} return}
  }
  function hvCardOf(t){var c=t&&t.closest&&t.closest('#ynu .ynu-kc[data-prview],#ynu .ynu-lpr .ynu-it[data-prview]'); return c}
  var canHover=function(){try{return matchMedia("(hover:hover) and (pointer:fine)").matches&&innerWidth>720}catch(e){return false}};
  D.addEventListener("mouseover",function(e){if(!canHover()||!isB())return; var c=hvCardOf(e.target); if(!c){return} if(hv.card===c&&hv.el){clearTimeout(hv.c); return} clearTimeout(hv.t); var id=c.getAttribute("data-prview"); hv.t=setTimeout(function(){if(c.matches(":hover"))hvShow(c,id,false)},300)});
  D.addEventListener("mouseout",function(e){var c=hvCardOf(e.target); if(!c)return; if(e.relatedTarget&&(c.contains(e.relatedTarget)||(hv.el&&hv.el.contains(e.relatedTarget))))return; clearTimeout(hv.t); if(hv.card===c&&!hv.sheet)hvLater()});
  D.addEventListener("focusin",function(e){if(!isB())return; var c=e.target&&e.target.matches&&e.target.matches('#ynu .ynu-kc[data-prview],#ynu .ynu-lpr .ynu-it[data-prview]')?e.target:null; if(!c||!canHover())return; clearTimeout(hv.t); hv.t=setTimeout(function(){if(D.activeElement===c)hvShow(c,c.getAttribute("data-prview"),false)},300)});
  D.addEventListener("focusout",function(e){var c=hvCardOf(e.target); if(c&&hv.card===c&&!hv.sheet&&!(hv.el&&hv.el.contains(e.relatedTarget)))hvLater()});
  D.addEventListener("keydown",function(e){if(e.key==="Escape"&&hv.el){hvClose()}});
  window.addEventListener("scroll",function(ev){if(hv.el&&!hv.sheet&&!(hv.el.contains(ev.target))&&Date.now()-(hv.lock||0)>400)hvClose()},true);
  function start(){
    hook(); schedule();
    try{UDY.on("render",schedule)}catch(e){}
    try{new MutationObserver(schedule).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
  }
  if(window.UDY)start(); else{var tries=0, iv=setInterval(function(){if(window.UDY||++tries>100){clearInterval(iv); if(window.UDY)start()}},100)}
})();
