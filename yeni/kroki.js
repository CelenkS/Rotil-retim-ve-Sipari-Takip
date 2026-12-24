/* yeni/kroki.js — Yeni · Sakin (deneme) [html data-yeni="b"]: günlük kroki + makine paneli. SADECE GÖRÜNÜM.
   - Uygulamanın çizdiği sheet'i (sheetMode floorsec / floorall / macdetail) okur, kendi düzenini #sheet'in en başına koyar,
     orijinal içeriği gizler. Veri yazmaz, hesap yapmaz.
   - Eylemler: orijinal düğmeler/alanlar (Gün/Hafta, ‹ ›, durum, bölüm, ürün grubu, adet, kaldır, not, operatör, Ürün ekle…)
     yeni düzenin içine TAŞINIR. Uygulamanın #sheet üzerindeki olay dinleyicileri olduğu gibi çalışır. Kroki kutusuna
     dokunmak gizli orijinal kutuya tıklar.
   - "Klasik görünüm" bağlantısı bu oturumda eski görünüme döndürür. data-yeni="b" kalkınca hiçbir şey yapmaz. */
(function(){
  "use strict";
  if(window.__ykKroki)return; window.__ykKroki=1;
  var R=document.documentElement, KEY="yk_klasik";
  function $(id){return document.getElementById(id)}
  function klasik(){try{return sessionStorage.getItem(KEY)==="1"}catch(e){return false}}
  function setKlasik(v){try{if(v)sessionStorage.setItem(KEY,"1"); else sessionStorage.removeItem(KEY)}catch(e){}}
  function on(){return R.getAttribute("data-yeni")==="b"}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]})}
  function txt(el){return el?el.textContent.replace(/\s+/g," ").trim():""}
  function num(s){var m=String(s||"").replace(/\./g,"").replace(",",".").match(/-?\d+(\.\d+)?/); return m?+m[0]:0}
  function nf(n){try{return Math.round(n).toLocaleString("tr-TR")}catch(e){return String(Math.round(n))}}
  function low(s){return String(s||"").replace(/İ/g,"i").replace(/I/g,"ı").toLocaleLowerCase("tr")}
  function U(){return window.UDY||null}
  function ini(n){var p=String(n||"").trim().split(/\s+/).filter(Boolean); return ((p[0]||"").charAt(0)+(p[1]||"").charAt(0)).toLocaleUpperCase("tr")||"?"}
  function mode(){var o=$("ov"); return o&&!o.hidden?(o.getAttribute("data-sm")||""):""}
  function isPhone(){return window.matchMedia&&window.matchMedia("(max-width: 760px)").matches}

  /* ---------- makine / operatör (salt okunur köprü) ---------- */
  function macFor(label){
    var u=U(), M=(u&&u.machines)||[];
    return M.filter(function(m){return m.floorSlot===label})[0]||M.filter(function(m){return !m.floorSlot&&low(m.name)===low(label)})[0]||null;
  }
  function opsOf(m){var u=U(); if(!m||!u)return []; return (u.employees||[]).filter(function(e){return (e.machines||[]).indexOf(m.id)>-1})}
  function custOf(code){var u=U(); if(!u||!code)return ""; var o=(u.orders||[]).filter(function(x){return x.code===code})[0]; return o?(o.cust||""):""}

  /* ---------- kroki kutularını oku ---------- */
  function readBox(b){
    var c=b.className, d={label:b.getAttribute("data-floor")||""};
    d.st=/\bfx-bad\b/.test(c)?"bad":/\bfx-none\b/.test(c)?"none":/\bfx-warn\b/.test(c)?"warn":/\bfx-ok\b/.test(c)?"ok":"idle";
    var cd=b.querySelector(".fbx-code");
    if(cd){var sp=cd.querySelector("sup"); d.extra=sp?txt(sp):""; d.code=txt(cd).replace(d.extra,"").trim()}
    d.sec=txt(b.querySelector(".fbx-sec"));
    var im=b.querySelector("img.fbx-img"); d.img=im?im.getAttribute("src"):"";
    d.plan=0; d.done=0; d.rem=null; d.nOrd=0;
    [].forEach.call(b.querySelectorAll(".fbx-nums > span"),function(s){
      var k=low(txt(s.querySelector("small"))), v=txt(s.querySelector("b"));
      if(k.indexOf("plan")===0)d.plan=num(v); else if(k.indexOf("yap")===0)d.done=num(v); else if(k.indexOf("kal")===0)d.rem=v==="✓"?0:num(v); else if(k.indexOf("sipar")===0)d.nOrd=num(v);
    });
    d.pct=d.plan>0?Math.min(100,Math.round(d.done/d.plan*100)):0;
    d.note=txt(b.querySelector(".fbx-note"));
    d.flt=txt(b.querySelector(".fbx-ft")); d.fltAgo=txt(b.querySelector(".fbx-flt small"));
    var gc=String(b.style.gridColumn||"").match(/\d+/), gr=String(b.style.gridRow||"").match(/\d+/);
    d.col=gc?+gc[0]:0; d.row=gr?+gr[0]:0;
    var sc=String(b.style.gridColumn||"").match(/span\s*(\d+)/), sr=String(b.style.gridRow||"").match(/span\s*(\d+)/);
    d.cs=sc?+sc[1]:1; d.rs=sr?+sr[1]:1;
    d.m=macFor(d.label); d.ops=opsOf(d.m);
    d.cust=custOf(d.code);
    return d;
  }
  function groupOf(l){
    var s=low(l);
    if(/^cnc\s*\d/.test(s))return 0;
    if(/pres/.test(s))return 1;
    if(/testere|poligon/.test(s))return 2;
    return 3;
  }
  var GN=["CNC hattı","Presler","Poligon ve testere","Diğer makineler"];
  function stLbl(d){return {ok:"çalışıyor",warn:"çalışıyor, plan yok",idle:"boş",bad:"arızalı",none:"makine tanımlı değil"}[d.st]}

  function tileHtml(d,sel){
    var cls="yk-t is-"+d.st+(sel?" is-sel":"")+(d.plan>0&&d.pct>=100?" is-fin":"");
    var ops=d.ops.slice(0,3).map(function(e){return '<em title="'+esc(e.name)+'">'+esc(ini(e.name))+'</em>'}).join("")+(d.ops.length>3?'<em>+'+(d.ops.length-3)+'</em>':'');
    var h='<div class="'+cls+'"><button type="button" class="yk-tb" data-yk-open="'+esc(d.label)+'" aria-label="'+esc(d.label+", "+stLbl(d)+(d.code?", "+d.code:"")+(d.plan?", "+nf(d.done)+" / "+nf(d.plan):""))+'">'+
      '<span class="yk-th"><i class="yk-dot" aria-hidden="true"></i><b class="yk-tn">'+esc(d.label)+'</b>'+(ops?'<span class="yk-ops" aria-hidden="true">'+ops+'</span>':'')+'</span>';
    if(d.st==="bad"){
      h+='<span class="yk-tf"><b>Arızalı.</b> '+esc(d.flt||"Arıza notu girilmemiş")+'</span>'+(d.fltAgo?'<span class="yk-tm">'+esc(d.fltAgo)+'</span>':'');
    }else if(d.st==="none"){
      h+='<span class="yk-tm">Makine tanımlı değil</span><span class="yk-tadd">+ Makine oluştur</span>';
    }else if(d.code){
      h+='<span class="yk-tj"><b>'+esc(d.code)+'</b>'+(d.extra?'<sup>'+esc(d.extra)+'</sup>':'')+'<span>'+esc([d.sec,d.cust].filter(Boolean).join(" · "))+'</span></span>';
      if(d.plan>0){
        h+='<span class="yk-bar" aria-hidden="true"><i style="width:'+d.pct+'%"></i></span>'+
          '<span class="yk-tq"><span><b>'+nf(d.done)+'</b> / '+nf(d.plan)+'</span><span>'+(d.pct>=100?'plan bitti':'%'+d.pct)+'</span></span>';
      }else if(d.st==="warn"){
        h+='<span class="yk-tw">Bugün için plan yok</span>';
      }else if(!d.done){
        h+='<span class="yk-tw">Aktif iş · bugün için plan yok</span>';
      }else{
        h+='<span class="yk-bar is-free" aria-hidden="true"><i style="width:100%"></i></span><span class="yk-tq"><span><b>'+nf(d.done)+'</b> yapıldı</span><span>plansız</span></span>';
      }
    }else{
      h+='<span class="yk-tm">Bugün iş yok</span>';
    }
    h+='</button>';
    if(d.st==="idle"||d.st==="warn")h+='<button type="button" class="yk-ata" data-yk-ata="'+esc(d.label)+'">+ İş ata</button>';
    return h+'</div>';
  }
  function mapHtml(list,selLabel){
    var gs=[[],[],[],[]];
    list.forEach(function(d){gs[groupOf(d.label)].push(d)});
    gs[0].sort(function(a,b){return num(a.label)-num(b.label)});
    for(var i=1;i<4;i++)gs[i].sort(function(a,b){return (a.row-b.row)||(a.col-b.col)});
    return '<div class="yk-groups">'+gs.map(function(g,i){
      if(!g.length)return "";
      var run=g.filter(function(d){return d.st==="ok"||d.st==="warn"}).length, real=g.filter(function(d){return d.st!=="none"}).length;
      return '<section class="yk-g'+(i===0?' is-wide':'')+'"><header><b>'+GN[i]+'</b><span>'+run+' / '+real+' çalışıyor</span></header><div class="yk-tiles">'+g.map(function(d){return tileHtml(d,d.label===selLabel)}).join("")+'</div></section>';
    }).join("")+'</div>'+
    '<div class="yk-leg" aria-hidden="true"><span><i class="yk-dot ok"></i>Çalışıyor</span><span><i class="yk-dot idle"></i>Boş</span><span><i class="yk-dot bad"></i>Arızalı</span><span>Çubuk: bugünkü plana göre yapılan</span></div>';
  }

  /* ---------- YERLEŞİM (fabrika krokisi, üstten görünüş) ----------
     Makineler krokideki gerçek yerlerinde (FLOOR_CIVATA: col/row/cs/rs) çizilir. Hem bu kroki penceresi hem Planlar ›
     Kroki / makine planı aynı yardımcıyı kullanır (window.__ykYer). Görünüm seçimi (Yerleşim / Türe göre) localStorage'da
     saklanır; ilk açılışta Yerleşim. Yalnızca görünüm: veri yazmaz. */
  var YER=(function(){
    var KEY="ud_kroki_gorunum", CW=116, RH=100, GAP=14, PAD=18, mem={};
    function view(){try{return localStorage.getItem(KEY)==="tur"?"tur":"yer"}catch(e){return "yer"}}
    function setView(v){try{localStorage.setItem(KEY,v==="tur"?"tur":"yer")}catch(e){}}
    var IC_Y='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="2.5" width="15" height="15" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="5" width="3" height="6" rx=".8" fill="currentColor"/><rect x="10" y="5" width="5" height="3" rx=".8" fill="currentColor"/><rect x="10" y="11" width="5" height="4" rx=".8" fill="currentColor"/></svg>';
    var IC_T='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="2.5" y="3" width="15" height="4" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="2.5" y="9" width="15" height="4" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2.5 16.5h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    function toggle(cur,alt){
      return '<div class="yy-seg" role="group" aria-label="Görünüm"><button type="button" data-yk-gor="yer" aria-pressed="'+(cur==="yer")+'">'+IC_Y+'<span>Yerleşim</span></button>'+
        '<button type="button" data-yk-gor="tur" aria-pressed="'+(cur!=="yer")+'">'+IC_T+'<span>'+esc(alt||"Türe göre")+'</span></button></div>';
    }
    function zoneOf(l){var s=low(l); if(/pres/.test(s))return "Preshane"; if(/testere/.test(s))return "Testereler"; if(/^cnc\s*\d/.test(s))return "CNC tezgâhları"; if(/matkap|erozyon|freze|poligon/.test(s))return "Matkap · poligon · erozyon"; return ""}
    /* Aynı türden yan yana duran makineleri bölge olarak çerçevele: yakın kümeler birleşir, başka bölgenin makinesini içine alacaksa birleşmez. */
    function zones(cells){
      var cl=[];
      cells.forEach(function(c){var z=zoneOf(c.label); if(z)cl.push({z:z,c0:c.col,c1:c.col+c.cs-1,r0:c.row,r1:c.row+c.rs-1,n:1})});
      function foreign(b,z){return cells.some(function(c){var zz=zoneOf(c.label); if(!zz||zz===z)return false; var c1=c.col+c.cs-1, r1=c.row+c.rs-1; return c.col<=b.c1&&c1>=b.c0&&c.row<=b.r1&&r1>=b.r0})}
      var again=true;
      while(again){again=false;
        for(var i=0;i<cl.length&&!again;i++)for(var j=i+1;j<cl.length&&!again;j++){
          var a=cl[i], b=cl[j]; if(a.z!==b.z)continue;
          var gx=Math.max(0,Math.max(a.c0,b.c0)-Math.min(a.c1,b.c1)-1), gy=Math.max(0,Math.max(a.r0,b.r0)-Math.min(a.r1,b.r1)-1);
          if(gx>1||gy>1)continue;
          var m={z:a.z,c0:Math.min(a.c0,b.c0),c1:Math.max(a.c1,b.c1),r0:Math.min(a.r0,b.r0),r1:Math.max(a.r1,b.r1),n:a.n+b.n};
          if(foreign(m,m.z))continue;
          cl.splice(j,1); cl[i]=m; again=true;
        }
      }
      return cl.filter(function(b){return b.n>1});
    }
    function dims(cells){var C=1,Rw=1; cells.forEach(function(c){C=Math.max(C,c.col+c.cs-1); Rw=Math.max(Rw,c.row+c.rs-1)}); return {C:C,R:Rw,W:C*CW+(C-1)*GAP+2*PAD,H:Rw*RH+(Rw-1)*GAP+2*PAD}}
    /* cells: [{label,col,row,cs,rs,html,cls}] — html kutunun içi (düğmeler dahil) */
    function html(cells,o){
      o=o||{}; var d=dims(cells);
      var zs=zones(cells).map(function(b){return '<div class="yy-z" style="grid-column:'+b.c0+' / '+(b.c1+1)+';grid-row:'+b.r0+' / '+(b.r1+1)+'"><span>'+esc(b.z)+'</span></div>'}).join("");
      var cs=cells.map(function(c){return '<div class="yy-cell'+(c.cs<c.rs?' is-v':'')+(c.cs<2&&/\S{9,}/.test(c.label||"")?' is-long':'')+(c.cls?' '+c.cls:'')+'" style="grid-column:'+c.col+' / span '+c.cs+';grid-row:'+c.row+' / span '+c.rs+'">'+c.html+'</div>'}).join("");
      return '<div class="yy" data-yy="'+esc(o.id||"")+'" data-w="'+d.W+'" data-h="'+d.H+'">'+
        '<div class="yy-bar"><div class="yy-bt"><b>'+esc(o.title||"Atölye krokisi")+'</b><span>'+esc(o.sub||"Makineler fabrikadaki yerlerinde")+'</span></div>'+
        '<div class="yy-zm" role="group" aria-label="Yakınlaştırma"><button type="button" data-yy-z="out" aria-label="Uzaklaştır">−</button><output class="yy-pct" aria-live="polite">100%</output><button type="button" data-yy-z="in" aria-label="Yakınlaştır">+</button><button type="button" class="yy-fit" data-yy-z="fit">Sığdır</button></div></div>'+
        '<div class="yy-vp" tabindex="0" aria-label="Kroki: kaydırarak gezin, iki parmakla yakınlaştırın"><div class="yy-cv" style="width:'+d.W+'px;height:'+d.H+'px">'+
        '<div class="yy-fl" style="width:'+d.W+'px;height:'+d.H+'px;padding:'+PAD+'px;grid-template-columns:repeat('+d.C+','+CW+'px);grid-template-rows:repeat('+d.R+','+RH+'px);gap:'+GAP+'px;background-size:'+(CW+GAP)+'px '+(RH+GAP)+'px;background-position:'+(PAD-GAP/2)+'px '+(PAD-GAP/2)+'px">'+zs+cs+'</div></div></div>'+
        (o.foot||"")+'</div>';
    }
    function phone(){return window.matchMedia&&window.matchMedia("(max-width: 760px)").matches}
    function fitS(yy){var vp=yy.querySelector(".yy-vp"), W=+yy.getAttribute("data-w")||1; var w=(vp&&vp.clientWidth)||W; return Math.min(1,Math.max(.15,(w-2)/W))}
    function apply(yy,s,anchor,user){
      var vp=yy.querySelector(".yy-vp"), cv=yy.querySelector(".yy-cv"), fl=yy.querySelector(".yy-fl"); if(!vp||!cv||!fl)return;
      var W=+yy.getAttribute("data-w"), H=+yy.getAttribute("data-h"), mn=Math.min(fitS(yy),.3), old=yy.__s||1;
      s=Math.max(mn,Math.min(1.6,s));
      var ax=anchor?anchor.x:vp.clientWidth/2, ay=anchor?anchor.y:vp.clientHeight/2, cx=(vp.scrollLeft+ax)/old, cy=(vp.scrollTop+ay)/old;
      yy.__s=s; cv.style.width=Math.round(W*s)+"px"; cv.style.height=Math.round(H*s)+"px"; fl.style.transform="scale("+s+")";
      yy.classList.toggle("is-sm",s<.6);
      var p=yy.querySelector(".yy-pct"); if(p)p.value=p.textContent=Math.round(s*100)+"%";
      if(anchor!==false){vp.scrollLeft=cx*s-ax; vp.scrollTop=cy*s-ay}
      var id=yy.getAttribute("data-yy"); if(id&&user)mem[id]={s:s,user:true};
    }
    function first(yy){var f=fitS(yy); return phone()?Math.max(f,.72):f}
    function mount(root){
      if(!root)return; [].forEach.call(root.querySelectorAll(".yy"),function(yy){
        if(yy.__m)return; yy.__m=1;
        var id=yy.getAttribute("data-yy"), m=mem[id]||{}, vp=yy.querySelector(".yy-vp");
        yy.__s=1; apply(yy,m.user?m.s:first(yy),false,false);
        if(m.sl!=null){vp.scrollLeft=m.sl; vp.scrollTop=m.st}
        vp.addEventListener("scroll",function(){var q=mem[id]=mem[id]||{}; q.sl=vp.scrollLeft; q.st=vp.scrollTop},{passive:true});
        var p0=null;
        function dist(a,b){return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1}
        vp.addEventListener("touchstart",function(e){if(e.touches.length===2){var a=e.touches[0],b=e.touches[1]; p0={d:dist(a,b),s:yy.__s}}},{passive:true});
        vp.addEventListener("touchmove",function(e){if(!p0||e.touches.length!==2)return; e.preventDefault(); var a=e.touches[0],b=e.touches[1], r=vp.getBoundingClientRect(); apply(yy,p0.s*dist(a,b)/p0.d,{x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top},true)},{passive:false});
        vp.addEventListener("touchend",function(e){if(e.touches.length<2)p0=null},{passive:true});
        vp.addEventListener("wheel",function(e){if(!e.ctrlKey&&!e.metaKey)return; e.preventDefault(); var r=vp.getBoundingClientRect(); apply(yy,yy.__s*(e.deltaY<0?1.1:1/1.1),{x:e.clientX-r.left,y:e.clientY-r.top},true)},{passive:false});
      });
    }
    document.addEventListener("click",function(e){
      var b=e.target&&e.target.closest&&e.target.closest("[data-yy-z]"); if(!b)return;
      var yy=b.closest(".yy"); if(!yy)return; e.preventDefault(); e.stopPropagation();
      var z=b.getAttribute("data-yy-z"), id=yy.getAttribute("data-yy");
      if(z==="fit"){var f=fitS(yy); apply(yy,f,false,true); var vp=yy.querySelector(".yy-vp"); vp.scrollLeft=0; vp.scrollTop=0; if(id)mem[id]={s:f,user:true}; return}
      apply(yy,yy.__s*(z==="in"?1.2:1/1.2),null,true);
    },true);
    window.addEventListener("resize",function(){clearTimeout(mount.t); mount.t=setTimeout(function(){[].forEach.call(document.querySelectorAll(".yy"),function(yy){var id=yy.getAttribute("data-yy"); if(!(mem[id]&&mem[id].user))apply(yy,first(yy),false,false); else apply(yy,yy.__s,false,false)})},150)});
    /* ortak stil: hem #sheet (bu dosya) hem #ypl (plan.js) içinde aynı görünsün diye iki yüksek öncelikli önekle yazılır */
    function css(){
      var X=['html:root:root:root:root:root:root:root:root[data-yeni="b"] #sheet','html:root:root:root:root:root:root:root:root[data-yeni="b"] #ypl'], out=[];
      var R0=[
      ' .yy{--yy-ink:#1d1c1a;--yy-mut:#77736c;--yy-line:#e2ded8;--yy-card:#fbfaf8;--yy-blue:#2f5fd8;--yy-red:#d6452c;--yy-green:#2e9a5a;--yy-org:#b8661a;min-width:0;max-width:100%;color:var(--yy-ink)}',
      ' .yy *{box-sizing:border-box}',
      ' .yy-seg{display:inline-flex;gap:4px;background:#e6e3dd;border-radius:14px;padding:4px;flex:none}',
      ' .yy-seg button{display:inline-flex!important;align-items:center;gap:7px;min-height:44px!important;height:auto!important;padding:0 14px!important;border-radius:11px!important;border:0!important;background:transparent!important;color:#3a3835!important;font-size:14px!important;box-shadow:none!important;width:auto!important;margin:0!important;cursor:pointer;white-space:nowrap}',
      ' .yy-seg button svg{width:17px;height:17px;flex:none}',
      ' .yy-seg button[aria-pressed="true"]{background:#fff!important;color:var(--yy-ink,#1d1c1a)!important;box-shadow:0 1px 3px rgba(29,28,26,.14)!important}',
      ' .yy-seg button[aria-pressed="true"] svg{color:#2f5fd8}',
      ' .yy-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 10px}',
      ' .yy-bt{min-width:0;margin-right:auto}',
      ' .yy-bt b{display:block;font-size:15px}',
      ' .yy-bt span{display:block;color:var(--yy-mut);font-size:13px;margin-top:2px}',
      ' .yy-zm{display:flex;align-items:center;gap:4px;background:#fff;border:1px solid var(--yy-line);border-radius:14px;padding:3px}',
      ' .yy-zm button{min-width:44px!important;width:auto!important;height:44px!important;min-height:44px!important;border-radius:11px!important;border:0!important;background:transparent!important;color:var(--yy-ink)!important;font-size:20px!important;padding:0 10px!important;box-shadow:none!important;margin:0!important;display:grid!important;place-items:center;cursor:pointer}',
      ' .yy-zm button:hover{background:#f3f1ed!important}',
      ' .yy-zm .yy-fit{font-size:14px!important;color:var(--yy-blue)!important;padding:0 12px!important}',
      ' .yy-pct{min-width:48px;text-align:center;font-size:13px;color:var(--yy-mut);font-variant-numeric:tabular-nums}',
      ' .yy-vp{position:relative;overflow:auto;border-radius:18px;border:1px solid var(--yy-line);background:#e9e6e0;overscroll-behavior:contain;touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;width:100%;max-width:100%;contain:inline-size}',
      ' .yy-vp:focus-visible{outline:2px solid var(--yy-blue);outline-offset:2px}',
      ' .yy-cv{position:relative}',
      ' .yy-fl{position:absolute;left:0;top:0;display:grid;transform-origin:0 0;box-sizing:border-box;background-color:#f1efea;background-image:radial-gradient(circle,rgba(29,28,26,.13) 1.2px,transparent 1.6px)}',
      ' .yy-z{position:relative;margin:-8px;border:1.5px dashed rgba(29,28,26,.2);border-radius:20px;background:rgba(255,255,255,.42);pointer-events:none;z-index:0}',
      ' .yy-z span{position:absolute;left:12px;top:-11px;background:#f1efea;padding:1px 8px;border-radius:8px;font-size:12px;color:#5b5750;white-space:nowrap;letter-spacing:.02em}',
      ' .yy-cell{position:relative;z-index:1;min-width:0;min-height:0}',
      ' .yy-t{position:relative;width:100%;height:100%}',
      ' .yy-tb{display:flex!important;flex-direction:column;gap:5px;width:100%!important;height:100%!important;min-height:0!important;margin:0!important;text-align:left;background:#fff!important;border:1px solid var(--yy-line)!important;border-radius:14px!important;padding:9px 10px 9px 12px!important;color:var(--yy-ink)!important;box-shadow:0 1px 2px rgba(29,28,26,.06)!important;overflow:hidden;cursor:pointer;position:relative;font-size:13px!important;line-height:1.25!important}',
      ' .yy-tb::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--yy-c,#cfcac2)}',
      ' .yy-tb:hover{border-color:#bdb7ae!important;box-shadow:0 4px 14px rgba(29,28,26,.12)!important}',
      ' .yy-t.is-ok{--yy-c:#2e9a5a}.yy-t.is-warn{--yy-c:#e8892b}.yy-t.is-bad{--yy-c:#d6452c}.yy-t.is-idle{--yy-c:#cfcac2}',
      ' .yy-t.is-ok .yy-tb{background:#f4faf6!important}',
      ' .yy-t.is-bad .yy-tb{background:#fbeae6!important;border-color:#efc2b7!important}',
      ' .yy-t.is-idle .yy-tb{background:#fff!important}',
      ' .yy-t.is-none .yy-tb{background:transparent!important;border:1.5px dashed #cbc6be!important;box-shadow:none!important;color:var(--yy-mut)!important}',
      ' .yy-t.is-none .yy-tb::before{display:none}',
      ' .yy-th{display:flex;align-items:flex-start;gap:6px;min-width:0}',
      ' .yy-th i{width:8px;height:8px;border-radius:50%;background:var(--yy-c,#cfcac2);flex:none;margin-top:4px}',
      ' .yy-t.is-idle .yy-th i,'+'%P% .yy-t.is-none .yy-th i{background:transparent;border:1.5px dashed #aaa49b}',
      ' .yy-tn{font-size:13px;font-weight:inherit;line-height:1.2;min-width:0;overflow-wrap:break-word;word-break:normal;hyphens:manual;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      ' .yy-tc{font-size:13px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      ' .yy-tc small{color:var(--yy-mut);font-size:11.5px;margin-left:4px}',
      ' .yy-ts{color:var(--yy-mut);font-size:12px;line-height:1.3;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      ' .yy-ts.is-w{color:var(--yy-org)}',
      ' .yy-ts.is-r{color:#a5301c;-webkit-line-clamp:3}',
      ' .yy-tq{display:flex;justify-content:space-between;gap:6px;font-size:11.5px;color:var(--yy-mut);margin-top:auto;white-space:nowrap}',
      ' .yy-tq b{color:var(--yy-ink)}',
      ' .yy-br{display:block;height:5px;border-radius:5px;background:#e6e2db;overflow:hidden;flex:none}',
      ' .yy-br i{display:block;height:100%;background:var(--yy-ink)}',
      ' .yy-t.is-fin .yy-br i{background:var(--yy-green)}',
      ' .yy-go{margin-top:auto;font-size:12px;color:var(--yy-blue)}',
      ' .yy-ata{position:absolute!important;left:6px;right:6px;bottom:6px;min-height:40px!important;height:auto!important;width:auto!important;margin:0!important;padding:0 8px!important;border-radius:10px!important;border:0!important;background:rgba(47,95,216,.1)!important;color:var(--yy-blue)!important;font-size:13px!important;box-shadow:none!important;cursor:pointer}',
      ' .yy-ata:hover{background:rgba(47,95,216,.18)!important}',
      ' .yy.is-sm .yy-ata{display:none!important}',
      ' .yy-cell.is-v .yy-tn{-webkit-line-clamp:3}',
      ' .yy-cell.is-long .yy-tn{font-size:11.5px;letter-spacing:-.01em}',
      ' .yy-leg{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;color:var(--yy-mut);font-size:13px;margin-top:12px}',
      ' .yy-leg span{display:inline-flex;align-items:center;gap:7px}',
      ' .yy-leg i{width:9px;height:9px;border-radius:50%;display:inline-block}',
      ' .yy-tray{margin-top:16px}',
      ' .yy-tray h4{font-size:15px;margin:0 0 4px}',
      ' .yy-tray p{color:var(--yy-mut);font-size:13px;margin:0 0 10px}'
      ];
      X.forEach(function(p){R0.forEach(function(r){
        // ".yy-t.is-ok{...}.yy-t.is-warn{...}" gibi zincir kuralları ayrı ayrı öneklenir
        r.split("}").forEach(function(q){q=q.trim(); if(!q)return; if(q.charAt(0)!==" ")q=" "+q; out.push((p+q).split("%P% ").join(p+" ")+"}")});
      })});
      out.push('@media (max-width:760px){'+X.map(function(p){return p+' .yy-vp{max-height:64vh}'+p+' .yy-bt span{display:none}'+p+' .yy-bar{gap:8px}'+p+' .yy-seg{display:flex;width:100%}'+p+' .yy-seg button{flex:1;justify-content:center}'+p+' .yy-zm{margin-left:auto}'}).join("")+'}');
      return out.join("\n");
    }
    function style(){if(document.getElementById("yy-style"))return; var s=document.createElement("style"); s.id="yy-style"; s.textContent=css(); document.head.appendChild(s)}
    style();
    return {view:view,setView:setView,toggle:toggle,html:html,mount:mount,zoneOf:zoneOf};
  })();
  window.__ykYer=YER;
  try{document.dispatchEvent(new Event("yk-yer-hazir"))}catch(e){}

  /* yerleşim görünümündeki küçük kutu: ad, durum, iş, ilerleme; boş makinede "+ İş ata" (tür görünümüyle aynı eylemler) */
  function cellHtml(d){
    var cls="yy-t is-"+d.st+(d.plan>0&&d.pct>=100?" is-fin":"");
    var h='<div class="'+cls+'"><button type="button" class="yy-tb" data-yk-open="'+esc(d.label)+'" title="'+esc(d.label+" · "+stLbl(d))+'" aria-label="'+esc(d.label+", "+stLbl(d)+(d.code?", "+d.code:"")+(d.plan?", "+nf(d.done)+" / "+nf(d.plan):""))+'">'+
      '<span class="yy-th"><i aria-hidden="true"></i><b class="yy-tn">'+esc(d.label)+'</b></span>';
    if(d.st==="bad")h+='<span class="yy-ts is-r">Arızalı · '+esc(d.flt||"not yok")+'</span>';
    else if(d.st==="none")h+='<span class="yy-ts">Makine tanımlı değil</span><span class="yy-go">+ Makine oluştur</span>';
    else if(d.code){
      h+='<span class="yy-tc"><b>'+esc(d.code)+'</b>'+(d.extra?'<small>'+esc(d.extra)+'</small>':'')+'</span>';
      if(d.plan>0)h+='<span class="yy-tq"><span><b>'+nf(d.done)+'</b> / '+nf(d.plan)+'</span><span>'+(d.pct>=100?'bitti':'%'+d.pct)+'</span></span><span class="yy-br" aria-hidden="true"><i style="width:'+d.pct+'%"></i></span>';
      else h+='<span class="yy-ts is-w">'+(d.done?nf(d.done)+' yapıldı · plansız':'Plan yok')+'</span>';
    }else h+='<span class="yy-ts">Boş</span>';
    h+='</button>';
    if(d.st==="idle"||d.st==="warn")h+='<button type="button" class="yy-ata" data-yk-ata="'+esc(d.label)+'">+ İş ata</button>';
    return h+'</div>';
  }
  function yerHtml(list,sub){
    var cells=list.filter(function(d){return d.col&&d.row}).map(function(d){return {label:d.label,col:d.col,row:d.row,cs:d.cs||1,rs:d.rs||1,html:cellHtml(d)}});
    var rest=list.filter(function(d){return !(d.col&&d.row)});
    return YER.html(cells,{id:"kroki",title:"RTL-CVT-RZT CNC Bölümü",sub:sub+" · makineler fabrikadaki yerlerinde",
      foot:'<div class="yy-leg" aria-hidden="true"><span><i style="background:#2e9a5a"></i>Çalışıyor</span><span><i style="background:#e8892b"></i>Plan yok</span><span><i style="border:1.5px dashed #aaa49b"></i>Boş</span><span><i style="background:#d6452c"></i>Arızalı</span><span>Kesik çizgili alanlar: bölgeler</span></div>'})+
      (rest.length?'<div class="yy-tray">'+mapHtml(rest,"")+'</div>':'');
  }

  /* ---------- durum ---------- */
  var cache=null;          // son kroki: {list, mode, sub}
  var fromFloor=false;     // makine panelini kendi krokimizden mi açtık
  var openDet={};          // açık iş ayrıntıları
  var building=false;

  function mk(tag,cls,html){var e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e}
  /* taşınan orijinal düğümler: yerlerine bir işaret bırakılır; görünüm kapanınca (klasik/sökme) geri konur */
  var moved=[];
  function mv(host,el){if(!el)return null; if(!el.__ykm&&el.parentNode){var ph=document.createComment("yk"); el.parentNode.insertBefore(ph,el); el.__ykm=1; moved.push([el,ph])} host.appendChild(el); return el}
  function restore(){moved.forEach(function(p){var el=p[0],ph=p[1]; try{el.__ykm=0; if(ph.parentNode)ph.parentNode.replaceChild(el,ph)}catch(e){}}); moved=[]}
  function put(host,el,cls){if(!el)return null; if(cls)el.classList.add.apply(el.classList,cls.split(" ")); return mv(host,el)}
  function klasikLink(){return '<button type="button" class="yk-klasik" data-yk-klasik="1">Klasik görünüm</button>'}

  /* ---------- KROKİ ---------- */
  function buildFloor(sh,md){
    var boxes=[].slice.call(sh.querySelectorAll(".fbox[data-floor]"));
    if(!boxes.length)return false;
    var list=boxes.map(readBox);
    var sub=md==="floorall"?"Tüm bölümler":(txt(sh.querySelector(".shead small")).split("·")[0].trim());
    cache={list:list,mode:md,sub:sub};
    var h1=txt(sh.querySelector(".mnav h1")), u=U(), dl=h1;
    if(/^bugün$/i.test(h1)&&u){try{dl="Bugün · "+u.fn.isoDayLabel(u.today)}catch(e){}}
    var cnt={ok:0,idle:0,bad:0}; list.forEach(function(d){if(d.st==="ok"||d.st==="warn")cnt.ok++; else if(d.st==="idle")cnt.idle++; else if(d.st==="bad")cnt.bad++});
    var root=mk("div","yk-root yk-floor nocap");
    root.setAttribute("data-yk",md);
    root.innerHTML='<header class="yk-head"><div class="yk-ttl"><h2>Kroki</h2><p>'+esc(sub)+', bugün hangi makinede ne dönüyor.</p></div>'+
      '<div class="yk-date" role="group" aria-label="Gün"><span class="yk-dslot" data-slot="prev"></span><b>'+esc(dl)+'</b><span class="yk-dslot" data-slot="next"></span></div>'+
      '<div class="yk-stats"><span><i class="yk-dot ok"></i><b>'+cnt.ok+'</b> çalışıyor</span><span><i class="yk-dot idle"></i><b>'+cnt.idle+'</b> boş</span><span class="'+(cnt.bad?'is-bad':'')+'"><i class="yk-dot bad"></i><b>'+cnt.bad+'</b> arızalı</span></div>'+
      '<span class="yk-cslot"></span></header><span class="yk-today"></span>'+
      '<section class="yk-map"><header class="yk-mh"><h3>Atölye planı</h3><p>Bir makineye dokunun; boş makineye doğrudan iş atayın.</p>'+YER.toggle(YER.view())+'</header>'+(YER.view()==="yer"?yerHtml(list,sub):mapHtml(list,""))+'</section>'+
      '<footer class="yk-foot">'+klasikLink()+'</footer>';
    put(root.querySelector('[data-slot="prev"]'),$("flDayPrev"),"yk-nb");
    put(root.querySelector('[data-slot="next"]'),$("flDayNext"),"yk-nb");
    put(root.querySelector(".yk-today"),$("flDayToday"),"yk-link");
    put(root.querySelector(".yk-cslot"),$("sdone"),"yk-close");
    var cl=$("sdone"); if(cl)cl.setAttribute("aria-label","Kapat");
    sh.insertBefore(root,sh.firstChild);
    return true;
  }

  /* ---------- MAKİNE PANELİ ---------- */
  function jobCard(row){
    var key=(row.querySelector("[data-mpsc]")||{}).getAttribute?row.querySelector("[data-mpsc]").getAttribute("data-mpsc"):"";
    var b=row.querySelector(".mpit b"), sm=row.querySelector(".mpit small"), im=row.querySelector(".mdjimg");
    var pt=txt(row.querySelector(".mppt")), m=pt.match(/([\d.]+)\s*\/\s*([\d.]+)/), dn=m?num(m[1]):0, pl=m?num(m[2]):0, pc=pl?Math.min(100,Math.round(dn/pl*100)):0;
    var card=mk("article","yk-job"+(pc>=100?" is-fin":""));
    card.innerHTML='<div class="yk-jh"><span class="yk-ji"></span><div class="yk-jt"><b class="yk-jc"></b><small></small></div><div class="yk-jq"><b>'+nf(dn)+' / '+nf(pl)+'</b><small>yapılan / plan</small></div></div>'+
      '<div class="yk-bar" aria-hidden="true"><i style="width:'+pc+'%"></i></div>'+
      '<div class="yk-jc2"><span class="yk-jstep"></span><span class="yk-jfill"></span><span class="yk-jrm"></span></div>'+
      '<details class="yk-jd"'+(openDet[key]?' open':'')+' data-yk-det="'+esc(key)+'"><summary>Saat planı, otomatik giriş ve işlem durumu</summary><div class="yk-jdb"></div></details>';
    if(b)card.querySelector(".yk-jc").innerHTML=b.innerHTML;
    card.querySelector(".yk-jt small").textContent=txt(sm);
    if(im){im.classList.add("yk-jimg"); mv(card.querySelector(".yk-ji"),im)}
    put(card.querySelector(".yk-jstep"),row.querySelector(".mpstep"));
    put(card.querySelector(".yk-jfill"),row.querySelector(".mpfill")||row.querySelector(".mpstkc"));
    var rm=row.querySelector(".mprm"); if(rm){rm.innerHTML='<span aria-hidden="true">✕</span><span>Çıkar</span>'; put(card.querySelector(".yk-jrm"),rm)}
    var db=card.querySelector(".yk-jdb");
    put(db,row.querySelector(".plau")); put(db,row.querySelector(".mpt")); put(db,row.querySelector(".stgw"));
    if(!db.children.length)card.querySelector(".yk-jd").remove();
    return card;
  }
  function sec(title,cls){var s=mk("section","yk-ps "+(cls||"")); if(title)s.appendChild(mk("h4",null,esc(title))); return s}
  function chips(host,els,cls){var w=mk("div","yk-chips"+(cls?" "+cls:"")); els.forEach(function(e){mv(w,e)}); host.appendChild(w); return w}

  function buildMac(sh){
    var form=sh.querySelector(".form"), card=sh.querySelector(".mpcard"); if(!form||!card)return false;
    var title=txt(sh.querySelector("#sh-title")), ix=title.indexOf(" - "), depts=ix>-1?title.slice(0,ix):"", name=ix>-1?title.slice(ix+3):title;
    var bad=!!sh.querySelector('[data-mdst="ariza"][aria-pressed="true"]');
    // operatörler: "OPERATÖRLER" başlığından sonra gelen .esub'lar
    var ops=[], kids=[].slice.call(form.children), seen=false;
    kids.forEach(function(k){if(k.classList.contains("fl")&&/operat/i.test(k.textContent)){seen=true;return} if(seen&&k.classList.contains("esub"))ops.push(txt(k)); else if(seen&&k.tagName==="BUTTON")seen=false});
    var isDay=!!card.querySelector('[data-flsc="day"][aria-pressed="true"]');
    var h1=txt(card.querySelector(".mpnav h1")), u=U(), when=h1;
    var jobTitle=isDay?(/^bugün$/i.test(h1)?"Bugünkü işler":h1+" işleri"):"Haftanın işleri";
    if(/^bugün$/i.test(h1)&&u){try{when="Bugün · "+u.fn.isoDayLabel(u.today)}catch(e){}}
    var split=fromFloor&&cache&&!isPhone();

    var root=mk("div","yk-root yk-macw nocap"+(split?" is-split":""));
    root.setAttribute("data-yk","macdetail");
    var panel=mk("div","yk-mac");
    // başlık
    var hd=mk("header","yk-mhd");
    hd.innerHTML='<div class="yk-mt"><i class="yk-dot '+(bad?'bad':'ok')+'" aria-hidden="true"></i><h2>'+esc(name)+'</h2>'+(depts?'<span class="yk-pill">'+esc(depts.replace(/\+/g," + "))+'</span>':'')+'</div>'+
      '<p>'+(bad?'<b class="yk-red">Arızalı</b>':'Çalışıyor')+(ops.length?' · Operatör '+esc(ops.join(", ")):' · Operatör atanmamış')+'</p><span class="yk-cslot"></span>';
    var c2=$("mddone2"); if(c2){c2.setAttribute("aria-label","Kapat"); put(hd.querySelector(".yk-cslot"),c2,"yk-close")}
    panel.appendChild(hd);

    var side=mk("div","yk-side"), main=mk("div","yk-main");
    // Durum
    var sDur=sec("Durum","yk-dur"), stb=[].slice.call(sh.querySelectorAll("[data-mdst]"));
    stb.forEach(function(b){var ok=b.getAttribute("data-mdst")==="ok"; b.innerHTML='<i class="yk-dot '+(ok?'ok':'bad')+'" aria-hidden="true"></i>'+(ok?'Çalışıyor':'Arızalı')});
    chips(sDur,stb,"yk-seg");
    var fn=$("mdfnote"); if(fn&&fn.parentNode){fn.parentNode.classList.add("yk-fn"); mv(sDur,fn.parentNode)}
    side.appendChild(sDur);
    // Bölümler (plan bölümü)
    var secs=[].slice.call(card.querySelectorAll("[data-mpsec]"));
    if(secs.length){var sB=sec("Bölümler"); chips(sB,secs,"yk-dark"); side.appendChild(sB)}
    // Ürün grubu
    var dps=[].slice.call(sh.querySelectorAll("[data-mddept]"));
    if(dps.length){var sG=sec("Ürün grubu"); chips(sG,dps,"yk-dark"); side.appendChild(sG)}

    // Bugünkü işler
    var sJ=sec(null,"yk-jobs");
    var jh=mk("div","yk-jhd"); jh.innerHTML='<h4>'+esc(jobTitle)+'</h4><span class="yk-gh"></span>';
    chips(jh.querySelector(".yk-gh"),[].slice.call(card.querySelectorAll("[data-flsc]")),"yk-seg yk-sm");
    sJ.appendChild(jh);
    var nav=card.querySelector(".mpnav");
    if(nav){var nv=mk("div","yk-date yk-pdate"); put(nv,nav.querySelector("button")); nv.appendChild(mk("b",null,esc(isDay?when:h1))); var bs=nav.querySelectorAll("button"); put(nv,bs[bs.length-1]); [].forEach.call(nv.querySelectorAll("button"),function(b){b.classList.add("yk-nb")}); sJ.appendChild(nv)}
    put(sJ,card.querySelector(".mpwk"),"yk-info");
    var rows=[].slice.call(card.querySelectorAll(".mprow"));
    if(rows.length){put(sJ,card.querySelector(".mpdbar"),"yk-dbar"); rows.forEach(function(r){sJ.appendChild(jobCard(r))})}
    else sJ.appendChild(mk("p","yk-empty",isDay?"Bu gün için bu makineye iş planlanmamış.":"Bu hafta için bu makineye iş planlanmamış."));
    var tot=card.querySelector(".mptot"); if(tot)sJ.appendChild(mk("p","yk-tot",esc(txt(tot))));
    put(sJ,card.querySelector('[data-mppick="1"]'),"yk-add");
    var ad=sJ.querySelector(".yk-add"); if(ad)ad.innerHTML='<span aria-hidden="true">+</span> Ürün ekle';
    put(sJ,card.querySelector(".mpstat"),"yk-stat");
    put(sJ,card.querySelector("[data-mdplanedit]"),"yk-link");
    main.appendChild(sJ);

    // Makine notu
    var nt=$("mdnote"); if(nt&&nt.parentNode){var sN=sec("Makine notu","yk-note yk-late"); nt.placeholder=nt.placeholder||""; mv(sN,nt); side.appendChild(sN)}
    // Yapabildiği ürünler
    var caps=[].slice.call(sh.querySelectorAll("[data-mdcap]"));
    if(caps.length){var sC=sec("Yapabildiği ürünler","yk-late"); chips(sC,caps,"yk-caps"); sC.appendChild(mk("small","yk-hint","Plan yaparken makine seçilirken bu bilgi görünür.")); side.appendChild(sC)}
    // Operatörler
    var sO=sec("Operatörler","yk-late"), ow=mk("div","yk-opl");
    ow.innerHTML=ops.length?ops.map(function(n){return '<span class="yk-op"><em>'+esc(ini(n))+'</em>'+esc(n)+'</span>'}).join(""):'<span class="yk-mut">Atanmış operatör yok.</span>';
    sO.appendChild(ow); put(sO,sh.querySelector("[data-opassign]"),"yk-ghost");
    side.appendChild(sO);
    // Aktif iş + bilgiler
    var job=sh.querySelector(".mdjob");
    if(job){var sA=sec("Aktif iş","yk-aj"); mv(sA,job); main.appendChild(sA)}
    var info=[].slice.call(form.querySelectorAll(":scope > .mdrow"));
    if(info.length){var sI=sec("Bilgiler","yk-inf yk-late"); info.forEach(function(r){mv(sI,r)}); side.appendChild(sI)}
    // alt bağlantılar
    var ft=mk("footer","yk-mft");
    put(ft,sh.querySelector("[data-jobassign]"),"yk-ghost"); put(ft,$("mdopen"),"yk-ghost"); put(ft,$("mddone"),"yk-ghost");
    ft.insertAdjacentHTML("beforeend",klasikLink());

    var body=mk("div","yk-mbody"); body.appendChild(main); body.appendChild(side);
    panel.appendChild(body); panel.appendChild(ft);

    if(split){
      var left=mk("section","yk-map yk-mapside");
      left.innerHTML='<header class="yk-mh"><h3>Kroki</h3><p>'+esc(cache.sub)+' · başka makineye dokunun</p></header>'+mapHtml(cache.list,name);
      root.appendChild(left);
    }
    root.appendChild(panel);
    sh.insertBefore(root,sh.firstChild);
    return true;
  }

  /* ---------- kur / sök ---------- */
  function clean(sh){
    if(!sh)return;
    sh.classList.remove("yk-on");
    var ov=$("ov"); if(ov)ov.classList.remove("yk-split","yk-full");
    var r=sh.querySelector(":scope > .yk-root"); restore(); if(r)r.remove();
  }
  function addBack(sh){
    if(sh.querySelector(":scope > .yk-back"))return;
    var b=mk("button","yk-back nocap","Yeni görünüm"); b.type="button"; b.setAttribute("data-yk-yeni","1");
    sh.insertBefore(b,sh.firstChild);
  }
  function build(){
    var sh=$("sheet"); if(!sh)return;
    var md=mode();
    if(!md){fromFloor=false}
    if(!on()){clean(sh); return}
    var mine=md==="floorsec"||md==="floorall"||(md==="macdetail"&&!!sh.querySelector(".mpcard")&&!sh.querySelector(".mppickfull"));
    var cur=sh.firstElementChild;
    if(mine&&klasik()){if(sh.querySelector(":scope > .yk-root"))clean(sh); addBack(sh); return}
    if(!mine||!klasik()){var bk=sh.querySelector(":scope > .yk-back"); if(bk)bk.remove()}
    if(mine&&cur&&cur.classList.contains("yk-root")&&cur.getAttribute("data-yk")===md)return;
    if(!mine){if(sh.classList.contains("yk-on")||sh.querySelector(":scope > .yk-root"))clean(sh); return}
    building=true;
    try{
      clean(sh);
      var ok=md==="macdetail"?buildMac(sh):buildFloor(sh,md);
      if(ok){
        sh.classList.add("yk-on");
        var ov=$("ov");
        if(md!=="macdetail"||isPhone())ov.classList.add("yk-full");
        else if(sh.firstElementChild.classList.contains("is-split"))ov.classList.add("yk-split");
        YER.mount(sh);
      }
    }catch(e){
      try{console.warn("yeni/kroki:",e)}catch(x){}
      clean(sh);
    }finally{building=false}
  }

  /* ---------- tıklamalar (yalnızca bizim düğmeler; orijinaller kendi dinleyicilerine gider) ---------- */
  function clickOrig(label){
    var sh=$("sheet"), b=null;
    [].some.call(sh.querySelectorAll(".fbox[data-floor]"),function(x){if(x.getAttribute("data-floor")===label){b=x;return true}});
    if(!b)return false; fromFloor=true; b.click(); return true;
  }
  function openLabel(label,thenPick){
    var md=mode(), sh=$("sheet");
    if(md==="macdetail"){                       // yan krokiden başka makine: önce krokiye dön (mdBack), sonra o kutu
      var back=$("mddone")||$("mddone2"); if(!back)return;
      back.click();
      if(mode()!=="floorsec"&&mode()!=="floorall")return;
    }
    if(!clickOrig(label))return;
    if(thenPick){var p=sh.querySelector('[data-mppick="1"]'); if(p)p.click()}
  }
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest&&e.target.closest("[data-yk-open],[data-yk-ata],[data-yk-klasik],[data-yk-yeni],[data-yk-gor]");
    if(!t||!$("sheet")||!$("sheet").contains(t))return;
    e.preventDefault(); e.stopPropagation();
    if(t.hasAttribute("data-yk-klasik")){setKlasik(true); build(); return}
    if(t.hasAttribute("data-yk-gor")){var v=t.getAttribute("data-yk-gor"); if(v===YER.view())return; YER.setView(v); var s0=$("sheet"), y0=$("ov"), sy=y0?y0.scrollTop:0, ss=s0.scrollTop; clean(s0); build(); s0.scrollTop=ss; if(y0)y0.scrollTop=sy; var nb=s0.querySelector('[data-yk-gor="'+v+'"]'); if(nb)try{nb.focus({preventScroll:true})}catch(x){} return}
    if(t.hasAttribute("data-yk-yeni")){setKlasik(false); var sh=$("sheet"); var b=sh.querySelector(":scope > .yk-back"); if(b)b.remove(); build(); return}
    if(t.hasAttribute("data-yk-ata")){openLabel(t.getAttribute("data-yk-ata"),true); return}
    openLabel(t.getAttribute("data-yk-open"),false);
  },true);
  document.addEventListener("toggle",function(e){var d=e.target; if(d&&d.getAttribute&&d.hasAttribute("data-yk-det"))openDet[d.getAttribute("data-yk-det")]=d.open},true);

  /* ---------- stil ---------- */
  var P='html[data-yeni="b"] #sheet .yk-root';
  var CSS=[
  'html[data-yeni="b"] #sheet.yk-on > :not(.yk-root){display:none!important}',
  'html[data-yeni="b"] #ov.yk-full,html[data-yeni="b"] #ov.yk-split{align-items:stretch!important;justify-content:stretch!important;padding:0!important}',
  'html[data-yeni="b"] #ov.yk-full #sheet,html[data-yeni="b"] #ov.yk-split #sheet{max-width:none!important;width:100%!important;max-height:none!important;height:100%!important;border-radius:0!important;margin:0!important;padding:0!important;background:#eeece8!important}',
  'html[data-yeni="b"] #sheet.yk-on{background:#eeece8!important}',
  P+'{--ink:#1d1c1a;--mut:#77736c;--line:#e2ded8;--card:#fbfaf8;--bg:#eeece8;--soft:#f3f1ed;--blue:#2f5fd8;--blue-bg:rgba(47,95,216,.09);--orange:#e8892b;--red:#d6452c;--red-bg:#fbeae6;--green:#2e9a5a;color:var(--ink);font-variant-numeric:tabular-nums;box-sizing:border-box}',
  P+' *,'+P+' *::before,'+P+' *::after{box-sizing:border-box}',
  P+' h2,'+P+' h3,'+P+' h4,'+P+' p{margin:0}',
  P+' button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
  P+' button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}',
  P+' .yk-dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#2e9a5a;flex:0 0 auto}',
  P+' .yk-dot.idle{background:transparent;border:2px dashed #b9b4ac;width:11px;height:11px}',
  P+' .yk-dot.bad{background:var(--red)}',
  /* kroki sayfası */
  P+'.yk-floor{max-width:1360px;margin:0 auto;padding:22px clamp(14px,3vw,40px) 32px}',
  P+' .yk-head{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;align-items:center;gap:16px;margin-bottom:6px}',
  P+' .yk-ttl h2{font-size:34px;line-height:1.1}',
  P+' .yk-ttl p{color:var(--mut);font-size:15px;margin-top:4px}',
  P+' .yk-date{display:flex;align-items:center;gap:6px;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:4px;min-height:52px}',
  P+' .yk-date > b{flex:1;text-align:center;font-size:16px;padding:0 10px;white-space:nowrap}',
  P+' .yk-date .yk-dslot{display:contents}',
  P+' button.yk-nb{width:44px!important;height:44px!important;min-width:44px;border-radius:16px!important;border:0!important;background:transparent!important;color:var(--ink)!important;font-size:20px!important;display:grid;place-items:center;padding:0!important;box-shadow:none!important}',
  P+' button.yk-nb:hover{background:var(--soft)!important}',
  P+' .yk-today{display:flex;justify-content:center}',
  P+' .yk-stats{display:flex;gap:8px}',
  P+' .yk-stats > span{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:0 16px;min-height:52px;font-size:15px;white-space:nowrap}',
  P+' .yk-stats b{font-size:20px}',
  P+' .yk-stats .is-bad{color:var(--red)}',
  P+' button.yk-close{width:44px!important;height:44px!important;border-radius:16px!important;border:1px solid var(--line)!important;background:var(--card)!important;color:var(--ink)!important;display:grid;place-items:center;padding:0!important;font-size:16px!important;box-shadow:none!important;margin:0!important}',
  P+' button.yk-close{font-size:0!important}',
  P+' button.yk-close::before{content:"✕";font-size:16px}',
  P+' .yk-th{min-height:26px}',
  P+' button.yk-link{background:none!important;border:0!important;color:var(--blue)!important;font-size:14px!important;padding:10px 6px!important;min-height:44px;margin:0 auto!important;box-shadow:none!important;display:block}',
  P+' .yk-map{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:22px;margin-top:16px}',
  P+' .yk-mh{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin-bottom:16px}',
  P+' .yk-mh h3{font-size:21px}',
  P+' .yk-mh p{color:var(--mut);font-size:15px}',
  P+' .yk-mh .yy-seg{margin-left:auto}',
  P+' .yk-map{min-width:0}',
  P+' .yk-groups{display:flex;flex-wrap:wrap;gap:16px}',
  P+' .yk-g{flex:1 1 440px;min-width:0;background:var(--soft);border-radius:22px;padding:14px 14px 16px}',
  P+' .yk-g.is-wide{flex-basis:100%}',
  P+' .yk-g > header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:2px 6px 12px;font-size:15px}',
  P+' .yk-g > header span{color:var(--mut);font-size:14px}',
  P+' .yk-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(188px,1fr));gap:12px}',
  /* kutu */
  P+' .yk-t{position:relative;min-width:0}',
  P+' .yk-tb{display:flex;flex-direction:column;gap:8px;width:100%;height:100%;min-height:132px;text-align:left;background:#fff!important;border:1px solid var(--line)!important;border-radius:20px!important;padding:14px 16px!important;color:var(--ink)!important;box-shadow:none!important;transition:border-color .15s,box-shadow .15s}',
  P+' .yk-tb:hover{border-color:#c9c4bc!important;box-shadow:0 2px 10px rgba(29,28,26,.06)!important}',
  P+' .yk-t.is-sel .yk-tb{border:2px solid var(--blue)!important;padding:13px 15px!important}',
  P+' .yk-t.is-idle .yk-tb,'+P+' .yk-t.is-none .yk-tb{background:transparent!important;border:1.5px dashed #cfcac2!important}',
  P+' .yk-t.is-bad .yk-tb{background:var(--red-bg)!important;border-color:#f0c4b9!important}',
  P+' .yk-th{display:flex;align-items:center;gap:8px;min-width:0}',
  P+' .yk-tn{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
  P+' .yk-ops{margin-left:auto;display:flex;gap:2px;flex:0 0 auto}',
  P+' .yk-ops em,'+P+' .yk-op em{font-style:normal;font-size:11px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:#ecebe7;color:#4c4943}',
  P+' .yk-t.is-idle .yk-dot,'+P+' .yk-t.is-none .yk-dot{background:transparent;border:2px dashed #b9b4ac;width:11px;height:11px}',
  P+' .yk-t.is-bad .yk-dot{background:var(--red)}',
  P+' .yk-t.is-warn .yk-dot{background:var(--orange)}',
  P+' .yk-tj{font-size:15px;line-height:1.3;min-width:0;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  P+' .yk-tj sup{color:var(--blue);font-size:11px;margin-left:2px}',
  P+' .yk-tj > span{color:var(--mut);margin-left:6px}',
  P+' .yk-tm{color:var(--mut);font-size:15px}',
  P+' .yk-tadd{color:var(--mut);font-size:14px;margin-top:auto}',
  P+' .yk-tw{color:#b8661a;font-size:14px;margin-top:auto;padding-bottom:2px}',
  P+' .yk-tf{color:#a5301c;font-size:15px;line-height:1.35}',
  P+' .yk-tf b{color:#a5301c}',
  P+' .yk-bar{display:block;height:7px;border-radius:9px;background:#ebe8e3;overflow:hidden;margin-top:auto}',
  P+' .yk-bar i{display:block;height:100%;border-radius:9px;background:var(--ink)}',
  P+' .yk-t.is-fin .yk-bar i,'+P+' .yk-job.is-fin .yk-bar i{background:var(--green)}',
  P+' .yk-bar.is-free i{background:#cfcac2}',
  P+' .yk-tq{display:flex;justify-content:space-between;font-size:14px;color:var(--mut)}',
  P+' .yk-tq b{color:var(--ink);font-size:15px}',
  P+' .yk-ata{position:absolute;left:14px;bottom:14px;min-height:44px;padding:0 14px;border-radius:14px;border:0;background:var(--blue-bg);color:var(--blue);font-size:15px}',
  P+' .yk-ata:hover{background:rgba(47,95,216,.16)}',
  P+' .yk-t.is-idle .yk-tb,'+P+' .yk-t.is-warn .yk-tb{padding-bottom:70px!important}',
  P+' .yk-leg{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;color:var(--mut);font-size:14px;margin-top:16px}',
  P+' .yk-leg span{display:flex;align-items:center;gap:8px}',
  P+' .yk-foot{display:flex;justify-content:center;margin-top:14px}',
  P+' .yk-klasik{background:none;border:0;color:var(--mut);font-size:13px;text-decoration:underline;text-underline-offset:3px;min-height:44px;padding:0 10px}',
  'html[data-yeni="b"] #sheet .yk-back{position:sticky;top:8px;float:right;z-index:5;margin:6px 6px 0 0;min-height:36px;padding:0 14px;border-radius:14px;border:1px solid #e2ded8;background:#fbfaf8;color:#2f5fd8;font-size:13px}',
  /* makine paneli */
  P+'.yk-macw{padding:20px clamp(12px,2.4vw,28px) 28px;min-height:100%}',
  P+'.yk-macw.is-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(400px,500px);gap:20px;align-items:start;max-width:1500px;margin:0 auto}',
  P+' .yk-mapside{margin-top:0;position:sticky;top:16px;max-height:calc(100vh - 40px);overflow:auto}',
  P+' .yk-mapside .yk-g{flex-basis:100%}',
  P+' .yk-mapside .yk-tiles{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))}',
  P+' .yk-mac{background:var(--card);border:1px solid var(--line);border-radius:24px;padding:22px 24px;container-type:inline-size}',
  P+'.yk-macw:not(.is-split) .yk-mac{max-width:1100px;margin:0 auto}',
  P+' .yk-mhd{position:relative;padding-right:56px}',
  P+' .yk-mhd .yk-cslot{position:absolute;right:0;top:0}',
  P+' .yk-mt{display:flex;align-items:center;gap:12px;flex-wrap:wrap}',
  P+' .yk-mt h2{font-size:30px;line-height:1.1}',
  P+' .yk-mt .yk-dot{width:13px;height:13px}',
  P+' .yk-pill{background:#ecebe7;border-radius:10px;padding:4px 10px;font-size:14px}',
  P+' .yk-mhd p{color:var(--mut);font-size:16px;margin-top:6px}',
  P+' .yk-red{color:var(--red)}',
  P+' .yk-mbody{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;margin-top:8px}',
  P+' .yk-main{order:2}',
  P+' .yk-side{order:1;display:contents}',
  P+' .yk-side > .yk-late{order:3}',
  '@container (min-width: 820px){'+P+' .yk-mbody{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:28px;align-items:start}'+P+' .yk-side{display:block;order:2}'+P+' .yk-main{order:1}}',
  P+' .yk-ps{padding-top:16px}',
  P+' .yk-ps > h4,'+P+' .yk-jhd h4{font-size:15px;color:var(--mut);margin:0 0 8px}',
  P+' .yk-jobs .yk-jhd h4{font-size:19px;color:var(--ink);margin:0}',
  P+' .yk-chips{display:flex;flex-wrap:wrap;gap:8px}',
  P+' .yk-chips > button{min-height:44px!important;padding:0 16px!important;border-radius:14px!important;border:1px solid var(--line)!important;background:#fff!important;color:var(--ink)!important;font-size:15px!important;box-shadow:none!important;margin:0!important;display:inline-flex;align-items:center;gap:8px;width:auto!important}',
  P+' .yk-chips.yk-dark > button[aria-pressed="true"]{background:var(--ink)!important;color:#fff!important;border-color:var(--ink)!important}',
  P+' .yk-chips.yk-caps > button[aria-pressed="true"]{background:var(--blue-bg)!important;color:var(--blue)!important;border-color:rgba(47,95,216,.35)!important}',
  P+' .yk-chips.yk-caps > button::before{content:none!important}',
  P+' .yk-seg{background:#ecebe7;border-radius:16px;padding:4px;gap:4px;flex-wrap:nowrap}',
  P+' .yk-seg > button{flex:1;justify-content:center;border:0!important;background:transparent!important;border-radius:12px!important}',
  P+' .yk-seg > button[aria-pressed="true"]{background:#fff!important;color:var(--ink)!important;box-shadow:0 1px 3px rgba(29,28,26,.12)!important}',
  P+' .yk-seg.yk-sm > button{min-height:40px!important;padding:0 14px!important}',
  P+' .yk-seg.yk-sm > button[aria-pressed="true"]{background:var(--ink)!important;color:#fff!important}',
  P+' .yk-fn{margin-top:10px}',
  P+' .yk-fn label{display:block;font-size:14px;color:var(--red);margin-bottom:6px}',
  P+' .yk-fn small{color:var(--mut)!important}',
  P+' textarea{width:100%;min-height:72px;border-radius:16px!important;border:1px solid var(--line)!important;background:#fff!important;padding:12px 14px!important;font-size:15px!important;color:var(--ink)!important;resize:vertical}',
  P+' .yk-note textarea{background:#fdf6e6!important;border-color:#f1e3c2!important}',
  P+' .yk-jhd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}',
  P+' .yk-pdate{min-height:48px;margin-bottom:10px;border-radius:16px}',
  P+' .yk-pdate > b{font-size:15px}',
  P+' .yk-info{background:var(--blue-bg)!important;border:0!important;border-radius:16px!important;padding:12px 14px!important;font-size:14px!important;color:var(--ink)!important;margin:0 0 10px!important}',
  P+' .yk-info button{min-height:40px;border-radius:12px!important;margin-left:8px}',
  P+' .yk-dbar{border-radius:18px!important;border:1px solid var(--line)!important;background:#fff!important;margin:0 0 10px!important}',
  P+' .yk-job{background:#fff;border:1px solid var(--line);border-radius:20px;padding:16px 18px;margin-bottom:10px}',
  P+' .yk-jh{display:flex;gap:12px;align-items:flex-start}',
  P+' .yk-ji:empty{display:none}',
  P+' .yk-jimg{width:44px!important;height:44px!important;border-radius:12px!important;flex:0 0 auto;object-fit:cover;display:grid;place-items:center;font-size:18px!important;margin:0!important}',
  P+' .yk-jt{flex:1;min-width:0}',
  P+' .yk-jc{font-size:17px;display:block}',
  P+' .yk-jt small{display:block;color:var(--mut);font-size:14px;margin-top:3px;line-height:1.35}',
  P+' .yk-jq{text-align:right;flex:0 0 auto}',
  P+' .yk-jq b{font-size:17px;display:block;white-space:nowrap}',
  P+' .yk-jq small{color:var(--mut);font-size:12px}',
  P+' .yk-job > .yk-bar{margin:12px 0 12px}',
  P+' .yk-jc2{display:flex;flex-wrap:wrap;gap:8px;align-items:center}',
  P+' .yk-jstep .mpstep{display:flex!important;align-items:center;gap:0;background:#f3f1ed;border-radius:14px;padding:2px;margin:0!important;border:0!important}',
  P+' .yk-jstep .mpstep button{width:44px!important;height:44px!important;border:0!important;background:transparent!important;font-size:20px!important;border-radius:12px!important;color:var(--ink)!important;padding:0!important}',
  P+' .yk-jstep .mpq{width:84px!important;height:44px!important;text-align:center;border:0!important;border-radius:12px!important;background:#fff!important;font-size:16px!important;padding:0 6px!important;margin:0!important}',
  P+' .yk-jfill > button{min-height:44px!important;border-radius:14px!important;border:1px solid var(--line)!important;background:#fff!important;color:var(--ink)!important;font-size:14px!important;padding:0 14px!important;margin:0!important;box-shadow:none!important;width:auto!important}',
  P+' .yk-jfill > button:disabled{opacity:.5}',
  P+' .yk-jfill .mpstkc{font-size:13px;color:var(--mut)}',
  P+' .yk-jrm{margin-left:auto}',
  P+' .yk-jrm > button{min-height:44px!important;padding:0 14px!important;border-radius:14px!important;border:0!important;background:transparent!important;color:var(--red)!important;font-size:14px!important;display:inline-flex!important;gap:6px;align-items:center;width:auto!important;height:auto!important;box-shadow:none!important;margin:0!important}',
  P+' .yk-jrm > button:hover{background:var(--red-bg)!important}',
  P+' .yk-jd{margin-top:10px;border-top:1px solid var(--line);padding-top:4px}',
  P+' .yk-jd > summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--mut);font-size:14px;list-style:none}',
  P+' .yk-jd > summary::-webkit-details-marker{display:none}',
  P+' .yk-jd > summary::after{content:"";width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin-left:10px;margin-top:-4px}',
  P+' .yk-jd[open] > summary::after{transform:rotate(-135deg);margin-top:4px}',
  P+' .yk-jdb > *{margin:6px 0!important}',
  P+' .yk-empty{color:var(--mut);font-size:15px;padding:18px;border:1.5px dashed #cfcac2;border-radius:18px;text-align:center;margin-bottom:10px}',
  P+' .yk-tot{color:var(--mut);font-size:14px;margin:2px 2px 10px}',
  P+' button.yk-add{display:flex!important;align-items:center;justify-content:center;gap:10px;width:100%!important;min-height:56px!important;border-radius:18px!important;background:var(--blue)!important;color:#fff!important;border:0!important;font-size:17px!important;box-shadow:none!important;margin:4px 0 0!important}',
  P+' button.yk-add span{font-size:22px;line-height:1}',
  P+' .yk-stat{font-size:14px!important;color:var(--mut)!important;text-align:center;margin:8px 0 0!important}',
  P+' .yk-hint{display:block;color:var(--mut);font-size:13px;margin-top:8px}',
  P+' .yk-opl{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}',
  P+' .yk-op{display:inline-flex;align-items:center;gap:8px;background:#f3f1ed;border-radius:14px;padding:6px 12px 6px 6px;font-size:15px}',
  P+' .yk-op em{width:30px;height:30px;background:#fff}',
  P+' .yk-mut{color:var(--mut);font-size:15px}',
  P+' button.yk-ghost{display:flex!important;align-items:center;justify-content:center;width:100%!important;min-height:48px!important;border-radius:16px!important;border:1px solid var(--line)!important;background:#fff!important;color:var(--ink)!important;font-size:15px!important;box-shadow:none!important;margin:8px 0 0!important;padding:0 16px!important}',
  P+' .yk-aj .mdjob{background:#f3f1ed!important;border:0!important;border-radius:18px!important;padding:14px!important;margin:0!important}',
  P+' .yk-inf .mdrow{display:flex;justify-content:space-between;gap:10px;padding:10px 0!important;border-bottom:1px solid var(--line);font-size:15px;margin:0!important;background:none!important}',
  P+' .yk-inf .mdrow:last-child{border-bottom:0}',
  P+' .yk-inf .mdrow span{color:var(--mut)}',
  P+' .yk-mft{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}',
  P+' .yk-mft button.yk-ghost{margin:0!important}',
  P+' .yk-mft .yk-klasik{grid-column:1/-1}',
  /* telefon */
  '@media (max-width:1100px){'+P+' .yk-head{grid-template-columns:minmax(0,1fr) auto;}'+P+' .yk-date{grid-column:1/-1;order:3}'+P+' .yk-stats{grid-column:1/-1;order:4}'+P+' .yk-cslot{grid-row:1;grid-column:2}}',
  '@media (max-width:760px){'+
    P+'.yk-floor{padding:14px 12px 24px}'+
    P+' .yk-ttl h2{font-size:26px}'+P+' .yk-ttl p{font-size:14px}'+
    P+' .yk-stats{display:grid;grid-template-columns:repeat(3,1fr)}'+P+' .yk-stats > span{justify-content:center;padding:0 8px;font-size:14px;gap:6px}'+P+' .yk-stats b{font-size:18px}'+
    P+' .yk-map{padding:14px;border-radius:22px}'+P+' .yk-mh p{display:none}'+
    P+' .yk-g{flex-basis:100%;padding:12px 10px 12px;border-radius:20px}'+
    P+' .yk-tiles{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}'+
    P+' .yk-tb{padding:12px!important;min-height:120px;border-radius:18px!important}'+P+' .yk-t.is-sel .yk-tb{padding:11px!important}'+
    P+' .yk-tn{font-size:15.5px}'+P+' .yk-ops{display:none}'+
    P+' .yk-tj{white-space:normal;font-size:14px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}'+P+' .yk-tj > span{margin-left:4px}'+
    P+' .yk-tq{font-size:13px}'+P+' .yk-tq b{font-size:14px}'+P+' .yk-tf,'+P+' .yk-tm{font-size:14px}'+
    P+' .yk-ata{left:12px;bottom:12px;font-size:14px;padding:0 12px}'+P+' .yk-t.is-idle .yk-tb,'+P+' .yk-t.is-warn .yk-tb{padding-bottom:66px!important}'+
    P+' .yk-leg{gap:6px 14px;font-size:13px}'+
    P+'.yk-macw{padding:12px 10px 24px}'+P+' .yk-mac{padding:18px 16px;border-radius:22px}'+P+' .yk-mt h2{font-size:25px}'+P+' .yk-mhd p{font-size:15px}'+
    P+' .yk-job{padding:14px 12px}'+P+' .yk-ji{display:none}'+P+' .yk-jt small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'+P+' .yk-jstep .mpstep button{width:40px!important}'+P+' .yk-jstep .mpq{width:58px!important}'+P+' .yk-jfill > button{padding:0 10px!important}'+P+' .yk-jc2{gap:6px;flex-wrap:nowrap}'+P+' .yk-jrm > button{padding:0 10px!important}'+P+' .yk-jrm > button span:last-child{display:none}'+
  '}',
  '@media (prefers-reduced-motion:reduce){'+P+' *{transition:none!important;animation:none!important}}',
  /* uretim-rota.js şeritleri bu ekranlarda görünmesin (orijinal içerik zaten gizli; taşınan işlem durumunda tekrar olmasın) */
  P+' .yr-pick,'+P+' .yr-route{display:none!important}',
  P+' .mpitem.yr-on > .stgw,'+P+' .yr-on > .stgw{display:block!important}'
  ].join("\n");
  function style(){if($("yk-style"))return; var s=document.createElement("style"); s.id="yk-style"; s.textContent=CSS; document.head.appendChild(s)}

  /* ---------- gözlemci ---------- */
  function start(){
    var sh=$("sheet"), ov=$("ov"); if(!sh||!ov){setTimeout(start,300); return}
    style();
    var mo=new MutationObserver(function(){if(!building)build(); mo.takeRecords()});
    mo.observe(sh,{childList:true,subtree:true});
    new MutationObserver(function(){build()}).observe(ov,{attributes:true,attributeFilter:["hidden","data-sm"]});
    new MutationObserver(function(){build()}).observe(R,{attributes:true,attributeFilter:["data-yeni"]});
    window.addEventListener("resize",function(){clearTimeout(start.t); start.t=setTimeout(function(){var s=$("sheet"), r=s&&s.querySelector(":scope > .yk-root.yk-macw"); if(r&&(r.classList.contains("is-split")===isPhone()) && fromFloor){clean(s); build()}},200)});
    build();
  }
  start();
})();
