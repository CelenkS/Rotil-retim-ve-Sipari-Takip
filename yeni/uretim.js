/* yeni/uretim.js — Konsept B "Sakin, yeniden" BÖLÜM ÜRETİM ekranı (demo görünüm "kb", html[data-yeni="b"]).
   SADECE SUNUM katmanı:
   - Veriyi window.UDY (salt-okunur köprü) ve uygulamanın zaten çizdiği DOM'dan (#rows, #etotal, #needbox…) OKUR.
   - Hiçbir veri yazmaz, hesap değiştirmez. Her eylem uygulamanın MEVCUT kontrolüne tıklayarak / mevcut
     girişine "input" olayı göndererek yapılır (ör. #addItem, #pGun, #rows satırı, .line [data-act="rm"],
     .line input[data-f="q"], #sheet [data-addo]). Kayıt/hesap tamamen uygulamanın kendi kodunda kalır.
   - Orijinal ekran (#app içi) DOM'da kalır, sadece gizlenir; "Klasik görünüm" onu geri açar.
   - Satır ayrıntısı (müşteri, eleman, makine, saat, not, fiyat) ve koda bağlı olmayan toplu giriş için
     orijinal düzenleyici bir panel olarak gösterilir (aynı DOM, aynı dinleyiciler).
   - uretim-rota.js'in #app içine eklediği rota şeritleri bu görünüm açıkken gizlenir (çift görünmesin).
   Yazı tipi/kalınlık/harf aralığı uygulamadan miras alınır (font-family/font-weight/letter-spacing AYARLANMAZ). */
