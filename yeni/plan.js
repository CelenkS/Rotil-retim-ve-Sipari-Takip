/* yeni/plan.js — Yeni · Sakin (deneme) "Planlar" ekranı (haftalık / aylık / günlük plan görünümü).
   Yalnızca html[data-yeni="b"] iken ve Planlar ekranı (#plans) açıkken çalışır.
   SADECE SUNUM: hiçbir veri yazmaz, hiçbir şey hesaplamaz. Uygulamanın kendi Planlar ekranı (#pvlist) her zamanki
   gibi çizilir ama gizlenir; bu dosya o çizimden okuyup yeni düzende gösterir. Tüm eylemler (siparişten/elle ekle,
   listeden çıkar, gönderildi, adet değiştir, kategori, bölüm aç, plan düzenle, hafta/gün gezinme, kapsam) orijinal
   düğmelere tıklanarak / orijinal arama kutusu sürülerek yapılır; sipariş açma UDY.act.openOrder ile.
   Yazı tipi / kalınlık / harf aralığı AYARLANMAZ (uygulamanın Outfit tipografisi miras alınır). */
(function(){
  "use strict";
  var R=document.documentElement, D=document;
  function $(id){return D.getElementById(id)}
  function on(){return R.getAttribute("data-yeni")==="b"}
  var P='html:root:root:root:root:root:root:root:root[data-yeni="b"] #ypl';
  var Q='html:root:root:root:root:root:root:root:root[data-yeni="b"] #plans';
  var SH='0 1px 2px rgba(29,28,26,.03),0 6px 20px -14px rgba(29,28,26,.14)';
  var CSS=[
  'html:not([data-yeni="b"]) #ypl,html:not([data-yeni="b"]) #ypl-geri{display:none!important}',
  Q+'.ypl-on > :not(#ypl){display:none!important}',
  Q+':not(.ypl-on) > #ypl{display:none!important}',
  Q+' #ypl-geri{display:none}',
  Q+':not(.ypl-on) > #ypl-geri{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin:0 0 12px;border:1px solid #e2ded8;background:#fbfaf8;color:#2f5fd8;border-radius:14px;cursor:pointer}',
  P+'{--y-bg:#eeece8;--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-blue:#2f5fd8;--y-org:#e8892b;--y-org2:#b8661a;--y-red:#d6452c;--y-green:#2e7a47;display:block;color:var(--y-ink);font-variant-numeric:tabular-nums;margin:4px 0 32px;text-transform:none}',
  P+' *{box-sizing:border-box}',
  P+' h1,'+P+' h2,'+P+' h3,'+P+' p{margin:0;padding:0;font-size:inherit;line-height:inherit;color:inherit;text-transform:none}',
  P+' button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-width:0;width:auto;height:auto;border-radius:0;text-transform:none;transform:none}',
  P+' input{font:inherit;color:inherit;text-transform:none}',
  P+' button:focus-visible,'+P+' input:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  P+' svg{display:block;flex:none}',
  P+' .yp-mut{color:var(--y-mut)}',
  /* başlık */
  P+' .yp-head{display:flex;align-items:center;gap:12px;margin:0 0 18px;flex-wrap:wrap}',
  P+' .yp-hx{min-width:0;margin-right:auto}',
  P+' .yp-h1{font-size:30px;line-height:1.12}',
  P+' .yp-sub{color:var(--y-mut);font-size:14px;margin-top:4px}',
  P+' .yp-seg{display:flex;background:#e6e3dd;border-radius:14px;padding:4px}',
  P+' .yp-seg button{min-height:36px;padding:0 14px;border-radius:10px;color:var(--y-ink2);transition:background .2s,color .2s}',
  P+' .yp-seg button[aria-pressed="true"]{background:var(--y-ink);color:#fff}',
  P+' .yp-dnav{display:flex;align-items:center;gap:4px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;padding:4px;min-height:46px}',
  P+' .yp-dnav button{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:var(--y-ink2);font-size:18px}',
  P+' .yp-dnav button:hover:not(:disabled){background:var(--y-soft)}'+P+' .yp-dnav button:disabled{opacity:.25;cursor:default}',
  P+' .yp-dnav .yt{padding:0 8px;min-width:170px;text-align:center;white-space:nowrap;display:flex;align-items:center;justify-content:center;gap:6px}',
  P+' .yp-dnav .yt small{font-size:11.5px;color:var(--y-blue);background:#e6ecfb;border-radius:7px;padding:1px 6px}',
  P+' .yp-today{color:var(--y-blue);font-size:13.5px;min-height:44px;padding:0 6px}',
  P+' .yp-b2{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:0 16px;border:1px solid var(--y-line)!important;background:var(--y-card)!important;border-radius:14px!important;white-space:nowrap}',
  P+' .yp-b2:hover{border-color:#cfc9bf!important}',
  P+' .yp-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:0 18px;background:var(--y-blue)!important;color:#fff!important;border-radius:14px!important;white-space:nowrap;box-shadow:0 6px 16px -8px rgba(47,95,216,.55)!important}',
  P+' .yp-cta:hover{background:#2752c4!important}',
  /* arama + durum */
  P+' .yp-tools{display:flex;gap:12px;align-items:center;margin-bottom:14px}',
  P+' .yp-fld{flex:1;min-width:0;display:flex;align-items:center;gap:10px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;padding:0 6px 0 14px;color:var(--y-mut);min-height:48px;transition:border-color .2s,box-shadow .2s}',
  P+' .yp-fld:focus-within{border-color:var(--y-blue);box-shadow:0 0 0 3px #e6ecfb}',
  P+' .yp-fld input{flex:1;min-width:0;border:0!important;background:transparent!important;outline:0;box-shadow:none!important;padding:0!important;margin:0;height:46px;font-size:15px;color:var(--y-ink);border-radius:0!important}',
  P+' .yp-fld input::placeholder{color:var(--y-mut);opacity:1}',
  P+' .yp-fld input::-webkit-search-cancel-button{display:none}',
  P+' .yp-x{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;color:var(--y-mut);font-size:18px}',
  P+' .yp-x:hover{background:var(--y-soft)}',
  P+' .yp-chips{display:flex;gap:8px;flex-wrap:wrap}',
  P+' .yp-chips button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);white-space:nowrap;transition:background .2s,color .2s}',
  P+' .yp-chips button i{font-style:normal;color:var(--y-mut)}',
  P+' .yp-chips button:hover{border-color:#cfc9bf}',
  P+' .yp-chips button[aria-pressed="true"]{background:var(--y-ink);color:#fff;border-color:var(--y-ink)}'+P+' .yp-chips button[aria-pressed="true"] i{color:#bdb8af}',
  P+' .yp-chips img{width:30px;height:20px;border-radius:5px;object-fit:cover}',
  P+' .yp-hint{margin:-4px 2px 14px;color:var(--y-mut);font-size:13.5px}',
  P+' .yp-hint b{color:var(--y-ink)}',
  /* kartlar */
  P+' .yp-card{background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;box-shadow:'+SH+';min-width:0}',
  P+' .yp-pad{padding:18px 20px 20px}',
  P+' .yp-ch{display:flex;align-items:baseline;gap:10px;margin-bottom:14px;flex-wrap:wrap}',
  P+' .yp-ch .yt{font-size:18px}'+P+' .yp-ch .ym{color:var(--y-mut);font-size:13.5px}'+P+' .yp-ch .yr{margin-left:auto;color:var(--y-mut);font-size:13.5px}',
  /* özet */
  P+' .yp-sum{display:grid;grid-template-columns:auto auto auto 1fr;margin-bottom:16px}',
  P+' .yp-sum > div{padding:18px 24px;border-right:1px solid var(--y-line);min-width:0}',
  P+' .yp-sum > div:last-child{border-right:0}',
  P+' .yp-sum .yl{color:var(--y-mut);font-size:13.5px}',
  P+' .yp-sum .yv{font-size:30px;line-height:1.1;margin-top:8px;white-space:nowrap}',
  P+' .yp-sum .yv small{font-size:16px;color:var(--y-mut);margin-left:3px}',
  P+' .yp-gon .yrow{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap}',
  P+' .yp-gon .yrow b{font-size:22px}'+P+' .yp-gon .yrow span span{color:var(--y-mut)}',
  P+' .yp-stk{display:flex;height:10px;border-radius:6px;overflow:hidden;margin:12px 0 10px;background:var(--y-soft)}',
  P+' .yp-stk i{display:block;height:100%;transition:width .5s}',
  P+' .yp-leg{display:flex;gap:16px;font-size:13px;color:var(--y-mut);flex-wrap:wrap}',
  P+' .yp-leg b{color:var(--y-ink)}',
  P+' .yp-leg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px}',
  /* işçilik */
  P+' .yp-isc{margin-bottom:16px}',
  P+' .yp-isg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}',
  P+' .yp-isb{display:block;width:100%;background:var(--y-soft)!important;border-radius:16px!important;padding:14px!important;border:1px solid transparent!important;transition:border-color .2s,background .2s}',
  P+' .yp-isb:hover{border-color:#d9d4cc!important}',
  P+' .yp-isb[aria-expanded="true"]{background:#fff!important;border-color:var(--y-ink)!important}',
  P+' .yp-isb .yn{display:flex;align-items:center;gap:7px;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yp-isb .yn i{width:8px;height:8px;border-radius:50%;flex:none}',
  P+' .yp-isb .yp{font-size:26px;line-height:1.1;margin:6px 0 10px}',
  P+' .yp-bar{display:block;height:6px;background:#e4e0d9;border-radius:4px;overflow:hidden}',
  P+' .yp-bar i{display:block;height:100%;background:var(--y-ink);border-radius:4px;transition:width .5s}',
  P+' .yp-isb .ys{display:flex;flex-direction:column;gap:3px;margin-top:9px}',
  P+' .yp-isb .yq{display:block;font-size:12.5px;color:var(--y-mut);white-space:nowrap}'+P+' .yp-isb .yq b{color:var(--y-ink2)}'+P+' .yp-isb .yq small{font-size:11.5px}',
  P+' .yp-isb .yc{display:flex;flex-direction:column;gap:2px;font-size:12.5px;color:var(--y-mut);white-space:nowrap;border-top:1px dashed #dcd7cf;padding-top:7px;margin-top:4px}'+P+' .yp-isb .ycl{display:flex;align-items:center;justify-content:space-between;gap:6px}'+P+' .yp-isb .yc small{font-size:11px}'+P+' .yp-isb .ycv{font-size:13px}'+P+' .yp-isb .yc b{color:var(--y-ink);font-size:14px}'+P+' .yp-isb .yc em{font-style:normal;font-size:11px;color:var(--y-ink2);background:#fff;border-radius:99px;padding:1px 7px}',
  P+' .yp-isb .yc.ynp{font-style:italic}',
  P+' .yp-isb .yn,'+P+' .yp-isb .yp{display:block}'+P+' .yp-isb .yn{display:flex}',
  P+' .yp-isb.ylow .yp{color:var(--y-org2)}'+P+' .yp-isb.ylow .yp-bar i{background:var(--y-org)}',
  P+' .yp-isb.yfull .yp{color:var(--y-green)}',
  P+' .yp-isl{margin-top:14px;border-top:1px solid var(--y-line);padding-top:6px}',
  P+' .yp-isl .yh{display:flex;align-items:baseline;gap:4px 10px;margin:8px 2px 6px}'+P+' .yp-isl .yh b{white-space:nowrap}'+P+' .yp-isl .yh small{color:var(--y-mut)}',
  P+' .yp-isp,'+P+' .yp-ish,'+P+' .yp-ist{display:grid;grid-template-columns:40px minmax(0,1.4fr) minmax(84px,.7fr) minmax(110px,.9fr) minmax(128px,1fr) minmax(90px,.9fr) 104px 14px;gap:14px;align-items:center;width:100%;padding:8px 6px}',
  P+' .yp-isp{border-radius:12px;min-height:56px;cursor:pointer;transition:background .15s}',
  P+' .yp-isp + .yp-isp{box-shadow:inset 0 1px 0 var(--y-line)!important}',
  P+' .yp-isp:hover,'+P+' .yp-isp:focus-visible{background:var(--y-soft)}'+P+' .yp-isp:hover + .yp-isp{box-shadow:none!important}',
  P+' .yp-isp .ygo{color:var(--y-mut);font-size:18px;line-height:1;transition:transform .15s,color .15s}'+P+' .yp-isp:hover .ygo,'+P+' .yp-isp:focus-visible .ygo{color:var(--y-ink);transform:translateX(2px)}',
  P+' .yp-isp .yu,'+P+' .yp-isp .yt2{color:var(--y-ink2);font-size:13.5px}'+P+' .yp-isp .yd b{font-size:14.5px}'+P+' .yp-isp .yd em{display:block;font-style:normal;font-size:11.5px;color:var(--y-org2)}'+P+' .yp-isp .yd em.yok{color:var(--y-green)}',
  P+' .yp-isp .yu small,'+P+' .yp-isp .yt2 small,'+P+' .yp-isp .yd small{display:none!important}',
  P+' .yp-isp .ynp{color:var(--y-mut);font-style:italic;font-size:12.5px}',
  P+' .yp-ish{padding:4px 6px 6px;font-size:11.5px;color:var(--y-mut);letter-spacing:.02em;border-bottom:1px solid var(--y-line);margin-bottom:2px}'+P+' .yp-ish .yr,'+P+' .yp-ist .yr{text-align:right;white-space:nowrap}',
  P+' .yp-ist{border-top:1px solid var(--y-ink);margin-top:4px;padding-top:10px;font-size:13.5px;color:var(--y-ink2)}'+P+' .yp-ist > span:nth-child(2){grid-column:2/3}',
  P+' .yp-isl .yhs{display:flex;flex-wrap:wrap;gap:6px 18px;margin-left:auto;font-size:13px;color:var(--y-mut)}'+P+' .yp-isl .yhs small{font-size:11.5px;margin-right:5px}'+P+' .yp-isl .yhs b{color:var(--y-ink)}'+P+' .yp-isl .yhs .ykl b{color:var(--y-org2)}'+P+' .yp-isl .yh{align-items:center}',
  'html:root:root:root:root:root:root:root:root[data-yeni="b"] #sheet .odx-sc.yp-odhl{outline:3px solid var(--sc,#2f5fd8)!important;outline-offset:3px;animation:ypOdHl 1.2s ease 2}',
  '@keyframes ypOdHl{50%{outline-offset:7px}}',
  P+' .yp-isp .yx{min-width:0}'+P+' .yp-isp .yx div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+P+' .yp-isp .yx small{color:var(--y-mut);font-size:12.5px}',
  P+' .yp-isp .yr{text-align:right;white-space:nowrap}'+P+' .yp-isp .yr small{display:block;color:var(--y-mut);font-size:12px}',
  P+' .yp-isp.yfin .yp-bar i{background:var(--y-green)}'+P+' .yp-isp.yfin .yr small{color:var(--y-green)}',
  /* bölüm planları */
  P+' .yp-sp{margin-bottom:16px}',
  P+' .yp-spg{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}',
  P+' .yp-spc{border:1px solid var(--y-line);border-radius:18px;background:#fff;min-width:0}',
  P+' .yp-spc.yopen{grid-column:1/-1;border-color:#cfc9bf}',
  P+' .yp-sph{display:block;width:100%;padding:14px 16px;border-radius:18px;min-height:44px}',
  P+' .yp-sph:hover{background:var(--y-soft)}',
  P+' .yp-sph .ya{display:flex;align-items:center;gap:8px;min-width:0}',
  P+' .yp-sph .ya i{width:9px;height:9px;border-radius:50%;flex:none}',
  P+' .yp-sph .ya span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
  P+' .yp-sph .ya em{margin-left:auto;font-style:normal;font-size:20px;white-space:nowrap}',
  P+' .yp-sph .ya .ycv{color:var(--y-mut);font-size:14px;transition:transform .2s;margin-left:2px}',
  P+' .yp-spc.yopen .yp-sph .ya .ycv{transform:rotate(90deg)}',
  P+' .yp-sph .yp-bar{margin:10px 0 8px}',
  P+' .yp-sph .ys{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--y-mut);flex-wrap:wrap}',
  P+' .yp-sph .ys b{color:var(--y-ink)}',
  P+' .yp-spc.ylow .ya em{color:var(--y-org2)}'+P+' .yp-spc.ylow .yp-bar i{background:var(--y-org)}',
  P+' .yp-spc.yfull .ya em{color:var(--y-green)}',
  P+' .yp-spi{padding:0 10px 12px}',
  P+' .yp-spr{display:grid;grid-template-columns:52px minmax(0,1fr) minmax(0,1.15fr) minmax(0,1.3fr) auto;grid-template-areas:"p x a g b";gap:10px 18px;align-items:center;padding:14px 10px;border-top:1px solid var(--y-line);cursor:pointer;border-radius:0}',
  P+' .yp-spr > .yp-pic{grid-area:p;width:52px;height:52px;border-radius:14px}'+P+' .yp-spr > .yp-pic svg{width:44px;height:34px}'+P+' .yp-spr > .yx{grid-area:x}'+P+' .yp-spr > .yp-asg{grid-area:a}'+P+' .yp-spr > .yg{grid-area:g}'+P+' .yp-spr > .yp-mini{grid-area:b}',
  P+' .yp-pic.yp-ct{background:#fff;border:1px solid var(--y-line)}'+P+' .yp-pic.yp-ct img{object-fit:contain;padding:3px}',
  P+' .yp-spr .yx .yn{font-size:16px}',
  P+' .yp-spr .yx small .yp-tag{margin-top:3px}',
  /* makine + eleman */
  P+' .yp-asg{display:flex;flex-direction:column;gap:6px;min-width:0}',
  P+' .yp-ar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}',
  P+' .yp-al{width:50px;flex:none;font-size:12px;color:var(--y-mut)}',
  P+' .yp-mac{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 10px;border-radius:9px;background:var(--y-ink);color:#fff;font-size:13.5px;white-space:nowrap;max-width:100%}',
  P+' .yp-mac b{overflow:hidden;text-overflow:ellipsis}',
  P+' .yp-mac em{font-style:normal;font-size:11.5px;background:#fff;color:var(--y-red);border-radius:6px;padding:1px 6px}',
  P+' .yp-mac.yflt{background:var(--y-red)}',
  P+' .yp-mac.ynone{background:transparent;color:var(--y-red);border:1px dashed #e6b3a7}',
  P+' .yp-dept{font-size:12.5px;color:var(--y-mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
  P+' .yp-emp{display:inline-flex;align-items:center;gap:6px;min-height:28px;padding:0 11px 0 3px;border-radius:14px;background:#fff;border:1px solid var(--y-line);font-size:13px;white-space:nowrap;max-width:100%;min-width:0}',
  P+' .yp-emp i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-style:normal;font-size:10.5px;flex:none;letter-spacing:0}',
  P+' .yp-emp span{overflow:hidden;text-overflow:ellipsis}',
  P+' .yp-noemp{display:inline-flex;align-items:center;min-height:28px;padding:0 11px;border-radius:14px;border:1px dashed #d3cec5;font-size:12.5px;color:var(--y-mut);white-space:nowrap}',
  P+' .yp-opn{font-size:11.5px;color:var(--y-mut);white-space:nowrap}',
  P+' .yp-spr:hover{background:var(--y-soft)}',
  P+' .yp-spr .yx{min-width:0}'+P+' .yp-spr .yx div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+P+' .yp-spr .yx small{color:var(--y-mut);font-size:12.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yp-spr .yx small.ybad{color:var(--y-red)}',
  P+' .yp-spr .yg .yt{display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-bottom:6px}'+P+' .yp-spr .yg .yt span{color:var(--y-mut)}'+P+' .yp-spr .yg .yt b{color:var(--y-ink)}',
  P+' .yp-spr .yg .yt em{font-style:normal}'+P+' .yp-spr.yfin .yg .yt em{color:var(--y-green)}',
  P+' .yp-spr.yfin .yp-bar i{background:var(--y-green)}',
  P+' .yp-spf{display:flex;justify-content:flex-end;gap:8px;padding:10px 8px 0;border-top:1px solid var(--y-line)}',
  /* liste */
  P+' .yp-grp{display:flex;align-items:baseline;gap:10px;margin:22px 4px 10px;flex-wrap:wrap}',
  P+' .yp-grp .yt{font-size:18px}'+P+' .yp-grp span{color:var(--y-mut)}',
  P+' .yp-it{display:grid;grid-template-columns:56px minmax(180px,230px) minmax(0,1fr) auto;gap:18px;align-items:center;padding:14px 18px;margin-bottom:10px;cursor:pointer;transition:border-color .2s}',
  P+' .yp-it:hover{border-color:#cfc9bf}',
  P+' .yp-it.ysent{opacity:.62}',
  P+' .yp-pic{width:56px;height:56px;border-radius:14px;background:var(--y-soft);display:grid;place-items:center;overflow:hidden;flex:none;color:var(--y-ink2);font-size:20px}',
  P+' .yp-pic img{width:100%;height:100%;object-fit:cover;display:block}',
  P+' .yp-pic svg{width:46px;height:36px}',
  P+' .yp-sm{width:40px;height:40px;border-radius:11px;font-size:15px}',
  P+' .yp-sm svg{width:32px;height:26px}',
  P+' .yp-tt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:16px}',
  P+' .yp-tt span{color:var(--y-mut);margin-left:5px;font-size:14px}',
  P+' .yp-ss{color:var(--y-mut);font-size:13px;margin:3px 0 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yp-tag{display:inline-block;font-size:12px;padding:2px 8px;border-radius:7px;background:var(--y-soft);color:var(--y-ink2);white-space:nowrap}',
  P+' .yp-tag.yorg{background:#fcecd9;color:var(--y-org2)}'+P+' .yp-tag.yblue{background:#e6ecfb;color:var(--y-blue)}'+P+' .yp-tag.yok{background:#e3efe6;color:var(--y-green)}',
  P+' .yp-note{font-size:12px;color:var(--y-mut);margin-top:6px;line-height:1.35}',
  P+' .yp-rt{display:grid;position:relative;padding-right:6px}',
  P+' .yp-rs{position:relative;min-width:0;padding-right:6px}',
  P+' .yp-rs .yrl{position:absolute;left:24px;right:0;top:11px;height:2px;background:var(--y-line)}',
  P+' .yp-rs .yrl.yf{background:var(--y-ink)}',
  P+' .yp-rs:last-child .yrl{display:none}',
  P+' .yp-rs .yrd{position:relative;z-index:1;width:24px;height:24px;border-radius:50%;background:var(--y-card)}',
  P+' .yp-rs .yrn{margin-top:6px;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yp-rs .yrn i{font-style:normal;color:var(--y-mut);margin-left:2px}',
  P+' .yp-rs .yrq{font-size:12.5px;color:var(--y-mut);white-space:nowrap}',
  P+' .yp-rs .yrq b{color:var(--y-ink)}',
  P+' .yp-rs.ydevam .yrq{color:var(--y-org2)}',
  P+' .yp-rs.yhl .yrd{box-shadow:0 0 0 4px #e6ecfb}'+P+' .yp-rs.yhl .yrn{color:var(--y-blue)}',
  P+' .yp-rs .yym{display:none}',
  P+' .yp-rnone{color:var(--y-mut);font-size:13px}',
  P+' .yp-act{display:flex;flex-direction:column;align-items:flex-end;gap:8px;cursor:default}',
  P+' .yp-m{display:flex;align-items:baseline;gap:8px;white-space:nowrap;font-size:16px}',
  P+' .yp-m small{color:var(--y-mut);font-size:13px}',
  P+' .yp-qty{display:inline-flex;align-items:baseline;gap:4px}',
  P+' .yp-qty input{min-width:44px;text-align:right;border:1px solid transparent!important;border-radius:8px!important;background:transparent!important;padding:2px 4px!important;margin:0;height:auto;min-height:0;font-size:16px;box-shadow:none!important;-moz-appearance:textfield}',
  P+' .yp-qty input:hover{border-color:var(--y-line)!important}'+P+' .yp-qty input:focus{border-color:var(--y-blue)!important;background:#fff!important;outline:0}',
  P+' .yp-qty input::-webkit-inner-spin-button,'+P+' .yp-qty input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}',
  P+' .yp-bb{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}',
  P+' .yp-mini{display:inline-flex;align-items:center;justify-content:center;min-height:40px;font-size:13.5px;padding:0 12px;border-radius:12px!important;border:1px solid var(--y-line)!important;background:var(--y-card)!important;white-space:nowrap}',
  P+' .yp-mini:hover{border-color:#cfc9bf!important}',
  P+' .yp-mini.yship{background:var(--y-ink)!important;color:#fff!important;border-color:var(--y-ink)!important}',
  P+' .yp-mini.yblue{color:var(--y-blue)}',
  P+' .yp-more{display:flex;justify-content:center;margin:4px 0 8px}',
  P+' .yp-empty{padding:28px 20px;text-align:center;color:var(--y-mut);line-height:1.5}',
  P+' .yp-empty b{color:var(--y-ink)}',
  P+' .yp-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:22px;color:var(--y-mut);font-size:13px}',
  P+' .yp-foot .yst{margin-right:auto}',
  P+' .yp-link{color:var(--y-blue)!important;min-height:44px;padding:0 8px;border-radius:10px}',
  P+' .yp-link:hover{text-decoration:underline}',
  P+' .yp-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
  P+' mark{background:#fdf0c4;color:inherit;border-radius:3px;padding:0 1px}',
  /* tablet */
  '@media (max-width:1100px){'+P+' .yp-spr{grid-template-columns:52px minmax(0,1fr) minmax(0,1.1fr) auto;grid-template-areas:"p x a b" "p g g g"}'+P+' .yp-it{grid-template-columns:56px minmax(0,1fr) auto}'+P+' .yp-it .yp-rtw{grid-column:1/-1;order:3}'+P+' .yp-sum{grid-template-columns:repeat(3,auto) 1fr}}',
  /* telefon */
  '@media (max-width:700px){'+
    P+' .yp-head{gap:10px;margin-bottom:12px}'+
    P+' .yp-hx{flex:1 1 100%}'+P+' .yp-h1{font-size:24px}'+P+' .yp-sub{font-size:13px}'+
    P+' .yp-seg{flex:1 1 100%}'+P+' .yp-seg button{flex:1;text-align:center;min-height:38px}'+
    P+' .yp-dnav{flex:1 1 100%}'+P+' .yp-dnav .yt{flex:1;min-width:0}'+
    P+' .yp-today{flex:none}'+
    P+' .yp-b2,'+P+' .yp-cta{flex:1}'+
    P+' .yp-tools{flex-wrap:wrap;gap:10px}'+P+' .yp-tools .yp-fld{flex:1 1 100%}'+
    P+' .yp-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:0 -16px;padding:0 16px;-webkit-overflow-scrolling:touch}'+P+' .yp-chips::-webkit-scrollbar{display:none}'+
    P+' .yp-tools .yp-chips{flex:1 1 100%}'+
    P+' .yp-card{border-radius:20px}'+P+' .yp-pad{padding:14px}'+
    P+' .yp-sum{grid-template-columns:1fr 1fr}'+
    P+' .yp-sum > div{padding:14px 16px;border-bottom:1px solid var(--y-line)}'+
    P+' .yp-sum > div:nth-child(2){border-right:0}'+
    P+' .yp-sum > div:nth-child(3){grid-column:1/-1;border-right:0}'+
    P+' .yp-sum .yp-gon{grid-column:1/-1;border-bottom:0}'+
    P+' .yp-sum .yv{font-size:24px}'+
    P+' .yp-ch .ym,'+P+' .yp-ch .yr{display:none}'+
    P+' .yp-isg{grid-template-columns:1fr;gap:0}'+
    P+' .yp-isb{display:grid!important;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) 52px;align-items:center;gap:10px;background:none!important;padding:9px 4px!important;border-radius:10px!important;min-height:44px}'+
    P+' .yp-isb[aria-expanded="true"]{background:var(--y-soft)!important;border-color:transparent!important}'+
    P+' .yp-isb .yn i{display:none}'+
    P+' .yp-isb .yp{font-size:15px;margin:0;text-align:right;order:3}'+
    P+' .yp-isb .yp-bar{order:2;height:8px}'+
    P+' .yp-isb .ys{grid-column:1/-1;order:4;flex-direction:row;flex-wrap:wrap;gap:2px 12px;margin:-4px 0 0}'+P+' .yp-isb .yq{font-size:12px}'+P+' .yp-isb .yc{border:0;padding:0;margin:0;font-size:12px;flex:1 1 auto;flex-direction:row;align-items:baseline;gap:6px}'+P+' .yp-isb .ycl{order:2;margin-left:auto}'+P+' .yp-isb .ycl small{display:none}'+P+' .yp-isb .ycv{font-size:12px}'+P+' .yp-isb .ycv:before{content:"ciro ";color:var(--y-mut)}'+P+' .yp-isb .yc b{font-size:12.5px}'+P+' .yp-isb .yc em{background:var(--y-soft)}'+
    P+' .yp-isp{grid-template-columns:40px minmax(0,1fr) auto;gap:6px 12px;padding:10px 6px}'+P+' .yp-isl .yh{flex-wrap:wrap}'+P+' .yp-isl .yhs{margin-left:0;flex-basis:100%}'+P+' .yp-isp .yp-bar{display:none}'+P+' .yp-ish,'+P+' .yp-ist{display:none}'+
    P+' .yp-isp .yq2{grid-column:3;grid-row:1}'+P+' .yp-isp .ygo{display:none}'+
    P+' .yp-isp .yu,'+P+' .yp-isp .yt2,'+P+' .yp-isp .yd{grid-row:2;text-align:left;font-size:12.5px;background:var(--y-soft);border-radius:9px;padding:5px 8px;min-width:0;overflow:hidden;text-overflow:ellipsis}'+
    P+' .yp-isp .yu{grid-column:1/3;margin-right:auto}'+P+' .yp-isp .yu small,'+P+' .yp-isp .yt2 small,'+P+' .yp-isp .yd small{display:block!important;font-size:10.5px}'+
    P+' .yp-isp .yu,'+P+' .yp-isp .yt2,'+P+' .yp-isp .yd{display:block}'+
    P+' .yp-isp:not(.ynop){grid-template-columns:repeat(6,minmax(0,1fr));gap:8px 6px}'+P+' .yp-isp:not(.ynop) > :first-child{grid-column:1/2}'+P+' .yp-isp:not(.ynop) .yx{grid-column:2/5;padding-left:6px}'+P+' .yp-isp:not(.ynop) .yq2{grid-column:5/7}'+
    P+' .yp-isp:not(.ynop) .yu{grid-column:1/3;margin:0}'+P+' .yp-isp:not(.ynop) .yt2{grid-column:3/5}'+P+' .yp-isp:not(.ynop) .yd{grid-column:5/7}'+P+' .yp-isp .yd em{display:none}'+
    P+' .yp-isp.ynop .yt2,'+P+' .yp-isp.ynop .yd{display:none}'+P+' .yp-isp.ynop .yu{grid-column:2/4;background:none;padding:0}'+
    P+' .yp-spg{grid-template-columns:1fr}'+
    P+' .yp-spr{grid-template-columns:48px minmax(0,1fr) auto;grid-template-areas:"p x x" "a a a" "g g g" "b b b";gap:10px 12px;padding:14px 6px;align-items:center}'+
    P+' .yp-spr > .yp-pic{width:48px;height:48px;border-radius:13px}'+
    P+' .yp-spr > .yp-asg{background:var(--y-soft);border-radius:14px;padding:8px 10px}'+
    P+' .yp-spr > .yp-mini{min-height:40px;justify-self:end}'+
    P+' .yp-it{grid-template-columns:48px minmax(0,1fr);gap:12px;padding:14px}'+
    P+' .yp-it .yp-pic{width:48px;height:48px}'+
    P+' .yp-it .yp-rtw{grid-column:1/-1;order:0}'+
    P+' .yp-act{grid-column:1/-1;flex-direction:row;justify-content:space-between;align-items:center;flex-wrap:wrap}'+
    P+' .yp-rs .yrn{font-size:11px}'+P+' .yp-rs .yrn i{display:none}'+P+' .yp-rs .yrq{font-size:11.5px}'+
    P+' .yp-rs .yyd{display:none}'+P+' .yp-rs .yym{display:inline}'+
    P+' .yp-grp{margin:18px 4px 8px}'+
    P+' .yp-bb{flex:1 1 auto}'+P+' .yp-act .yp-cnt{display:none}'+P+' .yp-mini{padding:0 11px}'+
  '}',
  '@media (prefers-reduced-motion:reduce){'+P+' *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}'
  ].join("\n");

  /* ---------- küçük yardımcılar ---------- */
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function fold(s){return String(s==null?"":s).replace(/[İIı]/g,"i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")}
  function txt(el){return el?String(el.textContent||"").replace(/\s+/g," ").trim():""}
  function num(s){s=String(s==null?"":s).replace(/[^\d,.\-]/g,""); return +s.replace(/\./g,"").replace(",",".")||0}
  function fmt(n){try{return UDY.fn.fmt(n)}catch(e){return String(n)}}
  function money(n){try{return UDY.fn.money(n)}catch(e){return String(Math.round(n))}}
  function cssq(v){return (window.CSS&&CSS.escape)?CSS.escape(v):String(v).replace(/["\\]/g,"\\$&")}
  var MIR=["data-shrm","data-shsend","data-shdone","data-shwork","data-plsec","data-editplan","data-shadd","data-shcat"];
  function selFor(b){
    if(!b)return "";
    if(b.hasAttribute("data-planedit"))return '[data-planedit="'+cssq(b.getAttribute("data-planedit"))+'"][data-plansec="'+cssq(b.getAttribute("data-plansec")||"")+'"]';
    for(var i=0;i<MIR.length;i++)if(b.hasAttribute(MIR[i]))return "["+MIR[i]+'="'+cssq(b.getAttribute(MIR[i]))+'"]';
    return "";
  }
  function cleanBtn(s){return String(s||"").replace(/[📦✎✓]/g,"").replace(/^\s*[+＋]\s*/,"").replace(/\s+/g," ").trim()}
  function hl(s,q){s=esc(s); if(!q)return s; var f=fold(q); if(f.length<2)return s;
    /* fold uzunluğu bozmadığı sürece vurgula (Türkçe harfler tek karakter kalır) */
    var raw=String(s), fr=fold(raw); if(fr.length!==raw.length)return s; var i=fr.indexOf(f); if(i<0)return s;
    return raw.slice(0,i)+"<mark>"+raw.slice(i,i+f.length)+"</mark>"+raw.slice(i+f.length)}

  var I={
    srch:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    plus:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  function dot(kind,pct,sz){
    sz=sz||24; var c=sz/2;
    if(kind==="bitti")return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 '+sz+' '+sz+'" aria-hidden="true"><circle cx="'+c+'" cy="'+c+'" r="'+(c-1)+'" fill="#1d1c1a"/><path d="M'+(c-5)+' '+(c+.5)+'l3.2 3.2 6.3-6.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if(kind==="yok")return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 '+sz+' '+sz+'" aria-hidden="true"><circle cx="'+c+'" cy="'+c+'" r="'+(c-1.5)+'" fill="#fbfaf8" stroke="#d3cec5" stroke-width="1.8" stroke-dasharray="3 3"/></svg>';
    var r=c*.6, C=2*Math.PI*r, p=Math.max(0,Math.min(100,pct||0))/100;
    return '<svg width="'+sz+'" height="'+sz+'" viewBox="0 0 '+sz+' '+sz+'" aria-hidden="true"><circle cx="'+c+'" cy="'+c+'" r="'+(c-1.2)+'" fill="#fbfaf8" stroke="#e8892b" stroke-width="1.8"/><circle cx="'+c+'" cy="'+c+'" r="'+(r/2)+'" fill="none" stroke="#e8892b" stroke-width="'+r+'" stroke-dasharray="'+(C/2*p).toFixed(2)+' '+C.toFixed(2)+'" transform="rotate(-90 '+c+' '+c+')"/></svg>';
  }
  function partSVG(tip){
    var c="#3a3835", s='fill="none" stroke="'+c+'" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"', l='fill="none" stroke="'+c+'" stroke-width="1.5" stroke-linecap="round"', t='fill="none" stroke="'+c+'" stroke-width=".9" stroke-linecap="round"';
    if(tip==="rotil")return '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M22 40 h36 v6 h-36 z" '+s+'/><path d="M27 40 q0 -14 13 -14 q13 0 13 14" '+s+'/><path d="M24 46 h32 l-3 6 h-26 z" '+s+'/><path d="M36 26 l1.5 -14 h5 l1.5 14" '+s+'/><path d="M37 18 h6 M37.4 15 h5.2" '+t+'/><path d="M30 46 v6 M50 46 v6" '+t+'/><circle cx="40" cy="36" r="3" '+l+'/></svg>';
    if(tip==="rotbasi")return '<svg viewBox="0 0 80 60" aria-hidden="true"><circle cx="22" cy="34" r="11" '+s+'/><circle cx="22" cy="34" r="5" '+l+'/><path d="M31 29 h12 l3 2 h24 v6 h-24 l-3 2 h-12" '+s+'/><path d="M50 31 v6 M54 31 v6 M58 31 v6 M62 31 v6 M66 31 v6" '+t+'/><path d="M19 23 l1 -12 h4 l1 12" '+s+'/><path d="M19.6 15 h4.8" '+t+'/></svg>';
    return '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M16 44 L64 18" '+l+' stroke-width="3.9"/><circle cx="14" cy="45" r="6" '+s+'/><circle cx="66" cy="17" r="6" '+s+'/><path d="M14 51 v6 M66 11 v-7" '+l+'/><path d="M11 55 h6 M63 6 h6" '+t+'/></svg>';
  }
  function tipOf(cat){var f=fold(cat).replace(/[\s-]/g,""); if(!f)return ""; if(f.indexOf("zrot")===0)return "zrot"; if(f.indexOf("rotbas")===0)return "rotbasi"; if(f.indexOf("rotil")===0)return "rotil"; return ""}
  function pic(src,title,cat,small){
    var cl="yp-pic"+(small?" yp-sm":"");
    if(src&&String(src).length>30)return '<span class="'+cl+'"><img alt="" loading="lazy" src="'+esc(src)+'"></span>';
    var tp=tipOf(cat); if(tp)return '<span class="'+cl+'">'+partSVG(tp)+'</span>';
    return '<span class="'+cl+'" aria-hidden="true">'+esc(String(title||"?").charAt(0).toUpperCase())+'</span>';
  }

  /* ---------- makine + eleman (plan satırı) ----------
     Orijinal satırdaki "Bölüm - Makine (yapabildiği ürünler) · Eleman" yazısından okunur; makinenin
     yapabildiği ürün listesi (parantez) gösterilmez. Plan kaydında eleman yoksa makineye atanmış
     operatörler UDY.employees'ten bulunur. Hiçbir şey yazılmaz. */
  function parseAssign(el){
    var a={mac:"",dept:"",fault:false,none:true,emp:"",mid:"",ops:[]}; if(!el)return a;
    var none=false, head="", tail="";
    [].forEach.call(el.childNodes,function(n){
      if(n.nodeType===3){var v=n.nodeValue; if(/·/.test(v)){var i=v.indexOf("·"); head+=v.slice(0,i); tail+=v.slice(i+1); a._t=1} else if(a._t)tail+=v; else head+=v; return}
      var t=txt(n); if(/makine atanmad/i.test(t)){none=true; return} if(/arızalı|arizali/i.test(t)){a.fault=true; return}
    });
    delete a._t;
    a.emp=tail.replace(/\s+/g," ").trim();
    head=head.replace(/\s+/g," ").trim();
    if(!none&&head){
      a.none=false; var k=head.indexOf(" - ");
      if(k>-1){a.dept=head.slice(0,k).trim(); a.mac=head.slice(k+3).trim()} else a.mac=head;
      try{
        var ms=(UDY.machines||[]).filter(function(m){return String(m.name||"").trim()===a.mac});
        if(ms.length>1&&a.dept){var f=ms.filter(function(m){return ((m.depts&&m.depts.length?m.depts:[m.dept||"Rotil"]).join("+"))===a.dept}); if(f.length)ms=f}
        if(ms[0]){a.mid=ms[0].id; if(!a.fault)a.fault=ms[0].st==="ariza";
          a.ops=(UDY.employees||[]).filter(function(e){return (e.machines||[]).indexOf(ms[0].id)>-1}).map(function(e){return e.name||""}).filter(Boolean)}
      }catch(e){}
    }
    return a;
  }
  var AVC=["#2f5fd8","#2e7a47","#b8661a","#8a4fbf","#c2410c","#0f766e","#a3365c","#4d6b8a"];
  function initials(n){var p=String(n||"").trim().split(/\s+/).filter(Boolean); if(!p.length)return "?"; return (p[0].charAt(0)+(p.length>1?p[p.length-1].charAt(0):"")).toLocaleUpperCase("tr-TR")}
  function avColor(n){var h=0; n=String(n||""); for(var i=0;i<n.length;i++)h=(h*31+n.charCodeAt(i))>>>0; return AVC[h%AVC.length]}
  function empChip(n,tip){return '<span class="yp-emp"'+(tip?' title="'+esc(tip)+'"':'')+'><i style="background:'+avColor(n)+'" aria-hidden="true">'+esc(initials(n))+'</i><span>'+esc(n)+'</span></span>'}
  var MACI='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="8" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5 14h6M8 11v3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="8" cy="7" r="1.6" fill="currentColor"/></svg>';
  function assignHtml(a){
    var m=a.none?'<span class="yp-mac ynone">Makine atanmadı</span>':
      '<span class="yp-mac'+(a.fault?' yflt':'')+'" title="'+esc((a.dept?a.dept+" · ":"")+a.mac)+'">'+MACI+'<b>'+esc(a.mac)+'</b>'+(a.fault?'<em>Arızalı</em>':'')+'</span>'+(a.dept?'<span class="yp-dept">'+esc(a.dept)+'</span>':'');
    var e=a.emp?empChip(a.emp,"Bu işe atanan eleman"):
      (a.ops.length?a.ops.slice(0,3).map(function(n){return empChip(n,"Makinenin operatörü")}).join("")+(a.ops.length>3?'<span class="yp-dept">+'+(a.ops.length-3)+'</span>':'')+'<span class="yp-opn">makinenin operatörü</span>':
      '<span class="yp-noemp">Eleman atanmadı</span>');
    return '<div class="yp-asg"><div class="yp-ar"><span class="yp-al">Makine</span>'+m+'</div><div class="yp-ar"><span class="yp-al">Eleman</span>'+e+'</div></div>';
  }
  function custHtml(c,q){
    var stk=/stok/i.test(c)&&/📦/.test(c), clean=String(c||"").replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?/gu,"").replace(/\s+/g," ").trim();
    if(stk)return '<span class="yp-tag yorg">Stok işi</span>';
    return hl(clean||"Müşteri yok",q);
  }
  var CATN=["Z-Rot","Rotil","Rot başı","Rot mili","Yağlı Burç","Z-Rot Gövde"];
  var BOXI='<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M40 10 L64 20 V44 L40 54 L16 44 V20 Z" fill="none" stroke="#3a3835" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 20 L40 30 L64 20 M40 30 V54" fill="none" stroke="#3a3835" stroke-width="1.5" stroke-linejoin="round"/><path d="M28 15 L52 25" fill="none" stroke="#3a3835" stroke-width=".9"/></svg>';
  var GENI='<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M30 14 h20 l10 16 l-10 16 h-20 l-10 -16 z" fill="none" stroke="#3a3835" stroke-width="1.5" stroke-linejoin="round"/><circle cx="40" cy="30" r="7" fill="none" stroke="#3a3835" stroke-width="1.5"/></svg>';
  function itemPic(it){
    if(it.img&&String(it.img).length>30)return '<span class="yp-pic yp-sm yp-ct"><img alt="" loading="lazy" src="'+esc(it.img)+'"></span>';
    var o=null; try{o=it.oid?(UDY.orders||[]).filter(function(x){return x.id===it.oid})[0]:null}catch(e){}
    var dv=""; try{dv=(UDY.div||{}).id||""}catch(e){}
    var cat=(o&&dv!=="rozet"&&dv!=="civata")?(CATN[+o.cat||0]||""):"", tp=tipOf(cat);
    if(tp)return '<span class="yp-pic yp-sm">'+partSVG(tp)+'</span>';
    if((o&&o.stk)||/📦/.test(it.c))return '<span class="yp-pic yp-sm" title="Stok işi">'+BOXI+'</span>';
    return '<span class="yp-pic yp-sm" aria-hidden="true">'+GENI+'</span>';
  }

  /* ---------- orijinal ekrandan okuma ---------- */
  function scope(){var w=$("pvWeek"),m=$("pvMonth"); return (m&&m.getAttribute("aria-pressed")==="true")?"month":(w&&w.getAttribute("aria-pressed")==="true")?"week":"day"}
  function scrapeRow(el,gname){
    var img=el.querySelector("img.th"), chip=el.querySelector(".sh-chip"), ct=txt(chip);
    var cls=chip?(["ok","rdy","wip"].filter(function(c){return chip.classList.contains(c)})[0]||"wt"):"wt";
    var sq=0; if(cls==="wip"&&/kısmen|kismen/i.test(ct)){var mm=ct.match(/([\d.,]+)\s*\/\s*([\d.,]+)/); if(mm)sq=num(mm[1])}
    var stages=[].map.call(el.querySelectorAll(".stg"),function(s){
      var sl=s.querySelector(".sl"), mux=sl&&sl.querySelector(".mux"), nm=txt(sl); if(mux)nm=nm.replace(txt(mux),"").trim();
      var sm=txt(s.querySelector(".sp small")), m=sm.match(/([\d.,]+)\s*\/\s*([\d.,]+)/), off=s.classList.contains("off");
      var k=off?"off":s.classList.contains("done")?"bitti":s.classList.contains("part")?"devam":"yok";
      return {n:nm,mu:txt(mux).replace(/[^\d]/g,""),k:k,pct:num(txt(s.querySelector(".sp b"))),d:m?num(m[1]):0,nd:m?num(m[2]):0,closed:/✓/.test(txt(s.querySelector(".sp b")))};
    });
    var inp=el.querySelector("input.shq");
    return {oid:el.getAttribute("data-shopen")||"",img:img?img.getAttribute("src"):"",title:txt(el.querySelector(".sh-t")),cust:txt(el.querySelector(".sh-c")),
      cls:cls,chip:ct.replace(/^✓\s*/,""),sq:sq,note:txt(el.querySelector(".sh-sub")),stages:stages,sent:el.classList.contains("sent"),
      btns:[].map.call(el.querySelectorAll(".sh-ft button"),function(b){return {sel:selFor(b),t:cleanBtn(b.textContent),k:b.hasAttribute("data-shsend")?"send":b.hasAttribute("data-shrm")?"rm":"done"}}),
      qid:inp?inp.getAttribute("data-shq"):"",q:inp?(+inp.value||0):0,amt:num(txt(el.querySelector(".sh-amt"))),amtT:txt(el.querySelector(".sh-amt")),cat:gname||""};
  }
  function scrape(){
    var L=$("pvlist"), S={scope:scope(),nav:null,ship:null,secs:[],empty:""}; if(!L)return S;
    var nv=L.querySelector(".mnav h1"); if(nv){var sm=nv.querySelector("small"); S.nav={t:txt(nv).replace(txt(sm),"").trim(),cur:sm?txt(sm):"",prev:!!L.querySelector("#pvWkPrev,#pvDayPrev"),next:!!L.querySelector("#pvWkNext,#pvDayNext"),today:L.querySelector("#pvWkToday,#pvDayToday")?(L.querySelector("#pvWkToday")?"#pvWkToday":"#pvDayToday"):""}}
    var sc=L.querySelector(".shipcard");
    if(sc){
      var sh={kpi:null,cats:[],work:[],groups:[],empty:"",title:txt(sc.querySelector(".sh-tt b"))};
      var k=sc.querySelector(".shk"); if(k){var it=k.querySelectorAll(".shk-i"); sh.kpi={n:num(txt(it[0]&&it[0].querySelector("b"))),tq:num(txt(it[1]&&it[1].querySelector("b"))),ta:txt(it[2]&&it[2].querySelector("b")),pc:num(txt(it[3]&&it[3].querySelector("b"))),small:txt(it[3]&&it[3].querySelector("small"))}}
      [].forEach.call(sc.querySelectorAll(".shcf button"),function(b){var s=b.querySelector("small"), im=b.querySelector("img"); sh.cats.push({sel:selFor(b),t:txt(b).replace(new RegExp("\\s*"+txt(s)+"$"),"").trim(),n:txt(s),on:b.getAttribute("aria-pressed")==="true",img:im?im.getAttribute("src"):""})});
      [].forEach.call(sc.querySelectorAll(".nr2"),function(b){
        var em=txt(b.querySelector(".ns em")), m=em.match(/\/\s*([\d.,]+)/), list=null, nx=b.nextElementSibling;
        if(nx&&nx.classList.contains("shw-l"))list=[].map.call(nx.querySelectorAll(".shw-p"),function(p){var im=p.querySelector("img.shw-i"), q=p.querySelector(".shw-q b"), qe=q&&q.querySelector("em");
          return {oid:p.getAttribute("data-shopen")||"",img:im?im.getAttribute("src"):"",t:txt(p.querySelector(".shw-x b")),c:txt(p.querySelector(".shw-x small")),dn:num(txt(q).replace(txt(qe),"")),nd:num(txt(qe)),s:txt(p.querySelector(".shw-q small")),fin:p.classList.contains("fin"),
            ppu:+p.getAttribute("data-ppu")||0,rr:+p.getAttribute("data-rr")||0,rd:+p.getAttribute("data-rd")||0}});
        var dt=b.querySelector(".nn .dot");
        sh.work.push({sel:selFor(b),id:b.getAttribute("data-shwork"),rr:+b.getAttribute("data-rr")||0,rd:+b.getAttribute("data-rd")||0,n:txt(b.querySelector(".nn")),c:dt?dt.style.background:"",pc:num(txt(b.querySelector(".npc"))),done:num(txt(b.querySelector(".ns b"))),req:m?num(m[1]):0,list:list,
          rev:b.querySelectorAll(".ns").length>1?txt(b.querySelectorAll(".ns")[1].querySelector("b"))+" "+txt(b.querySelectorAll(".ns")[1].querySelector("em")):""});
      });
      var rows=sc.querySelector(".shrows"), g=null;
      if(rows)[].forEach.call(rows.children,function(el){
        if(el.classList.contains("sh-grp")){g={name:txt(el.querySelector("b")),sub:txt(el.querySelector("small")),rows:[]}; sh.groups.push(g); return}
        if(el.classList.contains("empty")){sh.empty=txt(el); return}
        if(!el.classList.contains("sh-row"))return;
        if(!g){g={name:"",sub:"",rows:[]}; sh.groups.push(g)}
        g.rows.push(scrapeRow(el,g.name||(sh.cats.filter(function(c){return c.on&&!/^tüm/i.test(c.t)})[0]||{}).t||""));
      });
      S.ship=sh;
    }
    [].forEach.call(L.querySelectorAll("section.pvcard:not(.shipcard)"),function(se){
      var b=se.querySelector("[data-plsec]"); if(!b)return;
      var dt=b.querySelector(".nn .dot"), nv2=txt(b.querySelector(".nv")), m=nv2.match(/([\d.,]+)\s*\/\s*([\d.,]+)/), sub=txt(b.querySelector(".nsub"));
      var ed=se.querySelector("[data-editplan]"), its=se.querySelector(".items");
      S.secs.push({id:b.getAttribute("data-plsec"),sel:selFor(b),n:txt(b.querySelector(".nn")),c:dt?dt.style.background:"",dq:m?num(m[1]):0,tq:m?num(m[2]):0,pc:num((sub.match(/%\s*([\d]+)/)||[])[1]),
        rev:(sub.split("·")[1]||"").trim(),open:!!its,edit:ed?{sel:selFor(ed),t:cleanBtn(ed.textContent)}:null,
        items:its?[].map.call(its.querySelectorAll(".oc2"),function(o){
          var os=o.querySelectorAll(".obody .osub"), im=o.querySelector("img.othumb"), pg=o.querySelector(".pgt span"), pm=txt(pg).match(/([\d.,]+)\s*\/\s*([\d.,]+)/), pe=o.querySelector("[data-planedit]");
          return {oid:o.getAttribute("data-oid")||"",img:im?im.getAttribute("src"):"",t:txt(o.querySelector(".code")),c:txt(os[0]),as:txt(os[1]),asBad:!!(os[1]&&/atanmad/i.test(txt(os[1]))),asg:parseAssign(os[1]),plan:num(txt(o.querySelector(".oq2 b"))),dn:pm?num(pm[1]):0,
            onMac:/makine/i.test(txt(pg)),rem:txt(o.querySelector(".rem")),fin:o.classList.contains("fin2"),tot:txt(o.querySelector(".pg > .osub")),edit:pe?{sel:selFor(pe),t:cleanBtn(pe.textContent)}:null};
        }):[]});
    });
    var em=L.querySelector(":scope > .empty"); if(em)S.empty=txt(em);
    return S;
  }

  /* ---------- durum ---------- */
  var st={q:"",stF:"all",more:{},secMode:null,auto:[],vis:false,klasik:false};
  try{st.klasik=sessionStorage.getItem("ud_yplan_klasik")==="1"}catch(e){}
  var ST={ok:["yok","Gönderildi"],rdy:["yblue","Hazır, gönderilebilir"],wip:["yorg","Üretimde"],wt:["","Bekliyor"]};

  function secNames(f){
    var out={ids:[],names:[]}; if(f.length<3)return out;
    try{(UDY.sections||[]).forEach(function(s){if(fold(s.name).indexOf(f)>-1&&out.ids.indexOf(s.id)<0){out.ids.push(s.id)}})}catch(e){}
    try{(UDY.stages||[]).forEach(function(g){if((fold(g.short).indexOf(f)>-1||fold(g.name).indexOf(f)>-1)){if(out.ids.indexOf(g.sec)<0)out.ids.push(g.sec); out.names.push(fold(g.short))}})}catch(e){}
    try{(UDY.stages||[]).forEach(function(g){if(out.ids.indexOf(g.sec)>-1&&out.names.indexOf(fold(g.short))<0)out.names.push(fold(g.short))})}catch(e){}
    return out;
  }
  function stageHit(name){var f=fold(name); return !!(st.secMode&&st.secMode.names.some(function(n){return n===f}))}

  /* ---------- çizim ---------- */
  function routeHtml(r){
    var sg=r.stages.filter(function(s){return s.k!=="off"});
    if(!sg.length){
      var o=null; try{o=(UDY.orders||[]).filter(function(x){return x.id===r.oid})[0]}catch(e){}
      if(o&&r.sent){
        try{sg=(UDY.stages||[]).map(function(g,i){return {g:g,i:i}}).filter(function(x){return (o.st||[])[x.i]}).map(function(x){return {n:x.g.short,mu:"",k:"bitti",pct:100,d:0,nd:0,nod:1}})}catch(e){sg=[]}
        sg.sort(function(a,b){var ia=ORDN.indexOf(fold(a.n)), ib=ORDN.indexOf(fold(b.n)); return (ia<0?99:ia)-(ib<0?99:ib)});
      }
      if(!sg.length)return '<div class="yp-rnone">'+(r.oid?"Aşama bilgisi yok":"Elle girilen ürün, aşama takibi yok")+'</div>';
    }
    return '<div class="yp-rt" style="grid-template-columns:repeat('+sg.length+',minmax(0,1fr))">'+sg.map(function(s,i){
      var lineF=s.k==="bitti";
      var q=s.nod?'<span class="yyd">bitti</span><span class="yym">bitti</span>':'<span class="yyd"><b>'+fmt(s.d)+'</b>/'+fmt(s.nd)+'</span><span class="yym">'+(s.k==="bitti"?"bitti":"%"+s.pct)+'</span>';
      return '<div class="yp-rs y'+s.k+(stageHit(s.n)?" yhl":"")+'" title="'+esc(s.n+": "+(s.nod?"bitti":fmt(s.d)+" / "+fmt(s.nd)+" (%"+s.pct+")"))+'"><div class="yrl'+(lineF?" yf":"")+'"></div><div class="yrd">'+dot(s.k,s.pct)+'</div><div class="yrn">'+esc(s.n)+(s.mu&&+s.mu>1?'<i>×'+s.mu+'</i>':'')+'</div><div class="yrq">'+q+'</div></div>';
    }).join("")+'</div>';
  }
  var ORDN=[];
  function rowHtml(r){
    var tg=ST[r.cls]||ST.wt, nm=r.title, cust=r.cust, q=st.secMode?"":st.q;
    var o=null; try{o=r.oid?(UDY.orders||[]).filter(function(x){return x.id===r.oid})[0]:null}catch(e){}
    var desc=o&&o.code&&o.code!==nm?o.code:"";
    var chipT=r.cls==="wip"&&/kısmen|kismen/i.test(r.chip)?r.chip:tg[1];
    var btns=r.btns.map(function(b){var m=b.k==="send"?b.t.match(/^(.*?)\s*\(([\d.,]+)\)\s*$/):null, lb=m?esc(m[1])+'<span class="yp-cnt">&nbsp;('+esc(m[2])+')</span>':esc(b.t);
      return '<button type="button" class="yp-mini'+(b.k==="send"&&r.cls==="rdy"?" yship":"")+'" data-ysel="'+esc(b.sel)+'"'+(m?' aria-label="'+esc(b.t)+'"':'')+'>'+lb+'</button>'}).join("");
    return '<article class="yp-card yp-it'+(r.sent?" ysent":"")+'"'+(r.oid?' data-yopen="'+esc(r.oid)+'" title="Ürün detayını aç"':'')+'>'+
      pic(r.img,nm,r.cat)+
      '<div style="min-width:0"><div class="yp-tt">'+hl(nm,q)+(desc?'<span>'+hl(desc,q)+'</span>':'')+'</div><div class="yp-ss">'+hl(cust||"Müşteri yok",q)+(r.oid||/elle/i.test(cust)?"":" · elle girildi")+'</div><span class="yp-tag '+tg[0]+'">'+esc(chipT)+'</span>'+(r.note?'<div class="yp-note">'+esc(r.note)+'</div>':'')+'</div>'+
      '<div class="yp-rtw">'+routeHtml(r)+'</div>'+
      '<div class="yp-act"><div class="yp-m">'+(r.qid?'<label class="yp-qty"><input type="number" inputmode="numeric" min="1" style="width:calc('+(String(r.q).length+1)+'ch + 12px)" value="'+r.q+'" data-yq="'+esc(r.qid)+'" aria-label="'+esc(nm)+' gönderilecek adet"><small>adet</small></label>':'<span>'+fmt(r.q)+' <small>adet</small></span>')+(r.amt>0?'<b>'+esc(r.amtT)+'</b>':'<small>fiyat yok</small>')+'</div><div class="yp-bb">'+btns+'</div></div>'+
    '</article>';
  }
  function filterRows(rows){
    var out=rows;
    if(st.secMode)out=out.filter(function(r){return r.stages.some(function(s){return s.k!=="off"&&stageHit(s.n)})});
    return out;
  }
  function kpiHtml(sh,rows,exact){
    var n=rows.length,tq=0,ta=0,dq=0,da=0,c={ok:0,rdy:0,wip:0,wt:0};
    rows.forEach(function(r){var up=r.q>0?r.amt/r.q:0, dn=r.sent?Math.max(r.q,r.sq):r.sq; tq+=r.q; ta+=r.amt; dq+=dn; da+=dn*up; c[r.cls]=(c[r.cls]||0)+1});
    var pc=tq?Math.round(dq/tq*100):0, taT=ta>0?money(ta)+' <small>₺</small>':'—', small=fmt(dq)+" adet"+(da>0?", "+money(da)+" ₺":"");
    if(exact&&sh.kpi){n=sh.kpi.n; tq=sh.kpi.tq; pc=sh.kpi.pc; taT=/₺/.test(sh.kpi.ta)?esc(sh.kpi.ta.replace(/\s*₺\s*$/,""))+' <small>₺</small>':esc(sh.kpi.ta); small=sh.kpi.small.replace(/\s*·\s*/,", ")}
    var tot=c.ok+c.rdy+c.wip+c.wt||1, w=function(x){return (x/tot*100).toFixed(2)+"%"};
    return '<section class="yp-card yp-sum" aria-label="Plan özeti"><div><div class="yl">Ürün</div><div class="yv">'+fmt(n)+'</div></div><div><div class="yl">Toplam adet</div><div class="yv">'+fmt(tq)+'</div></div><div><div class="yl">Toplam ciro</div><div class="yv">'+taT+'</div></div>'+
      '<div class="yp-gon"><div class="yrow"><span class="yl">Gönderilen</span><span><b>%'+pc+'</b> <span>'+esc(small)+'</span></span></div>'+
      '<div class="yp-stk" role="img" aria-label="'+c.ok+' gönderildi, '+c.rdy+' hazır, '+c.wip+' üretimde'+(c.wt?', '+c.wt+' bekliyor':'')+'"><i style="width:'+w(c.ok)+';background:#2e7a47"></i><i style="width:'+w(c.rdy)+';background:#2f5fd8"></i><i style="width:'+w(c.wip)+';background:#e8892b"></i><i style="width:'+w(c.wt)+';background:#d3cec5"></i></div>'+
      '<div class="yp-leg"><span><i style="background:#2e7a47"></i><b>'+c.ok+'</b> gönderildi</span><span><i style="background:#2f5fd8"></i><b>'+c.rdy+'</b> hazır</span><span><i style="background:#e8892b"></i><b>'+c.wip+'</b> üretimde</span>'+(c.wt?'<span><i style="background:#d3cec5"></i><b>'+c.wt+'</b> bekliyor</span>':'')+'</div></div></section>';
  }
  /* kısa ₺: 2,32M · 169B · 850 */
  function shortTL(v){v=+v||0; var a=Math.abs(v);
    if(a>=1e6)return (Math.round(v/1e4)/100).toLocaleString("tr-TR",{maximumFractionDigits:2})+"M";
    if(a>=1e4)return Math.round(v/1e3).toLocaleString("tr-TR")+"B";
    return fmt(Math.round(v))}
  function workHtml(sh){
    var ws=sh.work; if(st.secMode)ws=ws.filter(function(w){return st.secMode.ids.indexOf(w.id)>-1}); if(!ws.length)return "";
    var open=ws.filter(function(w){return w.list})[0];
    var h='<section class="yp-card yp-pad yp-isc"><div class="yp-ch"><h2 class="yt">İşçilik durumu</h2><span class="ym">planlanan ürünlerde bölüm bölüm yapılan iş ve ciro</span><span class="yr">Bölüme dokun, ürünleri gör</span></div><div class="yp-isg">'+
      ws.map(function(w){var cl=w.pc>=100?" yfull":w.pc<45?" ylow":"", cp=w.rr>0?Math.round(w.rd/w.rr*100):0;
        return '<button type="button" class="yp-isb'+cl+'" data-ysel="'+esc(w.sel)+'" aria-expanded="'+(!!w.list)+'" title="'+esc(w.n+" · "+fmt(w.done)+" / "+fmt(w.req)+" adet"+(w.rev?" · ciro "+w.rev:""))+'"><span class="yn"><i style="background:'+esc(w.c)+'"></i>'+esc(w.n)+'</span><span class="yp">%'+w.pc+'</span><span class="yp-bar"><i style="width:'+Math.min(100,w.pc)+'%"></i></span>'+
          '<span class="ys"><span class="yq"><b>'+fmt(w.done)+'</b> / '+fmt(w.req)+' <small>adet</small></span>'+
          (w.rr>0?'<span class="yc"><span class="ycl"><small>Ciro</small><em>%'+cp+'</em></span><span class="ycv"><b>'+esc(shortTL(w.rd))+'</b> / '+esc(shortTL(w.rr))+' ₺</span></span>':'<span class="yc ynp">fiyat yok</span>')+'</span></button>'}).join("")+'</div>';
    if(open){
      var kal=Math.max(0,open.rr-open.rd), anyP=open.list.some(function(p){return p.ppu>0}), tr=0, td=0;
      open.list.forEach(function(p){tr+=p.rr; td+=p.rd});
      h+='<div class="yp-isl"><div class="yh"><b>'+esc(open.n)+'</b><span class="yhs">'+
        '<span><small>Adet</small><b>'+fmt(open.done)+'</b> / '+fmt(open.req)+'</span>'+
        (open.rr>0?'<span><small>Yapılan ciro</small><b>'+money(open.rd)+' ₺</b> / '+money(open.rr)+' ₺</span><span class="ykl"><small>Kalan</small><b>'+money(kal)+' ₺</b></span>':'')+'</span></div>'+
        '<div class="yp-ish" aria-hidden="true"><span></span><span>Ürün · müşteri</span><span class="yr">Birim fiyat</span><span class="yr">Sipariş tutarı</span><span class="yr">Yapılan ₺</span><span>İlerleme</span><span class="yr">Adet</span></div>'+
        open.list.map(function(p){var ip=p.nd?Math.min(100,Math.round(p.dn/p.nd*100)):0, has=p.ppu>0;
        var money3=has?'<span class="yr yu"><small>Birim</small>'+money(p.ppu)+' ₺</span><span class="yr yt2"><small>Sipariş</small>'+money(p.rr)+' ₺</span><span class="yr yd"><small>Yapılan</small><b>'+money(p.rd)+' ₺</b>'+(p.rr-p.rd>0?'<em>kalan '+money(p.rr-p.rd)+' ₺</em>':'<em class="yok">✓ tamam</em>')+'</span>'
          :'<span class="yr ynp yu">fiyat yok</span><span class="yr ynp yt2">—</span><span class="yr ynp yd">—</span>';
        return '<button type="button" class="yp-isp'+(p.fin?" yfin":"")+(has?"":" ynop")+'" data-yopen="'+esc(p.oid)+'" data-ysec="'+esc(open.id||"")+'" aria-label="'+esc(p.t+" · "+p.c+" · siparişi aç")+'" title="Siparişi aç">'+pic(p.img,p.t,"",true)+'<span class="yx"><div>'+esc(p.t)+'</div><small>'+esc(p.c)+'</small></span>'+money3+'<span class="yp-bar"><i style="width:'+ip+'%"></i></span><span class="yr yq2"><b>'+fmt(p.dn)+'</b> / '+fmt(p.nd)+'<small>'+esc(p.s)+'</small></span><span class="ygo" aria-hidden="true">›</span></button>'}).join("")+
        (anyP&&open.list.length>1?'<div class="yp-ist"><span></span><span>Toplam · '+open.list.length+' ürün</span><span></span><span class="yr">'+money(tr)+' ₺</span><span class="yr"><b>'+money(td)+' ₺</b></span><span></span><span class="yr"><b>'+fmt(open.done)+'</b> / '+fmt(open.req)+'</span></div>':'')+
        '</div>';
    }
    return h+'</section>';
  }
  function secsHtml(S){
    var ss=S.secs; if(st.secMode)ss=ss.filter(function(s){return st.secMode.ids.indexOf(s.id)>-1});
    if(!ss.length)return "";
    var tq=0,dq=0; ss.forEach(function(s){tq+=s.tq; dq+=s.dq});
    var q=st.secMode?"":st.q;
    return '<section class="yp-card yp-pad yp-sp"><div class="yp-ch"><h2 class="yt">Bölüm planları</h2><span class="ym">bölümlere girilen plan: planlanan / yapılan'+(tq?' · toplam <b style="color:var(--y-ink)">'+fmt(dq)+' / '+fmt(tq)+'</b> (%'+Math.round(dq/tq*100)+')':'')+'</span><span class="yr">Bölüme dokun, ürünleri gör</span></div><div class="yp-spg">'+
      ss.map(function(s){var cl=(s.pc>=100?" yfull":s.pc<45?" ylow":"")+(s.open?" yopen":"");
        var h='<div class="yp-spc'+cl+'"><button type="button" class="yp-sph" data-ysel="'+esc(s.sel)+'" aria-expanded="'+s.open+'"><span class="ya"><i style="background:'+esc(s.c)+'"></i><span>'+esc(s.n)+'</span><em>%'+s.pc+'</em><span class="ycv" aria-hidden="true">›</span></span><span class="yp-bar"><i style="width:'+Math.min(100,s.pc)+'%"></i></span><span class="ys"><span><b>'+fmt(s.dq)+'</b> / '+fmt(s.tq)+' adet</span>'+(s.rev?'<span>'+esc(s.rev)+'</span>':'')+'</span></button>';
        if(s.open){
          h+='<div class="yp-spi">'+(s.items.length?s.items.map(function(it){var ip=it.plan?Math.min(100,Math.round(it.dn/it.plan*100)):0;
            return '<div class="yp-spr'+(it.fin?" yfin":"")+'" data-yopen="'+esc(it.oid)+'" title="Siparişi aç">'+itemPic(it)+'<div class="yx"><div class="yn">'+hl(it.t,q)+'</div><small>'+custHtml(it.c,q)+'</small></div>'+assignHtml(it.asg)+
              '<div class="yg"><div class="yt"><span>'+(it.onMac?"bu makinede ":"")+'yapılan <b>'+fmt(it.dn)+'</b> / planlanan <b>'+fmt(it.plan)+'</b></span><em>'+esc(it.fin?"✓ Tamam":"%"+ip)+'</em></div><span class="yp-bar"><i style="width:'+ip+'%"></i></span>'+(it.tot?'<small class="yp-mut" style="display:block;margin-top:4px;font-size:12px">'+esc(it.tot)+'</small>':'')+'</div>'+
              (it.edit?'<button type="button" class="yp-mini" data-ysel="'+esc(it.edit.sel)+'">Adedi düzenle</button>':'')+'</div>'}).join(""):'<div class="yp-empty">Bu bölümde aramayla eşleşen ürün yok.</div>')+
            (s.edit?'<div class="yp-spf"><button type="button" class="yp-mini yblue" data-ysel="'+esc(s.edit.sel)+'">Planı düzenle</button></div>':'')+'</div>';
        }
        return h+'</div>'}).join("")+'</div></section>';
  }
  function listHtml(sh){
    var gs=sh.groups.map(function(g){return {name:g.name,sub:g.sub,rows:filterRows(g.rows)}}).filter(function(g){return g.rows.length});
    var all=[]; gs.forEach(function(g){all=all.concat(g.rows)});
    var cnt={ok:0,rdy:0,wip:0,wt:0}; all.forEach(function(r){cnt[r.cls]++});
    if(st.stF!=="all"&&!cnt[st.stF])st.stF="all";
    var chips=[["all","Tümü",all.length],["wip","Üretimde",cnt.wip],["rdy","Hazır",cnt.rdy],["ok","Gönderildi",cnt.ok],["wt","Bekliyor",cnt.wt]].filter(function(c){return c[0]==="all"||c[2]>0});
    var stHtml=chips.map(function(c){return '<button type="button" data-ystf="'+c[0]+'" aria-pressed="'+(st.stF===c[0])+'">'+c[1]+'<i>'+c[2]+'</i></button>'}).join("");
    var vis=gs.map(function(g){return {name:g.name,sub:g.sub,rows:st.stF==="all"?g.rows:g.rows.filter(function(r){return r.cls===st.stF})}}).filter(function(g){return g.rows.length});
    var visAll=[]; vis.forEach(function(g){visAll=visAll.concat(g.rows)});
    var exact=!st.secMode&&st.stF==="all";
    var cats=sh.cats.length>1?'<div class="yp-chips" role="group" aria-label="Kategori" style="margin:4px 0 2px">'+sh.cats.map(function(c){return '<button type="button" data-ysel="'+esc(c.sel)+'" aria-pressed="'+c.on+'">'+(c.img?'<img alt="" src="'+esc(c.img)+'">':'')+esc(c.t)+'<i>'+esc(c.n)+'</i></button>'}).join("")+'</div>':'';
    var LIM=st.q?999:6;
    var body=vis.map(function(g){
      var key=g.name||"_", all2=g.rows, more=!!st.more[key], show=more?all2:all2.slice(0,LIM), multi=vis.length>1||g.name;
      return (multi&&g.name?'<div class="yp-grp"><h3 class="yt">'+esc(g.name)+'</h3><span>'+all2.length+' ürün'+(st.stF==="all"&&!st.secMode&&g.sub?' · '+esc((g.sub.split("·")[1]||"").trim()):'')+(show.length<all2.length?', ilk '+show.length+' gösteriliyor':'')+'</span></div>':(vis.length===1&&!g.name?'<div style="height:12px"></div>':''))+
        show.map(rowHtml).join("")+
        (all2.length>LIM?'<div class="yp-more"><button type="button" class="yp-mini" data-ymore="'+esc(key)+'" aria-expanded="'+more+'">'+(more?'Daha az göster':'Tümünü göster ('+all2.length+')')+'</button></div>':'');
    }).join("");
    if(!visAll.length)body='<div class="yp-card yp-empty" style="margin-top:12px">'+(st.q?'<b>“'+esc(st.q)+'”</b> ile eşleşen ürün bu listede yok.<br>Siparişten ekle ile arayıp listeye ekleyebilirsin.':esc(sh.empty||"Henüz ürün eklenmemiş. Siparişten ekle ya da elle ekle ile başla."))+'</div>';
    return {chips:stHtml,html:(all.length?kpiHtml(sh,st.stF==="all"?all:visAll,exact):'')+"%WORK%"+"%SECS%"+cats+body};
  }

  function headSync(S){
    var sc=S.scope, nav=S.nav||{t:"",cur:""};
    var mo=(nav.t||"").replace(/\s*ayı\s*$/i,"").trim(), ad=mo.split(" ")[0]||"";
    $("ypl-t").textContent=sc==="month"?(ad?ad+" planı":"Aylık plan"):sc==="week"?"Haftalık plan":"Günlük plan";
    $("ypl-s").textContent=sc==="day"?"Bölümlere girilen günlük plan ve yapılan iş":(sc==="month"?"Bu ay":"Bu hafta")+" gönderilecek ürünler ve üretimdeki yerleri";
    [].forEach.call(D.querySelectorAll("#ypl [data-ysc]"),function(b){b.setAttribute("aria-pressed",b.getAttribute("data-ysc")===sc)});
    $("ypl-dl").innerHTML=esc(sc==="month"?mo:nav.t)+(nav.cur?'<small>'+esc(nav.cur)+'</small>':'');
    var pv=D.querySelector('#ypl [data-ynav="-1"]'), nx=D.querySelector('#ypl [data-ynav="1"]');
    pv.disabled=!nav.prev; nx.disabled=!nav.next;
    if(sc==="month"){pv.title=nx.title="Ay değiştirmek için bölümdeki ay seçicisini kullan"} else {pv.title=sc==="week"?"Önceki hafta":"Önceki gün"; nx.title=sc==="week"?"Sonraki hafta":"Sonraki gün"}
    pv.setAttribute("aria-label",sc==="week"?"Önceki hafta":sc==="day"?"Önceki gün":"Önceki ay (bu ekranda yok)"); nx.setAttribute("aria-label",sc==="week"?"Sonraki hafta":sc==="day"?"Sonraki gün":"Sonraki ay (bu ekranda yok)");
    var td=$("ypl-today"); td.hidden=!nav.today; td.textContent=sc==="week"?"Bu haftaya dön":"Bugüne dön";
    var hasShip=!!S.ship; [].forEach.call(D.querySelectorAll("#ypl [data-yadd]"),function(b){b.hidden=!hasShip});
    $("ypl-status").textContent=txt($("pvstatus"));
  }
  function render(){
    var box=$("ypl-body"); if(!box)return;
    var S=scrape(); headSync(S);
    var stH="", html="", hint="";
    if(st.secMode)hint='<div class="yp-hint">Bölüm araması: <b>'+esc(st.secMode.label)+'</b> aşamasından geçen ürünler gösteriliyor.</div>';
    else if(st.q)hint='<div class="yp-hint">“<b>'+esc(st.q)+'</b>” araması: ürün kodu, müşteri, sipariş ve kategoriye göre süzüldü.</div>';
    ORDN=[]; if(S.ship)S.ship.groups.forEach(function(g){g.rows.forEach(function(r){r.stages.forEach(function(x){var f=fold(x.n); if(ORDN.indexOf(f)<0)ORDN.push(f)})})});
    if(S.ship){
      var L=listHtml(S.ship); stH=L.chips;
      html=L.html.replace("%WORK%",workHtml(S.ship)).replace("%SECS%",secsHtml(S));
    } else {
      html=secsHtml(S)||'<div class="yp-card yp-empty">'+esc(S.empty||"Bu gün için plan girilmemiş.")+'</div>';
    }
    $("ypl-stf").innerHTML=stH; $("ypl-stf").hidden=!stH;
    box.innerHTML=hint+html;
  }

  /* ---------- eylemler ---------- */
  function mir(sel){
    if(!sel)return false; var el=null; try{el=D.querySelector("#plans "+sel)}catch(e){} if(!el)return false;
    el.click(); return true;
  }
  function setOrig(q){var s=$("pvsearch"); if(!s)return; if(s.value===q)return; s.value=q; s.dispatchEvent(new Event("input",{bubbles:true}))}
  function closeAuto(){
    var a=st.auto; st.auto=[];
    a.forEach(function(id){var b=D.querySelector('#pvlist [data-plsec="'+cssq(id)+'"]'); if(b&&b.closest("section")&&b.closest("section").querySelector(".items"))b.click()});
  }
  function applySearch(){
    var q=st.q.trim(), f=fold(q);
    closeAuto(); st.secMode=null; st.more={};
    setOrig(q);
    if(q){
      var sn=secNames(f), L=$("pvlist"), any=L?L.querySelectorAll(".sh-row,[data-plsec]").length:0;
      if(!any&&sn.ids.length){
        setOrig("");
        var lb=[]; try{(UDY.sections||[]).forEach(function(s){if(sn.ids.indexOf(s.id)>-1)lb.push(s.name)})}catch(e){}
        st.secMode={ids:sn.ids,names:sn.names,label:lb.join(", ")||q};
        sn.ids.forEach(function(id){var b=D.querySelector('#pvlist [data-plsec="'+cssq(id)+'"]'); if(b&&!(b.closest("section")||{}).querySelector(".items")){b.click(); st.auto.push(id)}});
      }
    }
    render();
    var lv=$("ypl-live"); if(lv){var n=D.querySelectorAll("#ypl .yp-it").length; lv.textContent=q?n+" ürün bulundu":""}
  }
  var qT=0;
  /* Siparişi aç; satır bir bölümün listesinden geldiyse o bölümün aşama kartını vurgula ve göster */
  function openOrd(id,sec){
    try{UDY.act.openOrder(id)}catch(er){return}
    if(!sec)return;
    var n=0; (function hl(){
      var el=null; try{el=D.querySelector('#sheet .odx-sc[data-sec="'+cssq(sec)+'"]')}catch(e){}
      if(!el){if(++n<12)setTimeout(hl,80); return}
      el.classList.add("yp-odhl"); try{el.scrollIntoView({block:"center",behavior:"smooth"})}catch(e){el.scrollIntoView()}
      setTimeout(function(){el.classList.remove("yp-odhl")},4200);
    })();
  }
  function onClick(e){
    var t=e.target;
    var c=t.closest("[data-ysel],[data-ysc],[data-ynav],[data-yadd],[data-ystf],[data-ymore],[data-ymac],[data-yklasik],#ypl-today,#ypl-x");
    if(!c){
      var op=t.closest("[data-yopen]");
      if(op&&!t.closest("input,label,a")&&(op.tagName==="BUTTON"||!t.closest("button"))){var id=op.getAttribute("data-yopen"); if(id)openOrd(id,op.getAttribute("data-ysec"))}
      return;
    }
    if(c.hasAttribute("data-yopen")&&c.tagName==="BUTTON"&&!c.hasAttribute("data-ysel")){openOrd(c.getAttribute("data-yopen"),c.getAttribute("data-ysec")); return}
    if(c.hasAttribute("data-ysel")){mir(c.getAttribute("data-ysel")); return}
    if(c.hasAttribute("data-ysc")){var m={day:"pvDay",week:"pvWeek",month:"pvMonth"}[c.getAttribute("data-ysc")]; if($(m))$(m).click(); return}
    if(c.hasAttribute("data-ynav")){var d=c.getAttribute("data-ynav")==="1"; mir(scope()==="day"?(d?"#pvDayNext":"#pvDayPrev"):(d?"#pvWkNext":"#pvWkPrev")); return}
    if(c.id==="ypl-today"){mir("#pvWkToday")||mir("#pvDayToday"); return}
    if(c.hasAttribute("data-yadd")){mir('[data-shadd="'+c.getAttribute("data-yadd")+'"]'); return}
    if(c.hasAttribute("data-ystf")){st.stF=c.getAttribute("data-ystf"); render(); return}
    if(c.hasAttribute("data-ymore")){var k=c.getAttribute("data-ymore"); st.more[k]=!st.more[k]; render(); return}
    if(c.hasAttribute("data-ymac")){if($("pvMacPlan"))$("pvMacPlan").click(); return}
    if(c.hasAttribute("data-yklasik")){setKlasik(true); return}
    if(c.id==="ypl-x"){var i=$("ypl-q"); i.value=""; st.q=""; applySearch(); i.focus(); return}
  }
  function onChange(e){
    var t=e.target; if(!t.matches||!t.matches("[data-yq]"))return;
    var o=D.querySelector('#pvlist input[data-shq="'+cssq(t.getAttribute("data-yq"))+'"]'); if(!o)return;
    var v=Math.max(1,Math.floor(+t.value)||1); o.value=v; o.dispatchEvent(new Event("change",{bubbles:true}));
  }
  function setKlasik(k){
    st.klasik=k; try{sessionStorage.setItem("ud_yplan_klasik",k?"1":"0")}catch(e){}
    var pl=$("plans"); if(pl)pl.classList.toggle("ypl-on",!k&&on());
    if(!k)render(); window.scrollTo(0,0);
  }

  /* ---------- kurulum ---------- */
  var mounted=false, raf=0;
  function sched(){if(raf)return; raf=(window.requestAnimationFrame||setTimeout)(function(){raf=0; tick()})}
  function mount(){
    var pl=$("plans"); if(!pl)return false;
    if(!$("ypl-css")){var s=D.createElement("style"); s.id="ypl-css"; s.textContent=CSS; D.head.appendChild(s)}
    if(!$("ypl")){
      var g=D.createElement("button"); g.type="button"; g.id="ypl-geri"; g.textContent="Yeni görünüme dön"; g.addEventListener("click",function(){setKlasik(false)}); pl.insertBefore(g,pl.firstChild);
      var w=D.createElement("div"); w.id="ypl";
      w.innerHTML='<div class="yp-head"><div class="yp-hx"><div class="yp-h1" id="ypl-t" role="heading" aria-level="1">Planlar</div><div class="yp-sub" id="ypl-s"></div></div>'+
        '<div class="yp-seg" role="group" aria-label="Plan kapsamı"><button type="button" data-ysc="day" aria-pressed="false">Gün</button><button type="button" data-ysc="week" aria-pressed="false">Hafta</button><button type="button" data-ysc="month" aria-pressed="false">Ay</button></div>'+
        '<div class="yp-dnav"><button type="button" data-ynav="-1" aria-label="Önceki">‹</button><span class="yt" id="ypl-dl" aria-live="polite"></span><button type="button" data-ynav="1" aria-label="Sonraki">›</button></div>'+
        '<button type="button" class="yp-today" id="ypl-today" hidden>Bugüne dön</button>'+
        '<button type="button" class="yp-b2" data-yadd="free">Elle ekle</button><button type="button" class="yp-cta" data-yadd="order">'+I.plus+'Siparişten ekle</button></div>'+
        '<div class="yp-tools"><label class="yp-fld">'+I.srch+'<input id="ypl-q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="Ürün kodu, müşteri, sipariş veya bölüm ara" aria-label="Plandaki ürünlerde ara"><button type="button" class="yp-x" id="ypl-x" aria-label="Aramayı temizle" hidden>×</button></label><div class="yp-chips" id="ypl-stf" role="group" aria-label="Durum"></div></div>'+
        '<div class="yp-live" id="ypl-live" aria-live="polite"></div>'+
        '<div id="ypl-body"></div>'+
        '<div class="yp-foot"><span class="yst" id="ypl-status"></span><button type="button" class="yp-link" data-ymac>Makine planı (kroki)</button><button type="button" class="yp-link" data-yklasik>Klasik görünüm</button></div>';
      pl.insertBefore(w,g.nextSibling);
      w.addEventListener("click",onClick);
      w.addEventListener("change",onChange);
      w.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.matches&&e.target.matches("[data-yq]"))e.target.blur()});
      var qi=$("ypl-q");
      qi.addEventListener("input",function(){st.q=qi.value; $("ypl-x").hidden=!qi.value; clearTimeout(qT); qT=setTimeout(applySearch,120)});
      qi.addEventListener("keydown",function(e){if(e.key==="Escape"&&qi.value){qi.value=""; st.q=""; $("ypl-x").hidden=true; applySearch()}});
    }
    if(!mounted){
      mounted=true;
      try{new MutationObserver(sched).observe($("pvlist"),{childList:true})}catch(e){}
      try{new MutationObserver(sched).observe(pl,{attributes:true,attributeFilter:["hidden"]})}catch(e){}
    }
    return true;
  }
  function tick(){
    var pl=$("plans"); if(!pl)return;
    if(!on()){pl.classList.remove("ypl-on"); return}
    if(!mount())return;
    var vis=!pl.hidden;
    if(vis&&!st.vis){ /* ekran yeni açıldı: orijinal aramayı ve kategori süzgecini sıfırlar gibi bizimkini de sıfırla */
      st.q=($("pvsearch")||{}).value||""; st.stF="all"; st.more={}; st.secMode=null; st.auto=[];
      $("ypl-q").value=st.q; $("ypl-x").hidden=!st.q;
    }
    st.vis=vis;
    pl.classList.toggle("ypl-on",!st.klasik);
    if(vis&&!st.klasik)render();
  }
  function boot(){
    if(!$("plans")||!$("pvlist")){setTimeout(boot,300); return}
    tick();
    try{new MutationObserver(tick).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
  }
  if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",boot); else boot();
})();
