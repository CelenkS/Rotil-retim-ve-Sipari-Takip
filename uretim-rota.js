/* uretim-rota.js — Yeni demo temalar (html[data-yeni="a"|"b"|"c"]) için SADECE GÖRÜNÜM katmanı.
   - Bölüm üretim ekranındaki her ürün/sipariş satırına yatay işlem ROTASI ekler (bitti ✓ / devam % / başlamadı,
     "Bu bölüm" işareti, yapılan/gereken, kalan, darboğaz notu) + ekranın başına kısa bir özet şeridi.
   - "Ürün ekle" seçicisindeki büyük işlem kutularını tek satırlık rota şeridine çevirir (kartın tıklama/seçim davranışı aynen kalır).
   Veri: uygulamanın zaten çizdiği "İşlem durumu" kutularından (.stgw .mps, .lsg .nlst) OKUNUR. Hiçbir şey yazılmaz/hesaplanmaz
   (kayıt, Firestore, sipariş durumu değişmez). data-yeni yoksa hiçbir şey yapmaz; tema kapanınca eklenen her şeyi geri söker. */
(function(){
  "use strict";
  if(window.__yrRota)return; window.__yrRota=1;
  var R=document.documentElement;
  function on(){return /^[abc]$/.test(R.getAttribute("data-yeni")||"")}

  /* ---------- ekran sırası (uygulamadaki SORD ile aynı; kutular veri sırasıyla çizildiği için yeniden sıralanır) ---------- */
  var ORD={
    rotil:["gövde","pres","cnc aşık","diş/delik","kaynak","kaplama","montaj"],
    rozet:["testere","cnc","transfer","p. montaj","p. baskı","polisaj","boya","kaplama","montaj"],
    civata:["p. baskı","cnc","ovalama","ısıl işlem","kaplama"]
  };
  function low(s){return String(s||"").replace(/İ/g,"i").replace(/I/g,"ı").toLowerCase().replace(/\s+/g," ").trim()}
  function rank(n){var a=ORD[window.__DIV]||ORD.rotil, i=a.indexOf(low(n)); return i<0?99:i}
  function num(s){var m=String(s||"").replace(/\./g,"").replace(",",".").match(/-?\d+(\.\d+)?/); return m?+m[0]:0}
  function nf(n){try{return Math.round(n).toLocaleString("tr-TR")}catch(e){return String(Math.round(n))}}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c]})}
  function qtxt(el){return el?el.textContent.trim():""}

  /* ---------- okuma: uygulamanın kutularından adım listesi ---------- */
  // .mps: <span>Gövde ×2</span><b>dn / nd</b><em class="mpsub">…</em>  (cur = bu bölüm)
  function fromMps(box){
    var out=[];
    [].forEach.call(box.querySelectorAll(".mps"),function(c){
      var sp=c.querySelector(":scope > span"), b=c.querySelector(":scope > b"); if(!sp||!b)return;
      var t=sp.textContent, mm=t.match(/×\s*(\d+)/), nm=t.replace(/×\s*\d+/,"").trim(), pr=b.textContent.split("/");
      var sub=c.querySelector(".mpsub"), subs=sub?[].map.call(sub.querySelectorAll("u"),function(u){return u.textContent.trim()}).join(" · "):"";
      out.push({name:nm,mu:mm?+mm[1]:1,dn:num(pr[0]),nd:num(pr[1]),here:c.classList.contains("cur"),sub:subs,off:false});
    });
    return out;
  }
  // .nlst (aynı kodlu siparişler grubu): <div class="nlsc [nfin] [hi] [off]"><div class="nll">Gövde</div><div class="nlv">dn / nd</div>…
  function fromNlst(box,qty){
    var out=[];
    [].forEach.call(box.querySelectorAll(".nlsc"),function(c){
      var nm=qtxt(c.querySelector(".nll")), v=qtxt(c.querySelector(".nlv"));
      if(c.classList.contains("off")||v==="—"){return}   // bu üründe olmayan aşama: rotaya girmez
      var pr=v.split("/"), nd=num(pr[1]);
      out.push({name:nm,mu:(qty>0&&nd>0)?Math.max(1,Math.round(nd/qty)):1,dn:num(pr[0]),nd:nd,here:c.classList.contains("hi"),sub:"",off:false});
    });
    return out;
  }
  function analyse(steps,qty){
    steps=steps.slice().sort(function(a,b){return rank(a.name)-rank(b.name)});
    if(!qty){steps.forEach(function(s){if(s.nd&&s.mu)qty=Math.max(qty,Math.round(s.nd/s.mu))})}
    var bn=-1, bw=0, prevM=null;
    steps.forEach(function(s,i){
      s.dn=Math.min(s.dn,s.nd||s.dn); s.pc=s.nd?Math.min(100,Math.round(s.dn/s.nd*100)):0;
      s.state=s.nd&&s.dn>=s.nd?"done":(s.dn>0?"doing":"todo"); s.rem=Math.max(0,s.nd-s.dn);
      var m=Math.floor(s.dn/(s.mu||1));
      s.wait=(prevM===null||s.state==="done")?0:Math.max(0,prevM-m);   // önceki adımdan gelip bu adımı bekleyen mamul
      if(s.wait>bw){bw=s.wait; bn=i}
      prevM=m;
    });
    if(bn>-1)steps[bn].bn=true;
    var last=steps[steps.length-1], here=steps.filter(function(s){return s.here})[0];
    return {steps:steps,qty:qty,bn:bn>-1?steps[bn]:null,here:here||null,fin:last?Math.floor(last.dn/(last.mu||1)):0};
  }

  /* ---------- çizim ---------- */
  function stTxt(s){
    if(s.state==="done")return "Bitti";
    if(s.state==="doing")return "%"+s.pc+", kalan "+nf(s.rem)+(s.bn?", darboğaz":"");
    return "Başlamadı"+(s.bn?", darboğaz":"");
  }
  function routeHtml(a,opt){
    opt=opt||{};
    var h=a.here, head=[];
    if(a.qty&&h)head.push('<span>'+nf(a.qty)+' mamul'+(h.mu>1?' × '+h.mu+' = <b>'+nf(h.nd)+'</b> parça':'')+'</span>');
    if(h)head.push(h.state==="done"?'<span>Bu bölüm <b>bitti ✓</b></span>':'<span>Bu bölümde kalan <b>'+nf(h.rem)+'</b></span>');
    if(a.qty)head.push('<span class="yr-fin">Biten mamul <b>'+nf(a.fin)+'</b> / '+nf(a.qty)+'</span>');
    if(a.bn)head.push('<span class="yr-bottleneck" role="note"><i aria-hidden="true">!</i>Darboğaz: <b>'+esc(a.bn.name)+'</b>, önünde '+nf(a.bn.wait)+' mamullük parça bekliyor</span>');
    var lis=a.steps.map(function(s){
      var cls="yr-step is-"+s.state+(s.here?" is-here":"")+(s.bn?" is-bn":"");
      var aria=s.name+": "+nf(s.dn)+" / "+nf(s.nd)+", "+stTxt(s)+(s.here?", bu bölüm":"");
      return '<li class="'+cls+'" style="--p:'+s.pc+'" aria-label="'+esc(aria)+'">'+
        '<span class="yr-tags">'+(s.here?'<em class="yr-tag yr-tag-here">Bu bölüm</em>':'')+(s.bn?'<em class="yr-tag yr-tag-bn">darboğaz</em>':'')+'</span>'+
        '<span class="yr-mark" aria-hidden="true"><i></i></span>'+
        '<span class="yr-name">'+esc(s.name)+(s.mu>1?' <small>×'+s.mu+'</small>':'')+'</span>'+
        '<span class="yr-qty"><b>'+nf(s.dn)+'</b> / '+nf(s.nd)+'</span>'+
        '<span class="yr-st">'+esc(stTxt(s))+(s.sub?'<br><small>'+esc(s.sub)+'</small>':'')+'</span>'+
      '</li>';
    }).join("");
    return (opt.title?'<div class="yr-title">'+esc(opt.title)+'</div>':'')+
      '<div class="yr-head">'+head.join("")+'</div>'+
      '<ol class="yr-steps" style="--n:'+a.steps.length+'">'+lis+'</ol>';
  }
  function stripHtml(a){
    return '<ol class="yr-strip" aria-label="İşlem rotası">'+a.steps.map(function(s){
      return '<li class="yr-s is-'+s.state+(s.here?" is-here":"")+(s.bn?" is-bn":"")+'" style="--p:'+s.pc+'" title="'+esc(s.name+": "+nf(s.dn)+" / "+nf(s.nd)+" · "+stTxt(s)+(s.sub?" · "+s.sub:""))+'">'+
        '<span class="yr-mark" aria-hidden="true"><i></i></span><span class="yr-name">'+esc(s.name)+(s.mu>1?'<small>×'+s.mu+'</small>':'')+'</span>'+
        '<span class="yr-qty"><b>'+nf(s.dn)+'</b>/'+nf(s.nd)+'</span></li>';
    }).join("")+'</ol>';
  }

  /* ---------- yerleştirme ---------- */
  function put(host,cls,html,sig,before){
    var el=host.querySelector(":scope > ."+cls.split(" ")[0]);
    if(el&&el.getAttribute("data-sig")===sig)return el;
    if(!el){el=document.createElement("div"); el.className=cls+" nocap"; if(before)host.insertBefore(el,before); else host.appendChild(el)}
    el.setAttribute("data-sig",sig); el.innerHTML=html; return el;
  }
  var stats={n:0,bn:0};
  // 1) Gün özeti / hafta-ay özeti kartları: .dcard > .dcprog > .stgw
  function doDcprog(p){
    var stg=p.querySelector(":scope > .stgw"); if(!stg)return;
    var st=fromMps(stg); if(!st.length)return;
    var a=analyse(st,0); stats.n++; if(a.bn)stats.bn++;
    p.classList.add("yr-on");
    put(p,"yr-route",routeHtml(a),stg.textContent);
  }
  // 2) Giriş/düzenle satırları: .line → "Bu satır buraya işleniyor" grubunun aşama kutuları
  function doLine(ln){
    var g=ln.querySelector(".lsib .lsg.mine")||null, ord=!!ln.querySelector(":scope > .lord");
    var anchor=ln.querySelector(":scope > .lgr");
    if(!g){
      var cj=/Bileşen|Stok/.test(qtxt(ln.querySelector(".ltop .code")));
      if(ord||cj){var o=ln.querySelector(":scope > .yr-route"); if(o)o.remove(); return}
      put(ln,"yr-route yr-none",'<div class="yr-empty">Bu satır bir siparişe bağlı değil; aşama (rota) takibi yok. Müşteri seçip sipariş satırından girersen rota burada görünür.</div>',"none",anchor);
      return;
    }
    var box=g.querySelector(".nlst"); if(!box)return;
    var qty=num(qtxt(g.querySelector(".nlq b")));
    var st=fromNlst(box,qty); if(!st.length)return;
    var a=analyse(st,qty); stats.n++; if(a.bn)stats.bn++;
    var title=qtxt(g.querySelector(".nlq > span"));
    put(ln,"yr-route",routeHtml(a,{title:title}),box.textContent+"|"+qty,anchor);
  }
  // 3) Ürün ekle seçicisi kartları: button.mpitem > .stgw
  function doPick(b){
    var stg=b.querySelector(":scope > .stgw"); if(!stg)return;
    var st=fromMps(stg); if(!st.length)return;
    var a=analyse(st,0);
    b.classList.add("yr-on");
    var el=put(b,"yr-pick",stripHtml(a),stg.textContent,stg);
    var ov=el.scrollWidth>el.clientWidth+2; if(el.classList.contains("is-ovf")!==ov)el.classList.toggle("is-ovf",ov);
  }
  // Özet şeridi (#lines'ın hemen üstünde)
  function doSum(){
    var lines=document.getElementById("lines"); if(!lines||!lines.parentNode)return;
    var app=document.getElementById("app"); if(!app||app.hidden)return;
    var parts=[], et=qtxt(document.getElementById("etotal")), er=qtxt(document.getElementById("erev")), ed=qtxt(document.getElementById("edate"));
    if(et)parts.push('<div class="yr-k"><span>'+esc(ed||"Seçili gün")+'</span><b>'+esc(et)+'</b><small>adet'+(er?' · '+esc(er):'')+'</small></div>');
    var pc=qtxt(document.getElementById("needpc")), ns=qtxt(document.getElementById("needsub"));
    if(pc){var w=Math.max(0,Math.min(100,num(pc)));
      parts.push('<div class="yr-k yr-need"><span>Ay sipariş ihtiyacı</span><b>'+esc(pc)+'</b><small>'+esc(ns)+'</small><div class="yr-bar" aria-hidden="true"><i style="width:'+w+'%"></i></div></div>');}
    if(stats.n)parts.push('<div class="yr-k"><span>Rotası izlenen ürün</span><b>'+stats.n+'</b><small>'+(stats.bn?stats.bn+' üründe darboğaz var':'darboğaz yok')+'</small></div>');
    var legend='<div class="yr-legend" aria-hidden="true"><span class="is-done"><i></i>Bitti</span><span class="is-doing"><i></i>Devam</span><span class="is-todo"><i></i>Başlamadı</span><span class="is-bn"><i></i>Darboğaz</span></div>';
    var html=parts.length?'<div class="yr-kpis">'+parts.join("")+'</div>'+(stats.n?legend:''):'';
    var el=lines.parentNode.querySelector(":scope > .yr-sum");
    if(!html){if(el)el.remove(); return}
    if(!el){el=document.createElement("div"); el.className="yr-sum nocap"; el.setAttribute("aria-label","Bölüm özeti"); lines.parentNode.insertBefore(el,lines)}
    if(el.getAttribute("data-sig")!==html){el.setAttribute("data-sig",html); el.innerHTML=html}
  }

  function pass(){
    stats={n:0,bn:0};
    var L=document.getElementById("lines");
    if(L){
      [].forEach.call(L.querySelectorAll(".dcard > .dcprog"),doDcprog);
      [].forEach.call(L.querySelectorAll(":scope > .line[data-idx]"),doLine);
    }
    [].forEach.call(document.querySelectorAll("#mplist button.mpitem"),doPick);
    doSum();
  }
  function undo(){
    [].forEach.call(document.querySelectorAll(".yr-route,.yr-pick,.yr-sum"),function(e){e.remove()});
    [].forEach.call(document.querySelectorAll(".yr-on"),function(e){e.classList.remove("yr-on")});
  }

  /* ---------- stil (temel + tema varyantları) ---------- */
  var KC='html:root:root:root:root:root:root:root:root:root:root[data-yeni="c"]';
  var CSS=[
  /* temel: tüm temalarda okunur, değişkenlerle */
  'html[data-yeni] .yr-route,html[data-yeni] .yr-pick,html[data-yeni] .yr-sum{--yr-ink:#1D1C1A;--yr-mut:#77736C;--yr-line:rgba(29,28,26,.14);--yr-soft:rgba(29,28,26,.05);--yr-done:#1D1C1A;--yr-done-ink:#fff;--yr-doing:#E8822A;--yr-todo:rgba(29,28,26,.30);--yr-here:#2557D6;--yr-here-bg:rgba(37,87,214,.10);--yr-bad:#D2402F;--yr-bad-bg:rgba(210,64,47,.08);--yr-r:12px;font-variant-numeric:tabular-nums;color:var(--yr-ink);text-transform:none;letter-spacing:normal}',
  'html[data-yeni] .yr-route{grid-column:1/-1;margin:10px 0 4px;container-type:inline-size;min-width:0}',
  'html[data-yeni] .dcprog.yr-on > .stgw,html[data-yeni] .mpitem.yr-on > .stgw{display:none!important}',
  'html[data-yeni] .yr-title{font-size:12px;color:var(--yr-mut);margin:0 0 4px}',
  'html[data-yeni] .yr-head{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;font-size:13px;line-height:1.35;padding:8px 12px;border-radius:var(--yr-r);background:var(--yr-soft);margin-bottom:10px}',
  'html[data-yeni] .yr-head b{font-weight:600}',
  'html[data-yeni] .yr-bottleneck{color:var(--yr-bad)}',
  'html[data-yeni] .yr-bottleneck > i{display:none}',
  'html[data-yeni] .yr-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0 8px}',
  'html[data-yeni] .yr-step{position:relative;display:grid;grid-template-areas:"tags" "mark" "name" "qty" "st";grid-template-rows:20px auto auto auto auto;align-content:start;min-width:0;font-size:13px;line-height:1.35}',
  'html[data-yeni] .yr-tags{grid-area:tags;display:flex;gap:4px;align-items:center;min-width:0;overflow:hidden}',
  'html[data-yeni] .yr-tag{font-style:normal;font-size:11px;font-weight:600;line-height:1;padding:3px 6px;border-radius:6px;white-space:nowrap}',
  'html[data-yeni] .yr-tag-here{background:var(--yr-here-bg);color:var(--yr-here)}',
  'html[data-yeni] .yr-tag-bn{background:var(--yr-bad-bg);color:var(--yr-bad)}',
  'html[data-yeni] .yr-mark{grid-area:mark;position:relative;z-index:1;display:block;width:26px;height:26px;margin:4px 0 8px;border-radius:50%;box-sizing:border-box;border:2px dashed var(--yr-todo);background:transparent}',
  'html[data-yeni] .yr-step.is-done .yr-mark{border:0;background:var(--yr-done)}',
  'html[data-yeni] .yr-step.is-done .yr-mark::after{content:"";position:absolute;left:9px;top:6px;width:6px;height:11px;border:solid var(--yr-done-ink);border-width:0 2.5px 2.5px 0;transform:rotate(45deg)}',
  'html[data-yeni] .yr-step.is-doing .yr-mark{border:2px solid var(--yr-doing);background:conic-gradient(var(--yr-doing) calc(var(--p)*1%),transparent 0);background-clip:content-box;padding:3px}',
  'html[data-yeni] .yr-step.is-here .yr-mark{box-shadow:0 0 0 4px var(--yr-here-bg)}',
  /* çizgi: bir sonraki adıma */
  'html[data-yeni] .yr-step:not(:last-child)::after{content:"";position:absolute;left:30px;right:-6px;top:37px;height:2px;background:var(--yr-line)}',
  'html[data-yeni] .yr-step.is-done:not(:last-child)::after{background:var(--yr-done)}',
  'html[data-yeni] .yr-name{grid-area:name;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  'html[data-yeni] .yr-name small,html[data-yeni] .yr-s .yr-name small{font-weight:400;color:var(--yr-mut);margin-left:2px}',
  'html[data-yeni] .yr-qty{grid-area:qty;color:var(--yr-mut);white-space:nowrap}',
  'html[data-yeni] .yr-qty b{color:var(--yr-ink);font-weight:600}',
  'html[data-yeni] .yr-st{grid-area:st;font-size:12px;color:var(--yr-mut)}',
  'html[data-yeni] .yr-st small{font-size:11px}',
  'html[data-yeni] .yr-step.is-doing .yr-st{color:var(--yr-doing)}',
  'html[data-yeni] .yr-step.is-bn .yr-st{color:var(--yr-bad);font-weight:600}',
  'html[data-yeni] .yr-empty{font-size:13px;color:var(--yr-mut);padding:10px 12px;border:1.5px dashed var(--yr-line);border-radius:var(--yr-r)}',
  /* dar alan (telefon): dikey rota */
  '@container (max-width:560px){',
  ' html[data-yeni] .yr-steps{grid-template-columns:1fr;gap:0}',
  ' html[data-yeni] .yr-step{grid-template-areas:"mark tags qty" "mark name qty" "mark st st";grid-template-columns:34px minmax(0,1fr) auto;grid-template-rows:auto auto auto;padding:0 0 12px;column-gap:8px}',
  ' html[data-yeni] .yr-tags:empty{display:none}',
  ' html[data-yeni] .yr-mark{margin:0}',
  ' html[data-yeni] .yr-qty{align-self:start;padding-top:2px}',
  ' html[data-yeni] .yr-step:not(:last-child)::after{left:12px;right:auto;top:28px;bottom:0;width:2px;height:auto}',
  '}',
  /* Ürün ekle: tek satır şerit */
  'html[data-yeni] .yr-pick{display:block;width:100%;margin-top:8px;overflow-x:auto;scrollbar-width:none;text-align:left}',
  'html[data-yeni] .yr-pick::-webkit-scrollbar{display:none}',
  'html[data-yeni] .yr-pick.is-ovf{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}',
  'html[data-yeni] .yr-strip{list-style:none;margin:0;padding:2px 0;display:flex;gap:0;align-items:center;white-space:nowrap;font-size:12px;line-height:1.2}',
  'html[data-yeni] .yr-s{display:inline-flex;align-items:center;gap:4px;padding-right:6px;position:relative}',
  'html[data-yeni] .yr-s:not(:last-child){margin-right:6px}',
  'html[data-yeni] .yr-s:not(:last-child)::after{content:"";width:8px;height:1.5px;background:var(--yr-line);position:absolute;right:-5px;top:50%}',
  'html[data-yeni] .yr-s.is-done:not(:last-child)::after{background:var(--yr-done)}',
  'html[data-yeni] .yr-s .yr-mark{width:14px;height:14px;margin:0;border-width:1.5px;flex:none}',
  'html[data-yeni] .yr-s.is-done .yr-mark{border:0;background:var(--yr-done)}',
  'html[data-yeni] .yr-s.is-done .yr-mark::after{content:"";position:absolute;left:5px;top:3px;width:3px;height:6px;border:solid var(--yr-done-ink);border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}',
  'html[data-yeni] .yr-s.is-doing .yr-mark{border:1.5px solid var(--yr-doing);background:conic-gradient(var(--yr-doing) calc(var(--p)*1%),transparent 0);background-clip:content-box;padding:1.5px}',
  'html[data-yeni] .yr-s.is-here .yr-name{color:var(--yr-here)}',
  'html[data-yeni] .yr-s.is-here .yr-mark{box-shadow:0 0 0 3px var(--yr-here-bg)}',
  'html[data-yeni] .yr-s.is-bn .yr-qty b{color:var(--yr-bad)}',
  'html[data-yeni] .yr-s .yr-name{font-weight:600;overflow:visible}',
  'html[data-yeni] .yr-s .yr-qty{color:var(--yr-mut)}',
  'html[data-yeni] .yr-s .yr-qty b{color:var(--yr-ink);font-weight:600}',
  /* özet şeridi */
  'html[data-yeni] .yr-sum{margin:0 0 12px}',
  'html[data-yeni] .yr-sum{container-type:inline-size}',
  'html[data-yeni] .yr-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}',
  '@container (max-width:560px){html[data-yeni] .yr-kpis{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px} html[data-yeni] .yr-k{padding:8px} html[data-yeni] .yr-k b{font-size:18px} html[data-yeni] .yr-k span,html[data-yeni] .yr-k small{font-size:11px} html[data-yeni] .yr-k small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden} html[data-yeni="c"] .yr-kpis{gap:0}}',
  'html[data-yeni] .yr-k{padding:10px 12px;border-radius:var(--yr-r);background:var(--yr-soft);display:flex;flex-direction:column;gap:2px;min-width:0}',
  'html[data-yeni] .yr-k span{font-size:12px;color:var(--yr-mut)}',
  'html[data-yeni] .yr-k b{font-size:22px;font-weight:600;line-height:1.1}',
  'html[data-yeni] .yr-k small{font-size:12px;color:var(--yr-mut)}',
  'html[data-yeni] .yr-bar{height:6px;border-radius:3px;background:var(--yr-line);overflow:hidden;margin-top:4px}',
  'html[data-yeni] .yr-bar i{display:block;height:100%;background:var(--yr-ink)}',
  'html[data-yeni] .yr-legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--yr-mut);margin-top:8px}',
  'html[data-yeni] .yr-legend span{display:inline-flex;align-items:center;gap:5px}',
  'html[data-yeni] .yr-legend i{width:12px;height:12px;border-radius:50%;box-sizing:border-box;border:1.5px dashed var(--yr-todo)}',
  'html[data-yeni] .yr-legend .is-done i{border:0;background:var(--yr-done)}',
  'html[data-yeni] .yr-legend .is-doing i{border:1.5px solid var(--yr-doing);background:conic-gradient(var(--yr-doing) 50%,transparent 0)}',
  'html[data-yeni] .yr-legend .is-bn i{border:1.5px solid var(--yr-bad)}',
  '@media (prefers-reduced-motion:no-preference){html[data-yeni] .yr-bar i{transition:width .3s ease}}',

  /* ===== B: yuvarlak noktalar çizgi üzerinde (siyah ✓, turuncu kısmi halka, kesik halka, mavi "Bu bölüm") ===== */
  'html[data-yeni="b"] .yr-route,html[data-yeni="b"] .yr-pick,html[data-yeni="b"] .yr-sum{--yr-ink:#1D1C1A;--yr-done:#1D1C1A;--yr-doing:#E8822A;--yr-here:#2557D6;--yr-bad:#D2402F;--yr-soft:#F1EFEB}',
  'html[data-yeni="b"] .yr-head{background:#F1EFEB}',

  /* ===== A: koyu zemin, segmentli dolu çubuklar, amber, darboğaz kırmızı çerçeve ===== */
  'html[data-yeni="a"] .yr-route,html[data-yeni="a"] .yr-pick,html[data-yeni="a"] .yr-sum{--yr-ink:#F4F1EA;--yr-mut:rgba(244,241,234,.6);--yr-line:rgba(244,241,234,.16);--yr-soft:rgba(244,241,234,.06);--yr-done:#E9E3D6;--yr-done-ink:#1B1A18;--yr-doing:#F2A93B;--yr-todo:rgba(244,241,234,.28);--yr-here:#F2A93B;--yr-here-bg:#F2A93B;--yr-bad:#F0614D;--yr-bad-bg:#E2493A;--yr-r:6px}',
  'html[data-yeni="a"] .yr-head{background:transparent;padding:0;font-size:14px}',
  'html[data-yeni="a"] .yr-tag-here{color:#1B1A18}',
  'html[data-yeni="a"] .yr-tag-bn{color:#fff}',
  'html[data-yeni="a"] .yr-step{grid-template-areas:"name tags" "mark mark" "qty qty" "st st";grid-template-columns:minmax(0,auto) minmax(0,1fr);grid-template-rows:auto auto auto auto;column-gap:6px}',
  'html[data-yeni="a"] .yr-tags{grid-area:tags;justify-self:start;align-self:center}',
  'html[data-yeni="a"] .yr-tag{font-size:10px;padding:3px 5px}',
  'html[data-yeni="a"] .yr-step.is-here .yr-name{color:var(--yr-doing)}',
  'html[data-yeni="a"] .yr-step::after{display:none}',
  'html[data-yeni="a"] .yr-step .yr-mark{width:100%;height:30px;border-radius:4px;margin:6px 0 8px;border:1.5px dashed var(--yr-todo);background:transparent;box-shadow:none;padding:0}',
  'html[data-yeni="a"] .yr-step.is-doing .yr-mark{border:0;background:linear-gradient(90deg,var(--yr-doing) calc(var(--p)*1%),rgba(244,241,234,.1) 0)}',
  'html[data-yeni="a"] .yr-step.is-done .yr-mark{border:0;background:var(--yr-done)}',
  'html[data-yeni="a"] .yr-step.is-done .yr-mark::after{left:auto;right:12px;top:7px;border-color:#1B1A18}',
  'html[data-yeni="a"] .yr-step.is-bn .yr-mark{outline:2px solid var(--yr-bad);outline-offset:2px}',
  'html[data-yeni="a"] .yr-step.is-bn .yr-st{color:var(--yr-doing);font-weight:400}',
  'html[data-yeni="a"] .yr-step.is-bn.is-todo .yr-st{color:var(--yr-mut)}',
  'html[data-yeni="a"] .yr-bottleneck{color:var(--yr-bad);font-weight:600}',
  '@container (max-width:560px){',
  ' html[data-yeni="a"] .yr-step{grid-template-areas:"name tags qty" "mark mark mark" "st st st";grid-template-columns:minmax(0,auto) minmax(0,1fr) auto;padding-bottom:10px}',
  ' html[data-yeni="a"] .yr-step .yr-mark{height:14px;margin:4px 0 4px}',
  ' html[data-yeni="a"] .yr-step.is-done .yr-mark::after{top:1px;height:8px;width:4px}',
  '}',
  'html[data-yeni="a"] .yr-s .yr-mark{width:26px;height:10px;border-radius:2px;border:1px dashed var(--yr-todo);box-shadow:none;padding:0}',
  'html[data-yeni="a"] .yr-s.is-doing .yr-mark{border:0;background:linear-gradient(90deg,var(--yr-doing) calc(var(--p)*1%),rgba(244,241,234,.14) 0)}',
  'html[data-yeni="a"] .yr-s.is-done .yr-mark{border:0;background:var(--yr-done)}',
  'html[data-yeni="a"] .yr-s.is-done .yr-mark::after{display:none}',
  'html[data-yeni="a"] .yr-s.is-here .yr-name{color:var(--yr-doing)}',
  'html[data-yeni="a"] .yr-s.is-bn .yr-mark{outline:1.5px solid var(--yr-bad);outline-offset:1px}',
  'html[data-yeni="a"] .yr-k{background:rgba(244,241,234,.05);border:1px solid rgba(244,241,234,.1)}',
  'html[data-yeni="a"] .yr-bar i{background:var(--yr-doing)}',
  'html[data-yeni="a"] .yr-legend i{border-radius:2px;width:16px;height:9px}',
  'html[data-yeni="a"] .yr-legend .is-doing i{background:var(--yr-doing);border:0}',
  'html[data-yeni="a"] .yr-legend .is-bn i{border:1.5px solid var(--yr-bad)}',

  /* ===== C: lacivert taralı çubuklar, tablo hücreleri, kırmızı "!" ===== */
  'html[data-yeni="c"] .yr-route,html[data-yeni="c"] .yr-pick,html[data-yeni="c"] .yr-sum{--yr-ink:#1B2A4A;--yr-mut:#5D6577;--yr-line:#C9CDD6;--yr-soft:#fff;--yr-done:#1B2A4A;--yr-done-ink:#fff;--yr-doing:#1B2A4A;--yr-todo:#8A93A6;--yr-here:#1B2A4A;--yr-here-bg:#FFF4C8;--yr-bad:#D2402F;--yr-bad-bg:transparent;--yr-r:0;font-family:inherit}',
  'html[data-yeni="c"] .yr-head{border:1px solid var(--yr-line);background:#fff;margin-bottom:0;border-bottom:0}',
  'html[data-yeni="c"] .yr-bottleneck > i{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;border:1.5px solid var(--yr-bad);font-style:normal;font-size:11px;font-weight:700;margin-right:5px;vertical-align:-3px}',
  'html[data-yeni="c"] .yr-steps{gap:0;border:1px solid var(--yr-line);border-right:0;background:#fff}',
  'html[data-yeni="c"] .yr-step{grid-template-areas:"tags" "name" "mark" "qty" "st";grid-template-rows:auto auto auto auto auto;padding:8px 10px 10px;border-right:1px solid var(--yr-line)}',
  'html[data-yeni="c"] .yr-step.is-here{background:var(--yr-here-bg)}',
  'html[data-yeni="c"] .yr-step::after{display:none}',
  'html[data-yeni="c"] .yr-tags:empty{display:none}',
  'html[data-yeni="c"] .yr-tag-here{background:transparent;padding:0 0 2px;color:#B8860B}',
  'html[data-yeni="c"] .yr-tag-here::before{content:"↓ "}',
  'html[data-yeni="c"] .yr-tag-bn{display:none}',
  'html[data-yeni="c"] .yr-step .yr-mark{width:100%;height:18px;border-radius:0;margin:4px 0 6px;border:1.5px dashed var(--yr-todo);background:transparent;box-shadow:none;padding:0}',
  'html[data-yeni="c"] .yr-step.is-doing .yr-mark{border:1.5px solid var(--yr-ink);background:repeating-linear-gradient(-45deg,var(--yr-ink) 0 1.5px,transparent 1.5px 5px) 0 0/calc(var(--p)*1%) 100% no-repeat}',
  'html[data-yeni="c"] .yr-step.is-done .yr-mark{border:0;background:var(--yr-ink)}',
  'html[data-yeni="c"] .yr-step.is-done .yr-mark::after{left:auto;right:7px;top:2px;width:4px;height:9px;border-color:#fff}',
  'html[data-yeni="c"] .yr-step.is-bn .yr-mark{border-color:var(--yr-bad)}',
  'html[data-yeni="c"] .yr-step.is-bn .yr-mark::before{content:"!";position:absolute;right:-6px;top:-9px;width:16px;height:16px;border-radius:50%;background:#fff;border:1.5px solid var(--yr-bad);color:var(--yr-bad);font:700 11px/16px sans-serif;text-align:center}',
  'html[data-yeni="c"] .yr-step.is-doing .yr-st{color:var(--yr-mut)}',
  '@container (max-width:560px){',
  ' html[data-yeni="c"] .yr-steps{border-right:1px solid var(--yr-line)}',
  ' html[data-yeni="c"] .yr-step{grid-template-areas:"name qty" "mark mark" "st st";grid-template-columns:minmax(0,1fr) auto;border-right:0;border-bottom:1px solid var(--yr-line);padding:8px 10px}',
  ' html[data-yeni="c"] .yr-step:last-child{border-bottom:0}',
  ' html[data-yeni="c"] .yr-tags{grid-area:name;justify-self:end;align-self:start}',
  ' html[data-yeni="c"] .yr-step .yr-mark{height:12px}',
  ' html[data-yeni="c"] .yr-step.is-done .yr-mark::after{top:0;height:7px;width:3px}',
  '}',
  'html[data-yeni="c"] .yr-s .yr-mark{width:24px;height:10px;border-radius:0;border:1px dashed var(--yr-todo);box-shadow:none;padding:0}',
  'html[data-yeni="c"] .yr-s.is-doing .yr-mark{border:1px solid var(--yr-ink);background:repeating-linear-gradient(-45deg,var(--yr-ink) 0 1px,transparent 1px 4px) 0 0/calc(var(--p)*1%) 100% no-repeat}',
  'html[data-yeni="c"] .yr-s.is-done .yr-mark{border:0;background:var(--yr-ink)}',
  'html[data-yeni="c"] .yr-s.is-done .yr-mark::after{display:none}',
  'html[data-yeni="c"] .yr-s.is-here{background:var(--yr-here-bg);padding:2px 10px 2px 4px}',
  'html[data-yeni="c"] .yr-s.is-here .yr-name{color:var(--yr-ink)}',
  'html[data-yeni="c"] .yr-s.is-bn .yr-mark{border-color:var(--yr-bad)}',
  'html[data-yeni="c"] .yr-s.is-bn .yr-qty::after{content:"!";display:inline-grid;place-items:center;width:13px;height:13px;margin-left:4px;border-radius:50%;border:1.2px solid var(--yr-bad);color:var(--yr-bad);font-size:9px;font-weight:700}',
  'html[data-yeni="c"] .yr-k{border:1px solid var(--yr-line);background:#fff}',
  'html[data-yeni="c"] .yr-kpis{gap:0}',
  'html[data-yeni="c"] .yr-kpis .yr-k + .yr-k{border-left:0}',
  'html[data-yeni="c"] .yr-bar{border-radius:0;background:#E6E8EE}',
  'html[data-yeni="c"] .yr-legend i{border-radius:0;width:16px;height:9px}',
  'html[data-yeni="c"] .yr-legend .is-doing i{border:1px solid var(--yr-ink);background:repeating-linear-gradient(-45deg,var(--yr-ink) 0 1px,transparent 1px 4px)}',
  /* C teması her öğede background-image'ı !important ile kapatıyor; tarama yalnız rota işaretlerinde aynı özgüllükle geri açılır */
  KC+' .yr-step.is-doing .yr-mark{background-image:repeating-linear-gradient(-45deg,#1B2A4A 0 1.5px,transparent 1.5px 5px)!important;background-size:calc(var(--p)*1%) 100%!important;background-repeat:no-repeat!important}',
  KC+' .yr-s.is-doing .yr-mark{background-image:repeating-linear-gradient(-45deg,#1B2A4A 0 1px,transparent 1px 4px)!important;background-size:calc(var(--p)*1%) 100%!important;background-repeat:no-repeat!important}',
  KC+' .yr-legend .is-doing i{background-image:repeating-linear-gradient(-45deg,#1B2A4A 0 1px,transparent 1px 4px)!important}',
  KC+' .yr-pick.is-ovf{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}'
  ].join("\n");
  function style(){
    if(document.getElementById("yr-style"))return;
    var s=document.createElement("style"); s.id="yr-style"; s.textContent=CSS; document.head.appendChild(s);
  }

  /* ---------- izleme: uygulama çizdikten sonra (MutationObserver), kendi değişikliklerimizi yok sayarak ---------- */
  var queued=false, mo=null;
  function run(){
    queued=false; if(!mo)return;
    if(on()){style(); pass()} else undo();
    mo.takeRecords();
  }
  function schedule(){if(!queued){queued=true; requestAnimationFrame(run)}}
  function own(n){return n&&n.nodeType===1&&n.closest&&n.closest(".yr-route,.yr-pick,.yr-sum")}
  function start(){
    mo=new MutationObserver(function(recs){
      for(var i=0;i<recs.length;i++){var r=recs[i]; if(r.type==="attributes"||!own(r.target)){schedule(); return}}
    });
    mo.observe(document.body,{childList:true,subtree:true,characterData:true});
    new MutationObserver(schedule).observe(R,{attributes:true,attributeFilter:["data-yeni"]});
    schedule();
  }
  if(document.body)start(); else document.addEventListener("DOMContentLoaded",start);
})();
