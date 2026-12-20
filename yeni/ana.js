/* yeni/ana.js — Konsept B "Sakin, yeniden" ana sayfa düzeni (demo görünüm "kb").
   Yalnızca html[data-yeni="b"] iken ve ana sayfa (homeView "main") açıkken çalışır.
   SADECE SUNUM: veriyi window.UDY'den okur (salt-okunur köprü, index.html), hiçbir şey yazmaz.
   Tıklamalar uygulamanın mevcut eylemlerini çağırır (UDY.act.*). Yazı tipi/kalınlık/harf aralığı
   uygulamadan miras alınır (font-family/font-weight/letter-spacing burada AYARLANMAZ). */
(function(){
  "use strict";
  var R=document.documentElement;
  var P='html:root:root:root:root:root:root:root:root[data-yeni="b"] #yana';
  var CSS=[
  /* yerleşim + belirteçler */
  P+'{--y-bg:#eeece8;--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#8b867e;--y-line:#e4e0d9;--y-soft:#f3f1ed;--y-blue:#2f5fd8;--y-org:#e8892b;--y-red:#d6452c;--y-green:#2e7a47;color:var(--y-ink);font-variant-numeric:tabular-nums;margin:4px 0 22px;display:block}',
  P+' *{box-sizing:border-box}',
  P+' button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-height:0;min-width:0;width:auto;height:auto;border-radius:0;text-transform:none;transform:none}',
  P+' button:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  P+' .ya-mut{color:var(--y-mut)}',
  /* başlık */
  P+' .ya-head{display:flex;align-items:center;gap:18px;margin:0 0 20px}',
  P+' .ya-hx .ya-h1{font-size:30px;line-height:1.1;color:var(--y-ink)}',
  P+' .ya-hx .ya-sub{color:var(--y-mut);font-size:14px;margin-top:5px}',
  P+' .ya-dnav{margin-left:auto;display:flex;align-items:center;gap:6px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;padding:4px}',
  P+' .ya-dnav button{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;color:var(--y-ink2);font-size:18px}',
  P+' .ya-dnav button:hover:not(:disabled){background:var(--y-soft)}',
  P+' .ya-dnav button:disabled{opacity:.3;cursor:default}',
  P+' .ya-dnav .ya-dt{padding:0 8px;min-width:170px;text-align:center;white-space:nowrap}',
  P+' .ya-dt .sm{display:none}',
  P+' .ya-seg{display:flex;background:#e4e1db;border-radius:14px;padding:4px}',
  P+' .ya-seg button{padding:7px 15px;border-radius:10px;color:var(--y-ink2);transition:background .2s,color .2s}',
  P+' .ya-seg button[aria-pressed="true"]{background:var(--y-ink);color:#fff}',
  /* KPI */
  P+' .ya-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:18px}',
  P+' .ya-kpi{display:block;background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;padding:18px 20px;transition:transform .18s,border-color .18s}',
  P+' .ya-kpi:hover{transform:translateY(-2px);border-color:#d3cec5}',
  P+' .ya-kpi .l{color:var(--y-mut);font-size:13.5px;display:flex;align-items:center;gap:7px}',
  P+' .ya-kpi .v{display:block;font-size:34px;line-height:1.1;margin:8px 0 4px;white-space:nowrap}',
  P+' .ya-kpi .s{color:var(--y-mut);font-size:13.5px}',
  P+' .ya-kpi.dark{background:var(--y-ink);border-color:var(--y-ink);color:#f4f2ee}',
  P+' .ya-kpi.dark .l,'+P+' .ya-kpi.dark .s{color:#a9a49b}',
  P+' .ya-kpi.late .v{color:var(--y-red)}',
  P+' .ya-kpi.late .l::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--y-red);box-shadow:0 0 0 0 rgba(214,69,44,.5);animation:yaPulse 2s infinite}',
  P+' .ya-kpi.ok .v{color:var(--y-ink)}',
  '@keyframes yaPulse{0%{box-shadow:0 0 0 0 rgba(214,69,44,.45)}70%{box-shadow:0 0 0 7px rgba(214,69,44,0)}100%{box-shadow:0 0 0 0 rgba(214,69,44,0)}}',
  /* kartlar */
  P+' .ya-main{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:18px;align-items:start}',
  P+' .ya-col{display:grid;gap:18px;min-width:0}',
  P+' .ya-card{background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;padding:18px 20px 20px;min-width:0}',
  P+' .ya-ch{display:flex;align-items:baseline;gap:10px;margin-bottom:14px}',
  P+' .ya-ch .t{font-size:18px} '+P+' .ya-ch .m{color:var(--y-mut);font-size:13.5px} '+P+' .ya-ch .r{margin-left:auto;color:var(--y-mut);font-size:13.5px;white-space:nowrap}',
  P+' .ya-link{color:var(--y-blue)!important}',
  P+' .ya-link:hover{text-decoration:underline}',
  /* günün cirosu */
  P+' .ya-tot{display:flex;align-items:baseline;gap:14px;margin:-4px 0 18px;flex-wrap:wrap}',
  P+' .ya-tot .v{font-size:44px;line-height:1}',
  P+' .ya-tot .v small{font-size:22px;color:var(--y-mut);margin-left:4px}',
  P+' .ya-tot .d{color:var(--y-green)} '+P+' .ya-tot .d.lo{color:#b8661a}',
  P+' .ya-tot .m{color:var(--y-mut)}',
  P+' .ya-dep{display:grid;width:100%;grid-template-columns:180px minmax(0,1fr) 120px 92px;gap:16px;align-items:center;padding:11px 0;border-top:1px solid var(--y-line)}',
  P+' .ya-dep:hover .n{color:var(--y-blue)}',
  P+' .ya-dep .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:8px}',
  P+' .ya-dep .n i{width:8px;height:8px;border-radius:50%;flex:none;background:var(--c)}',
  P+' .ya-tr{position:relative;height:10px;background:var(--y-soft);border-radius:6px}',
  P+' .ya-tr > i{position:absolute;left:0;top:0;bottom:0;width:var(--w);background:var(--y-ink);border-radius:6px;transform-origin:left;animation:yaGrow .8s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--dl,0ms)}',
  P+' .ya-tr > i.over{background:linear-gradient(90deg,var(--y-ink) 0 calc(100% - 4px),var(--y-green) 0)}',
  P+' .ya-tr > em{position:absolute;top:-5px;bottom:-5px;width:2px;margin-left:-1px;background:var(--y-org);border-radius:1px;left:var(--m)}',
  '@keyframes yaGrow{from{transform:scaleX(0)}to{transform:scaleX(1)}}',
  P+' .ya-dep .c{text-align:right;white-space:nowrap}',
  P+' .ya-dep .a{text-align:right;color:var(--y-mut);font-size:13px;white-space:nowrap}',
  P+' .ya-dep.off .n{color:var(--y-mut)} '+P+' .ya-dep.off .c{color:var(--y-mut);font-size:13px}',
  P+' .ya-foot{display:flex;gap:18px;align-items:center;color:var(--y-mut);font-size:13px;padding-top:12px;border-top:1px solid var(--y-line);flex-wrap:wrap}',
  P+' .ya-foot i{display:inline-block;vertical-align:middle;margin-right:6px}',
  P+' .ya-foot .ya-link{margin-left:auto}',
  /* iş günü */
  P+' .ya-row{display:flex;align-items:baseline;gap:10px;margin-bottom:8px}',
  P+' .ya-row b{font-size:24px} '+P+' .ya-row span{color:var(--y-mut)}',
  P+' .ya-s23{display:grid;gap:3px;margin-bottom:16px}',
  P+' .ya-s23 i{height:10px;border-radius:3px;background:var(--y-soft);animation:yaFade .5s both;animation-delay:calc(var(--k)*25ms)}',
  P+' .ya-s23 i.f{background:var(--y-ink)} '+P+' .ya-s23 i.t{background:var(--y-org)}',
  '@keyframes yaFade{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}',
  P+' .ya-mesai{display:flex;width:100%;justify-content:space-between;padding-top:12px;border-top:1px solid var(--y-line);color:var(--y-mut)}',
  P+' .ya-mesai b{color:var(--y-ink)} '+P+' .ya-mesai:hover span:first-child{color:var(--y-blue)}',
  /* makineler */
  P+' .ya-mcs{display:flex;flex-wrap:wrap;gap:5px;margin:2px 0 14px}',
  P+' .ya-mcs button{width:22px;height:22px;border-radius:7px;background:var(--y-ink);opacity:.88;transition:transform .15s}',
  P+' .ya-mcs button:hover{transform:scale(1.18);opacity:1}',
  P+' .ya-mcs button.bad{background:var(--y-red);opacity:1;animation:yaPulse 2s infinite}',
  P+' .ya-mcs button.idle{background:#d6d1c8}',
  P+' .ya-mcl{display:flex;gap:14px;flex-wrap:wrap;color:var(--y-mut);font-size:13px}',
  P+' .ya-mcl i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px;vertical-align:0}',
  P+' .ya-mcbad{display:flex;flex-direction:column;gap:0;margin-top:12px}',
  P+' .ya-mcbad button{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid var(--y-line)}',
  P+' .ya-mcbad button span:last-child{color:var(--y-red);font-size:13px;white-space:nowrap}',
  /* termine dikkat */
  P+' .ya-lt{display:grid;width:100%;grid-template-columns:58px minmax(0,1fr) auto;gap:2px 12px;padding:10px 0;border-top:1px solid var(--y-line);align-items:center}',
  P+' .ya-lt:hover .mu{color:var(--y-blue)}',
  P+' .ya-lt .g{grid-row:span 2;font-size:15px;text-align:center;border-radius:10px;padding:7px 0;background:#fbe6e1;color:var(--y-red);white-space:nowrap}',
  P+' .ya-lt.soon .g{background:#fcecd9;color:#b8661a} '+P+' .ya-lt.today .g{background:#e6ecfb;color:var(--y-blue)}',
  P+' .ya-lt .mu{white-space:nowrap;overflow:hidden;text-overflow:ellipsis} '+P+' .ya-lt .tt{text-align:right;white-space:nowrap}',
  P+' .ya-lt .x{color:var(--y-mut);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} '+P+' .ya-lt .no{color:var(--y-mut);font-size:13px;text-align:right;white-space:nowrap}',
  P+' .ya-more{display:block;width:100%;padding:10px 0 0;border-top:1px solid var(--y-line);color:var(--y-blue);font-size:13.5px}',
  P+' .ya-empty{color:var(--y-mut);padding:12px 0;border-top:1px solid var(--y-line)}',
  /* ortalama tablosu */
  P+' .ya-avg{width:100%;border-collapse:collapse}',
  P+' .ya-avg th{color:var(--y-mut);font-size:12.5px;text-align:right;padding:0 0 6px;font-weight:inherit}',
  P+' .ya-avg th:first-child,'+P+' .ya-avg td:first-child{text-align:left}',
  P+' .ya-avg td{padding:8px 0;border-top:1px solid var(--y-line);text-align:right;font-size:13.5px;white-space:nowrap}',
  P+' .ya-avg tr[data-ya-go]{cursor:pointer} '+P+' .ya-avg tr[data-ya-go]:hover td:first-child{color:var(--y-blue)}',
  P+' .ya-avg td.up{color:var(--y-green)} '+P+' .ya-avg td.dn{color:var(--y-red)}',
  P+' .ya-avg td:first-child i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:8px;background:var(--c);vertical-align:1px}',
  /* plan kutuları */
  P+' .ya-pst{display:grid;gap:14px}',
  P+' .ya-pe{display:flex;width:100%;align-items:center;gap:16px;border:1px dashed #d6d1c8;border-radius:18px;padding:16px 18px;transition:background .2s}',
  P+' .ya-pe:hover{background:rgba(251,250,248,.6)}',
  P+' .ya-pe.has{border-style:solid;background:var(--y-card);border-color:var(--y-line)}',
  P+' .ya-pe .ic{width:42px;height:42px;border-radius:12px;background:var(--y-card);border:1px solid var(--y-line);display:grid;place-items:center;flex:none}',
  P+' .ya-pe .ic svg{width:19px;height:19px;fill:none;stroke:var(--y-ink);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}',
  P+' .ya-pe .tx{min-width:0;flex:1} '+P+' .ya-pe .m{color:var(--y-mut);font-size:13.5px;display:block}',
  P+' .ya-pe .b2{margin-left:auto;border:1px solid var(--y-line);background:var(--y-card);border-radius:12px;padding:9px 14px;white-space:nowrap}',
  P+' .ya-ring{--p:0;width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:12px;background:conic-gradient(var(--y-ink) calc(var(--p)*1%),var(--y-soft) 0)}',
  P+' .ya-ring.full{background:conic-gradient(var(--y-green) 100%,var(--y-soft) 0)}',
  P+' .ya-ring span{width:36px;height:36px;border-radius:50%;background:var(--y-card);display:grid;place-items:center}',
  P+' .ya-pbar{display:block;height:6px;border-radius:4px;background:var(--y-soft);margin-top:7px;overflow:hidden}',
  P+' .ya-pbar i{display:block;height:100%;width:var(--w);background:var(--y-org);border-radius:4px;animation:yaGrow .8s both;transform-origin:left}',
  /* eski ana sayfa blokları kb'de gizlenir (sadece görünüm) */
  ['#dash','#cz','#divbar','.homehead > .eyebrow','.homehead > #homeh1','.homehead > #homep'].map(function(x){return 'html:root:root:root:root:root:root:root:root[data-yeni="b"] #home.ya-on > '+x}).join(',')+'{display:none!important}',
  '@media (prefers-reduced-motion:reduce){'+P+' *{animation:none!important;transition:none!important}}',
  /* tablet */
  '@media (max-width:1100px){'+P+' .ya-main{grid-template-columns:minmax(0,1fr) 340px}'+P+' .ya-dep{grid-template-columns:150px minmax(0,1fr) 110px}'+P+' .ya-dep .a{display:none}'+P+' .ya-kpi .v{font-size:28px}}',
  /* telefon */
  '@media (max-width:760px){'+
    P+' .ya-head{flex-wrap:wrap;gap:10px;margin-bottom:14px}'+P+' .ya-hx{display:none}'+
    P+' .ya-dnav{margin-left:0;flex:1;min-width:0}'+P+' .ya-dnav .ya-dt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}'+P+' .ya-seg button{padding:7px 11px}'+
    P+' .ya-kpis{grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}'+P+' .ya-kpi{padding:14px;border-radius:18px}'+P+' .ya-kpi .v{font-size:24px}'+P+' .ya-kpi .l,'+P+' .ya-kpi .s{font-size:12.5px}'+
    P+' .ya-main{display:flex;flex-direction:column;gap:14px}'+P+' .ya-col{display:contents}'+
    P+' #ya-ciro{order:1}'+P+' #ya-late{order:2}'+P+' #ya-days{order:3}'+P+' #ya-mc{order:4}'+P+' #ya-avg{order:5}'+P+' .ya-pst{order:6;gap:10px}'+
    P+' .ya-card,'+P+' .ya-pst{width:100%;align-self:stretch}'+P+' .ya-card{padding:16px;border-radius:20px}'+P+' .ya-dt .lg{display:none}'+P+' .ya-dt .sm{display:inline}'+P+' .ya-dnav button{width:28px}'+P+' .ya-dnav .ya-dt{padding:0 2px}'+P+' .ya-avg td+td,'+P+' .ya-avg th+th{padding-left:8px}'+P+' .ya-avg td:first-child i{display:none}'+P+' .ya-tot .v{font-size:36px}'+P+' .ya-tot{gap:4px 14px}'+P+' .ya-tot .d{flex-basis:auto}'+
    P+' .ya-dep{grid-template-columns:minmax(0,1fr) auto;gap:6px 10px;padding:10px 0}'+P+' .ya-dep .ya-tr{grid-column:1 / -1;grid-row:2}'+P+' .ya-dep .a{display:none}'+
    P+' .ya-foot .ya-link{margin-left:0}'+P+' .ya-pe{padding:12px 14px;gap:12px}'+P+' .ya-avg td,'+P+' .ya-avg th{font-size:12.5px}'+P+' .ya-avg td:first-child{white-space:normal;padding-right:6px}'+
  '}'
  ].join("\n");

  var ICO={
    cal:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M3.5 9.5h17M8 2.5v4M16 2.5v4"/>',
    week:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M7 12.5h10M7 16h6"/>',
    month:'<rect x="3.5" y="4.5" width="17" height="16" rx="4"/><path d="M3.5 9.5h17M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01"/>'
  };

  var st={per:"gun",di:null,mon:null}, last="", busyAsk={}, root=null;
  function U(){return window.UDY}
  function on(){return R.getAttribute("data-yeni")==="b"}
  function E(t){return U().fn.esc(t==null?"":t)}
  function TL(v){return U().fn.money(Math.round(v||0))+" ₺"}
  function N(v){return U().fn.fmt(Math.round(v||0))}
  function MN(v){return U().fn.dashMoney(v)}
  function pad(n){return (n<10?"0":"")+n}
  function mkOf(iso){return iso.slice(0,7)}
  function monLast(mk){return mk+"-"+pad(new Date(+mk.slice(0,4),+mk.slice(5,7),0).getDate())}
  function onePl(v){return v.toLocaleString("tr-TR",{maximumFractionDigits:1})}
  function shortDay(iso){var p=iso.split("-").map(Number), d=new Date(p[0],p[1]-1,p[2]); return d.getDate()+" "+U().fn.AY[d.getMonth()].slice(0,3)+" "+d.toLocaleDateString("tr-TR",{weekday:"short"})}
  function dayLbl(iso){var p=iso.split("-").map(Number), d=new Date(p[0],p[1]-1,p[2]); return d.getDate()+" "+U().fn.AY[d.getMonth()]+" "+d.toLocaleDateString("tr-TR",{weekday:"long"})}

  /* bölüm bazlı günlük toplamlar (pmDay) — eksik ay varsa mevcut yükleyiciyi tetikler */
  function sumDays(id,isos,miss){
    var a=0,r=0,D=U().dayTotals;
    isos.forEach(function(iso){var m=D[id+"|"+mkOf(iso)]; if(!m){miss.push(mkOf(iso)); return} var e=m[iso]; if(e){a+=e.a; r+=e.r}});
    return {a:a,r:r};
  }
  function monthSum(id,mk,miss){var m=U().dayTotals[id+"|"+mk], a=0, r=0; if(!m){miss.push(mk); return {a:0,r:0}} Object.keys(m).forEach(function(k){a+=m[k].a; r+=m[k].r}); return {a:a,r:r}}
  function ask(mks){
    var u=[]; mks.forEach(function(m){if(u.indexOf(m)<0&&!busyAsk[m]){busyAsk[m]=1; u.push(m)}});
    if(u.length)try{U().act.loadDash(u)}catch(e){}
  }

  function compute(){
    var u=U(), F=u.fn, today=u.today, mk=F.monthKeyNow(), ls=u.loadState, pend=!(ls.homeOk||ls.full);
    var K={open:0,openAmt:0,late:0,lateAmt:0,shipQ:0,shipA:0,comp:0,cAmt:0,cQty:0,list:[]};
    u.orders.forEach(function(o){
      var c=false; try{c=F.isComplete(o)}catch(e){}
      if(!c&&!o.shipped&&!o.hold&&!o.stk){
        var amt=F.orderTotal(o); K.open++; K.openAmt+=amt; var n=F.daysTo(o.dd);
        if(n!==null&&n<0){K.late++; K.lateAmt+=amt}
        if(n!==null&&n<=7)K.list.push({o:o,n:n,amt:amt});
      }else if(c){var cd=F.completionDateOf(o); if(cd&&cd.slice(0,7)===mk){K.comp++; K.cAmt+=F.orderTotal(o); K.cQty+=F.effQty(o)}}
      F.shLots(o).forEach(function(l){if((l.d||"").slice(0,7)===mk){K.shipQ+=(+l.q||0); K.shipA+=(+l.q||0)*(+o.up||0)}});
    });
    K.list.sort(function(a,b){return a.n-b.n});
    K.pend=pend;
    return K;
  }
  /* siparişin bekleyen ilk aşaması: "kaplama bekliyor" / "montaj %40" */
  function waitTxt(o){
    var F=U().fn, S=U().stages, out="";
    for(var i=0;i<S.length;i++){
      if(!(o.st||[])[i])continue;
      var nd=F.need(o,S[i].sec), dn=0; try{dn=F.doneOf(o.id,S[i].sec).q}catch(e){}
      if(dn<nd){var nm=(S[i].short||S[i].name||S[i].sec||"").toLocaleLowerCase("tr-TR"); out=dn>0?nm+" %"+Math.round(dn/nd*100):nm+" bekliyor"; break}
    }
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
    var F=u.fn, AY=F.AY, today=u.today, nowMk=F.monthKeyNow(), miss=[];
    var yIso=F.isoAdd(today,-1), di=st.di||F.pickDay(); if(di>yIso)di=yIso;
    var per=st.per, secs=u.sections;
    /* dönem */
    var isos, lbl, slbl, title, avgLbl, navDis, monK=st.mon||nowMk;
    var mFirst=function(k){return k+"-01"};
    if(per==="gun"){isos=[di]; lbl=dayLbl(di); title=di===yIso?"Dünün cirosu":"Günün cirosu"; navDis=di>=yIso; slbl=shortDay(di)}
    else if(per==="hafta"){var wm=F.isoWeekMonday(di); isos=F.isoWeekRange(wm); lbl=F.isoWeekLabel(wm).replace(" haftası",""); title="Haftanın cirosu"; navDis=wm>=F.isoWeekMonday(yIso); slbl=lbl}
    else{var ml=monLast(monK); isos=[]; for(var d=mFirst(monK);d<=ml;d=F.isoAdd(d,1))isos.push(d); lbl=AY[+monK.slice(5,7)-1]+" "+monK.slice(0,4); title="Ayın cirosu"; navDis=monK>=nowMk; slbl=lbl}
    var refMk=per==="ay"?monK:mkOf(di), refMon=AY[+refMk.slice(5,7)-1];
    var rFirst=refMk+"-01", rLast=monLast(refMk), rWdTot=F.wdCount(rFirst,rLast), rWdEl=Math.max(1,F.wdCount(rFirst,today<rLast?today:rLast));
    var wkElapsed=1; if(per==="hafta"){var wf=F.isoAdd(F.isoWeekMonday(di),4); wkElapsed=Math.max(1,F.wdCount(F.isoWeekMonday(di),today<wf?today:wf))}
    var rows=secs.map(function(x){
      var cur=sumDays(x.id,isos,miss), ms=monthSum(x.id,refMk,miss), dav=ms.r/rWdEl, tg=u.targets[x.id+"|"+refMk]||{};
      var mark=per==="gun"?dav:per==="hafta"?dav*wkElapsed:(+tg.mr||0);
      return {s:x,a:cur.a,r:cur.r,mark:mark,dav:dav};
    });
    var tot=0, mtot=0, mx=1; rows.forEach(function(r){tot+=r.r; mtot+=r.mark; mx=Math.max(mx,r.r,r.mark)});
    /* KPI */
    var K=compute(), curMon=AY[+nowMk.slice(5,7)-1], pend=K.pend;
    var kpi='<div class="ya-kpis">'+
      '<button type="button" class="ya-kpi dark" data-ya-go="orders|open"><span class="l">Açık sipariş tutarı</span><b class="v">'+(pend?'…':MN(K.openAmt))+'</b><span class="s">'+(pend?'hesaplanıyor':K.open+' açık sipariş')+'</span></button>'+
      '<button type="button" class="ya-kpi'+(K.late?' late':' ok')+'" data-ya-go="orders|late"><span class="l">Termini geçen</span><b class="v">'+(pend?'…':K.late+' sipariş')+'</b><span class="s">'+(pend?'hesaplanıyor':(K.late?TL(K.lateAmt)+' gecikmede':'gecikme yok'))+'</span></button>'+
      '<button type="button" class="ya-kpi" data-ya-go="orders|ship"><span class="l">'+E(curMon)+' gönderilen</span><b class="v">'+MN(K.shipA)+'</b><span class="s">'+N(K.shipQ)+' adet</span></button>'+
      '<button type="button" class="ya-kpi" data-ya-go="orders|done"><span class="l">'+E(curMon)+' tamamlanan</span><b class="v">'+(pend?'…':K.comp+' sipariş')+'</b><span class="s">'+(pend?'hesaplanıyor':MN(K.cAmt)+', '+N(K.cQty)+' adet')+'</span></button></div>';
    /* günün cirosu */
    var loading=miss.length>0, k=mtot>0?tot/mtot:0;
    var cmp=per==="ay"?(mtot>0?'<span class="d'+(k<1?' lo':'')+'">Aylık hedefin %'+Math.round(k*100)+' seviyesinde</span><span class="m">hedef '+TL(mtot)+'</span>':'<span class="m">aylık hedef girilmemiş</span>')
      :(mtot>0?'<span class="d'+(k<1?' lo':'')+'">'+E(refMon)+' ortalamasının '+(k>=1?onePl(k)+' katı':'%'+Math.round(k*100)+' seviyesinde')+'</span><span class="m">ort. '+TL(mtot)+'</span>':'');
    var mkTxt=per==="ay"?"Aylık hedef":per==="hafta"?refMon+" ortalaması (bu hafta)":refMon+" günlük ortalaması";
    var deps=rows.map(function(r,i){
      var w=Math.min(100,r.r/mx*100), m=r.mark>0?'<em style="--m:'+(r.mark/mx*100).toFixed(2)+'%" title="'+E(mkTxt)+': '+TL(r.mark)+'"></em>':'';
      var sty='--c:'+r.s.h1;
      if(!r.r)return '<button type="button" class="ya-dep off" data-ya-go="sec:'+r.s.id+'" style="'+sty+'"><span class="n"><i></i>'+E(r.s.name)+'</span><span class="ya-tr">'+m+'</span><span class="c">'+(loading?'…':'Kayıt yok')+'</span><span class="a">'+(r.mark>0?'ort. '+TL(r.mark):'')+'</span></button>';
      return '<button type="button" class="ya-dep" data-ya-go="sec:'+r.s.id+'" style="'+sty+'"><span class="n"><i></i>'+E(r.s.name)+'</span><span class="ya-tr"><i class="'+(r.mark>0&&r.r>=r.mark?'over':'')+'" style="--w:'+w.toFixed(2)+'%;--dl:'+(i*70)+'ms"></i>'+m+'</span><b class="c">'+TL(r.r)+'</b><span class="a">'+N(r.a)+' adet</span></button>';
    }).join("");
    var segB=function(v,t){return '<button type="button" data-ya-per="'+v+'" aria-pressed="'+(per===v)+'">'+t+'</button>'};
    var head='<div class="ya-head"><div class="ya-hx"><div class="ya-h1"><b>'+E(greet())+'</b></div><div class="ya-sub">'+E(subLine(rWdEl,refMon,per))+'</div></div>'+
      '<div class="ya-dnav"><button type="button" data-ya-step="-1" aria-label="Önceki">‹</button><span class="ya-dt"><b class="lg">'+E(lbl)+'</b><b class="sm">'+E(slbl)+'</b></span><button type="button" data-ya-step="1" aria-label="Sonraki"'+(navDis?' disabled':'')+'>›</button></div>'+
      '<div class="ya-seg" role="group" aria-label="Dönem">'+segB("gun","Gün")+segB("hafta","Hafta")+segB("ay","Ay")+'</div></div>';
    var ciro='<section class="ya-card" id="ya-ciro"><div class="ya-ch"><b class="t">'+E(title)+'</b><span class="m">bölüm bölüm</span></div>'+
      '<div class="ya-tot"><b class="v">'+(loading&&!tot?'…':N(tot))+'<small>₺</small></b>'+(loading?'<span class="m">yükleniyor</span>':cmp)+'</div>'+deps+
      '<div class="ya-foot"><span><i style="width:14px;height:8px;background:var(--y-ink);border-radius:4px"></i>'+(per==="gun"?"Gün":per==="hafta"?"Hafta":"Ay")+'</span><span><i style="width:2px;height:14px;background:var(--y-org)"></i>'+E(mkTxt)+'</span><button type="button" class="ya-link" data-ya-go="prod">Bölümler ›</button></div></section>';
    /* bölüm ortalamaları (bu ay / bu hafta) */
    var wMon=F.isoWeekMonday(today), wFri=F.isoAdd(wMon,4), wWd=Math.max(1,F.wdCount(wMon,today<wFri?today:wFri)), nFirst=nowMk+"-01", nLast=monLast(nowMk), nWdEl=Math.max(1,F.wdCount(nFirst,today<nLast?today:nLast));
    var avgRows=secs.map(function(x){
      var ms=monthSum(x.id,nowMk,miss), ws=sumDays(x.id,F.isoWeekRange(wMon),miss), ma=ms.r/nWdEl, wa=ws.r/wWd, f=ma>0?Math.round((wa-ma)/ma*100):null;
      return '<tr data-ya-go="sec:'+x.id+'" style="--c:'+x.h1+'"><td><i></i>'+E(x.name)+'</td><td>'+TL(ma)+'</td><td>'+(ws.r?TL(wa):'—')+'</td><td class="'+(f===null?'':f>0?'up':f<0?'dn':'')+'">'+(f===null?'—':(f>0?'+':'')+f+'%')+'</td></tr>';
    }).join("");
    var avg='<section class="ya-card" id="ya-avg"><div class="ya-ch"><b class="t">Bölümlerin günlük ortalama cirosu</b></div><table class="ya-avg"><thead><tr><th>Bölüm</th><th>'+E(curMon)+'</th><th>Bu hafta</th><th>Fark</th></tr></thead><tbody>'+avgRows+'</tbody></table></section>';
    /* iş günü */
    var wDay=Math.min(5,Math.max(1,((new Date(+today.slice(0,4),+today.slice(5,7)-1,+today.slice(8,10)).getDay()+6)%7)+1));
    var seg=function(n,f){var h=''; for(var i=0;i<n;i++)h+='<i style="--k:'+i+'" class="'+(i<f-1?'f':i===f-1?'t':'')+'"></i>'; return '<div class="ya-s23" style="grid-template-columns:repeat('+n+',1fr)">'+h+'</div>'};
    var nWdTot=F.wdCount(nFirst,nLast), ms=u.mesai;
    var days='<section class="ya-card" id="ya-days"><div class="ya-ch"><b class="t">İş günü</b><span class="r">ayın '+(+today.slice(8,10))+'. günü</span></div>'+
      '<div class="ya-row"><b>'+nWdEl+' / '+nWdTot+'</b><span>'+E(curMon)+', '+Math.max(0,nWdTot-nWdEl)+' iş günü kaldı</span></div>'+seg(nWdTot,nWdEl)+
      '<div class="ya-row"><b>'+wDay+' / 5</b><span>bu hafta'+(wDay===5?', son iş günü':'')+'</span></div>'+seg(5,wDay)+
      (ms&&ms.tot!==null&&ms.tot!==undefined?'<button type="button" class="ya-mesai" data-ya-go="staff|mesai"><span>'+E(curMon)+' mesai</span><span><b>'+E(F.fmtHM(ms.tot))+' saat</b>'+(ms.who?', '+ms.who+' kişi':'')+'</span></button>':'')+'</section>';
    /* makineler */
    var M=u.machines||[], mc='';
    if(M.length){
      var bad=M.filter(function(m){return F.macFault(m)});
      mc='<section class="ya-card" id="ya-mc"><div class="ya-ch"><b class="t">Makineler</b><span class="r"><button type="button" class="ya-link" data-ya-go="fab">Sanal fabrika</button></span></div>'+
        '<div class="ya-row"><b>'+(M.length-bad.length)+' / '+M.length+'</b><span>'+(bad.length?bad.length+' makine arızada':'hepsi çalışır durumda')+'</span></div>'+
        '<div class="ya-mcs">'+M.map(function(m){return '<button type="button" class="'+(F.macFault(m)?'bad':'')+'" data-ya-mc="'+E(m.id)+'" title="'+E(m.name)+(F.macFault(m)?' · arızada':'')+'" aria-label="'+E(m.name)+'"></button>'}).join("")+'</div>'+
        '<div class="ya-mcl"><span><i style="background:var(--y-ink)"></i>Çalışıyor</span><span><i style="background:var(--y-red)"></i>Arızada</span></div>'+
        (bad.length?'<div class="ya-mcbad">'+bad.slice(0,3).map(function(m){return '<button type="button" data-ya-mc="'+E(m.id)+'"><span>'+E(m.name)+'</span><span>'+(m.faultNote?E(String(m.faultNote).slice(0,28)):'arızada')+'</span></button>'}).join("")+'</div>':'')+'</section>';
    }
    /* termine dikkat */
    var L=K.list.slice(0,5), late='<section class="ya-card" id="ya-late"><div class="ya-ch"><b class="t">Termine dikkat</b><span class="r"><button type="button" class="ya-link" data-ya-go="orders">Tüm siparişler</button></span></div>';
    if(pend)late+='<div class="ya-empty">Hesaplanıyor…</div>';
    else if(!L.length)late+='<div class="ya-empty">Önümüzdeki 7 günde termini gelen ya da geciken sipariş yok.</div>';
    else late+=L.map(function(x){
      var o=x.o, n=x.n, cls=n<0?'':n===0?' today':' soon', g=n<0?(-n)+' gün':n===0?'Bugün':n+' gün', w=waitTxt(o);
      var sub=n<0?'Gecikti'+(w?', '+w:''):(n===0?'Termin bugün':'Termine kalan')+(w&&n>=0?' · '+w:'');
      return '<button type="button" class="ya-lt'+cls+'" data-ya-ord="'+E(o.id)+'"><span class="g">'+g+'</span><span class="mu">'+E(o.cust||"Müşteri yok")+'</span><b class="tt">'+(x.amt?TL(x.amt):N(o.qty)+' adet')+'</b><span class="x">'+E(sub)+'</span><span class="no">'+E(F.oTi(o))+'</span></button>';
    }).join("")+(K.list.length>5?'<button type="button" class="ya-more" data-ya-go="orders|late">+'+(K.list.length-5)+' sipariş daha ›</button>':'');
    late+='</section>';
    /* planlar */
    function pbox(scope,ttl,empty,ico){
      var p=null; try{p=F.planSum(scope)}catch(e){}
      if(p&&p.tq){
        return '<button type="button" class="ya-pe has" data-ya-go="plans|'+scope+'"><span class="ya-ring'+(p.pc>=100?' full':'')+'" style="--p:'+Math.min(100,p.pc)+'"><span>%'+p.pc+'</span></span><span class="tx"><b>'+ttl+'</b><span class="m">'+N(p.dq)+' / '+N(p.tq)+' adet · '+p.rows.length+' bölüm'+(p.tp?' · '+TL(p.dr):'')+'</span><span class="ya-pbar"><i style="--w:'+Math.min(100,p.pc)+'%"></i></span></span></button>';
      }
      return '<button type="button" class="ya-pe" data-ya-go="plans|'+scope+'"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">'+ICO[ico]+'</svg></span><span class="tx"><b>'+ttl+'</b><span class="m">'+E(empty)+'</span></span><span class="b2">'+(scope==="day"?'Plan ekle':'Planlar')+'</span></button>';
    }
    var tDay=+today.slice(8,10), wLbl=F.isoWeekLabel(wMon);
    var plans='<div class="ya-pst">'+pbox("day","Günlük plan",tDay+" "+curMon+" için plan girilmemiş","cal")+pbox("week","Haftalık plan",wLbl+" boş","week")+pbox("month","Aylık plan",curMon+" için plan girilmemiş","month")+'</div>';
    var html=head+kpi+'<div class="ya-main"><div class="ya-col">'+ciro+avg+mc+'</div><div class="ya-col">'+days+late+plans+'</div></div>';
    if(miss.length)ask(miss);
    if(html===last)return; last=html; root.innerHTML=html;
  }
  function greet(){
    var u=U(), g=u.fn.greet(), nm=""; try{nm=((u.user&&u.user.name)||"").trim().split(/\s+/)[0]}catch(e){}
    return g+(nm?", "+nm:"");
  }
  function subLine(el,mon,per){
    var u=U(), dv=(u.div&&u.div.info&&u.div.info.name)||"";
    return (dv?dv+" bölümü, ":"")+mon+" ayının "+el+". iş günü";
  }
  function click(e){
    var u=U(), t=e.target.closest("[data-ya-per],[data-ya-step],[data-ya-go],[data-ya-ord],[data-ya-mc]"); if(!t||!root.contains(t))return;
    if(t.dataset.yaPer){st.per=t.dataset.yaPer; render(); return}
    if(t.dataset.yaStep){
      if(t.disabled)return; var s=+t.dataset.yaStep, F=u.fn, y=F.isoAdd(u.today,-1);
      if(st.per==="ay"){var k=st.mon||F.monthKeyNow(), d=new Date(+k.slice(0,4),+k.slice(5,7)-1+s,1), nk=d.getFullYear()+"-"+pad(d.getMonth()+1); if(nk>F.monthKeyNow())return; st.mon=nk===F.monthKeyNow()?null:nk}
      else{var cur=st.di||F.pickDay(), nx=F.isoAdd(cur,s*(st.per==="hafta"?7:1)); if(nx>y){if(st.per==="hafta"&&cur<y)nx=y; else return} st.di=nx}
      render(); return;
    }
    if(t.dataset.yaOrd){u.act.openOrder(t.dataset.yaOrd); return}
    if(t.dataset.yaMc){u.act.openMachine(t.dataset.yaMc); return}
    var g=(t.dataset.yaGo||"").split("|"); u.act.go(g[0],g[1]||"");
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
