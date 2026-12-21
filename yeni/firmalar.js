/* yeni/firmalar.js — Firmalar (CRM) ekranı (#firms). Hem Yeni Sakin (data-yeni="b") hem eski görünümlerde çalışır.
   Veri:
   - Müşteriler  → "firms" koleksiyonu (Rotil yolu = tüm bölümler için ortak).
   - Tedarikçiler → mevcut "suppliers" koleksiyonu (Satın Alma ekranının kullandığı). Eski alanlar (name, contact, phone, email,
     addr, taxNo, cur, term, lead, note) her kayıtta güncel tutulur; CRM alanları aynı belgeye eklenir. Böylece Satın Alma bozulmaz.
   - Hem müşteri hem tedarikçi olan firma ("ikisi") suppliers'ta durur (kind:"ikisi").
   Ortak CRM alanları: short, kind, divs[], taxOffice, web, tags[], active, contacts[], addrs[], disc, cats[], log[], next{d,text}, aliases[].
   Yazımlar set(...,{merge:true}). İçe aktarma: .xlsx (harici kütüphane yok), .csv ya da yapıştırılan metin. */
(function(){
  "use strict";
  if(window.__firmsLoaded)return; window.__firmsLoaded=1;
  var R=document.documentElement;
  function $(id){return document.getElementById(id)}
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  function nf(n){try{return new Intl.NumberFormat("tr-TR",{maximumFractionDigits:0}).format(Math.round(n||0))}catch(e){return String(Math.round(n||0))}}
  function pad(n){return (n<10?"0":"")+n}
  function iso(d){d=d||new Date(); return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())}
  function trd(s){if(!s)return ""; var m=String(s).match(/^(\d{4})-(\d\d)-(\d\d)/); return m?m[3]+"."+m[2]+"."+m[1]:String(s)}
  function daysAgo(s){if(!s)return null; var t=Date.parse(String(s).slice(0,10)+"T00:00:00"); if(isNaN(t))return null; return Math.floor((Date.parse(iso()+"T00:00:00")-t)/864e5)}
  function uid(){return Math.random().toString(36).slice(2,9)}
  function me(){try{var e=firebase.auth().currentUser.email||""; return e.split("@")[0]}catch(x){return ""}}
  function DIVS(){return (window.__DIVS||[{id:"rotil",name:"Rotil"},{id:"civata",name:"Cıvata"},{id:"rozet",name:"Rozet"}]).filter(function(d){return d&&d.id})}
  function divName(id){var d=DIVS().filter(function(x){return x.id===id})[0]; return d?d.name:id}
  function rdb(){try{return (window.__fsRaw&&window.__divDb)?window.__divDb(window.__fsRaw,"rotil"):null}catch(e){return null}}
  function divDb(id){try{return (window.__fsRaw&&window.__divDb)?window.__divDb(window.__fsRaw,id):null}catch(e){return null}}

  /* ---------- isim normalleştirme ---------- */
  var LEGAL={san:1,sanayi:1,sanayii:1,sanayı:1,tic:1,ticaret:1,ve:1,vesanayi:1,vetic:1,ltd:1,sti:1,limited:1,anonim:1,a:1,as:1,s:1,sirketi:1,sirket:1,ith:1,ithalat:1,ihr:1,ihracat:1,ins:1,insaat:1,tur:1,turizm:1,paz:1,pazarlama:1,ic:1,dis:1,ltdsti:1,san_tic:1,koll:1,kollektif:1,komandit:1,mumessillik:1,danismanlik:1};
  function fold(s){return String(s||"").replace(/İ/g,"i").replace(/I/g,"ı").toLowerCase().replace(/[ıi̇]/g,"i").replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ü/g,"u").replace(/ö/g,"o").replace(/ç/g,"c").replace(/[âà]/g,"a").replace(/[îì]/g,"i").replace(/[ûù]/g,"u").replace(/[^a-z0-9]+/g," ").trim()}
  function toks(s){return fold(s).split(" ").filter(Boolean)}
  /* anahtar: ilk hukuki ekten (SAN., TİC., A.Ş., LTD. ŞTİ., İNŞAAT…) önceki kelimeler */
  function nkey(s){var t=toks(s), o=[]; for(var i=0;i<t.length;i++){if(LEGAL[t[i]]&&o.length)break; if(!LEGAL[t[i]])o.push(t[i])} return o.join(" ")||t.join(" ")}
  function tcase(w){return w.charAt(0).toLocaleUpperCase("tr")+w.slice(1).replace(/İ/g,"i").toLowerCase()}
  function shortOf(name){
    var w=String(name||"").replace(/[.,]/g," ").split(/\s+/).filter(Boolean), o=[];
    for(var i=0;i<w.length;i++){var f=fold(w[i]); if(LEGAL[f]&&o.length)break; if(!LEGAL[f])o.push(w[i]); if(o.length>=3)break}
    return o.map(function(x){return x.length<=2&&/^[A-ZÇĞİÖŞÜ]+$/.test(x)?x:tcase(x)}).join(" ")||String(name||"").slice(0,30);
  }
  function keysOf(f){var k={}; [f.name,f.short].concat(f.aliases||[]).forEach(function(n){var x=nkey(n); if(x)k[x]=1}); return k}

  /* ---------- durum ---------- */
  var S={firms:[],sups:[],pos:[],ord:{},un:{},tab:"musteri",div:"",q:"",city:"",tag:"",last:"",act:"1",view:"list",cur:null,edit:null,imp:null,msg:"",open:false,logT:"gorusme",unmOpen:false};
  var KIND={musteri:"Müşteri",tedarikci:"Tedarikçi",ikisi:"Müşteri + tedarikçi"};
  var LOGT={gorusme:["Görüşme","💬"],arama:["Arama","📞"],ziyaret:["Ziyaret","🚗"],eposta:["E-posta","✉️"],teklif:["Teklif","📄"],not:["Not","📝"]};
  function norm(x,col){
    var f=Object.assign({},x); f._col=col;
    f.kind=col==="suppliers"?(f.kind==="ikisi"?"ikisi":"tedarikci"):(f.kind||"musteri");
    if(!Array.isArray(f.contacts)||!f.contacts.length){f.contacts=(f.contact||f.phone||f.email)?[{id:"c0",name:f.contact||"",role:"",phone:f.phone||"",mobile:"",email:f.email||"",note:"",main:true}]:[]}
    if(!Array.isArray(f.addrs)||!f.addrs.length){f.addrs=f.addr?[{id:"a0",label:"Merkez",addr:f.addr,district:"",city:"",zip:"",lat:"",lng:""}]:[]}
    f.divs=Array.isArray(f.divs)?f.divs:[]; f.tags=Array.isArray(f.tags)?f.tags:[]; f.log=Array.isArray(f.log)?f.log:[]; f.cats=Array.isArray(f.cats)?f.cats:[];
    f.active=f.active!==false; f.short=f.short||shortOf(f.name); return f;
  }
  function all(){return S.firms.map(function(x){return norm(x,"firms")}).concat(S.sups.map(function(x){return norm(x,"suppliers")}))}
  function byId(id){return all().filter(function(f){return f.id===id})[0]||null}
  function mainC(f){return f.contacts.filter(function(c){return c.main})[0]||f.contacts[0]||null}
  function addr0(f){return f.addrs[0]||null}
  function isCust(f){return f.kind!=="tedarikci"}
  function isSup(f){return f.kind!=="musteri"}

  /* ---------- canlı veri ---------- */
  function watch(){
    var d=rdb(); if(!d)return false;
    if(!S.un.f)S.un.f=d.collection("firms").onSnapshot(function(s){S.firms=s.docs.map(function(x){return Object.assign({id:x.id},x.data())}); paintSoon()},function(){});
    if(!S.un.s)S.un.s=d.collection("suppliers").onSnapshot(function(s){S.sups=s.docs.map(function(x){return Object.assign({id:x.id},x.data())}); paintSoon()},function(){});
    if(!S.un.p)S.un.p=d.collection("purorders").onSnapshot(function(s){S.pos=s.docs.map(function(x){return Object.assign({id:x.id},x.data())}); paintSoon()},function(){});
    DIVS().forEach(function(dv){
      if(S.un["o"+dv.id])return; var dd=divDb(dv.id); if(!dd)return;
      S.un["o"+dv.id]=dd.collection("orders").onSnapshot(function(s){S.ord[dv.id]=s.docs.map(function(x){return Object.assign({id:x.id,_div:dv.id},x.data())}); paintSoon()},function(){});
    });
    return true;
  }
  var pt=0; function paintSoon(){if(pt)return; pt=setTimeout(function(){pt=0; if(S.open&&S.view!=="card"&&S.view!=="imp")paint(); else if(S.open&&S.view==="card"&&!S.edit)paint()},60)}
  function orders(){var o=[]; Object.keys(S.ord).forEach(function(k){o=o.concat(S.ord[k]||[])}); return o}

  /* ---------- bağlantılı kayıtlar ---------- */
  function ordAmt(o){return (+o.qty||0)*(+o.up||0)}
  function ordShipped(o){var q=0; (o.shl||[]).forEach(function(l){q+=+l.q||0}); return q}
  function ordDone(o){return !!o.done||!!o.closed||(+o.qty>0&&ordShipped(o)>=+o.qty)}
  function ordDate(o){return o.od||o.cr||""}
  var mIdx=null, mIdxSig="";
  function matchIdx(){
    var A=all(), sig=A.length+"|"+A.map(function(f){return f.id+":"+(f.aliases||[]).length+":"+f.name}).join(",");
    if(mIdx&&sig===mIdxSig)return mIdx; mIdx={}; mIdxSig=sig;
    A.forEach(function(f){if(!isCust(f))return; Object.keys(keysOf(f)).forEach(function(k){if(!mIdx[k])mIdx[k]=f.id})});
    return mIdx;
  }
  function firmOfCust(name){var k=nkey(name); return k?(matchIdx()[k]||null):null}
  function ordersOf(f){if(!isCust(f))return []; var ks=keysOf(f); return orders().filter(function(o){return o.cust&&ks[nkey(o.cust)]})}
  function posOf(f){if(!isSup(f))return []; var k=nkey(f.name); return S.pos.filter(function(p){return p.sup===f.id||(p.supName&&nkey(p.supName)===k)})}
  function poTot(o){var s=0; (o.lines||[]).forEach(function(l){s+=(+l.qty||0)*(+l.price||0)}); return s}
  function poDate(o){var t=o.date||o.odate||o.ts; if(typeof t==="number")return iso(new Date(t)); return t||""}
  var PST={rfq:"Teklif talebi",sent:"Gönderildi",po:"Sipariş verildi",partial:"Kısmen geldi",recv:"Teslim alındı",done:"Teslim alındı",cancel:"İptal"};
  function stats(f){
    var r={n:0,open:0,amt:0,last:""};
    if(isCust(f))ordersOf(f).forEach(function(o){r.n++; if(!ordDone(o))r.open++; r.amt+=ordAmt(o); var d=ordDate(o); if(d>r.last)r.last=d});
    if(isSup(f))posOf(f).forEach(function(p){r.n++; r.amt+=poTot(p); var d=poDate(p); if(d>r.last)r.last=d});
    return r;
  }
  function lastTouch(f){var m=""; f.log.forEach(function(l){if((l.d||"")>m)m=l.d}); return m}
  function unmatched(){var m={}; orders().forEach(function(o){var c=String(o.cust||"").trim(); if(!c||firmOfCust(c))return; var k=nkey(c); if(!m[k])m[k]={name:c,n:0,divs:{}}; m[k].n++; m[k].divs[o._div]=1}); return Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return b.n-a.n})}

  /* ---------- kaydet ---------- */
  function clean(o){return JSON.parse(JSON.stringify(o,function(k,v){return k.charAt(0)==="_"?undefined:v}))}
  function toDoc(f){
    var c=mainC(f)||{}, a=addr0(f)||{};
    var d={name:String(f.name||"").trim(),short:String(f.short||"").trim()||shortOf(f.name),kind:f.kind,divs:f.divs||[],taxOffice:f.taxOffice||"",taxNo:f.taxNo||"",web:f.web||"",
      tags:f.tags||[],note:f.note||"",active:f.active!==false,contacts:f.contacts||[],addrs:f.addrs||[],
      term:f.term===""||f.term==null?null:(+f.term||0),disc:f.disc===""||f.disc==null?null:(+f.disc||0),cur:f.cur||"TRY",lead:f.lead===""||f.lead==null?null:(+f.lead||0),
      cats:f.cats||[],log:f.log||[],next:f.next||null,aliases:f.aliases||[],nkey:nkey(f.name),upd:Date.now(),
      contact:c.name||"",phone:c.phone||c.mobile||"",email:c.email||"",addr:[a.addr,a.district,a.city].filter(Boolean).join(", ")};
    if(f.src)d.src=f.src; if(!f.ts)d.ts=Date.now(); if(!f.by)d.by=me();
    return clean(d);
  }
  function colFor(kind){return kind==="musteri"?"firms":"suppliers"}
  function saveFirm(f){
    var d=rdb(); if(!d)return Promise.reject(new Error("Bağlantı yok"));
    var to=colFor(f.kind), id=f.id||("f_"+(nkey(f.name).replace(/[^a-z0-9]+/g,"-").slice(0,80)||uid())), data=toDoc(f), ps=[];
    ps.push(d.doc(to+"/"+id).set(data,{merge:true}));
    if(f._col&&f._col!==to&&f.id)ps.push(d.doc(f._col+"/"+f.id).delete());
    // yerel listeyi hemen güncelle
    var L=to==="firms"?S.firms:S.sups, O=to==="firms"?S.sups:S.firms, ix=L.map(function(x){return x.id}).indexOf(id);
    var rec=Object.assign({id:id},ix>-1?L[ix]:{},data); if(ix>-1)L[ix]=rec; else L.push(rec);
    if(f._col&&f._col!==to){var j=O.map(function(x){return x.id}).indexOf(id); if(j>-1)O.splice(j,1)}
    mIdx=null; f.id=id; f._col=to;
    return Promise.all(ps).then(function(){return id});
  }
  function delFirm(f){var d=rdb(); if(!d||!f.id)return; d.doc(f._col+"/"+f.id).delete().catch(function(){}); [S.firms,S.sups].forEach(function(L){var j=L.map(function(x){return x.id}).indexOf(f.id); if(j>-1)L.splice(j,1)}); mIdx=null}

  /* ---------- bağlantılar ---------- */
  function telH(p){var n=String(p||"").replace(/[^\d+]/g,""); return n?"tel:"+n:""}
  function waH(p){var n=String(p||"").replace(/\D/g,""); if(!n)return ""; if(n.charAt(0)==="0")n="9"+n; else if(n.length===10)n="90"+n; return "https://wa.me/"+n}
  function mapQ(a){if(!a)return ""; if(a.lat&&a.lng)return a.lat+","+a.lng; return [a.addr,a.district,a.city].filter(Boolean).join(", ")}
  function mapH(a){var q=mapQ(a); return q?"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q):""}
  function dirH(a){var q=mapQ(a); return q?"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(q):""}
  function parseMapLink(s){
    s=String(s||""); var m=s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)||s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)||s.match(/[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/)||s.match(/^\s*(-?\d{1,2}\.\d+)\s*[,; ]\s*(-?\d{1,3}\.\d+)\s*$/);
    return m?{lat:(+m[1]).toFixed(6),lng:(+m[2]).toFixed(6)}:null;
  }
  var IC={
    tel:'<path d="M5 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
    wa:'<path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.2A8.5 8.5 0 1 1 20 11.5z"/><path d="M9 8.5c0 3 2.5 5.8 5.5 6.3l1-1.3-1.6-1-1 .8a4.5 4.5 0 0 1-2-2l.8-1-1-1.6z"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    map:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    dir:'<path d="M12 2l10 10-10 10L2 12z"/><path d="M9 13v-2h5l-2-2M14 11l-2 2"/>',
    back:'<path d="M15 18l-6-6 6-6"/>',plus:'<path d="M12 5v14M5 12h14"/>',up:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
    bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    loc:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>'};
  function ic(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>'}
  function qa(f,big){
    var c=mainC(f)||{}, p=c.mobile||c.phone, a=addr0(f), h="";
    function b(k,href,l,ext){return href?'<a class="nocap fm-qa fm-qa-'+k+'" href="'+esc(href)+'"'+(ext?' target="_blank" rel="noopener"':'')+' title="'+l+'" aria-label="'+l+'" data-stop="1">'+ic(k)+(big?'<span>'+l+'</span>':'')+'</a>':(big?'':'<span class="fm-qa off" aria-hidden="true">'+ic(k)+'</span>')}
    h+=b("tel",telH(p),"Ara")+b("wa",waH(c.mobile||c.phone),"WhatsApp",1)+b("mail",c.email?"mailto:"+c.email:"","E-posta")+b("map",mapH(a),"Harita",1);
    if(big&&a)h+=b("dir",dirH(a),"Yol tarifi",1);
    return h;
  }
  var PAL=["#2f5fd8","#e8892b","#2e7a47","#8a4fd0","#c2410c","#0f766e","#b91c5c","#4b5563"];
  function av(f,cls){var s=f.short||f.name||"?", w=s.split(/\s+/).filter(Boolean), t=(w[0]||"?").charAt(0)+((w[1]||"").charAt(0)||""), h=0; for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
    return '<span class="fm-av'+(cls?' '+cls:'')+'" style="--av:'+PAL[h%PAL.length]+'">'+esc(t.toLocaleUpperCase("tr"))+'</span>'}
  function badges(f){
    var h='<span class="fm-kb k-'+f.kind+'">'+KIND[f.kind]+'</span>';
    if(f.kind!=="musteri"&&!f.divs.length)h+='<span class="fm-db">Tüm bölümler</span>';
    f.divs.forEach(function(d){h+='<span class="fm-db d-'+esc(d)+'">'+esc(divName(d))+'</span>'});
    if(!f.active)h+='<span class="fm-db pas">Pasif</span>';
    return h;
  }

  /* ---------- liste ---------- */
  function filtered(){
    var q=fold(S.q), today=iso();
    return all().filter(function(f){
      if(S.tab==="musteri"&&!isCust(f))return false; if(S.tab==="tedarikci"&&!isSup(f))return false;
      if(S.div&&f.divs.indexOf(S.div)<0&&!(f.kind!=="musteri"&&!f.divs.length))return false;
      if(S.act==="1"&&!f.active)return false; if(S.act==="0"&&f.active)return false;
      if(S.city&&!f.addrs.some(function(a){return fold(a.city)===S.city}))return false;
      if(S.tag&&f.tags.map(fold).indexOf(S.tag)<0)return false;
      if(S.last){var lt=lastTouch(f), da=daysAgo(lt); if(S.last==="30"&&!(da!==null&&da<=30))return false; if(S.last==="30+"&&!(da!==null&&da>30))return false; if(S.last==="yok"&&lt)return false; if(S.last==="nx"&&!(f.next&&f.next.d))return false}
      if(q){var hay=fold([f.name,f.short,f.taxNo,f.note,f.tags.join(" "),f.cats.join(" ")].concat(f.contacts.map(function(c){return c.name+" "+c.phone+" "+c.mobile+" "+c.email})).concat(f.addrs.map(function(a){return a.addr+" "+a.district+" "+a.city})).join(" ")); if(hay.indexOf(q)<0)return false}
      return true;
    }).sort(function(a,b){return String(a.short||a.name).localeCompare(String(b.short||b.name),"tr")});
  }
  function opts(list,cur,all0){return '<option value="">'+all0+'</option>'+list.map(function(x){return '<option value="'+esc(x[0])+'"'+(x[0]===cur?' selected':'')+'>'+esc(x[1])+'</option>'}).join("")}
  function summaryHtml(){
    var A=all(), today=iso(), wk=iso(new Date(Date.now()+7*864e5)), rem=[], silent=[], fresh=[];
    A.forEach(function(f){
      if(f.next&&f.next.d&&f.next.d<=wk)rem.push(f);
      if(isCust(f)&&f.active){var st=stats(f), da=daysAgo(st.last); if(st.n&&da!==null&&da>=60)silent.push([f,da])}
      if(f.ts&&Date.now()-f.ts<14*864e5)fresh.push(f);
    });
    rem.sort(function(a,b){return a.next.d<b.next.d?-1:1}); silent.sort(function(a,b){return b[1]-a[1]}); fresh.sort(function(a,b){return (b.ts||0)-(a.ts||0)});
    var um=unmatched();
    function row(f,right,cls){return '<button type="button" class="fm-sr" data-fopen="'+esc(f.id)+'">'+av(f,"sm")+'<span class="fm-srt"><b class="nocap">'+esc(f.short||f.name)+'</b>'+(f.next&&f.next.text&&cls!=="s"?'<small class="nocap">'+esc(f.next.text)+'</small>':'')+'</span><em class="nocap '+(cls||"")+'">'+right+'</em></button>'}
    var rh=rem.slice(0,4).map(function(f){var d=f.next.d, t=d<today?"gecikti":d===today?"bugün":trd(d).slice(0,5); return row(f,t,d<today?"bad":d===today?"warn":"")}).join("")||'<div class="fm-se nocap">Bu hafta hatırlatma yok.</div>';
    var sh=silent.slice(0,4).map(function(x){return row(x[0],x[1]+" gün","s")}).join("")||'<div class="fm-se nocap">60 günden uzun sessiz müşteri yok.</div>';
    var fh=fresh.slice(0,4).map(function(f){return row(f,trd(iso(new Date(f.ts))).slice(0,5),"s")}).join("")||'<div class="fm-se nocap">Son 14 günde eklenen firma yok.</div>';
    return '<section class="fm-sum">'+
      '<div class="fm-sc"><h3 class="nocap">'+ic("bell")+'Hatırlatmalar <small>bugün ve bu hafta</small><b>'+rem.length+'</b></h3>'+rh+(rem.length>4?'<button type="button" class="nocap fm-more" data-fset="last:nx">Tümünü gör ›</button>':'')+'</div>'+
      '<div class="fm-sc"><h3 class="nocap">Sessiz müşteriler <small>60+ gündür sipariş yok</small><b>'+silent.length+'</b></h3>'+sh+'</div>'+
      '<div class="fm-sc"><h3 class="nocap">Yeni eklenenler <small>son 14 gün</small><b>'+fresh.length+'</b></h3>'+fh+'</div>'+
      '<div class="fm-sc"><h3 class="nocap">Bağlanmamış müşteri adları <small>siparişlerde geçen</small><b>'+um.length+'</b></h3>'+
        (um.length?um.slice(0,3).map(function(u){return '<div class="fm-um"><span class="nocap"><b>'+esc(u.name)+'</b><small>'+u.n+' sipariş · '+Object.keys(u.divs).map(divName).join(", ")+'</small></span><button type="button" class="nocap fm-mini" data-flink="'+esc(u.name)+'">Firmaya bağla</button></div>'}).join("")+(um.length>3?'<button type="button" class="nocap fm-more" data-fact="unm">Tümünü gör ('+um.length+') ›</button>':''):'<div class="fm-se nocap">Tüm sipariş müşterileri bir firmaya bağlı.</div>')+
      '</div></section>';
  }
  function listHtml(){
    var A=all(), L=filtered(), nC=A.filter(isCust).length, nS=A.filter(isSup).length;
    var cities={}, tags={}; A.forEach(function(f){f.addrs.forEach(function(a){if(a.city)cities[fold(a.city)]=a.city}); f.tags.forEach(function(t){tags[fold(t)]=t})});
    var h='<header class="fm-head"><div class="fm-ht"><h1 class="nocap">Firmalar</h1><p class="nocap">Müşteriler ve tedarikçiler · tüm bölümler için ortak</p></div>'+
      '<div class="fm-hb"><button type="button" class="fm-btn ghost" data-fact="imp">'+ic("up")+'<span class="nocap">İçe aktar</span></button><button type="button" class="fm-btn" data-fact="new">'+ic("plus")+'<span class="nocap">Firma ekle</span></button></div></header>';
    if(S.msg)h+='<div class="fm-msg nocap">'+esc(S.msg)+'</div>';
    h+=summaryHtml();
    if(S.unmOpen)h+=unmHtml();
    h+='<div class="fm-nav"><div class="fm-seg" role="group" aria-label="Tür">'+[["musteri","Müşteriler",nC],["tedarikci","Tedarikçiler",nS],["hepsi","Hepsi",A.length]].map(function(t){return '<button type="button" data-ftab="'+t[0]+'" aria-pressed="'+(S.tab===t[0])+'"><span class="nocap">'+t[1]+'</span><em>'+t[2]+'</em></button>'}).join("")+'</div>'+
      '<div class="fm-chips" role="group" aria-label="Bölüm">'+[["","Hepsi"]].concat(DIVS().map(function(d){return [d.id,d.name]})).map(function(d){return '<button type="button" data-fdiv="'+d[0]+'" aria-pressed="'+(S.div===d[0])+'" class="nocap'+(d[0]?' d-'+d[0]:'')+'">'+esc(d[1])+'</button>'}).join("")+'</div></div>';
    h+='<div class="fm-bar"><input class="fm-in fm-q nocap" id="fmq" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Firma, kişi, telefon, şehir ara…" value="'+esc(S.q)+'">'+
      '<select class="fm-in" data-fsel="city" aria-label="Şehir">'+opts(Object.keys(cities).sort().map(function(k){return [k,cities[k]]}),S.city,"Tüm şehirler")+'</select>'+
      '<select class="fm-in" data-fsel="tag" aria-label="Etiket">'+opts(Object.keys(tags).sort().map(function(k){return [k,tags[k]]}),S.tag,"Tüm etiketler")+'</select>'+
      '<select class="fm-in" data-fsel="last" aria-label="Son temas">'+opts([["30","Son 30 günde temas"],["30+","30+ gündür temas yok"],["yok","Hiç temas yok"],["nx","Hatırlatması olan"]],S.last,"Son temas: hepsi")+'</select>'+
      '<select class="fm-in" data-fsel="act" aria-label="Durum">'+opts([["1","Aktif"],["0","Pasif"]],S.act,"Aktif + pasif")+'</select></div>';
    h+='<div class="fm-cnt nocap">'+L.length+' firma'+(L.length!==A.length?' (toplam '+A.length+')':'')+'</div>';
    if(!A.length)h+='<div class="fm-empty nocap"><b>Henüz firma yok</b><span>Excel listesini “İçe aktar” ile yükleyebilir ya da “Firma ekle” ile tek tek girebilirsin.</span><button type="button" class="fm-btn" data-fact="imp">'+ic("up")+'İçe aktar</button></div>';
    else if(!L.length)h+='<div class="fm-empty nocap"><b>Eşleşen firma yok</b><span>Filtreleri değiştir.</span></div>';
    else{
      h+='<div class="fm-list"><div class="fm-lh nocap"><span></span><span>Firma</span><span>Konum</span><span>Yetkili</span><span>Son sipariş / alım</span><span class="r">Toplam</span><span></span></div>';
      L.slice(0,400).forEach(function(f){
        var c=mainC(f), a=addr0(f), st=stats(f);
        h+='<div class="fm-row" role="button" tabindex="0" data-fopen="'+esc(f.id)+'">'+av(f)+
          '<div class="fm-nm"><b class="nocap">'+esc(f.short||f.name)+'</b>'+(fold(f.short)!==fold(f.name)?'<small class="nocap">'+esc(f.name)+'</small>':'')+'<div class="fm-bd">'+badges(f)+'</div></div>'+
          '<div class="fm-loc nocap">'+(a&&(a.city||a.district)?esc([a.district,a.city].filter(Boolean).join(" / ")):'<i>—</i>')+'</div>'+
          '<div class="fm-ct nocap">'+(c&&(c.name||c.phone||c.mobile)?'<b>'+esc(c.name||"")+'</b><small>'+esc(c.mobile||c.phone||c.email||"")+'</small>':'<i>—</i>')+'</div>'+
          '<div class="fm-ls nocap">'+(st.last?'<b>'+trd(st.last)+'</b><small>'+st.n+(isCust(f)&&!isSup(f)?' sipariş':' kayıt')+(st.open?' · '+st.open+' açık':'')+'</small>':'<i>—</i>')+'</div>'+
          '<div class="fm-tt nocap">'+(st.amt?nf(st.amt)+' ₺':'<i>—</i>')+'</div>'+
          '<div class="fm-qas">'+qa(f)+'</div></div>';
      });
      h+='</div>';
    }
    return h;
  }
  function unmHtml(){
    var um=unmatched(), A=all().filter(isCust).sort(function(a,b){return String(a.short).localeCompare(String(b.short),"tr")});
    return '<section class="fm-unm"><h3 class="nocap">Siparişlerde geçen, firmaya bağlanmamış müşteri adları <button type="button" class="fm-x" data-fact="unmx" aria-label="Kapat">'+ic("x")+'</button></h3>'+
      (um.length?um.map(function(u){return '<div class="fm-um"><span class="nocap"><b>'+esc(u.name)+'</b><small>'+u.n+' sipariş · '+Object.keys(u.divs).map(divName).join(", ")+'</small></span><button type="button" class="nocap fm-mini" data-flink="'+esc(u.name)+'">Firmaya bağla</button></div>'}).join(""):'<div class="fm-se nocap">Hepsi bağlı.</div>')+'</section>';
  }

  /* ---------- firma kartı ---------- */
  function kv(l,v){return v?'<div class="fm-kv"><span class="nocap">'+l+'</span><b class="nocap">'+v+'</b></div>':''}
  function cardHtml(){
    var f=S.edit||byId(S.cur); if(!f){S.view="list"; return listHtml()}
    if(S.edit)return editHtml(f);
    var st=stats(f), today=iso();
    var h='<div class="fm-card"><div class="fm-ch"><button type="button" class="fm-back" data-fact="back" aria-label="Geri">'+ic("back")+'<span class="nocap">Firmalar</span></button>'+
      '<div class="fm-cht">'+av(f,"lg")+'<div><h1 class="nocap">'+esc(f.short||f.name)+'</h1><p class="nocap">'+esc(f.name)+'</p><div class="fm-bd">'+badges(f)+f.tags.map(function(t){return '<span class="fm-tg">#'+esc(t)+'</span>'}).join("")+'</div></div>'+
      '<button type="button" class="fm-btn ghost fm-ed" data-fact="edit"><span class="nocap">Düzenle</span></button></div>'+
      '<div class="fm-qbig">'+qa(f,true)+'</div></div>';
    h+='<div class="fm-cg"><div class="fm-col">';
    // Genel + ticari
    h+='<section class="fm-box"><h3 class="nocap">Genel</h3>'+kv("Ünvan",esc(f.name))+kv("Vergi dairesi / no",esc([f.taxOffice,f.taxNo].filter(Boolean).join(" / ")))+kv("Web",f.web?'<a href="'+esc(/^https?:/.test(f.web)?f.web:"https://"+f.web)+'" target="_blank" rel="noopener">'+esc(f.web)+'</a>':"")+
      kv("Bölümler",f.divs.length?esc(f.divs.map(divName).join(", ")):(f.kind!=="musteri"?"Tüm bölümler":""))+kv("Durum",f.active?"Aktif":"Pasif")+(f.note?'<div class="fm-note nocap">'+esc(f.note).replace(/\n/g,"<br>")+'</div>':'')+'</section>';
    var cur={TRY:"₺ TL",USD:"$ Dolar",EUR:"€ Euro"}[f.cur||"TRY"]||f.cur;
    h+='<section class="fm-box"><h3 class="nocap">Ticari</h3>'+kv("Ödeme vadesi",f.term!=null&&f.term!==""?f.term+" gün":"")+kv("İskonto",f.disc?"%"+f.disc:"")+kv("Para birimi",cur)+kv("Teslim süresi",f.lead?f.lead+" gün":"")+
      (isSup(f)?kv("Sağladığı malzemeler",esc(f.cats.join(", "))):"")+'</section>';
    // kişiler
    h+='<section class="fm-box"><h3 class="nocap">İletişim kişileri <small>'+f.contacts.length+'</small></h3>'+(f.contacts.length?f.contacts.map(function(c){var p=c.mobile||c.phone;
      return '<div class="fm-pc"><div class="fm-pct"><b class="nocap">'+esc(c.name||"İsimsiz")+(c.main?' <em>Ana kişi</em>':'')+'</b><small class="nocap">'+esc([c.role,c.phone,c.mobile,c.email].filter(Boolean).join(" · "))+'</small>'+(c.note?'<small class="nocap">'+esc(c.note)+'</small>':'')+'</div>'+
      '<div class="fm-pca">'+(p?'<a class="fm-qa" href="'+esc(telH(p))+'" aria-label="Ara">'+ic("tel")+'</a><a class="nocap fm-qa fm-qa-wa" target="_blank" rel="noopener" href="'+esc(waH(p))+'" aria-label="WhatsApp">'+ic("wa")+'</a>':'')+(c.email?'<a class="fm-qa" href="mailto:'+esc(c.email)+'" aria-label="E-posta">'+ic("mail")+'</a>':'')+'</div></div>'}).join(""):'<div class="fm-se nocap">Kişi eklenmemiş. “Düzenle” ile ekle.</div>')+'</section>';
    // adresler
    h+='<section class="fm-box"><h3 class="nocap">Adresler ve konum <small>'+f.addrs.length+'</small></h3>'+(f.addrs.length?f.addrs.map(function(a){
      return '<div class="fm-ad"><div class="fm-adt"><b class="nocap">'+esc(a.label||"Adres")+'</b><span class="nocap">'+esc([a.addr,[a.zip,a.district].filter(Boolean).join(" "),a.city].filter(Boolean).join(", ")||"—")+'</span>'+(a.lat&&a.lng?'<small class="nocap">📍 '+esc(a.lat)+', '+esc(a.lng)+'</small>':'')+'</div>'+
      '<div class="fm-ada">'+(mapQ(a)?'<a class="nocap fm-mini" target="_blank" rel="noopener" href="'+esc(mapH(a))+'">'+ic("map")+'Haritada aç</a><a class="nocap fm-mini" target="_blank" rel="noopener" href="'+esc(dirH(a))+'">'+ic("dir")+'Yol tarifi</a>':'')+'</div></div>'}).join(""):'<div class="fm-se nocap">Adres eklenmemiş.</div>')+'</section>';
    h+='</div><div class="fm-col">';
    // hatırlatma + zaman çizelgesi
    var nx=f.next||{};
    h+='<section class="fm-box"><h3 class="nocap">Sonraki adım / hatırlatma</h3><div class="fm-nx'+(nx.d&&nx.d<today?' bad':nx.d===today?' warn':'')+'">'+
      '<input class="fm-in" type="date" id="fmnxd" value="'+esc(nx.d||"")+'" aria-label="Tarih"><input class="fm-in nocap" id="fmnxt" placeholder="ör. Fiyat listesini gönder, ara" value="'+esc(nx.text||"")+'">'+
      '<button type="button" class="fm-btn" data-fact="nxsave"><span class="nocap">Kaydet</span></button>'+(nx.d?'<button type="button" class="fm-btn ghost" data-fact="nxdone"><span class="nocap">Yapıldı</span></button>':'')+'</div></section>';
    h+='<section class="fm-box"><h3 class="nocap">CRM zaman çizelgesi <small>'+f.log.length+'</small></h3>'+
      '<div class="fm-lgf"><div class="fm-lgt" role="group" aria-label="Tür">'+Object.keys(LOGT).map(function(k){return '<button type="button" data-flt="'+k+'" aria-pressed="'+(S.logT===k)+'"><span aria-hidden="true">'+LOGT[k][1]+'</span><span class="nocap">'+LOGT[k][0]+'</span></button>'}).join("")+'</div>'+
      '<textarea class="fm-in nocap" id="fmlgx" rows="2" placeholder="Ne konuşuldu, ne yapıldı?"></textarea><div class="fm-lgr"><input class="fm-in" type="date" id="fmlgd" value="'+iso()+'" aria-label="Tarih"><button type="button" class="fm-btn" data-fact="logadd"><span class="nocap">Ekle</span></button></div></div>'+
      '<ol class="fm-tl">'+f.log.slice().sort(function(a,b){return (b.d||"")<(a.d||"")?-1:(b.d||"")>(a.d||"")?1:(b.ts||0)-(a.ts||0)}).map(function(l){var t=LOGT[l.t]||LOGT.not;
        return '<li><i aria-hidden="true">'+t[1]+'</i><div><div class="fm-tlh nocap"><b>'+t[0]+'</b><span>'+trd(l.d)+(l.who?' · '+esc(l.who):'')+'</span><button type="button" class="fm-x" data-flogdel="'+esc(l.id)+'" aria-label="Sil">'+ic("x")+'</button></div><p class="nocap">'+esc(l.text||"").replace(/\n/g,"<br>")+'</p></div></li>'}).join("")+'</ol>'+(f.log.length?'':'<div class="fm-se nocap">Henüz kayıt yok.</div>')+'</section>';
    // bağlantılı kayıtlar
    if(isCust(f)){var O=ordersOf(f).sort(function(a,b){return ordDate(b)<ordDate(a)?-1:1}), op=O.filter(function(o){return !ordDone(o)}).length;
      h+='<section class="fm-box"><h3 class="nocap">Siparişler <small>'+O.length+' sipariş · '+op+' açık · '+(O.length-op)+' bitti · '+nf(st.amt)+' ₺</small></h3>'+(O.length?'<div class="fm-ol">'+O.slice(0,30).map(function(o){var dn=ordDone(o);
        return '<div class="fm-or"><span class="fm-orc nocap"><b>'+esc(o.code||o.nm||"Sipariş")+'</b><small>'+esc(divName(o._div))+' · '+trd(ordDate(o))+(o.dd?' · termin '+trd(o.dd):'')+'</small></span><span class="fm-orq nocap">'+nf(o.qty)+' ad · '+nf(ordAmt(o))+' ₺</span><em class="'+(dn?'ok':'op')+'">'+(dn?'Bitti':'Açık')+'</em></div>'}).join("")+'</div>'+(O.length>30?'<div class="fm-se nocap">+'+(O.length-30)+' sipariş daha</div>':''):'<div class="fm-se nocap">Bu firma adıyla sipariş bulunamadı. Siparişlerde farklı bir ad kullanılıyorsa “Düzenle → Diğer adlar” alanına ekle.</div>')+'</section>'}
    if(isSup(f)){var P=posOf(f).sort(function(a,b){return poDate(b)<poDate(a)?-1:1});
      h+='<section class="fm-box"><h3 class="nocap">Satın alma siparişleri ve teklifler <small>'+P.length+' kayıt</small></h3>'+(P.length?'<div class="fm-ol">'+P.slice(0,30).map(function(p){var s=p.status||"rfq";
        return '<div class="fm-or"><span class="fm-orc nocap"><b>'+esc(p.no||p.code||((p.lines||[])[0]||{}).name||"Kayıt")+'</b><small>'+trd(poDate(p))+' · '+(p.lines||[]).length+' kalem</small></span><span class="fm-orq nocap">'+nf(poTot(p))+' '+({USD:"$",EUR:"€"}[p.cur]||"₺")+'</span><em class="'+(s==="recv"||s==="done"?'ok':'op')+'">'+(PST[s]||s)+'</em></div>'}).join("")+'</div>':'<div class="fm-se nocap">Bu tedarikçiye ait satın alma kaydı yok.</div>')+'</section>'}
    h+='</div></div></div>';
    return h;
  }
  function inp(id,l,v,ph,type,cls){return '<label class="fm-f'+(cls?' '+cls:'')+'"><span class="nocap">'+l+'</span><input class="fm-in nocap" data-fe="'+id+'" '+(type?'type="'+type+'" ':'')+'value="'+esc(v==null?"":v)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+'></label>'}
  function editHtml(f){
    var isNew=!f.id;
    var h='<div class="fm-card fm-edit"><div class="fm-ch"><button type="button" class="fm-back" data-fact="cancel" aria-label="Vazgeç">'+ic("back")+'<span class="nocap">Vazgeç</span></button>'+
      '<div class="fm-cht">'+av(f,"lg")+'<div><h1 class="nocap">'+(isNew?'Yeni firma':esc(f.short||f.name))+'</h1><p class="nocap">'+(isNew?'Bilgileri gir, sonra kaydet':'Düzenleniyor')+'</p></div></div></div>';
    h+='<div class="fm-cg"><div class="fm-col"><section class="fm-box"><h3 class="nocap">Genel</h3><div class="fm-fg">'+
      inp("name","Ünvan *",f.name,"Firmanın tam adı","", "w2")+inp("short","Kısa ad",f.short,"Listede görünen ad")+
      '<label class="fm-f"><span class="nocap">Tür</span><select class="fm-in" data-fe="kind">'+Object.keys(KIND).map(function(k){return '<option value="'+k+'"'+(f.kind===k?' selected':'')+'>'+KIND[k]+'</option>'}).join("")+'</select></label>'+
      '<div class="fm-f w2"><span class="nocap">Bölümler</span><div class="fm-chips">'+DIVS().map(function(d){return '<button type="button" class="nocap d-'+d.id+'" data-fediv="'+d.id+'" aria-pressed="'+(f.divs.indexOf(d.id)>-1)+'">'+esc(d.name)+'</button>'}).join("")+'</div><small class="nocap">Tedarikçide boş bırakırsan “Tüm bölümler” sayılır.</small></div>'+
      inp("taxOffice","Vergi dairesi",f.taxOffice)+inp("taxNo","Vergi no",f.taxNo,"","")+inp("web","Web",f.web,"ornek.com")+inp("tags","Etiketler",f.tags.join(", "),"virgülle: bayi, ihracat")+
      inp("aliases","Diğer adlar",(f.aliases||[]).join(", "),"Siparişlerde geçen farklı yazımlar, virgülle","","w2")+
      '<label class="fm-f w2"><span class="nocap">Notlar</span><textarea class="fm-in nocap" data-fe="note" rows="3">'+esc(f.note||"")+'</textarea></label>'+
      '<label class="fm-ck w2"><input type="checkbox" data-fe="active"'+(f.active?' checked':'')+'><span class="nocap">Aktif firma</span></label></div></section>';
    h+='<section class="fm-box"><h3 class="nocap">Ticari</h3><div class="fm-fg">'+inp("term","Ödeme vadesi (gün)",f.term,"","number")+inp("disc","İskonto (%)",f.disc,"","number")+
      '<label class="fm-f"><span class="nocap">Para birimi</span><select class="fm-in" data-fe="cur">'+[["TRY","₺ TL"],["USD","$ Dolar"],["EUR","€ Euro"]].map(function(c){return '<option value="'+c[0]+'"'+((f.cur||"TRY")===c[0]?' selected':'')+'>'+c[1]+'</option>'}).join("")+'</select></label>'+
      inp("lead","Teslim süresi (gün)",f.lead,"","number")+inp("cats","Sağladığı malzemeler / kategoriler",f.cats.join(", "),"virgülle: çelik, kaplama, vida","","w2")+'</div></section></div>';
    h+='<div class="fm-col"><section class="fm-box"><h3 class="nocap">İletişim kişileri</h3>'+f.contacts.map(function(c,i){
      return '<div class="fm-sub"><div class="fm-fg">'+sinp("c",i,"name","Ad soyad",c.name)+sinp("c",i,"role","Görev",c.role,"ör. Satın alma")+sinp("c",i,"phone","Telefon",c.phone,"0212…","tel")+sinp("c",i,"mobile","Cep",c.mobile,"05…","tel")+sinp("c",i,"email","E-posta",c.email,"","email")+sinp("c",i,"note","Not",c.note)+'</div>'+
        '<div class="fm-subb"><label class="fm-ck"><input type="radio" name="fmmain" data-fcmain="'+i+'"'+(c.main?' checked':'')+'><span class="nocap">Ana kişi</span></label><button type="button" class="nocap fm-mini bad" data-fdel="c:'+i+'">Sil</button></div></div>'}).join("")+
      '<button type="button" class="nocap fm-mini" data-fact="addc">'+ic("plus")+'Kişi ekle</button></section>';
    h+='<section class="fm-box"><h3 class="nocap">Adresler ve konum</h3>'+f.addrs.map(function(a,i){
      return '<div class="fm-sub"><div class="fm-fg">'+sinp("a",i,"label","Başlık",a.label,"Merkez, depo, fabrika")+sinp("a",i,"addr","Adres",a.addr,"Mahalle, cadde, no","","w2")+sinp("a",i,"district","İlçe",a.district)+sinp("a",i,"city","İl",a.city)+sinp("a",i,"zip","Posta kodu",a.zip)+
        sinp("a",i,"lat","Enlem",a.lat,"41.0")+sinp("a",i,"lng","Boylam",a.lng,"28.9")+
        '<label class="fm-f w2"><span class="nocap">Google Haritalar linki yapıştır</span><input class="fm-in nocap" data-fmaplink="'+i+'" placeholder="https://maps.google.com/… ya da 41.01, 28.97"></label></div>'+
        '<div class="fm-subb"><button type="button" class="nocap fm-mini" data-fgeo="'+i+'">'+ic("loc")+'Konumumu kullan</button><a class="nocap fm-mini" target="_blank" rel="noopener" href="'+esc(mapQ(a)?mapH(a):"https://www.google.com/maps")+'">'+ic("map")+'Haritada seç</a><button type="button" class="nocap fm-mini bad" data-fdel="a:'+i+'">Sil</button></div><small class="fm-hint nocap" id="fmgeo'+i+'">Haritada seç: Google Haritalar’da yeri bul, paylaş linkini kopyalayıp yukarıya yapıştır.</small></div>'}).join("")+
      '<button type="button" class="nocap fm-mini" data-fact="adda">'+ic("plus")+'Adres ekle</button></section></div></div>';
    h+='<div class="fm-save">'+(isNew?'':'<button type="button" class="nocap fm-mini bad" data-fact="del">Firmayı sil</button>')+'<span class="fm-sm nocap" id="fmsm"></span><button type="button" class="fm-btn ghost" data-fact="cancel"><span class="nocap">Vazgeç</span></button><button type="button" class="fm-btn" data-fact="save"><span class="nocap">Kaydet</span></button></div></div>';
    return h;
  }
  function sinp(g,i,k,l,v,ph,type,cls){return '<label class="fm-f'+(cls?' '+cls:'')+'"><span class="nocap">'+l+'</span><input class="fm-in nocap" data-fs="'+g+':'+i+':'+k+'" '+(type?'type="'+type+'" ':'')+'value="'+esc(v==null?"":v)+'"'+(ph?' placeholder="'+esc(ph)+'"':'')+'></label>'}
  function readEdit(){
    var f=S.edit, W=$("firms"); if(!f||!W)return f;
    [].forEach.call(W.querySelectorAll("[data-fe]"),function(e){var k=e.dataset.fe, v=e.type==="checkbox"?e.checked:e.value;
      if(k==="tags"||k==="cats"||k==="aliases")v=String(v).split(",").map(function(x){return x.trim()}).filter(Boolean); f[k]=v});
    [].forEach.call(W.querySelectorAll("[data-fs]"),function(e){var p=e.dataset.fs.split(":"), L=p[0]==="c"?f.contacts:f.addrs; if(L[+p[1]])L[+p[1]][p[2]]=e.value.trim()});
    return f;
  }

  /* ---------- içe aktarma ---------- */
  function u16(b,o){return b[o]|(b[o+1]<<8)} function u32(b,o){return (b[o]|(b[o+1]<<8)|(b[o+2]<<16)|(b[o+3]<<24))>>>0}
  function unzip(buf){
    var b=new Uint8Array(buf), e=-1; for(var i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(u32(b,i)===0x06054b50){e=i;break}}
    if(e<0)return Promise.reject(new Error("Geçerli bir xlsx değil"));
    var n=u16(b,e+10), off=u32(b,e+16), files={};
    for(var k=0;k<n;k++){
      if(u32(b,off)!==0x02014b50)break;
      var meth=u16(b,off+10), csz=u32(b,off+20), fnl=u16(b,off+28), exl=u16(b,off+30), cml=u16(b,off+32), lo=u32(b,off+42);
      var name=new TextDecoder().decode(b.subarray(off+46,off+46+fnl));
      files[name]={meth:meth,csz:csz,lo:lo}; off+=46+fnl+exl+cml;
    }
    function read(name){
      var f=files[name]; if(!f)return Promise.resolve(null);
      var s=f.lo+30+u16(b,f.lo+26)+u16(b,f.lo+28), data=b.subarray(s,s+f.csz);
      if(f.meth===0)return Promise.resolve(new TextDecoder().decode(data));
      if(f.meth!==8||typeof DecompressionStream==="undefined")return Promise.reject(new Error("Bu tarayıcı xlsx açamıyor; dosyayı CSV olarak kaydedip yükle"));
      var ds=new DecompressionStream("deflate-raw"); var st=new Blob([data]).stream().pipeThrough(ds);
      return new Response(st).text();
    }
    return Promise.resolve({names:Object.keys(files),read:read});
  }
  function colIx(ref){var m=String(ref||"").match(/^[A-Z]+/); if(!m)return -1; var s=0; for(var i=0;i<m[0].length;i++)s=s*26+(m[0].charCodeAt(i)-64); return s-1}
  function xlsxRows(buf){
    return unzip(buf).then(function(z){
      var sheet=z.names.filter(function(n){return /^xl\/worksheets\/sheet\d*\.xml$/.test(n)}).sort()[0];
      if(!sheet)throw new Error("Sayfa bulunamadı");
      return Promise.all([z.read("xl/sharedStrings.xml"),z.read(sheet)]);
    }).then(function(r){
      var P=new DOMParser(), sst=[];
      if(r[0]){var sd=P.parseFromString(r[0],"application/xml"); [].forEach.call(sd.getElementsByTagName("si"),function(si){sst.push([].map.call(si.getElementsByTagName("t"),function(t){return t.textContent}).join(""))})}
      var d=P.parseFromString(r[1],"application/xml"), rows=[];
      [].forEach.call(d.getElementsByTagName("row"),function(row){
        var a=[]; [].forEach.call(row.getElementsByTagName("c"),function(c,j){
          var ix=colIx(c.getAttribute("r")); if(ix<0)ix=j; var t=c.getAttribute("t"), v=c.getElementsByTagName("v")[0], val="";
          if(t==="s")val=sst[+(v&&v.textContent)]||""; else if(t==="inlineStr")val=[].map.call(c.getElementsByTagName("t"),function(x){return x.textContent}).join(""); else val=v?v.textContent:"";
          a[ix]=String(val).trim();
        });
        for(var i=0;i<a.length;i++)if(a[i]==null)a[i]="";
        if(a.some(Boolean))rows.push(a);
      });
      return rows;
    });
  }
  function csvRows(txt){
    txt=String(txt||"").replace(/^\uFEFF/,""); var first=txt.split(/\r?\n/)[0]||"", dl=first.indexOf("\t")>-1?"\t":(first.split(";").length>first.split(",").length?";":",");
    var rows=[], row=[], cur="", q=false;
    for(var i=0;i<txt.length;i++){var ch=txt[i];
      if(q){if(ch==='"'){if(txt[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch; continue}
      if(ch==='"'){q=true;continue} if(ch===dl){row.push(cur.trim());cur="";continue}
      if(ch==="\n"||ch==="\r"){if(ch==="\r"&&txt[i+1]==="\n")i++; row.push(cur.trim()); cur=""; if(row.some(Boolean))rows.push(row); row=[]; continue}
      cur+=ch}
    row.push(cur.trim()); if(row.some(Boolean))rows.push(row);
    return rows;
  }
  var HDR={name:/^(kart ad|firma|unvan|ad$|adi$|musteri|tedarikci|cari ad|cari unvan)/,kind:/^(alici|satici|tur$|tip$|cari tip)/,phone:/^(tel|telefon)/,mobile:/^(cep|gsm)/,email:/^(e ?posta|email|mail)/,city:/^(il$|sehir)/,district:/^(ilce)/,addr:/^(adres)/,contact:/^(yetkili|ilgili|kisi)/,taxNo:/^(vergi no|vkn|vergi numara)/,taxOffice:/^(vergi dairesi|vd$)/};
  function toRecs(rows){
    if(!rows.length)return [];
    var h=rows[0].map(fold), map={}, hasH=false;
    h.forEach(function(x,i){Object.keys(HDR).forEach(function(k){if(map[k]==null&&HDR[k].test(x)){map[k]=i; hasH=true}})});
    if(!hasH)map={name:0,kind:1}; if(map.name==null)map.name=0;
    return rows.slice(hasH?1:0).map(function(r){var o={}; Object.keys(map).forEach(function(k){o[k]=String(r[map[k]]||"").trim()}); return o}).filter(function(o){return o.name&&o.name.length>1});
  }
  function kindOf(s){s=fold(s); if(/alici/.test(s)&&/satici/.test(s))return "ikisi"; if(/satici|tedarik/.test(s))return "tedarikci"; if(/alici|musteri/.test(s))return "musteri"; return ""}
  function guessDiv(n){n=fold(n); if(/otomotiv|yedek|rotil/.test(n))return "rotil"; if(/baglanti|lanti|elemanlari|civata/.test(n))return "civata"; if(/kapi|aksesuar|rozet/.test(n))return "rozet"; if(/tedari|satici/.test(n))return "*"; return S.div||(window.__DIV||"rotil")}
  function impAddGroup(name,recs){
    var kinds={}; recs.forEach(function(r){var k=kindOf(r.kind); if(k)kinds[k]=(kinds[k]||0)+1});
    var kd=Object.keys(kinds).sort(function(a,b){return kinds[b]-kinds[a]})[0]||(/tedarik/.test(fold(name))?"tedarikci":"musteri");
    var dv=guessDiv(name); if(dv==="*"&&kd==="musteri")dv=window.__DIV||"rotil"; if(kd==="tedarikci"&&/tedari/.test(fold(name)))dv="*";
    S.imp.groups.push({id:uid(),name:name,recs:recs,kind:kd,div:dv});
  }
  function impPlan(){
    var ex={}; all().forEach(function(f){Object.keys(keysOf(f)).forEach(function(k){if(!ex[k])ex[k]=f})});
    var plan={}, order=[];
    (S.imp?S.imp.groups:[]).forEach(function(g){g.recs.forEach(function(r){
      var k=nkey(r.name); if(!k)return; var kind=kindOf(r.kind)||g.kind, dv=g.div==="*"?"":g.div;
      var p=plan[k]; if(!p){p=plan[k]={key:k,rec:r,kinds:{},divs:{},files:{},ex:ex[k]||null,dup:0}; order.push(k)} else p.dup++;
      p.kinds[kind]=1; if(dv)p.divs[dv]=1; p.files[g.name]=1;
      ["phone","mobile","email","city","district","addr","contact","taxNo","taxOffice"].forEach(function(f){if(r[f]&&!p.rec[f])p.rec[f]=r[f]});
    })});
    return order.map(function(k){var p=plan[k], kd=mergeKind(p.ex?p.ex.kind:"",Object.keys(p.kinds));
      var nd=Object.keys(p.divs), add=p.ex?nd.filter(function(d){return p.ex.divs.indexOf(d)<0}):nd, kch=p.ex&&p.ex.kind!==kd;
      p.kind=kd; p.newDivs=add; p.change=!p.ex||add.length>0||kch; p.kindCh=kch; return p});
  }
  function mergeKind(a,list){var c=a==="musteri"||a==="ikisi", s=a==="tedarikci"||a==="ikisi"; list.forEach(function(k){if(k==="musteri"||k==="ikisi")c=true; if(k==="tedarikci"||k==="ikisi")s=true}); return c&&s?"ikisi":s?"tedarikci":"musteri"}
  function impHtml(){
    var I=S.imp, P=impPlan(), nNew=P.filter(function(p){return !p.ex}).length, nUp=P.filter(function(p){return p.ex&&p.change}).length, nSame=P.filter(function(p){return p.ex&&!p.change}).length, nDup=P.reduce(function(s,p){return s+p.dup},0);
    var h='<div class="fm-card fm-imp"><div class="fm-ch"><button type="button" class="fm-back" data-fact="back" aria-label="Geri">'+ic("back")+'<span class="nocap">Firmalar</span></button>'+
      '<div class="fm-cht"><div><h1 class="nocap">Firma listesi içe aktar</h1><p class="nocap">Excel (.xlsx), CSV ya da yapıştırılan liste. İlk sütun firma adı; “Alıcı/Satıcı” sütunu varsa tür oradan alınır.</p></div></div></div>';
    h+='<section class="fm-box"><div class="fm-drop"><label class="fm-btn">'+ic("up")+'<span class="nocap">Dosya seç</span><input type="file" id="fmfile" accept=".xlsx,.csv,.txt,text/csv" multiple hidden></label><span class="nocap">Birden çok dosya seçebilirsin. Telefon, e-posta, il, ilçe, adres, yetkili, vergi no sütunları varsa onlar da alınır.</span></div>'+
      '<details class="fm-paste"><summary class="nocap">Ya da listeyi yapıştır</summary><textarea class="fm-in nocap" id="fmpaste" rows="5" placeholder="Her satıra bir firma. İstersen sekme ya da ; ile tür ekle: ABC Otomotiv;Alıcı"></textarea><button type="button" class="fm-btn ghost" data-fact="paste"><span class="nocap">Listeye ekle</span></button></details>'+
      (I.err?'<div class="fm-msg bad nocap">'+esc(I.err)+'</div>':'')+'</section>';
    if(I.groups.length){
      h+='<section class="fm-box"><h3 class="nocap">Dosyalar</h3>'+I.groups.map(function(g){
        return '<div class="fm-ig"><div class="fm-igt"><b class="nocap">'+esc(g.name)+'</b><small class="nocap">'+g.recs.length+' satır</small></div>'+
        '<label class="fm-f"><span class="nocap">Tür</span><select class="fm-in" data-fig="'+g.id+':kind"><option value="musteri"'+(g.kind==="musteri"?' selected':'')+'>Müşteri (Alıcı)</option><option value="tedarikci"'+(g.kind==="tedarikci"?' selected':'')+'>Tedarikçi (Satıcı)</option><option value="ikisi"'+(g.kind==="ikisi"?' selected':'')+'>İkisi</option></select></label>'+
        '<label class="fm-f"><span class="nocap">Bölüm</span><select class="fm-in" data-fig="'+g.id+':div"><option value="*"'+(g.div==="*"?' selected':'')+'>Tüm bölümler</option>'+DIVS().map(function(d){return '<option value="'+d.id+'"'+(g.div===d.id?' selected':'')+'>'+esc(d.name)+'</option>'}).join("")+'</select></label>'+
        '<button type="button" class="fm-x" data-figdel="'+g.id+'" aria-label="Çıkar">'+ic("x")+'</button></div>'}).join("")+'</section>';
      h+='<section class="fm-box"><h3 class="nocap">Önizleme</h3><div class="fm-ist">'+
        '<div><b>'+P.length+'</b><span class="nocap">farklı firma</span></div><div class="ok"><b>'+nNew+'</b><span class="nocap">yeni eklenecek</span></div><div class="up"><b>'+nUp+'</b><span class="nocap">mevcut kayıtla birleşecek</span></div><div><b>'+nSame+'</b><span class="nocap">zaten var, değişiklik yok</span></div>'+(nDup?'<div><b>'+nDup+'</b><span class="nocap">listede tekrar eden satır</span></div>':'')+'</div>'+
        '<div class="fm-il">'+P.map(function(p){
          var st=!p.ex?'<em class="ok">Yeni</em>':p.change?'<em class="up">Birleşecek'+(p.newDivs.length?' +'+esc(p.newDivs.map(divName).join(", ")):'')+(p.kindCh?' · '+KIND[p.kind]:'')+'</em>':'<em>Var</em>';
          return '<div class="fm-ir"><span class="fm-irn nocap"><b>'+esc(p.ex?(p.ex.short||p.ex.name):shortOf(p.rec.name))+'</b><small>'+esc(p.rec.name)+(p.ex&&fold(p.ex.name)!==fold(p.rec.name)?' → '+esc(p.ex.name):'')+'</small></span><span class="fm-bd"><span class="fm-kb k-'+p.kind+'">'+KIND[p.kind]+'</span>'+Object.keys(p.divs).map(function(d){return '<span class="fm-db d-'+d+'">'+esc(divName(d))+'</span>'}).join("")+'</span>'+st+'</div>'}).join("")+'</div>'+
        '<div class="fm-save"><span class="fm-sm nocap" id="fmism">'+esc(I.msg||"")+'</span><button type="button" class="fm-btn ghost" data-fact="impclr"><span class="nocap">Temizle</span></button><button type="button" class="fm-btn" data-fact="impgo"'+(nNew+nUp?'':' disabled')+'><span class="nocap">'+(nNew+nUp?(nNew+nUp)+' firmayı aktar':'Aktarılacak değişiklik yok')+'</span></button></div></section>';
    }
    return h+'</div>';
  }
  function impFiles(files){
    var L=[].slice.call(files||[]); S.imp.err="";
    return L.reduce(function(pr,f){return pr.then(function(){
      var isX=/\.xlsx$/i.test(f.name);
      return (isX?f.arrayBuffer().then(xlsxRows):f.text().then(csvRows)).then(function(rows){var r=toRecs(rows); if(!r.length)throw new Error("boş"); impAddGroup(f.name.replace(/\.[^.]+$/,"").replace(/^[0-9a-f]{6,}-/i,"").replace(/_/g," "),r)}).catch(function(e){S.imp.err=(S.imp.err?S.imp.err+" · ":"")+f.name+": okunamadı ("+(e&&e.message||e)+")"});
    })},Promise.resolve()).then(paint);
  }
  function impGo(){
    var P=impPlan().filter(function(p){return p.change}), n=0, fails=0; if(!P.length)return;
    var btn=document.querySelector('[data-fact="impgo"]'); if(btn)btn.disabled=true;
    var jobs=P.map(function(p){
      var f;
      if(p.ex){f=norm(Object.assign({},p.ex),p.ex._col); f._col=p.ex._col; f.kind=p.kind; p.newDivs.forEach(function(d){if(f.divs.indexOf(d)<0)f.divs.push(d)}); fill(f,p.rec)}
      else{f=norm({name:p.rec.name,kind:p.kind,divs:Object.keys(p.divs),src:"ice-aktar"},colFor(p.kind)); f._col=null; f.id=null; fill(f,p.rec)}
      return saveFirm(f).then(function(){n++},function(){fails++});
    });
    S.imp.msg="Yazılıyor…"; var sm=$("fmism"); if(sm)sm.textContent=S.imp.msg;
    Promise.all(jobs).then(function(){S.msg=n+" firma aktarıldı"+(fails?", "+fails+" kayıt yazılamadı":"")+"."; S.imp=null; S.view="list"; paint()});
  }
  function fill(f,r){
    if((r.contact||r.phone||r.mobile||r.email)&&!f.contacts.length)f.contacts.push({id:uid(),name:r.contact||"",role:"",phone:r.phone||"",mobile:r.mobile||"",email:r.email||"",note:"",main:true});
    if((r.addr||r.city||r.district)&&!f.addrs.length)f.addrs.push({id:uid(),label:"Merkez",addr:r.addr||"",district:r.district||"",city:r.city||"",zip:"",lat:"",lng:""});
    if(r.taxNo&&!f.taxNo)f.taxNo=r.taxNo; if(r.taxOffice&&!f.taxOffice)f.taxOffice=r.taxOffice;
  }

  /* ---------- çizim ---------- */
  function paint(){
    var W=$("firms"); if(!W||W.hidden)return;
    var y=window.scrollY;
    W.classList.toggle("fm-yeni",R.getAttribute("data-yeni")==="b");
    W.innerHTML='<div class="fm">'+(S.view==="card"?cardHtml():S.view==="imp"?impHtml():listHtml())+'</div>';
    if(S.view==="list"){var q=$("fmq"); if(q&&S._qf){q.focus(); try{q.setSelectionRange(q.value.length,q.value.length)}catch(e){}} window.scrollTo(0,S._keepY?y:window.scrollY); S._keepY=0}
  }
  function go(view,id){S.view=view; S.cur=id||null; S.edit=null; paint(); window.scrollTo(0,0)}
  window.openFirms=function(opt){
    var W=$("firms"); if(!W)return; injectCss(); W.hidden=false; S.open=true; window.scrollTo(0,0);
    if(!watch())setTimeout(function(){if(watch())paint()},800);
    if(opt&&opt.id){S.view="card"; S.cur=opt.id; S.edit=null} else if(opt&&opt.view)S.view=opt.view; else if(S.view!=="card")S.view="list";
    paint();
  };

  /* ---------- olaylar ---------- */
  document.addEventListener("input",function(e){
    var t=e.target; if(!t.closest||!t.closest("#firms"))return;
    if(t.id==="fmq"){S.q=t.value; S._qf=1; S._keepY=1; paint(); S._qf=0; return}
    if(t.dataset.fmaplink!=null){var g=parseMapLink(t.value), i=+t.dataset.fmaplink; if(g){readEdit(); S.edit.addrs[i].lat=g.lat; S.edit.addrs[i].lng=g.lng; paint(); var h=$("fmgeo"+i); if(h)h.textContent="Konum alındı ✓ "+g.lat+", "+g.lng}}
  });
  document.addEventListener("change",function(e){
    var t=e.target; if(!t.closest||!t.closest("#firms"))return;
    if(t.dataset.fsel){S[t.dataset.fsel]=t.value; S._keepY=1; paint(); return}
    if(t.id==="fmfile"){impFiles(t.files); return}
    if(t.dataset.fig){var p=t.dataset.fig.split(":"), g=S.imp.groups.filter(function(x){return x.id===p[0]})[0]; if(g)g[p[1]]=t.value; paint(); return}
    if(t.dataset.fcmain!=null&&S.edit){readEdit(); S.edit.contacts.forEach(function(c,i){c.main=i===+t.dataset.fcmain})}
  });
  document.addEventListener("keydown",function(e){var t=e.target; if(e.key==="Enter"&&t.classList&&t.classList.contains("fm-row")){t.click()}});
  document.addEventListener("click",function(e){
    var t=e.target; if(!t.closest)return; var W=t.closest("#firms");
    // sipariş kartındaki müşteri adından firma kartına (Firmalar açıkken değil)
    if(!W){var oc=t.closest(".fm-olink"); if(oc){e.preventDefault(); e.stopPropagation(); openByName(oc.dataset.cust)} return}
    if(t.closest("[data-stop]"))return;
    var a=t.closest("[data-fact]"), x;
    if(a){var k=a.dataset.fact, f;
      if(k==="new"){S.view="card"; S.edit=norm({name:"",kind:S.tab==="tedarikci"?"tedarikci":"musteri",divs:S.div?[S.div]:(S.tab==="tedarikci"?[]:[window.__DIV||"rotil"]),contacts:[{id:uid(),name:"",role:"",phone:"",mobile:"",email:"",note:"",main:true}],addrs:[{id:uid(),label:"Merkez",addr:"",district:"",city:"",zip:"",lat:"",lng:""}]},"");S.edit._col=null; S.edit.id=null; S.edit.short=""; paint(); window.scrollTo(0,0); return}
      if(k==="imp"){S.imp=S.imp||{groups:[],err:"",msg:""}; go("imp"); return}
      if(k==="back"){go("list"); return}
      if(k==="unm"){S.unmOpen=true; paint(); return} if(k==="unmx"){S.unmOpen=false; paint(); return}
      if(k==="edit"){f=byId(S.cur); if(f){S.edit=JSON.parse(JSON.stringify(f)); S.edit._col=f._col; paint(); window.scrollTo(0,0)} return}
      if(k==="cancel"){var wasNew=S.edit&&!S.edit.id; S.edit=null; if(wasNew||!S.cur)S.view="list"; paint(); window.scrollTo(0,0); return}
      if(k==="addc"){readEdit(); S.edit.contacts.push({id:uid(),name:"",role:"",phone:"",mobile:"",email:"",note:"",main:!S.edit.contacts.length}); paint(); return}
      if(k==="adda"){readEdit(); S.edit.addrs.push({id:uid(),label:"",addr:"",district:"",city:"",zip:"",lat:"",lng:""}); paint(); return}
      if(k==="save"){f=readEdit(); if(!String(f.name||"").trim()){$("fmsm").textContent="Ünvan gerekli."; return}
        f.contacts=f.contacts.filter(function(c){return c.name||c.phone||c.mobile||c.email}); f.addrs=f.addrs.filter(function(a){return a.addr||a.city||a.district||a.lat});
        if(f.contacts.length&&!f.contacts.some(function(c){return c.main}))f.contacts[0].main=true;
        var k2=nkey(f.name), dup=all().filter(function(x){return x.id!==f.id&&nkey(x.name)===k2})[0];
        if(dup&&!f._dupOk){f._dupOk=1; $("fmsm").textContent="“"+dup.name+"” adında benzer bir firma zaten var. Yine de kaydetmek için tekrar Kaydet’e bas."; return}
        delete f._dupOk; if(!f.short)f.short=shortOf(f.name);
        saveFirm(f).catch(function(){S.msg="Kaydedilemedi, bağlantıyı kontrol et."}); S.cur=f.id; S.edit=null; S.view="card"; paint(); window.scrollTo(0,0); return}
      if(k==="del"){f=S.edit; if(!a.dataset.arm){a.dataset.arm=1; a.textContent="Emin misin? Tekrar bas"; return} delFirm(f); S.edit=null; go("list"); return}
      if(k==="nxsave"||k==="nxdone"){f=byId(S.cur); if(!f)return; var nd=$("fmnxd").value, nt=$("fmnxt").value.trim();
        if(k==="nxdone"&&f.next){f.log.push({id:uid(),t:"not",d:iso(),who:me(),text:"Yapıldı: "+(f.next.text||"hatırlatma"),ts:Date.now()}); f.next=null} else f.next=nd?{d:nd,text:nt}:null;
        saveFirm(f); paint(); return}
      if(k==="logadd"){f=byId(S.cur); var tx=$("fmlgx").value.trim(); if(!f||!tx)return; f.log.push({id:uid(),t:S.logT,d:$("fmlgd").value||iso(),who:me(),text:tx,ts:Date.now()}); saveFirm(f); paint(); return}
      if(k==="paste"){var rows=csvRows($("fmpaste").value), r=toRecs(rows.length&&rows[0].length===1?rows.map(function(x){return [x[0],""]}):rows); if(r.length){impAddGroup("Yapıştırılan liste",r)} paint(); return}
      if(k==="impclr"){S.imp={groups:[],err:"",msg:""}; paint(); return}
      if(k==="impgo"){impGo(); return}
      return;
    }
    if((x=t.closest("[data-flink]"))){linkName(x.dataset.flink); return}
    if((x=t.closest("[data-ftab]"))){S.tab=x.dataset.ftab; paint(); return}
    if((x=t.closest("[data-fdiv]"))){S.div=x.dataset.fdiv; paint(); return}
    if((x=t.closest("[data-fset]"))){var p=x.dataset.fset.split(":"); S[p[0]]=p[1]; paint(); return}
    if((x=t.closest("[data-flt]"))){S.logT=x.dataset.flt; [].forEach.call(W.querySelectorAll("[data-flt]"),function(b){b.setAttribute("aria-pressed",b===x)}); return}
    if((x=t.closest("[data-flogdel]"))){var f2=byId(S.cur); if(!f2)return; if(!x.dataset.arm){x.dataset.arm=1; x.classList.add("arm"); x.title="Silmek için tekrar bas"; return} f2.log=f2.log.filter(function(l){return l.id!==x.dataset.flogdel}); saveFirm(f2); paint(); return}
    if((x=t.closest("[data-fediv]"))&&S.edit){readEdit(); var d=x.dataset.fediv, i=S.edit.divs.indexOf(d); if(i>-1)S.edit.divs.splice(i,1); else S.edit.divs.push(d); x.setAttribute("aria-pressed",i<0); return}
    if((x=t.closest("[data-fdel]"))&&S.edit){readEdit(); var q=x.dataset.fdel.split(":"); (q[0]==="c"?S.edit.contacts:S.edit.addrs).splice(+q[1],1); paint(); return}
    if((x=t.closest("[data-fgeo]"))&&S.edit){var gi=+x.dataset.fgeo, hn=$("fmgeo"+gi); if(!navigator.geolocation){if(hn)hn.textContent="Bu cihaz konum vermiyor."; return} if(hn)hn.textContent="Konum alınıyor…";
      navigator.geolocation.getCurrentPosition(function(pos){readEdit(); S.edit.addrs[gi].lat=pos.coords.latitude.toFixed(6); S.edit.addrs[gi].lng=pos.coords.longitude.toFixed(6); paint(); var h2=$("fmgeo"+gi); if(h2)h2.textContent="Konum alındı ✓"},function(){var h3=$("fmgeo"+gi); if(h3)h3.textContent="Konum alınamadı (izin verilmedi)."},{enableHighAccuracy:true,timeout:15000}); return}
    if((x=t.closest("[data-figdel]"))){S.imp.groups=S.imp.groups.filter(function(g){return g.id!==x.dataset.figdel}); paint(); return}
    if((x=t.closest("[data-fopen]"))){S.unmOpen=false; go("card",x.dataset.fopen); return}
  });
  /* "Firmaya bağla": siparişteki müşteri adını mevcut firmaya "diğer ad" olarak ekler ya da yeni firma açar */
  function linkName(name){
    var A=all().filter(isCust).sort(function(a,b){return String(a.short).localeCompare(String(b.short),"tr")});
    var ov=document.createElement("div"); ov.className="fm-ov"; ov.innerHTML='<div class="fm-dlg" role="dialog" aria-modal="true"><h3 class="nocap">“'+esc(name)+'” adını bağla</h3><p class="nocap">Bu ad siparişlerde geçiyor. Hangi firmaya ait?</p>'+
      '<input class="fm-in nocap" id="fmlq" placeholder="Firma ara…" autocomplete="off"><div class="fm-dl" id="fmll"></div><div class="fm-save"><button type="button" class="fm-btn ghost" data-d="x"><span class="nocap">Vazgeç</span></button><button type="button" class="fm-btn" data-d="new"><span class="nocap">Bu adla yeni müşteri aç</span></button></div></div>';
    document.body.appendChild(ov);
    function list(){var q=fold($("fmlq").value), k=nkey(name).split(" ")[0]||""; var L=A.filter(function(f){var h=fold(f.name+" "+f.short); return q?h.indexOf(q)>-1:(k&&h.indexOf(k)>-1)}); if(!q&&!L.length)L=A;
      $("fmll").innerHTML=L.slice(0,60).map(function(f){return '<button type="button" data-d="f:'+esc(f.id)+'">'+av(f,"sm")+'<span class="nocap"><b>'+esc(f.short)+'</b><small>'+esc(f.name)+'</small></span></button>'}).join("")||'<div class="fm-se nocap">Firma bulunamadı.</div>'}
    list(); $("fmlq").addEventListener("input",list);
    ov.addEventListener("click",function(e){var b=e.target.closest("[data-d]"); if(e.target===ov)return ov.remove(); if(!b)return; var d=b.dataset.d;
      if(d==="x"){ov.remove(); return}
      if(d==="new"){ov.remove(); S.view="card"; S.edit=norm({name:name,kind:"musteri",divs:[],contacts:[],addrs:[]},""); S.edit._col=null; S.edit.id=null;
        orders().forEach(function(o){if(nkey(o.cust)===nkey(name)&&S.edit.divs.indexOf(o._div)<0)S.edit.divs.push(o._div)}); paint(); window.scrollTo(0,0); return}
      var f=byId(d.slice(2)); if(!f)return; f.aliases=(f.aliases||[]).concat([name]); saveFirm(f); ov.remove(); S.msg="“"+name+"” → "+f.short+" firmasına bağlandı."; paint()});
  }
  function openByName(name){
    var id=firmOfCust(name); var nb=document.querySelector('#sidenav [data-nav="firms"],[data-nav="firms"]');
    S.view=id?"card":"list"; S.cur=id; S.edit=null; if(!id){S.q=name; S.tab="musteri"}
    if(nb)nb.click(); else window.openFirms(id?{id:id}:null);
  }

  /* ---------- sipariş ekranı entegrasyonu: müşteri alanına firma önerileri + müşteri adından firma kartına ---------- */
  document.addEventListener("focusin",function(e){
    var t=e.target; if(!t||t.id!=="ocust")return; if(!watch())return; var dl=$("dlc"); if(!dl)return;
    var have={}; [].forEach.call(dl.options,function(o){have[fold(o.value)]=1});
    all().filter(function(f){return isCust(f)&&f.active}).forEach(function(f){var n=f.short||f.name; if(!have[fold(n)]){have[fold(n)]=1; var o=document.createElement("option"); o.value=n; o.label=f.name; dl.appendChild(o)}});
  });
  /* sipariş detayındaki/kartındaki müşteri adına "Firma kartı" bağlantısı (sadece eşleşen firma varsa) */
  var olT=0;
  function decorate(){
    olT=0; var ow=$("ords"); if(!ow||ow.hidden||!all().length)return;
    [].forEach.call(ow.querySelectorAll(".ocust"),function(el){
      if(el.querySelector(".fm-olink")||el.id==="ocustf")return; var txt=(el.firstChild&&el.firstChild.nodeType===3)?el.firstChild.nodeValue:""; var nm=String(txt).split(" · ")[0].trim(); if(!nm||nm==="Müşteri yok")return;
      if(!firmOfCust(nm))return;
      var a=document.createElement("button"); a.type="button"; a.className="fm-olink nocap"; a.dataset.cust=nm; a.title="Firma kartını aç"; a.setAttribute("aria-label",nm+" firma kartı"); a.innerHTML=ic("web").replace("currentColor","currentColor"); el.insertBefore(a,el.firstChild.nextSibling);
    });
  }
  try{new MutationObserver(function(){if(!olT)olT=setTimeout(decorate,120)}).observe(document.body,{childList:true,subtree:true})}catch(e){}
  // firmalar kaydı yüklensin diye arka planda bir kez dinlemeye başla (sipariş eşleştirmesi için)
  var wt=setInterval(function(){if(watch())clearInterval(wt)},1500); setTimeout(function(){clearInterval(wt)},60000);

  /* ---------- stil ---------- */
  function injectCss(){
    if($("fmcss"))return; var s=document.createElement("style"); s.id="fmcss";
    var P='#firms';
    s.textContent=[
    'html:root:root:root:root '+P+'{display:block!important;max-width:1500px!important;width:100%!important;margin-left:auto;margin-right:auto}','html:root:root:root:root '+P+'[hidden]{display:none!important}',
    P+'{--fc:var(--surface,#fff);--fl:var(--line,#e5e2dc);--fi:var(--ink,#1d1c1a);--fm:var(--ink2,#6f6a62);--fs:var(--soft,#f3f1ed);--fa:var(--accent,#2f5fd8);--fr:var(--bad,#d6452c);--fg:#2e7a47;--fo:#c46a12}',
    'html[data-yeni="b"] '+P+'{--fc:#fbfaf8;--fl:#e2ded8;--fi:#1d1c1a;--fm:#7d786f;--fs:#f3f1ed;--fa:#2f5fd8;--fr:#d6452c}',
    P+' .fm{color:var(--fi);font-family:inherit;padding-bottom:40px}',P+' .fm *{box-sizing:border-box}',
    P+' .fm svg{width:18px;height:18px;flex:none}',
    P+' .fm-head{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin:6px 0 16px}',P+' .fm-ht{margin-right:auto}',
    P+' .fm-head h1{margin:0;font-size:30px;line-height:1.1;font-weight:600;letter-spacing:-.02em;text-align:left}',P+' .fm-head p{margin:6px 0 0;color:var(--fm);font-size:14px}',
    P+' .fm-hb{display:flex;gap:8px}',
    P+' .fm-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--fa);color:#fff;font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-transform:none;white-space:nowrap;width:auto;min-height:0;margin:0}',
    P+' .fm-btn.ghost{background:var(--fc);color:var(--fi);border:1px solid var(--fl)}',P+' .fm-btn[disabled]{opacity:.5;cursor:default}',
    P+' .fm-mini{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:10px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);font:inherit;font-size:13px;font-weight:500;cursor:pointer;text-decoration:none;white-space:nowrap;text-transform:none;width:auto;min-height:0;margin:0}',
    P+' .fm-mini svg{width:15px;height:15px}',P+' .fm-mini.bad{color:var(--fr);border-color:color-mix(in srgb,var(--fr) 35%,var(--fl))}',
    P+' .fm-msg{padding:10px 14px;border-radius:12px;background:color-mix(in srgb,var(--fg) 12%,var(--fc));color:var(--fg);margin:0 0 12px;font-size:14px}',P+' .fm-msg.bad{background:color-mix(in srgb,var(--fr) 10%,var(--fc));color:var(--fr)}',
    /* özet */
    P+' .fm-sum{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:16px;align-items:start}',
    P+' .fm-sc{background:var(--fc);border:1px solid var(--fl);border-radius:18px;padding:14px;min-width:0}',
    P+' .fm-sc h3{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;margin:0 0 8px;font-size:15px;font-weight:600}',P+' .fm-sc h3 svg{align-self:center;width:16px;height:16px;color:var(--fo)}',
    P+' .fm-sc h3 small{font-size:12px;color:var(--fm);font-weight:400}',P+' .fm-sc h3 b{margin-left:auto;font-size:20px;font-weight:600}',
    P+' .fm-sr{display:flex;align-items:center;gap:8px;width:100%;padding:6px 4px;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;border-radius:10px;min-height:0;margin:0;text-transform:none;box-shadow:none}',P+' .fm-sr:hover{background:var(--fs)}',
    P+' .fm-srt{flex:1;min-width:0}',P+' .fm-srt b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-srt small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-sr em{font-style:normal;font-size:12px;color:var(--fm);white-space:nowrap}',P+' .fm-sr em.bad{color:var(--fr);font-weight:600}',P+' .fm-sr em.warn{color:var(--fo);font-weight:600}',
    P+' .fm-se{font-size:13px;color:var(--fm);padding:6px 2px}',P+' .fm-more{border:0;background:none;color:var(--fa);font:inherit;font-size:13px;cursor:pointer;padding:6px 2px;min-height:0;width:auto;margin:0;box-shadow:none}',
    P+' .fm-um{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--fl)}',P+' .fm-um:first-of-type{border-top:0}',P+' .fm-um span{flex:1;min-width:0}',P+' .fm-um b{display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-um small{font-size:12px;color:var(--fm)}',
    P+' .fm-unm{background:var(--fc);border:1px solid var(--fl);border-radius:18px;padding:14px;margin-bottom:16px}',P+' .fm-unm h3{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px;font-size:15px;font-weight:600}',
    /* gezinme */
    P+' .fm-nav{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
    P+' .fm-seg{display:inline-flex;gap:3px;padding:4px;border-radius:14px;background:color-mix(in srgb,var(--fi) 9%,var(--fs))}',
    P+' .fm-seg button{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 14px;border-radius:10px;border:0;background:transparent;color:var(--fi);font:inherit;font-size:14px;font-weight:600;cursor:pointer;min-height:0;width:auto;margin:0;box-shadow:none;text-transform:none}',
    P+' .fm-seg button[aria-pressed=true]{background:var(--fi);color:var(--fc)}',P+' .fm-seg em{font-style:normal;font-size:12px;opacity:.65;font-weight:500}',
    P+' .fm-chips{display:flex;gap:6px;flex-wrap:wrap}',
    P+' .fm-chips button{height:36px;padding:0 14px;border-radius:99px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);font:inherit;font-size:13.5px;font-weight:500;cursor:pointer;min-height:0;width:auto;margin:0;box-shadow:none;text-transform:none}',
    P+' .fm-chips button[aria-pressed=true]{background:var(--fi);color:var(--fc);border-color:var(--fi)}',
    P+' .fm-bar{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px}',
    P+' .fm-in{height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);font:inherit;font-size:14px;width:100%;min-width:0;margin:0;box-shadow:none}',
    P+' textarea.fm-in{height:auto;padding:10px 12px;resize:vertical}',P+' .fm-in:focus{outline:0;border-color:var(--fa);box-shadow:0 0 0 3px color-mix(in srgb,var(--fa) 18%,transparent)}',
    P+' .fm-bar .fm-q{flex:1 1 260px;width:auto}',P+' .fm-bar select{flex:0 1 auto;width:auto;min-width:140px}',
    P+' .fm-cnt{font-size:13px;color:var(--fm);margin:6px 2px 8px}',
    /* liste */
    P+' .fm-list{background:var(--fc);border:1px solid var(--fl);border-radius:18px;overflow:hidden}',
    P+' .fm-lh,'+P+' .fm-row{display:grid;grid-template-columns:44px minmax(200px,2fr) minmax(110px,.9fr) minmax(140px,1.1fr) minmax(120px,.9fr) 110px 172px;gap:12px;align-items:center}',
    P+' .fm-lh{padding:10px 16px;background:var(--fs);font-size:12.5px;color:var(--fm)}',P+' .fm-lh .r,'+P+' .fm-tt{text-align:right}',
    P+' .fm-row{padding:12px 16px;border-top:1px solid var(--fl);cursor:pointer}',P+' .fm-row:hover{background:var(--fs)}',P+' .fm-row:focus-visible{outline:2px solid var(--fa);outline-offset:-2px}',
    P+' .fm-nm,'+P+' .fm-ct,'+P+' .fm-ls,'+P+' .fm-loc{min-width:0}',
    P+' .fm-nm>b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-nm>small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-ct b,'+P+' .fm-ls b{display:block;font-size:13.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-ct small,'+P+' .fm-ls small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-loc{font-size:13.5px}',P+' .fm-row i{color:var(--fm);font-style:normal}',P+' .fm-tt{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums}',
    P+' .fm-bd{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}',
    P+' .fm-kb,'+P+' .fm-db,'+P+' .fm-tg{font-size:11px;font-weight:600;padding:2px 8px;border-radius:99px;background:var(--fs);color:var(--fm);white-space:nowrap}',
    P+' .fm-kb.k-musteri{background:#e7eefc;color:#2f5fd8}',P+' .fm-kb.k-tedarikci{background:#fdf0e2;color:#b8661a}',P+' .fm-kb.k-ikisi{background:#efe7fb;color:#7a45c2}',
    P+' .fm-db.d-rotil{background:#e6f3ea;color:#2e7a47}',P+' .fm-db.d-civata{background:#e7f1f6;color:#2b6a8a}',P+' .fm-db.d-rozet{background:#fbe9ee;color:#b0305a}',P+' .fm-db.pas{background:#eee;color:#888}',
    P+' .fm-tg{background:transparent;border:1px solid var(--fl)}',
    P+' .fm-av{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:14px;background:color-mix(in srgb,var(--av) 14%,var(--fc));color:var(--av);font-weight:700;font-size:15px;flex:none;letter-spacing:.02em}',
    P+' .fm-av.sm,'+'.fm-dlg .fm-av.sm{width:30px;height:30px;border-radius:9px;font-size:11.5px}',P+' .fm-av.lg{width:64px;height:64px;border-radius:20px;font-size:22px}',
    P+' .fm-qas{display:flex;gap:6px;justify-content:flex-end}',
    P+' .fm-qa{display:inline-flex;align-items:center;justify-content:center;gap:6px;width:36px;height:36px;border-radius:10px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);text-decoration:none;font-size:13px;font-weight:500}',
    P+' .fm-qa:hover{border-color:var(--fa);color:var(--fa)}',P+' .fm-qa svg{width:17px;height:17px}',P+' .fm-qa.off{opacity:.25}',P+' .fm-qa-wa{color:#1f9d55}',
    P+' .fm-empty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:40px 16px;text-align:center;background:var(--fc);border:1px dashed var(--fl);border-radius:18px}',P+' .fm-empty span{color:var(--fm);font-size:14px}',
    /* kart */
    P+' .fm-ch{background:var(--fc);border:1px solid var(--fl);border-radius:20px;padding:14px 18px;margin:6px 0 14px}',
    P+' .fm-back{display:inline-flex;align-items:center;gap:4px;border:0;background:none;color:var(--fm);font:inherit;font-size:14px;cursor:pointer;padding:4px 0;min-height:0;width:auto;margin:0 0 8px;box-shadow:none;text-transform:none}',
    P+' .fm-cht{display:flex;align-items:center;gap:14px}',P+' .fm-cht>div{flex:1;min-width:0}',
    P+' .fm-cht h1{margin:0;font-size:26px;font-weight:600;letter-spacing:-.01em;line-height:1.15;text-align:left}',P+' .fm-cht p{margin:2px 0 0;color:var(--fm);font-size:13.5px}',
    P+' .fm-qbig{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',P+' .fm-qbig .fm-qa{width:auto;padding:0 14px;height:40px}',
    P+' .fm-cg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;align-items:start}',P+' .fm-col{display:flex;flex-direction:column;gap:14px;min-width:0}',
    P+' .fm-box{background:var(--fc);border:1px solid var(--fl);border-radius:18px;padding:14px 16px;min-width:0}',
    P+' .fm-box h3{margin:0 0 10px;font-size:15.5px;font-weight:600;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}',P+' .fm-box h3 small{font-size:12.5px;color:var(--fm);font-weight:400}',
    P+' .fm-kv{display:flex;gap:12px;padding:7px 0;border-top:1px solid var(--fl);font-size:14px}',P+' .fm-kv:first-of-type{border-top:0}',P+' .fm-kv span{width:150px;flex:none;color:var(--fm)}',P+' .fm-kv b{font-weight:500;min-width:0;overflow-wrap:anywhere}',P+' .fm-kv a{color:var(--fa)}',
    P+' .fm-note{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--fs);font-size:14px}',
    P+' .fm-pc,'+P+' .fm-ad{display:flex;gap:10px;align-items:center;padding:9px 0;border-top:1px solid var(--fl)}',P+' .fm-pc:first-of-type,'+P+' .fm-ad:first-of-type{border-top:0}',
    P+' .fm-pct,'+P+' .fm-adt{flex:1;min-width:0}',P+' .fm-pct b,'+P+' .fm-adt b{display:block;font-size:14px;font-weight:600}',P+' .fm-pct em{white-space:nowrap;font-style:normal;font-size:11px;font-weight:600;color:var(--fg);background:color-mix(in srgb,var(--fg) 12%,var(--fc));padding:1px 7px;border-radius:99px;margin-left:4px}',
    P+' .fm-pct small,'+P+' .fm-adt small{display:block;font-size:12.5px;color:var(--fm)}',P+' .fm-adt span{display:block;font-size:13.5px}',
    P+' .fm-pca,'+P+' .fm-ada{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}',
    P+' .fm-nx{display:grid;grid-template-columns:160px 1fr auto auto;gap:8px}',P+' .fm-nx.bad input[type=date]{border-color:var(--fr);color:var(--fr)}',P+' .fm-nx.warn input[type=date]{border-color:var(--fo)}',
    P+' .fm-lgf{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}',P+' .fm-lgt{display:flex;gap:4px;flex-wrap:wrap}',
    P+' .fm-lgt button{display:inline-flex;gap:5px;align-items:center;height:32px;padding:0 10px;border-radius:99px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);font:inherit;font-size:12.5px;cursor:pointer;min-height:0;width:auto;margin:0;box-shadow:none;text-transform:none}',
    P+' .fm-lgt button[aria-pressed=true]{background:var(--fi);color:var(--fc);border-color:var(--fi)}',
    P+' .fm-lgr{display:flex;gap:8px}',P+' .fm-lgr input{flex:1}',
    P+' .fm-tl{list-style:none;margin:0;padding:0}',P+' .fm-tl li{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--fl)}',
    P+' .fm-tl li>i{font-style:normal;width:30px;height:30px;border-radius:10px;background:var(--fs);display:inline-flex;align-items:center;justify-content:center;flex:none;font-size:15px}',P+' .fm-tl li>div{flex:1;min-width:0}',
    P+' .fm-tlh{display:flex;gap:8px;align-items:center;font-size:13px}',P+' .fm-tlh span{color:var(--fm);margin-right:auto}',P+' .fm-tl p{margin:3px 0 0;font-size:14px;overflow-wrap:anywhere}',
    P+' .fm-x{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;border:0;background:none;color:var(--fm);cursor:pointer;padding:0;min-height:0;margin:0;box-shadow:none}',P+' .fm-x:hover,'+P+' .fm-x.arm{color:var(--fr);background:color-mix(in srgb,var(--fr) 10%,transparent)}',P+' .fm-x svg{width:15px;height:15px}',
    P+' .fm-ol{display:flex;flex-direction:column}',P+' .fm-or{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--fl)}',P+' .fm-or:first-child{border-top:0}',
    P+' .fm-orc{flex:1;min-width:0}',P+' .fm-orc b{display:block;font-size:14px;font-weight:600}',P+' .fm-orc small{font-size:12px;color:var(--fm)}',P+' .fm-orq{font-size:13px;color:var(--fm);white-space:nowrap;font-variant-numeric:tabular-nums}',
    P+' .fm-or em,'+P+' .fm-ir em{font-style:normal;font-size:11.5px;font-weight:600;padding:2px 9px;border-radius:99px;background:var(--fs);color:var(--fm);white-space:nowrap}',
    P+' em.ok{background:#e6f3ea!important;color:#2e7a47!important}',P+' em.op{background:#fdf0e2!important;color:#b8661a!important}',P+' em.up{background:#e7eefc!important;color:#2f5fd8!important}',
    /* düzenleme */
    P+' .fm-fg{display:grid;grid-template-columns:1fr 1fr;gap:10px}',P+' .fm-f{display:flex;flex-direction:column;gap:4px;min-width:0;margin:0}',P+' .fm-f>span{font-size:12.5px;color:var(--fm)}',P+' .fm-f small{font-size:12px;color:var(--fm)}',P+' .fm-f.w2,'+P+' .fm-ck.w2{grid-column:1/-1}',
    P+' .fm-ck{display:flex;align-items:center;gap:8px;font-size:14px;margin:0}',P+' .fm-ck input{width:18px;height:18px;margin:0}',
    P+' .fm-sub{padding:12px;border:1px solid var(--fl);border-radius:14px;margin-bottom:10px;background:color-mix(in srgb,var(--fs) 50%,var(--fc))}',
    P+' .fm-subb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px}',P+' .fm-subb .bad{margin-left:auto}',P+' .fm-hint{display:block;margin-top:6px;font-size:12px;color:var(--fm)}',
    P+' .fm-save{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}',P+' .fm-sm{margin-right:auto;font-size:13px;color:var(--fr)}',P+' .fm-save .fm-mini.bad{margin-right:auto}',
    P+' .fm-edit .fm-save{position:sticky;bottom:0;background:color-mix(in srgb,var(--fc) 92%,transparent);backdrop-filter:blur(6px);padding:10px 12px;border:1px solid var(--fl);border-radius:16px;z-index:5}',
    /* içe aktarma */
    P+' .fm-drop{display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:14px;border:1.5px dashed var(--fl);border-radius:14px}',P+' .fm-drop>span{font-size:13px;color:var(--fm);flex:1;min-width:200px}',
    P+' .fm-paste{margin-top:10px}',P+' .fm-paste summary{cursor:pointer;font-size:14px;color:var(--fa)}',P+' .fm-paste textarea{margin:8px 0}',
    P+' .fm-ig{display:grid;grid-template-columns:1fr 200px 200px 32px;gap:10px;align-items:end;padding:10px 0;border-top:1px solid var(--fl)}',P+' .fm-ig:first-of-type{border-top:0}',
    P+' .fm-igt b{display:block;font-size:14px;font-weight:600;overflow-wrap:anywhere}',P+' .fm-igt small{font-size:12.5px;color:var(--fm)}',
    P+' .fm-ist{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px}',P+' .fm-ist>div{padding:10px 14px;border-radius:14px;background:var(--fs);min-width:120px}',P+' .fm-ist b{display:block;font-size:22px;font-weight:600}',P+' .fm-ist span{font-size:12.5px;color:var(--fm)}',
    P+' .fm-ist .ok{background:#e6f3ea}',P+' .fm-ist .up{background:#e7eefc}',
    P+' .fm-il{max-height:520px;overflow:auto;border:1px solid var(--fl);border-radius:14px}',P+' .fm-ir{display:flex;gap:10px;align-items:center;padding:8px 12px;border-top:1px solid var(--fl)}',P+' .fm-ir:first-child{border-top:0}',
    P+' .fm-irn{flex:1;min-width:0}',P+' .fm-irn b{display:block;font-size:14px;font-weight:600}',P+' .fm-irn small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-ir .fm-bd{margin:0}',
    /* bağla penceresi */
    '.fm-ov{position:fixed;inset:0;background:rgba(20,18,15,.4);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px}',
    '.fm-dlg{width:min(520px,100%);max-height:86vh;display:flex;flex-direction:column;gap:8px;background:var(--surface,#fff);color:var(--ink,#1d1c1a);border-radius:20px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.25)}',
    '.fm-dlg h3{margin:0;font-size:17px}','.fm-dlg p{margin:0;color:var(--ink2,#6f6a62);font-size:13.5px}',
    '.fm-dlg .fm-in{height:44px;padding:0 12px;border-radius:12px;border:1px solid var(--line,#e2ded8);background:var(--surface,#fff);color:inherit;font:inherit;width:100%}',
    '.fm-dl{overflow:auto;flex:1;min-height:120px;display:flex;flex-direction:column}','.fm-dl button{display:flex;gap:10px;align-items:center;text-align:left;border:0;background:none;padding:8px;border-radius:10px;font:inherit;color:inherit;cursor:pointer;min-height:0;width:100%;margin:0;box-shadow:none;text-transform:none}','.fm-dl button:hover{background:var(--soft,#f3f1ed)}',
    '.fm-dl b{display:block;font-size:14px}','.fm-dl small{display:block;font-size:12px;color:var(--ink2,#6f6a62)}',
    '.fm-av.sm{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:color-mix(in srgb,var(--av) 14%,#fff);color:var(--av);font-weight:700;font-size:11.5px;flex:none}',
    '.fm-dlg .fm-save{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}','.fm-dlg .fm-btn{display:inline-flex;align-items:center;height:42px;padding:0 14px;border-radius:12px;border:0;background:var(--accent,#2f5fd8);color:#fff;font:inherit;font-weight:600;cursor:pointer;width:auto;min-height:0;margin:0}','.fm-dlg .fm-btn.ghost{background:transparent;color:inherit;border:1px solid var(--line,#e2ded8)}',
    /* sipariş kartındaki firma bağlantısı */
    '.fm-olink{display:inline-flex;align-items:center;justify-content:center;vertical-align:-3px;width:22px;height:22px;margin:0 4px;padding:0;border-radius:7px;border:1px solid var(--line,#e2ded8);background:transparent;color:var(--accent,#2f5fd8);cursor:pointer;min-height:0}','.fm-olink svg{width:13px;height:13px}',
    /* tablet */
    '@media (max-width:1180px){'+P+' .fm-sum{grid-template-columns:1fr 1fr}'+P+' .fm-lh,'+P+' .fm-row{grid-template-columns:44px minmax(180px,2fr) minmax(120px,1fr) minmax(110px,.9fr) 100px 150px}'+P+' .fm-lh span:nth-child(3),'+P+' .fm-loc{display:none}'+P+' .fm-qas .fm-qa{width:32px;height:32px}}',
    /* telefon: kart listesi + tam ekran detay */
    '@media (max-width:760px){'+P+' .fm-head h1{font-size:26px}'+P+' .fm-hb{width:100%}'+P+' .fm-hb .fm-btn{flex:1}'+
      P+' .fm-sum{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;gap:10px;margin:0 -12px 14px;padding:0 12px}'+P+' .fm-sc{flex:0 0 82%;scroll-snap-align:start}'+
      P+' .fm-seg{display:flex;width:100%}'+P+' .fm-seg button{flex:1;justify-content:center;padding:0 6px}'+P+' .fm-chips{overflow-x:auto;flex-wrap:nowrap;width:100%}'+P+' .fm-chips button{flex:none}'+
      P+' .fm-bar{display:grid;grid-template-columns:1fr 1fr}'+P+' .fm-bar .fm-q{grid-column:1/-1}'+P+' .fm-bar select{min-width:0;width:100%}'+
      P+' .fm-list{background:none;border:0;border-radius:0;display:flex;flex-direction:column;gap:10px;overflow:visible}'+P+' .fm-lh{display:none}'+
      P+' .fm-row{grid-template-columns:44px 1fr auto;grid-template-areas:"av nm tt" "av ct ct" "qa qa qa";gap:6px 12px;background:var(--fc);border:1px solid var(--fl);border-radius:18px;padding:14px}'+
      P+' .fm-row>.fm-av{grid-area:av;align-self:start}'+P+' .fm-nm{grid-area:nm}'+P+' .fm-tt{grid-area:tt;align-self:start;font-size:13px}'+P+' .fm-loc{display:none}'+
      P+' .fm-ct{grid-area:ct;display:flex;gap:6px;align-items:baseline}'+P+' .fm-ct small{display:inline}'+P+' .fm-ls{display:none}'+
      P+' .fm-qas{grid-area:qa;justify-content:stretch;margin-top:6px}'+P+' .fm-qas .fm-qa{flex:1;height:42px;width:auto}'+P+' .fm-qa.off{display:none}'+
      P+' .fm-cg{grid-template-columns:1fr}'+P+' .fm-ch{border-radius:0;margin:-6px -12px 12px;border-left:0;border-right:0;border-top:0;position:sticky;top:0;z-index:4}'+
      P+' .fm-cht h1{font-size:21px}'+P+' .fm-av.lg{width:52px;height:52px;font-size:18px;border-radius:16px}'+P+' .fm-ed{position:absolute;right:16px;top:12px;height:36px}'+P+' .fm-ch{position:relative}'+
      P+' .fm-qbig{display:grid;grid-template-columns:repeat(auto-fit,minmax(56px,1fr));gap:6px}'+P+' .fm-qbig .fm-qa{flex-direction:column;height:58px;gap:3px;font-size:12px;padding:0 4px}'+
      P+' .fm-kv span{width:118px}'+P+' .fm-nx{grid-template-columns:1fr 1fr}'+P+' .fm-nx #fmnxt{grid-column:1/-1;order:-1}'+P+' .fm-fg{grid-template-columns:1fr 1fr}'+
      P+' .fm-pc,'+P+' .fm-ad{flex-wrap:wrap}'+P+' .fm-ada{width:100%;justify-content:flex-start}'+P+' .fm-ada .fm-mini{flex:1;justify-content:center;height:40px}'+P+' .fm-pca{width:100%;justify-content:flex-start}'+P+' .fm-pca .fm-qa{flex:1;height:42px}'+
      P+' .fm-edit .fm-save{bottom:calc(env(safe-area-inset-bottom,0px) + 92px)}'+P+' .fm-ig{grid-template-columns:1fr 1fr 32px}'+P+' .fm-igt{grid-column:1/-1}'+P+' .fm-ist>div{flex:1 1 40%;min-width:0}'+P+' .fm-ir{flex-wrap:wrap}'+P+' .fm-irn{flex:1 1 100%}'+P+' .fm-sc{min-width:0}}'
    ].join("\n");
    document.head.appendChild(s);
  }
})();
