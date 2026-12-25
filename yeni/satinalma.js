/* yeni/satinalma.js — Yeni · Sakin (deneme) "Satın Alma" ekranı (#po).
   Yalnızca html[data-yeni="b"] iken çalışır. SADECE SUNUM: veri yazmaz, hesap yapmaz.
   Uygulamanın kendi Satın Alma ekranı (İhtiyaçlar · Siparişler · Tedarikçiler) olduğu gibi çizilir; bu dosya
   büyük siyah başlık kartını kaldırıp ekranı tam genişliğe açar, sade bir başlık ekler, durum kutularındaki emojileri
   çizgi ikonlarla değiştirir ve her şeyi Yeni Sakin diliyle (sıcak beyaz kartlar, ince çizgiler, koyu seçili çipler,
   mavi ana düğme) yeniden boyar. ".kbx" sınıflı ek bilgiler (kalem adları, "X gün geçti", KDV dahil/hariç, hızlı
   eylemler) yalnızca burada görünür. Tüm tıklamalar uygulamanın kendi data-* özniteliklerine gider.
   Yazı tipi uygulamadan miras alınır (Outfit). */
(function(){
  "use strict";
  var R=document.documentElement;
  function $(id){return document.getElementById(id)}
  function on(){return R.getAttribute("data-yeni")==="b"}
  var H='html:root:root:root:root:root:root:root:root[data-yeni="b"]';
  var P=H+' #po.ysa';
  var SH='0 1px 2px rgba(29,28,26,.03),0 6px 20px -14px rgba(29,28,26,.14)';
  var CSS=[
  'html:not([data-yeni="b"]) #ysa-head{display:none!important}',
  P+'{--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-sel:#ece9e3;--y-blue:#2f5fd8;--y-org:#e8892b;--y-org2:#b8661a;--y-red:#d6452c;--y-green:#2e7a47;--poa:#2f5fd8;--poa2:#2752c2;--surface:#fbfaf8;--line:#e2ded8;--ink:#1d1c1a;--ink2:#7d786f;--bg:#f3f1ed;--bad:#d6452c;display:block!important;max-width:1600px!important;color:var(--y-ink)}',
  P+'[hidden]{display:none!important}',
  P+'>.hero,'+P+'>.ohero{display:none!important}',
  P+' *{box-sizing:border-box}',
  P+' button:focus-visible,'+P+' a:focus-visible,'+P+' [role=button]:focus-visible,'+P+' [role=checkbox]:focus-visible{outline:2px solid var(--y-blue)!important;outline-offset:2px}',
  /* başlık */
  P+' #ysa-head{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin:6px 0 18px}',
  P+' #ysa-head .hx{margin-right:auto;min-width:0}',
  P+' #ysa-head .hx,'+P+' #ysa-head h1{text-align:left}',
  P+' #ysa-head h1{margin:0;font-size:30px;line-height:1.1;font-weight:600;letter-spacing:-.02em;color:var(--y-ink)}',
  P+' #ysa-head p{margin:6px 0 0;color:var(--y-mut);font-size:14px}',
  P+' #ysa-head .st{display:flex;gap:8px;flex-wrap:wrap}',
  P+' #ysa-head .st span{display:inline-flex;align-items:baseline;gap:6px;padding:8px 14px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);font-size:13px;color:var(--y-mut)}',
  P+' #ysa-head .st b{font-size:17px;color:var(--y-ink);font-variant-numeric:tabular-nums}',
  P+' #ysa-head .st span.r b{color:var(--y-red)}',
  P+' #pobody{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px}',
  P+' #pobody>*{flex:1 1 100%;min-width:0}',
  P+' #pobody>.pobar{flex:1 1 560px}',
  P+' #pobody>.podivs{flex:0 0 auto;margin:0!important}',
  P+' .stkpager .kbx{display:inline}',
  P+' .porow.hd>*,'+P+' .porow.hd .c2{font-size:12.5px!important;font-weight:500!important;color:var(--y-mut)!important}',
  P+' .porow.hd .c8 small{display:inline;margin-left:4px;font-size:12.5px}',
  /* ana sekmeler */
  P+' .potabs{display:flex!important;width:100%;gap:4px!important;padding:5px!important;margin:0 0 18px!important;border-radius:16px!important;background:#e6e3dd!important;border:0!important;box-shadow:none!important}',
  P+' .potabs button{flex:1 1 0;height:48px!important;border-radius:12px!important;font-size:15px!important;font-weight:600!important;color:var(--y-ink2)!important;background:transparent!important;box-shadow:none!important;justify-content:center}',
  P+' .potabs button em{font-size:12px!important;padding:2px 8px;border-radius:99px;background:rgba(29,28,26,.08);opacity:1!important}',
  P+' .potabs button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important}',
  P+' .potabs button[aria-pressed=true] em{background:rgba(255,255,255,.18)}',
  P+' .potabs button[data-potab=need]:not([aria-pressed=true]) em{background:#fbe3dc;color:var(--y-red)}',
  /* genel düğmeler */
  P+' .btn{border-radius:14px!important;min-height:44px;background:var(--y-blue)!important;color:#fff!important;box-shadow:none!important;border:0!important;font-weight:600!important}',
  P+' .btn.ghost,'+P+' a.btn.ghost{background:var(--y-card)!important;color:var(--y-ink)!important;border:1px solid var(--y-line)!important}',
  P+' .btn.ghost:hover{border-color:#cfc9bf!important}',
  P+' .search,'+P+' .fin{background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:14px!important;box-shadow:none!important;color:var(--y-ink)!important}',
  P+' .search:focus,'+P+' .fin:focus{border-color:var(--y-blue)!important;box-shadow:0 0 0 3px rgba(47,95,216,.15)!important}',
  /* siparişler: ihtiyaç şeridi */
  P+' .poneed.kbx{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:4px 14px;width:100%;padding:14px 18px;margin:0 0 14px;border-radius:18px;background:#fdf3f0;border:1px solid #f0c9bf;text-align:left;cursor:pointer;color:var(--y-ink);font:inherit}',
  P+' .poneed b{font-weight:600}'+P+' .poneed span{color:var(--y-mut);font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+P+' .poneed em{font-style:normal;color:var(--y-blue);font-weight:600;white-space:nowrap}',
  /* durum kutuları: tek satır, sade ikon */
  P+' .pokpi{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:10px!important;margin-bottom:14px}',
  P+' .pokpi .pok:last-child{grid-column:auto!important}',
  P+' .pok{min-height:0;padding:14px 16px!important;border-radius:18px!important;background:var(--y-card)!important;border:1px solid var(--y-line)!important;box-shadow:none!important;align-items:flex-start!important;gap:12px!important;transition:border-color .2s,transform .2s}',
  P+' .pok::before{display:none!important}',
  P+' .pok:hover{border-color:#cfc9bf!important;transform:translateY(-1px)}',
  P+' .pok .pi{width:34px!important;height:34px!important;border-radius:10px!important;background:color-mix(in srgb,var(--pk) 12%,#fff)!important;color:var(--pk);font-size:0!important}',
  P+' .pok .pi svg{width:18px;height:18px}',
  P+' .pok small{font-size:12.5px!important;font-weight:500!important;color:var(--y-mut)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .pok b{font-size:26px!important;font-weight:600!important;color:var(--y-ink)!important;margin:2px 0}',
  P+' .pok em{font-size:12px!important;color:var(--y-mut)!important;font-weight:400!important}',
  P+' .pok[aria-pressed=true]{border-color:var(--y-ink)!important;box-shadow:inset 0 0 0 1px var(--y-ink)!important;background:#fff!important}',
  /* filtreler tek satırda */
  P+' .pobar{display:flex!important;flex-wrap:wrap;align-items:center;gap:8px!important;margin:0!important}',
  P+' .pobar .search{flex:1 1 260px;height:46px!important}',
  P+' .pobar select{flex:0 0 200px;height:46px!important}',
  P+' .pobar .btn{height:46px!important;padding:0 18px!important}',
  P+' .podivs{display:inline-flex!important;flex-wrap:wrap;gap:3px!important;padding:4px!important;margin:10px 0 0!important;border-radius:14px!important;background:#e6e3dd!important;border:0!important;grid-template-columns:none!important;width:auto!important}',
  P+' .podivs button{flex:0 0 auto!important;height:36px!important;min-height:0!important;padding:0 12px!important;border-radius:10px!important;background:transparent!important;border:0!important;box-shadow:none!important;color:var(--y-ink2)!important;font-size:13px!important;font-weight:500!important;width:auto!important}',
  P+' .podivs button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important}',
  P+' .podivs button i{width:8px!important;height:8px!important}',
  P+' .pofilt{margin-top:10px}',
  /* sipariş tablosu */
  P+' .potable{margin-top:14px!important;background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:20px!important;box-shadow:'+SH+'!important}',
  P+' .porow{border-top:1px solid var(--y-line)!important;background:transparent!important}',
  P+' .porow:not(.hd):hover{background:var(--y-soft)!important}',
  P+' .porow .c1 b{color:var(--y-blue)!important;font-weight:600!important;font-size:14px!important}',
  P+' .porow .c2{font-weight:600!important;font-size:14.5px!important}',
  P+' .porow .c2 small{color:var(--y-mut)!important;font-weight:400!important}',
  P+' .porow .kbx{display:revert}',
  P+' .porow span.kbx.c10,'+P+' .porow span.kbx.c11{display:block}',
  P+' .porow .c10 small,'+P+' .porow .c8 small{display:block;font-size:11.5px;color:var(--y-mut);font-weight:400}',
  P+' .porow em.kbx.lt{display:block;font-style:normal;font-size:11.5px;color:var(--y-red);font-weight:600}',
  P+' .porow .late{color:var(--y-red)!important}',
  P+' .porow .c8 b{font-weight:600!important;font-size:14.5px!important}',
  P+' .porow .c11{display:flex!important;gap:6px;justify-content:flex-end;flex-wrap:wrap}',
  P+' .poqa{height:34px;padding:0 12px;border-radius:10px;border:1px solid var(--y-line);background:var(--y-card);color:var(--y-ink);font:inherit;font-size:13px;font-weight:500;cursor:pointer;white-space:nowrap;text-transform:none}',
  P+' .poqa.pri{background:var(--y-ink);border-color:var(--y-ink);color:#fff}',
  P+' .poqa:hover{border-color:#cfc9bf}',
  P+' .pobd{font-weight:600!important;padding:5px 10px!important}',
  P+' .pobd.s-rfq{background:#eceaf8!important;color:#4b43a8!important}',
  P+' .pobd.s-sent{background:#e7eefc!important;color:var(--y-blue)!important}',
  P+' .pobd.s-po,'+P+' .pobd.s-partial{background:#fbeedd!important;color:var(--y-org2)!important}',
  P+' .pobd.s-done{background:#e5f1e8!important;color:var(--y-green)!important}',
  P+' .stkpager{border-top:1px solid var(--y-line);padding:12px 16px;color:var(--y-mut)}',
  '@container po (min-width:1080px){'+P+' .porow,'+P+' .porow.hd{grid-template-columns:96px minmax(0,1.9fr) minmax(0,.8fr) 92px 122px 122px 140px 150px minmax(150px,.9fr)!important;grid-template-areas:"c1 c2 c3 c10 c5 c6 c8 c9 c11"!important;gap:12px!important;padding:14px 18px!important}'+
    P+' .porow .c4,'+P+' .porow .c7{display:none!important}'+P+' .porow.hd{display:grid!important;background:var(--y-soft)!important}'+P+' .porow .c10{grid-area:c10}'+P+' .porow .c11{grid-area:c11}'+P+' .porow.hd>*{font-weight:500!important;letter-spacing:.02em}}',
  '@container po (min-width:740px) and (max-width:1079.98px){'+P+' .porow,'+P+' .porow.hd{grid-template-columns:84px minmax(0,1.6fr) 110px 120px 130px minmax(120px,1fr)!important;grid-template-areas:"c1 c2 c5 c8 c9 c11"!important;gap:10px!important}'+
    P+' .porow .c3,'+P+' .porow .c4,'+P+' .porow .c6,'+P+' .porow .c7,'+P+' .porow .c10{display:none!important}'+P+' .porow .c11{grid-area:c11}}',
  /* kalem alt satırları: ad + tür, miktar, bölüm, hangi sipariş/ürün için */
  P+' .porow .c2 small>.kbx{display:none!important}',
  P+' .porow .cln{grid-column:1/-1!important;grid-row:auto;display:flex;flex-direction:column;gap:0;margin:2px 0 0;padding:4px 0 0 12px;border-left:2px solid var(--y-line)}',
  P+' .porow .c2{min-width:0}'+P+' .porow .c2 .pnm{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .porow .poli{display:grid!important;grid-template-columns:minmax(0,1.5fr) minmax(0,2fr) 110px 120px;gap:12px;align-items:center;padding:7px 0;font:400 13px var(--font-ui)!important;color:var(--y-ink2)!important}',
  P+' .porow .poli.hd{padding:2px 0 4px;font-size:11.5px!important;color:var(--y-mut)!important;font-weight:500!important;border:0!important}',
  P+' .porow .poli.hd .plq,'+P+' .porow .poli.hd .plp{text-align:right}',
  P+' .porow .poli+.poli:not(.hd){border-top:1px dashed var(--y-line)}'+P+' .porow .poli.hd+.poli{border-top:1px solid var(--y-line)}',
  P+' .porow .poli.more{display:block!important;color:var(--y-mut)!important;font-size:12.5px!important}',
  P+' .porow .poli .pln{min-width:0;display:flex;align-items:center;gap:8px}'+P+' .porow .poli .pln b{font-weight:600;color:var(--y-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
  P+' .porow .poli .plk{flex:none;margin:0!important;opacity:1!important;padding:1px 8px;border-radius:7px;font-size:11.5px;background:var(--y-soft);color:var(--y-ink2);white-space:nowrap}',
  P+' .porow .poli .plk.k-ham{background:#e8eefc;color:var(--y-blue)}'+P+' .porow .poli .plk.k-tool{background:#f3e9fb;color:#7a3fb0}',
  P+' .porow .poli .pldv{flex:none;margin:0!important;padding:1px 8px;border-radius:7px;font-size:11.5px;background:#fbeedd;color:var(--y-org2);white-space:nowrap}',
  P+' .porow .poli .plq,'+P+' .porow .poli .plp{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
  P+' .porow .poli .plq{color:var(--y-ink);font-weight:600}'+P+' .porow .poli .plq small,'+P+' .porow .poli .plp small{font-weight:400;color:var(--y-mut);font-size:12px;margin-left:2px}',
  P+' .porow .poli .plp{color:var(--y-ink2)}'+P+' .porow .poli .plp em{color:var(--y-mut);font-style:normal}',
  P+' .porow .poli .pls{min-width:0}'+P+' .porow .poli .pls em{color:var(--y-mut);font-style:normal}',
  P+' .porow .poli .plsc{display:flex;flex-wrap:nowrap;gap:5px;align-items:center;min-width:0;overflow:hidden}'+P+' .porow .poli.open .plsc{flex-wrap:wrap}',
  P+' .porow .poli .plch{font-style:normal;padding:2px 9px;border-radius:8px;background:var(--y-soft);border:1px solid var(--y-line);font-size:12px;color:var(--y-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}',
  P+' .porow .poli .pls.g .plch{border-style:dashed;background:transparent}',
  P+' .porow .poli .plsg{font-style:normal;font-size:11px;color:var(--y-mut);flex:none}',
  P+' .porow .poli .plmore{flex:none;border:0;background:#e7eefc;color:var(--y-blue);border-radius:8px;padding:2px 8px;font:inherit;font-size:12px;font-weight:600;cursor:pointer}',
  P+' .poln .posrc{color:var(--y-blue)!important;font-size:12.5px!important;font-weight:500!important}',
  '@container po (max-width:739.98px){'+P+' .porow .cln{padding-left:10px}'+P+' .porow .poli.hd{display:none!important}'+P+' .porow .poli{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"n q" "s p";gap:4px 10px}'+P+' .porow .poli .pln{grid-area:n;flex-wrap:wrap}'+P+' .porow .poli .pln b{white-space:normal}'+P+' .porow .poli .plq{grid-area:q}'+P+' .porow .poli .pls{grid-area:s}'+P+' .porow .poli .plp{grid-area:p;font-size:12px;align-self:start;padding-top:3px}'+P+' .porow .poli .plsc{flex-wrap:wrap}'+P+' .porow .c2 .pnm{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}}',
  /* telefon: kart listesi */
  '@container po (max-width:739.98px){'+P+' .potable{background:transparent!important;border:0!important;box-shadow:none!important;display:flex;flex-direction:column;gap:10px}'+
    P+' .porow:not(.hd){grid-template-columns:minmax(0,1fr) auto!important;grid-template-areas:"c1 c9" "c2 c2" "c5 c6" "c10 c8" "c11 c11"!important;background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:18px!important;padding:14px 16px!important;gap:8px 12px!important}'+
    P+' .porow .c10{grid-area:c10}'+P+' .porow .c11{grid-area:c11;justify-content:flex-start!important}'+P+' .porow .c8{text-align:right!important}'+P+' .porow .c7{display:none!important}'+P+' .stkpager{border:0}'+P+' .porow .c10 small{display:inline;margin-left:4px}}',
  /* tedarikçi kartları */
  P+' .posup{background:var(--y-card)!important;border:1px solid var(--y-line)!important;box-shadow:none!important;border-radius:18px!important}',
  P+' .posup .av,'+P+' .satav{background:var(--y-ink)!important;color:#fff!important}',
  P+' .posup .nm b{font-weight:600!important}',
  /* form / tedarikçi kartı */
  P+' .pofp{background:var(--y-card)!important;border:1px solid var(--y-line)!important;box-shadow:'+SH+'!important;border-radius:22px!important}',
  P+' .pcbtn{border-radius:12px!important;background:var(--y-card)!important;border:1px solid var(--y-line)!important;box-shadow:none!important;color:var(--y-ink)!important}',
  P+' .pcbtn.pri{background:var(--y-blue)!important;border-color:var(--y-blue)!important;color:#fff!important}',
  /* ---------- İhtiyaçlar ---------- */
  P+' .sat{gap:14px}',
  P+' .satdvs.kbx{display:inline-flex!important;flex-wrap:wrap;gap:3px;padding:4px;border-radius:14px;background:#e6e3dd;align-self:flex-start;max-width:100%}',
  P+' .satdvs button{height:38px;padding:0 14px;border:0!important;background:transparent!important;border-radius:10px;color:var(--y-ink2)!important;font-weight:500!important;font-size:13.5px}',
  P+' .satdvs button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important}',
  P+' .satdvs button em{font-size:12px;padding:1px 7px;border-radius:99px;background:rgba(29,28,26,.08);opacity:1}',
  P+' .satdvs button[aria-pressed=true] em{background:rgba(255,255,255,.18)}',
  P+' .satdv{background:var(--y-soft)!important;color:var(--y-ink2)!important;font-weight:500!important}',
  P+' .satbdv{color:var(--y-mut)!important;font-weight:400!important;font-size:12.5px!important}',
  P+' .satbdv>span{padding:2px 8px;border-radius:99px;background:var(--y-soft)}',
  P+' .sattg.tl{background:#fbeedd!important;color:var(--y-org2)!important}',
  P+' .satnm .tlth,'+P+' .sattl .tlth{background:#fff!important;border:1px solid var(--y-line)!important;color:#6b6862!important;object-fit:contain!important;padding:3px;box-sizing:border-box}',
  P+' .satnm .tlth.ph,'+P+' .sattl .tlth.ph{background:var(--y-soft)!important;padding:0}',
  P+' .satoc.tl{border-color:#f0d4b4!important;box-shadow:inset 4px 0 0 var(--y-org),'+SH+'!important}',
  P+' .satkpi{gap:12px}',
  P+' .satk{padding:16px 18px!important;border-radius:20px!important;background:var(--y-card)!important;border:1px solid var(--y-line)!important;min-height:108px}',
  P+' .satk small{font-size:14px!important;font-weight:600!important;color:var(--y-ink)!important}',
  P+' .satk b{font-size:32px!important;font-weight:600!important;margin:8px 0 6px;line-height:1!important}',
  P+' .satk em{font-size:13px!important;color:var(--y-mut)!important;font-weight:400!important}',
  P+' .satk.a{background:#fdf3f0!important;border-color:#f0c9bf!important}'+P+' .satk.a b{color:var(--y-red)!important}',
  P+' .satk.q b{color:var(--y-blue)!important}',
  P+' .satflash{border-radius:16px!important;background:#e7eefc!important;border:1px solid #c9d7f6!important;padding:12px 16px!important;font-weight:400!important}',
  P+' .satflash.nw{background:#e5f1e8!important;border-color:#bcdcc6!important}',
  P+' .satbar{gap:10px}',
  P+' .satbar .search{height:48px!important}',
  P+' .satseg{background:#e6e3dd!important;border:0!important;border-radius:14px!important;padding:4px!important}',
  P+' .satseg button{border-radius:10px!important;padding:0 14px!important;min-height:38px;font-size:13.5px!important;font-weight:500!important;color:var(--y-ink2)!important}',
  P+' .satseg button[aria-pressed=true]{background:var(--y-ink)!important;color:#fff!important}',
  P+' .satsq .satseg button{min-height:30px;padding:0 10px!important;font-size:12.5px!important}',
  P+' .satsq .satseg button.q-istendi[aria-pressed=true]{background:var(--y-blue)!important}'+P+' .satsq .satseg button.q-geldi[aria-pressed=true]{background:var(--y-org)!important}'+P+' .satsq .satseg button.q-siparis[aria-pressed=true]{background:var(--y-green)!important}'+P+' .satsq .satseg button.q-yok[aria-pressed=true]{background:#8d877d!important}'+P+' .satsq .satseg button.q-alindi{color:var(--y-green)!important;font-weight:600!important}'+P+' .satsq .satseg button.q-alindi[aria-pressed=true]{background:var(--y-green)!important;color:#fff!important}',
  P+' .satrcv{color:var(--y-green)!important;font-weight:500!important;font-size:12.5px!important}'+P+' .satrcv.part{color:var(--y-org2)!important}'+P+' .satrcv button{border-radius:10px!important;border:1px solid var(--y-line)!important;background:var(--y-card)!important;color:var(--y-ink)!important;font-weight:500!important}',
  P+' .satbd.s-alindi{background:#e5f1e8!important;color:var(--y-green)!important}'+P+' .pogok{background:#e5f1e8;color:var(--y-green);font-weight:500;font-size:13px}'+P+' .poqa.gl{background:var(--y-green)!important;border-color:var(--y-green)!important;color:#fff!important}',
  P+' .satlnk{color:var(--y-blue)!important;font-weight:600!important}',
  P+' .satinfo,'+P+' .satintro{color:var(--y-mut)!important;font-weight:400!important;font-size:13px!important}',
  P+' .satlist{background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:20px!important;box-shadow:'+SH+'}',
  P+' .satit{border-color:var(--y-line)!important}',
  P+' .satrow{padding:14px 18px!important}',
  P+' .satrow.hd{background:var(--y-soft)!important;font-weight:500!important;color:var(--y-mut)!important;font-size:12.5px!important;letter-spacing:.02em!important;text-transform:none!important}'+P+' .satrow.hd>*{font-size:12.5px!important;font-weight:500!important;color:var(--y-mut)!important}',
  P+' .satrow:not(.hd):hover{background:var(--y-soft)!important}',
  P+' .satit.open>.satrow{background:var(--y-sel)!important}',
  P+' .satck{border:1.5px solid #c9c3b9!important;border-radius:7px!important;background:#fff!important}',
  P+' .satck[aria-checked=true]{background:var(--y-ink)!important;border-color:var(--y-ink)!important;box-shadow:none!important;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23fff\' stroke-width=\'3\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E")!important;background-size:14px!important;background-position:center!important;background-repeat:no-repeat!important}',
  P+' .satnm b{font-weight:600!important;font-size:15px!important}',
  P+' .satnm small{font-weight:400!important;color:var(--y-mut)!important;font-size:12.5px!important}',
  P+' .sattg{font-weight:500!important;font-size:11px!important;border:0!important;background:var(--y-soft)!important;color:var(--y-ink2)!important;padding:2px 8px!important}',
  P+' .sattg.h{background:#f4ead9!important;color:#8a5a14!important}'+P+' .sattg.nw{background:#e5f1e8!important;color:var(--y-green)!important}'+P+' .sattg.x{background:transparent!important;box-shadow:inset 0 0 0 1px #d6d0c6}',
  P+' .satc{color:var(--y-mut)!important;font-weight:400!important;font-size:13.5px!important;font-variant-numeric:tabular-nums}',
  P+' .satc b{font-weight:600!important;color:var(--y-ink)!important}',
  P+' .satc.def b{color:var(--y-red)!important}'+P+' .satc .okv{color:var(--y-green)!important;font-weight:500!important}',
  P+' .satc.buy b{color:var(--y-blue)!important;font-size:17px!important}',
  P+' .satc small{color:var(--y-org2)!important}',
  P+' .satsp em{color:var(--y-mut)!important;font-weight:400!important}',
  P+' .satsp .satav{box-shadow:0 0 0 2px var(--y-card)!important}',
  P+' .satbd{font-weight:600!important;padding:5px 10px!important;font-size:11.5px!important}',
  P+' .satbd.s-al{background:#fbe3dc!important;color:var(--y-red)!important}'+P+' .satbd.s-ok{background:#e5f1e8!important;color:var(--y-green)!important}'+P+' .satbd.s-istendi{background:#e7eefc!important;color:var(--y-blue)!important}'+P+' .satbd.s-geldi{background:#fbeedd!important;color:var(--y-org2)!important}'+P+' .satbd.s-siparis{background:#e5f1e8!important;color:var(--y-green)!important}'+P+' .satbd.s-yok{background:var(--y-soft)!important;color:var(--y-mut)!important}',
  P+' .satdet{background:var(--y-sel)!important;padding:6px 18px 18px 54px!important;gap:14px!important}',
  '@container po (max-width:520px){'+P+' .satdet{padding:6px 12px 14px!important}}',
  P+' .satbox{background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:18px!important;padding:16px 18px!important}',
  P+' .satbox h4{font-weight:600!important;font-size:14.5px!important}'+P+' .satbox h4 span{font-weight:400!important;color:var(--y-mut)!important}',
  P+' .satnums div{background:var(--y-soft)!important;border-radius:14px!important;padding:10px 12px!important}',
  P+' .satnums b{font-weight:600!important;font-size:18px!important}'+P+' .satnums small{color:var(--y-mut)!important;font-weight:400!important}',
  P+' .satset label{font-weight:400!important;color:var(--y-mut)!important}',
  P+' .satsug{background:#e7eefc!important;border-radius:16px!important;padding:14px 16px!important}',
  P+' .satsug .l b{font-weight:600!important;font-size:30px!important;color:var(--y-blue)!important}',
  P+' .satsug small{font-weight:500!important;color:var(--y-ink2)!important}',
  P+' .satwhy{font-weight:400!important;color:var(--y-mut)!important;font-size:13px!important}',
  P+' .satsup{border-color:var(--y-line)!important}',
  P+' .satsn>b{font-weight:600!important;font-size:14.5px!important}'+P+' .satsn small b{color:var(--y-ink);font-weight:600}'+P+' .satsn small{font-weight:400!important;color:var(--y-mut)!important;font-size:12.5px!important}',
  P+' .satsup.st-geldi .satsn b::after{content:"";display:inline-block;width:7px;height:7px;border-radius:9px;background:var(--y-org);margin-left:8px;vertical-align:middle}',
  P+' .satord,'+P+' .satsl,'+P+' .satol{border-color:var(--y-line)!important}',
  P+' .satord b,'+P+' .satsl b,'+P+' .satol b{font-weight:600!important}'+P+' .satord small,'+P+' .satsl small,'+P+' .satol small{font-weight:400!important;color:var(--y-mut)!important}',
  P+' .satord span,'+P+' .satsl em,'+P+' .satol em{font-weight:600!important}',
  P+' .satoc,'+P+' .satsg{background:var(--y-card)!important;border:1px solid var(--y-line)!important;border-radius:20px!important;padding:16px 18px!important;box-shadow:'+SH+'}',
  P+' .satoc.nw{border-color:#bcdcc6!important;box-shadow:inset 4px 0 0 var(--y-green),'+SH+'!important}',
  P+' .satoh b,'+P+' .satsgh b{font-weight:600!important;font-size:16px!important}'+P+' .satoh small,'+P+' .satsgh small{font-weight:400!important;color:var(--y-mut)!important}',
  P+' .satol:hover{background:var(--y-soft)}',
  P+' .satsum{color:var(--y-mut)!important;font-weight:400!important}'+P+' .satsum b{color:var(--y-ink)}',
  P+' .satact .btn{min-height:40px!important;height:40px!important;padding:0 14px!important;font-size:13.5px!important}',
  P+' .sattxt{background:var(--y-soft)!important;border-radius:14px!important;font-weight:400!important}',
  P+' .satempty.big{background:var(--y-card)!important;border:1.5px dashed #d6d0c6!important;border-radius:20px!important;color:var(--y-mut)!important;font-weight:400!important}',
  '@media (max-width:760px){'+P+' #ysa-head{margin:0 0 12px}'+P+' #ysa-head h1{font-size:26px}'+P+' #ysa-head p{display:none}'+P+' #ysa-head .st{width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}'+P+' #ysa-head .st span{flex:none;padding:6px 10px;font-size:12.5px}'+P+' #ysa-head .st b{font-size:15px}'+
    P+' .potabs{gap:2px!important;padding:4px!important;margin-bottom:12px!important;overflow-x:auto;scrollbar-width:none}'+P+' .potabs::-webkit-scrollbar{display:none}'+P+' .potabs button{flex:none!important;white-space:nowrap;font-size:13.5px!important;height:42px!important;padding:0 12px!important;gap:5px!important;min-width:0}'+P+' .potabs button em{font-size:11px!important;padding:1px 6px}'+
    P+' .pokpi{display:flex!important;overflow-x:auto;gap:8px!important;scrollbar-width:none;margin:0 -2px 12px;padding:0 2px}'+P+' .pok{flex:0 0 136px!important;width:136px!important;min-width:0!important;padding:10px 12px!important;gap:0!important}'+P+' .pobar .search{flex:1 1 100%}'+P+' .pobar select{flex:1 1 0!important;min-width:0}'+P+' .pobar .btn{flex:0 0 auto}'+P+' #pobody>.podivs{max-width:100%;overflow-x:auto;flex-wrap:nowrap!important;margin-top:8px!important;scrollbar-width:none}'+P+' .pok .pi{display:none!important}'+P+' .pok small{white-space:normal;font-size:12px!important}'+P+' .pok b{font-size:22px!important}'+P+' .pok em{font-size:11.5px!important}'+P+' .satk{min-height:0}'+P+' .satk b{font-size:26px!important}'+P+' .satbar .satseg.big{width:100%}'+P+' .satbar .satseg.big button{flex:1 1 0;padding:0 6px!important}'+P+' .poneed.kbx{grid-template-columns:1fr}'+P+' .poneed span{white-space:normal}}'
  ].join("\n");
  var ICON={
    "new":'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
    sent:'<path d="M21 3 10 14"/><path d="m21 3-7 18-4-7-7-4 18-7z"/>',
    lateq:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
    wait:'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    later:'<path d="M12 4 2.5 20h19L12 4z"/><path d="M12 10v4.5M12 17.5h.01"/>'
  };
  function svg(p){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
  var busy=false;
  function inject(){
    if($("ysa-css"))return;
    var st=document.createElement("style"); st.id="ysa-css"; st.textContent=CSS; document.head.appendChild(st);
  }
  function head(po){
    var h=$("ysa-head"), body=$("pobody"); if(!body)return;
    if(!h){h=document.createElement("div"); h.id="ysa-head"; body.parentNode.insertBefore(h,body)}
    var cnt=($("pocount")||{}).textContent||"0", obs=($("poobs")||{}).textContent||"";
    var tabs=po.querySelectorAll(".potabs em"), need=tabs[0]?tabs[0].textContent:"…";
    var m=obs.match(/(\d+)\s*teklif/i), tq=m?m[1]:"0";
    var html='<div class="hx"><h1>Satın alma</h1><p class="nocap">Siparişlerden çıkan ihtiyaçlar, teklif talepleri, tedarikçi siparişleri ve teslim alma tek yerde.</p></div>'+
      '<div class="st nocap"><span class="'+(need!=="0"&&need!=="…"?"r":"")+'"><b>'+need+'</b> alınacak kalem</span><span><b>'+tq+'</b> açık teklif</span><span><b>'+cnt+'</b> teslim bekleyen</span></div>';
    if(h.innerHTML!==html)h.innerHTML=html;
  }
  function icons(po){
    [].forEach.call(po.querySelectorAll(".pok"),function(b){var k=b.getAttribute("data-pokpi"), pi=b.querySelector(".pi"); if(pi&&ICON[k]&&!pi.querySelector("svg"))pi.innerHTML=svg(ICON[k])});
  }
  function apply(){
    var po=$("po"); if(!po)return;
    if(!on()){po.classList.remove("ysa"); return}
    inject(); po.classList.add("ysa");
    if(busy)return; busy=true;
    try{head(po); icons(po)}finally{busy=false}
  }
  function start(){
    apply();
    var po=$("po"); if(!po)return;
    try{new MutationObserver(function(){if(!busy)apply()}).observe($("pobody"),{childList:true,subtree:true})}catch(e){}
    try{new MutationObserver(apply).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start); else start();
})();
