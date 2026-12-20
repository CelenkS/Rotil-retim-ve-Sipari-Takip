/* yeni/ana.js — Konsept B "Sakin, yeniden" ana sayfa (demo görünüm "kb"), zengin sürüm.
   Yalnızca html[data-yeni="b"] iken ve ana sayfa (homeView "main") açıkken çalışır.
   SADECE SUNUM: veriyi window.UDY'den okur (salt-okunur köprü, index.html), hiçbir şey yazmaz.
   Tıklamalar uygulamanın mevcut eylemlerini çağırır (UDY.act.*). Yazı tipi/kalınlık/harf aralığı
   uygulamadan miras alınır (font-family/font-weight/letter-spacing burada AYARLANMAZ). */
(function(){
  "use strict";
  var R=document.documentElement;
  var P='html:root:root:root:root:root:root:root:root[data-yeni="b"] #yana';
  var SH='0 1px 2px rgba(29,28,26,.04),0 10px 28px -14px rgba(29,28,26,.16)';
  var CSS=[
  P+'{--y-bg:#eeece8;--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#8b867e;--y-line:#e7e3dc;--y-soft:#f3f1ed;--y-blue:#2f5fd8;--y-org:#e8892b;--y-red:#d6452c;--y-green:#2e7a47;color:var(--y-ink);font-variant-numeric:tabular-nums;margin:4px 0 24px;display:block}',
  P+' *{box-sizing:border-box}',
  P+' button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-height:0;min-width:0;width:auto;height:auto;border-radius:0;text-transform:none;transform:none}',
  P+' button:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  P+' svg{display:block}',
  P+' .ya-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:18px}',
  P+' .s12{grid-column:span 12}'+P+' .s8{grid-column:span 8}'+P+' .s7{grid-column:span 7}'+P+' .s5{grid-column:span 5}'+P+' .s4{grid-column:span 4}',
  P+' .ya-card{background:var(--y-card);border:1px solid var(--y-line);border-radius:24px;padding:20px 22px;box-shadow:'+SH+';min-width:0;position:relative}',
  P+' .ya-ch{display:flex;align-items:center;gap:10px;margin-bottom:14px;min-width:0}',
  P+' .ya-ch .t{font-size:18px;white-space:nowrap}'+P+' .ya-ch .m{color:var(--y-mut);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+P+' .ya-ch .r{margin-left:auto;color:var(--y-mut);font-size:13.5px;white-space:nowrap;display:flex;gap:8px;align-items:center}',
  P+' .ya-link{color:var(--y-blue)!important;font-size:13.5px}'+P+' .ya-link:hover{text-decoration:underline}',
  P+' .ya-ico{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--tb,#f3f1ed);color:var(--tc,#1d1c1a)}',
  P+' .ya-ico svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
  P+' .ya-pill{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;padding:3px 9px;border-radius:999px;white-space:nowrap;background:var(--y-soft);color:var(--y-ink2)}',
  P+' .ya-pill.up{background:#e3efe6;color:var(--y-green)}'+P+' .ya-pill.dn{background:#fbe6e1;color:var(--y-red)}'+P+' .ya-pill.or{background:#fcecd9;color:#b8661a}',
  /* HERO */
  P+' .ya-hero{position:relative;overflow:hidden;border-radius:28px;padding:24px 26px 20px;color:#f4f2ee;background:#1d1c1a;box-shadow:0 18px 40px -22px rgba(29,28,26,.55);display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:26px}',
  P+' .ya-hero::before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(520px 260px at 92% -10%,rgba(232,137,43,.30),transparent 70%),radial-gradient(420px 260px at 0% 120%,rgba(47,95,216,.28),transparent 70%)}',
  P+' .ya-hero > *{position:relative}',
  P+' .ya-hg{color:#bdb8af;font-size:14px}'+P+' .ya-hg b{color:#fff;font-size:24px;display:block;margin-bottom:2px}',
  P+' .ya-hl{color:#a9a49b;font-size:13px;margin-top:18px;display:flex;align-items:center;gap:8px}',
  P+' .ya-hl i{width:8px;height:8px;border-radius:50%;background:var(--y-org);box-shadow:0 0 0 4px rgba(232,137,43,.18)}',
  P+' .ya-hv{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;margin:6px 0 4px}',
  P+' .ya-hv b{font-size:54px;line-height:1;color:#fff}'+P+' .ya-hv b small{font-size:24px;color:#a9a49b;margin-left:4px}',
  P+' .ya-hv .ya-pill{background:rgba(255,255,255,.1);color:#f4f2ee}'+P+' .ya-hv .ya-pill.up{background:rgba(70,190,120,.18);color:#8fe0ae}'+P+' .ya-hv .ya-pill.dn{background:rgba(232,90,60,.2);color:#ffb3a3}',
  P+' .ya-hq{color:#cfcac1;font-size:14px}',
  P+' .ya-hs{display:flex;gap:10px;margin-top:18px;flex-wrap:wrap}',
  P+' .ya-hs button{flex:1;min-width:120px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);border-radius:16px;padding:10px 12px;transition:background .2s}',
  P+' .ya-hs button:hover{background:rgba(255,255,255,.11)}',
  P+' .ya-hs small{display:block;color:#a9a49b;font-size:12px}'+P+' .ya-hs b{display:block;color:#fff;font-size:17px;margin-top:2px;white-space:nowrap}',
  P+' .ya-ringw{display:flex;align-items:center;gap:14px}',
  P+' .ya-ring{position:relative;width:86px;height:86px;flex:none}',
  P+' .ya-ring svg{width:100%;height:100%;transform:rotate(-90deg)}',
  P+' .ya-ring .v{position:absolute;inset:0;display:grid;place-items:center;font-size:19px;color:#fff}',
  P+' .ya-ringt small{display:block;color:#a9a49b;font-size:12.5px}'+P+' .ya-ringt b{color:#fff;font-size:15px}',
  P+' .ya-hc{display:flex;flex-direction:column;min-width:0}',
  P+' .ya-hch{display:flex;align-items:center;gap:10px;margin-bottom:8px}',
  P+' .ya-hch .t{color:#fff;font-size:15px}'+P+' .ya-hch .m{color:#a9a49b;font-size:13px}',
  P+' .ya-dnav{margin-left:auto;display:flex;align-items:center;gap:2px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);border-radius:13px;padding:3px}',
  P+' .ya-dnav button{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;color:#f4f2ee;font-size:17px}',
  P+' .ya-dnav button:hover:not(:disabled){background:rgba(255,255,255,.1)}'+P+' .ya-dnav button:disabled{opacity:.3;cursor:default}',
  P+' .ya-dnav span{padding:0 8px;white-space:nowrap;color:#fff;font-size:13.5px}',
  P+' .ya-chart{position:relative;flex:1;min-height:170px;margin-top:4px}',
  P+' .ya-chart svg{position:absolute;inset:0 0 22px 0;width:100%;height:calc(100% - 22px);overflow:visible}',
  P+' .ya-avgl{position:absolute;left:0;right:0;border-top:1.5px dashed rgba(255,255,255,.35);pointer-events:none}',
  P+' .ya-avgl span{position:absolute;right:0;top:-20px;font-size:11.5px;color:#cfcac1;background:rgba(29,28,26,.7);padding:1px 6px;border-radius:6px}',
  P+' .ya-dot{position:absolute;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:#fff;border:3px solid var(--y-org);box-shadow:0 0 0 6px rgba(232,137,43,.25);pointer-events:none}',
  P+' .ya-tip{position:absolute;transform:translate(-50%,-100%);margin-top:-14px;background:#fff;color:var(--y-ink);border-radius:10px;padding:4px 9px;font-size:12.5px;white-space:nowrap;pointer-events:none;box-shadow:0 6px 16px -6px rgba(0,0,0,.4)}',
  P+' .ya-tip.dn{transform:translate(-50%,0);margin-top:16px}',
  P+' .ya-cols{position:absolute;inset:0;display:flex}',
  P+' .ya-cols button{flex:1;height:100%;position:relative;border-radius:8px}',
  P+' .ya-cols button:hover{background:rgba(255,255,255,.05)}',
  P+' .ya-cols button span{position:absolute;bottom:0;left:0;right:0;text-align:center;font-size:11px;color:#8f8a81}',
  P+' .ya-cols button.on span{color:#fff}',
  /* KPI */
  P+' .ya-kpi{display:flex;flex-direction:column;gap:2px;width:100%;background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;padding:16px 18px;box-shadow:'+SH+';transition:transform .18s,box-shadow .18s;min-width:0;overflow:hidden;position:relative}',
  P+' .ya-kpi:hover{transform:translateY(-2px);box-shadow:0 2px 4px rgba(29,28,26,.05),0 16px 32px -16px rgba(29,28,26,.22)}',
  P+' .ya-kpi .top{display:flex;align-items:center;gap:10px;margin-bottom:8px}',
  P+' .ya-kpi .l{color:var(--y-mut);font-size:13.5px}',
  P+' .ya-kpi .v{font-size:30px;line-height:1.1;white-space:nowrap}',
  P+' .ya-kpi .s{color:var(--y-mut);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ya-kpi.late .v{color:var(--y-red)}',
  P+' .ya-kpi .mb{position:absolute;right:16px;bottom:16px;display:flex;align-items:flex-end;gap:3px;height:34px}',
  P+' .ya-kpi .mb i{width:7px;border-radius:3px;background:#d9e8dd;height:var(--h)}'+P+' .ya-kpi .mb i.on{background:var(--y-green)}',
  P+' .ya-kpi .mr{position:absolute;right:16px;bottom:14px;width:40px;height:40px}'+P+' .ya-kpi .mr svg{width:100%;height:100%;transform:rotate(-90deg)}',
  P+' .ya-kpi .lp{position:absolute;right:16px;bottom:18px;width:10px;height:10px;border-radius:50%;background:var(--y-red)}',
  /* bölüm kutuları */
  P+' .ya-secs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}',
  P+' .ya-sec{display:flex;flex-direction:column;width:100%;border-radius:22px;padding:16px 16px 14px;border:1px solid var(--bd);background:linear-gradient(165deg,var(--tb) 0%,#fbfaf8 62%);box-shadow:'+SH+';transition:transform .18s,box-shadow .18s;min-width:0}',
  P+' .ya-sec:hover{transform:translateY(-2px);box-shadow:0 2px 4px rgba(29,28,26,.05),0 16px 30px -16px var(--sh)}',
  P+' .ya-sec .hd{display:flex;align-items:center;gap:10px;min-width:0}',
  P+' .ya-sec .nm{font-size:14px;color:var(--y-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}',
  P+' .ya-sec .rv{font-size:26px;line-height:1.1;margin-top:12px;white-space:nowrap}'+P+' .ya-sec .rv small{font-size:15px;color:var(--y-mut);margin-left:3px}',
  P+' .ya-sec .qt{color:var(--y-mut);font-size:13px}',
  P+' .ya-sec.off .rv{color:var(--y-mut);font-size:18px;margin-top:16px}',
  P+' .ya-spark{display:flex;align-items:flex-end;gap:4px;height:44px;margin:12px 0 8px}',
  P+' .ya-spark i{flex:1;border-radius:4px;background:var(--tl);height:max(3px,var(--h));transform-origin:bottom}',
  P+' .ya-spark i.on{background:var(--c)}',
  P+' .ya-sec .ft{display:flex;justify-content:space-between;gap:8px;color:var(--y-mut);font-size:12px;white-space:nowrap}',
  P+' .ya-sec.all{background:#1d1c1a;border-color:#1d1c1a;color:#f4f2ee;justify-content:space-between;--bd:#1d1c1a}',
  P+' .ya-sec.all .nm{color:#bdb8af}'+P+' .ya-sec.all .rv small,'+P+' .ya-sec.all .qt{color:#a9a49b}',
  P+' .ya-stk{display:flex;height:10px;border-radius:6px;overflow:hidden;margin:14px 0 10px;gap:2px}',
  P+' .ya-stk i{background:var(--c);width:var(--w)}',
  P+' .ya-sec.all .go{display:flex;justify-content:space-between;color:#cfcac1;font-size:13px}',
  /* haftalık grafik */
  P+' .ya-wk{display:flex;align-items:stretch;gap:14px;height:210px;padding-top:22px}',
  P+' .ya-wkc{flex:1;display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;border-radius:14px;padding:0 4px 4px}',
  P+' .ya-wkc:hover{background:var(--y-soft)}',
  P+' .ya-wkc.on{background:#f1ede6}',
  P+' .ya-wkb{flex:1;width:100%;max-width:64px;display:flex;flex-direction:column;justify-content:flex-end;position:relative}',
  P+' .ya-wkb .st{display:flex;flex-direction:column-reverse;height:var(--h);border-radius:10px;overflow:hidden;transform-origin:bottom;gap:2px}',
  P+' .ya-wkb .st i{background:var(--c);flex:var(--f) 1 0;min-height:2px}',
  P+' .ya-wkb .tv{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(var(--h) + 6px);font-size:12px;color:var(--y-ink2);white-space:nowrap}',
  P+' .ya-wkb .em{height:4px;border-radius:3px;background:var(--y-line)}',
  P+' .ya-wkc .d{font-size:12.5px;color:var(--y-mut)}'+P+' .ya-wkc.on .d{color:var(--y-ink)}',
  P+' .ya-lg{display:flex;flex-wrap:wrap;gap:6px 8px;margin-top:14px}',
  P+' .ya-lg button{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding:5px 10px;border-radius:999px;background:var(--y-soft);color:var(--y-ink2);white-space:nowrap}',
  P+' .ya-lg button:hover{background:#ebe7e0}'+P+' .ya-lg i{width:8px;height:8px;border-radius:50%;background:var(--c)}',
  /* donut */
  P+' .ya-dn{display:flex;align-items:center;gap:20px}',
  P+' .ya-dnc{position:relative;width:168px;height:168px;flex:none}',
  P+' .ya-dnc svg{width:100%;height:100%;transform:rotate(-90deg)}',
  P+' .ya-dnc .c{position:absolute;inset:0;display:grid;place-content:center;text-align:center}',
  P+' .ya-dnc .c b{font-size:32px;line-height:1}'+P+' .ya-dnc .c small{color:var(--y-mut);font-size:12.5px}',
  P+' .ya-dnl{flex:1;display:flex;flex-direction:column;min-width:0}',
  P+' .ya-dnl button{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--y-line);width:100%}',
  P+' .ya-dnl button:first-child{border-top:0}',
  P+' .ya-dnl button:hover span{color:var(--y-blue)}',
  P+' .ya-dnl i{width:10px;height:10px;border-radius:4px;background:var(--c);flex:none}',
  P+' .ya-dnl span{flex:1;font-size:13.5px;color:var(--y-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+P+' .ya-dnl b{font-size:16px}',
  P+' .ya-ship{margin-top:14px;padding-top:14px;border-top:1px solid var(--y-line);display:flex;align-items:flex-end;gap:14px;width:100%}',
  P+' .ya-ship .tx small{display:block;color:var(--y-mut);font-size:12.5px}'+P+' .ya-ship .tx b{font-size:18px;white-space:nowrap}',
  P+' .ya-ship .bars{flex:1;display:flex;align-items:flex-end;gap:6px;height:48px}',
  P+' .ya-ship .bars span{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end}',
  P+' .ya-ship .bars i{width:100%;max-width:26px;border-radius:5px;background:#d9e8dd;height:max(3px,var(--h));transform-origin:bottom}',
  P+' .ya-ship .bars span.on i{background:var(--y-green)}',
  P+' .ya-ship .bars em{font-style:normal;font-size:10.5px;color:var(--y-mut)}',
  /* termine dikkat */
  P+' .ya-lt{display:grid;width:100%;grid-template-columns:48px minmax(0,1fr) auto;gap:4px 14px;padding:11px 8px;margin:0 -8px;border-radius:14px;align-items:center;transition:background .15s}',
  P+' .ya-lt:hover{background:var(--y-soft)}',
  P+' .ya-lt + .ya-lt{border-top:1px solid var(--y-line)}',
  P+' .ya-th{grid-row:span 2;width:48px;height:48px;border-radius:14px;overflow:hidden;display:grid;place-items:center;background:var(--tb);color:var(--c);font-size:19px}',
  P+' .ya-th img{width:100%;height:100%;object-fit:cover}',
  P+' .ya-lt .mu{display:flex;align-items:baseline;gap:8px;min-width:0}',
  P+' .ya-lt .mu b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+P+' .ya-lt .mu span{color:var(--y-mut);font-size:12.5px;white-space:nowrap}',
  P+' .ya-lt .rt{grid-column:2;display:flex;gap:3px;align-items:center;min-width:0}',
  P+' .ya-lt .rt i{flex:1;height:7px;border-radius:4px;background:var(--tl);position:relative;overflow:hidden}',
  P+' .ya-lt .rt i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--w);background:var(--c);border-radius:4px}',
  P+' .ya-lt .rt em{font-style:normal;font-size:12px;color:var(--y-mut);margin-left:6px;white-space:nowrap}',
  P+' .ya-lt .rs{grid-row:1 / span 2;grid-column:3;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:6px}',
  P+' .ya-lt .rs b{white-space:nowrap}',
  P+' .ya-g{font-size:12.5px;padding:3px 9px;border-radius:999px;background:#fbe6e1;color:var(--y-red);white-space:nowrap}',
  P+' .ya-g.soon{background:#fcecd9;color:#b8661a}'+P+' .ya-g.today{background:#e6ecfb;color:var(--y-blue)}',
  P+' .ya-empty{color:var(--y-mut);padding:14px 0}',
  /* akış */
  P+' .ya-fd{display:flex;flex-direction:column}',
  P+' .ya-fdh{font-size:12.5px;color:var(--y-mut);margin:10px 0 4px;display:flex;align-items:center;gap:8px}',
  P+' .ya-fdh::after{content:"";flex:1;height:1px;background:var(--y-line)}',
  P+' .ya-fdh:first-child{margin-top:0}',
  P+' .ya-fi{display:grid;width:100%;grid-template-columns:30px minmax(0,1fr) auto;gap:2px 12px;padding:8px 6px;margin:0 -6px;border-radius:12px;align-items:center}',
  P+' .ya-fi:hover{background:var(--y-soft)}',
  P+' .ya-fi .ic{grid-row:span 2;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:var(--tb);color:var(--c)}',
  P+' .ya-fi .ic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}',
  P+' .ya-fi .a{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px}',
  P+' .ya-fi .b{color:var(--y-mut);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ya-fi .q{grid-row:span 2;text-align:right;white-space:nowrap;font-size:14px}',
  P+' .ya-fi .q small{display:block;color:var(--y-mut);font-size:11.5px}',
  /* makineler */
  P+' .ya-mstat{display:flex;gap:8px;flex-wrap:wrap}',
  P+' .ya-mstat span{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding:4px 10px;border-radius:999px;background:var(--y-soft);color:var(--y-ink2)}',
  P+' .ya-mstat i{width:9px;height:9px;border-radius:3px;background:var(--c)}',
  P+' .ya-fl{display:flex;flex-wrap:wrap;gap:14px 22px;margin-top:6px}',
  P+' .ya-flg .gh{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--y-ink2);margin-bottom:8px;white-space:nowrap}',
  P+' .ya-flg .gh i{width:8px;height:8px;border-radius:50%;background:var(--c)}'+P+' .ya-flg .gh em{font-style:normal;color:var(--y-mut)}',
  P+' .ya-flg .sq{display:flex;flex-wrap:wrap;gap:6px}',
  P+' .ya-m{width:50px;display:flex;flex-direction:column;align-items:center;gap:4px}',
  P+' .ya-m .b{width:48px;height:48px;border-radius:13px;display:grid;place-items:center;font-size:13px;background:var(--c);color:#fff;transition:transform .15s;position:relative}',
  P+' .ya-m:hover .b{transform:translateY(-2px) scale(1.05)}',
  P+' .ya-m.idle .b{background:#ece9e3;color:var(--y-ink2);box-shadow:inset 0 0 0 1.5px var(--tl)}',
  P+' .ya-m.bad .b{background:var(--y-red);color:#fff}',
  P+' .ya-m.bad .b::after{content:"";position:absolute;inset:-3px;border-radius:15px;border:2px solid rgba(214,69,44,.35)}',
  P+' .ya-m .n{font-size:10.5px;color:var(--y-mut);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}',
  /* iş günü + planlar */
  P+' .ya-row{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}',
  P+' .ya-row b{font-size:24px}'+P+' .ya-row span{color:var(--y-mut);font-size:13.5px}',
  P+' .ya-s23{display:grid;gap:3px;margin-bottom:14px}',
  P+' .ya-s23 i{height:10px;border-radius:3px;background:var(--y-soft)}',
  P+' .ya-s23 i.f{background:var(--y-ink)}'+P+' .ya-s23 i.t{background:var(--y-org)}',
  P+' .ya-mesai{margin-top:4px;display:flex;width:100%;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:14px;background:var(--y-soft);color:var(--y-mut);font-size:13.5px}',
  P+' .ya-mesai b{color:var(--y-ink);font-size:16px}'+P+' .ya-mesai:hover{background:#ebe7e0}',
  P+' .ya-pst{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}',
  P+' .ya-pe{display:flex;width:100%;align-items:center;gap:14px;border:1.5px dashed #d6d1c8;border-radius:20px;padding:15px 16px;transition:background .2s}',
  P+' .ya-pe:hover{background:rgba(255,255,255,.5)}',
  P+' .ya-pe.has{border-style:solid;background:var(--y-card);border-color:var(--y-line);box-shadow:'+SH+'}',
  P+' .ya-pe .ic{width:40px;height:40px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);display:grid;place-items:center;flex:none}',
  P+' .ya-pe .ic svg{width:18px;height:18px;fill:none;stroke:var(--y-ink);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
  P+' .ya-pe .tx{min-width:0;flex:1}'+P+' .ya-pe .m{color:var(--y-mut);font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ya-pe .b2{margin-left:auto;border:1px solid var(--y-line);background:var(--y-card);border-radius:12px;padding:8px 12px;white-space:nowrap;font-size:13.5px}',
  P+' .ya-pr{position:relative;width:44px;height:44px;flex:none}'+P+' .ya-pr svg{width:100%;height:100%;transform:rotate(-90deg)}'+P+' .ya-pr span{position:absolute;inset:0;display:grid;place-items:center;font-size:11.5px}',
  /* tek seferlik giriş animasyonu */
  P+'.ya-anim .ya-spark i,'+P+'.ya-anim .ya-wkb .st,'+P+'.ya-anim .ya-ship .bars i{animation:yaUp .9s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--dl,0ms)}',
  P+'.ya-anim .ya-arc{animation:yaArc 1.1s cubic-bezier(.2,.7,.2,1) both}',
  P+'.ya-anim .ya-area{animation:yaFade 1s ease both}',
  P+'.ya-anim .ya-sec,'+P+'.ya-anim .ya-kpi{animation:yaIn .55s ease both;animation-delay:var(--dl,0ms)}',
  P+' .ya-m.bad .b::after{animation:yaPulse 2s infinite}',
  '@keyframes yaUp{from{transform:scaleY(0)}to{transform:scaleY(1)}}',
  '@keyframes yaArc{from{stroke-dashoffset:var(--L)}}',
  '@keyframes yaFade{from{opacity:0}to{opacity:1}}',
  '@keyframes yaIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
  '@keyframes yaPulse{0%{opacity:1;transform:scale(1)}70%{opacity:0;transform:scale(1.25)}100%{opacity:0}}',
  /* eski ana sayfa blokları kb'de gizlenir */
  ['#dash','#cz','#divbar','.homehead > .eyebrow','.homehead > #homeh1','.homehead > #homep'].map(function(x){return 'html:root:root:root:root:root:root:root:root[data-yeni="b"] #home.ya-on > '+x}).join(',')+'{display:none!important}',
  '@media (prefers-reduced-motion:reduce){'+P+' *,'+P+' *::after{animation:none!important;transition:none!important}}',
  '@media (max-width:1180px){'+P+' .s7,'+P+' .s5,'+P+' .s8,'+P+' .s4{grid-column:span 12}'+P+' .ya-hero{grid-template-columns:1fr}}',
  '@media (max-width:760px){'+
    P+' .ya-grid{gap:14px}'+P+' .ya-card{padding:16px;border-radius:22px}'+
    P+' .ya-hero{padding:18px 16px 14px;border-radius:24px;gap:16px}'+P+' .ya-hg b{font-size:20px}'+P+' .ya-hv b{font-size:40px}'+P+' .ya-hv b small{font-size:19px}'+
    P+' .ya-hs{gap:8px}'+P+' .ya-hs button{min-width:0;padding:9px 10px}'+P+' .ya-hs b{font-size:15px}'+
    P+' .ya-chart{min-height:150px}'+P+' .ya-ring{width:72px;height:72px}'+P+' .ya-ring .v{font-size:16px}'+
    P+' .ya-hch{flex-wrap:wrap}'+P+' .ya-hch .m{display:none}'+
    P+' .ya-kpis{grid-template-columns:1fr 1fr!important;gap:10px!important}'+P+' .ya-kpi{padding:14px;border-radius:20px}'+P+' .ya-kpi .v{font-size:22px}'+P+' .ya-kpi .l{font-size:12.5px}'+P+' .ya-kpi .top .ya-ico{width:32px;height:32px;border-radius:10px}'+P+' .ya-kpi .mb,'+P+' .ya-kpi .mr{display:none}'+
    P+' .ya-secs{grid-template-columns:1fr 1fr;gap:10px}'+P+' .ya-sec{padding:13px 12px 12px;border-radius:20px}'+P+' .ya-sec .ya-ico{width:32px;height:32px;border-radius:10px}'+P+' .ya-sec .ya-ico svg{width:17px;height:17px}'+P+' .ya-sec .rv{font-size:20px}'+P+' .ya-sec .nm{font-size:13px}'+P+' .ya-sec .hd .ya-pill{display:none}'+P+' .ya-spark{height:34px;gap:3px}'+P+' .ya-sec .ft span+span{display:none}'+
    P+' .ya-wk{gap:6px;height:180px}'+P+' .ya-wkb .tv{font-size:10.5px}'+
    P+' .ya-dn{gap:14px}'+P+' .ya-dnc{width:128px;height:128px}'+P+' .ya-dnc .c b{font-size:24px}'+
    P+' .ya-lt{grid-template-columns:42px minmax(0,1fr) auto;gap:4px 10px}'+P+' .ya-th{width:42px;height:42px;border-radius:12px}'+P+' .ya-lt .mu span{display:none}'+
    P+' .ya-m{width:44px}'+P+' .ya-m .b{width:42px;height:42px;border-radius:12px}'+P+' .ya-m .n{font-size:9.5px}'+P+' .ya-flg .sq{gap:6px 5px}'+
    P+' .ya-hs{display:grid;grid-template-columns:1fr 1fr}'+P+' .ya-hs .ya-ringw{grid-column:1 / -1}'+
    P+' .ya-ch{flex-wrap:wrap}'+P+' .ya-ch .m{display:none}'+P+' .ya-ch .r{flex-wrap:wrap;justify-content:flex-end}'+P+' #ya-mcc .ya-ch .r{margin-left:0;width:100%;justify-content:space-between}'+
    P+' .ya-sec.off .qt{display:none}'+P+' .ya-pst{grid-template-columns:1fr;gap:10px}'+P+' .ya-fl{gap:12px 16px}'+
  '}'
  ].join("\n");

  var ICO={
    cal:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4"/>',
    week:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M7 12.5h10M7 16h6"/>',
    month:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    truck:'<path d="M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    late:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ship:'<path d="M3 6.5h11v9H3zM14 9.5h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    done:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.6-4.8"/>',
    arrow:'<path d="M7 17 17 7M8 7h9v9"/>'
  };

  var st={di:null}, last="", busyAsk={}, root=null, firstAnim=true;
  function U(){return window.UDY}
  function on(){return R.getAttribute("data-yeni")==="b"}
  function E(t){return U().fn.esc(t==null?"":t)}
  function TL(v){return U().fn.money(Math.round(v||0))+" ₺"}
  function N(v){return U().fn.fmt(Math.round(v||0))}
  function MN(v){return U().fn.dashMoney(v)}
  function SHORT(v){v=Math.round(v||0); return v>=1e6?(Math.round(v/1e5)/10).toLocaleString("tr-TR")+" Mn":v>=1e3?Math.round(v/1e3).toLocaleString("tr-TR")+" B":String(v)}
  function pad(n){return (n<10?"0":"")+n}
  function mkOf(iso){return iso.slice(0,7)}
  function monLast(mk){return mk+"-"+pad(new Date(+mk.slice(0,4),+mk.slice(5,7),0).getDate())}
  function dObj(iso){var p=iso.split("-").map(Number); return new Date(p[0],p[1]-1,p[2])}
  function dayLbl(iso){var d=dObj(iso); return d.getDate()+" "+U().fn.AY[d.getMonth()]+" "+d.toLocaleDateString("tr-TR",{weekday:"long"})}
  function shortDay(iso){var d=dObj(iso); return d.getDate()+" "+U().fn.AY[d.getMonth()].slice(0,3)+" "+d.toLocaleDateString("tr-TR",{weekday:"short"})}
  function hexA(h,a){h=String(h||"#888").replace("#",""); if(h.length===3)h=h.replace(/./g,"$&$&"); var n=parseInt(h,16); return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")"}
  function tint(c){return "--c:"+c+";--tb:"+hexA(c,.13)+";--tl:"+hexA(c,.18)+";--bd:"+hexA(c,.22)+";--sh:"+hexA(c,.35)+";--tc:"+c}
  function ini(n){var p=String(n||"").trim().split(/\s+/); return ((p[0]||"").charAt(0)+(p[1]||"").charAt(0)).toLocaleUpperCase("tr-TR")||"?"}
  function svgI(inner,cls){return '<svg viewBox="0 0 24 24" aria-hidden="true"'+(cls?' class="'+cls+'"':'')+'>'+inner+'</svg>'}
  function secIco(id){return svgI(U().fn.icon(id)||'<circle cx="12" cy="12" r="7"/>')}
  function arc(r,pc,col,track,w){
    var L=2*Math.PI*r, o=L*(1-Math.max(0,Math.min(1,pc)));
    return '<circle cx="50" cy="50" r="'+r+'" style="fill:none;stroke:'+track+';stroke-width:'+w+'px"/>'+
      '<circle class="ya-arc" cx="50" cy="50" r="'+r+'" style="fill:none;stroke:'+col+';stroke-width:'+w+'px;stroke-linecap:round;stroke-dasharray:'+L.toFixed(2)+';stroke-dashoffset:'+o.toFixed(2)+'px;--L:'+L.toFixed(2)+'px"/>';
  }
  function ask(mks){
    var u=[]; mks.forEach(function(m){if(u.indexOf(m)<0&&!busyAsk[m]){busyAsk[m]=1; u.push(m)}});
    if(u.length)try{U().act.loadDash(u)}catch(e){}
  }
  function dayVal(id,iso,miss){var m=U().dayTotals[id+"|"+mkOf(iso)]; if(!m){miss.push(mkOf(iso)); return {a:0,r:0}} return m[iso]||{a:0,r:0}}
  function monthSum(id,mk,miss){var m=U().dayTotals[id+"|"+mk], a=0, r=0; if(!m){miss.push(mk); return {a:0,r:0}} Object.keys(m).forEach(function(k){a+=m[k].a; r+=m[k].r}); return {a:a,r:r}}
  function workdays(a,b){var F=U().fn, out=[]; for(var d=a,g=0;d<=b&&g<60;d=F.isoAdd(d,1),g++){var w=dObj(d).getDay(); if(w!==0&&w!==6)out.push(d)} return out}
  function lastWorkdays(end,n){var F=U().fn, out=[], d=end, g=0; while(out.length<n&&g<30){var w=dObj(d).getDay(); if(w!==0&&w!==6)out.unshift(d); d=F.isoAdd(d,-1); g++} return out}

  /* siparişler */
  function orderInfo(o){
    var u=U(), F=u.fn, S=u.stages, segs=[], need=0, done=0, wait="";
    for(var i=0;i<S.length;i++){
      if(!(o.st||[])[i])continue;
      var nd=F.need(o,S[i].sec), dn=0; try{dn=F.doneOf(o.id,S[i].sec).q}catch(e){}
      var sc=F.secById(S[i].sec)||{h1:"#8b867e",name:S[i].name};
      segs.push({s:sc,st:S[i],pc:nd?Math.min(1,dn/nd):0}); need+=nd; done+=Math.min(dn,nd);
      if(!wait&&dn<nd){var nm=(S[i].short||S[i].name||"").toLocaleLowerCase("tr-TR"); wait=dn>0?nm+" %"+Math.round(dn/nd*100):nm+" bekliyor"}
    }
    return {segs:segs,pc:need?done/need:0,need:need,done:done,wait:wait};
  }
  function thumbOf(o){
    if(o.th)return o.th;
    try{var p=(U().products||[]).filter(function(x){return x&&x.code&&x.code===o.code&&x.th})[0]; if(p)return p.th}catch(e){}
    return "";
  }
  function compute(){
    var u=U(), F=u.fn, mk=F.monthKeyNow(), ls=u.loadState, pend=!(ls.homeOk||ls.full);
    var K={open:0,openAmt:0,late:0,lateAmt:0,week:0,shipQ:0,shipA:0,comp:0,cAmt:0,cQty:0,list:[],need:0,done:0,byM:{}};
    u.orders.forEach(function(o){
      var c=false; try{c=F.isComplete(o)}catch(e){}
      if(!c&&!o.shipped&&!o.hold&&!o.stk){
        var amt=F.orderTotal(o), n=F.daysTo(o.dd), inf=orderInfo(o); K.open++; K.openAmt+=amt; K.need+=inf.need; K.done+=inf.done;
        if(n!==null&&n<0){K.late++; K.lateAmt+=amt} else if(n!==null&&n<=7)K.week++;
        if(n!==null&&n<=7)K.list.push({o:o,n:n,amt:amt,inf:inf});
      }else if(c){var cd=F.completionDateOf(o); if(cd&&cd.slice(0,7)===mk){K.comp++; K.cAmt+=F.orderTotal(o); K.cQty+=F.effQty(o)}}
      F.shLots(o).forEach(function(l){var sk=(l.d||"").slice(0,7); if(!sk)return; var v=(+l.q||0)*(+o.up||0); K.byM[sk]=(K.byM[sk]||0)+v; if(sk===mk){K.shipQ+=(+l.q||0); K.shipA+=v}});
    });
    K.list.sort(function(a,b){return a.n-b.n});
    K.pend=pend; return K;
  }
  /* son hareketler: üretim girişleri (sipariş bazlı), sevkler, tamamlananlar */
  function feed(maxN){
    var u=U(), F=u.fn, pm=u.progress||{}, ob={}, days={}, today=u.today;
    u.orders.forEach(function(o){ob[o.id]=o});
    var lim=F.isoAdd(today,-10);
    Object.keys(pm).forEach(function(k){
      var sid=k.split("|")[0], sc=F.secById(sid); if(!sc)return; var m=pm[k]||{};
      Object.keys(m).forEach(function(oid){var o=ob[oid]; if(!o)return; (m[oid].e||[]).forEach(function(e){if(!e.d||e.d<lim||e.d>today)return;
        (days[e.d]=days[e.d]||[]).push({k:"p",o:o,s:sc,q:e.q,m:e.m||""})})});
    });
    u.orders.forEach(function(o){
      F.shLots(o).forEach(function(l){if(l.d&&l.d>=lim&&l.d<=today)(days[l.d]=days[l.d]||[]).push({k:"s",o:o,q:+l.q||0})});
      try{if(F.isComplete(o)){var cd=F.completionDateOf(o); if(cd&&cd>=lim&&cd<=today)(days[cd]=days[cd]||[]).push({k:"c",o:o,q:F.effQty(o)})}}catch(e){}
    });
    var out=[], n=0;
    Object.keys(days).sort().reverse().forEach(function(d){
      if(n>=maxN)return; var it=days[d].sort(function(a,b){return (a.k===b.k?0:a.k==="c"?-1:b.k==="c"?1:a.k==="s"?-1:1)||(b.q-a.q)});
      it=it.slice(0,maxN-n); n+=it.length; out.push({d:d,it:it});
    });
    return out;
  }

  function render(){
    var u=U(); if(!u)return;
    var home=document.getElementById("home"); if(!home)return;
    var show=on()&&u.homeView==="main"&&!home.hidden;
    if(!show){if(root){root.hidden=true} home.classList.remove("ya-on"); return}
    if(!root||!root.isConnected){
      root=document.getElementById("yana");
      if(!root){root=document.createElement("div"); root.id="yana"; root.className="nocap"; root.setAttribute("aria-label","Ana sayfa özeti"); root.addEventListener("click",click)}
      var hh=home.querySelector(".homehead"); if(hh)home.insertBefore(root,hh.nextSibling); else home.insertBefore(root,home.firstChild);
    }
    root.hidden=false; home.classList.add("ya-on");
    var F=u.fn, AY=F.AY, today=u.today, nowMk=F.monthKeyNow(), miss=[], secs=u.sections;
    var yIso=F.isoAdd(today,-1), di=st.di||F.pickDay(); if(di>today)di=today;
    var dMk=mkOf(di), dMon=AY[+dMk.slice(5,7)-1], curMon=AY[+nowMk.slice(5,7)-1];
    /* ayın günleri (seçili günün ayı) */
    var mFirst=dMk+"-01", mLast=monLast(dMk), mEnd=today<mLast?today:mLast, wds=workdays(mFirst,mEnd), wdTot=workdays(mFirst,mLast).length;
    if(wds.indexOf(di)<0&&di>=mFirst&&di<=mEnd){wds.push(di); wds.sort()}
    var series=wds.map(function(d){var r=0,a=0; secs.forEach(function(x){var v=dayVal(x.id,d,miss); r+=v.r; a+=v.a}); return {d:d,r:r,a:a}});
    var mTot=0, mQty=0; secs.forEach(function(x){var s=monthSum(x.id,dMk,miss); mTot+=s.r; mQty+=s.a});
    var wdEl=Math.max(1,workdays(mFirst,mEnd).length), mAvg=mTot/wdEl;
    var cur={r:0,a:0}; secs.forEach(function(x){var v=dayVal(x.id,di,miss); cur.r+=v.r; cur.a+=v.a});
    var loading=miss.length>0;
    var K=compute(), pend=K.pend, needPc=K.need?K.done/K.need:0;
    /* HERO */
    var dl=mAvg>0?(cur.r-mAvg)/mAvg:null;
    var pillH=dl===null?'':'<span class="ya-pill '+(dl>=0?'up':'dn')+'">'+(dl>=0?'▲ ':'▼ ')+(cur.r>=mAvg*2?(cur.r/mAvg).toLocaleString("tr-TR",{maximumFractionDigits:1})+'× ort.':Math.abs(Math.round(dl*100))+'% '+(dl>=0?'ortalama üstü':'ortalama altı'))+'</span>';
    var navDis=di>=yIso&&di>=today;
    var mx=Math.max.apply(null,series.map(function(s){return s.r}).concat([mAvg,1]))*1.18, n=series.length;
    var X=function(i){return n<2?50:(i/(n-1))*100}, Y=function(v){return 100-v/mx*100};
    var pts=series.map(function(s,i){return [X(i),Y(s.r)]}), line="", area="";
    if(pts.length){
      line="M"+pts[0][0].toFixed(2)+","+pts[0][1].toFixed(2);
      for(var i=1;i<pts.length;i++){var a=pts[i-1], b=pts[i], cx=((a[0]+b[0])/2).toFixed(2); line+=" C"+cx+","+a[1].toFixed(2)+" "+cx+","+b[1].toFixed(2)+" "+b[0].toFixed(2)+","+b[1].toFixed(2)}
      area=line+" L"+pts[pts.length-1][0].toFixed(2)+",100 L"+pts[0][0].toFixed(2)+",100 Z";
    }
    var si=wds.indexOf(di), dot=si>-1?'<span class="ya-dot" style="left:'+X(si).toFixed(2)+'%;top:calc('+Y(series[si].r).toFixed(2)+'% * (100% - 22px) / 100%)"></span>':'';
    // nokta/ipucu yüksekliği grafiğin (alt 22px etiket hariç) iç alanına göre
    if(si>-1){var ty='calc((100% - 22px) * '+(Y(series[si].r)/100).toFixed(4)+')'; dot='<span class="ya-dot" style="left:'+X(si).toFixed(2)+'%;top:'+ty+'"></span><span class="ya-tip'+(Y(series[si].r)<30?' dn':'')+'" style="left:'+Math.min(90,Math.max(10,X(si))).toFixed(2)+'%;top:'+ty+'">'+E(TL(series[si].r))+'</span>'}
    var avgTop='calc((100% - 22px) * '+(Y(mAvg)/100).toFixed(4)+')';
    var cols=series.map(function(s){var dd=+s.d.slice(8,10); return '<button type="button" data-ya-day="'+s.d+'" class="'+(s.d===di?'on':'')+'" aria-label="'+E(dayLbl(s.d))+'"><span>'+(n>16&&dd%2&&s.d!==di?'':dd)+'</span></button>'}).join("");
    var chart='<div class="ya-chart">'+
      '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="yaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8892b" stop-opacity=".45"/><stop offset="1" stop-color="#e8892b" stop-opacity="0"/></linearGradient></defs>'+
      (area?'<path class="ya-area" d="'+area+'" fill="url(#yaG)"/><path d="'+line+'" fill="none" stroke="#f3a65a" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>':'')+'</svg>'+
      (mAvg>0?'<div class="ya-avgl" style="top:'+avgTop+'"><span>ort. '+E(SHORT(mAvg))+' ₺</span></div>':'')+
      '<div class="ya-cols">'+cols+'</div>'+dot+'</div>';
    var greet=F.greet(), nm=""; try{nm=((u.user&&u.user.name)||"").trim().split(/\s+/)[0]}catch(e){}
    var dv=(u.div&&u.div.info&&u.div.info.name)||"";
    var hero='<section class="ya-hero s12">'+
      '<div><div class="ya-hg"><b>'+E(greet+(nm?", "+nm:""))+'</b>'+E((dv?dv+" bölümü · ":"")+curMon+" ayının "+workdays(nowMk+"-01",today<monLast(nowMk)?today:monLast(nowMk)).length+". iş günü")+'</div>'+
        '<div class="ya-hl"><i></i>'+E((di===today?"Bugünün":di===yIso?"Dünün":dayLbl(di)+" ·")+" üretim cirosu")+'</div>'+
        '<div class="ya-hv"><b>'+(loading&&!cur.r?'…':N(cur.r))+'<small>₺</small></b>'+(loading?'':pillH)+'</div>'+
        '<div class="ya-hq">'+N(cur.a)+' adet üretildi'+(mAvg>0?' · '+E(dMon)+' günlük ortalaması '+TL(mAvg):'')+'</div>'+
        '<div class="ya-hs">'+
          '<button type="button" data-ya-go="prod"><small>'+E(dMon)+' toplam ciro</small><b>'+MN(mTot)+'</b></button>'+
          '<button type="button" data-ya-go="prod"><small>'+E(dMon)+' üretim</small><b>'+N(mQty)+' adet</b></button>'+
          '<button type="button" data-ya-go="orders|open" class="ya-ringw" style="flex:1.3"><span class="ya-ring" style="width:52px;height:52px"><svg viewBox="0 0 100 100">'+arc(40,needPc,"#e8892b","rgba(255,255,255,.12)",14)+'</svg><span class="v" style="font-size:12.5px">%'+Math.round(needPc*100)+'</span></span><span class="ya-ringt"><small>Açık siparişler</small><b>üretimde</b></span></button>'+
        '</div></div>'+
      '<div class="ya-hc"><div class="ya-hch"><span class="t">'+E(dMon)+' · günlük ciro</span><span class="m">bir güne dokun</span>'+
        '<div class="ya-dnav"><button type="button" data-ya-step="-1" aria-label="Önceki gün">‹</button><span>'+E(shortDay(di))+'</span><button type="button" data-ya-step="1" aria-label="Sonraki gün"'+(navDis?' disabled':'')+'>›</button></div></div>'+chart+'</div>'+
    '</section>';
    /* KPI */
    var ms6=[]; for(var q=5;q>=0;q--){var dt=new Date(+nowMk.slice(0,4),+nowMk.slice(5,7)-1-q,1); ms6.push({k:dt.getFullYear()+"-"+pad(dt.getMonth()+1),l:AY[dt.getMonth()].slice(0,3)})}
    var m6=Math.max.apply(null,ms6.map(function(x){return K.byM[x.k]||0}).concat([1]));
    var tot2=K.open+K.comp, compPc=tot2?K.comp/tot2:0;
    var kpis='<div class="s12 ya-kpis" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px">'+
      '<button type="button" class="ya-kpi" data-ya-go="orders|open" style="--dl:0ms"><span class="top"><span class="ya-ico" style="'+tint("#2f5fd8")+'">'+svgI(F.icon("orders"))+'</span><span class="l">Açık sipariş tutarı</span></span><b class="v">'+(pend?'…':MN(K.openAmt))+'</b><span class="s">'+(pend?'hesaplanıyor':K.open+' açık sipariş')+'</span></button>'+
      '<button type="button" class="ya-kpi'+(K.late?' late':'')+'" data-ya-go="orders|late" style="--dl:60ms"><span class="top"><span class="ya-ico" style="'+tint("#d6452c")+'">'+svgI(ICO.late)+'</span><span class="l">Termini geçen</span></span><b class="v">'+(pend?'…':K.late+' sipariş')+'</b><span class="s">'+(pend?'hesaplanıyor':(K.late?TL(K.lateAmt)+' gecikmede':'gecikme yok'))+'</span>'+(K.late?'<i class="lp"></i>':'')+'</button>'+
      '<button type="button" class="ya-kpi" data-ya-go="orders|ship" style="--dl:120ms"><span class="top"><span class="ya-ico" style="'+tint("#2e7a47")+'">'+svgI(ICO.ship)+'</span><span class="l">'+E(curMon)+' gönderilen</span></span><b class="v">'+MN(K.shipA)+'</b><span class="s">'+N(K.shipQ)+' adet</span>'+
        '<span class="mb" aria-hidden="true">'+ms6.map(function(x){return '<i class="'+(x.k===nowMk?'on':'')+'" style="--h:'+Math.max(8,Math.round((K.byM[x.k]||0)/m6*100))+'%"></i>'}).join("")+'</span></button>'+
      '<button type="button" class="ya-kpi" data-ya-go="orders|done" style="--dl:180ms"><span class="top"><span class="ya-ico" style="'+tint("#1d1c1a")+'">'+svgI(ICO.done)+'</span><span class="l">'+E(curMon)+' tamamlanan</span></span><b class="v">'+(pend?'…':K.comp+' sipariş')+'</b><span class="s">'+(pend?'hesaplanıyor':MN(K.cAmt)+' · '+N(K.cQty)+' adet')+'</span>'+
        '<span class="mr" aria-hidden="true"><svg viewBox="0 0 100 100">'+arc(38,compPc,"#2e7a47","#e7e3dc",16)+'</svg></span></button>'+
    '</div>';
    /* bölüm kutuları */
    var last7=lastWorkdays(di,7), mxAll=1, secData=secs.map(function(x){
      var v=dayVal(x.id,di,miss), ms=monthSum(x.id,dMk,miss), dav=ms.r/wdEl, sp=last7.map(function(d){return dayVal(x.id,d,miss).r});
      return {s:x,r:v.r,a:v.a,dav:dav,sp:sp,ms:ms};
    });
    var tiles=secData.map(function(o,ix){
      var spm=Math.max.apply(null,o.sp.concat([1])), d=o.dav>0?(o.r-o.dav)/o.dav:null;
      var pill=d===null||!o.r?'':'<span class="ya-pill '+(d>=0?'up':'dn')+'">'+(d>=0?'+':'')+Math.round(d*100)+'%</span>';
      var bars='<div class="ya-spark" aria-hidden="true">'+o.sp.map(function(v,i){return '<i class="'+(i===o.sp.length-1?'on':'')+'" style="--h:'+Math.round(v/spm*100)+'%;--dl:'+(ix*50+i*35)+'ms"></i>'}).join("")+'</div>';
      return '<button type="button" class="ya-sec'+(o.r?'':' off')+'" data-ya-go="sec:'+o.s.id+'" style="'+tint(o.s.h1)+';--dl:'+(ix*45)+'ms">'+
        '<span class="hd"><span class="ya-ico">'+secIco(o.s.id)+'</span><span class="nm">'+E(o.s.name)+'</span>'+pill+'</span>'+
        (o.r?'<b class="rv">'+N(o.r)+'<small>₺</small></b><span class="qt">'+N(o.a)+' adet</span>':'<b class="rv">'+(loading?'…':'Kayıt yok')+'</b><span class="qt">bu gün giriş yapılmamış</span>')+
        bars+'<span class="ft"><span>son 7 iş günü</span><span>ort. '+E(SHORT(o.dav))+' ₺</span></span></button>';
    }).join("");
    var allTot=0; secData.forEach(function(o){allTot+=o.r});
    tiles+='<button type="button" class="ya-sec all" data-ya-go="prod" style="--dl:'+(secs.length*45)+'ms"><span><span class="hd"><span class="nm">Tüm bölümler · '+E(shortDay(di))+'</span></span><b class="rv" style="display:block">'+N(allTot)+'<small>₺</small></b><span class="qt">'+N(cur.a)+' adet · '+secData.filter(function(o){return o.r}).length+' / '+secs.length+' bölüm kayıtlı</span></span>'+
      '<span class="ya-stk">'+secData.filter(function(o){return o.r}).map(function(o){return '<i style="--c:'+o.s.h1+';--w:'+(o.r/Math.max(1,allTot)*100).toFixed(2)+'%"></i>'}).join("")+'</span><span class="go"><span>Kayıt girmek için bölüm seç</span><span>›</span></span></button>';
    var secsC='<section class="s12"><div class="ya-secs">'+tiles+'</div></section>';
    /* haftalık grafik */
    var wMon=F.isoWeekMonday(di), wDays=[0,1,2,3,4,5].map(function(i){return F.isoAdd(wMon,i)}), wTot=0, wSec={};
    var wcol=wDays.map(function(d){var parts=secs.map(function(x){var v=dayVal(x.id,d,miss).r; wSec[x.id]=(wSec[x.id]||0)+v; return {s:x,v:v}}), t=0; parts.forEach(function(p){t+=p.v}); wTot+=t; return {d:d,parts:parts,t:t}});
    var wmx=Math.max.apply(null,wcol.map(function(c){return c.t}).concat([1]));
    var wk='<div class="ya-wk">'+wcol.map(function(c,i){var h=Math.round(c.t/wmx*100), fut=c.d>today, dd=dObj(c.d);
      return '<button type="button" class="ya-wkc'+(c.d===di?' on':'')+'" data-ya-day="'+c.d+'"'+(fut?' disabled':'')+' aria-label="'+E(dayLbl(c.d))+'"><span class="ya-wkb" style="--h:'+h+'%">'+
        (c.t?'<span class="tv">'+E(SHORT(c.t))+'</span><span class="st" style="--dl:'+(i*60)+'ms">'+c.parts.filter(function(p){return p.v}).map(function(p){return '<i style="--c:'+p.s.h1+';--f:'+p.v.toFixed(0)+'"></i>'}).join("")+'</span>':'<span class="em"></span>')+
        '</span><span class="d">'+E(dd.toLocaleDateString("tr-TR",{weekday:"short"}))+' '+dd.getDate()+'</span></button>'}).join("")+'</div>';
    var lg='<div class="ya-lg">'+secs.filter(function(x){return wSec[x.id]}).map(function(x){return '<button type="button" data-ya-go="sec:'+x.id+'" style="--c:'+x.h1+'"><i></i>'+E(x.name)+' · '+E(SHORT(wSec[x.id]))+' ₺</button>'}).join("")+'</div>';
    var weekC='<section class="ya-card s7"><div class="ya-ch"><b class="t">Haftanın cirosu</b><span class="m">'+E(F.isoWeekLabel(wMon))+'</span><span class="r"><b style="color:var(--y-ink);font-size:16px">'+TL(wTot)+'</b></span></div>'+wk+lg+'</section>';
    /* sipariş durumu donut */
    var openOther=Math.max(0,K.open-K.late-K.week), segsD=[["Termini geçen",K.late,"#d6452c","orders|late"],["7 gün içinde termin",K.week,"#e8892b","orders|open"],["Diğer açık siparişler",openOther,"#2f5fd8","orders|open"],[curMon+" tamamlanan",K.comp,"#2e7a47","orders|done"]];
    var dT=segsD.reduce(function(s,x){return s+x[1]},0), acc=0, R0=38, L0=2*Math.PI*R0;
    var ring=segsD.map(function(x){if(!x[1]||!dT)return ""; var len=x[1]/dT*L0, gap=dT>x[1]?2.2:0, s='<circle class="ya-dseg" cx="50" cy="50" r="'+R0+'" fill="none" stroke="'+x[2]+'" stroke-width="14" stroke-dasharray="'+Math.max(0,len-gap).toFixed(2)+' '+(L0).toFixed(2)+'" stroke-dashoffset="'+(-acc).toFixed(2)+'" style="--L:'+(len-acc).toFixed(2)+'"/>'; acc+=len; return s}).join("");
    var donut='<section class="ya-card s5"><div class="ya-ch"><b class="t">Sipariş durumu</b><span class="r"><button type="button" class="ya-link" data-ya-go="orders">Siparişler ›</button></span></div>'+
      '<div class="ya-dn"><div class="ya-dnc"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="'+R0+'" fill="none" stroke="#f0ede8" stroke-width="14"/>'+ring+'</svg><div class="c"><b>'+(pend?'…':K.open)+'</b><small>açık sipariş</small></div></div>'+
      '<div class="ya-dnl">'+segsD.map(function(x){var g=x[3].split("|"); return '<button type="button" data-ya-go="'+x[3]+'" style="--c:'+x[2]+'"><i></i><span>'+E(x[0])+'</span><b>'+(pend?'…':x[1])+'</b></button>'}).join("")+'</div></div>'+
      '<button type="button" class="ya-ship" data-ya-go="orders|ship"><span class="tx"><small>Gönderilen · son 6 ay</small><b>'+MN(K.shipA)+'</b></span><span class="bars">'+ms6.map(function(x,i){return '<span class="'+(x.k===nowMk?'on':'')+'"><i style="--h:'+Math.round((K.byM[x.k]||0)/m6*100)+'%;--dl:'+(i*60)+'ms"></i><em>'+E(x.l)+'</em></span>'}).join("")+'</span></button></section>';
    /* termine dikkat */
    var L=K.list.slice(0,5), late='<section class="ya-card s7"><div class="ya-ch"><b class="t">Termine dikkat</b><span class="m">geciken ve 7 gün içinde teslim</span><span class="r"><button type="button" class="ya-link" data-ya-go="orders|late">Tümü ›</button></span></div>';
    if(pend)late+='<div class="ya-empty">Hesaplanıyor…</div>';
    else if(!L.length)late+='<div class="ya-empty">Önümüzdeki 7 günde termini gelen ya da geciken sipariş yok.</div>';
    else late+=L.map(function(x){
      var o=x.o, n=x.n, inf=x.inf, cls=n<0?'':n===0?' today':' soon', g=n<0?(-n)+' gün gecikti':n===0?'Bugün teslim':n+' gün kaldı', th=thumbOf(o), c0=(inf.segs[0]&&inf.segs[0].s.h1)||"#8b867e", ti=F.oTi(o);
      var thumb='<span class="ya-th" style="'+tint(c0)+'">'+(th?'<img alt="" loading="lazy" src="'+E(th)+'">':E((ti||"?").charAt(0).toLocaleUpperCase("tr-TR")))+'</span>';
      var route='<span class="rt" title="'+E(inf.segs.map(function(s){return s.st.short+" %"+Math.round(s.pc*100)}).join(" · "))+'">'+inf.segs.map(function(s){return '<i style="'+tint(s.s.h1)+';--w:'+Math.round(s.pc*100)+'%"></i>'}).join("")+'<em>'+E(inf.wait||"hazır")+'</em></span>';
      return '<button type="button" class="ya-lt" data-ya-ord="'+E(o.id)+'">'+thumb+'<span class="mu"><b>'+E(o.cust||"Müşteri yok")+'</b><span>'+E(ti)+' · '+N(o.qty)+' adet</span></span>'+route+
        '<span class="rs"><span class="ya-g'+cls+'">'+g+'</span><b>'+(x.amt?TL(x.amt):N(o.qty)+' adet')+'</b></span></button>';
    }).join("")+(K.list.length>5?'<button type="button" class="ya-link" data-ya-go="orders|late" style="margin-top:10px">+'+(K.list.length-5)+' sipariş daha ›</button>':'');
    late+='</section>';
    /* akış */
    var FD=feed(8), mById={}; (u.machines||[]).forEach(function(m){mById[m.id]=m});
    var fdH=FD.length?FD.map(function(g){return '<div class="ya-fdh">'+E(g.d===today?"Bugün":g.d===yIso?"Dün · "+shortDay(g.d):dayLbl(g.d))+'</div>'+g.it.map(function(x){
      var o=x.o, ti=F.oTi(o);
      if(x.k==="p"){var mm=mById[x.m]; return '<button type="button" class="ya-fi" data-ya-ord="'+E(o.id)+'" style="'+tint(x.s.h1)+'"><span class="ic">'+svgI(ICO.plus)+'</span><span class="a"><b>'+E(ti)+'</b> · '+E(x.s.name)+'</span><b class="q">+'+N(x.q)+'<small>adet</small></b><span class="b">'+E(o.cust||"")+(mm?' · '+E(mm.name):'')+'</span></button>'}
      if(x.k==="s")return '<button type="button" class="ya-fi" data-ya-ord="'+E(o.id)+'" style="'+tint("#2e7a47")+'"><span class="ic">'+svgI(ICO.truck)+'</span><span class="a"><b>Sevk</b> · '+E(ti)+'</span><b class="q">'+N(x.q)+'<small>adet</small></b><span class="b">'+E(o.cust||"")+(o.up?' · '+TL(x.q*o.up):'')+'</span></button>';
      return '<button type="button" class="ya-fi" data-ya-ord="'+E(o.id)+'" style="'+tint("#1d1c1a")+'"><span class="ic">'+svgI(ICO.check)+'</span><span class="a"><b>Tamamlandı</b> · '+E(ti)+'</span><b class="q">'+N(x.q)+'<small>adet</small></b><span class="b">'+E(o.cust||"")+'</span></button>';
    }).join("")}).join(""):'<div class="ya-empty">Son 10 günde kayıtlı hareket yok.</div>';
    var feedC='<section class="ya-card s5"><div class="ya-ch"><b class="t">Neler oldu</b><span class="m">üretim, sevk, tamamlanan</span></div><div class="ya-fd">'+fdH+'</div></section>';
    /* makineler */
    var M=u.machines||[], E2=u.employees||[], mc='';
    if(M.length){
      var ops={}; E2.forEach(function(e){(e.machines||[]).forEach(function(id){(ops[id]=ops[id]||[]).push(e)})});
      var groups={}, order=[]; M.forEach(function(m){var sid=(m.secs||[]).filter(function(s){return F.secById(s)})[0]||"_"; if(!groups[sid]){groups[sid]=[]; order.push(sid)} groups[sid].push(m)});
      order.sort(function(a,b){var ia=secs.findIndex(function(x){return x.id===a}), ib=secs.findIndex(function(x){return x.id===b}); return (ia<0?99:ia)-(ib<0?99:ib)});
      var cRun=0,cIdle=0,cBad=0;
      var fl=order.map(function(sid){var sc=F.secById(sid)||{name:"Diğer",h1:"#8b867e"}, arr=groups[sid];
        return '<div class="ya-flg" style="'+tint(sc.h1)+'"><div class="gh"><i></i>'+E(sc.name)+' <em>'+arr.length+'</em></div><div class="sq">'+arr.map(function(m){
          var bad=F.macFault(m), run=!bad&&!!m.job, op=(ops[m.id]||[])[0], cls=bad?'bad':run?'':'idle'; if(bad)cBad++; else if(run)cRun++; else cIdle++;
          var tt=m.name+(bad?' · arızada':run?' · işte: '+(m.job.code||'')+(m.job.cust?' ('+m.job.cust+')':''):' · boşta')+(op?' · '+op.name:'');
          return '<button type="button" class="ya-m '+cls+'" data-ya-mc="'+E(m.id)+'" title="'+E(tt)+'" aria-label="'+E(tt)+'"><span class="b">'+(bad?'!':op?E(ini(op.name)):'–')+'</span><span class="n">'+E(m.name)+'</span></button>'}).join("")+'</div></div>'}).join("");
      mc='<section class="ya-card s8" id="ya-mcc"><div class="ya-ch"><b class="t">Makineler</b><span class="r"><span class="ya-mstat"><span style="--c:#1d1c1a"><i></i>'+cRun+' işte</span><span style="--c:#d6d1c8"><i></i>'+cIdle+' boşta</span><span style="--c:#d6452c"><i></i>'+cBad+' arızada</span></span><button type="button" class="ya-link" data-ya-go="fab">Sanal fabrika ›</button></span></div>'+
        '<div class="ya-fl">'+fl+'</div><div style="color:var(--y-mut);font-size:12px;margin-top:12px">Kutudaki harfler makineye atanmış operatörün baş harfleri · renkli: iş atanmış</div></section>';
    }
    /* iş günü + planlar */
    var nFirst=nowMk+"-01", nLast=monLast(nowMk), nWdTot=workdays(nFirst,nLast).length, nWdEl=Math.max(1,workdays(nFirst,today<nLast?today:nLast).length);
    var wDay=Math.min(5,Math.max(1,((dObj(today).getDay()+6)%7)+1)), ms=u.mesai;
    var seg=function(n2,f){var h=''; for(var i=0;i<n2;i++)h+='<i class="'+(i<f-1?'f':i===f-1?'t':'')+'"></i>'; return '<div class="ya-s23" style="grid-template-columns:repeat('+n2+',1fr)">'+h+'</div>'};
    function pbox(scope,ttl,empty,ico){
      var p=null; try{p=F.planSum(scope)}catch(e){}
      if(p&&p.tq)return '<button type="button" class="ya-pe has" data-ya-go="plans|'+scope+'"><span class="ya-pr"><svg viewBox="0 0 100 100">'+arc(38,p.pc/100,p.pc>=100?"#2e7a47":"#e8892b","#efebe5",14)+'</svg><span>%'+p.pc+'</span></span><span class="tx"><b>'+ttl+'</b><span class="m">'+N(p.dq)+' / '+N(p.tq)+' adet'+(p.tp?' · '+TL(p.dr):'')+'</span></span></button>';
      return '<button type="button" class="ya-pe" data-ya-go="plans|'+scope+'"><span class="ic">'+svgI(ICO[ico])+'</span><span class="tx"><b>'+ttl+'</b><span class="m">'+E(empty)+'</span></span><span class="b2">'+(scope==="day"?'Plan ekle':'Planlar')+'</span></button>';
    }
    var side='<section class="ya-card s4"><div class="ya-ch"><b class="t">İş günü</b><span class="r">ayın '+(+today.slice(8,10))+'. günü</span></div>'+
      '<div class="ya-row"><b>'+nWdEl+' / '+nWdTot+'</b><span>'+E(curMon)+', '+Math.max(0,nWdTot-nWdEl)+' iş günü kaldı</span></div>'+seg(nWdTot,nWdEl)+
      '<div class="ya-row"><b>'+wDay+' / 5</b><span>bu hafta'+(wDay===5?', son iş günü':'')+'</span></div>'+seg(5,wDay)+
      (ms&&ms.tot!==null&&ms.tot!==undefined?'<button type="button" class="ya-mesai" data-ya-go="staff|mesai"><span>'+E(curMon)+' mesai</span><span><b>'+E(F.fmtHM(ms.tot))+' saat</b>'+(ms.who?' · '+ms.who+' kişi':'')+'</span></button>':'')+
      '</section>';
    var plans='<section class="s12 ya-pst">'+pbox("day","Günlük plan",(+today.slice(8,10))+" "+curMon+" için plan yok","cal")+pbox("week","Haftalık plan",F.isoWeekLabel(F.isoWeekMonday(today))+" boş","week")+pbox("month","Aylık plan",curMon+" için plan yok","month")+'</section>';
    var html='<div class="ya-grid">'+hero+kpis+secsC+weekC+donut+late+feedC+mc+side+plans+'</div>';
    if(miss.length)ask(miss);
    if(html===last)return; last=html;
    if(firstAnim&&!loading){root.classList.add("ya-anim"); firstAnim=false; setTimeout(function(){root&&root.classList.remove("ya-anim")},1800)}
    root.innerHTML=html;
  }
  function click(e){
    var u=U(), t=e.target.closest("[data-ya-step],[data-ya-day],[data-ya-go],[data-ya-ord],[data-ya-mc]"); if(!t||!root.contains(t)||t.disabled)return;
    var F=u.fn;
    if(t.dataset.yaStep){var cur=st.di||F.pickDay(), nx=F.isoAdd(cur,+t.dataset.yaStep), g=0; while(g<4&&dObj(nx).getDay()%6===0){nx=F.isoAdd(nx,+t.dataset.yaStep); g++} if(nx>u.today)return; st.di=nx; render(); return}
    if(t.dataset.yaDay){st.di=t.dataset.yaDay; render(); return}
    if(t.dataset.yaOrd){u.act.openOrder(t.dataset.yaOrd); return}
    if(t.dataset.yaMc){u.act.openMachine(t.dataset.yaMc); return}
    var p=(t.dataset.yaGo||"").split("|"); u.act.go(p[0],p[1]||"");
  }
  function inject(){if(document.getElementById("ya-style"))return; var s=document.createElement("style"); s.id="ya-style"; s.textContent=CSS; document.head.appendChild(s)}
  var rq=0; function schedule(){if(rq)return; rq=1; requestAnimationFrame(function(){rq=0; try{render()}catch(e){if(window.console)console.warn("yeni/ana:",e)}})}
  function start(){
    if(!window.UDY){setTimeout(start,150); return}
    inject(); UDY.on("render",schedule); schedule();
    try{new MutationObserver(schedule).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
    try{var h=document.getElementById("home"); if(h)new MutationObserver(schedule).observe(h,{attributes:true,attributeFilter:["hidden"]})}catch(e){}
  }
  start();
})();
