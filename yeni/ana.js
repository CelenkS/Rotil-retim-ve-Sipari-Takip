/* yeni/ana.js — Konsept B "Sakin, yeniden" ana sayfa (demo görünüm "kb"), sade sürüm: CİRO · SİPARİŞLER · PLANLAR.
   Yalnızca html[data-yeni="b"] iken ve ana sayfa (homeView "main") açıkken çalışır.
   SADECE SUNUM: veriyi window.UDY'den okur (salt-okunur köprü, index.html), hiçbir şey yazmaz.
   Tıklamalar uygulamanın mevcut eylemlerini çağırır (UDY.act.*). Yazı tipi/kalınlık/harf aralığı
   uygulamadan miras alınır (font-family/font-weight/letter-spacing burada AYARLANMAZ). */
(function(){
  "use strict";
  var R=document.documentElement;
  var P='html:root:root:root:root:root:root:root:root[data-yeni="b"] #yana';
  var SH='0 1px 2px rgba(29,28,26,.03),0 6px 20px -14px rgba(29,28,26,.14)';
  var CSS=[
  P+'{--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-blue:#2f5fd8;--y-org:#e8892b;--y-red:#d6452c;--y-green:#2e7a47;color:var(--y-ink);font-variant-numeric:tabular-nums;margin:4px 0 28px;display:block}',
  P+' *{box-sizing:border-box}',
  P+' button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-height:0;min-width:0;width:auto;height:auto;border-radius:0;text-transform:none;transform:none}',
  P+' button:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  P+' svg{display:block}',
  P+' .ya-mut{color:var(--y-mut)}',
  /* başlık */
  P+' .ya-head{display:flex;align-items:center;gap:16px;margin:0 0 22px;flex-wrap:wrap}',
  P+' .ya-hx{min-width:0;margin-right:auto}',
  P+' .ya-h1{font-size:28px;line-height:1.15}',
  P+' .ya-sub{color:var(--y-mut);font-size:14px;margin-top:4px}',
  P+' .ya-dnav{display:flex;align-items:center;gap:4px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;padding:4px}',
  P+' .ya-dnav button{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;color:var(--y-ink2);font-size:18px}',
  P+' .ya-dnav button:hover:not(:disabled){background:var(--y-soft)}'+P+' .ya-dnav button:disabled{opacity:.3;cursor:default}',
  P+' .ya-dnav .t{padding:0 8px;min-width:170px;text-align:center;white-space:nowrap}',
  P+' .ya-seg{display:flex;background:#e6e3dd;border-radius:14px;padding:4px}',
  P+' .ya-seg button{padding:7px 16px;border-radius:10px;color:var(--y-ink2);transition:background .2s,color .2s}',
  P+' .ya-seg button[aria-pressed="true"]{background:var(--y-ink);color:#fff}',
  /* kartlar */
  P+' .ya-card{background:var(--y-card);border:1px solid var(--y-line);border-radius:20px;box-shadow:'+SH+';min-width:0}',
  P+' .ya-sum{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-bottom:28px}',
  P+' .ya-sc{display:flex;flex-direction:column;width:100%;padding:20px 22px;transition:border-color .2s,transform .2s}',
  P+' .ya-sc:hover{border-color:#cfc9bf;transform:translateY(-1px)}',
  P+' .ya-sc .h{display:flex;align-items:center;gap:8px;color:var(--y-mut);font-size:14px}',
  P+' .ya-sc .h i{width:8px;height:8px;border-radius:50%;background:var(--c)}',
  P+' .ya-sc .h em{margin-left:auto;font-style:normal;font-size:12.5px;color:var(--y-mut)}',
  P+' .ya-sc .v{font-size:36px;line-height:1.1;margin:12px 0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ya-sc .v small{font-size:18px;color:var(--y-mut);margin-left:4px}',
  P+' .ya-sc .s{color:var(--y-mut);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ya-sc .ft{margin-top:auto;padding-top:16px}',
  P+' .ya-spark{width:100%;height:36px}',
  P+' .ya-chips{display:flex;gap:8px;flex-wrap:wrap}',
  P+' .ya-chip{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:4px 10px;border-radius:999px;white-space:nowrap;background:var(--y-soft);color:var(--y-ink2)}',
  P+' .ya-chip.red{background:#fbe6e1;color:var(--y-red)}'+P+' .ya-chip.org{background:#fcecd9;color:#b8661a}'+P+' .ya-chip.ok{background:#e3efe6;color:var(--y-green)}',
  P+' .ya-bar{display:block;height:8px;border-radius:5px;background:var(--y-soft);overflow:hidden}',
  P+' .ya-bar i{display:block;height:100%;width:var(--w);background:var(--c,var(--y-blue));border-radius:5px}',
  /* bölüm başlığı */
  P+' .ya-sech{display:flex;align-items:baseline;gap:12px;margin:0 0 12px;padding:0 4px;scroll-margin-top:90px}',
  P+' .ya-sech .t{font-size:20px}'+P+' .ya-sech .m{color:var(--y-mut);font-size:14px}',
  P+' .ya-sech .r{margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
  P+' .ya-link{color:var(--y-blue)!important;font-size:14px;white-space:nowrap}'+P+' .ya-link:hover{text-decoration:underline}',
  P+' .ya-sec{margin-bottom:28px}',
  /* ciro */
  P+' .ya-ciro{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr)}',
  P+' .ya-ciro > div{padding:20px 22px;min-width:0}',
  P+' .ya-ciro > div + div{border-left:1px solid var(--y-line)}',
  P+' .ya-ct{display:flex;align-items:baseline;gap:10px;margin-bottom:6px;flex-wrap:wrap}',
  P+' .ya-ct b{font-size:15px}'+P+' .ya-ct span{color:var(--y-mut);font-size:13px}',
  P+' .ya-ciro > div:first-child{display:flex;flex-direction:column}',
  P+' .ya-chart{position:relative;flex:1;min-height:220px;margin-top:10px}',
  P+' .ya-bars{position:absolute;left:0;right:0;top:24px;bottom:24px;display:flex;align-items:flex-end;gap:5px}',
  P+' .ya-bars button{flex:1;height:100%;display:flex;align-items:flex-end;position:relative;border-radius:6px}',
  P+' .ya-bars button:hover i{background:#bdb7ad}',
  P+' .ya-bars button i{display:block;width:100%;height:max(2px,var(--h));background:#d9d4cc;border-radius:5px 5px 2px 2px;transition:height .5s cubic-bezier(.2,.7,.2,1)}',
  P+' .ya-bars button.on i{background:var(--y-blue)}',
  P+' .ya-bars button.fut i{background:transparent;border:1px dashed #d9d4cc;height:10px}',
  P+' .ya-bars button .lb{position:absolute;bottom:-22px;left:50%;transform:translateX(-50%);font-size:11px;color:var(--y-mut);white-space:nowrap}',
  P+' .ya-bars button.on .lb{color:var(--y-ink)}',
  P+' .ya-bars button .tv{position:absolute;bottom:calc(var(--h) + 6px);left:50%;transform:translateX(-50%);font-size:11.5px;white-space:nowrap;background:var(--y-ink);color:#fff;padding:2px 7px;border-radius:7px;z-index:1}',
  P+' .ya-avg{position:absolute;left:0;right:0;border-top:1.5px dashed var(--y-org);pointer-events:none}',
  P+' .ya-avg span{position:absolute;right:0;top:-20px;font-size:11.5px;color:#b8661a;background:var(--y-card);padding:0 4px}',
  P+' .ya-leg{display:flex;gap:16px;color:var(--y-mut);font-size:12.5px;margin-top:12px;flex-wrap:wrap}',
  P+' .ya-leg i{display:inline-block;vertical-align:middle;margin-right:6px}',
  P+' .ya-sr{display:grid;width:100%;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:11px 0;border-top:1px solid var(--y-line)}',
  P+' .ya-sr:first-of-type{border-top:0}',
  P+' .ya-sr:hover .n{color:var(--y-blue)}',
  P+' .ya-sr .n{display:flex;align-items:center;gap:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
  P+' .ya-sr .n i{width:9px;height:9px;border-radius:50%;background:var(--c);flex:none}',
  P+' .ya-sr .v{text-align:right;white-space:nowrap}'+P+' .ya-sr .v small{display:block;color:var(--y-mut);font-size:12px}',
  P+' .ya-sr.off .n,'+P+' .ya-sr.off .v{color:var(--y-mut)}',
  P+' .ya-stot{display:flex;justify-content:space-between;padding-top:12px;margin-top:4px;border-top:1px solid var(--y-line);color:var(--y-mut);font-size:13.5px}',
  P+' .ya-stot b{color:var(--y-ink)}',
  /* siparişler */
  P+' .ya-pills{display:flex;gap:6px;flex-wrap:wrap}',
  P+' .ya-pills button{padding:6px 12px;border-radius:999px;border:1px solid var(--y-line);background:var(--y-card);font-size:13.5px;color:var(--y-ink2);white-space:nowrap}',
  P+' .ya-pills button em{font-style:normal;color:var(--y-mut);margin-left:5px}',
  P+' .ya-pills button[aria-pressed="true"]{background:var(--y-ink);border-color:var(--y-ink);color:#fff}'+P+' .ya-pills button[aria-pressed="true"] em{color:#bdb8af}',
  P+' .ya-ol{padding:6px 22px}',
  P+' .ya-or{display:grid;width:100%;grid-template-columns:minmax(0,1.4fr) 110px minmax(0,1.3fr) 120px;gap:6px 22px;align-items:center;padding:14px 0;border-top:1px solid var(--y-line)}',
  P+' .ya-or:first-child{border-top:0}',
  P+' .ya-or:hover .cu{color:var(--y-blue)}',
  P+' .ya-or .cu{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}',
  P+' .ya-or .cd{color:var(--y-mut);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block;margin-top:2px}',
  P+' .ya-or .bd{justify-self:start}',
  P+' .ya-or .pg{min-width:0}'+P+' .ya-or .pg small{display:block;color:var(--y-mut);font-size:12.5px;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .ya-or .am{text-align:right;white-space:nowrap}',
  P+' .ya-empty{color:var(--y-mut);padding:22px 0;text-align:center}',
  P+' .ya-more{display:block;width:100%;text-align:center;padding:12px 0 16px;border-top:1px solid var(--y-line)}',
  /* planlar */
  P+' .ya-pl{padding:8px 22px 18px}',
  P+' .ya-pr{display:grid;width:100%;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr) 150px 56px;gap:6px 18px;align-items:center;padding:13px 0;border-top:1px solid var(--y-line)}',
  P+' .ya-pr:first-child{border-top:0}',
  P+' .ya-pr:hover .n{color:var(--y-blue)}',
  P+' .ya-pr .n{display:flex;align-items:center;gap:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
  P+' .ya-pr .n i{width:9px;height:9px;border-radius:50%;background:var(--c);flex:none}',
  P+' .ya-pr .q{text-align:right;white-space:nowrap;font-size:14px}'+P+' .ya-pr .q small{color:var(--y-mut)}',
  P+' .ya-pr .p{text-align:right;white-space:nowrap}',
  P+' .ya-pr.ok .p{color:var(--y-green)}',
  P+' .ya-pr.none{grid-template-columns:minmax(0,1fr) auto}',
  P+' .ya-pr.none .dz{grid-column:2;display:flex;align-items:center;gap:12px;color:var(--y-mut);font-size:13.5px}',
  P+' .ya-pr.none .dz b{border:1px dashed #cfc9bf;border-radius:10px;padding:5px 12px;color:var(--y-ink2);white-space:nowrap}',
  P+' .ya-pr.none:hover .dz b{border-color:var(--y-blue);color:var(--y-blue)}',
  P+' .ya-pq{display:flex;gap:10px;flex-wrap:wrap;padding:14px 22px;border-top:1px solid var(--y-line);background:rgba(243,241,237,.5);border-radius:0 0 20px 20px}',
  P+' .ya-pq button{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:12px;border:1px solid var(--y-line);background:var(--y-card);font-size:13.5px;white-space:nowrap}',
  P+' .ya-pq button:hover{border-color:#cfc9bf}',
  P+' .ya-pq svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}',
  /* eski ana sayfa blokları kb'de gizlenir */
  ['#dash','#cz','#divbar','.homehead > .eyebrow','.homehead > #homeh1','.homehead > #homep'].map(function(x){return 'html:root:root:root:root:root:root:root:root[data-yeni="b"] #home.ya-on > '+x}).join(',')+'{display:none!important}',
  '@media (prefers-reduced-motion:reduce){'+P+' *{animation:none!important;transition:none!important}}',
  '@media (max-width:1100px){'+P+' .ya-ciro{grid-template-columns:1fr}'+P+' .ya-ciro > div + div{border-left:0;border-top:1px solid var(--y-line)}'+P+' .ya-or{grid-template-columns:minmax(0,1.4fr) 100px minmax(0,1fr) 110px;gap:6px 14px}}',
  '@media (max-width:760px){'+
    P+' .ya-head{gap:10px;margin-bottom:16px}'+P+' .ya-hx{width:100%}'+P+' .ya-h1{font-size:22px}'+P+' .ya-sub{font-size:13px}'+
    P+' .ya-dnav{flex:1;min-width:0}'+P+' .ya-dnav .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;padding:0 2px}'+P+' .ya-dnav button{width:28px}'+P+' .ya-seg button{padding:7px 11px}'+
    P+' .ya-dnav .lg{display:none}'+
    P+' .ya-sum{gap:8px;margin-bottom:22px}'+P+' .ya-sc{padding:12px 10px 12px;border-radius:16px}'+P+' .ya-sc .h{font-size:12.5px;gap:6px}'+P+' .ya-sc .h em{display:none}'+
    P+' .ya-sc .v{font-size:19px;margin:8px 0 2px}'+P+' .ya-sc .v small{font-size:12px;margin-left:2px}'+P+' .ya-sc .s{font-size:11.5px}'+P+' .ya-sc .ft{padding-top:10px}'+P+' .ya-spark{height:22px}'+
    P+' .ya-chips{gap:4px;flex-direction:column;align-items:flex-start}'+P+' .ya-chip{font-size:11px;padding:2px 7px}'+P+' .ya-sc .lgx{display:none}'+
    P+' .ya-sech{flex-wrap:wrap;gap:6px 10px}'+P+' .ya-sech .t{font-size:18px}'+P+' #ya-s-sip .r{margin-left:0;width:100%}'+P+' #ya-s-sip .r .ya-link{margin-left:auto}'+
    P+' .ya-ciro > div{padding:16px}'+P+' .ya-chart{height:180px}'+P+' .ya-bars{gap:3px}'+P+' .ya-bars button .lb{font-size:9.5px}'+
    P+' .ya-sr{grid-template-columns:minmax(0,1fr) auto;gap:6px 10px}'+P+' .ya-sr .ya-bar{grid-column:1 / -1;grid-row:2;height:6px}'+
    P+' .ya-ol{padding:2px 16px}'+P+' .ya-or{grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;padding:13px 0}'+P+' .ya-or .am{grid-column:2;grid-row:1;align-self:start}'+P+' .ya-or .pg{grid-column:1;grid-row:2}'+P+' .ya-or .bd{grid-column:2;grid-row:2;justify-self:end;align-self:start}'+P+' .ya-pr.none .dz{font-size:0;gap:0}'+P+' .ya-pr.none .dz b{font-size:13px}'+
    P+' .ya-pl{padding:4px 16px 12px}'+P+' .ya-pr{grid-template-columns:minmax(0,1fr) auto auto;gap:6px 12px}'+P+' .ya-pr .ya-bar{grid-column:1 / -1;grid-row:2}'+P+' .ya-pq{padding:12px 16px}'+P+' .ya-pq button{flex:1;justify-content:center;padding:8px 8px}'+
  '}'
  ].join("\n");

  var ICO={
    cal:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4"/>',
    week:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M7 12.5h10M7 16h6"/>',
    month:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01"/>'
  };
  var st={per:"gun",di:null,of:"all"}, last="", busyAsk={}, root=null;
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
  function isWd(iso){var w=dObj(iso).getDay(); return w!==0&&w!==6}
  function dayLbl(iso){var d=dObj(iso); return d.getDate()+" "+U().fn.AY[d.getMonth()]+" "+d.toLocaleDateString("tr-TR",{weekday:"long"})}
  function shortDay(iso){var d=dObj(iso); return d.getDate()+" "+U().fn.AY[d.getMonth()].slice(0,3)+" "+d.toLocaleDateString("tr-TR",{weekday:"short"})}
  function days(a,b){var F=U().fn, out=[]; for(var d=a,g=0;d<=b&&g<40;d=F.isoAdd(d,1),g++)out.push(d); return out}
  function ask(mks){var u=[]; mks.forEach(function(m){if(u.indexOf(m)<0&&!busyAsk[m]){busyAsk[m]=1; u.push(m)}}); if(u.length)try{U().act.loadDash(u)}catch(e){}}
  function dayVal(id,iso,miss){var m=U().dayTotals[id+"|"+mkOf(iso)]; if(!m){miss.push(mkOf(iso)); return {a:0,r:0}} return m[iso]||{a:0,r:0}}
  function svgI(inner){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+inner+'</svg>'}

  function orderInfo(o){
    var u=U(), F=u.fn, S=u.stages, need=0, done=0, wait="";
    for(var i=0;i<S.length;i++){
      if(!(o.st||[])[i])continue;
      var nd=F.need(o,S[i].sec), dn=0; try{dn=F.doneOf(o.id,S[i].sec).q}catch(e){}
      need+=nd; done+=Math.min(dn,nd);
      if(!wait&&dn<nd){var nm=(S[i].short||S[i].name||"").toLocaleLowerCase("tr-TR"); wait=dn>0?nm+" sürüyor":nm+" bekliyor"}
    }
    return {pc:need?done/need:0,wait:wait};
  }
  function orders(){
    var u=U(), F=u.fn, ls=u.loadState, K={open:0,amt:0,late:0,week:0,list:[],pend:!(ls.homeOk||ls.full)};
    u.orders.forEach(function(o){
      var c=false; try{c=F.isComplete(o)}catch(e){}
      if(c||o.shipped||o.hold||o.stk)return;
      var amt=F.orderTotal(o), n=F.daysTo(o.dd); K.open++; K.amt+=amt;
      if(n!==null&&n<0)K.late++; else if(n!==null&&n<=7)K.week++;
      K.list.push({o:o,n:n,amt:amt});
    });
    K.list.sort(function(a,b){return (a.n===null?9999:a.n)-(b.n===null?9999:b.n)});
    return K;
  }

  function render(){
    var u=U(); if(!u)return;
    var home=document.getElementById("home"); if(!home)return;
    var show=on()&&u.homeView==="main"&&!home.hidden;
    if(!show){if(root){root.hidden=true} home.classList.remove("ya-on"); return}
    if(!root||!root.isConnected){
      root=document.getElementById("yana");
      if(!root){root=document.createElement("div"); root.id="yana"; root.className="nocap"; root.setAttribute("aria-label","Ana sayfa: ciro, siparişler, planlar"); root.addEventListener("click",click)}
      var hh=home.querySelector(".homehead"); if(hh)home.insertBefore(root,hh.nextSibling); else home.insertBefore(root,home.firstChild);
    }
    root.hidden=false; home.classList.add("ya-on");
    var F=u.fn, AY=F.AY, today=u.today, nowMk=F.monthKeyNow(), secs=u.sections, miss=[], per=st.per;
    var di=st.di||F.pickDay(); if(di>today)di=today;
    var dMk=mkOf(di), dMon=AY[+dMk.slice(5,7)-1], curMon=AY[+nowMk.slice(5,7)-1];
    /* dönem */
    var isos, lbl, slbl, navDis, perName;
    if(per==="gun"){isos=[di]; lbl=dayLbl(di); slbl=shortDay(di); navDis=di>=today; perName=di===today?"Bugün":di===F.isoAdd(today,-1)?"Dün":shortDay(di)}
    else if(per==="hafta"){var wm=F.isoWeekMonday(di); isos=F.isoWeekRange(wm); lbl=F.isoWeekLabel(wm); slbl=lbl.replace(" haftası",""); navDis=wm>=F.isoWeekMonday(today); perName=wm===F.isoWeekMonday(today)?"Bu hafta":slbl}
    else{isos=days(dMk+"-01",monLast(dMk)); lbl=dMon+" "+dMk.slice(0,4); slbl=lbl; navDis=dMk>=nowMk; perName=dMk===nowMk?"Bu ay":lbl}
    /* ciro */
    var rows=secs.map(function(x){var a=0,r=0; isos.forEach(function(d){var v=dayVal(x.id,d,miss); a+=v.a; r+=v.r}); return {s:x,a:a,r:r}});
    var tot=0, qty=0; rows.forEach(function(r){tot+=r.r; qty+=r.a});
    var mDays=days(dMk+"-01",monLast(dMk)).filter(isWd), mEnd=today<monLast(dMk)?today:monLast(dMk);
    var series=mDays.map(function(d){var r=0; if(d<=mEnd)secs.forEach(function(x){r+=dayVal(x.id,d,miss).r}); return {d:d,r:r,fut:d>mEnd}});
    var mTot=0, el=0; series.forEach(function(s){if(!s.fut){mTot+=s.r; el++}}); var mAvg=mTot/Math.max(1,el);
    var loading=miss.length>0;
    var K=orders();
    var scope=per==="gun"?"day":per==="hafta"?"week":"month", pl=null; try{pl=F.planSum(scope)}catch(e){}
    var scopeName=per==="gun"?"Bugünün planı":per==="hafta"?"Bu haftanın planı":"Bu ayın planı";
    /* başlık */
    var nm=""; try{nm=((u.user&&u.user.name)||"").trim().split(/\s+/)[0]}catch(e){}
    var nAll=days(nowMk+"-01",monLast(nowMk)).filter(isWd), nEl=nAll.filter(function(d){return d<=today}).length, dv=(u.div&&u.div.info&&u.div.info.name)||"";
    var seg=function(v,t){return '<button type="button" data-ya-per="'+v+'" aria-pressed="'+(per===v)+'">'+t+'</button>'};
    var head='<div class="ya-head"><div class="ya-hx"><div class="ya-h1"><b>'+E(F.greet()+(nm?", "+nm:""))+'</b></div><div class="ya-sub">'+E((dv?dv+" bölümü · ":"")+curMon+" ayının "+nEl+". iş günü · "+Math.max(0,nAll.length-nEl)+" iş günü kaldı")+'</div></div>'+
      '<div class="ya-dnav"><button type="button" data-ya-step="-1" aria-label="Önceki">‹</button><span class="t"><b class="lg">'+E(lbl)+'</b><b class="sm">'+E(slbl)+'</b></span><button type="button" data-ya-step="1" aria-label="Sonraki"'+(navDis?' disabled':'')+'>›</button></div>'+
      '<div class="ya-seg" role="group" aria-label="Dönem">'+seg("gun","Gün")+seg("hafta","Hafta")+seg("ay","Ay")+'</div></div>';
    /* özet kartlar */
    var spMax=Math.max.apply(null,series.map(function(s){return s.r}).concat([1])), spN=series.length;
    var spPts=series.filter(function(s){return !s.fut}).map(function(s,i){return (spN<2?50:i/(spN-1)*100).toFixed(2)+","+(34-s.r/spMax*30).toFixed(2)}).join(" ");
    var spark='<svg class="ya-spark" viewBox="0 0 100 36" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+spPts+'" fill="none" stroke="#2f5fd8" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    var plPc=pl&&pl.tq?pl.pc:null;
    var sum='<div class="ya-sum">'+
      '<button type="button" class="ya-card ya-sc" data-ya-to="ya-s-ciro" style="--c:var(--y-blue)"><span class="h"><i></i>Ciro<em>'+E(perName)+'</em></span><b class="v">'+(loading&&!tot?'…':'<span class="lg">'+N(tot)+'</span><span class="sm">'+E(SHORT(tot))+'</span>')+'<small>₺</small></b><span class="s"><span class="lg">'+E(dMon)+' toplamı </span><span class="sm">ay </span>'+E(MN(mTot))+'</span><span class="ft">'+spark+'</span></button>'+
      '<button type="button" class="ya-card ya-sc" data-ya-to="ya-s-sip" style="--c:var(--y-org)"><span class="h"><i></i>Siparişler<em>açık</em></span><b class="v">'+(K.pend?'…':K.open)+'<small>açık</small></b><span class="s">'+(K.pend?'hesaplanıyor':E(MN(K.amt))+' tutar')+'</span><span class="ft ya-chips">'+
        '<span class="ya-chip red">'+K.late+' gecikmiş</span><span class="ya-chip org">'+K.week+' bu hafta<span class="lgx">&nbsp;termin</span></span></span></button>'+
      '<button type="button" class="ya-card ya-sc" data-ya-to="ya-s-plan" style="--c:var(--y-green)"><span class="h"><i></i>Planlar<em>'+(per==="gun"?"Bugün":per==="hafta"?"Bu hafta":"Bu ay")+'</em></span><b class="v">'+(plPc===null?'—':'%'+plPc)+'</b><span class="s">'+(plPc===null?'plan girilmemiş':N(pl.dq)+' / '+N(pl.tq)+' adet')+'</span><span class="ft"><span class="ya-bar" style="--c:'+(plPc>=100?'var(--y-green)':'var(--y-green)')+'"><i style="--w:'+Math.min(100,plPc||0)+'%"></i></span></span></button>'+
    '</div>';
    /* CİRO bölümü */
    var mx=Math.max.apply(null,series.map(function(s){return s.r}).concat([mAvg,1]))*1.12;
    var bars=series.map(function(s){var inP=isos.indexOf(s.d)>-1, h=s.fut?0:s.r/mx*100, d=+s.d.slice(8,10);
      return '<button type="button" class="'+(inP?'on':'')+(s.fut?' fut':'')+'" data-ya-day="'+s.d+'"'+(s.fut?' disabled':'')+' aria-label="'+E(dayLbl(s.d)+': '+TL(s.r))+'" title="'+E(shortDay(s.d)+' · '+TL(s.r))+'" style="--h:'+h.toFixed(2)+'%">'+
        (per==="gun"&&s.d===di&&s.r?'<span class="tv">'+E(SHORT(s.r))+' ₺</span>':'')+'<i></i><span class="lb">'+(series.length>18&&d%2&&!inP?'':d)+'</span></button>'}).join("");
    var chart='<div class="ya-chart"><div class="ya-bars">'+bars+'</div>'+(mAvg>0?'<div class="ya-avg" style="top:calc(24px + (100% - 48px) * '+(1-mAvg/mx).toFixed(4)+')"><span>ort. '+E(SHORT(mAvg))+' ₺</span></div>':'')+'</div>'+
      '<div class="ya-leg"><span><i style="width:12px;height:8px;border-radius:3px;background:var(--y-blue)"></i>'+E(per==="gun"?"Seçili gün":per==="hafta"?"Seçili hafta":"Seçili ay")+'</span><span><i style="width:14px;border-top:1.5px dashed var(--y-org)"></i>'+E(dMon)+' günlük ortalaması</span><span>Bir güne dokunarak seç</span></div>';
    var smx=Math.max.apply(null,rows.map(function(r){return r.r}).concat([1]));
    var srows=rows.slice().sort(function(a,b){return b.r-a.r}).map(function(r){
      return '<button type="button" class="ya-sr'+(r.r?'':' off')+'" data-ya-go="sec:'+r.s.id+'" style="--c:'+r.s.h1+'"><span class="n"><i></i>'+E(r.s.name)+'</span><span class="ya-bar" style="--c:'+r.s.h1+'"><i style="--w:'+(r.r/smx*100).toFixed(1)+'%"></i></span><span class="v">'+(r.r?'<b>'+TL(r.r)+'</b><small>'+N(r.a)+' adet</small>':(loading?'…':'kayıt yok'))+'</span></button>'}).join("");
    var ciro='<section class="ya-sec"><div class="ya-sech" id="ya-s-ciro"><b class="t">Ciro</b><span class="m">'+E(lbl)+'</span><span class="r"><button type="button" class="ya-link" data-ya-go="prod">Bölümler ›</button></span></div>'+
      '<div class="ya-card ya-ciro"><div><div class="ya-ct"><b>'+E(dMon)+' · günlük ciro</b><span>toplam '+E(TL(mTot))+'</span></div>'+chart+'</div>'+
      '<div><div class="ya-ct"><b>Bölümler · '+E(perName)+'</b><span>'+E(TL(tot))+' · '+N(qty)+' adet</span></div>'+srows+'</div></div></section>';
    /* SİPARİŞLER bölümü */
    var flt=st.of, lst=K.list.filter(function(x){return flt==="late"?(x.n!==null&&x.n<0):flt==="week"?(x.n!==null&&x.n>=0&&x.n<=7):true});
    var pill=function(v,t,n){return '<button type="button" data-ya-of="'+v+'" aria-pressed="'+(flt===v)+'">'+t+'<em>'+n+'</em></button>'};
    var orows=lst.slice(0,8).map(function(x){
      var o=x.o, n=x.n, inf=orderInfo(o), bd=n===null?'<span class="ya-chip">termin yok</span>':n<0?'<span class="ya-chip red">'+(-n)+' gün gecikti</span>':n===0?'<span class="ya-chip org">bugün</span>':n<=7?'<span class="ya-chip org">'+n+' gün kaldı</span>':'<span class="ya-chip">'+n+' gün kaldı</span>';
      var pc=Math.round(inf.pc*100);
      return '<button type="button" class="ya-or" data-ya-ord="'+E(o.id)+'"><span><b class="cu">'+E(o.cust||"Müşteri yok")+'</b><span class="cd">'+E(F.oTi(o))+' · '+N(o.qty)+' adet</span></span><span class="bd">'+bd+'</span>'+
        '<span class="pg"><span class="ya-bar" style="--c:'+(pc>=100?'var(--y-green)':'var(--y-blue)')+'"><i style="--w:'+pc+'%"></i></span><small>%'+pc+(inf.wait?' · '+E(inf.wait):' · üretim tamam')+'</small></span><b class="am">'+(x.amt?TL(x.amt):'—')+'</b></button>'}).join("");
    var sip='<section class="ya-sec"><div class="ya-sech" id="ya-s-sip"><b class="t">Siparişler</b><span class="m">termine göre sıralı</span><span class="r"><span class="ya-pills">'+pill("late","Geciken",K.late)+pill("week","Bu hafta",K.week)+pill("all","Tüm açık",K.open)+'</span><button type="button" class="ya-link" data-ya-go="orders">Tüm siparişler ›</button></span></div>'+
      '<div class="ya-card"><div class="ya-ol">'+(K.pend?'<div class="ya-empty">Hesaplanıyor…</div>':orows||'<div class="ya-empty">'+(flt==="late"?'Geciken sipariş yok.':flt==="week"?'7 gün içinde termini gelen sipariş yok.':'Açık sipariş yok.')+'</div>')+'</div>'+
      (lst.length>8?'<button type="button" class="ya-more ya-link" data-ya-go="orders|'+(flt==="late"?'late':'open')+'">+'+(lst.length-8)+' sipariş daha ›</button>':'')+'</div></section>';
    /* PLANLAR bölümü */
    var byS={}; ((pl&&pl.rows)||[]).forEach(function(r){byS[r.s.id]=r});
    var prow=secs.map(function(x){var r=byS[x.id];
      if(!r)return '<button type="button" class="ya-pr none" data-ya-go="plans|'+scope+'" style="--c:'+x.h1+'"><span class="n"><i></i>'+E(x.name)+'</span><span class="dz">plan yok<b>Plan ekle</b></span></button>';
      var pc=Math.round(r.d/r.q*100);
      return '<button type="button" class="ya-pr'+(pc>=100?' ok':'')+'" data-ya-go="plans|'+scope+'" style="--c:'+x.h1+'"><span class="n"><i></i>'+E(x.name)+'</span><span class="ya-bar" style="--c:'+(pc>=100?'var(--y-green)':'var(--y-blue)')+'"><i style="--w:'+Math.min(100,pc)+'%"></i></span><span class="q">'+N(r.d)+' <small>/ '+N(r.q)+' adet</small></span><b class="p">%'+pc+'</b></button>'}).join("");
    var plan='<section class="ya-sec"><div class="ya-sech" id="ya-s-plan"><b class="t">Planlar</b><span class="m">'+E(scopeName)+(pl&&pl.tq?' · '+N(pl.dq)+' / '+N(pl.tq)+' adet · %'+pl.pc:'')+'</span><span class="r"><button type="button" class="ya-link" data-ya-go="plans|'+scope+'">Planlar ›</button></span></div>'+
      '<div class="ya-card"><div class="ya-pl">'+prow+'</div><div class="ya-pq">'+
        '<button type="button" data-ya-go="plans|day">'+svgI(ICO.cal)+'Günlük plan</button><button type="button" data-ya-go="plans|week">'+svgI(ICO.week)+'Haftalık plan</button><button type="button" data-ya-go="plans|month">'+svgI(ICO.month)+'Aylık plan</button></div></div></section>';
    var html=head+sum+ciro+sip+plan;
    if(miss.length)ask(miss);
    if(html===last)return; last=html; root.innerHTML=html;
  }
  function click(e){
    var u=U(), t=e.target.closest("[data-ya-per],[data-ya-step],[data-ya-day],[data-ya-of],[data-ya-to],[data-ya-go],[data-ya-ord]"); if(!t||!root.contains(t)||t.disabled)return;
    var F=u.fn;
    if(t.dataset.yaPer){st.per=t.dataset.yaPer; render(); return}
    if(t.dataset.yaOf){st.of=t.dataset.yaOf; render(); return}
    if(t.dataset.yaDay){st.di=t.dataset.yaDay; render(); return}
    if(t.dataset.yaTo){var el=document.getElementById(t.dataset.yaTo); if(el){var rm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches; el.scrollIntoView({behavior:rm?"auto":"smooth",block:"start"})} return}
    if(t.dataset.yaStep){
      var s=+t.dataset.yaStep, cur=st.di||F.pickDay(), nx;
      if(st.per==="ay"){var d=dObj(cur); d=new Date(d.getFullYear(),d.getMonth()+s,1); var mk=d.getFullYear()+"-"+pad(d.getMonth()+1); if(mk>F.monthKeyNow())return; nx=mk===F.monthKeyNow()?F.pickDay():monLast(mk)}
      else if(st.per==="hafta"){nx=F.isoAdd(cur,7*s); if(F.isoWeekMonday(nx)>F.isoWeekMonday(u.today))return; if(nx>u.today)nx=u.today}
      else{nx=F.isoAdd(cur,s); var g=0; while(g<4&&!isWd(nx)){nx=F.isoAdd(nx,s); g++} if(nx>u.today)return}
      st.di=nx; render(); return;
    }
    if(t.dataset.yaOrd){u.act.openOrder(t.dataset.yaOrd); return}
    var p=(t.dataset.yaGo||"").split("|"); u.act.go(p[0],p[1]||"");
  }
  function inject(){if(document.getElementById("ya-style"))return; var s=document.createElement("style"); s.id="ya-style"; s.textContent=CSS+"\n"+P+" .ya-dnav .sm,"+P+" .ya-sc .sm{display:none}@media (max-width:760px){"+P+" .ya-dnav .sm,"+P+" .ya-sc .sm{display:inline}"+P+" .ya-sc .lg{display:none}}"; document.head.appendChild(s)}
  var rq=0; function schedule(){if(rq)return; rq=1; requestAnimationFrame(function(){rq=0; try{render()}catch(e){if(window.console)console.warn("yeni/ana:",e)}})}
  function start(){
    if(!window.UDY){setTimeout(start,150); return}
    inject(); UDY.on("render",schedule); schedule();
    try{new MutationObserver(schedule).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
    try{var h=document.getElementById("home"); if(h)new MutationObserver(schedule).observe(h,{attributes:true,attributeFilter:["hidden"]})}catch(e){}
  }
  start();
})();
