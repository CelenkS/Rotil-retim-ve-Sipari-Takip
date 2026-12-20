/* yeni/stok.js — Konsept B "Sakin, yeniden" STOK ekranı (demo görünüm "kb" → html[data-yeni="b"]).
   SADECE SUNUM: veriyi window.UDY'den okur (salt-okunur köprü), hiçbir şey YAZMAZ, hesap değiştirmez.
   Tüm eylemler uygulamanın kendi düğmeleri/öznitelikleriyle çalışır: satırlar ve çipler orijinal
   data-matsel / data-matedit / data-stkkind / data-stkdiv / data-stkcat özniteliklerini taşır ve #stock
   üzerindeki mevcut tıklama yöneticisine gider; "Yeni malzeme" #stknew'e, "Gereken malzemeler"
   #stkneedbtn'e, arama #stksearch'e iletilir. Giriş/çıkış paneli (#stkpanel) orijinalin kendisidir,
   yalnızca görünümü değişir. Orijinal kontroller DOM'da gizli durur; "Klasik görünüm" hepsini geri açar.
   Yazı tipi / kalınlık / harf aralığı uygulamadan miras alınır (burada AYARLANMAZ). */
(function(){
  "use strict";
  var R=document.documentElement;
  var H='html:root:root:root:root:root:root:root:root[data-yeni="b"]';
  var S=H+' #stock.ys-on';            /* yeni görünüm açık */
  var SN=S+':not(.ys-off)';             /* klasik değil */
  var SL=SN+':not(.ys-need)';           /* normal stok listesi (gereken malzemeler değil) */
  var KL="ud_yeni_stok_klasik";
  function $(id){return document.getElementById(id)}
  function U(){return window.UDY}
  var nf=new Intl.NumberFormat("tr-TR",{maximumFractionDigits:2});
  function N(v){return nf.format(Math.round((+v||0)*100)/100)}
  function TL(v){return (+v||0).toLocaleString("tr-TR",{minimumFractionDigits:2,maximumFractionDigits:2})+" ₺"}
  function E(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function fold(s){return String(s==null?"":s).replace(/[İIı]/g,"i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
  /* uygulamadaki PR_CATLBL ile aynı görüntü etiketleri (yalnızca görünüm) */
  var CATL={"Yuva":"İç yuva","Toz lastik":"Toz lastik","Boğaz segman":"Boğaz segman","Ezme segman":"Ezme segman","Kılıt segman":"Kilit segman","Kopilya":"Kopilya","Pul":"Pul","Somun":"Somun","Cıvata":"Cıvata","Ambalaj":"Ambalaj","Koruyucu kılıf":"Koruyucu kılıf","Rotmili koruyucu kılıf":"Rot mili koruyucu kılıf","Rotmili takoz":"Rot mili takoz","Kaplama":"Kaplama","Dövme":"Dövme"};
  function catOf(m){return m.cat?(CATL[m.cat]||String(m.cat)):"Kategorisiz"}
  function key(m){return m._div+":"+m.id}
  function divName(id){if(id==="bosta")return "Boşta"; var d=((U().div||{}).all||[]).filter(function(x){return x.id===id})[0]; return d?d.name:id}
  var ICO={
    srch:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    pen:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg>',
    list:'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>'
  };
  var GR={
    eksi:{ad:"Eksiye düşmüş",c:"var(--y-red)",ac:"sayım yapın ya da eksik girişi tamamlayın",kart:"Kayıtlı çıkış, girişten fazla. Sayım gerekli."},
    kritik:{ad:"Kritik seviyede",c:"var(--y-org)",ac:"kritik seviyenin altında ya da bitmiş",kart:"Kritik seviyenin altında"},
    az:{ad:"Siparişlere yetmiyor",c:"#d9b26a",ac:"açık siparişlerin ihtiyacının altında",kart:"Açık siparişlere göre"},
    yeter:{ad:"Yeterli",c:"var(--y-green)",ac:"",kart:"Kritik seviyenin ve ihtiyacın üstünde"},
    takip:{ad:"Stok takibi yapılmayan",c:"#b9b3a9",ac:"stok girilmemiş, kritik seviye yok",kart:"Hiç stok girilmemiş"}
  };
  var ORD=["eksi","kritik","az","yeter","takip"], CAP=60;

  var CSS=[
  H+' #stock{--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-sel:#f4f1ec;--y-blue:#2f5fd8;--y-org:#e8892b;--y-red:#d6452c;--y-green:#2e7a47}',
  '#ys-top,#ys-list,#ys-sw{display:none}',
  /* yeni görünümde orijinali gizle (DOM'da kalır) */
  SN+' > .hero,'+SN+' .stkbar,'+SN+' .osearch{display:none!important}',
  SL+' #stkdivs,'+SL+' #stkkinds,'+SL+' #stkkpi,'+SL+' #stkchips,'+SL+' .stkleft{display:none!important}',
  SN+' #ys-top{display:block}'+SL+' #ys-list{display:block}',
  S+'.ys-off #ys-sw{display:flex}',
  S+'.ys-need #ys-sum,'+S+'.ys-need #ys-tools,'+S+'.ys-need #ys-cats{display:none!important}',
  S+' .ys *{box-sizing:border-box}',
  S+' .ys button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-height:0;min-width:0;width:auto;height:auto;border-radius:0;text-transform:none;transform:none}',
  S+' .ys button:focus-visible,'+S+' .ys input:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  S+' .ys svg{display:block;flex:none}',
  S+' .ys{color:var(--y-ink);font-variant-numeric:tabular-nums}',
  /* başlık */
  S+' .ys-head{display:flex;align-items:center;gap:14px;margin:6px 0 20px;flex-wrap:wrap}',
  S+' .ys-hx{min-width:0;margin-right:auto}',
  S+' .ys-h1{display:block;font-size:30px;line-height:1.1}',
  S+' .ys-sub{color:var(--y-mut);font-size:14px;margin-top:6px}',
  S+' .ys-acts{display:flex;gap:10px}',
  S+' .ys .ys-btn2{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border:1px solid var(--y-line);background:var(--y-card);border-radius:14px;white-space:nowrap;transition:border-color .2s}',
  S+' .ys .ys-btn2:hover{border-color:#cfc9bf}',
  S+' .ys .ys-btn2[aria-pressed="true"]{background:var(--y-ink);border-color:var(--y-ink);color:#fff}',
  S+' .ys .ys-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 20px;background:var(--y-blue);color:#fff;border-radius:14px;white-space:nowrap;transition:background .2s}',
  S+' .ys .ys-cta:hover{background:#2752c2}',
  /* özet kartları */
  S+' .ys-sum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr)) minmax(0,1.2fr);gap:12px;margin-bottom:16px}',
  S+' .ys .ys-gc{display:flex;flex-direction:column;align-items:flex-start;width:100%;min-height:118px;padding:16px 18px;background:var(--y-card);border:1px solid var(--y-line);border-radius:20px;transition:border-color .2s,transform .2s}',
  S+' .ys .ys-gc:hover{border-color:#cfc9bf;transform:translateY(-1px)}',
  S+' .ys .ys-gc[aria-pressed="true"]{border-color:var(--y-ink);box-shadow:inset 0 0 0 1px var(--y-ink)}',
  S+' .ys-gc .n{font-size:32px;line-height:1;margin:10px 0 8px}',
  S+' .ys-gc .s{color:var(--y-mut);font-size:13px;line-height:1.35}',
  S+' .ys .ys-gc.eksi{background:#fdf3f0;border-color:#f0c9bf}'+S+' .ys-gc.eksi .n{color:var(--y-red)}',
  S+' .ys-gc.kritik .n{color:#b8661a}',
  S+' .ys .ys-gc.takip{background:transparent;border-style:dashed}'+S+' .ys-gc.takip .n{color:var(--y-mut)}',
  S+' .ys .ys-gc.deger{cursor:default}'+S+' .ys .ys-gc.deger:hover{transform:none;border-color:var(--y-line)}'+S+' .ys-gc.deger .n{font-size:26px;margin-top:14px}',
  S+' .ys .ys-gc.zero .n{color:var(--y-mut)}',
  /* araçlar */
  S+' .ys-tools{display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap}',
  S+' .ys-fld{flex:1 1 320px;display:flex;align-items:center;gap:10px;min-height:48px;background:var(--y-card);border:1px solid var(--y-line);border-radius:16px;padding:0 14px;color:var(--y-mut)}',
  S+' .ys-fld:focus-within{border-color:var(--y-blue)}',
  S+' .ys .ys-fld input{flex:1;min-width:0;border:0;background:transparent;outline:0;color:var(--y-ink);font:inherit;font-size:15px;padding:0;margin:0;height:46px;box-shadow:none;-webkit-appearance:none;appearance:none}',
  S+' .ys .ys-fld input::placeholder{color:var(--y-mut)}',
  S+' .ys-seg{display:flex;background:#e6e3dd;border-radius:14px;padding:4px;gap:2px;flex:none}',
  S+' .ys .ys-seg button{min-height:40px;padding:0 14px;border-radius:10px;color:var(--y-ink2);white-space:nowrap;transition:background .2s,color .2s}',
  S+' .ys .ys-seg button em{font-style:normal;color:var(--y-mut);margin-left:6px;font-size:12.5px}',
  S+' .ys .ys-seg button[aria-pressed="true"]{background:var(--y-ink);color:#fff}'+S+' .ys .ys-seg button[aria-pressed="true"] em{color:#bdb8af}',
  S+' .ys-cats{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 0 14px;padding:2px 0 4px;-webkit-mask-image:linear-gradient(90deg,#000 92%,transparent);mask-image:linear-gradient(90deg,#000 92%,transparent)}',
  S+' .ys-cats::-webkit-scrollbar{display:none}',
  S+' .ys .ys-cats button{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);white-space:nowrap}',
  S+' .ys .ys-cats button em{font-style:normal;color:var(--y-mut);margin-left:6px}',
  S+' .ys .ys-cats button[aria-pressed="true"]{background:var(--y-ink);border-color:var(--y-ink);color:#fff}'+S+' .ys .ys-cats button[aria-pressed="true"] em{color:#bdb8af}',
  S+' .ys .ys-cats button:last-child{margin-right:28px}',
  /* liste + panel düzeni */
  H+' #stock.ys-on:not(.ys-off) .stkgrid{gap:18px}',
  '@media (min-width:1100px){'+H+' #stock.ys-on:not(.ys-off) .stkgrid{grid-template-columns:minmax(0,1fr) 380px}}',
  S+' #ys-list{background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;overflow:hidden;min-width:0}',
  S+' .ys-gh{display:flex;align-items:center;gap:10px;padding:16px 22px 10px;flex-wrap:wrap}',
  S+' .ys-gh:not(:first-child){border-top:1px solid var(--y-line);margin-top:0;padding-top:18px}',
  S+' .ys-gh .d{width:9px;height:9px;border-radius:50%;flex:none}',
  S+' .ys-gh b{font-size:15.5px}'+S+' .ys-gh span{color:var(--y-mut);font-size:13px}',
  S+' .ys .ys-ln{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(150px,1fr) 118px 86px 44px;gap:16px;align-items:center;width:100%;padding:12px 12px 12px 22px;border-top:1px solid var(--y-line);transition:background .15s}',
  S+' .ys .ys-ln:hover{background:#f7f5f1}',
  S+' .ys .ys-ln.sel{background:var(--y-sel);box-shadow:inset 3px 0 0 var(--y-ink)}',
  S+' .ys-ln .nm{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}',
  S+' .ys-ln .nm > span:first-child{min-width:0;overflow-wrap:anywhere}',
  S+' .ys-tag{font-size:12px;padding:2px 8px;border-radius:7px;background:var(--y-soft);color:var(--y-ink2);white-space:nowrap}',
  S+' .ys-tag.blue{background:#e6ecfb;color:var(--y-blue)}'+S+' .ys-tag.ham{background:#f3eadb;color:#8a5a1c}',
  S+' .ys-ln .sb{color:var(--y-mut);font-size:12.5px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  S+' .ys-gauge{position:relative;height:10px;background:#ebe8e2;border-radius:6px}',
  S+' .ys-gauge i{position:absolute;top:0;bottom:0;border-radius:6px;background:var(--y-ink);min-width:3px}',
  S+' .ys-gauge.neg i{background:var(--y-red)}'+S+' .ys-gauge.kritik i{background:var(--y-org)}',
  S+' .ys-gauge em{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;border-radius:1px;background:var(--y-org)}',
  S+' .ys-gauge em.nd{background:#a9a39a}',
  S+' .ys-gauge .z{position:absolute;top:-3px;bottom:-3px;width:1px;background:#c9c3b9}',
  S+' .ys-gl{font-size:11.5px;color:var(--y-mut);margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  S+' .ys-qty{text-align:right;font-size:16px;white-space:nowrap}',
  S+' .ys-qty small{color:var(--y-mut);font-size:12px;margin-left:3px}',
  S+' .ys-qty.neg{color:var(--y-red)}'+S+' .ys-qty.kritik{color:#b8661a}'+S+' .ys-qty.zero{color:var(--y-mut)}',
  S+' .ys-cost{text-align:right;color:var(--y-ink2);white-space:nowrap;font-size:13.5px}',
  S+' .ys .ys-ed{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;color:var(--y-mut);transition:background .15s,color .15s}',
  S+' .ys .ys-ed:hover{background:var(--y-soft);color:var(--y-ink)}',
  S+' .ys .ys-more{display:block;width:100%;min-height:46px;padding:0 22px;border-top:1px solid var(--y-line);color:var(--y-blue);text-align:left}',
  S+' .ys-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 22px;border-top:1px solid var(--y-line);color:var(--y-mut);font-size:13.5px;flex-wrap:wrap}',
  S+' .ys-foot b{color:var(--y-ink)}',
  S+' .ys-foot.k{justify-content:center;border-top:0;padding-top:0}',
  S+' .ys .ys-link{color:var(--y-blue);min-height:44px;display:inline-flex;align-items:center;white-space:nowrap}',
  S+' .ys .ys-link:hover{text-decoration:underline}',
  S+' .ys .ys-klasik{color:var(--y-mut);font-size:13px;min-height:44px;display:inline-flex;align-items:center}',
  S+' .ys .ys-klasik:hover{color:var(--y-ink);text-decoration:underline}',
  S+' .ys-empty{padding:40px 22px;text-align:center;color:var(--y-mut)}',
  S+' #ys-sw{justify-content:flex-end;margin:0 0 8px}',
  /* orijinal giriş/çıkış paneli: yalnızca görünüm */
  SN+' #stkpanel{background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;box-shadow:none;color:var(--y-ink)}',
  '@media (min-width:1100px){'+SN+' #stkpanel{top:84px;max-height:calc(100vh - 100px)}}',
  SN+' #stkpanel .stkpin{display:flex;flex-wrap:wrap;column-gap:10px;padding:22px}',
  SN+' #stkpanel .stkpin > *{width:100%}',
  SN+' #stkpanel .stkpt h3{font-size:19px;color:var(--y-ink)}'+SN+' #stkpanel .stkpt small{color:var(--y-mut)}',
  SN+' #stkpanel .pcbtn{min-height:40px;border-radius:12px;background:var(--y-soft);border:1px solid var(--y-line);color:var(--y-ink);box-shadow:none}',
  SN+' #stkpanel .stkcur{background:#f1f6f2;border:0;border-radius:16px;padding:16px 18px;margin-top:14px}',
  SN+' #stkpanel .stkcur:has(b.low){background:#fdf3e8}'+SN+' #stkpanel .stkcur:has(b.zero){background:#fdf3f0}',
  SN+' #stkpanel .stkcur>small{color:var(--y-mut);text-transform:none}',
  SN+' #stkpanel .stkcur b{font-size:38px;color:var(--y-ink)}'+SN+' #stkpanel .stkcur b.zero{color:var(--y-red)}'+SN+' #stkpanel .stkcur b.low{color:#b8661a}',
  SN+' #stkpanel .stkcur b i{color:var(--y-mut);font-size:16px}',
  SN+' #stkpanel .stkmeta span:not(.stkpill){background:rgba(255,255,255,.7);border-color:transparent;color:var(--y-ink2)}',
  SN+' #stkpanel .stkpin h4{margin:20px 0 10px;color:var(--y-ink)}',
  SN+' #stkpanel .stkseg{background:var(--y-soft);border:0;border-radius:14px;padding:4px;gap:4px}',
  SN+' #stkpanel .stkseg button{height:44px;border-radius:11px;color:var(--y-ink2)}',
  SN+' #stkpanel .stkseg button[aria-pressed=true][data-stkmode=in]{background:var(--y-green);color:#fff}',
  SN+' #stkpanel .stkseg button[aria-pressed=true][data-stkmode=out]{background:var(--y-red);color:#fff}',
  SN+' #stkpanel .stkf{grid-template-columns:1fr;gap:6px;margin-top:12px}',
  SN+' #stkpanel .stkf>label{color:var(--y-mut);font-size:12.5px}',
  SN+' #stkpanel .stkf:has(#stkd),'+SN+' #stkpanel .stkf:has(#stkr){width:calc(50% - 5px)}',
  SN+' #stkpanel .fin{background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;color:var(--y-ink);min-height:48px;box-shadow:none}',
  SN+' #stkpanel .fin:focus{border-color:var(--y-blue)}',
  SN+' #stkpanel .stkqw{background:var(--y-card);border-radius:14px;border-color:var(--y-line)}',
  SN+' #stkpanel .stkqw .fin{border:0;min-height:50px;font-size:18px}',
  SN+' #stkpanel .stkqw span{background:var(--y-soft);border-left-color:var(--y-line);color:var(--y-mut)}',
  SN+' #stkpanel .stkquick{margin:10px 0 0;gap:6px}',
  SN+' #stkpanel .stkquick button{height:40px;padding:0 14px;border-radius:11px;background:var(--y-card);border:1px solid var(--y-line);color:var(--y-ink)}',
  SN+' #stkpanel .stkquick button:hover{border-color:#cfc9bf}',
  SN+' #stkpanel .btn.stksave,'+SN+' #stkpanel .btn.stksave.out{height:52px;border-radius:14px;background:var(--y-ink);box-shadow:none;color:#fff;margin-top:16px}',
  SN+' #stkpanel .stkinfo{color:var(--y-mut)}',
  SN+' #stkpanel #stkuse{order:20}',
  SN+' #stkpanel .stkpin > h4:last-of-type{order:30}'+SN+' #stkpanel #stkmoves{order:31}',
  SN+' #stkpanel .stkmv{background:transparent;border:0;border-top:1px solid var(--y-line);border-radius:0;margin:0;padding:10px 0}',
  SN+' #stkpanel .stkmv .a{width:26px;height:26px;border-radius:8px}',
  SN+' #stkpanel .stkmv.in .a{background:#e3efe6;color:var(--y-green)}'+SN+' #stkpanel .stkmv.out .a{background:#fbe6e1;color:var(--y-red)}',
  SN+' #stkpanel .stkmv.in b{color:var(--y-green)}'+SN+' #stkpanel .stkmv.out b{color:var(--y-red)}'+SN+' #stkpanel .stkmv small{color:var(--y-mut)}',
  SN+' #stkpanel .stkul{background:transparent;border:0;padding:0;gap:0}',
  SN+' #stkpanel .stkur{background:transparent;border:0;border-top:1px solid var(--y-line);border-radius:0;box-shadow:none;padding:10px 0}',
  SN+' #stkpanel .stkuth{border-radius:10px}',
  SN+' #stkpanel .stkempty,'+SN+' #stkpanel .stkue{background:var(--y-soft);border:0;border-radius:14px;color:var(--y-mut)}',
  SN+' #stkpanel .stkmore,'+SN+' #stkpanel .stkumore{min-height:44px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);color:var(--y-ink)}',
  SN+' #stkpanel .stkph .ic{filter:grayscale(1);opacity:.6}'+SN+' #stkpanel .stkph small{color:var(--y-mut)}',
  '@media (max-width:1099px){'+SN+' #stkpanel .stkpin{padding:18px}'+SN+' #stkpanel.open{border-radius:0;border:0;z-index:65;padding-bottom:calc(24px + env(safe-area-inset-bottom,0px))}'+SN+' #stkpanel.open .stkx{color:var(--y-ink);background:rgba(251,250,248,.94);border-bottom-color:var(--y-line);min-height:52px}}',
  /* telefonda panel tam ekran açılır: giriş animasyonunun bıraktığı transform "fixed" paneli sayfaya hapsetmesin */
  '@media (max-width:1099px){'+S+':has(#stkpanel.open),'+S+':has(#stkpanel.open) .stkpage{animation:none;transform:none}}',
  /* gereken malzemeler (orijinal liste) — sakin kart rengi */
  S+'.ys-need .stkleft{background:var(--y-card);border-color:var(--y-line);border-radius:22px}',
  /* telefon */
  '@media (max-width:760px){',
  S+' .ys-head{margin:0 0 14px;gap:10px}',
  S+' .ys-hx{display:none}',
  S+' .ys-acts{width:100%}',
  S+' .ys .ys-acts > *{flex:1;padding:0 12px}',
  S+' .ys-sum{grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}',
  S+' .ys .ys-gc{min-height:0;padding:14px;border-radius:18px}',
  S+' .ys-gc .n{font-size:26px;margin:8px 0 0}',
  S+' .ys-gc .s{display:none}',
  S+' .ys .ys-gc.deger{grid-column:1 / -1;order:9}',
  S+' .ys-gc.deger .n{font-size:22px}',
  S+' .ys-tools{gap:8px}',
  S+' .ys-fld{flex-basis:100%}',
  S+' .ys-segs{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;width:100%}'+S+' .ys-segs::-webkit-scrollbar{display:none}',
  S+' .ys .ys-seg button{min-height:40px;padding:0 12px}',
  S+' #ys-list{border-radius:20px}',
  S+' .ys-gh{padding:14px 16px 8px}'+S+' .ys-gh span{display:none}',
  S+' .ys .ys-ln{grid-template-columns:minmax(0,1fr) auto;gap:6px 12px;padding:13px 16px}',
  S+' .ys-ln .gw{grid-column:1 / -1;grid-row:2}',
  S+' .ys-ln .ys-cost,'+S+' .ys-ln .ys-ed{display:none}',
  S+' .ys-foot{padding:12px 16px}',
  S+' .ys .ys-more{padding:0 16px}',
  '}',
  '@media (max-width:1099px) and (min-width:761px){'+S+' .ys-sum{grid-template-columns:repeat(3,minmax(0,1fr))}}',
  S+' .ys-segs{display:contents}',
  '@media (max-width:760px){'+S+' .ys-segs{display:flex}}',
  '@media (prefers-reduced-motion:reduce){'+S+' .ys *,'+SN+' #stkpanel *{transition:none!important}'+S+' .ys .ys-gc:hover{transform:none}}'
  ].join("\n").replace(/\{([^{}]*)\}/g,function(a,b){return "{"+b.split(";").map(function(d){d=d.trim(); return !d||/!important$/.test(d)?d:d+"!important"}).filter(Boolean).join(";")+"}"});
  /* tema-kb.css kuralları !important kullanıyor; bu ekranın kuralları daha özgül + !important ile onları geçer */

  var st={grp:"",open:{},takip:false}, built=false, last="";
  function inject(){if($("ys-style"))return; var s=document.createElement("style"); s.id="ys-style"; s.textContent=CSS; document.head.appendChild(s)}
  function klasik(){try{return localStorage.getItem(KL)==="1"}catch(e){return false}}
  function build(){
    var stock=$("stock"), page=stock&&stock.querySelector(".stkpage"), grid=stock&&stock.querySelector(".stkgrid");
    if(!page||!grid)return false;
    if($("ys-top"))return true;
    var sw=document.createElement("div"); sw.id="ys-sw"; sw.className="ys";
    sw.innerHTML='<button type="button" class="ys-link" data-ys-klasik="0">Yeni görünüme dön ›</button>';
    var top=document.createElement("div"); top.id="ys-top"; top.className="ys";
    top.innerHTML='<div class="ys-head"><div class="ys-hx"><b class="ys-h1">Stok</b><div class="ys-sub" id="ys-sub"></div></div>'+
      '<div class="ys-acts"><button type="button" class="ys-btn2" id="ys-need" aria-pressed="false">'+ICO.list+'<span>Gereken malzemeler</span></button><button type="button" class="ys-cta" id="ys-new">'+ICO.plus+'Yeni malzeme</button></div></div>'+
      '<div class="ys-sum" id="ys-sum"></div>'+
      '<div class="ys-tools" id="ys-tools"><label class="ys-fld">'+ICO.srch+'<input id="ys-q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Malzeme adı, kategori veya tedarikçi" aria-label="Malzeme ara"></label><div class="ys-segs" id="ys-segs"></div></div>'+
      '<div class="ys-cats" id="ys-cats" role="group" aria-label="Kategori"></div>';
    page.insertBefore(top,page.firstChild); page.insertBefore(sw,page.firstChild);
    var list=document.createElement("section"); list.id="ys-list"; list.className="ys"; list.setAttribute("aria-label","Malzemeler");
    grid.insertBefore(list,grid.firstChild);
    $("ys-q").addEventListener("input",function(e){var o=$("stksearch"); if(!o)return; o.value=e.target.value; o.dispatchEvent(new Event("input",{bubbles:true}))});
    $("ys-new").addEventListener("click",function(){var b=$("stknew"); if(b)b.click()});
    $("ys-need").addEventListener("click",function(){var b=$("stkneedbtn"); if(b&&!b.disabled)b.click()});
    stock.addEventListener("click",click);
    return true;
  }
  function orig(){
    var g=function(sel,at){var b=document.querySelector(sel+' [aria-pressed="true"]'); return b?(b.getAttribute(at)||""):""};
    var nb=$("stkneedbtn"), pn=$("stkpanel");
    return {div:g("#stkdivs","data-stkdiv")||"all",kind:g("#stkkinds","data-stkkind"),cat:g("#stkchips","data-stkcat"),
      q:($("stksearch")||{}).value||"",need:!!(nb&&nb.getAttribute("aria-pressed")==="true"),needOff:!!(nb&&nb.disabled),sel:(pn&&pn.dataset.mid)||""};
  }
  function needMap(u){var m=null; try{m=u.matNeed}catch(e){} return (m&&typeof m==="object")?m:null}
  function needOf(u,m,nm){if(!nm||m._div!==(u.div||{}).id)return null; var v=+nm[m.id]; return v>0?v:null}
  function grpOf(m,nd){var s=+m.stock||0, c=+m.crit||0; if(s<0)return "eksi"; if(c>0&&s<=c)return "kritik"; if(nd!==null&&nd>s+1e-9)return "az"; if(s>0)return "yeter"; return "takip"}
  function row(x,o){
    var m=x.m, s=+m.stock||0, c=+m.crit||0, nd=x.nd, g=x.g, u=E(m.unit||"adet");
    var lo=Math.min(0,s)*1.1, hi=Math.max(s,c*1.5,nd||0,1)*1.1, pos=function(v){return Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100))}, z=pos(0);
    var tags=(o.div==="all"?'<span class="ys-tag'+(m._div==="rozet"?' blue':'')+'">'+E(divName(m._div))+'</span>':'')+(m.kind==="ham"?'<span class="ys-tag ham">Hammadde</span>':'');
    var sub=[catOf(m),m.sup].filter(Boolean).map(E).join(", ");
    var gl=(c>0?'kritik '+N(c):'kritik seviye yok')+(nd!==null?', gereken '+N(nd):'');
    var gauge='<div class="ys-gauge'+(s<0?' neg':g==="kritik"?' kritik':'')+'">'+(s<0?'<span class="z" style="left:'+z+'%"></span>':'')+
      (s!==0?'<i style="left:'+(s<0?pos(s):z)+'%;width:'+Math.abs(pos(s)-z)+'%"></i>':'')+(c>0?'<em style="left:'+pos(c)+'%"></em>':'')+(nd!==null?'<em class="nd" style="left:'+pos(nd)+'%"></em>':'')+'</div>';
    var qc=s<0?' neg':g==="kritik"?' kritik':s===0?' zero':'';
    return '<div class="ys-ln'+(key(m)===o.sel?' sel':'')+'" data-matsel="'+E(key(m))+'" role="button" tabindex="0" aria-label="'+E(m.name)+', '+N(s)+' '+u+'">'+
      '<div style="min-width:0"><div class="nm"><span>'+E(m.name)+'</span>'+tags+'</div><div class="sb">'+sub+'</div></div>'+
      '<div class="gw">'+gauge+'<div class="ys-gl">'+gl+'</div></div>'+
      '<div class="ys-qty'+qc+'">'+N(s)+'<small>'+u+'</small></div>'+
      '<div class="ys-cost">'+(+m.p>0?TL(m.p):'—')+'</div>'+
      '<button type="button" class="ys-ed" data-matedit="'+E(key(m))+'" aria-label="'+E(m.name)+' düzenle" title="Düzenle">'+ICO.pen+'</button></div>';
  }
  function render(){
    var u=U(), stock=$("stock");
    if(!u||!stock)return;
    if(R.getAttribute("data-yeni")!=="b"){stock.classList.remove("ys-on"); return}
    inject(); if(!build())return;
    stock.classList.add("ys-on"); stock.classList.toggle("ys-off",klasik());
    if(stock.hidden)return;
    var o=orig(); stock.classList.toggle("ys-need",o.need);
    var nb=$("ys-need"); nb.setAttribute("aria-pressed",String(o.need)); nb.lastChild.textContent=o.need?"Stok listesine dön":"Gereken malzemeler"; nb.disabled=o.needOff;
    var qi=$("ys-q"); if(qi&&document.activeElement!==qi&&qi.value!==o.q)qi.value=o.q;
    var all=(u.allMaterials||[]), nm=needMap(u), hasNeed=!!nm, qf=fold(o.q.trim());
    /* filtre: uygulamadaki stok ekranıyla aynı kurallar (bölüm, tür, kategori, arama) */
    var base=all.filter(function(m){return o.div==="all"||m._div===o.div});
    var byQ=base.filter(function(m){return !qf||fold([m.name,catOf(m),m.sup,m.note,divName(m._div)].join(" ")).indexOf(qf)>-1});
    var byK=byQ.filter(function(m){return !o.kind||(m.kind==="ham"?"ham":"yari")===o.kind});
    var rows=byK.filter(function(m){return !o.cat||catOf(m)===o.cat}).map(function(m){var nd=needOf(u,m,nm); return {m:m,nd:nd,g:grpOf(m,nd)}});
    /* özet (seçili bölüm, tüm türler) */
    var cnt={eksi:0,kritik:0,az:0,yeter:0,takip:0}, val=0, priced=0;
    base.forEach(function(m){var nd=needOf(u,m,nm); cnt[grpOf(m,nd)]++; var s=+m.stock||0, p=+m.p||0; if(p>0){priced++; if(s>0)val+=s*p}});
    var valTxt=N(Math.round(val))+" ₺";
    var html=JSON.stringify([o,st,rows.length,all.length,cnt,val,hasNeed,rows.map(function(r){return key(r.m)+"|"+r.m.stock+"|"+r.m.crit+"|"+r.m.p+"|"+r.m.name+"|"+r.nd}).join(",")]);
    if(html===last)return; last=html;
    $("ys-sub").textContent=o.need?"Gereken malzemeler: açık siparişlerin kalan adedine göre (reçete × kalan adet).":!u.allMaterials||!all.length?"Malzemeler yükleniyor…":N(base.length)+" malzeme"+(priced?" · stok değeri ≈ "+valTxt:"")+". Önce müdahale gerekenler; çubukta turuncu çizgi kritik seviye"+(hasNeed?", gri çizgi açık siparişlerin ihtiyacı.":".");
    /* kartlar */
    var cards=["eksi","kritik",hasNeed?"az":"deger","yeter","takip"].map(function(k){
      if(k==="deger")return '<div class="ys-gc deger" role="note"><b class="a">Stok değeri</b><b class="n">'+(priced?valTxt:"—")+'</b><span class="s">'+(priced?"Birim maliyeti girilmiş "+N(priced)+" malzemeye göre":"Birim maliyet girilmemiş")+'</span></div>';
      var G=GR[k];
      return '<button type="button" class="ys-gc '+k+(cnt[k]?'':' zero')+'" data-ys-grp="'+k+'" aria-pressed="'+(st.grp===k)+'"><b class="a">'+G.ad+'</b><b class="n">'+N(cnt[k])+'</b><span class="s">'+G.kart+'</span></button>'}).join("");
    $("ys-sum").innerHTML=cards;
    /* tür + bölüm */
    var nh=byQ.filter(function(m){return m.kind==="ham"}).length;
    var kinds=[["","Tümü",byQ.length],["ham","Hammadde",nh],["yari","Yarı mamul / parça",byQ.length-nh]];
    var divs=[{id:"all",name:"Hepsi"}].concat((u.div||{}).all||[]); if(all.some(function(m){return m._div==="bosta"}))divs.push({id:"bosta",name:"Boşta"});
    $("ys-segs").innerHTML='<div class="ys-seg" role="group" aria-label="Tür">'+kinds.map(function(k){return '<button type="button" data-stkkind="'+k[0]+'" aria-pressed="'+(o.kind===k[0])+'">'+k[1]+'<em>'+N(k[2])+'</em></button>'}).join("")+'</div>'+
      (divs.length>2?'<div class="ys-seg" role="group" aria-label="Bölüm">'+divs.map(function(d){return '<button type="button" data-stkdiv="'+E(d.id)+'" aria-pressed="'+(o.div===d.id)+'">'+E(d.name)+'</button>'}).join("")+'</div>':'');
    /* kategoriler */
    var cc={}; byK.forEach(function(m){var c=catOf(m); cc[c]=(cc[c]||0)+1});
    var cats=Object.keys(cc).sort(function(a,b){return cc[b]-cc[a]||a.localeCompare(b,"tr")}); if(o.cat&&!cc[o.cat]){cats.unshift(o.cat); cc[o.cat]=0}
    var ce=$("ys-cats"), sl=ce.scrollLeft;
    ce.innerHTML='<button type="button" data-stkcat="" aria-pressed="'+(!o.cat)+'">Tümü<em>'+N(byK.length)+'</em></button>'+cats.map(function(c){return '<button type="button" data-stkcat="'+E(c)+'" aria-pressed="'+(o.cat===c)+'">'+E(c)+'<em>'+N(cc[c])+'</em></button>'}).join("");
    ce.scrollLeft=sl;
    /* liste */
    var by={}; rows.forEach(function(r){(by[r.g]=by[r.g]||[]).push(r)});
    var nmc=function(a,b){return String(a.m.name||"").localeCompare(String(b.m.name||""),"tr",{numeric:true})};
    if(by.eksi)by.eksi.sort(function(a,b){return (+a.m.stock||0)-(+b.m.stock||0)||nmc(a,b)});
    if(by.kritik)by.kritik.sort(function(a,b){return (+a.m.stock||0)/(+a.m.crit||1)-(+b.m.stock||0)/(+b.m.crit||1)||nmc(a,b)});
    if(by.az)by.az.sort(function(a,b){return (b.nd-(+b.m.stock||0))-(a.nd-(+a.m.stock||0))||nmc(a,b)});
    if(by.yeter)by.yeter.sort(nmc); if(by.takip)by.takip.sort(nmc);
    var h="", shown=0;
    ORD.forEach(function(k){
      var l=by[k]; if(!l||!l.length)return; if(st.grp&&st.grp!==k)return;
      if(k==="takip"&&!st.takip&&st.grp!=="takip")return;
      var G=GR[k], cap=st.open[k]?l.length:CAP;
      h+='<div class="ys-gh"><span class="d" style="background:'+G.c+'"></span><b>'+G.ad+'</b><span>'+N(l.length)+' malzeme'+(G.ac?', '+G.ac:'')+'</span></div>'+l.slice(0,cap).map(function(r){return row(r,o)}).join("");
      if(l.length>cap)h+='<button type="button" class="ys-more" data-ys-more="'+k+'">'+N(l.length-cap)+' malzeme daha göster</button>';
      shown+=l.length;
    });
    var nt=(by.takip||[]).length;
    if(!all.length)h='<div class="ys-empty">Malzemeler yükleniyor…</div>';
    else if(!shown&&!(nt&&!st.takip&&!st.grp))h='<div class="ys-empty">'+(st.grp?'Bu grupta malzeme yok.':base.length?'Aramayla eşleşen malzeme yok.':'Henüz malzeme tanımlı değil. “Yeni malzeme” ile ilkini ekleyin.')+'</div>';
    else if(!shown)h='<div class="ys-empty">Takip edilen malzeme yok.</div>';
    var foot='<div class="ys-foot">'+(nt&&!st.grp?'<span>Stok takibi yapılmayan <b>'+N(nt)+'</b> malzeme ayrı listede, kırmızı uyarı göstermez.</span><button type="button" class="ys-link" data-ys-takip="1">'+(st.takip?'Listeyi kapat':'Listeyi aç')+'</button>':st.grp?'<span>'+GR[st.grp].ad+' gösteriliyor.</span><button type="button" class="ys-link" data-ys-grp="">Hepsini göster</button>':'<span></span>')+'</div>'+
      '<div class="ys-foot k"><button type="button" class="ys-klasik" data-ys-klasik="1">Klasik görünüm</button></div>';
    $("ys-list").innerHTML=h+foot;
  }
  function click(e){
    var t=e.target.closest&&e.target.closest("[data-ys-grp],[data-ys-more],[data-ys-takip],[data-ys-klasik]"); if(!t)return;
    var d=t.dataset;
    if(d.ysKlasik!==undefined){try{localStorage.setItem(KL,d.ysKlasik==="1"?"1":"0")}catch(x){} last=""; render(); window.scrollTo(0,0); return}
    if(d.ysGrp!==undefined){st.grp=(st.grp===d.ysGrp?"":d.ysGrp); render(); return}
    if(d.ysMore){st.open[d.ysMore]=true; render(); return}
    if(d.ysTakip){st.takip=!st.takip; render(); return}
  }
  function keydown(e){if((e.key===" "||e.key==="Spacebar")&&e.target&&e.target.classList&&e.target.classList.contains("ys-ln")){e.preventDefault(); e.target.click()}}
  var rq=0; function schedule(){if(rq)return; rq=1; requestAnimationFrame(function(){rq=0; try{render()}catch(err){if(window.console)console.warn("yeni/stok:",err)}})}
  function start(){
    if(!window.UDY||!$("stkrows")){setTimeout(start,150); return}
    inject(); UDY.on("render",schedule); schedule();
    document.addEventListener("keydown",keydown);
    try{var mo=new MutationObserver(schedule);
      mo.observe($("stkrows"),{childList:true});
      mo.observe($("stock"),{attributes:true,attributeFilter:["hidden"]});
      ["stkkinds","stkdivs","stkchips"].forEach(function(i){var el=$(i); if(el)mo.observe(el,{childList:true})});
      var pn=$("stkpanel"); if(pn)mo.observe(pn,{attributes:true,attributeFilter:["data-mid"]});
      new MutationObserver(function(){last=""; schedule()}).observe(R,{attributes:true,attributeFilter:["data-yeni"]});
    }catch(err){}
  }
  start();
})();