(function(){
  "use strict";
  if(window.__yuUretim)return; window.__yuUretim=1;
  var R=document.documentElement;
  var HP='html:root:root:root:root:root:root:root:root[data-yeni="b"]';
  var P=HP+' #yu', A=HP+' #app.yu-on';
  var LSK="yu_uretim_klasik";
  var st={classic:false,chip:null,panel:null,pidx:null,q:"",n:"",pick:null,op:null,open:{},arm:null,sug:false,lastRoot:null,calK:"c",calOpen:false,turOpen:{},turAll:{},turPer:null};
  try{st.calK=localStorage.getItem("ud_yu_calk")==="a"?"a":"c"; st.calOpen=localStorage.getItem("ud_yu_calo")==="1"}catch(e){}
  try{st.classic=localStorage.getItem(LSK)==="1"}catch(e){}
  var root=null, dyn=null, rq=0, busy=0;
  var RM=false; try{RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}

  function U(){return window.UDY}
  function on(){return R.getAttribute("data-yeni")==="b"}
  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})}
  function num(s){s=String(s==null?"":s).replace(/[^\d,.\-]/g,"").replace(/\./g,"").replace(",","."); var v=parseFloat(s); return isNaN(v)?0:v}
  function nf(n){try{return U().fn.fmt(Math.round(+n||0))}catch(e){return String(Math.round(+n||0))}}
  function money(n){try{return U().fn.money(+n||0)}catch(e){return nf(n)}}
  function kisa(n){n=+n||0; var a=Math.abs(n), f=function(x,d){return x.toLocaleString("tr-TR",{maximumFractionDigits:d})};
    if(a<1000)return f(Math.round(n),0); if(a<1e6)return f(n/1e3,a<1e4?1:0)+"B"; return f(n/1e6,a<1e7?2:1)+"M"}
  function txt(el){return el?el.textContent.trim():""}
  function firstTxt(el){return (el&&el.firstChild)?String(el.firstChild.textContent||"").trim():""}
  function fold(s){return String(s||"").replace(/İ/g,"i").replace(/I/g,"ı").toLocaleLowerCase("tr").replace(/\s+/g," ").trim()}
  function cssq(v){try{return CSS.escape(v)}catch(e){return String(v).replace(/["\\]/g,"\\$&")}}
  function pad(n){return (n<10?"0":"")+n}
  var GUN=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"], GK=["Pt","Sa","Ça","Pe","Cu","Ct","Pz"];
  function wdOf(iso){var p=iso.split("-").map(Number); return (new Date(p[0],p[1]-1,p[2]).getDay()+6)%7}
  function dim(y,m){return new Date(y,m+1,0).getDate()}
  function AY(i){try{return U().fn.AY[i]}catch(e){return ""}}
  function dayLbl(iso){return (+iso.slice(8))+" "+AY(+iso.slice(5,7)-1)+" "+GUN[wdOf(iso)]}
  function shortDate(iso){if(!iso)return ""; return (+iso.slice(8))+" "+String(AY(+iso.slice(5,7)-1)).slice(0,3)}
  function hm(t){if(!t)return ""; var d=new Date(t); return pad(d.getHours())+":"+pad(d.getMinutes())}

  /* ---------- uygulamadan okuma ---------- */
  function isRT(){try{return U().div.id==="rotil"}catch(e){return false}}
  function opSec(){var u=U(); return isRT()&&u.sec&&u.sec.id==="cncg"}
  function lqA(l){return (isRT()&&l.sd==="k")?0:(+l.q||0)}
  function lines(iso){var L=U().secLines||{}; return L[iso]||[]}
  /* satır cirosu ve stok cirosu: uygulamanın kendi kuralı (UDY.fn.lnR / lnRS — Z-Rot aşık/gövde stoğa üretimde parça başı sabit ₺) */
  function lr(l){try{return U().fn.lnR(l)}catch(e){return (+l.q||0)*(+l.p||0)}}
  function lrs(l){try{return U().fn.lnRS(l)}catch(e){return l.zs?lr(l):0}}
  function lzr(l){try{return !!U().fn.zrStok(l)}catch(e){return false}}
  function birim(){try{return U().fn.stokBirimZrot()}catch(e){return 50}}
  function lstk(l){try{return U().fn.lnStk(l)}catch(e){return !!l.zs}}
  function stokOf(isos){var t=0; (isos||[]).forEach(function(iso){lines(iso).forEach(function(l){t+=lrs(l)})}); return t}
  /* toplam ciroyu müşteri / stok diye ikiye ayıran kısa satır (toplam = müşteri + stok) */
  function csTxt(tot,stk){return "müşteri "+money(tot-stk)+" ₺, stok "+money(stk)+" ₺"}
  function csHtml(tot,stk,cls){
    var m=tot-stk, pm=tot>0?Math.max(0,Math.min(100,m/tot*100)):100;
    return '<div class="cs'+(cls?' '+cls:'')+'" role="group" aria-label="'+esc("Ciro dağılımı: "+csTxt(tot,stk))+'"><span class="cb" aria-hidden="true"><i style="width:'+pm.toFixed(1)+'%"></i></span>'+
      '<span class="cm" aria-hidden="true"><i></i>Müşteri <b data-ycs="m">'+money(m)+'</b> ₺</span><span class="ck" aria-hidden="true"><i></i>Stok <b data-ycs="s">'+money(stk)+'</b> ₺</span></div>';
  }
  function ordById(id){var os=U().orders||[]; for(var i=0;i<os.length;i++)if(os[i].id===id)return os[i]; return null}
  function read(){
    var u=U(), app=$("app"), rows=$("rows"), today=u.today;
    var selTr=rows&&rows.querySelector("tr.day.sel"), sel=selTr?selTr.getAttribute("data-iso"):today;
    var wk=app.classList.contains("wkmode"), mode=!wk?"gun":($("pAy")&&$("pAy").getAttribute("aria-pressed")==="true")?"ay":"hafta";
    var days=[].map.call(rows?rows.querySelectorAll("tr.day"):[],function(tr){return {iso:tr.getAttribute("data-iso"),a:num(firstTxt(tr.querySelector("td.a"))),c:num(firstTxt(tr.querySelector("td.c")))}});
    var weeks=[].map.call(rows?rows.querySelectorAll("tr.week"):[],function(tr){return {wk:tr.getAttribute("data-wk"),lbl:firstTxt(tr.querySelector("td")),a:num(firstTxt(tr.querySelector("td.a"))),c:firstTxt(tr.querySelector("td.c")),cv:num(firstTxt(tr.querySelector("td.c")))}});
    var g=rows&&rows.querySelector("tr.grand"), grand={a:g?num(firstTxt(g.querySelector("td.a"))):0,c:g?firstTxt(g.querySelector("td.c")):""};
    var y=+sel.slice(0,4), m=+sel.slice(5,7)-1, n=dim(y,m), d=+sel.slice(8), w=wdOf(sel), f=Math.max(1,d-w), l=Math.min(n,d-w+6), wkDays=[];
    for(var i=f;i<=l;i++)wkDays.push(y+"-"+pad(m+1)+"-"+pad(i));
    var isos=mode==="gun"?[sel]:mode==="hafta"?wkDays:days.map(function(x){return x.iso});
    var ws=$("wsum"), wb=ws?ws.querySelectorAll("b"):[];
    var nb=$("needbox"), need=null;
    if(nb&&!nb.hidden){var ns=(txt($("needsub")).match(/[\d.]+/g)||[]).map(num); need={pc:num(txt($("needpc"))),done:ns[0]||0,req:ns[1]||0,rem:ns[2]||0}}
    var plans=["planboxD","planboxW","planboxM"].map(function(id){var b=$(id); if(!b||b.hidden)return null;
      var top=b.querySelector(".needtop span"); return {id:id,lbl:top?top.textContent.split("·")[0].trim():"Plan",when:top&&top.textContent.indexOf("·")>-1?top.textContent.split("·").slice(1).join("·").trim():"",pc:num(txt(b.querySelector(".needtop b"))),sub:txt(b.querySelector(".needsub"))}}).filter(Boolean);
    return {u:u,today:today,sel:sel,mode:mode,y:y,m:m,mk:sel.slice(0,7),days:days,weeks:weeks,grand:grand,wkDays:wkDays,isos:isos,
      et:num(txt($("etotal"))),er:txt($("erev")).replace(/\s*₺\s*$/,""),wsA:wb[0]?txt(wb[0]):"",wsR:wb[1]?txt(wb[1]).replace(/\s*₺\s*$/,""):"",
      need:need,plans:plans,status:txt($("status")),floor:$("tfloor")&&!$("tfloor").hidden,tedit:txt($("tedit"))};
  }

  /* ---------- rota (uretim-rota.js ile aynı mantık; veri doğrudan UDY.fn'den okunur) ---------- */
  var ORD={rotil:["gövde","pres","cnc aşık","diş/delik","kaynak","kaplama","montaj"],
    rozet:["testere","cnc","transfer","p. montaj","p. baskı","polisaj","boya","kaplama","montaj"],
    civata:["p. baskı","cnc","ovalama","ısıl işlem","kaplama"]};
  function rank(nm){var a=ORD[window.__DIV]||ORD.rotil, i=a.indexOf(fold(nm)); return i<0?99:i}
  function route(o){
    var u=U(), F=u.fn, out=[];
    (u.stages||[]).forEach(function(s,i){
      if(!(o.st||[])[i])return;
      var nd=0,d={q:0},mu=1; try{nd=F.need(o,s.sec); d=F.doneOf(o.id,s.sec)||{q:0}; mu=F.muOf(o,i)}catch(e){}
      var cl=!!(o.cl&&+o.cl[i]>0), dn=cl?nd:Math.min(+d.q||0,nd);
      var sp=(s.sec==="cncg"&&d.qo!=null)?{o:cl?nd:Math.min(d.qo||0,nd),k:cl?nd:Math.min(d.qk||0,nd)}:null;
      out.push({name:s.short||s.name,sec:s.sec,mu:mu,dn:dn,nd:nd,here:!!(u.sec&&s.sec===u.sec.id),sp:sp,ix:i});
    });
    out.sort(function(a,b){return (rank(a.name)-rank(b.name))||(a.ix-b.ix)});
    var bn=-1,bw=0,prevM=null;
    out.forEach(function(s,i){
      s.pc=s.nd?Math.min(100,Math.round(s.dn/s.nd*100)):0;
      s.state=s.nd&&s.dn>=s.nd?"done":(s.dn>0?"doing":"todo"); s.rem=Math.max(0,s.nd-s.dn);
      var m=Math.floor(s.dn/(s.mu||1));
      s.wait=(prevM===null||s.state==="done")?0:Math.max(0,prevM-m);
      if(s.wait>bw){bw=s.wait;bn=i}
      prevM=m;
    });
    if(bn>-1)out[bn].bn=true;
    return {steps:out,bn:bn>-1?out[bn]:null,here:out.filter(function(s){return s.here})[0]||null};
  }

  /* ---------- çizim parçaları ---------- */
  var IC={
    plus:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    srch:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M11 11l3.5 3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    l:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    r:'<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function partSVG(cat){
    var c="#3a3835", s='fill="none" stroke="'+c+'" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"', t='fill="none" stroke="'+c+'" stroke-width=".9" stroke-linecap="round"';
    if(cat===1||cat===5)return '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M22 40h36v6H22z" '+s+'/><path d="M27 40q0-14 13-14q13 0 13 14" '+s+'/><path d="M24 46h32l-3 6H27z" '+s+'/><path d="M36 26l1.5-14h5l1.5 14" '+s+'/><path d="M37 18h6M37.4 15h5.2" '+t+'/><circle cx="40" cy="36" r="3" '+s+'/></svg>';
    if(cat===2||cat===3)return '<svg viewBox="0 0 80 60" aria-hidden="true"><circle cx="22" cy="34" r="11" '+s+'/><circle cx="22" cy="34" r="5" '+s+'/><path d="M31 29h12l3 2h24v6H46l-3 2H31" '+s+'/><path d="M50 31v6M54 31v6M58 31v6M62 31v6M66 31v6" '+t+'/></svg>';
    return '<svg viewBox="0 0 80 60" aria-hidden="true"><path d="M16 44L64 18" '+s+' stroke-width="3.6"/><circle cx="14" cy="45" r="6" '+s+'/><circle cx="66" cy="17" r="6" '+s+'/><path d="M14 51v6M66 11V4" '+s+'/></svg>';
  }
  function dot(s){
    if(s.state==="done")return '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#1d1c1a"/><path d="M9.5 15.5l3.6 3.6 7.4-7.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    if(s.state==="todo")return '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="#fbfaf8" stroke="'+(s.bn?"#d6452c":"#cfc9bf")+'" stroke-width="2" stroke-dasharray="3 3"/></svg>';
    var r=9, c=2*Math.PI*r, p=Math.max(.04,s.pc/100);
    return '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13.5" fill="#fbfaf8" stroke="#e8892b" stroke-width="2"/><circle cx="15" cy="15" r="'+(r/2)+'" fill="none" stroke="#e8892b" stroke-width="'+r+'" stroke-dasharray="'+(c/2*p).toFixed(2)+' '+c.toFixed(2)+'" transform="rotate(-90 15 15)"/></svg>';
  }
  function stTxt(s){
    if(s.state==="done")return "Bitti";
    if(s.state==="doing")return "%"+s.pc+", kalan "+nf(s.rem)+(s.bn?", darboğaz":"");
    return "Başlamadı"+(s.bn?", darboğaz":"");
  }
  function stepsHtml(a){
    var n=a.steps.length;
    return '<ol class="yu-steps'+(a.here?' pad':'')+'" style="--n:'+n+'" aria-label="İşlem rotası">'+a.steps.map(function(s,i){
      var nx=a.steps[i+1], cls="yu-st is-"+s.state+(s.here?" is-here":"")+(s.bn?" is-bn":"");
      return '<li class="'+cls+'" aria-label="'+esc(s.name+": "+nf(s.dn)+" / "+nf(s.nd)+", "+stTxt(s)+(s.here?", bu bölüm":""))+'">'+
        (nx?'<span class="ln'+(s.state==="done"?" f":"")+'" aria-hidden="true"></span>':'')+
        '<span class="dot">'+dot(s)+'</span>'+
        '<span class="nm">'+(s.here?'<em class="here">Bu bölüm</em>':'')+'<b>'+esc(s.name)+'</b>'+(s.mu>1?'<i>×'+s.mu+'</i>':'')+'</span>'+
        '<span class="qt"><b>'+nf(s.dn)+'</b> / '+nf(s.nd)+'</span>'+
        '<span class="sx">'+esc(stTxt(s))+(s.sp?'<small>Ön '+nf(s.sp.o)+' · kanal '+nf(s.sp.k)+'</small>':'')+'</span></li>';
    }).join("")+'</ol>';
  }
  function unitOf(){var u=U(); return u.sec&&u.sec.id==="cncg"?"gövde":"parça"}
  function sayHtml(o,a){
    var h=a.here, parts=[];
    if(h){
      parts.push(h.mu>1?'<span>'+nf(o.qty)+' mamul = <b>'+nf(h.nd)+' '+unitOf()+'</b> (×'+h.mu+')</span>':'<span><b>'+nf(o.qty)+'</b> mamul</span>');
      parts.push(h.state==="done"?'<span>Bu bölüm <b>bitti ✓</b></span>':'<span>Bu bölümde kalan <b>'+nf(h.rem)+'</b></span>');
    }else parts.push('<span><b>'+nf(o.qty)+'</b> mamul</span>');
    if(a.bn)parts.push('<span class="dg">Darboğaz: <b>'+esc(a.bn.name)+'</b>, önünde '+nf(a.bn.wait)+' mamullük parça bekliyor</span>');
    return '<div class="yu-say">'+parts.join("")+'</div>';
  }
  function ORDER_CAT(o){
    var C=window.__DIV==="rozet"?["Çelik rozet","DKP rozet","Alm rozet","Bileşen siparişi"]:window.__DIV==="civata"?["Cıvata"]:["Z-Rot","Rotil","Rot başı","Rot mili","Yağlı Burç","Z-Rot Gövde"];
    return C[o&&o.cat]||"";
  }
  function prodOf(code){var ps=U().products||[], k=fold(code); for(var i=0;i<ps.length;i++)if(fold(ps[i].code)===k)return ps[i]; return null}
  function thumbOf(o,code){
    if(o&&o.th)return o.th; var p=prodOf(code); if(p&&(p.th||p.img))return p.th||p.img;
    var cat=U().catalog||[], k=fold(code); for(var i=0;i<cat.length;i++)if(fold(cat[i].code)===k&&cat[i].img)return cat[i].img;
    return "";
  }
  function nameOf(arr,id){if(!id)return ""; for(var i=0;i<(arr||[]).length;i++)if(arr[i].id===id)return arr[i].name||""; return ""}
  function dueTag(o,a){
    if(!o||!o.dd)return "";
    var fin=a&&a.steps.length&&a.steps.every(function(s){return s.state==="done"}), late=o.dd<U().today&&!fin;
    return '<span class="tag'+(late?' red':'')+'">Termin '+esc(shortDate(o.dd))+(late?', geçti':'')+'</span>';
  }

  /* ---------- gruplama ---------- */
  function groups(isos){
    var map={}, out=[];
    isos.forEach(function(iso){lines(iso).forEach(function(l,i){
      var k=l.o?"o:"+l.o:(l.cj?"j:"+l.cj:"c:"+(l.c||"")+"|"+(l.u||""));
      var g=map[k]; if(!g){g=map[k]={k:k,o:l.o?ordById(l.o):null,code:l.c||"",cust:l.u||"",cat:l.k,cj:!!(l.cj||l.zs),ls:[],q:0,qo:0,qk:0,rev:0,t:0,days:{}}; out.push(g)}
      g.ls.push({l:l,i:i,iso:iso}); g.q+=lqA(l); if(l.sd==="o")g.qo+=+l.q||0; if(l.sd==="k")g.qk+=+l.q||0;
      g.rev+=lr(l); g.t=Math.max(g.t,l.t||0); if(+l.q>0)g.days[iso]=(g.days[iso]||0)+lqA(l)+(l.sd==="k"?0:0);
    })});
    return out;
  }

  /* ---------- türlere göre (Rotil / Rot başı / Z-Rot …) ----------
     Toplamlar uygulamanın gün hesabıyla (dayA/dayR) birebir aynı kurulur: elle girilen kategori değerleri
     (secDays/secRev, secCols sırasıyla) + o günün TÜM üretim satırları (adet lqA, ciro q×p).
     Satırın türü: sipariş kategorisi (o.cat) → yoksa koddan sipariş/ürün kartı kategorisi → yoksa bölüm
     kategori adı tür adıysa o → hiçbiri değilse "Diğer". */
  var TUR_COL={"rotil":"#8fb4ff","rot başı":"#f0b36b","rot mili":"#c9a0f0","z-rot":"#7fd1a8","yağlı burç":"#e8d27a","z-rot gövde":"#5fc4c9",
    "çelik rozet":"#8fb4ff","dkp rozet":"#f0b36b","alm rozet":"#7fd1a8","bileşen siparişi":"#c9a0f0","tas":"#e8d27a","pul":"#5fc4c9","vida":"#e89a9a","ara parça":"#a7c47a",
    "din 931":"#8fb4ff","din 933":"#f0b36b","din 6914":"#7fd1a8"};
  var TUR_PAL=["#8fb4ff","#f0b36b","#7fd1a8","#c9a0f0","#e8d27a","#5fc4c9","#e89a9a","#a7c47a"];
  /* bölümün (Rotil / Rozet / Cıvata) kendi kategorileri: sipariş kategorisi (o.cat) ve ürün kartı kategorisi (p.cat, Ürünlerim ile aynı) */
  function turCats(){var u=U(), D=window.__DIV, oc=u.orderCats, pc=u.prCats;
    if(!oc)oc=D==="rozet"?["Çelik rozet","DKP rozet","Alm rozet","Bileşen siparişi"]:D==="civata"?["Cıvata"]:["Z-Rot","Rotil","Rot başı","Rot mili","Yağlı Burç","Z-Rot Gövde"];
    if(!pc)pc=D==="rozet"?oc.slice(0,4).concat(["Tas","Pul","Vida","Ara parça"]):oc.slice();
    var main=D==="rozet"?oc.slice(0,3):D==="civata"?[]:["Rotil","Rot başı","Rot mili","Z-Rot"];
    return {o:oc,p:pc,main:main}}
  function turBreak(isos){
    var u=U(), K=turCats(), byF={}, byCode={}, cols=u.secCols||null, D=u.secDays||{}, Rv=u.secRev||{}, map={}, out=[], tq=0, tr=0, ts=0, cv=window.__DIV==="civata";
    K.o.concat(K.p).forEach(function(n){if(n)byF[fold(n)]=n});
    function pName(p){if(cv&&p.cv&&p.cv.std)return String(p.cv.std); return (p.cat!=null&&K.p[+p.cat])||(p.cat==null&&K.p[0])||""}
    (u.products||[]).forEach(function(p){var k=fold(p.code), n=pName(p); if(k&&n&&byCode[k]===undefined)byCode[k]=n});
    (u.orders||[]).forEach(function(o){var k=fold(o.code); if(k&&byCode[k]===undefined&&o.cat!=null&&K.o[+o.cat])byCode[k]=K.o[+o.cat]});
    function g0(n){var g=map[n]; if(!g){g=map[n]={n:n,q:0,r:0,s:0,ps:[],pm:{}}; out.push(g)} return g}
    function add(n,q,r,pk,pv){var g=g0(n); g.q+=q; g.r+=r; tq+=q; tr+=r;
      if(pk){var x=g.pm[pk]; if(!x){x=g.pm[pk]=pv; x.q=0; x.r=0; x.os=[]; x.free=false; g.ps.push(x)} x.q+=q; x.r+=r;
        if(!pv.m){if(pv.o){if(x.os.indexOf(pv.o)<0)x.os.push(pv.o)}else if(!pv.stk)x.free=true}}}
    isos.forEach(function(iso){
      var dv=D[iso]||[], rv=Rv[iso]||[], nC=cols?cols.length:Math.max(dv.length,rv.length);
      for(var i=0;i<nC;i++){var q=+dv[i]||0, r=+rv[i]||0; if(q||r)add((cols&&byF[fold(cols[i])])||"Diğer",q,r,"m:",{m:1,c:"",o:null})}
      lines(iso).forEach(function(l){
        var o=l.o?ordById(l.o):null, pk=cv?byCode[fold(l.c)]:null;
        var n=pk||(o&&o.cat!=null&&K.o[+o.cat])||byCode[fold(l.c)]||(cols&&l.k>=0&&byF[fold(cols[l.k])])||"Diğer";
        var sk=lstk(l), rs=lrs(l); ts+=rs; if(rs)g0(n).s+=rs;
        add(n,lqA(l),lr(l),"c:"+fold(l.c)+(sk&&!l.o?"|stk":""),{c:l.c||"",o:o,stk:sk&&!l.o});
      });
    });
    K.main.forEach(function(n){if(!map[n])add(n,0,0)});
    function rk(n){var i=K.main.indexOf(n); return i>-1?i:n==="Diğer"?99:50}
    out.sort(function(a,b){return (rk(a.n)-rk(b.n))||(b.r-a.r)||(b.q-a.q)});
    out.forEach(function(g){delete g.pm});
    return {items:out,q:tq,r:tr,s:ts};
  }
  window.__yuTur=function(isos){return turBreak(isos)};   // salt-okunur; tutarlılık testi için
  /* tür satırına dokununca: o dönemde yapılan ürünler (kod bazında; elle girilen kategori değerleri tek satır) */
  var TUR_N=8;
  function turPsHtml(x,id,km){
    var F=U().fn, all=!!st.turAll[x.n], ps=x.ps.slice().sort(km==="a"?function(a,b){return (b.q-a.q)||(b.r-a.r)}:function(a,b){return (b.r-a.r)||(b.q-a.q)});
    var sh=all?ps:ps.slice(0,TUR_N), more=ps.length-sh.length;
    return '<div class="tps" id="'+id+'" role="list" aria-label="'+esc(x.n+" ürünleri")+'">'+sh.map(function(p){
        var th="", nm="", ttl=p.m?"Elle girilen":p.c||"Kodsuz satır";
        if(!p.m){th=(p.o&&p.o.th)||""; if(!th)try{th=(F.codeThumb&&F.codeThumb(p.c))||""}catch(e){} if(!th)th=thumbOf(p.o,p.c);
          var pn=prodOf(p.c); nm=(pn&&(pn.name||pn.ad))||""}
        else nm="kategori toplamı, ürün kodu yok";
        var o1=!p.m&&(p.os||[])[0], go=o1&&o1.id?' data-yo="'+esc(o1.id)+'" title="Siparişi aç"':'';
        return '<div class="tp'+(go?' go':'')+'" role="listitem" data-q="'+p.q+'" data-r="'+p.r+'"><span class="tpa"'+go+'>'+
          '<span class="pi" aria-hidden="true">'+(th?'<img alt="" loading="lazy" src="'+esc(th)+'">':'')+'</span>'+
          '<span class="pn"><b>'+esc(ttl)+'</b>'+(nm&&nm!==ttl?'<small>'+esc(nm)+'</small>':'')+'</span>'+
          '<span class="pq">'+(p.q?'<b>'+nf(p.q)+'</b> adet':'–')+'</span>'+
          '<span class="pr" title="'+esc(money(p.r)+" ₺")+'">'+(p.r?'<b>'+nf(p.r)+'</b> ₺':'–')+'</span></span>'+(p.m?'':ordChips(p))+'</div>';
      }).join("")+
      (more>0?'<button type="button" class="tmore" data-yturall="'+esc(x.n)+'" aria-label="'+esc(x.n+": "+more+" ürün daha göster")+'">+'+more+' daha</button>':'')+'</div>';
  }
  /* ürünün bağlı olduğu siparişler (dokununca sipariş ayrıntısı açılır); siparişe bağlı olmayan üretim "siparişsiz" */
  function ordChips(p){var os=p.os||[], sh=os.slice(0,3);
    return '<span class="pos">'+sh.map(function(o){var t=(o.cust||"Müşteri yok")+(o.no?" · "+o.no:"");
        return '<button type="button" class="poc" data-yo="'+esc(o.id)+'" aria-label="'+esc("Sipariş: "+(p.c||"")+", "+t+", ayrıntıyı aç")+'">'+esc(t)+' <i aria-hidden="true">›</i></button>'}).join("")+
      (os.length>3?'<span class="pox">+'+(os.length-3)+' sipariş</span>':'')+(p.stk?'<span class="pox">stok</span>':'')+(p.free||(!os.length&&!p.stk)?'<span class="pox">siparişsiz</span>':'')+'</span>';
  }
  function turHtml(isos,lbl,km,clr){
    var T=turBreak(isos), base=km==="a"?T.q:T.r;
    var per=(U().sec&&U().sec.id)+"|"+lbl+"|"+isos[0]+"|"+isos[isos.length-1]; if(st.turPer!==per){st.turPer=per; st.turOpen={}; st.turAll={}}
    return '<div class="tur" role="group" aria-label="'+esc(lbl+", türlere göre")+'"><div class="th"><span><b>'+esc(lbl)+'</b> · türlere göre</span>'+
        (clr?'<button type="button" class="tclr" data-ytclr="1" aria-label="'+esc("Seçimi kaldır, "+clr+" ayının tamamını göster")+'">× '+esc(clr)+' tamamı</button>':'')+'</div>'+
      '<div class="ts"><span><b>'+nf(T.q)+'</b> adet</span><span><b>'+nf(T.r)+'</b> ₺</span><small>çubuk: '+(km==="a"?'adet':'ciro')+' payı</small></div>'+
      (T.r?csHtml(T.r,T.s,"sm"):'')+
      (T.items.length?'':'<p class="te">Bu dönemde üretim girilmemiş.</p>')+
      '<ul>'+T.items.map(function(x,ix){
        var v=km==="a"?x.q:x.r, pc=base>0?v/base*100:0, z=!(x.q||x.r), c=x.n==="Diğer"?"#8d887f":(TUR_COL[fold(x.n)]||TUR_PAL[ix%TUR_PAL.length]);
        var al=x.n+": "+(z?"üretim yok":nf(x.q)+" adet, "+money(x.r)+" ₺, "+(km==="a"?"adet":"ciro")+" payı yüzde "+Math.round(pc));
        var ex=!z&&x.ps.length>0, op=ex&&!!st.turOpen[x.n], id="yu-tp-"+ix;
        return '<li class="'+(z?'z':'')+(op?' on':'')+'" style="--tc:'+c+'"'+(ex?'':' aria-label="'+esc(al)+'"')+'>'+
          (ex?'<button type="button" class="tb" data-ytur="'+esc(x.n)+'" data-q="'+x.q+'" data-r="'+x.r+'" data-np="'+x.ps.length+'" aria-expanded="'+op+'" aria-controls="'+id+'" aria-label="'+esc(al+", ürünleri "+(op?"gizle":"göster"))+'">':'<div class="tb">')+
          '<span class="nm"><i aria-hidden="true"></i>'+esc(x.n)+(ex?'<em class="cv" aria-hidden="true"></em>':'')+'</span>'+
          '<span class="q" aria-hidden="true">'+(x.q?'<b>'+nf(x.q)+'</b> adet':'–')+'</span>'+
          '<span class="r" aria-hidden="true" title="'+esc(money(x.r)+" ₺")+'">'+(x.r?'<b>'+nf(x.r)+'</b> ₺':'–')+'</span>'+
          '<span class="p" aria-hidden="true">'+(z?'':(pc>0&&pc<0.5?'<%1':'%'+nf(pc)))+'</span>'+
          '<span class="bar" aria-hidden="true"><i style="width:'+(pc>0?Math.max(1.5,pc).toFixed(1):0)+'%"></i></span>'+(ex?'</button>':'</div>')+
          (op?turPsHtml(x,id,km):'')+'</li>';
      }).join("")+'</ul></div>';
  }

  /* ---------- kart ---------- */
  function cardHtml(g,S){
    var o=g.o, a=o?route(o):null, F=U().fn;
    var title=o?(function(){try{return F.oTi(o)}catch(e){return o.code}})():g.code;
    var pn=prodOf(g.code), nm=(pn&&(pn.name||pn.ad))||(o?ORDER_CAT(o):"");
    var th=thumbOf(o,g.code);
    var cust=o?(o.cust||"Müşteri yok"):(g.cust||"");
    var sub=o?esc(cust)+(o.od?', sipariş '+esc(shortDate(o.od)):''):(g.cj?'Bileşen / stok satırı':(cust?esc(cust)+', siparişsiz':'Siparişsiz, stok için'));
    var per=S.mode==="gun"?(S.sel===S.today?"bugün":"o gün"):S.mode==="hafta"?"bu hafta":"bu ay";
    var zero=S.mode==="gun"&&g.ls.some(function(x){return !(+x.l.q>0)}), opn=st.open[g.k]!==undefined?st.open[g.k]:zero;
    var split=g.qo||g.qk, zr=g.ls.some(function(x){return lzr(x.l)});
    var h='<article class="yu-card'+(zero?' is-zero':'')+'" data-yk="'+esc(g.k)+'">'+
      '<div class="yu-top">'+
        (o?'<button type="button" class="pic" data-yo="'+esc(o.id)+'" aria-label="'+esc(title)+' siparişini aç">':'<div class="pic">')+(th?'<img alt="" src="'+esc(th)+'">':partSVG(o?o.cat:g.cat))+(o?'</button>':'</div>')+
        '<div class="tt"><div class="t1">'+(o?'<button type="button" class="ttl" data-yo="'+esc(o.id)+'"><b>'+esc(title)+'</b></button>':'<b>'+esc(title)+'</b>')+(nm&&nm!==title?'<span>'+esc(nm)+'</span>':'')+'</div>'+
          '<div class="ss">'+(o?'<button type="button" class="lnk" data-yo="'+esc(o.id)+'">'+sub+'</button>':'<span>'+sub+'</span>')+dueTag(o,a)+'</div></div>'+
        '<div class="today"><div class="v">'+nf(g.q)+'<small>'+per+'</small></div>'+
          '<div class="s">'+(split?'Ön <b>'+nf(g.qo)+'</b>, kanal <b>'+nf(g.qk)+'</b>, ':'')+money(g.rev)+' ₺'+(zr?'<small class="zsk">stok · '+nf(birim())+' ₺/adet</small>':'')+'</div>'+
          (S.mode==="gun"?'<button type="button" class="edt" data-ye="'+esc(g.k)+'" aria-expanded="'+opn+'">'+(opn?'Kapat':'Düzenle')+'</button>':'')+
          (o?'<button type="button" class="edt" data-yo="'+esc(o.id)+'">Siparişi aç ›</button>':'')+
        '</div>'+
      '</div>';
    if(a&&a.steps.length)h+=sayHtml(o,a)+stepsHtml(a);
    else h+='<div class="yu-free"><span>'+(g.cj?'Bu satır bileşen / stok satırı; sipariş aşama takibi yok.':'Bu ürün bir siparişe bağlı değil; aşama takibi yok.')+'</span>'+
      (g.cj?'':'<button type="button" class="lnk" data-ysrch="'+esc(g.code)+'">Siparişten gir</button>')+'</div>';
    if(S.mode!=="gun"){
      var ds=Object.keys(g.days).sort();
      if(ds.length)h+='<div class="yu-days"><span class="mut">'+ds.length+' gün üretildi</span>'+ds.map(function(iso){return '<button type="button" class="chip" data-yday="'+iso+'">'+(+iso.slice(8))+' '+esc(String(AY(+iso.slice(5,7)-1)).slice(0,3))+' · '+nf(g.days[iso])+'</button>'}).join("")+'</div>';
    }else if(opn)h+=editHtml(g);
    return h+'</article>';
  }
  function editHtml(g){
    var u=U(), op=opSec();
    return '<div class="yu-ed">'+g.ls.map(function(x){
      var l=x.l, i=x.i, arm=st.arm===i;
      return '<div class="yu-lr'+(+l.q>0?'':' z')+(st.chip&&st.chip.i===i?' ed':'')+'" data-yi="'+i+'">'+
        '<div class="lm"><b>'+(l.sd==="o"?"Ön işleme":l.sd==="k"?"Kanal işleme":(+l.q>0?"Üretim satırı":"Adet girilmedi"))+'</b>'+chipsHtml(l,i)+'</div>'+
        ((op&&!l.cj&&document.querySelector('#lines .line[data-idx="'+i+'"] [data-sdset]'))?'<div class="sg" role="group" aria-label="Ön veya kanal işleme"><button type="button" data-ysd="'+i+'|o" aria-pressed="'+(l.sd==="o")+'">Ön</button><button type="button" data-ysd="'+i+'|k" aria-pressed="'+(l.sd==="k")+'">Kanal</button></div>':'')+
        '<div class="stp"><button type="button" data-yq="'+i+'|dec" aria-label="Azalt">−</button><input type="number" inputmode="numeric" min="0" data-yqi="'+i+'" value="'+(+l.q||0)+'" aria-label="'+esc(l.c)+' adet"><button type="button" data-yq="'+i+'|inc" aria-label="Artır">+</button></div>'+
        '<span class="amt"'+(lzr(l)?' title="'+esc("Stoğa üretim: adet × "+nf(birim())+" ₺")+'"':'')+'>'+money(lr(l))+' ₺</span>'+
        (arm?'<span class="cf"><button type="button" class="del" data-yx2="'+i+'">Evet, sil</button><button type="button" class="gh" data-yxn="1">Vazgeç</button></span>'
            :'<span class="ac"><button type="button" class="gh" data-ydt="'+i+'">Ayrıntı</button><button type="button" class="gh red" data-yx="'+i+'" aria-label="'+esc(l.c)+' satırını sil">Sil</button></span>')+
        (st.chip&&st.chip.i===i?chipEdHtml(l,i):'')+
      '</div>';
    }).join("")+'</div>';
  }

  /* ---------- satır çipleri: saat (başlangıç–bitiş), operatör, makine ---------- */
  function wkX(a,b){try{return U().fn.wkNetX(a,b)}catch(e){return null}}
  function durTxt(a,b){var n=wkX(a,b); if(!n)return ""; var m=n.net, h=Math.floor(m/60), r=m%60; return (h?h+" sa":"")+(h&&r?" ":"")+(r||!h?r+" dk":"")}
  function secEmps(){var u=U(), es=[]; try{es=u.fn.empsInSec(u.sec.id)}catch(e){} return es||[]}
  function secMacs(){var u=U(), ms=[]; try{ms=u.fn.machinesInSec(u.sec.id)}catch(e){} return (ms&&ms.length)?ms:(u.machines||[])}
  function macName(id){var u=U(), m=(u.machines||[]).filter(function(x){return x.id===id})[0]; if(!m)return ""; try{return u.fn.macLabel(m)}catch(e){return m.name||""}}
  function empName(l){return nameOf(U().employees,l.e)||l.op||""}
  function chipsHtml(l,i){
    var a=l.a||"", b=l.b||"", n=(a&&b)?wkX(a,b):null, emp=empName(l), mac=nameOf(U().machines,l.m)||macName(l.m), on=st.chip&&st.chip.i===i?st.chip.f:"";
    var tm=a?(a+"–"+(b||"…")):(hm(l.t)?hm(l.t)+"–…":"Saat");
    var h='<span class="chips">'+
      '<button type="button" class="chip'+(a?'':' mt')+(a&&b&&!n?' bad':'')+'" data-ychip="'+i+'|t" aria-expanded="'+(on==="t")+'" aria-label="Başlangıç ve bitiş saati: '+esc(tm)+'"><span aria-hidden="true">🕘</span> '+esc(tm)+(n?'<em>'+esc(durTxt(a,b))+'</em>':'')+(n&&n.nd?'<i class="nd">ertesi gün</i>':'')+'</button>'+
      '<button type="button" class="chip'+(emp?'':' mt')+'" data-ychip="'+i+'|o" aria-expanded="'+(on==="o")+'" aria-label="Operatör: '+esc(emp||"seçilmedi")+'"><span aria-hidden="true">👤</span> '+esc(emp||"Operatör")+'</button>'+
      '<button type="button" class="chip'+(mac?'':' mt')+'" data-ychip="'+i+'|m" aria-expanded="'+(on==="m")+'" aria-label="Makine: '+esc(mac||"seçilmedi")+'"><span aria-hidden="true">⚙</span> '+esc(mac||"Makine")+'</button>'+
      (l.nt?'<span class="cnt">📝 '+esc(l.nt)+'</span>':'')+
    '</span>';
    return h;
  }
  function lastEmp(){try{return U().fn.curEmp()||""}catch(e){return ""}}
  function lastMac(){try{return U().fn.curMac()||""}catch(e){return ""}}
  function chipDraft(l){
    var d=st.chip.d; if(d)return d;
    d=st.chip.d={a:l.a||hm(l.t)||"",b:l.b||"",e:l.e||(l.op?"":lastEmp()),op:l.op||"",m:l.m||lastMac()};
    return d;
  }
  function chipEdHtml(l,i){
    var d=chipDraft(l), f=st.chip.f, u=U(), es=secEmps(), all=u.employees||[], ms=secMacs();
    var oth=all.filter(function(e){return es.indexOf(e)<0});
    var o1=function(e){return '<option value="'+esc(e.id)+'"'+(e.id===d.e?' selected':'')+'>'+esc(e.name||"")+'</option>'};
    var empSel=all.length?'<select data-ycf="e" aria-label="Operatör">'+'<option value="">Seçilmedi</option>'+
        (es.length&&oth.length?'<optgroup label="Bu bölüm">'+es.map(o1).join("")+'</optgroup><optgroup label="Diğer elemanlar">'+oth.map(o1).join("")+'</optgroup>':(es.length?es:all).map(o1).join(""))+'</select>'
      :'<input type="text" data-ycf="op" list="yu-opdl" maxlength="60" autocomplete="off" placeholder="Operatör adı" value="'+esc(d.op)+'" aria-label="Operatör"><datalist id="yu-opdl">'+((u.fn.opRecent&&u.fn.opRecent())||[]).map(function(n){return '<option value="'+esc(n)+'">'}).join("")+'</datalist>';
    var cur=d.m&&!ms.some(function(m){return m.id===d.m})?(u.machines||[]).filter(function(m){return m.id===d.m}):[];
    var macSel='<select data-ycf="m" aria-label="Makine"><option value="">Seçilmedi</option>'+ms.concat(cur).map(function(m){return '<option value="'+esc(m.id)+'"'+(m.id===d.m?' selected':'')+'>'+esc(macName(m.id))+'</option>'}).join("")+'</select>';
    return '<div class="cx" role="group" aria-label="Saat, operatör ve makine">'+
      '<div class="cxg'+(f==="t"?' on':'')+'"><small>Başlangıç</small><span class="tr"><input type="time" data-ycf="a" value="'+esc(d.a)+'" aria-label="Başlangıç saati"><button type="button" class="nw" data-ynow="a">şimdi</button></span></div>'+
      '<div class="cxg'+(f==="t"?' on':'')+'"><small>Bitiş</small><span class="tr"><input type="time" data-ycf="b" value="'+esc(d.b)+'" aria-label="Bitiş saati"><button type="button" class="nw" data-ynow="b">şimdi</button></span></div>'+
      '<div class="cxg'+(f==="o"?' on':'')+'"><small>Operatör</small>'+empSel+'</div>'+
      '<div class="cxg'+(f==="m"?' on':'')+'"><small>Makine</small>'+macSel+'</div>'+
      '<div class="cxf"><span class="cxi" id="yu-cxi">'+cxInfo(d)+'</span><button type="button" class="gh" data-ycx="0">Vazgeç</button><button type="button" class="sv" data-ycx="1"'+(cxBad(d)?' disabled':'')+'>Kaydet</button></div>'+
    '</div>';
  }
  function cxBad(d){return !!(d.a&&d.b&&!wkX(d.a,d.b))}
  function cxInfo(d){
    if(!d.a&&!d.b)return 'Saat girilmedi';
    if(!d.a||!d.b)return (d.a?'Bitiş':'Başlangıç')+' saatini de gir';
    var n=wkX(d.a,d.b); if(!n)return '<b class="er">⚠ Bitiş, başlangıçla aynı olamaz</b>';
    return 'Net süre <b>'+esc(durTxt(d.a,d.b))+'</b>'+(n.br?' · mola −'+n.br+' dk düşüldü':'')+(n.nd?' · <b class="nd">⚠ bitiş başlangıçtan önce: ertesi gün sayıldı</b>':'');
  }
  function cxRefresh(){var d=st.chip&&st.chip.d; if(!d)return; var el=$("yu-cxi"); if(el)el.innerHTML=cxInfo(d); var sv=root.querySelector('.yu-lr .cx .sv'); if(sv)sv.disabled=cxBad(d)}
  function cxSave(){
    var c=st.chip; if(!c||!c.d)return; var d=c.d, l=lines(U().fn.selected())[c.i]; if(!l){st.chip=null; render(); return}
    var p={};
    if((d.a||"")!==(l.a||""))p.a=d.a; if((d.b||"")!==(l.b||""))p.b=d.b;
    if((U().employees||[]).length){if((d.e||"")!==(l.e||""))p.emp=d.e}
    else if((d.op||"")!==(l.op||""))p.op=d.op;
    if((d.m||"")!==(l.m||""))p.mac=d.m;
    st.chip=null;
    if(Object.keys(p).length){try{U().act.lineSet(c.i,p)}catch(e){}}
    render();
  }

  /* ---------- sol özet kartı ---------- */
  function sumHtml(S){
    var u=U(), T=u.secTargets||{}, M=AY(S.m);
    var lbl=S.mode==="gun"?dayLbl(S.sel):S.mode==="hafta"?(function(){var a=S.wkDays[0],b=S.wkDays[S.wkDays.length-1]; return (+a.slice(8))+(a!==b?"–"+(+b.slice(8)):"")+" "+M+" haftası"})():M+" "+S.y;
    var gs=groups(S.isos).filter(function(g){return g.q>0||g.rev>0}), tgt=S.mode==="gun"?T.da:S.mode==="hafta"?T.wa:T.ma;
    var tname=S.mode==="gun"?"Günlük":S.mode==="hafta"?"Haftalık":"Aylık";
    var er=num(S.er), avg=S.et?er/S.et:0;
    // üst bilgi: kısa çipler + hedef satırı (sıkışık tek paragraf yerine)
    var meta=gs.length?'<span>'+gs.length+' çeşit ürün</span>'+(avg?'<span>ort. <b>'+money(avg)+'</b> ₺/adet</span>':''):'<span>Henüz adet girilmedi</span>';
    var tpc=tgt?Math.round(S.et/tgt*100):0;
    var tgl=tgt?'<div class="tgr"><span class="tl">'+tname+' hedef <b>'+nf(tgt)+'</b></span><span class="pb sm"><i style="width:'+Math.min(100,tpc)+'%"></i></span><b class="tp">%'+nf(tpc)+'</b><button type="button" class="lnk" data-px="#tedit">Hedefler</button></div>'
      :'<div class="tgr no"><span class="tl">'+tname+' hedef yok</span><button type="button" class="tgb" data-px="#tedit">Hedef belirle</button></div>';
    var h='<div class="lb">'+esc(lbl)+', bu bölüm</div>'+
      '<div class="two'+((nf(S.et)+nf(er)).length>9?' lg':'')+'"><div><div class="v">'+nf(S.et)+'<small>adet</small></div></div><div><div class="v" title="'+esc((S.er||"0")+" ₺")+'">'+nf(er)+'<small>₺</small></div></div></div>'+
      (er?csHtml(er,stokOf(S.isos)):'')+
      '<div class="meta">'+meta+'</div>'+tgl;
    var curMo=S.mk===S.today.slice(0,7), lastIso=S.mk+"-"+pad(dim(S.y,S.m));
    if(S.need){
      var pc=Math.max(0,Math.min(100,S.need.pc));
      h+='<hr><div class="need"><div class="row"><span class="lb">'+esc(M)+' sipariş ihtiyacı</span><span class="pc">%'+nf(S.need.pc)+'</span></div>'+
        '<div class="pb"><i style="width:'+pc+'%"></i></div>'+
        '<div class="note">'+nf(S.need.done)+' / '+nf(S.need.req)+' '+unitOf()+' yapıldı, kalan <b>'+nf(S.need.rem)+'</b></div>';
      // hedef temposu: kalan ihtiyaç / ay sonuna kalan iş günü (Pt–Cu, bugün dahil)
      if(curMo&&S.need.rem>0){
        var left=wdc(S.today,lastIso);
        h+='<div class="pace">'+(left?'Ay sonuna <b>'+left+'</b> iş günü kaldı (bugün dahil). Günde <b>'+nf(Math.ceil(S.need.rem/left))+'</b> '+unitOf()+' yapılırsa ay sonunda biter.'
          :'Bu ay iş günü kalmadı; kalan <b>'+nf(S.need.rem)+'</b> '+unitOf()+' sonraki aya kalır.')+'</div>';
      }
      h+='</div>';
    }
    if(S.plans.length)h+='<hr class="dk"><div class="pls">'+S.plans.map(function(p){
      return '<button type="button" class="pl" data-px="#'+p.id+'"><span class="r1"><span>'+esc(p.lbl)+(p.when?' <small>'+esc(p.when)+'</small>':'')+'</span><b>%'+nf(p.pc)+'</b></span><span class="pb sm"><i style="width:'+Math.min(100,p.pc)+'%"></i></span><span class="nt">'+esc(p.sub)+'</span></button>';
    }).join("")+'</div>';
    return h+calHtml(S,M,curMo);
  }
  function wdc(a,b){try{var n=U().fn.wdCount(a,b); if(typeof n==="number")return n}catch(e){} var c=0; for(var d=a,g=0;d<=b&&g<40;g++){if(wdOf(d)<5)c++; var p=d.split("-").map(Number), x=new Date(p[0],p[1]-1,p[2]+1); d=x.getFullYear()+"-"+pad(x.getMonth()+1)+"-"+pad(x.getDate())} return c}
  function delta(cur,prev){if(!(prev>0))return ""; var p=Math.round((cur-prev)/prev*100);
    return '<em class="dl '+(p>0?'up':p<0?'dn':'eq')+'" aria-label="'+(p>0?'yüzde '+p+' fazla':p<0?'yüzde '+(-p)+' az':'aynı')+'">'+(p>0?'▲':p<0?'▼':'=')+' %'+nf(Math.abs(p))+'</em>'}
  var prevAsk={};
  function prevMonth(S){
    // önceki ayın gün toplamları: uygulamanın kendi önbelleği (UDY.dayTotals); yoksa bir kez salt-okunur yükletilir
    var u=U(), y=S.m?S.y:S.y-1, m=S.m?S.m-1:11, mk=y+"-"+pad(m+1), key=(u.sec&&u.sec.id)+"|"+mk, dt=u.dayTotals||{};
    var m0=dt[key];
    if(!m0){if(!prevAsk[key]){prevAsk[key]=1; setTimeout(function(){try{u.act.loadDash([mk])}catch(e){}},0)} return null}
    var cut=S.mk===S.today.slice(0,7)?+S.today.slice(8):31, r=0, a=0, nd=0, R=0, A=0, ND=0;
    Object.keys(m0).forEach(function(iso){if(iso.slice(0,7)!==mk)return; var e=m0[iso]||{}, ok=(e.a||e.r);
      R+=e.r||0; A+=e.a||0; if(ok)ND++;
      if(+iso.slice(8)<=cut){r+=e.r||0; a+=e.a||0; if(ok)nd++}});
    return {mk:mk,M:AY(m),cut:Math.min(cut,dim(y,m)),full:cut>=dim(y,m),r:r,a:a,nd:nd,R:R,A:A,ND:ND};
  }
  /* ---------- ortalamalar: bu ay (üretim yapılan gün başına) + önceki tamamlanmış ayların aylık ortalaması ----------
     Görülen ay #rows tablosundan (takvimle aynı sayılar); önceki aylar uygulamanın gün önbelleğinden (UDY.dayTotals, aynı lnR/lnRS kuralı).
     Eksik aylar tek seferde salt-okunur yükletilir (UDY.act.loadDash), yüklenene kadar "hesaplanıyor…". */
  var AVN=6, avgAsk={};
  function avgPrev(S){
    var u=U(), sid=u.sec&&u.sec.id, dt=u.dayTotals||{}, ms=[], miss=[];
    for(var i=1;i<=AVN;i++){var y=S.y, m=S.m-i; while(m<0){m+=12; y--} ms.push({y:y,m:m,mk:y+"-"+pad(m+1)})}
    ms.forEach(function(x){var m0=dt[sid+"|"+x.mk]; if(!m0){miss.push(x.mk); return}
      var a=0,r=0,nd=0; Object.keys(m0).forEach(function(iso){if(iso.slice(0,7)!==x.mk)return; var e=m0[iso]||{}, ea=+e.a||0, er=+e.r||0; a+=ea; r+=er; if(ea||er)nd++});
      x.a=a; x.r=r; x.nd=nd});
    if(miss.length){
      var k=sid+"|"+miss.join(","), q=avgAsk[k]||(avgAsk[k]={n:0,t:0}), t=Date.now();
      if(q.n>=8&&t-q.t>4000)return {fail:true};
      if(t-q.t>1500&&q.n<8){q.n++; q.t=t; setTimeout(function(){try{u.act.loadDash(miss)}catch(e){}},0); setTimeout(schedule,2000)}
      return {wait:true};
    }
    var used=ms.filter(function(x){return x.a||x.r}), A=0,R=0,ND=0;
    used.forEach(function(x){A+=x.a; R+=x.r; ND+=x.nd});
    var k2=used.length;
    return {k:k2,used:used,A:A,R:R,ND:ND,mA:k2?A/k2:0,mR:k2?R/k2:0,dA:ND?A/ND:0,dR:ND?R/ND:0};
  }
  function avgCalc(S){
    var cut=S.mk===S.today.slice(0,7)?S.today:"9999", a=0, r=0, nd=0;
    S.days.forEach(function(d){if(d.iso>cut)return; a+=d.a; r+=d.c; if(d.a||d.c)nd++});
    return {a:a,r:r,nd:nd,dA:nd?a/nd:0,dR:nd?r/nd:0,cur:cut!=="9999",P:avgPrev(S)};
  }
  function avgHtml(S,M){
    var X=avgCalc(S), P=X.P, cA=AY(S.m);
    function row(k,sm,a,r,cl,al){return '<div class="rw'+(cl?' '+cl:'')+'" role="listitem" aria-label="'+esc(al)+'"><span class="k" aria-hidden="true">'+esc(k)+(sm?'<small>'+esc(sm)+'</small>':'')+'</span><b aria-hidden="true" data-yav="a">'+a+'</b><b aria-hidden="true" data-yav="r">'+r+'</b></div>'}
    function tl(v){return nf(v)+'<small>₺</small>'}
    var rng=X.cur?"1–"+(+S.today.slice(8))+" "+cA:"ay tamamı";
    var h='<hr class="avh"><div class="yav" role="group" aria-label="Ortalamalar">'+
      '<div class="hd" aria-hidden="true"><span class="lb">Ortalamalar</span><span>Adet</span><span>Ciro</span></div><div role="list">'+
      row(cA+" toplamı",rng,nf(X.a),tl(X.r),"",cA+" toplamı ("+rng+"): "+nf(X.a)+" adet, "+nf(X.r)+" ₺")+
      row("Günlük ort.",X.nd?"üretim yapılan "+X.nd+" gün":"üretim yapılan gün yok",X.nd?nf(X.dA):"–",X.nd?tl(X.dR):"–","",X.nd?cA+" günlük ortalaması, üretim yapılan "+X.nd+" gün: "+nf(X.dA)+" adet, "+nf(X.dR)+" ₺":cA+" ayında üretim yapılan gün yok");
    if(P.wait)h+='<div class="rw sep wt" role="listitem"><span class="k">Aylık ortalama<small>önceki aylar</small></span><span class="ld">hesaplanıyor…</span></div>';
    else if(P.fail)h+='<div class="rw sep wt" role="listitem"><span class="k">Aylık ortalama<small>önceki aylar</small></span><span class="ld">şu an alınamadı</span></div>';
    else if(!P.k)h+='<div class="rw sep wt" role="listitem"><span class="k">Aylık ortalama<small>son '+AVN+' ay</small></span><span class="ld">önceki aylarda kayıt yok</span></div>';
    else{
      var o=P.used[P.used.length-1], n=P.used[0], span=(P.k>1?String(AY(o.m)).slice(0,3)+"–":"")+String(AY(n.m)).slice(0,3);
      var nm=P.used.slice().reverse().map(function(x){return AY(x.m)+" "+x.y}).join(", ");
      h+=row("Aylık ortalama","son "+P.k+" ay · "+span,nf(P.mA),tl(P.mR),"sep","Aylık ortalama, son "+P.k+" ay ("+nm+"): ayda "+nf(P.mA)+" adet, "+nf(P.mR)+" ₺")+
        row("Günlük ort.","bu "+P.k+" ayda "+P.ND+" üretim günü",P.ND?nf(P.dA):"–",P.ND?tl(P.dR):"–","",P.ND?"Son "+P.k+" ayın günlük ortalaması, "+P.ND+" üretim günü: "+nf(P.dA)+" adet, "+nf(P.dR)+" ₺":"");
      h+='</div>';
      if(X.nd&&P.ND)h+='<div class="cmpv">'+esc(cA)+' günlük ortalaması, son '+P.k+' ayın günlük ortalamasına göre: <span>adet '+delta(X.dA,P.dA)+'</span> <span>ciro '+delta(X.dR,P.dR)+'</span></div>';
      return h+'</div>';
    }
    return h+'</div></div>';
  }
  function calHtml(S,M,curMo){
    // takvim: günlük ciro/adet, hafta toplamı, ay özeti (sayılar #rows tablosundan, uygulamanın kendi hesabı)
    var km=st.calK==="a"?"a":"c", mx=0, mn=0, best=null;
    S.days.forEach(function(d){var v=km==="c"?d.c:d.a; if(d.iso<=S.today&&v>0){if(v>mx)mx=v; if(!mn||v<mn)mn=v; if(!best||v>(km==="c"?best.c:best.a))best=d}});
    var off=S.days.length?wdOf(S.days[0].iso):0, cells="", strip="", wi=0, selWk=null, wFrom=0, wks=[];
    S.weeks.forEach(function(w){if(w.wk<=S.sel)selWk=w.wk});
    function val(km2,a,c){return km2==="c"?(c?kisa(c):"–"):(a?nf(a):"–")}
    function closeWk(from,to){
      var w=S.weeks[wi++]||{wk:"",a:0,cv:0}, fut=w.wk>S.today, on=w.wk===selWk&&S.mode==="hafta";
      var rng=from+(to!==from?"–"+to:"")+" "+String(M).slice(0,3), pd=S.days.filter(function(d){var n=+d.iso.slice(8); return n>=from&&n<=to&&d.iso<=S.today&&(d.a||d.c)}).length;
      var wsk=stokOf(S.days.filter(function(d){var n=+d.iso.slice(8); return n>=from&&n<=to}).map(function(d){return d.iso}));
      var tl=rng+" haftası: "+nf(w.a)+" adet, "+money(w.cv)+" ₺"+(w.cv?" ("+csTxt(w.cv,wsk)+")":"");
      wks.push({w:w,rng:rng,pd:pd,on:on,fut:fut,s:wsk});
      var mainV=val(km,w.a,w.cv), subV=km==="c"?(w.a?nf(w.a):""):(w.cv?kisa(w.cv)+" ₺":""), subS=subV;
      var z=(w.a||w.cv)?'':' z';
      cells+=w.wk&&!fut?'<button type="button" class="wt'+(on?' on':'')+z+'" data-ywk="'+esc(w.wk)+'" title="'+esc(tl)+'" aria-label="'+esc(tl)+'"><b>'+esc(mainV)+(km==="c"&&mainV!=="–"?' ₺':'')+'</b>'+(subV?'<small>'+esc(subV)+'</small>':'')+'</button>'
        :'<span class="wt f" aria-hidden="true"></span>';
      strip+=w.wk&&!fut?'<button type="button" class="wb'+(on?' on':'')+z+'" data-ywk="'+esc(w.wk)+'" aria-label="'+esc(tl)+'"><small>'+esc(from+(to!==from?"–"+to:""))+'</small><b>'+esc(mainV)+(km==="c"&&mainV!=="–"?' ₺':'')+'</b><i>'+esc(subS||"–")+'</i></button>'
        :'<span class="wb f" aria-hidden="true"><small>'+esc(from+(to!==from?"–"+to:""))+'</small></span>';
    }
    for(var i=0;i<off;i++)cells+='<span class="c o" aria-hidden="true"></span>';
    S.days.forEach(function(d,ix){
      var n=+d.iso.slice(8), w=wdOf(d.iso), we=w>=5, fut=d.iso>S.today, v=km==="c"?d.c:d.a, has=!fut&&(d.a||d.c);
      if(!wFrom)wFrom=n;
      var lv=(has&&v&&mx)?Math.max(1,Math.min(5,Math.ceil(Math.sqrt(v/mx)*5))):0, sel=d.iso===S.sel&&S.mode==="gun", inW=S.mode==="hafta"&&S.isos.indexOf(d.iso)>-1;
      var dsk=(!fut&&d.c)?stokOf([d.iso]):0;
      var lbl=dayLbl(d.iso)+(we?" (hafta sonu)":"")+(d.iso===S.today?", bugün":"")+": "+(fut?"henüz gelmedi":nf(d.a)+" adet, "+money(d.c)+" ₺"+(d.c?" ("+csTxt(d.c,dsk)+")":""));
      var vv=has?val(km,d.a,d.c):"";
      cells+='<button type="button" class="c'+(lv?' lv'+lv:'')+(dsk>0?' sk':'')+(fut?' f':(!has?' e':''))+(we?' we':'')+(sel?' s':'')+(inW?' w':'')+(d.iso===S.today?' td':'')+'" data-yday="'+d.iso+'" title="'+esc(lbl)+'" aria-label="'+esc(lbl)+'"'+(sel?' aria-current="date"':'')+(fut?' tabindex="-1" aria-disabled="true"':'')+'>'+(dsk>0?'<span class="skm" aria-hidden="true"></span>':'')+'<span class="dn">'+n+'</span>'+(vv?'<span class="cv">'+esc(vv)+(km==="c"&&vv!=="–"?'<i class="tl">₺</i>':'')+'</span>':'')+'</button>';
      if(w===6||ix===S.days.length-1){for(var j=w+1;j<7;j++)cells+='<span class="c o" aria-hidden="true"></span>'; closeWk(wFrom,n); wFrom=0}
    });
    var skDays=cells.indexOf(' sk')>-1;
    var gc=num(S.grand.c), wd=S.days.filter(function(d){return d.iso<=S.today&&(d.a||d.c)}).length;
    var sc='<span class="sc" aria-hidden="true">az<i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><i class="lv4"></i><i class="lv5"></i>çok</span>';
    var h=avgHtml(S,M)+'<hr class="calh"><div class="calw'+(st.calOpen?' open':'')+'">'+
      '<div class="calt"><button type="button" class="ctg" data-ycalo="1" aria-expanded="'+(!!st.calOpen)+'"><span class="lb">'+esc(M)+' takvimi</span><span class="ch" aria-hidden="true">'+(st.calOpen?'Gizle':'Göster')+'</span></button>'+
        '<div class="ksg" role="group" aria-label="Takvimde ne gösterilsin"><button type="button" data-ycalk="c" aria-pressed="'+(km==="c")+'">Ciro</button><button type="button" data-ycalk="a" aria-pressed="'+(km==="a")+'">Adet</button></div></div>'+
      '<div class="cal">'+GK.map(function(x,i){return '<span class="h'+(i>=5?' we':'')+'">'+x+'</span>'}).join("")+'<span class="h hw">Hafta</span>'+cells+'</div>'+
      '<div class="wks" style="--n:'+Math.max(1,wks.length)+'" role="group" aria-label="Haftalar">'+strip+'</div>'+
      '<div class="legend"><span class="l1">'+sc+(mx?'<span>en çok <b>'+esc(km==="c"?kisa(mx)+" ₺":nf(mx))+'</b></span>':'')+'</span>'+
        '<span class="l2"><span>'+(km==="c"?'B = bin, M = milyon':'Günlük adet')+'</span><span class="hwn">'+(km==="c"?'Hafta altı: adet':'Hafta altı: ciro')+'</span></span>'+
        '<span class="l3"><span><i class="k td"></i>bugün</span><span><i class="k s"></i>seçili</span><span><i class="k we"></i>hafta sonu</span><span><i class="k f"></i>gelecek</span>'+(skDays?'<span><i class="k sk"></i>stok cirosu var</span>':'')+'</span></div>';
    // seçili hafta özeti (hafta kutusuna dokununca hafta görünümü açılır; burada kısa özet)
    var sw=null, swi=-1; wks.forEach(function(x,i){if(x.on){sw=x; swi=i}});
    if(sw){var pw=swi>0?wks[swi-1].w:null;
      h+='<div class="wkz"><div class="r1"><span>'+esc(sw.rng)+' haftası</span>'+(pw&&pw.cv?'<span class="cmp">önceki haftaya göre '+delta(sw.w.cv,pw.cv)+'</span>':'')+'</div>'+
        '<div class="r2"><span><b>'+esc(kisa(sw.w.cv))+'</b> ₺</span><span><b>'+nf(sw.w.a)+'</b> adet</span><span>'+sw.pd+' gün üretim</span>'+(sw.pd?'<span>ort. <b>'+esc(kisa(sw.w.cv/sw.pd))+'</b> ₺/gün</span>':'')+'</div>'+(sw.w.cv?csHtml(sw.w.cv,sw.s,"sm"):'')+'</div>';
    }
    // türlere göre (her zaman görünür): seçili gün / hafta / ay; bir şey seçilmediyse ayın tamamı
    var tk=U().sec&&U().sec.id; if(st.turK!==tk){st.turK=tk; st.turPick=false}
    var tm=st.turPick?S.mode:"ay";
    if(tm==="gun")h+=turHtml([S.sel],(+S.sel.slice(8))+" "+M+" "+GUN[wdOf(S.sel)],km,M);
    else if(tm==="hafta"){var wa=S.wkDays[0],wb=S.wkDays[S.wkDays.length-1]; h+=turHtml(S.wkDays,(+wa.slice(8))+(wa!==wb?"–"+(+wb.slice(8)):"")+" "+M,km,M)}
    else h+=turHtml(S.days.map(function(d){return d.iso}),M+" "+S.y,km,"");
    // ay özeti: toplam, en iyi gün, önceki ayla karşılaştırma
    var pm=prevMonth(S), avgD=wd?gc/wd:0, rows="";
    if(best)rows+='<button type="button" class="mr" data-yday="'+best.iso+'"><span>En iyi gün</span><b>'+esc(dayLbl(best.iso))+'</b><em>'+esc(km==="c"?kisa(best.c)+" ₺":nf(best.a)+" adet")+'</em></button>';
    if(pm&&(pm.r||pm.R)){
      var pAvg=pm.nd?pm.r/pm.nd:0, per=pm.full?pm.M+" geneline":pm.M+" 1–"+pm.cut+" arasına";
      rows+='<div class="mr cmp"><span>'+esc(per)+' göre</span><span class="dd"><span>ciro '+delta(gc,pm.r)+'</span>'+(pAvg&&avgD?'<span>ort./gün '+delta(avgD,pAvg)+'</span>':'')+'</span>'+
        '<small>'+esc(pm.M)+(pm.full?'':' 1–'+pm.cut)+': '+esc(kisa(pm.r))+' ₺, '+pm.nd+' gün'+(pm.full?'':' · ay toplamı '+esc(kisa(pm.R))+' ₺')+'</small></div>';
    }
    h+='<div class="mtot"><div class="r1"><span>'+esc(M)+' toplamı</span><b title="'+esc(money(gc)+" ₺")+'">'+esc(money(gc))+'<small>₺</small></b></div>'+
        '<div class="r2"><span><b>'+nf(S.grand.a)+'</b> adet</span>'+(wd?'<span>'+wd+' gün üretim</span><span>ort. <b>'+esc(kisa(avgD))+'</b> ₺/gün</span>':'')+'</div>'+
        (gc?csHtml(gc,stokOf(S.days.map(function(d){return d.iso})),"sm"):'')+
        (rows?'<div class="mrs">'+rows+'</div>':'')+'</div>'+
    '</div>';
    return h;
  }

  /* ---------- giriş çubuğu ---------- */
  function curOp(){if(st.op)return st.op; try{return localStorage.getItem("ud_curop")==="k"?"k":"o"}catch(e){return "o"}}
  function entryHtml(){
    var pk=st.pick?ordById(st.pick):null, op=curOp();
    return '<div class="yu-entry" role="search">'+
      '<label class="q">'+IC.srch+'<input id="yu-q" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Ürün kodu, müşteri veya sipariş no" aria-label="Ürün kodu, müşteri veya sipariş ara" value="'+esc(pk?(pk.code+" · "+(pk.cust||"")):st.q)+'"></label>'+
      (opSec()?'<div class="op" role="group" aria-label="Hangi işlem"><button type="button" data-yop="o" aria-pressed="'+(op==="o")+'">Ön işleme</button><button type="button" data-yop="k" aria-pressed="'+(op==="k")+'">Kanal işleme</button></div>':'')+
      '<input id="yu-n" class="n" type="number" inputmode="numeric" min="1" placeholder="Adet" aria-label="Adet" value="'+esc(st.n)+'">'+
      '<button type="button" class="go" data-yadd="1">Ekle</button>'+
      '<div class="sug" id="yu-sug" hidden></div></div>';
  }
  function candidates(q){
    var u=U(), F=u.fn, si=F.stageIdx(u.sec.id), fq=fold(q), op=curOp();
    var list=(u.orders||[]).filter(function(o){
      if(o.hold||!(o.st||[])[si])return false; if(!fq)return true;
      return fold((o.code||"")+" "+(o.cust||"")+" "+ORDER_CAT(o)+" "+(o.no||"")+" "+o.id).indexOf(fq)>-1;
    }).map(function(o){
      var nd=F.need(o,u.sec.id), d=F.doneOf(o.id,u.sec.id)||{q:0}, dn=(d.qo!=null)?(op==="k"?d.qk:d.qo):d.q, cl=!!(o.cl&&+o.cl[si]>0);
      return {o:o,rem:cl?0:Math.max(0,nd-dn),nd:nd};
    });
    list.sort(function(a,b){return ((a.rem>0?0:1)-(b.rem>0?0:1))||((b.o.ts||0)-(a.o.ts||0))});
    return list;
  }
  function sugRender(){
    var box=$("yu-sug"); if(!box)return;
    if(!st.sug){box.hidden=true; box.innerHTML=""; return}
    var q=st.q.trim(), c=candidates(q).slice(0,7);
    box.hidden=false;
    box.innerHTML=(c.length?c.map(function(x,i){var o=x.o; return '<button type="button" class="it" data-ypick="'+esc(o.id)+'" role="option"><b>'+esc(o.code)+'</b><span>'+esc((o.cust||"Müşteri yok")+(ORDER_CAT(o)?" · "+ORDER_CAT(o):""))+(o.dd?' · termin '+esc(shortDate(o.dd)):'')+'</span><em>'+(x.rem?nf(x.rem)+' kalan':'tamam ✓')+'</em></button>'}).join("")
      :'<div class="none">Bu bölümde eşleşen açık sipariş yok.</div>')+
      '<div class="ft"><button type="button" class="lnk" data-ysheet="1">Ürün ekleme penceresinde aç'+(q?' (“'+esc(q)+'”)':'')+'</button>'+(q?'<button type="button" class="lnk" data-yara="1">Geçmiş kayıtlarda ara</button>':'')+'</div>';
  }

  /* ---------- bugünün planı (uygulamanın #dayplanbox kutusunun aynası) ---------- */
  function dayPlanHtml(){
    var box=$("dayplanbox"); if(!box||box.hidden||!box.children.length)return "";
    var btns=[].slice.call(box.querySelectorAll("button")), bi=function(b){return btns.indexOf(b)};
    var hd=box.querySelector(".dph h3"), all=box.querySelector("[data-dpall]");
    return '<section class="yu-dp" aria-label="Günün planı"><div class="hd"><b>'+esc(txt(hd)||"Günün planı")+'</b>'+(all?'<button type="button" class="pri" data-ydp="'+bi(all)+'">Hepsini üretime gir</button>':'')+'</div>'+
      [].map.call(box.querySelectorAll(".dpr"),function(r){
        var au=r.querySelector("[data-dpau]"), go=r.querySelector("[data-dpgo]"), ok=r.querySelector(".dpok");
        return '<div class="r"><div class="t"><b>'+esc(txt(r.querySelector(".dpt b")))+'</b><small>'+esc(txt(r.querySelector(".dpt small")))+'</small></div>'+
          (au?'<button type="button" class="gh'+(au.getAttribute("aria-pressed")==="true"?' on':'')+'" data-ydp="'+bi(au)+'" aria-pressed="'+au.getAttribute("aria-pressed")+'">'+(au.getAttribute("aria-pressed")==="true"?'Otomatik açık':'Otomatik kapalı')+'</button>':'')+
          (go?'<button type="button" class="pri" data-ydp="'+bi(go)+'">Üretime gir</button>':(ok?'<span class="ok">Üretimde ✓</span>':''))+'</div>';
      }).join("")+'</section>';
  }

  /* ---------- hafta / ay şeritleri ---------- */
  function periodStripHtml(S){
    var items, mx=0;
    if(S.mode==="hafta")items=S.wkDays.map(function(iso){var d=S.days.filter(function(x){return x.iso===iso})[0]; return {k:iso,lbl:GK[wdOf(iso)]+" "+(+iso.slice(8)),a:d?d.a:0,fut:iso>S.today,attr:'data-yday="'+iso+'"'}});
    else items=S.weeks.map(function(w){return {k:w.wk,lbl:w.lbl,a:w.a,fut:w.wk>S.today,attr:'data-ywk="'+w.wk+'"'}});
    items.forEach(function(x){if(x.a>mx)mx=x.a});
    return '<div class="yu-strip'+(S.mode==="ay"?' wk':'')+'">'+items.map(function(x){
      var h=mx?Math.max(4,Math.round(x.a/mx*100)):0;
      return '<button type="button" class="b'+(x.fut?' f':'')+(x.k===S.today?' td':'')+'" '+x.attr+' aria-label="'+esc(x.lbl+": "+nf(x.a)+" adet")+'"><span class="bar"><i style="height:'+h+'%"></i></span><b>'+(x.a?nf(x.a):"–")+'</b><span class="l">'+esc(x.lbl)+'</span></button>';
    }).join("")+'</div>';
  }

  /* ---------- ana çizim ---------- */
  function headHtml(S){
    var u=U(), sec=u.sec||{}, stg=(u.stages||[]).filter(function(s){return s.sec===sec.id})[0];
    var subt=esc((u.div&&u.div.info&&u.div.info.name)||"")+' bölümü'+(stg?', '+esc(String(stg.name||"").toLocaleLowerCase("tr")):'')+(opSec()?' (ön + kanal)':'');
    var M=AY(S.m), t=S.mode==="gun"?dayLbl(S.sel):S.mode==="hafta"?(function(){var a=S.wkDays[0],b=S.wkDays[S.wkDays.length-1]; return (+a.slice(8))+(a!==b?"–"+(+b.slice(8)):"")+" "+M+" haftası"})():M+" "+S.y;
    var nxDis=S.mode==="gun"?S.sel>=S.today:S.mode==="hafta"?S.wkDays[S.wkDays.length-1]>=S.today:S.mk>=S.today.slice(0,7);
    var notNow=S.mode==="gun"?S.sel!==S.today:S.isos.indexOf(S.today)<0;
    return '<div class="yu-head"><div class="hx"><h1 class="h1">'+esc(sec.name||"")+'</h1><div class="sub">'+subt+'</div></div>'+
      '<div class="dnav"><button type="button" data-ynav="-1" aria-label="Önceki">'+IC.l+'</button><span class="t" aria-live="polite">'+esc(t)+'</span><button type="button" data-ynav="1" aria-label="Sonraki"'+(nxDis?' disabled':'')+'>'+IC.r+'</button></div>'+
      '<div class="seg" role="group" aria-label="Dönem"><button type="button" data-px="#pGun" aria-pressed="'+(S.mode==="gun")+'">Gün</button><button type="button" data-px="#pHafta" aria-pressed="'+(S.mode==="hafta")+'">Hafta</button><button type="button" data-px="#pAy" aria-pressed="'+(S.mode==="ay")+'">Ay</button></div>'+
      '<button type="button" class="cta" data-px="#addItem">'+IC.plus+'Üretim gir</button></div>'+
      '<div class="yu-tools">'+(notNow?'<button type="button" class="tl b" data-ytoday="1">Bugüne dön</button>':'')+
        '<button type="button" class="tl" data-px="#tplan">Plan</button><button type="button" class="tl" data-px="#tedit">'+esc(/belirle/i.test(S.tedit)?"Hedef belirle":"Hedefler")+'</button>'+
        '<button type="button" class="tl" data-px="#tcat">Kategoriler</button>'+(S.floor?'<button type="button" class="tl" data-px="#tfloor">Yerleşim</button>':'')+
        '<button type="button" class="tl" data-ycls="1">Klasik görünüm</button></div>';
  }
  function bodyHtml(S){
    var gs=groups(S.isos);
    if(S.mode!=="gun")gs=gs.filter(function(g){return g.q>0||g.rev>0}).sort(function(a,b){return b.q-a.q||b.rev-a.rev});
    else gs.sort(function(a,b){return b.t-a.t});
    var tot=0; gs.forEach(function(g){tot+=g.q});
    var ttl=S.mode==="gun"?(S.sel===S.today?"Bugün yapılanlar":dayLbl(S.sel)+" yapılanlar"):S.mode==="hafta"?"Haftanın ürünleri":"Ayın ürünleri";
    var h=(S.mode==="gun"?entryHtml()+dayPlanHtml():periodStripHtml(S))+
      '<div class="yu-lh"><h2 class="h2">'+esc(ttl)+'</h2><span>'+gs.length+' ürün</span><span class="r">'+(S.mode==="gun"?'Son giriş önce':'En çok yapılan önce')+'</span></div>';
    if(!gs.length)h+='<div class="yu-empty">'+(S.mode==="gun"?'Bu gün için henüz üretim girilmedi.<br><button type="button" class="lnk" data-px="#addItem">Üretim gir</button>':'Bu dönemde adet girilmemiş.')+'</div>';
    h+=gs.map(function(g){return cardHtml(g,S)}).join("");
    if(S.mode==="gun")h+='<button type="button" class="yu-more" data-ypan="manual"><span>Koda bağlı olmayan toplu giriş</span><b>Aç</b></button>';
    else h+='<div class="yu-hint">Bir güne dokunursan o günün satırları açılır; düzenleme gün içinde yapılır.</div>';
    if(S.status)h+='<div class="yu-status" role="status">'+esc(S.status)+'</div>';
    return h;
  }
  function panelBar(){
    if(!st.panel)return "";
    var t=st.panel==="line"?"Satır ayrıntısı: müşteri, makine, saat, not, fiyat":st.panel==="manual"?"Koda bağlı olmayan toplu giriş":"Geçmiş kayıtlarda arama";
    return '<div class="yu-bd" data-yclose="1"></div><div class="yu-pbar" role="dialog" aria-label="'+esc(t)+'"><span>'+esc(t)+'</span><button type="button" class="pri" data-yclose="1">Tamam</button></div>';
  }

  function render(){
    var u=U(), app=$("app"); if(!u||!app)return;
    var show=on()&&!app.hidden&&u.sec;
    if(!show){if(root&&!root.hidden)root.hidden=true; cls(app,false,["yu-on","yu-pl","yu-pl-line","yu-pl-manual","yu-pl-ara"]); if(st.panel){st.panel=null; setDyn("")} return}
    if(!root||!root.isConnected){
      root=$("yu");
      if(!root){root=document.createElement("div"); root.id="yu"; root.className="nocap"; root.setAttribute("aria-label","Bölüm üretimi");
        root.addEventListener("click",click); root.addEventListener("change",change); root.addEventListener("input",input); root.addEventListener("keydown",keydown);
        root.addEventListener("focusout",function(){setTimeout(function(){if(root&&!root.contains(document.activeElement)){if(st.sug){st.sug=false;sugRender()} schedule()}},120)})}
      app.insertBefore(root,app.firstChild);
    }
    if(root.hidden)root.hidden=false;
    if(st.classic){
      cls(app,false,["yu-on","yu-pl","yu-pl-line","yu-pl-manual","yu-pl-ara"]);
      root.className="nocap is-classic";
      root.innerHTML='<div class="yu-cbar"><span>Klasik görünüm açık.</span><button type="button" class="lnk" data-ycls="0">Yeni görünüme dön</button></div>';
      return;
    }
    // odak bizim bir girişimizdeyse (yazarken) yeniden çizme; odak çıkınca çizilir
    var ae=document.activeElement; if(ae&&root.contains(ae)&&(ae.tagName==="INPUT"))return;
    cls(app,true,["yu-on"]); root.className="nocap";
    var S=read();
    if(S.mode!=="gun"&&st.panel==="line")closePanel(true);
    if(S.mode==="gun"&&lines(S.sel).length&&(Object.keys(st.open).some(function(k){return st.open[k]})||lines(S.sel).some(function(l){return !(+l.q>0)})))ensureEntry();
    busy=1;
    root.innerHTML=headHtml(S)+'<div class="yu-grid"><aside class="yu-sum" aria-label="Özet">'+sumHtml(S)+'</aside><section class="yu-main">'+bodyHtml(S)+'</section></div>'+
      '<button type="button" class="yu-fab" data-px="#addItem">'+IC.plus+'Üretim gir</button>'+panelBar();
    busy=0;
    fitSum();
    if(st.keep)restoreKeep();
  }
  /* özet kartı ekrana tamamen sığıyorsa yapışkan; sığmıyorsa sayfayla akar (iç kaydırma / kesilme yok) */
  function fitSum(){var s=root&&root.querySelector(".yu-sum"); if(!s)return; var top=84, fit=s.offsetHeight+top+16<=window.innerHeight; if(s.classList.contains("stk")!==fit)s.classList.toggle("stk",fit)}

  /* ---------- eylemler (hepsi uygulamanın mevcut kontrolleri üzerinden) ---------- */
  function clk(sel){var el=typeof sel==="string"?document.querySelector(sel):sel; if(el){el.click(); return true} return false}
  function ensureEntry(){var d=document.querySelector('#lines [data-dv="entry"]'); if(d&&d.getAttribute("aria-pressed")!=="true")d.click()}
  function lineEl(i){ensureEntry(); return document.querySelector('#lines .line[data-idx="'+i+'"]')}
  function setQty(i,v){
    var ln=lineEl(i); if(!ln)return; var inp=ln.querySelector('input[data-f="q"]'); if(!inp)return;
    inp.value=String(Math.max(0,Math.floor(+v||0))); inp.dispatchEvent(new Event("input",{bubbles:true}));
  }
  function clickRow(iso){return clk('#rows tr.day[data-iso="'+iso+'"]')}
  function weekRowOf(iso){var r=null; [].forEach.call(document.querySelectorAll("#rows tr.week"),function(tr){if(tr.getAttribute("data-wk")<=iso)r=tr}); return r}
  function nav(dir){
    var S=read(), F=U().fn;
    if(S.mode==="gun"){
      var t=F.isoAdd(S.sel,dir); if(dir>0&&t>S.today)return;
      if(!clickRow(t)){clk(dir<0?"#prev":"#next"); clickRow(t)}
    }else if(S.mode==="hafta"){
      var t2=dir<0?F.isoAdd(S.wkDays[0],-1):F.isoAdd(S.wkDays[S.wkDays.length-1],1); if(dir>0&&t2>S.today)return;
      if(t2.slice(0,7)!==S.mk)clk(dir<0?"#prev":"#next");
      var r=weekRowOf(t2); if(r)r.click();
    }else{
      if(dir>0&&S.mk>=S.today.slice(0,7))return;
      clk(dir<0?"#prev":"#next"); clk("#rows tr.grand");
    }
  }
  function withSheet(fn){
    // Ürün ekleme penceresini (#sheet) görünmez açıp mevcut düğmelerine basar; başarısızsa pencere görünür kalır.
    R.classList.add("yu-px"); var ok=false;
    try{clk("#addItem"); ok=fn()}catch(e){ok=false}
    R.classList.remove("yu-px");
    if(ok)clk("#sdone");
    return ok;
  }
  function sheetSearch(q){
    clk("#addItem");
    var tab=document.querySelector('#sheet [data-tab="order"]'); if(tab&&tab.getAttribute("aria-pressed")!=="true")tab.click();
    var s=$("ssearch"); if(s&&q){s.value=q; s.dispatchEvent(new Event("input",{bubbles:true}))}
  }
  function addPicked(){
    var o=st.pick?ordById(st.pick):null;
    if(!o){var c=candidates(st.q.trim()); if(st.q.trim()&&c.length===1)o=c[0].o}
    if(!o){if(st.q.trim()){sheetSearch(st.q.trim())}else{var qi=$("yu-q"); if(qi)qi.focus()} return}
    var n=Math.floor(+st.n||0); if(!(n>0)){var ni=$("yu-n"); if(ni){ni.focus(); ni.classList.add("need")} return}
    var op=curOp();
    var ok=withSheet(function(){
      var tab=document.querySelector('#sheet [data-tab="order"]'); if(tab&&tab.getAttribute("aria-pressed")!=="true")tab.click();
      if(opSec()){var ob=document.querySelector('#sheet [data-opcur="'+op+'"]'); if(ob&&ob.getAttribute("aria-pressed")!=="true")ob.click()}
      var inp=document.querySelector('#sheet input[data-oq="'+cssq(o.id)+'"]'), add=document.querySelector('#sheet [data-addo="'+cssq(o.id)+'"]:not([data-rk])');
      if(!inp||!add)return false;
      inp.value=String(n); inp.dispatchEvent(new Event("input",{bubbles:true})); add.click(); return true;
    });
    if(!ok){sheetSearch(o.code); return}
    st.pick=null; st.q=""; st.n=""; st.sug=false;
    if(document.activeElement&&root.contains(document.activeElement))document.activeElement.blur();
    render();
  }
  function setDyn(css){if(!dyn){dyn=document.createElement("style"); dyn.id="yu-dyn"; document.head.appendChild(dyn)} dyn.textContent=css}
  function openPanel(kind,i){
    var app=$("app");
    if(kind==="line"){ensureEntry(); setDyn(A+'.yu-pl-line #lines > :not(.line[data-idx="'+i+'"]){display:none!important}')}
    else setDyn("");
    if(kind==="manual"){var m=$("manual"); if(m)m.open=true}
    if(kind==="ara"){var s=$("lsearch"); if(s){s.value=st.q.trim(); s.dispatchEvent(new Event("input",{bubbles:true}))}}
    st.panel=kind; st.pidx=i; st.sug=false;
    cls(app,false,["yu-pl-line","yu-pl-manual","yu-pl-ara"]); cls(app,true,["yu-pl","yu-pl-"+kind]);
    render();
    var c=document.querySelector('#app > section.card[aria-label="Günlük giriş"]'); if(c)c.scrollTop=0;
  }
  function cls(el,add,names){names.forEach(function(n){if(el.classList.contains(n)!==add)el.classList.toggle(n,add)})}
  function closePanel(silent){
    var app=$("app");
    if(st.panel==="ara"){var s=$("lsearch"); if(s&&s.value){s.value=""; s.dispatchEvent(new Event("input",{bubbles:true}))}}
    st.panel=null; st.pidx=null; setDyn("");
    cls(app,false,["yu-pl","yu-pl-line","yu-pl-manual","yu-pl-ara"]);
    if(!silent)render();
  }
  /* takvimden gün/hafta/ay seçilince: uygulama sayfayı başa kaydırır; özet kartındaysak yerimizde kal ve odağı geri ver */
  function keepAt(t,sel){if(!t.closest(".yu-sum"))return; st.keep={y:window.scrollY,sel:sel,ts:Date.now()}; restoreKeep(); setTimeout(restoreKeep,0); setTimeout(restoreKeep,80)}
  function restoreKeep(){var k=st.keep; if(!k)return; if(Date.now()-k.ts>900){st.keep=null; return}
    try{window.scrollTo({top:k.y,behavior:"instant"})}catch(x){window.scrollTo(0,k.y)}
    var el=root&&[].filter.call(root.querySelectorAll(".yu-sum "+k.sel),function(x){return x.offsetParent})[0]; if(el){if(!el.hasAttribute("tabindex")&&el.tagName!=="BUTTON"){el.setAttribute("tabindex","-1"); el.style.setProperty("outline","none","important")} if(document.activeElement!==el)try{el.focus({preventScroll:true})}catch(x){}}}
  function click(e){
    var t=e.target.closest("button,[data-yclose],[data-yo]"); if(!t||!root.contains(t))return;
    var d=t.dataset;
    if(d.yclose){closePanel(); return}
    if(d.px){if(/^#p(Gun|Hafta|Ay)$/.test(d.px))st.turPick=true; if(d.px==="#addItem"&&st.panel)closePanel(true); clk(d.px); return}
    if(d.ynav){st.turPick=true; nav(+d.ynav); return}
    if(d.ytoday){clk("#gotoday"); return}
    if(d.ycls){st.classic=d.ycls==="1"; try{localStorage.setItem(LSK,st.classic?"1":"0")}catch(x){} if(st.panel)closePanel(true); render(); window.scrollTo(0,0); return}
    if(d.ycalk){st.calK=d.ycalk==="a"?"a":"c"; try{localStorage.setItem("ud_yu_calk",st.calK)}catch(x){} render(); return}
    if(d.ycalo){st.calOpen=!st.calOpen; try{localStorage.setItem("ud_yu_calo",st.calOpen?"1":"0")}catch(x){} render(); return}
    if(d.yday){if(d.yday>U().today)return; st.turPick=true; keepAt(t,'[data-yday="'+d.yday+'"]'); clickRow(d.yday); return}
    if(d.ywk){st.turPick=true; keepAt(t,'[data-ywk="'+d.ywk+'"]'); clk('#rows tr.week[data-wk="'+d.ywk+'"]'); return}
    if(d.ytur!==undefined){st.turOpen[d.ytur]=!st.turOpen[d.ytur]; keepAt(t,'[data-ytur="'+cssq(d.ytur)+'"]'); render(); return}
    if(d.yturall!==undefined){st.turAll[d.yturall]=true; keepAt(t,'[data-ytur="'+cssq(d.yturall)+'"]'); render(); return}
    if(d.ytclr){st.turPick=false; keepAt(t,'.tur'); clk("#rows tr.grand"); return}
    if(d.yo){try{U().act.openOrder(d.yo)}catch(x){} return}
    if(d.ye){st.open[d.ye]=!(t.getAttribute("aria-expanded")==="true"); if(!st.open[d.ye])st.arm=null; render(); return}
    if(d.yq){var p=d.yq.split("|"), ln=lineEl(+p[0]); if(ln)clk(ln.querySelector('[data-act="'+p[1]+'"]')); render(); return}
    if(d.ysd){var q=d.ysd.split("|"), l2=lineEl(+q[0]), b=l2&&l2.querySelector('[data-sdset="'+q[0]+'"][data-sdv="'+q[1]+'"]'); if(b)b.click(); render(); return}
    if(d.ychip){var cp=d.ychip.split("|"), ci=+cp[0]; st.chip=(st.chip&&st.chip.i===ci&&st.chip.f===cp[1])?null:{i:ci,f:cp[1],d:(st.chip&&st.chip.i===ci)?st.chip.d:null}; render();
      if(st.chip){var fe=root.querySelector('.yu-lr[data-yi="'+ci+'"] .cxg.on input,.yu-lr[data-yi="'+ci+'"] .cxg.on select'); if(fe)try{fe.focus({preventScroll:true})}catch(x){}} return}
    if(d.ynow&&st.chip&&st.chip.d){var nd=new Date(); st.chip.d[d.ynow]=pad(nd.getHours())+":"+pad(nd.getMinutes()); var ti=root.querySelector('.cx [data-ycf="'+d.ynow+'"]'); if(ti)ti.value=st.chip.d[d.ynow]; cxRefresh(); return}
    if(d.ycx){if(d.ycx==="1")cxSave(); else{st.chip=null; render()} return}
    if(d.ydt){openPanel("line",+d.ydt); return}
    if(d.yx){st.arm=+d.yx; render(); return}
    if(d.yxn){st.arm=null; render(); return}
    if(d.yx2){var l3=lineEl(+d.yx2); st.arm=null; if(l3)clk(l3.querySelector('[data-act="rm"]')); render(); return}
    if(d.ypan){openPanel(d.ypan); return}
    if(d.ysrch){sheetSearch(d.ysrch); return}
    if(d.yop){st.op=d.yop; [].forEach.call(root.querySelectorAll("[data-yop]"),function(b){b.setAttribute("aria-pressed",String(b.dataset.yop===st.op))}); return}
    if(d.ypick){var o=ordById(d.ypick); st.pick=d.ypick; st.q=""; st.sug=false; var qi=$("yu-q"); if(qi&&o)qi.value=o.code+" · "+(o.cust||""); sugRender(); var ni=$("yu-n"); if(ni)ni.focus(); return}
    if(d.ysheet){var qq=st.q.trim(); st.sug=false; sugRender(); sheetSearch(qq); return}
    if(d.yara){openPanel("ara"); return}
    if(d.yadd){addPicked(); return}
    if(d.ydp){var bs=$("dayplanbox")?$("dayplanbox").querySelectorAll("button"):[]; if(bs[+d.ydp])bs[+d.ydp].click(); return}
  }
  function input(e){
    var t=e.target;
    if(t.dataset&&t.dataset.ycf&&st.chip&&st.chip.d){st.chip.d[t.dataset.ycf]=t.value; cxRefresh(); return}
    if(t.id==="yu-q"){st.q=t.value; st.pick=null; st.sug=true; sugRender(); return}
    if(t.id==="yu-n"){st.n=t.value; t.classList.remove("need"); return}
  }
  function change(e){
    var t=e.target;
    if(t.dataset&&t.dataset.ycf&&st.chip&&st.chip.d){st.chip.d[t.dataset.ycf]=t.value; cxRefresh(); return}
    if(t.dataset&&t.dataset.yqi!==undefined){setQty(+t.dataset.yqi,t.value); return}
  }
  function keydown(e){
    var t=e.target;
    if(t.id==="yu-q"){
      if(e.key==="Enter"){e.preventDefault(); var c=root.querySelector("#yu-sug [data-ypick]"); if(c)c.click(); else{st.sug=false; sugRender(); sheetSearch(st.q.trim())}}
      else if(e.key==="Escape"){st.sug=false; sugRender()}
      else if(e.key==="ArrowDown"){var f=root.querySelector("#yu-sug button"); if(f){e.preventDefault(); f.focus()}}
      return;
    }
    if(t.id==="yu-n"&&e.key==="Enter"){e.preventDefault(); st.n=t.value; addPicked(); return}
    if(t.dataset&&t.dataset.yqi!==undefined&&e.key==="Enter"){e.preventDefault(); t.blur(); return}
    if(e.key==="Escape"&&st.chip){st.chip=null; render(); return}
    if(e.key==="Enter"&&st.chip&&t.dataset&&t.dataset.ycf&&t.tagName==="INPUT"){e.preventDefault(); if(!cxBad(st.chip.d))cxSave(); return}
    if(e.key==="Escape"&&st.panel){closePanel(); return}
  }
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&st.panel&&!(root&&root.contains(e.target))&&$("ov")&&$("ov").hidden)closePanel()});

  /* ---------- stil ---------- */
  var SH='0 1px 2px rgba(29,28,26,.03),0 6px 20px -14px rgba(29,28,26,.14)';
  var CSS=[
  /* orijinal ekranı gizle (DOM'da kalır), uretim-rota çıktısı bu görünümde çift görünmesin */
  A+'{display:block!important;padding:0!important;background:none!important}',
  A+' > :not(#yu){display:none!important}',
  A+' .yr-route,'+A+' .yr-sum{display:none!important}',
  HP+'.yu-px #ov{visibility:hidden!important}',
  /* panel: orijinal "Günlük giriş" kartı, yalnız ilgili parçasıyla */
  A+'.yu-pl > #yu{transform:none!important;animation:none!important;filter:none!important}',
  A+'.yu-pl{transform:none!important;animation:none!important;filter:none!important;will-change:auto!important}',
  A+'.yu-pl > section.card[aria-label="Günlük giriş"]:not(#yu){display:block!important;position:fixed!important;z-index:64;left:50%;transform:translateX(-50%)!important;animation:none!important;height:auto!important;max-height:none!important;top:max(72px,8vh);bottom:96px;width:min(720px,calc(100vw - 24px));overflow:auto;margin:0!important;border-radius:22px;background:#fbfaf8;border:1px solid #e2ded8;box-shadow:0 30px 80px -30px rgba(29,28,26,.45);padding:16px}',
  A+'.yu-pl > section.card > *{display:none!important}',
  A+'.yu-pl-line > section.card > #lines,'+A+'.yu-pl-ara > section.card > #lines,'+A+'.yu-pl-manual > section.card > #manual{display:block!important}',
  A+'.yu-pl-ara > section.card > #lsearchwrap{display:flex!important}',
  A+'.yu-pl-line #lines > :not(.line){display:none!important}',
  P+' .yu-bd{position:fixed;inset:0;background:rgba(29,28,26,.38);z-index:63}',
  P+' .yu-pbar{position:fixed;z-index:65;left:50%;transform:translateX(-50%);bottom:24px;width:min(720px,calc(100vw - 24px));display:flex;align-items:center;gap:12px;background:#1d1c1a;color:#f4f2ee;border-radius:18px;padding:8px 8px 8px 18px;box-shadow:0 12px 32px -12px rgba(0,0,0,.5)}',
  P+' .yu-pbar span{flex:1;min-width:0;font-size:13.5px;color:#cfcac2}',
  P+' .yu-pbar .pri{background:#2f5fd8;color:#fff;border-radius:12px;padding:0 22px;min-height:44px}',
  /* kök */
  P+'{--y-card:#fbfaf8;--y-ink:#1d1c1a;--y-ink2:#3a3835;--y-mut:#7d786f;--y-line:#e2ded8;--y-soft:#f3f1ed;--y-blue:#2f5fd8;--y-org:#e8892b;--y-red:#d6452c;color:var(--y-ink);font-variant-numeric:tabular-nums;display:block;max-width:1360px;margin:0 auto;padding:6px 0 40px;font-size:14px;line-height:1.4}',
  P+'[hidden]{display:none!important}',
  P+' *{box-sizing:border-box}',
  /* uygulamanın genel sınıf kuralları (.note, .pl, .tag…) bu kapsayıcıya sızmasın: yalnız kutu özellikleri sıfırlanır (yazı tipi/kalınlık/aralık değil) */
  P+' :is(div,span,b,i,em,small,button,input,ol,li,h1,h2,section,aside,article,label,hr,img){display:revert;margin:0;padding:0;border:0;background:none;box-shadow:none;text-align:inherit;text-transform:none;float:none;position:static;min-height:0;min-width:0;max-width:none;width:auto;height:auto;opacity:1;transform:none;color:inherit;font-size:inherit;line-height:inherit;outline:0;overflow:visible;flex:initial;border-radius:0;white-space:inherit}',
  P+' :is(div,span,b,i,em,small,button,li,h1,h2,label)::before,'+P+' :is(div,span,b,i,em,small,button,li,h1,h2,label)::after{content:none}',
  P+' small{font-size:.85em}',
  P+' button{appearance:none;-webkit-appearance:none;background:none;border:0;margin:0;padding:0;color:inherit;font:inherit;text-align:inherit;cursor:pointer;box-shadow:none;min-width:0;width:auto;height:auto;border-radius:0;text-transform:none;transform:none;line-height:inherit}',
  P+' input{font:inherit;color:inherit;margin:0;box-shadow:none;text-transform:none}',
  P+' button:focus-visible,'+P+' input:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}',
  P+' svg{display:block;flex:none}',
  P+' .mut{color:var(--y-mut)}',
  P+' .lnk{color:var(--y-blue);text-decoration:none}'+P+' .lnk:hover{text-decoration:underline}',
  P+' .yu-cbar{display:flex;align-items:center;gap:12px;justify-content:flex-end;padding:4px 4px 10px;color:var(--y-mut);font-size:13.5px}'+P+' .yu-cbar .lnk{min-height:44px}',
  P+'.is-classic{padding:0;max-width:none}',
  /* başlık */
  P+' .yu-head{display:flex;align-items:center;gap:14px;margin:0 0 6px;flex-wrap:wrap}',
  P+' .yu-head .hx{margin-right:auto;min-width:0}',
  P+' .yu-head .h1{font-size:30px;line-height:1.1;margin:0;padding:0;color:var(--y-ink);text-transform:none}',
  P+' .yu-head .sub{color:var(--y-mut);font-size:14px;margin-top:4px}',
  P+' .dnav{display:flex;align-items:center;gap:4px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px;padding:4px}',
  P+' .dnav button{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;color:var(--y-ink2)}',
  P+' .dnav button:hover:not(:disabled){background:var(--y-soft)}'+P+' .dnav button:disabled{opacity:.3;cursor:default}',
  P+' .dnav .t{padding:0 8px;min-width:170px;text-align:center;white-space:nowrap}',
  P+' .seg{display:flex;background:#e6e3dd;border-radius:14px;padding:4px}',
  P+' .seg button{padding:0 16px;min-height:40px;border-radius:10px;color:var(--y-ink2)}',
  P+' .seg button[aria-pressed="true"]{background:var(--y-ink);color:#fff}',
  P+' .cta,'+P+' .yu-fab{display:inline-flex;align-items:center;gap:8px;background:var(--y-blue);color:#fff;border-radius:14px;padding:0 18px;min-height:48px;white-space:nowrap}',
  P+' .cta:hover,'+P+' .yu-fab:hover{background:#2852c2}',
  P+' .yu-fab{display:none}',
  P+' .yu-tools{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 18px -10px}',
  P+' .yu-tools .tl{min-height:44px;padding:0 10px;border-radius:12px;color:var(--y-mut);font-size:13.5px}',
  P+' .yu-tools .tl:hover{color:var(--y-ink);background:rgba(255,255,255,.55)}',
  P+' .yu-tools .tl.b{color:var(--y-blue)}',
  P+' .yu-tools .tl:last-child{margin-left:auto}',
  /* ızgara */
  P+' .yu-grid{display:grid;grid-template-columns:360px minmax(0,1fr);gap:22px;align-items:start}',
  /* sol özet */
  P+' .yu-sum{background:var(--y-ink);color:#f4f2ee;border-radius:24px;padding:22px}',
  /* kendi iç kaydırması yok: kart sayfayla akar; yalnız ekrana tamamen sığıyorsa yapışkan (fitSum) */
  '@media (min-width:701px){'+P+' .yu-sum.stk{position:sticky;top:84px}}',
  P+' .yu-sum .lb{color:#a9a49b;font-size:13px}',
  P+' .yu-sum .two{display:grid;grid-template-columns:auto 1fr;margin:8px 0 6px}',
  P+' .yu-sum .two > div{min-width:0}'+P+' .yu-sum .two > div + div{padding-left:18px;margin-left:18px;border-left:1px solid #3a3733}',
  P+' .yu-sum .v{font-size:32px;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yu-sum .two.lg .v{font-size:26px}',
  P+' .yu-sum .v small{font-size:17px;color:#a9a49b;margin-left:4px}',
  P+' .yu-sum .note{color:#a9a49b;font-size:13px;margin-top:4px}'+P+' .yu-sum .note b{color:#f4f2ee}',
  P+' .yu-sum .lnk{color:#f4f2ee;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#6b665f}',
  P+' .yu-sum hr{border:0;border-top:1px solid #3a3733;margin:18px 0;height:0;background:none}',
  P+' .yu-sum .need .row{display:flex;justify-content:space-between;align-items:baseline}',
  P+' .yu-sum .need .pc{font-size:26px}',
  P+' .yu-sum .pb{display:block;height:8px;background:#3a3733;border-radius:6px;margin:10px 0 8px;overflow:hidden}',
  P+' .yu-sum .pb i{display:block;height:100%;background:#f4f2ee;border-radius:6px}',
  P+' .yu-sum .pb.sm{height:5px;margin:6px 0 5px}',
  P+' .yu-sum .pls{display:grid;gap:4px}',
  P+' .yu-sum .pl{display:block;width:100%;padding:8px 10px;margin:0 -10px;width:calc(100% + 20px);border-radius:12px;min-height:44px}',
  P+' .yu-sum .pl:hover{background:#2a2825}',
  P+' .yu-sum .pl .r1{display:flex;justify-content:space-between;gap:8px;font-size:13.5px;color:#e9e6e0}',
  P+' .yu-sum .pl small{color:#8d887f;font-size:12px}',
  P+' .yu-sum .pl .nt{display:block;color:#a9a49b;font-size:12px}',
  P+' .yu-sum .meta{display:flex;flex-wrap:wrap;gap:4px 14px;color:#a9a49b;font-size:13px;margin-top:6px}'+P+' .yu-sum .meta b{color:#f4f2ee;font-weight:500}',
  P+' .yu-sum .tgr{display:flex;align-items:center;gap:10px;margin-top:10px;font-size:13px;color:#a9a49b;min-height:40px}',
  P+' .yu-sum .tgr .tl{white-space:nowrap}'+P+' .yu-sum .tgr .tl b{color:#f4f2ee;font-weight:500}',
  P+' .yu-sum .tgr .pb{flex:1;min-width:40px;margin:0}'+P+' .yu-sum .tgr .tp{color:#f4f2ee;font-weight:600;white-space:nowrap}',
  P+' .yu-sum .tgr .lnk{min-height:40px;white-space:nowrap}',
  P+' .yu-sum .tgr.no{justify-content:space-between}',
  P+' .yu-sum .tgb{min-height:40px;padding:0 14px;border-radius:12px;border:1px solid #4b4843;color:#f4f2ee;font-size:13px;white-space:nowrap}'+P+' .yu-sum .tgb:hover{background:#2a2825}',
  P+' .yu-sum .tgb:focus-visible,'+P+' .yu-sum .mr:focus-visible,'+P+' .yu-sum .wks button:focus-visible{outline:2px solid #f4f2ee;outline-offset:2px}',
  P+' .yu-sum .pace{margin-top:10px;padding:10px 12px;border-radius:12px;background:#2a2825;color:#cfcac2;font-size:12.5px;line-height:1.45}'+P+' .yu-sum .pace b{color:#f4f2ee;font-weight:600}',
  P+' .yu-sum .calt{display:flex;align-items:center;justify-content:space-between;gap:10px}',
  P+' .yu-sum .ctg{display:flex;align-items:center;gap:8px;cursor:default;min-height:32px}'+P+' .yu-sum .ctg .ch{display:none}',
  P+' .yu-sum .ctg .lb{font-size:14px;color:#e9e6e0}',
  P+' .yu-sum .ksg{display:inline-flex;background:#2a2825;border-radius:10px;padding:3px;gap:2px}',
  P+' .yu-sum .ksg button{padding:0 12px;min-height:34px;border-radius:8px;font-size:13px;color:#a9a49b}',
  P+' .yu-sum .ksg button[aria-pressed="true"]{background:#f4f2ee;color:#1d1c1a}',
  P+' .yu-sum .ksg button:focus-visible,'+P+' .yu-sum .cal button:focus-visible,'+P+' .yu-sum .ctg:focus-visible{outline:2px solid #f4f2ee;outline-offset:2px}',
  /* takvim ızgarası: varsayılan 7 gün + haftalar altta şerit; geniş masaüstünde sağda "Hafta" sütunu */
  P+' .yu-sum .cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin-top:12px}',
  P+' .yu-sum .cal .hw,'+P+' .yu-sum .cal .wt{display:none}',
  P+' .yu-sum .cal .h{font-size:12px;color:#a9a49b;text-align:center;padding-bottom:2px}'+P+' .yu-sum .cal .h.we{color:#6b665f}'+P+' .yu-sum .cal .h.hw{text-align:right;padding-right:4px}',
  P+' .yu-sum .cal .c{position:relative;height:50px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#cfcac2;background:#24221f;padding:0 1px;overflow:hidden;font-variant-numeric:tabular-nums}',
  P+' .yu-sum .cal .c .dn{line-height:1;font-size:12px;opacity:.8}',
  P+' .yu-sum .cal .c .cv{line-height:1.1;font-size:13px;font-weight:600;white-space:nowrap;letter-spacing:-.02em}',P+' .yu-sum .cal .c .cv .tl{font-style:normal;font-size:.78em;font-weight:600;opacity:.75;margin-left:1px}',
  P+' .yu-sum .cal .c.o{background:none}',
  P+' .yu-sum .cal .c.e{background:none;border:1px solid #34312d;color:#6b665f}',
  P+' .yu-sum .cal .c.e.we{border-color:transparent;color:#5d5953}',
  P+' .yu-sum .cal .c.we:not(.e):not(.f)::before{content:"";position:absolute;left:8px;right:8px;bottom:3px;height:3px;border-radius:2px;background:rgba(232,137,43,.7)}',
  P+' .yu-sum .cal .c.f{color:#4b4843;background:transparent;border:1px dashed #3a3733;cursor:default}',
  /* ısı ölçeği: 5 kademe, açık zeminde koyu yazı */
  P+' .yu-sum .cal .c.lv1,'+P+' .yu-sum .legend .sc i.lv1{background:#3b3733;color:#e9e5de}',
  P+' .yu-sum .cal .c.lv2,'+P+' .yu-sum .legend .sc i.lv2{background:#5a554e;color:#f4f2ee}',
  P+' .yu-sum .cal .c.lv3,'+P+' .yu-sum .legend .sc i.lv3{background:#8a8378;color:#fff}',
  P+' .yu-sum .cal .c.lv4,'+P+' .yu-sum .legend .sc i.lv4{background:#c9c2b6;color:#1d1c1a}',
  P+' .yu-sum .cal .c.lv5,'+P+' .yu-sum .legend .sc i.lv5{background:#f4f2ee;color:#1d1c1a}',
  P+' .yu-sum .cal .c.lv4 .dn,'+P+' .yu-sum .cal .c.lv5 .dn{opacity:.7}',
  P+' .yu-sum .cal .c.s{box-shadow:0 0 0 2px #1d1c1a,0 0 0 4px #f4f2ee;z-index:1}',
  P+' .yu-sum .cal .c.s .dn{opacity:1;font-weight:700}',
  P+' .yu-sum .cal .c.w{box-shadow:0 0 0 2px #1d1c1a,0 0 0 3.5px #a9a49b}',
  P+' .yu-sum .cal .c.td::after{content:"";position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;background:var(--y-org)}',
  P+' .yu-sum .cal .c.td .dn{text-decoration:underline;text-underline-offset:2px;opacity:1}',
  P+' .yu-sum .cal button.c:not(.f):hover{filter:brightness(1.12)}',
  P+' .yu-sum .cal .wt{height:50px;border-radius:10px;flex-direction:column;align-items:flex-end;justify-content:center;padding:0 8px 0 4px;margin-left:4px;background:#24221f;border-left:2px solid #4b4843;font-variant-numeric:tabular-nums;min-width:0;overflow:hidden}',
  P+' .yu-sum .cal .wt b{font-size:13.5px;font-weight:600;color:#f4f2ee;line-height:1.15;white-space:nowrap}',
  P+' .yu-sum .cal .wt small{font-size:11px;color:#a9a49b;line-height:1.2;white-space:nowrap}',
  P+' .yu-sum .cal .wt.z b{color:#6b665f}',
  P+' .yu-sum .cal .wt.f{background:none;border-left:2px dashed #3a3733}',
  P+' .yu-sum .cal .wt.on{border-left-color:#f4f2ee;background:#34312d}',
  P+' .yu-sum .cal button.wt:hover{background:#34312d}',
  /* hafta şeridi */
  P+' .yu-sum .wks{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:4px;margin-top:8px}',
  P+' .yu-sum .wks .wb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:56px;padding:4px 2px;border-radius:10px;background:#2a2825;font-variant-numeric:tabular-nums;overflow:hidden}',
  P+' .yu-sum .wks .wb small{font-size:11px;color:#8d887f;line-height:1.1;white-space:nowrap}',
  P+' .yu-sum .wks .wb b{font-size:14px;font-weight:600;color:#f4f2ee;line-height:1.15;white-space:nowrap}',
  P+' .yu-sum .wks .wb i{font-style:normal;font-size:11px;color:#a9a49b;line-height:1.15;white-space:nowrap}',
  P+' .yu-sum .wks .wb.z b{color:#6b665f}',
  P+' .yu-sum .wks .wb.f{background:none;border:1px dashed #3a3733}',
  P+' .yu-sum .wks .wb.on{background:#f4f2ee}'+P+' .yu-sum .wks .wb.on b,'+P+' .yu-sum .wks .wb.on small,'+P+' .yu-sum .wks .wb.on i{color:#1d1c1a}',
  P+' .yu-sum .wks button.wb:not(.on):hover{background:#34312d}',
  /* açıklama */
  P+' .yu-sum .legend{display:grid;gap:6px;color:#8d887f;font-size:11.5px;margin-top:10px}',
  P+' .yu-sum .legend > span{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px}',
  P+' .yu-sum .legend b{color:#cfcac2;font-weight:600}',
    P+' .yu-sum .legend .sc{display:inline-flex;align-items:center;gap:3px}'+P+' .yu-sum .legend .sc i{display:inline-block;width:16px;height:10px;border-radius:3px}'+P+' .yu-sum .legend .sc i:first-of-type{margin-left:4px}'+P+' .yu-sum .legend .sc i:last-of-type{margin-right:4px}',
  P+' .yu-sum .legend .l3{justify-content:flex-start}'+P+' .yu-sum .legend .l3 > span{display:inline-flex;align-items:center;gap:5px}',
  P+' .yu-sum .legend .k{display:inline-block;width:12px;height:12px;border-radius:4px;background:#3b3733;position:relative}',
  P+' .yu-sum .legend .k.td::after{content:"";position:absolute;top:2px;right:2px;width:5px;height:5px;border-radius:50%;background:var(--y-org)}',
  P+' .yu-sum .legend .k.s{box-shadow:0 0 0 1px #1d1c1a,0 0 0 2.5px #f4f2ee}',
  P+' .yu-sum .legend .k.we{background:none;color:#5d5953;box-shadow:inset 0 -3px 0 rgba(232,137,43,.7)}',
  P+' .yu-sum .legend .k.f{background:none;border:1px dashed #6b665f}',
  /* hafta özeti */
  P+' .yu-sum .wkz{margin-top:12px;padding:10px 14px;border-radius:14px;border:1px solid #4b4843}',
  P+' .yu-sum .wkz .r1{display:flex;justify-content:space-between;flex-wrap:wrap;gap:2px 10px;font-size:13.5px;color:#e9e6e0}',
  P+' .yu-sum .wkz .cmp{font-size:12.5px;color:#a9a49b}',
  P+' .yu-sum .wkz .r2{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:4px;font-size:12.5px;color:#a9a49b}'+P+' .yu-sum .wkz .r2 b{color:#f4f2ee;font-weight:600}',
  P+' .yu-sum .dl{font-style:normal;font-weight:600;white-space:nowrap}'+P+' .yu-sum .dl.up{color:#7fcf9a}'+P+' .yu-sum .dl.dn{color:#f08f7a}'+P+' .yu-sum .dl.eq{color:#cfcac2}',
  /* müşteri / stok cirosu ayrımı */
  P+' .yu-card .today .s .zsk{display:block;font-size:11.5px;color:#b8661a;white-space:nowrap}',
  P+' .yu-sum .cs{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px;margin:2px 0 8px;font-size:12.5px;color:#a9a49b;font-variant-numeric:tabular-nums}',
  P+' .yu-sum .cs .cb{flex:1 0 100%;display:flex;height:5px;border-radius:4px;background:#e8a24b;overflow:hidden;margin:0 0 4px}'+P+' .yu-sum .cs .cb i{display:block;height:100%;background:#8fb4ff}',
  P+' .yu-sum .cs > span:not(.cb){display:inline-flex;align-items:baseline;gap:5px;white-space:nowrap;min-width:0}'+P+' .yu-sum .cs b{color:#f4f2ee;font-weight:600}',
  P+' .yu-sum .cs .cm i,'+P+' .yu-sum .cs .ck i{display:inline-block;width:8px;height:8px;border-radius:2px;background:#8fb4ff;align-self:center}'+P+' .yu-sum .cs .ck i{background:#e8a24b}',
  P+' .yu-sum .cs.sm{margin:6px 0 2px;font-size:12px}'+P+' .yu-sum .cs.sm .cb{height:4px}',
  P+' .yu-sum .cal .c .skm{position:absolute;top:5px;left:5px;width:6px;height:6px;border-radius:2px;background:#e8a24b}',
  P+' .yu-sum .legend .k.sk{background:#3b3733;position:relative}'+P+' .yu-sum .legend .k.sk::after{content:"";position:absolute;left:3px;bottom:3px;width:6px;height:6px;border-radius:2px;background:#e8a24b}',
  /* ay özeti */
  P+' .yu-sum .mtot{margin-top:14px;padding:12px 14px;border-radius:14px;background:#2a2825}',
  P+' .yu-sum .yav .hd,'+P+' .yu-sum .yav .rw{display:grid;grid-template-columns:minmax(0,1fr) minmax(52px,auto) minmax(86px,auto);column-gap:12px;align-items:baseline}',
  P+' .yu-sum .yav .hd{margin-bottom:2px}'+P+' .yu-sum .yav .hd > span:not(.lb){font-size:11.5px;color:#8d887f;text-align:right;letter-spacing:.02em}',
  P+' .yu-sum .yav .rw{padding:5px 0;font-size:12.5px;color:#cfcac2}'+P+' .yu-sum .yav .rw.sep{margin-top:4px;padding-top:9px;border-top:1px solid #3a3733}',
  P+' .yu-sum .yav .k{min-width:0}'+P+' .yu-sum .yav .k small{display:block;font-size:11.5px;color:#8d887f;line-height:1.3}',
  P+' .yu-sum .yav .rw b{text-align:right;color:#f4f2ee;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}'+P+' .yu-sum .yav .rw b small{font-size:11px;color:#a9a49b;font-weight:500;margin-left:2px}',
  P+' .yu-sum .yav .rw.wt .ld{grid-column:2 / -1;text-align:right;color:#a9a49b;font-style:italic}',
  P+' .yu-sum .yav .cmpv{margin-top:6px;font-size:11.5px;color:#a9a49b;line-height:1.45}'+P+' .yu-sum .yav .cmpv span{white-space:nowrap;margin-right:6px;color:#cfcac2}',
  P+' .yu-sum .mtot .r1{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13.5px;color:#cfcac2}',
  P+' .yu-sum .mtot .r1 b{font-size:22px;font-weight:500;color:#f4f2ee;white-space:nowrap;font-variant-numeric:tabular-nums}'+P+' .yu-sum .mtot .r1 b small{font-size:14px;color:#a9a49b;margin-left:3px}',
  P+' .yu-sum .mtot .r2{display:flex;flex-wrap:wrap;gap:2px 12px;margin-top:4px;font-size:12.5px;color:#a9a49b}'+P+' .yu-sum .mtot .r2 b{color:#f4f2ee;font-weight:600}',
  /* türlere göre */
  P+' .yu-sum .tur{margin-top:12px;padding:10px 14px 6px;border-radius:14px;border:1px solid #4b4843}',
  P+' .yu-sum .tur .th{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:2px 10px;font-size:13.5px;color:#e9e6e0}',
  P+' .yu-sum .tur .th b{font-weight:600;color:#f4f2ee}',
  P+' .yu-sum .tur .tclr{min-height:36px;padding:0 10px;margin:-6px -8px -6px auto;border-radius:10px;font-size:12.5px;color:#cfcac2;text-decoration:underline;text-underline-offset:3px;white-space:nowrap}'+P+' .yu-sum .tur .tclr:hover{color:#f4f2ee;background:#2a2825}',
  P+' .yu-sum .tur .tclr:focus-visible{outline:2px solid #f4f2ee;outline-offset:1px}',
  P+' .yu-sum .tur .ts{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin-top:3px;font-size:12.5px;color:#a9a49b}'+P+' .yu-sum .tur .ts small{margin-left:auto;font-size:11.5px;color:#8d887f}',
  P+' .yu-sum .tur ul{list-style:none;margin:6px 0 0;padding:0}',
  P+' .yu-sum .tur .te{margin:8px 0 6px;font-size:12.5px;color:#8d887f}',
  P+' .yu-sum .tur li{display:block;border-bottom:1px solid #3a3733;font-size:12.5px;color:#a9a49b;font-variant-numeric:tabular-nums}',
  P+' .yu-sum .tur .tb{display:grid;grid-template-columns:minmax(0,1fr) auto auto 38px;align-items:baseline;column-gap:12px;row-gap:5px;width:100%;padding:7px 0 8px;text-align:left;color:inherit;font-variant-numeric:tabular-nums}',
  P+' .yu-sum .tur button.tb{cursor:pointer;border-radius:4px}'+P+' .yu-sum .tur button.tb:hover{background:#2a2825;box-shadow:0 0 0 6px #2a2825}',
  P+' .yu-sum .tur button.tb:focus-visible{outline:2px solid #f4f2ee;outline-offset:4px}'+P+' .yu-sum .tur .tmore:focus-visible{outline:2px solid #f4f2ee;outline-offset:1px}',
  P+' .yu-sum .tur .cv{display:inline-block;flex:none;width:6px;height:6px;margin-left:2px;border-right:1.5px solid #8d887f;border-bottom:1.5px solid #8d887f;transform:rotate(45deg) translate(-2px,-2px);transition:transform .15s}',
  P+' .yu-sum .tur li.on .cv{transform:rotate(-135deg) translate(-1px,-1px)}',
  P+' .yu-sum .tur .tps{display:block;margin:0 0 8px;padding:4px 0 2px 16px;border-left:2px solid var(--tc)}',
  P+' .yu-sum .tur .tp{display:grid;grid-template-columns:30px minmax(0,1fr) auto auto;align-items:center;column-gap:10px;padding:5px 0;border-bottom:1px solid #2f2c29}',
  P+' .yu-sum .tur .tp:last-child{border-bottom:0}',
  P+' .yu-sum .tur .pi{display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#2a2825;overflow:hidden}',
  P+' .yu-sum .tur .pi img{display:block;width:100%;height:100%;object-fit:contain;background:#f3f1ed}',
  P+' .yu-sum .tur .pn{display:flex;flex-direction:column;min-width:0}',
  P+' .yu-sum .tur .pn b{font-weight:500;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yu-sum .tur .pn small{font-size:11.5px;color:#8d887f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yu-sum .tur .pq,'+P+' .yu-sum .tur .pr{text-align:right;white-space:nowrap;font-size:12px}',
  P+' .yu-sum .tur .pos{grid-column:2 / -1;display:flex;flex-wrap:wrap;gap:4px;margin-top:3px;min-width:0}',
  P+' .yu-sum .tur .poc,'+P+' .yu-sum .tur .pox{display:inline-flex;align-items:center;min-height:24px;max-width:100%;padding:0 8px;border-radius:999px;font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yu-sum .tur .tpa{display:contents}'+P+' .yu-sum .tur .tp.go .tpa>*{cursor:pointer}'+P+' .yu-sum .tur .tp.go:hover{background:rgba(255,255,255,.04)}'+P+' .yu-sum .tur .poc i{font-style:normal;opacity:.7;margin-left:2px}',
  P+' .yu-sum .tur .poc{display:inline-block;line-height:24px;background:#2f2c29;color:#e9e6e0;border:1px solid #4b4843;cursor:pointer}'+P+' .yu-sum .tur .poc:hover{background:#3a3733;color:#fff}'+P+' .yu-sum .tur .poc:focus-visible{outline:2px solid #f4f2ee;outline-offset:1px}',
  P+' .yu-sum .tur .pox{color:#8d887f;border:1px dashed #4b4843}',
  P+' .yu-sum .tur .tmore{min-height:36px;padding:0 10px;margin:2px 0 0 -10px;border-radius:10px;font-size:12.5px;color:#cfcac2;text-decoration:underline;text-underline-offset:3px}'+P+' .yu-sum .tur .tmore:hover{color:#f4f2ee;background:#2a2825}',
  P+' .yu-sum .tur li:last-child{border-bottom:0}',
  P+' .yu-sum .tur .nm{display:flex;align-items:center;gap:8px;min-width:0;font-size:13.5px;color:#f4f2ee;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yu-sum .tur .nm i{flex:none;width:8px;height:8px;border-radius:50%;background:var(--tc)}',
  P+' .yu-sum .tur .q,'+P+' .yu-sum .tur .r{text-align:right;white-space:nowrap}',
  P+' .yu-sum .tur b{color:#f4f2ee;font-weight:600}',
  P+' .yu-sum .tur .p{text-align:right;color:#cfcac2;white-space:nowrap}',
  P+' .yu-sum .tur .bar{grid-column:1 / -1;height:4px;border-radius:3px;background:#3a3733;overflow:hidden}',
  P+' .yu-sum .tur .bar i{display:block;height:100%;border-radius:3px;background:var(--tc)}',
  P+' .yu-sum .tur li.z .nm{color:#8d887f}'+P+' .yu-sum .tur li.z .nm i{opacity:.45}',
  P+' .yu-sum .tur[tabindex]:focus{outline:none}',
  P+' .yu-sum .mrs{margin-top:10px;border-top:1px solid #3a3733}',
  P+' .yu-sum .mr{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;width:100%;padding:8px 0;min-height:44px;font-size:12.5px;color:#a9a49b;border-bottom:1px solid #3a3733}',
  P+' .yu-sum .mr:last-child{border-bottom:0;padding-bottom:0}',
  P+' .yu-sum .mr > span:first-child{flex:none;min-width:84px}',
  P+' .yu-sum .mr b{color:#f4f2ee;font-weight:500;margin-right:auto}'+P+' .yu-sum .mr em{font-style:normal;color:#f4f2ee;font-weight:600;white-space:nowrap}',
  P+' button.mr:hover b{text-decoration:underline;text-underline-offset:3px}',
  P+' .yu-sum .mr .dd{display:flex;flex-wrap:wrap;gap:2px 12px;margin-left:auto;color:#cfcac2}',
  P+' .yu-sum .mr small{flex-basis:100%;font-size:11.5px;color:#8d887f}',
  /* giriş çubuğu */
  P+' .yu-entry{position:relative;background:var(--y-card);border:1px solid var(--y-line);border-radius:20px;padding:8px;display:flex;gap:8px;align-items:center;margin-bottom:18px;box-shadow:'+SH+'}',
  P+' .yu-entry .q{flex:1;display:flex;align-items:center;gap:10px;padding:0 4px 0 12px;color:var(--y-mut);min-width:0}',
  P+' .yu-entry .q input{flex:1;min-width:0;border:0!important;background:none!important;box-shadow:none!important;border-radius:0!important;min-height:44px;outline:none;color:var(--y-ink);padding:0}',
  P+' .yu-entry .q:focus-within{color:var(--y-ink)}',
  P+' .yu-entry .op{display:flex;background:var(--y-soft);border-radius:12px;padding:3px}',
  P+' .yu-entry .op button{padding:0 12px;min-height:40px;border-radius:9px;color:var(--y-ink2);white-space:nowrap}',
  P+' .yu-entry .op button[aria-pressed="true"]{background:var(--y-card);box-shadow:0 1px 2px rgba(0,0,0,.08);color:var(--y-ink)}',
  P+' .yu-entry .n{width:110px;border:1px solid var(--y-line);border-radius:12px;padding:0 12px;min-height:44px;background:#fff}',
  P+' .yu-entry .n.need{border-color:var(--y-red);box-shadow:0 0 0 3px #fbe6e1}',
  P+' .yu-entry .go{background:var(--y-ink);color:#fff;border-radius:12px;padding:0 18px;min-height:44px}',
  P+' .yu-entry .go:hover{background:#000}',
  P+' .yu-entry .sug{position:absolute;left:8px;right:8px;top:calc(100% + 6px);z-index:30;background:var(--y-card);border:1px solid var(--y-line);border-radius:16px;box-shadow:0 18px 40px -18px rgba(29,28,26,.35);padding:6px;max-height:420px;overflow:auto}',
  P+' .yu-entry .sug .it{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:baseline;width:100%;padding:10px 12px;border-radius:10px;min-height:44px}',
  P+' .yu-entry .sug .it:hover,'+P+' .yu-entry .sug .it:focus-visible{background:var(--y-soft)}',
  P+' .yu-entry .sug .it span{color:var(--y-mut);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yu-entry .sug .it em{font-style:normal;font-size:12.5px;color:var(--y-org);white-space:nowrap}',
  P+' .yu-entry .sug .none{padding:12px;color:var(--y-mut)}',
  P+' .yu-entry .sug .ft{display:flex;gap:16px;flex-wrap:wrap;border-top:1px solid var(--y-line);margin-top:4px;padding:2px 8px 0}',
  P+' .yu-entry .sug .ft .lnk{min-height:44px;font-size:13.5px}',
  /* günün planı */
  P+' .yu-dp{background:var(--y-card);border:1px solid var(--y-line);border-radius:20px;padding:12px 16px;margin-bottom:18px;box-shadow:'+SH+'}',
  P+' .yu-dp .hd{display:flex;align-items:center;gap:10px;justify-content:space-between;margin-bottom:4px}',
  P+' .yu-dp .r{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--y-soft)}',
  P+' .yu-dp .r:first-of-type{border-top:0}',
  P+' .yu-dp .t{flex:1;min-width:0}'+P+' .yu-dp .t small{display:block;color:var(--y-mut);font-size:12.5px}',
  P+' .yu-dp .pri,'+P+' .yu-ed .del{background:var(--y-blue);color:#fff;border-radius:12px;padding:0 14px;min-height:44px;white-space:nowrap}',
  P+' .yu-dp .gh{border:1px solid var(--y-line);border-radius:12px;padding:0 12px;min-height:44px;color:var(--y-mut);font-size:13px;white-space:nowrap}',
  P+' .yu-dp .gh.on{color:var(--y-ink);background:var(--y-soft)}',
  P+' .yu-dp .ok{color:var(--y-ink2);font-size:13px;white-space:nowrap}',
  /* liste başlığı */
  P+' .yu-lh{display:flex;align-items:baseline;gap:10px;margin:2px 4px 12px;flex-wrap:wrap}',
  P+' .yu-lh .h2{font-size:19px;margin:0;padding:0;line-height:1.2;color:var(--y-ink);text-transform:none}',
  P+' .yu-lh span{color:var(--y-mut)}'+P+' .yu-lh .r{margin-left:auto;font-size:13.5px}',
  P+' .yu-empty{background:var(--y-card);border:1px dashed #d6d1c8;border-radius:22px;padding:28px;text-align:center;color:var(--y-mut);margin-bottom:14px}',
  P+' .yu-empty .lnk{min-height:44px;margin-top:6px}',
  /* kart */
  P+' .yu-card{background:var(--y-card);border:1px solid var(--y-line);border-radius:22px;padding:18px 20px 20px;margin-bottom:14px;box-shadow:'+SH+'}',
  P+' .yu-card.is-zero{border-color:#f0c79c}',
  P+' .yu-top{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:16px;align-items:center}',
  P+' .yu-top .pic{width:64px;height:64px;border-radius:16px;background:var(--y-soft);display:grid;place-items:center;overflow:hidden}',
  P+' .yu-top .pic svg{width:52px;height:40px}'+P+' .yu-top .pic img{width:100%;height:100%;object-fit:cover;display:block}',
  P+' .yu-top .t1{font-size:17px;display:flex;flex-wrap:wrap;column-gap:6px;align-items:baseline}',
  P+' .yu-top .t1 span{color:var(--y-mut)}',
  P+' .yu-top .ss{color:var(--y-mut);margin-top:3px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}',
  P+' .yu-top .ss .lnk{color:var(--y-mut);text-align:left}'+P+' .yu-top .ss .lnk:hover{color:var(--y-blue)}',
  P+' .tag{font-size:12px;padding:2px 8px;border-radius:7px;background:var(--y-soft);color:var(--y-ink2);white-space:nowrap}',
  P+' .tag.red{background:#fbe6e1;color:var(--y-red)}',
  P+' .yu-top .today{text-align:right}',
  P+' .yu-top .today .v{font-size:26px;line-height:1;white-space:nowrap}'+P+' .yu-top .today .v small{font-size:14px;color:var(--y-mut);margin-left:4px}',
  P+' .yu-top .today .s{color:var(--y-mut);font-size:13px;margin-top:4px;white-space:nowrap}'+P+' .yu-top .today .s b{color:var(--y-ink)}',
  P+' .yu-top .edt{margin-top:2px;min-height:36px;padding:0 2px;color:var(--y-blue);font-size:13px}',
  P+' .yu-top .edt:hover{text-decoration:underline}',
  P+' .yu-top button.pic{border:0;padding:0;cursor:pointer}'+P+' .yu-top .ttl{all:unset;cursor:pointer}'+P+' .yu-top .ttl:hover b{color:var(--y-blue)}'+P+' .yu-top .ttl:focus-visible,'+P+' .yu-top button.pic:focus-visible{outline:2px solid var(--y-blue);outline-offset:2px}'+P+' .yu-top .today .edt{display:block;margin-left:auto}',
  P+' .yu-say{margin:16px 0 14px;padding:10px 14px;background:var(--y-soft);border-radius:12px;color:var(--y-ink2);font-size:13.5px;display:flex;gap:6px 18px;flex-wrap:wrap}',
  P+' .yu-say b{color:var(--y-ink)}'+P+' .yu-say .dg,'+P+' .yu-say .dg b{color:var(--y-red)}',
  /* rota */
  P+' .yu-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}',
  P+' .yu-steps.pad{padding-top:24px}',
  P+' .yu-st{position:relative;padding-right:10px;min-width:0}',
  P+' .yu-st .ln{position:absolute;left:30px;right:0;top:14px;height:2px;background:var(--y-line)}',
  P+' .yu-st .ln.f{background:var(--y-ink)}',
  P+' .yu-st .dot{width:30px;height:30px;border-radius:50%;position:relative;z-index:1;display:grid;place-items:center;background:var(--y-card)}',
  P+' .yu-st .dot svg{width:30px;height:30px}',
  P+' .yu-st.is-here .dot{box-shadow:0 0 0 4px #e6ecfb}',
  P+' .yu-st .nm{display:block;margin-top:9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative}',
  P+' .yu-st .nm i{font-style:normal;color:var(--y-mut);margin-left:3px}',
  P+' .yu-st .here{position:absolute;top:-60px;left:0;font-style:normal;font-size:11.5px;color:var(--y-blue);background:#e6ecfb;padding:1px 7px;border-radius:6px;white-space:nowrap}',
  P+' .yu-st.is-here .nm{overflow:visible}',
  P+' .yu-st .qt{display:block;font-size:13.5px;color:var(--y-ink2);margin-top:1px;white-space:nowrap}'+P+' .yu-st .qt b{color:var(--y-ink)}',
  P+' .yu-st .sx{display:block;font-size:12.5px;color:var(--y-mut);margin-top:1px}',
  P+' .yu-st .sx small{display:block;font-size:11.5px;color:var(--y-mut)}',
  P+' .yu-st.is-doing .sx{color:var(--y-org)}'+P+' .yu-st.is-bn .sx{color:var(--y-red)}',
  P+' .yu-free{display:flex;align-items:center;gap:14px;margin-top:14px;padding:10px 14px;border:1px dashed var(--y-line);border-radius:12px;color:var(--y-mut);font-size:13.5px;flex-wrap:wrap}',
  P+' .yu-free .lnk{margin-left:auto;min-height:36px}',
  P+' .yu-days{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:14px;font-size:13px}',
  P+' .yu-days .chip{padding:0 10px;min-height:32px;border-radius:9px;background:var(--y-soft);color:var(--y-ink2)}',
  P+' .yu-days .chip:hover{background:#e8e5df}',
  /* düzenleme satırları */
  P+' .yu-ed{margin-top:14px;border-top:1px solid var(--y-line);padding-top:6px}',
  P+' .yu-lr{display:flex;align-items:center;gap:10px;padding:8px 0;flex-wrap:wrap;border-bottom:1px solid var(--y-soft)}',
  P+' .yu-lr:last-child{border-bottom:0}',
  P+' .yu-lr .lm{flex:1;min-width:160px;font-size:13.5px}'+P+' .yu-lr .lm span{display:block;color:var(--y-mut);font-size:12.5px}',
  P+' .yu-lr.z .lm b{color:#b8661a}',
  P+' .yu-lr .sg{display:flex;background:var(--y-soft);border-radius:12px;padding:3px}',
  P+' .yu-lr .sg button{padding:0 12px;min-height:38px;border-radius:9px;color:var(--y-ink2);font-size:13px}',
  P+' .yu-lr .sg button[aria-pressed="true"]{background:var(--y-card);box-shadow:0 1px 2px rgba(0,0,0,.08);color:var(--y-ink)}',
  P+' .yu-lr .stp{display:flex;align-items:center;border:1px solid var(--y-line);border-radius:12px;background:#fff;overflow:hidden}',
  P+' .yu-lr .stp button{width:44px;height:44px;display:grid;place-items:center;font-size:18px;color:var(--y-ink2)}',
  P+' .yu-lr .stp button:hover{background:var(--y-soft)}',
  P+' .yu-lr .stp input{width:76px;height:44px;border:0;text-align:center;background:none;-moz-appearance:textfield;padding:0}',
  P+' .yu-lr .stp input::-webkit-inner-spin-button,'+P+' .yu-lr .stp input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}',
  P+' .yu-lr.z .stp{border-color:#f0c79c;box-shadow:0 0 0 3px #fcecd9}',
  P+' .yu-lr .amt{min-width:90px;text-align:right;color:var(--y-ink2);font-size:13.5px;white-space:nowrap}',
  P+' .yu-lr .ac,'+P+' .yu-lr .cf{display:flex;gap:4px}',
  P+' .yu-lr .gh{min-height:44px;padding:0 10px;border-radius:10px;color:var(--y-mut);font-size:13px}',
  P+' .yu-lr .gh:hover{background:var(--y-soft);color:var(--y-ink)}'+P+' .yu-lr .gh.red:hover{color:var(--y-red);background:#fbe6e1}',
  P+' .yu-ed .del{background:var(--y-red)}',
  /* satır çipleri */
  P+' .yu-lr .lm .chips{display:flex;flex-wrap:wrap;gap:4px 6px;margin-top:4px;color:var(--y-mut);font-size:12.5px}',
  P+' .yu-lr .chip{display:inline-flex;align-items:center;gap:4px;min-height:30px;padding:0 9px;border-radius:9px;background:var(--y-soft);color:var(--y-ink2);font-size:12.5px;white-space:nowrap;border:1px solid transparent;transition:background .15s,border-color .15s}',
  P+' .yu-lr .chip:hover{background:#ebe8e2}',
  P+' .yu-lr .chip[aria-expanded="true"]{background:var(--y-card);border-color:var(--y-ink);color:var(--y-ink)}',
  P+' .yu-lr .chip.mt{background:none;border:1px dashed #d6d1c8;color:var(--y-mut)}',
  P+' .yu-lr .chip.bad{background:#fbe6e1;color:var(--y-red)}',
  P+' .yu-lr .chip em{font-style:normal;color:var(--y-mut);margin-left:2px}'+P+' .yu-lr .chip em::before{content:"· "}',
  P+' .yu-lr .chip .nd{font-style:normal;font-size:11px;padding:1px 6px;border-radius:6px;background:#fcecd9;color:#b8661a;margin-left:2px}',
  P+' .yu-lr .cnt{align-self:center;max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  P+' .yu-lr.ed{background:linear-gradient(var(--y-soft),var(--y-soft)) padding-box;margin:0 -12px;padding:8px 12px;border-radius:14px}',
  P+' .yu-lr .cx{flex-basis:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr)) repeat(2,minmax(0,1.25fr));gap:10px;align-items:end;margin-top:4px;padding:12px;background:var(--y-card);border:1px solid var(--y-line);border-radius:14px}',
  P+' .yu-lr .cxg{display:flex;flex-direction:column;gap:4px;min-width:0}'+P+' .yu-lr .cxg small{color:var(--y-mut);font-size:12px}',
  P+' .yu-lr .cxg.on small{color:var(--y-ink)}',
  P+' .yu-lr .cxg .tr{display:flex;gap:4px;align-items:center}',
  P+' .yu-lr .cx input,'+P+' .yu-lr .cx select{width:100%;min-width:0;min-height:42px;border:1px solid var(--y-line);border-radius:10px;padding:0 10px;background:#fff;color:var(--y-ink);font:inherit;font-size:14px}',
  P+' .yu-lr .cxg.on input,'+P+' .yu-lr .cxg.on select{border-color:#b9b3a8}',
  P+' .yu-lr .cx .nw{min-height:42px;padding:0 8px;border-radius:10px;color:var(--y-blue);font-size:12.5px}'+P+' .yu-lr .cx .nw:hover{background:var(--y-soft)}',
  P+' .yu-lr .cxf{grid-column:1 / -1;display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
  P+' .yu-lr .cxi{flex:1;min-width:180px;color:var(--y-mut);font-size:13px}'+P+' .yu-lr .cxi b{color:var(--y-ink)}'+P+' .yu-lr .cxi .er{color:var(--y-red)}'+P+' .yu-lr .cxi .nd{color:#b8661a;font-weight:500}',
  P+' .yu-lr .cx .sv{background:var(--y-ink);color:#fff;border-radius:12px;padding:0 18px;min-height:44px}'+P+' .yu-lr .cx .sv:disabled{opacity:.35;cursor:default}',
  /* hafta/ay şeridi */
  P+' .yu-strip{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;background:var(--y-card);border:1px solid var(--y-line);border-radius:20px;padding:14px;margin-bottom:18px;box-shadow:'+SH+'}',
  P+' .yu-strip.wk{grid-template-columns:repeat(auto-fit,minmax(90px,1fr))}',
  P+' .yu-strip .b{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;border-radius:12px;min-height:44px}',
  P+' .yu-strip .b:hover{background:var(--y-soft)}'+P+' .yu-strip .b.f{opacity:.45;cursor:default}',
  P+' .yu-strip .bar{width:100%;max-width:44px;height:70px;background:var(--y-soft);border-radius:8px;display:flex;align-items:flex-end;overflow:hidden}',
  P+' .yu-strip .bar i{display:block;width:100%;background:var(--y-ink);border-radius:8px}',
  P+' .yu-strip .b.td .bar i{background:var(--y-blue)}',
  P+' .yu-strip .b b{font-size:13.5px}'+P+' .yu-strip .l{color:var(--y-mut);font-size:12px;text-align:center}',
  P+' .yu-more{display:flex;justify-content:space-between;align-items:center;width:100%;padding:0 18px;min-height:52px;border:1px dashed #d6d1c8;border-radius:18px;color:var(--y-mut)}',
  P+' .yu-more:hover{background:rgba(255,255,255,.5)}'+P+' .yu-more b{color:var(--y-ink)}',
  P+' .yu-hint{color:var(--y-mut);font-size:13px;padding:4px 6px}',
  P+' .yu-status{color:var(--y-mut);font-size:12.5px;padding:12px 6px 0;text-align:right}',
  /* hareket */
  P+' .seg button,'+P+' .yu-entry .op button,'+P+' .yu-lr .sg button{transition:background .2s,color .2s}',
  P+' .yu-card{animation:yuIn .35s ease both}',
  '@keyframes yuIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}',
  '@media (prefers-reduced-motion:reduce){'+P+' *{animation:none!important;transition:none!important}}',
  /* geniş masaüstü: özet kartı genişler, takvimde sağda Hafta sütunu */
  '@media (min-width:1360px){'+P+' .yu-grid{grid-template-columns:440px minmax(0,1fr)}'+P+' .yu-sum .cal{grid-template-columns:repeat(7,minmax(0,1fr)) minmax(64px,1.6fr)}'+P+' .yu-sum .cal .hw,'+P+' .yu-sum .cal .wt{display:flex}'+P+' .yu-sum .cal .h.hw{display:block}'+P+' .yu-sum .wks{display:none}'+P+' .yu-sum .cal .c,'+P+' .yu-sum .cal .wt{height:52px}}',
  /* orta ekran */
  '@media (max-width:1100px){'+P+' .yu-grid{grid-template-columns:340px minmax(0,1fr);gap:16px}'+P+' .yu-sum{padding:18px}'+P+' .yu-sum .v{font-size:27px}'+P+' .yu-entry{flex-wrap:wrap}'+P+' .yu-entry .q{flex-basis:100%}}',
  '@media (max-width:900px){'+P+' .yu-steps{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(120px,1fr);overflow-x:auto;padding-bottom:6px;scroll-snap-type:x proximity}'+P+' .yu-st{scroll-snap-align:start}}',
  /* telefon */
  '@media (max-width:700px){'+
    P+'{padding:0 0 40px}'+
    P+' .yu-head{gap:8px;margin-bottom:4px}'+P+' .yu-head .hx{display:none}'+
    P+' .dnav{flex:1;min-width:0}'+P+' .dnav .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}'+
    P+' .seg button{padding:0 10px}'+P+' .dnav button{width:34px}'+P+' .dnav .t{padding:0 2px;font-size:14px}'+P+' .yu-head .cta{display:none}'+
    P+' .yu-tools{flex-wrap:nowrap;overflow-x:auto;margin:0 0 10px -6px;scrollbar-width:none}'+P+' .yu-tools::-webkit-scrollbar{display:none}'+P+' .yu-tools .tl{white-space:nowrap;padding:0 8px}'+
    P+' .yu-grid{grid-template-columns:minmax(0,1fr);gap:14px}'+
    P+' .yu-sum{position:static;padding:16px 14px;border-radius:20px}'+P+' .yu-sum .v{font-size:27px}'+
    P+' .yu-sum .ctg{cursor:pointer;min-height:44px;flex:1}'+P+' .yu-sum .ctg .ch{display:inline;font-size:12.5px;color:#a9a49b;text-decoration:underline;text-underline-offset:3px}'+P+' .yu-sum .calw:not(.open) .ksg,'+P+' .yu-sum .calw:not(.open) .cal,'+P+' .yu-sum .calw:not(.open) .wks,'+P+' .yu-sum .calw:not(.open) .legend,'+P+' .yu-sum .calw:not(.open) .wkz{display:none}'+P+' .yu-sum .calw:not(.open) .mtot{margin-top:6px}'+P+' .yu-sum .cal .c{height:48px}'+P+' .yu-sum .ksg button{min-height:40px;padding:0 16px}'+P+' .yu-sum hr{margin:12px 0}'+
    P+' .yu-entry{display:none}'+
    P+' .yu-lh{margin:4px 2px 10px}'+P+' .yu-lh .r{display:none}'+
    P+' .yu-card{padding:14px;border-radius:20px}'+
    P+' .yu-top{grid-template-columns:52px minmax(0,1fr);gap:12px;align-items:start}'+
    P+' .yu-top .pic{width:52px;height:52px;border-radius:14px}'+P+' .yu-top .pic svg{width:42px;height:32px}'+
    P+' .yu-top .t1{font-size:16px;display:block}'+P+' .yu-top .t1 span{display:block}'+
    P+' .yu-top .today{grid-column:1 / -1;text-align:left;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;padding:10px 12px;background:var(--y-soft);border-radius:12px}'+
    P+' .yu-top .today .v{font-size:20px}'+P+' .yu-top .today .s{margin:0 0 0 auto;font-size:12.5px}'+P+' .yu-top .edt{margin:0 0 0 12px;min-height:44px}'+
    P+' .yu-say{margin:12px 0 6px;padding:0;background:none;gap:4px 12px}'+
    P+' .yu-steps,'+P+' .yu-steps.pad{display:block;overflow:visible;padding:0}'+
    P+' .yu-st{display:grid;grid-template-columns:26px minmax(0,1fr) auto;column-gap:10px;align-items:center;padding:7px 0}'+
    P+' .yu-st .ln{left:12px;top:33px;bottom:-12px;right:auto;width:2px;height:auto}'+
    P+' .yu-st .dot{width:26px;height:26px;grid-row:span 2}'+P+' .yu-st .dot svg{width:26px;height:26px}'+
    P+' .yu-st .nm{margin:0}'+P+' .yu-st .here{position:static;margin-right:6px;vertical-align:1px}'+
    P+' .yu-st .qt{grid-column:3;grid-row:1;text-align:right}'+
    P+' .yu-st .sx{grid-column:2 / 4;grid-row:2;margin:0}'+
    P+' .yu-lr .lm{flex-basis:100%}'+P+' .yu-lr .cx{grid-template-columns:1fr 1fr}'+P+' .yu-lr .cxi{flex-basis:100%}'+P+' .yu-lr .cxf .gh{margin-left:auto}'+P+' .yu-lr.ed{margin:0 -8px;padding:8px}'+P+' .yu-lr .amt{min-width:0;margin-left:auto}'+P+' .yu-lr .ac,'+P+' .yu-lr .cf{flex-basis:100%;justify-content:flex-end}'+
    P+' .yu-strip{gap:4px;padding:10px}'+P+' .yu-strip .bar{height:56px}'+
    P+' .yu-fab{display:flex;position:sticky;bottom:calc(92px + env(safe-area-inset-bottom,0px));justify-content:center;margin-top:16px;width:100%;border-radius:18px;min-height:54px;font-size:16px;box-shadow:0 8px 24px rgba(47,95,216,.35);z-index:20}'+
    A+'.yu-pl > section.card[aria-label="Günlük giriş"]:not(#yu){top:64px;bottom:88px;padding:12px}'+
    P+' .yu-pbar{bottom:16px;z-index:66}'+P+' .yu-pbar span{font-size:12.5px}'+
  '}'
  ].concat((function(){
  /* "Ürün ekle" penceresi (+ Üretim gir): yalnız Yeni Sakin; davranış/işleyiciler aynen uygulamanın, burada sadece düzen */
  var S=HP+' #sheet:has(> .otabs [data-tab="order"])', BG='#fbfaf8', BD='#e2ded8', MU='#6b6862';
  var srch="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='none' stroke='%238b867e' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E\")";
  return [
  S+'{width:min(1000px,calc(100vw - 32px))!important;max-width:none!important;display:flex!important;flex-direction:column!important;gap:0!important;padding:0 20px 24px!important;scroll-padding-top:280px}',
  S+' > *{flex-shrink:0!important;margin:0!important}',
  /* başlık */
  S+' > .shead{position:sticky;top:0;z-index:4;box-sizing:border-box;height:72px;padding:18px 0 6px!important;border-bottom:0!important;background:'+BG+';display:flex;align-items:center;justify-content:space-between;gap:12px}',
  S+' > .shead h2{font-size:21px!important;line-height:1.15!important;margin:0!important}',
  S+' > .shead small{display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}',
  S+' > .shead > div{min-width:0}',
  S+' > .shead .btn{min-height:40px!important;height:40px;padding:0 18px!important;border-radius:12px!important;flex:none}',
  /* kaynak sekmeleri */
  S+' > .otabs{position:sticky;top:72px;z-index:4;box-sizing:border-box;height:52px;border-bottom:8px solid '+BG+'!important;background-clip:padding-box!important;display:flex!important;flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;padding:3px!important;border-radius:14px!important}',
  S+' > .otabs::-webkit-scrollbar{display:none}',
  S+' > .otabs button{flex:1 0 auto!important;white-space:nowrap!important;padding:0 14px!important;min-height:0!important;height:38px;font-size:13.5px!important;border-radius:11px!important}',
  /* kim yaptı / hangi işlem: tek, sade satırlar */
  S+' > .custrow{position:sticky;top:124px;z-index:4;box-sizing:border-box;height:52px;padding:0 0 8px!important;background:'+BG+';display:flex!important;flex-direction:row!important;align-items:center!important;gap:12px!important}',
  S+' > .custrow + .custrow:not(.opcur){position:static;height:auto;min-height:52px}',
  S+' > .custrow:not(.opcur) + .opcur{top:176px}',
  S+' > .otabs + .opcur{top:124px}',
  S+' > .custrow .fl{flex:0 0 96px;margin:0!important;font-size:12px!important;letter-spacing:.02em!important;white-space:nowrap}',
  S+' > .custrow .r{flex:1;min-width:0;display:flex!important;gap:8px!important;margin:0!important}',
  S+' > .custrow select{flex:1 1 0;min-width:0;height:44px!important;min-height:44px!important;border-radius:12px!important;font-size:14px!important}',
  S+' > .custrow .sdsel{flex:1;display:flex!important;height:44px;box-sizing:border-box;padding:3px!important;border-radius:12px!important;margin:0!important}',
  S+' > .custrow .sdsel button{flex:1 1 0;min-height:0!important;height:38px;border-radius:9px!important;font-size:13.5px!important;padding:0 10px!important}',
  /* arama */
  S+' > #ssearch{position:sticky;z-index:4;top:176px;box-sizing:border-box;height:44px!important;min-height:0!important;border:1px solid '+BD+'!important;background:#fff '+srch+' no-repeat 14px 50%!important;padding:0 14px 0 42px!important;box-shadow:0 12px 0 0 '+BG+'!important;border-radius:14px!important;font-size:15px!important;margin-bottom:12px!important}',
  S+' > .otabs + #ssearch{top:124px}'+S+' > .otabs + .custrow:not(.opcur) + #ssearch,'+S+' > .otabs + .opcur + #ssearch{top:176px}'+S+' > .custrow:not(.opcur) + .opcur + #ssearch{top:228px}',
  S+' > #ssearch:focus{border-color:#2f5fd8!important;outline:1px solid #2f5fd8;outline-offset:0}',
  S+' > .custrow + .custrow + .custrow.opcur{position:static}',
  S+' > .custrow + .custrow + .custrow.opcur + #ssearch{top:124px}',
  S+' > .note{font-size:12.5px;color:'+MU+';padding:0 2px 10px!important}',
  S+' > #snew{margin:0 0 10px!important;min-height:40px!important}',
  /* liste + sayaç */
  S+' > .items{display:flex!important;flex-direction:column!important;gap:8px!important;counter-reset:yuoc;padding:0!important}',
  S+' > .items::after{content:counter(yuoc) " kayıt";order:-1;font-size:12px;color:'+MU+';padding:0 4px 2px}',
  HP+' #sheet:has(> .otabs [data-tab="order"][aria-pressed="true"]) > .items::after{content:counter(yuoc) " açık sipariş"}',
  S+' > .items:not(:has(> .oc2))::after{display:none}',
  /* sipariş satırı: tek bakışta okunur, kısa */
  S+' .oc2{counter-increment:yuoc;display:grid!important;grid-template-columns:52px minmax(0,1fr) 230px 292px;grid-template-areas:"th info pg act" "th meta oq st";align-items:center;gap:6px 16px;padding:12px 14px!important;border-radius:16px!important;background:#fff!important;border:1px solid '+BD+'!important;box-shadow:none!important;transition:border-color .15s}',
  S+' .oc2:hover{border-color:#cfc9bf!important}',
  S+' .oc2.fin2{background:'+BG+'!important}'+S+' .oc2.fin2 .othumb,'+S+' .oc2.fin2 .obody{opacity:.6}',
  S+' .oc2 > .orow{display:contents!important}',
  S+' .oc2 .othumb{grid-area:th;align-self:start;width:52px!important;height:52px!important;border-radius:12px!important;object-fit:contain!important;background:#f3f1ed!important;border:1px solid '+BD+'!important;margin:0!important;display:grid;place-items:center;font-size:20px;color:'+MU+'}',
  S+' .oc2 .obody{grid-area:info;min-width:0;margin:0!important;padding:0!important}',
  S+' .oc2 .obody .code{font-size:15.5px!important;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  S+' .oc2 .obody .osub{font-size:12.5px!important;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}',
  S+' .oc2 .oq2{grid-area:oq;justify-self:end;display:flex;align-items:baseline;gap:5px;font-size:12px;color:'+MU+';text-align:right;margin:0!important;padding:0!important;white-space:nowrap}',
  S+' .oc2 .oq2 b{display:inline!important;font-size:12.5px;color:#1d1c1a;font-weight:600}',
  S+' .oc2 .oq2 span{font-size:12px}',
  S+' .oc2 .pg{grid-area:pg;min-width:0;margin:0!important;padding:0!important}',
  S+' .oc2 .pgt{display:flex!important;align-items:flex-end;justify-content:space-between;gap:10px;margin:0!important}',
  S+' .oc2 .pgt > span:first-child{font-size:11.5px!important;line-height:1.3;color:'+MU+'!important;min-width:0;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
  S+' .oc2 .pgt .rem{flex:none;font-size:20px!important;line-height:1;font-weight:600;color:#1d1c1a;white-space:nowrap}',
  S+' .oc2 .pgt .rem small{font-size:11.5px!important;color:'+MU+';margin-left:3px;font-weight:500}',
  S+' .oc2 .pgt .rem.ok{font-size:13px!important;color:#2e7a47!important}',
  S+' .oc2 .pgb{height:5px!important;margin:6px 0 0!important;border-radius:4px!important;background:#ece9e3!important}',
  S+' .oc2 .pgb i{border-radius:4px!important}',
  S+' .oc2 .opboth{font-size:11px!important;margin-top:4px!important;color:'+MU+'!important}',
  S+' .oc2 .odates{grid-area:meta;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0!important;padding:0!important;min-width:0}',
  S+' .oc2 .odates span{font-size:12px!important;line-height:1.2;padding:4px 9px!important;border-radius:8px!important;margin:0!important;white-space:nowrap}',
  S+' .oc2 .odates .tod{background:#e8eefc!important;color:#2f5fd8!important}',
  S+' .oc2 .oadd{grid-area:act;display:flex!important;align-items:center;gap:6px!important;margin:0!important;padding:0!important;justify-content:flex-end}',
  S+' .oc2 .oadd .step{display:flex!important;align-items:center;height:40px;box-sizing:border-box;border:1px solid '+BD+'!important;border-radius:12px!important;background:'+BG+'!important;overflow:hidden;padding:0!important;margin:0!important;flex:none}',
  S+' .oc2 .oadd .step button{flex:none!important;width:36px!important;height:38px!important;min-height:0!important;min-width:0!important;border:0!important;background:none!important;font-size:18px!important;padding:0!important;border-radius:0!important;color:#1d1c1a}',
  S+' .oc2 .oadd .step button:hover{background:#f0ede8!important}',
  S+' .oc2 .oadd .step input{width:54px!important;height:38px!important;min-height:0!important;border:0!important;border-left:1px solid '+BD+'!important;border-right:1px solid '+BD+'!important;border-radius:0!important;background:#fff!important;text-align:center;font-size:15px!important;padding:0 2px!important;margin:0!important;box-shadow:none!important}',
  S+' .oc2 .oadd .rembtn{height:40px!important;min-height:0!important;padding:0 12px!important;font-size:13px!important;border-radius:12px!important;flex:none;margin:0!important}',
  S+' .oc2 .oadd .addbtn{height:40px!important;min-height:0!important;padding:0 20px!important;font-size:14px!important;font-weight:600;border-radius:12px!important;flex:none;width:auto!important;margin:0!important}',
  S+' .oc2 .startbtn{grid-area:st;justify-self:end;width:auto!important;min-height:0!important;height:32px;padding:0 12px!important;margin:0!important;border-radius:10px!important;border-width:1px!important;font-size:12.5px!important;white-space:nowrap;display:inline-flex!important;align-items:center;gap:4px}',
  S+' .oc2 .startbtn small{font-size:11.5px!important}',
  S+' .oc2 .startnote{grid-area:st;justify-self:end;margin:0!important;padding:5px 10px!important;border-radius:10px!important;background:#e3efe6!important;color:#2e7a47!important;border:0!important;font-size:12px!important;line-height:1.25;font-weight:500;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  S+' .oc2 > div:not([class]){grid-area:st;justify-self:end;margin:0!important}',
  S+' .oc2 > div:not([class]) .tpill{min-height:32px!important;font-size:12.5px!important;padding:0 12px!important}',
  /* telefon: alttan açılan, başparmakla kullanılan */
  '@media (max-width:700px){'+
    S+'{width:100%!important;padding:0 14px calc(20px + env(safe-area-inset-bottom,0px))!important;scroll-padding-top:136px}'+
    S+' > .shead{height:68px;padding:16px 0 6px!important}'+S+' > .shead h2{font-size:19px!important}'+
    S+' > .otabs,'+S+' > .custrow{position:static!important}'+
    S+' > .custrow .fl{flex-basis:78px;font-size:11.5px!important;white-space:normal;line-height:1.2}'+
    S+' > .custrow .r{flex-wrap:nowrap}'+
    S+' > #ssearch,'+S+' > .otabs + #ssearch,'+S+' > .otabs + .custrow:not(.opcur) + #ssearch,'+S+' > .otabs + .opcur + #ssearch,'+S+' > .custrow:not(.opcur) + .opcur + #ssearch,'+S+' > .custrow + .custrow + .custrow.opcur + #ssearch{top:68px}'+
    S+' .oc2{grid-template-columns:44px minmax(0,1fr) auto;grid-template-areas:"th info oq" "pg pg pg" "meta meta meta" "act act act" "st st st";gap:8px 10px;padding:12px!important}'+
    S+' .oc2 .othumb{width:44px!important;height:44px!important;border-radius:10px!important}'+
    S+' .oc2 .oq2{flex-direction:column;align-items:flex-end;gap:0;align-self:start}'+
    S+' .oc2 .pg{padding-top:2px!important}'+
    S+' .oc2 .oadd{justify-content:stretch}'+S+' .oc2 .oadd .step{flex:1 1 auto;height:44px}'+S+' .oc2 .oadd .step input{flex:1 1 0;min-width:0!important;width:auto!important;height:42px!important}'+S+' .oc2 .oadd .step button{width:44px!important;height:42px!important;flex:none!important}'+
    S+' .oc2 .oadd .rembtn,'+S+' .oc2 .oadd .addbtn{height:44px!important}'+S+' .oc2 .oadd .addbtn{padding:0 22px!important}'+
    S+' .oc2 .startbtn{justify-self:stretch;justify-content:center;height:40px}'+
    S+' .oc2 .startnote{justify-self:start;white-space:normal;font-size:11.5px!important}'+S+' .oc2 > div:not([class]){justify-self:start}'+S+' .oc2 .odates:empty{display:none}'+
  '}'
  ];})()).join("\n");
  function inject(){if($("yu-style"))return; var s=document.createElement("style"); s.id="yu-style"; s.textContent=CSS; document.head.appendChild(s)}

  /* ---------- tetikleyiciler ---------- */
  function schedule(){if(rq)return; rq=1; (window.requestAnimationFrame||setTimeout)(function(){rq=0; try{render()}catch(e){if(window.console)console.warn("yeni/uretim:",e)}})}
  function isYr(n){return n.nodeType===1&&/(^|\s)yr-/.test(n.className||"")}
  function start(){
    if(!window.UDY||!$("app")){setTimeout(start,150); return}
    inject(); UDY.on("render",schedule); schedule();
    window.addEventListener("resize",function(){if(on()&&!st.classic)fitSum()});
    try{new MutationObserver(schedule).observe(R,{attributes:true,attributeFilter:["data-yeni"]})}catch(e){}
    try{new MutationObserver(function(ms){
      if(busy)return;
      var app=$("app");
      for(var i=0;i<ms.length;i++){var m=ms[i], t=m.target;
        if(root&&(root===t||root.contains(t)))continue;
        if(m.type==="attributes"&&m.attributeName==="class"&&t!==app)continue;   // başka katmanların (ör. uretim-rota) sınıf dokunuşları döngü yapmasın
        if(m.type==="childList"&&[].every.call(m.addedNodes,isYr)&&[].every.call(m.removedNodes,isYr)&&(m.addedNodes.length||m.removedNodes.length))continue;
        schedule(); return}
    }).observe($("app"),{attributes:true,attributeFilter:["hidden","class","aria-pressed"],childList:true,subtree:true,characterData:true})}catch(e){}
  }
  start();
})();
