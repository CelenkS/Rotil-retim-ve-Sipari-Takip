/* yeni/urunsec.js — Yeni · Sakin (deneme) [html data-yeni="b"]: makine panelindeki "Ürün ekle" seçicisi. SADECE GÖRÜNÜM.
   - Uygulamanın çizdiği seçiciyi (sheet macdetail + .mppickfull, #mplist .mpitem) okur; yoğun satırlar, yatay işlem rotası
     (bu makinenin adımı mavi halkalı), kalan, adet kutusu ve çoklu seçim çubuğu çizer. Orijinal içerik gizli ama DOM'da kalır.
   - Eklemek = gizli orijinal karta tıklamak (uygulamanın kendi kaydı). Adet farklıysa makine panelindeki orijinal adet kutusuna
     değer yazılıp "change" gönderilir (uygulamanın kendi kaydı). Sekmeler, arama, tür çipleri, Bitti: orijinal düğmeler taşınır.
   - Veri yazmaz/hesaplamaz. "Klasik görünüm" bu oturumda eski seçiciye döndürür. */
(function(){
  "use strict";
  if(window.__yusSec)return; window.__yusSec=1;
  var R=document.documentElement, KEY="yus_klasik";
  function $(id){return document.getElementById(id)}
  function on(){return R.getAttribute("data-yeni")==="b"}
  function klasik(){try{return sessionStorage.getItem(KEY)==="1"}catch(e){return false}}
  function setKlasik(v){try{if(v)sessionStorage.setItem(KEY,"1"); else sessionStorage.removeItem(KEY)}catch(e){}}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]})}
  function txt(el){return el?el.textContent.replace(/\s+/g," ").trim():""}
  function num(s){var m=String(s||"").replace(/\./g,"").replace(",",".").match(/-?\d+(\.\d+)?/); return m?+m[0]:0}
  function nf(n){try{return Math.round(n).toLocaleString("tr-TR")}catch(e){return String(Math.round(n))}}
  function mode(){var o=$("ov"); return o&&!o.hidden?(o.getAttribute("data-sm")||""):""}
  var AYK=["Oca","Şub","Mar","Nis","May","Haz","Tem","Ağu","Eyl","Eki","Kas","Ara"];

  var sel={};        // "sec|oid" -> {q, code}
  var qty={};        // yazılan adetler (seçili olmasa da)
  var busy=false, building=false, lastSig="", msg="";

  /* ---------- okuma ---------- */
  function orderOf(oid){var u=window.UDY; return u?((u.orders||[]).filter(function(o){return o.id===oid})[0]||null):null}
  var ORD={rotil:["gövde","pres","cnc aşık","diş/delik","kaynak","kaplama","montaj"],rozet:["testere","cnc","transfer","p. montaj","p. baskı","polisaj","boya","kaplama","montaj"],civata:["p. baskı","cnc","ovalama","ısıl işlem","kaplama"]};
  function low(s){return String(s||"").replace(/İ/g,"i").replace(/I/g,"ı").toLocaleLowerCase("tr").replace(/\s+/g," ").trim()}
  function rank(n){var a=ORD[window.__DIV]||ORD.rotil, i=a.indexOf(low(n)); return i<0?99:i}
  function readSteps(it){
    return readSteps0(it).map(function(s,i){s.i=i; return s}).sort(function(a,b){return (rank(a.name)-rank(b.name))||(a.i-b.i)});
  }
  function readSteps0(it){
    return [].map.call(it.querySelectorAll(".stgw .mps"),function(c){
      var sp=c.querySelector(":scope > span"), b=c.querySelector(":scope > b"), t=txt(sp), mm=t.match(/×\s*(\d+)/), pr=txt(b).split("/");
      var dn=num(pr[0]), nd=num(pr[1]);
      return {name:t.replace(/×\s*\d+/,"").trim(),mu:mm?+mm[1]:1,dn:Math.min(dn,nd||dn),nd:nd,here:c.classList.contains("cur")};
    });
  }
  function readItem(it){
    var d={el:it, stk:it.hasAttribute("data-mpstk"), key:it.getAttribute("data-mpadd")||it.getAttribute("data-mpstk")||"", added:it.classList.contains("added")};
    var b=it.querySelector(".mpit b"); d.codeHtml=b?b.innerHTML:""; d.code=txt(b);
    d.meta=[].map.call(it.querySelectorAll(".mpit small"),txt);
    var im=it.querySelector("img.mdjimg"); d.img=im?im.getAttribute("src"):""; d.ph=d.img?"":txt(it.querySelector(".mdjimg"));
    d.kal=num(txt(it.querySelector(".mpkal b")));
    d.steps=d.stk?[]:readSteps(it);
    d.here=d.steps.filter(function(s){return s.here})[0]||null;
    if(!d.stk){var oid=d.key.split("|").slice(1).join("|"); d.o=orderOf(oid)}
    var nx=it.nextElementSibling; d.zs=nx&&nx.classList.contains("zsprow")?nx:null;
    return d;
  }
  function metaLine(d){
    var o=d.o, parts=[], m0=(d.meta[0]||"").split("·").map(function(x){return x.trim()}).filter(Boolean), late=false, due="";
    if(o&&o.dd){var p=o.dd.split("-"), u=window.UDY, td=u?u.today:""; late=!!td&&o.dd<td; due='<span class="'+(late?'yus-late':'')+'">termin '+(+p[2])+' '+AYK[+p[1]-1]+(late?' geçti':'')+'</span>'}
    if(m0.length)parts.push(esc(m0[0]));
    if(due)parts.push(due);
    if(o&&o.qty)parts.push(nf(o.qty)+' mamul');
    var plan=m0.filter(function(x){return /planl/i.test(x)})[0]; if(plan)parts.push(esc(plan.toLocaleLowerCase("tr")));
    if(m0[1]&&!/planl/i.test(m0[1]))parts.push(esc(m0[1]));
    return parts.join(", ");
  }
  function stepHtml(s){
    var st=s.nd&&s.dn>=s.nd?"done":(s.dn>0?"doing":"todo"), pc=s.nd?Math.min(100,Math.round(s.dn/s.nd*100)):0;
    return '<li class="yus-s is-'+st+(s.here?' is-here':'')+'" style="--p:'+pc+'" aria-label="'+esc(s.name+": "+nf(s.dn)+" / "+nf(s.nd)+(s.here?", bu makinenin adımı":""))+'">'+
      '<span class="yus-m" aria-hidden="true"></span><span class="yus-sn">'+esc(s.name)+(s.mu>1?'<small> ×'+s.mu+'</small>':'')+'</span>'+
      '<span class="yus-sq"><b>'+nf(s.dn)+'</b>/'+nf(s.nd)+'</span><span class="yus-sp">'+(st==="done"?"bitti":"%"+pc)+'</span></li>';
  }
  function rowHtml(d,i){
    var k=esc(d.key), on=!!sel[d.key], q=qty[d.key]!=null?qty[d.key]:(d.kal||""), mu=d.here&&d.here.mu>1?', ×'+d.here.mu:'';
    var thumb=d.img?'<img alt="" src="'+esc(d.img)+'">':'<span>'+esc(d.ph||(d.code||"?").charAt(0))+'</span>';
    var h='<div class="yus-r'+(on?' is-on':'')+(d.added?' is-added':'')+(d.stk?' is-stk':'')+'" data-yus-row="'+k+'">';
    if(d.stk){
      h+='<span class="yus-ck is-ghost" aria-hidden="true"></span><span class="yus-th">'+thumb+'</span>'+
        '<div class="yus-i"><b class="yus-c">'+d.codeHtml+'</b><small>'+esc(d.meta.join(" · "))+'</small></div>'+
        '<div class="yus-zs"></div>'+
        '<div class="yus-act">'+(d.added?'<span class="yus-ok">✓ Planda</span>':'<button type="button" class="yus-addone" data-yus-one="'+k+'">+ Ekle</button>')+'</div>';
      return h+'</div>';
    }
    h+='<button type="button" class="yus-ck" role="checkbox" aria-checked="'+on+'" data-yus-tog="'+k+'" aria-label="'+esc(d.code)+' seç"'+(d.added?' disabled':'')+'></button>'+
      '<span class="yus-th">'+thumb+'</span>'+
      '<div class="yus-i"><b class="yus-c">'+d.codeHtml+'</b><small>'+metaLine(d)+'</small></div>'+
      '<ol class="yus-route" style="--n:'+Math.max(1,d.steps.length)+'">'+d.steps.map(stepHtml).join("")+'</ol>'+
      '<div class="yus-k">'+(d.added?'<b>✓</b><small>planda</small>':'<b>'+nf(d.kal)+'</b><small>kalan'+mu+'</small>')+'</div>'+
      '<div class="yus-act">'+(d.added?'':
        '<input class="yus-q" inputmode="numeric" autocomplete="off" data-yus-q="'+k+'" value="'+esc(q)+'" aria-label="'+esc(d.code)+' adedi">'+
        '<button type="button" class="yus-pl'+(on?' is-on':'')+'" data-yus-tog="'+k+'" aria-label="'+(on?'Seçimi kaldır':'Seç')+'">'+(on?'✓':'+')+'</button>')+'</div>';
    return h+'</div>';
  }

  /* ---------- çizim ---------- */
  function sig(sh){
    var l=$("mplist"); if(!l)return "";
    return [].map.call(l.querySelectorAll(".mpitem"),function(it){return (it.getAttribute("data-mpadd")||it.getAttribute("data-mpstk"))+(it.classList.contains("added")?"+":"")+"|"+txt(it.querySelector(".mpkal"))}).join(",")+"#"+txt(l.querySelector(".empty,.note"))+"#"+txt(sh.querySelector(".mppickfull .mpstat"));
  }
  function listHtml(items){
    var l=$("mplist"), empty=l?txt(l.querySelector(".empty")):"", note=l?txt(l.querySelector(".note")):"";
    if(!items.length)return '<div class="yus-empty">'+esc(empty||"Uygun sipariş yok.")+'</div>';
    return items.map(rowHtml).join("")+(note?'<p class="yus-note">'+esc(note)+'</p>':'');
  }
  function barHtml(items){
    var keys=Object.keys(sel), tot=0, codes=[];
    keys.forEach(function(k){tot+=+sel[k].q||0; codes.push(sel[k].code)});
    var names=codes.length<=3?codes.join(codes.length===2?" ve ":", "):codes.slice(0,2).join(", ")+" ve "+(codes.length-2)+" ürün daha";
    return '<div class="yus-bt">'+(keys.length?'<b>'+keys.length+' ürün, '+nf(tot)+' adet</b><small>'+esc(names)+' seçili</small>':'<b>Seçim yok</b><small>'+esc(msg||"Ürünü seçin, adedini yazın; sonra plana ekleyin.")+'</small>')+'</div>'+
      '<div class="yus-bb">'+(keys.length?'<button type="button" class="yus-clr" data-yus-clr="1"'+(busy?' disabled':'')+'>Seçimi temizle</button>':'')+
      '<button type="button" class="yus-go" data-yus-go="1"'+(keys.length&&!busy?'':' disabled')+'>'+(busy?'Ekleniyor…':'<span aria-hidden="true">+</span> Plana ekle')+'</button></div>';
  }
  var items=[];
  function paintList(sh){
    var r=sh.querySelector(":scope > .yus-root"); if(!r)return;
    var l=$("mplist");
    items=l?[].map.call(l.querySelectorAll(".mpitem"),readItem):[];
    // seçim: artık listede olmayan veya planda olanları düş
    Object.keys(sel).forEach(function(k){var d=items.filter(function(x){return x.key===k})[0]; if(d&&d.added)delete sel[k]});
    var box=r.querySelector(".yus-list"); box.innerHTML=listHtml(items);
    items.forEach(function(d){if(d.zs){var host=box.querySelector('[data-yus-row="'+cssq(d.key)+'"] .yus-zs'); if(host)mv(host,d.zs)}});
    r.querySelector(".yus-bar").innerHTML=barHtml();
    var n=r.querySelector(".yus-cnt"); if(n)n.textContent=items.length+(l&&l.querySelector(".note")?"+":"");
    var st=sh.querySelector(".mppickfull .mpstat"); r.querySelector(".yus-stat").textContent=st?txt(st):"";
    lastSig=sig(sh);
  }
  var moved=[];
  function mv(host,el){if(!el)return null; if(!el.__yusm&&el.parentNode){var ph=document.createComment("yus"); el.parentNode.insertBefore(ph,el); el.__yusm=1; moved.push([el,ph])} host.appendChild(el); return el}
  function restore(){moved.forEach(function(p){var el=p[0],ph=p[1]; try{el.__yusm=0; if(ph.parentNode)ph.parentNode.replaceChild(el,ph)}catch(e){}}); moved=[]}
  function cssq(s){return String(s).replace(/["\\]/g,"\\$&")}
  function build(sh){
    var pf=sh.querySelector(".mppickfull"); if(!pf)return false;
    var hs=txt(pf.querySelector(".mppfhead small")), parts=hs.split("·"), when=(parts.length>1?parts.pop():"").trim(), lbl=parts.join("·").trim();
    var nm=lbl.indexOf(" - ")>-1?lbl.slice(lbl.indexOf(" - ")+3):lbl;
    var secB=pf.querySelector('.mpsecs [aria-pressed="true"]'), stk=!!pf.querySelector('[data-mpmode="stk"][aria-pressed="true"]');
    var first=pf.querySelector("#mplist .mps.cur > span"), step=first?txt(first).replace(/×\s*\d+/,"").trim():(secB?txt(secB):"");
    var root=document.createElement("div"); root.className="yus-root nocap"; root.setAttribute("data-yus","1");
    var u=window.UDY; if(/^bugün$/i.test(when)&&u){try{when="Bugün, "+u.fn.isoDayLabel(u.today)}catch(e){}}
    root.innerHTML='<header class="yus-h"><div><h2>'+esc(nm||"Makine")+' için ürün ekle</h2><p><b>'+esc(when||"Seçili gün")+'</b> planına.'+(step&&!stk?' Bu makine rotada <b>'+esc(step)+'</b> adımını yapar.':' Stoğa üretilecek ürünü seçin.')+'</p></div><span class="yus-x"></span></header>'+
      '<div class="yus-tabs" role="group" aria-label="Kaynak"></div><div class="yus-secs"></div>'+
      '<div class="yus-f"><div class="yus-sr"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div><div class="yus-cats"></div></div>'+
      (stk?'':'<p class="yus-hint"><i aria-hidden="true"></i>Mavi halkalı adım bu makinenin işi. Kalan: '+esc(step||"bu")+' adımında yapılması gereken.</p>')+
      '<div class="yus-list" role="list"></div><p class="yus-stat" role="status"></p>'+
      '<div class="yus-bar"></div><div class="yus-ft"><button type="button" class="yus-klasik" data-yus-klasik="1">Klasik görünüm</button></div>';
    var x=pf.querySelector('[data-mppick="0"]'); if(x){x.classList.add("yus-close"); x.setAttribute("aria-label","Kapat"); mv(root.querySelector(".yus-x"),x)}
    var tabs=root.querySelector(".yus-tabs");
    [].forEach.call(pf.querySelectorAll("[data-mpmode]"),function(b){b.classList.add("yus-tab"); if(b.getAttribute("aria-pressed")==="true")b.insertAdjacentHTML("beforeend",' <em class="yus-cnt"></em>'); b.textContent.indexOf("📦")>-1&&(b.firstChild.nodeValue=b.firstChild.nodeValue.replace("📦","").trim()); mv(tabs,b)});
    [].forEach.call(pf.querySelectorAll("[data-mpsec]"),function(b){b.classList.add("yus-chip"); mv(root.querySelector(".yus-secs"),b)});
    var s=$("mpsrch"); if(s){s.classList.add("yus-in"); s.placeholder=stk?"Ürün kodu ara":"Ürün kodu, müşteri veya tür"; mv(root.querySelector(".yus-sr"),s)}
    [].forEach.call(pf.querySelectorAll("[data-mpcat]"),function(b){b.classList.add("yus-chip"); mv(root.querySelector(".yus-cats"),b)});
    sh.insertBefore(root,sh.firstChild);
    paintList(sh);
    return true;
  }
  function clean(sh){sh.classList.remove("yus-on"); var r=sh.querySelector(":scope > .yus-root"); restore(); if(r)r.remove(); var b=sh.querySelector(":scope > .yus-back"); if(b&&!klasik())b.remove()}
  function run(){
    var sh=$("sheet"); if(!sh)return;
    var mine=on()&&mode()==="macdetail"&&!!sh.querySelector(".mppickfull");
    if(!mine){if(sh.classList.contains("yus-on")||sh.querySelector(":scope > .yus-root,:scope > .yus-back"))clean(sh); if(!mode()){sel={};qty={};msg=""} return}
    if(klasik()){if(sh.querySelector(":scope > .yus-root"))clean(sh);
      if(!sh.querySelector(":scope > .yus-back")){var bk=document.createElement("button"); bk.type="button"; bk.className="yus-back nocap"; bk.setAttribute("data-yus-yeni","1"); bk.textContent="Yeni görünüm"; sh.insertBefore(bk,sh.firstChild)} return}
    var r=sh.querySelector(":scope > .yus-root");
    building=true;
    try{
      if(!r){clean(sh); if(build(sh))sh.classList.add("yus-on")}
      else if(sig(sh)!==lastSig)paintList(sh);
    }catch(e){try{console.warn("yeni/urunsec:",e)}catch(x){} clean(sh)}
    finally{building=false}
  }

  /* ---------- eylemler (hepsi uygulamanın kendi kontrolleriyle) ---------- */
  function wait(ms){return new Promise(function(r){setTimeout(r,ms)})}
  function idle(){   // uygulama "Kaydediliyor…" yazarken bekle (uzak bölüm planında yazım sırayla bitsin)
    var t0=Date.now();
    return new Promise(function(res){(function chk(){var s=$("sheet"), st=s?[].map.call(s.querySelectorAll(".mpstat"),txt).join(" "):""; if(!/Kaydediliyor/.test(st)||Date.now()-t0>12000)return res(); setTimeout(chk,60)})()});
  }
  function origItem(key){var l=$("mplist"); if(!l)return null; var r=null; [].some.call(l.querySelectorAll(".mpitem"),function(it){if((it.getAttribute("data-mpadd")||it.getAttribute("data-mpstk"))===key){r=it;return true}}); return r}
  function commit(){
    if(busy)return; var keys=Object.keys(sel); if(!keys.length)return;
    busy=true; msg=""; var sh=$("sheet"); paintList(sh);
    var want={}; keys.forEach(function(k){want[k]=Math.max(1,Math.round(+sel[k].q||0))});
    var chain=Promise.resolve(), failed=[];
    keys.forEach(function(k){chain=chain.then(function(){
      if(mode()!=="macdetail")return;
      var it=origItem(k); if(!it){failed.push(sel[k].code); return}
      if(!it.classList.contains("added"))it.click();
      return idle();
    })});
    chain.then(function(){
      var bk=$("sheet").querySelector('[data-mppick="0"]'); if(bk)bk.click();   // seçiciden çık → makine paneli (adet kutuları burada)
      var c2=Promise.resolve();
      keys.forEach(function(k){c2=c2.then(function(){
        var inp=null; [].some.call($("sheet").querySelectorAll("[data-mpsc]"),function(x){if(x.getAttribute("data-mpsc")===k){inp=x;return true}});
        if(!inp||+inp.value===want[k])return;
        inp.value=String(want[k]); inp.dispatchEvent(new Event("change",{bubbles:true}));
        return idle();
      })});
      return c2;
    }).then(function(){sel={}; qty={}; busy=false; msg=failed.length?failed.join(", ")+" listede bulunamadı":""}).catch(function(){busy=false});
  }
  function toggle(k){
    var d=items.filter(function(x){return x.key===k})[0]; if(!d||d.added)return;
    if(sel[k])delete sel[k];
    else{var q=qty[k]!=null?qty[k]:d.kal; sel[k]={q:Math.max(1,num(q)||1),code:d.code}}
    var sh=$("sheet"); paintList(sh);
    var b=sh.querySelector('.yus-root [data-yus-row="'+cssq(k)+'"] .yus-pl'); if(b&&document.activeElement===document.body)b.focus();
  }
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest&&e.target.closest("[data-yus-tog],[data-yus-go],[data-yus-clr],[data-yus-one],[data-yus-klasik],[data-yus-yeni]");
    var sh=$("sheet"); if(!t||!sh||!sh.contains(t))return;
    e.preventDefault(); e.stopPropagation();
    if(t.hasAttribute("data-yus-klasik")){setKlasik(true); clean(sh); run(); return}
    if(t.hasAttribute("data-yus-yeni")){setKlasik(false); var b=sh.querySelector(":scope > .yus-back"); if(b)b.remove(); run(); return}
    if(busy)return;
    if(t.hasAttribute("data-yus-tog")){var k=t.getAttribute("data-yus-tog"), fo=sh.querySelector('.yus-root [data-yus-row="'+cssq(k)+'"] .yus-pl'); toggle(k); var nb=sh.querySelector('.yus-root [data-yus-row="'+cssq(k)+'"] '+(t.classList.contains("yus-ck")?'.yus-ck':'.yus-pl')); if(nb)nb.focus(); return}
    if(t.hasAttribute("data-yus-clr")){sel={}; paintList(sh); return}
    if(t.hasAttribute("data-yus-go")){commit(); return}
    if(t.hasAttribute("data-yus-one")){var it=origItem(t.getAttribute("data-yus-one")); if(it)it.click(); return}
  },true);
  document.addEventListener("input",function(e){
    var t=e.target; if(!t||!t.hasAttribute||!t.hasAttribute("data-yus-q"))return;
    e.stopPropagation();
    var k=t.getAttribute("data-yus-q"), v=t.value.replace(/[^\d]/g,""); if(v!==t.value)t.value=v;
    qty[k]=v;
    var d=items.filter(function(x){return x.key===k})[0]; if(!d)return;
    if(+v>0){sel[k]={q:+v,code:d.code}} else delete sel[k];
    var row=t.closest(".yus-r"); if(row){row.classList.toggle("is-on",!!sel[k]); var ck=row.querySelector(".yus-ck"); if(ck)ck.setAttribute("aria-checked",!!sel[k]); var pl=row.querySelector(".yus-pl"); if(pl){pl.classList.toggle("is-on",!!sel[k]); pl.textContent=sel[k]?"✓":"+"}}
    var bar=$("sheet").querySelector(".yus-root .yus-bar"); if(bar)bar.innerHTML=barHtml();
  },true);
  document.addEventListener("keydown",function(e){
    var t=e.target; if(e.key!=="Enter"||!t||!t.hasAttribute||!t.hasAttribute("data-yus-q"))return;
    e.preventDefault(); if(Object.keys(sel).length)commit();
  },true);

  /* ---------- stil ---------- */
  var P='html[data-yeni="b"] #sheet .yus-root';
  var CSS=[
  'html[data-yeni="b"] #sheet.yus-on > :not(.yus-root){display:none!important}',
  'html[data-yeni="b"] #sheet.yus-on{padding:0!important;background:#fbfaf8!important}',
  '@media (min-width:761px){html[data-yeni="b"] #ov[data-sm="macdetail"] #sheet.yus-on{max-width:min(1240px,calc(100vw - 48px))!important;width:min(1240px,calc(100vw - 48px))!important;border-radius:28px!important}}',
  P+'{--ink:#1d1c1a;--mut:#77736c;--line:#e2ded8;--card:#fbfaf8;--soft:#f3f1ed;--blue:#2f5fd8;--blue-bg:rgba(47,95,216,.08);--orange:#e8892b;--red:#d6452c;color:var(--ink);font-variant-numeric:tabular-nums;display:flex;flex-direction:column;min-height:100%}',
  P+' *,'+P+' *::before,'+P+' *::after{box-sizing:border-box}',
  P+' h2,'+P+' p{margin:0}',
  P+' button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
  P+' button:focus-visible,'+P+' input:focus-visible{outline:2px solid var(--blue);outline-offset:2px}',
  P+' .yus-h{display:flex;justify-content:space-between;gap:16px;padding:26px 32px 0}',
  P+' .yus-h h2{font-size:30px;line-height:1.15}',
  P+' .yus-h p{color:var(--mut);font-size:16px;margin-top:6px}',
  P+' .yus-h p b{color:var(--ink)}',
  P+' button.yus-close{width:48px!important;height:48px!important;min-width:48px;border-radius:16px!important;border:0!important;background:#ecebe7!important;color:var(--ink)!important;font-size:0!important;padding:0!important;display:grid;place-items:center;box-shadow:none!important;margin:0!important}',
  P+' button.yus-close::before{content:"✕";font-size:17px}',
  P+' .yus-tabs{display:flex;gap:6px;padding:18px 32px 0;border-bottom:1px solid var(--line)}',
  P+' button.yus-tab{min-height:48px!important;padding:0 18px!important;border:0!important;border-bottom:3px solid transparent!important;border-radius:0!important;background:none!important;color:var(--mut)!important;font-size:17px!important;box-shadow:none!important;margin:0 0 -1px!important;display:inline-flex;align-items:center;gap:8px;width:auto!important}',
  P+' button.yus-tab[aria-pressed="true"]{color:var(--ink)!important;border-bottom-color:var(--ink)!important}',
  P+' .yus-cnt{font-style:normal;font-size:13px;background:#ecebe7;border-radius:9px;padding:2px 8px;color:var(--mut)}',
  P+' .yus-cnt:empty{display:none}',
  P+' .yus-secs{display:flex;gap:8px;flex-wrap:wrap;padding:14px 32px 0}',
  P+' .yus-secs:empty{display:none}',
  P+' .yus-f{display:flex;gap:12px;align-items:center;padding:16px 32px 0;flex-wrap:wrap}',
  P+' .yus-sr{position:relative;flex:0 1 420px;min-width:240px}',
  P+' .yus-sr svg{position:absolute;left:16px;top:50%;width:20px;height:20px;margin-top:-10px;color:var(--mut);pointer-events:none}',
  P+' input.yus-in{width:100%!important;min-height:50px!important;border-radius:18px!important;border:1px solid var(--line)!important;background:#fff!important;padding:0 16px 0 46px!important;font-size:16px!important;color:var(--ink)!important;margin:0!important;box-shadow:none!important}',
  P+' .yus-cats{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;flex:1 1 300px;min-width:0;padding:2px}',
  P+' .yus-cats::-webkit-scrollbar{display:none}',
  P+' button.yus-chip{flex:0 0 auto;min-height:44px!important;padding:0 16px!important;border-radius:15px!important;border:1px solid var(--line)!important;background:#fff!important;color:var(--ink)!important;font-size:15px!important;box-shadow:none!important;margin:0!important;width:auto!important;white-space:nowrap}',
  P+' button.yus-chip[aria-pressed="true"]{background:var(--ink)!important;color:#fff!important;border-color:var(--ink)!important}',
  P+' .yus-hint{display:flex;align-items:center;gap:10px;color:var(--mut);font-size:14px;padding:14px 32px 12px}',
  P+' .yus-hint i{width:22px;height:22px;border-radius:50%;border:2px solid var(--blue);box-shadow:0 0 0 3px var(--blue-bg);flex:0 0 auto}',
  P+' .yus-list{border-top:1px solid var(--line);flex:1}',
  /* satır */
  P+' .yus-r{display:grid;grid-template-columns:44px 52px minmax(200px,1.1fr) minmax(0,2fr) 76px 168px;align-items:center;gap:12px 16px;padding:14px 32px;border-bottom:1px solid var(--line);background:var(--card)}',
  P+' .yus-r.is-on{background:#eef2fc}',
  P+' .yus-r.is-added{opacity:.62}',
  P+' .yus-r.is-stk{grid-template-columns:44px 52px minmax(0,1fr) auto 140px}',
  P+' .yus-ck{width:44px;height:44px;border:0;background:none;display:grid;place-items:center;padding:0}',
  P+' .yus-ck::before{content:"";width:26px;height:26px;border-radius:8px;border:1.5px solid #c9c4bc;background:#fff}',
  P+' .yus-ck[aria-checked="true"]::before{background:var(--blue) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M6 12.5l4 4 8-9%27 fill=%27none%27 stroke=%27white%27 stroke-width=%272.6%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center/18px no-repeat;border-color:var(--blue)}',
  P+' .yus-ck:disabled::before{background:#ecebe7;border-color:#e2ded8}',
  P+' .yus-ck.is-ghost::before{content:none}',
  P+' .yus-th{width:52px;height:52px;border-radius:14px;background:#ecebe7;overflow:hidden;display:grid;place-items:center;color:var(--mut);font-size:20px}',
  P+' .yus-th img{width:100%;height:100%;object-fit:cover}',
  P+' .yus-i{min-width:0}',
  P+' .yus-c{display:block;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yus-i small{display:block;color:var(--mut);font-size:14px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yus-late{color:var(--red)}',
  /* rota */
  P+' .yus-route{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));min-width:0}',
  P+' .yus-s{position:relative;display:grid;grid-template-rows:auto auto auto;min-width:0;font-size:13px;line-height:1.3;padding-right:4px}',
  P+' .yus-m{position:relative;z-index:1;width:26px;height:26px;border-radius:50%;border:2px dashed #c9c4bc;background:var(--card);margin-bottom:6px}',
  P+' .yus-s:not(:last-child)::after{content:"";position:absolute;left:28px;right:2px;top:12px;height:2px;background:#e2ded8}',
  P+' .yus-s.is-done:not(:last-child)::after{background:var(--ink)}',
  P+' .yus-s.is-done .yus-m{border:0;background:var(--ink)}',
  P+' .yus-s.is-done .yus-m::after{content:"";position:absolute;left:9px;top:6px;width:6px;height:11px;border:solid #fff;border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}',
  P+' .yus-s.is-doing .yus-m{border:2px solid var(--orange);background:conic-gradient(var(--orange) calc(var(--p)*1%),transparent 0) content-box;padding:3px}',
  P+' .yus-s.is-here .yus-m{box-shadow:0 0 0 4px var(--card),0 0 0 6px rgba(47,95,216,.45)}',
  P+' .yus-s.is-here .yus-sn{color:var(--blue)}',
  P+' .yus-sn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  P+' .yus-sn small{color:var(--mut);font-size:12px}',
  P+' .yus-sq{color:var(--mut);white-space:nowrap}',
  P+' .yus-sq b{color:var(--ink)}',
  P+' .yus-s.is-doing .yus-sq{color:var(--orange)}',
  P+' .yus-sp{display:none;color:var(--mut)}',
  P+' .yus-k{text-align:right}',
  P+' .yus-k b{display:block;font-size:19px}',
  P+' .yus-k small{color:var(--mut);font-size:13px;white-space:nowrap}',
  P+' .yus-act{display:flex;gap:8px;align-items:center;justify-content:flex-end}',
  P+' .yus-q{width:104px;min-height:48px;border-radius:15px;border:1px solid var(--line);background:#fff;padding:0 14px;text-align:right;font-size:17px;color:var(--ink)}',
  P+' .yus-r.is-on .yus-q{border:2px solid var(--blue);padding:0 13px}',
  P+' .yus-pl{width:48px;height:48px;border-radius:15px;border:0;background:#ecebe7;font-size:22px;display:grid;place-items:center;padding:0}',
  P+' .yus-pl.is-on{background:var(--blue);color:#fff;font-size:18px}',
  P+' .yus-ok{color:var(--mut);font-size:14px}',
  P+' .yus-addone{min-height:48px;padding:0 18px;border-radius:15px;border:0;background:var(--blue-bg);color:var(--blue);font-size:15px}',
  P+' .yus-zs:empty{display:none}',
  P+' .yus-zs{font-size:13px}',
  P+' .yus-empty{padding:40px 32px;text-align:center;color:var(--mut);font-size:16px}',
  P+' .yus-note{padding:14px 32px;color:var(--mut);font-size:14px}',
  P+' .yus-stat{padding:6px 32px;color:var(--mut);font-size:14px;min-height:0}',
  P+' .yus-stat:empty{display:none}',
  /* alt çubuk */
  P+' .yus-bar{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 32px;background:#f3f1ed;border-top:1px solid var(--line)}',
  P+' .yus-bt b{display:block;font-size:19px}',
  P+' .yus-bt small{color:var(--mut);font-size:14px}',
  P+' .yus-bb{display:flex;gap:10px;flex:0 0 auto}',
  P+' .yus-clr{min-height:52px;padding:0 20px;border-radius:16px;border:1px solid var(--line);background:#fff;font-size:16px}',
  P+' .yus-go{min-height:52px;padding:0 24px;border-radius:16px;border:0;background:var(--blue);color:#fff;font-size:17px;display:inline-flex;align-items:center;gap:10px}',
  P+' .yus-go span{font-size:22px;line-height:1}',
  P+' .yus-go:disabled{background:#c9cfdf;cursor:default}',
  P+' .yus-ft{display:flex;justify-content:center;padding:4px 0 10px;background:#f3f1ed}',
  P+' .yus-klasik{background:none;border:0;color:var(--mut);font-size:13px;text-decoration:underline;text-underline-offset:3px;min-height:44px;padding:0 10px}',
  'html[data-yeni="b"] #sheet .yus-back{position:sticky;top:8px;float:right;z-index:5;margin:6px 6px 0 0;min-height:36px;padding:0 14px;border-radius:14px;border:1px solid #e2ded8;background:#fbfaf8;color:#2f5fd8;font-size:13px}',
  '@media (max-width:1100px) and (min-width:761px){'+P+' .yus-r{grid-template-columns:44px 52px minmax(0,1fr) 76px 168px}'+P+' .yus-route{grid-column:3/-1;grid-row:2}}',
  '@media (max-width:760px){'+
    P+' .yus-h{padding:18px 16px 0}'+P+' .yus-h h2{font-size:24px}'+P+' .yus-h p{font-size:15px}'+
    P+' .yus-tabs{padding:10px 16px 0}'+P+' button.yus-tab{font-size:16px!important;padding:0 12px!important}'+
    P+' .yus-secs{padding:12px 16px 0}'+P+' .yus-f{padding:14px 16px 0}'+P+' .yus-sr{flex:1 1 100%}'+P+' .yus-cats{flex:1 1 100%}'+
    P+' .yus-hint{padding:12px 16px 10px;font-size:13.5px;align-items:flex-start}'+
    P+' .yus-r{grid-template-columns:36px minmax(0,1fr) auto;grid-template-areas:"ck i k" ". route route" ". act act";gap:8px 10px;padding:14px 16px}'+
    P+' .yus-r.is-stk{grid-template-columns:36px minmax(0,1fr) auto;grid-template-areas:"ck i act" ". zs zs"}'+
    P+' .yus-ck{grid-area:ck;width:36px;height:44px;align-self:start}'+P+' .yus-th{display:none}'+P+' .yus-i{grid-area:i}'+P+' .yus-k{grid-area:k;align-self:start}'+
    P+' .yus-route{grid-area:route;margin-top:4px}'+P+' .yus-act{grid-area:act}'+P+' .yus-zs{grid-area:zs}'+
    P+' .yus-q{flex:1;max-width:none}'+P+' .yus-c{font-size:16px}'+P+' .yus-i small{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}'+
    P+' .yus-s{font-size:12px}'+P+' .yus-sq{display:none}'+P+' .yus-sp{display:block}'+P+' .yus-s.is-doing .yus-sp{color:var(--orange)}'+P+' .yus-sn small{display:none}'+
    P+' .yus-bar{padding:12px 16px calc(12px + env(safe-area-inset-bottom))}'+P+' .yus-bt b{font-size:17px}'+P+' .yus-clr{display:none}'+P+' .yus-go{padding:0 18px}'+
  '}',
  '@media (prefers-reduced-motion:reduce){'+P+' *{transition:none!important;animation:none!important}}',
  P+' .yr-pick{display:none!important}'
  ].join("\n");
  function style(){if($("yus-style"))return; var s=document.createElement("style"); s.id="yus-style"; s.textContent=CSS; document.head.appendChild(s)}

  function start(){
    var sh=$("sheet"), ov=$("ov"); if(!sh||!ov){setTimeout(start,300); return}
    style();
    var mo=new MutationObserver(function(){if(!building)run(); mo.takeRecords()});
    mo.observe(sh,{childList:true,subtree:true});
    new MutationObserver(run).observe(ov,{attributes:true,attributeFilter:["hidden","data-sm"]});
    new MutationObserver(run).observe(R,{attributes:true,attributeFilter:["data-yeni"]});
    run();
  }
  start();
})();
