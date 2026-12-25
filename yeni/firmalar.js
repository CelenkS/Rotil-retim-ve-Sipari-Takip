/* yeni/firmalar.js — Firmalar (CRM) ekranı (#firms). Hem Yeni Sakin (data-yeni="b") hem eski görünümlerde çalışır.
   Veri:
   - Müşteriler  → "firms" koleksiyonu (Rotil yolu = tüm bölümler için ortak).
   - Tedarikçiler → mevcut "suppliers" koleksiyonu (Satın Alma ekranının kullandığı). Eski alanlar (name, contact, phone, email,
     addr, taxNo, cur, term, lead, note) her kayıtta güncel tutulur; CRM alanları aynı belgeye eklenir. Böylece Satın Alma bozulmaz.
   - Hem müşteri hem tedarikçi olan firma ("ikisi") suppliers'ta durur (kind:"ikisi").
   Ortak CRM alanları: short, kind, divs[], taxOffice, web, tags[], active, contacts[], addrs[], disc, cats[], log[], next{d,text}, aliases[].
   Yazımlar set(...,{merge:true}). İçe aktarma: .xlsx (harici kütüphane yok), .csv, .json ya da yapıştırılan metin.
   CRM (satış hunisi) alanları — aynı belgeye eklenir, eski kayıtlar bozulmaz:
     stage   "aday" | "iletisim" | "teklif" | "musteri" | "pasif"  (yoksa: active===false → pasif, değilse musteri)
     rep     temsilci (kullanıcı adı) · seg  firma türü (distribütör, toptancı…) · ver  doğrulama ("tam"|"kismi"|"eksik")
     srcs[]  bilginin kaynakları (link) · born:"aday" adaylıktan açıldı · wonAt  müşteriye dönüştüğü gün
     tasks[] {id,d,text,done,doneAt,who,ts} takip görevleri (next = en yakın açık görev, eski "next" alanı uyumlu kalır)
     quotes[] {id,d,no,amt,cur,st:"bekliyor"|"kabul"|"red",note,who,ts} verilen teklifler (Satış ekranındaki tekliflere ek)
   Müşteri cirosu: tüm bölümlerin "orders" koleksiyonundan, müşteri adı normalleştirilerek (nkey + diğer adlar) eşleşir. */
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
  function me(){try{var n=window.UDY&&window.UDY.user&&window.UDY.user.name; if(n&&String(n).trim())return String(n).trim().split(/\s+/)[0]}catch(x){} try{var e=firebase.auth().currentUser.email||""; return e.split("@")[0]}catch(x){return ""}}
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
  var S={firms:[],sups:[],pos:[],sls:[],ord:{},un:{},tab:"musteri",div:"",q:"",city:"",tag:"",last:"",act:"1",stage:"",rep:"",mode:(function(){try{return localStorage.getItem("fm_mode")||"panel"}catch(e){return "panel"}})(),slp:"60",kMore:{},view:"list",cur:null,edit:null,imp:null,msg:"",open:false,logT:"gorusme",unmOpen:false};
  var KIND={musteri:"Müşteri",tedarikci:"Tedarikçi",ikisi:"Müşteri + tedarikçi"};
  var LOGT={gorusme:["Görüşme","💬"],arama:["Arama","📞"],ziyaret:["Ziyaret","🚗"],eposta:["E-posta","✉️"],toplanti:["Toplantı","🤝"],teklif:["Teklif","📄"],not:["Not","📝"]};
  var LOGX={asama:["Aşama","🏷️"]};
  var STG=[["aday","Aday","#7c4dcc"],["iletisim","İletişime geçildi","#2f5fd8"],["teklif","Teklif verildi","#c46a12"],["musteri","Müşteri","#2e7a47"],["pasif","Pasif","#8b8780"]];
  var STGN={}; STG.forEach(function(x,i){STGN[x[0]]={i:i,n:x[1],c:x[2]}});
  var QST={bekliyor:"Yanıt bekleniyor",kabul:"Kabul edildi",red:"Reddedildi"};
  var VER={tam:"Doğrulandı",kismi:"Kısmi bilgi",eksik:"Eksik bilgi"};
  var CURS={TRY:"₺",USD:"$",EUR:"€"};
  function norm(x,col){
    var f=Object.assign({},x); f._col=col;
    f.kind=col==="suppliers"?(f.kind==="ikisi"?"ikisi":"tedarikci"):(f.kind||"musteri");
    if(!Array.isArray(f.contacts)||!f.contacts.length){f.contacts=(f.contact||f.phone||f.email)?[{id:"c0",name:f.contact||"",role:"",phone:f.phone||"",mobile:"",email:f.email||"",note:"",main:true}]:[]}
    if(!Array.isArray(f.addrs)||!f.addrs.length){f.addrs=f.addr?[{id:"a0",label:"Merkez",addr:f.addr,district:"",city:"",zip:"",lat:"",lng:""}]:[]}
    f.divs=Array.isArray(f.divs)?f.divs:[]; f.tags=Array.isArray(f.tags)?f.tags:[]; f.log=Array.isArray(f.log)?f.log:[]; f.cats=Array.isArray(f.cats)?f.cats:[];
    f.active=f.active!==false; f.short=f.short||shortOf(f.name);
    if(!Array.isArray(x.tasks))f.tasks=(f.next&&f.next.d)?[{id:"nx",d:f.next.d,text:f.next.text||"",done:false}]:[];
    f.quotes=Array.isArray(f.quotes)?f.quotes:[]; f.srcs=Array.isArray(f.srcs)?f.srcs:(f.srcs?String(f.srcs).split(/[\s|,;]+/).filter(Boolean):[]);
    f.rep=f.rep||""; f.seg=f.seg||""; f.ver=VER[f.ver]?f.ver:"";
    if(f.kind!=="tedarikci"){f.stage=STGN[f.stage]?f.stage:(f.active?"musteri":"pasif"); f.active=f.stage!=="pasif"} else f.stage="";
    return f;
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
    if(!S.un.sl)S.un.sl=d.collection("salesorders").onSnapshot(function(s){S.sls=s.docs.map(function(x){return Object.assign({id:x.id},x.data())}); paintSoon()},function(){});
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
      cats:f.cats||[],log:f.log||[],next:nextOf(f),aliases:f.aliases||[],nkey:nkey(f.name),upd:Date.now(),
      stage:f.kind==="tedarikci"?"":(STGN[f.stage]?f.stage:"musteri"),rep:f.rep||"",seg:f.seg||"",ver:f.ver||"",srcs:f.srcs||[],tasks:f.tasks||[],quotes:f.quotes||[],
      contact:c.name||"",phone:c.phone||c.mobile||"",email:c.email||"",addr:[a.addr,a.district,a.city].filter(Boolean).join(", ")};
    if(f.src)d.src=f.src; if(!f.ts)d.ts=Date.now(); if(!f.by)d.by=me(); if(f.born)d.born=f.born; if(f.wonAt)d.wonAt=f.wonAt;
    if(d.stage)d.active=d.stage!=="pasif";
    return clean(d);
  }
  function byD(a,b){return (a.d||"9")<(b.d||"9")?-1:(a.d||"9")>(b.d||"9")?1:(a.ts||0)-(b.ts||0)}
  function openTasks(f){return (f.tasks||[]).filter(function(t){return !t.done}).sort(byD)}
  function nextOf(f){var t=openTasks(f).filter(function(x){return x.d})[0]; return t?{d:t.d,text:t.text||"",tid:t.id}:null}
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
    down:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',cols:'<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>',
    chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',tag:'<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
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
  function domainOf(w){w=String(w||"").trim().replace(/^https?:\/\//i,"").replace(/^www\./i,"").split(/[\/?#\s]/)[0].toLowerCase(); return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(w)?w:""}
  function logoUrl(f){var d=domainOf(f.web); return d?"https://www.google.com/s2/favicons?domain="+encodeURIComponent(d)+"&sz=64":""}
  var logoBad={};
  /* logo: web alan adının favicon'u (Google s2); yüklenemezse ya da 16 px varsayılan küre gelirse baş harfler kalır */
  function av(f,cls){var s=f.short||f.name||"?", w=s.split(/\s+/).filter(Boolean), t=(w[0]||"?").charAt(0)+((w[1]||"").charAt(0)||""), h=0; for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;
    var lu=logoUrl(f), img=lu&&!logoBad[lu]?'<img class="fm-logo" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(lu)+'">':'';
    return '<span class="fm-av'+(cls?' '+cls:'')+(img?' has-logo':'')+'" style="--av:'+PAL[h%PAL.length]+'" aria-hidden="true"><span class="fm-avt">'+esc(t.toLocaleUpperCase("tr"))+'</span>'+img+'</span>'}
  function logoFail(im){try{logoBad[im.getAttribute("src")]=1; var p=im.parentNode; im.remove(); if(p)p.classList.remove("has-logo")}catch(e){}}
  document.addEventListener("error",function(e){var t=e.target; if(t&&t.classList&&t.classList.contains("fm-logo"))logoFail(t)},true);
  document.addEventListener("load",function(e){var t=e.target; if(t&&t.classList&&t.classList.contains("fm-logo")){if(t.naturalWidth&&t.naturalWidth<=16)logoFail(t); else t.classList.add("ok")}},true);
  function stgB(f,sm){if(!f.stage)return ""; var g=STGN[f.stage]; return '<span class="fm-stb nocap'+(sm?' sm':'')+'" style="--sc:'+g.c+'"><i></i>'+esc(g.n)+'</span>'}
  function verB(f){return (f.ver==="kismi"||f.ver==="eksik")?'<span class="fm-vb nocap" title="'+esc(VER[f.ver])+': telefon, adres ya da e-posta henüz teyit edilmedi">bilgi doğrulanmadı</span>':''}
  function agoTxt(d){var n=daysAgo(d); return n===null?"":n<=0?"bugün":n===1?"dün":n+" gün önce"}
  function dueTxt(d){if(!d)return "tarihsiz"; var t=iso(); if(d===t)return "bugün"; var n=-daysAgo(d); if(n===1)return "yarın"; if(n<0)return (-n)+" gün gecikti"; return n<7?n+" gün sonra":trd(d)}
  function dueCls(d){var t=iso(); return !d?"":d<t?"bad":d===t?"warn":""}
  function money(n,c){return nf(n)+" "+(CURS[c||"TRY"]||c||"₺")}
  function bigMoney(n){n=Math.round(n||0); return n>=1e6?(Math.round(n/1e5)/10).toLocaleString("tr-TR")+" Mn ₺":nf(n)+" ₺"}
  function badges(f){
    var h=f.kind!=="musteri"?'<span class="fm-kb k-'+f.kind+'">'+KIND[f.kind]+'</span>':'';
    if(f.kind!=="musteri"&&!f.divs.length)h+='<span class="fm-db">Tüm bölümler</span>';
    f.divs.forEach(function(d){h+='<span class="fm-db d-'+esc(d)+'">'+esc(divName(d))+'</span>'});
    if(!f.active&&!f.stage)h+='<span class="fm-db pas">Pasif</span>';
    return stgB(f,1)+h+verB(f);
  }

  /* ---------- liste / filtre ---------- */
  function filtered(kb){
    var q=fold(S.q);
    return all().filter(function(f){
      if(kb&&!isCust(f))return false;
      if(S.tab==="musteri"&&!isCust(f))return false; if(S.tab==="tedarikci"&&!isSup(f))return false;
      if(S.div&&f.divs.indexOf(S.div)<0&&!(f.kind!=="musteri"&&!f.divs.length))return false;
      if(!kb&&!S.stage){if(S.act==="1"&&!f.active)return false; if(S.act==="0"&&f.active)return false}
      if(S.stage&&!kb&&f.stage!==S.stage)return false;
      if(S.rep&&fold(f.rep)!==S.rep)return false;
      if(S.city&&!f.addrs.some(function(a){return fold(a.city)===S.city}))return false;
      if(S.tag&&f.tags.map(fold).indexOf(S.tag)<0)return false;
      if(S.last){var lt=lastTouch(f), da=daysAgo(lt); if(S.last==="30"&&!(da!==null&&da<=30))return false; if(S.last==="30+"&&!(da!==null&&da>30))return false; if(S.last==="yok"&&lt)return false; if(S.last==="nx"&&!openTasks(f).length)return false; if(S.last==="gec"&&!openTasks(f).some(function(t){return t.d&&t.d<iso()}))return false}
      if(q){var hay=fold([f.name,f.short,f.taxNo,f.note,f.seg,f.rep,f.web,f.tags.join(" "),f.cats.join(" ")].concat(f.contacts.map(function(c){return c.name+" "+c.phone+" "+c.mobile+" "+c.email})).concat(f.addrs.map(function(a){return a.addr+" "+a.district+" "+a.city})).join(" ")); if(hay.indexOf(q)<0)return false}
      return true;
    }).sort(function(a,b){return String(a.short||a.name).localeCompare(String(b.short||b.name),"tr")});
  }
  function opts(list,cur,all0){return '<option value="">'+all0+'</option>'+list.map(function(x){return '<option value="'+esc(x[0])+'"'+(x[0]===cur?' selected':'')+'>'+esc(x[1])+'</option>'}).join("")}
  function cityOf(f){var a=f.addrs.filter(function(x){return x.city})[0]; return a?a.city:""}
  function reps(){var m={}; all().forEach(function(f){if(f.rep)m[fold(f.rep)]=f.rep}); var u=me(); if(u&&!m[fold(u)])m[fold(u)]=u; return m}
  /* müşteri sipariş özeti (tüm bölümler) */
  function custSum(f){
    var O=ordersOf(f), r={n:O.length,amt:0,open:0,last:"",first:"",divs:{},prod:{}};
    O.forEach(function(o){var a=ordAmt(o); r.amt+=a; if(!ordDone(o))r.open++; var d=ordDate(o); if(d>r.last)r.last=d; if(d&&(!r.first||d<r.first))r.first=d; r.divs[o._div]=(r.divs[o._div]||0)+1;
      var k=String(o.code||o.nm||"Ürün").trim(), p=r.prod[k]||(r.prod[k]={k:k,q:0,amt:0,n:0}); p.q+=+o.qty||0; p.amt+=a; p.n++});
    r.top=Object.keys(r.prod).map(function(k){return r.prod[k]}).sort(function(a,b){return b.amt-a.amt||b.q-a.q}).slice(0,5); return r;
  }
  var csCache=null, csSig="";
  function sums(){var sig=S._sig||0; if(csCache&&csSig===sig)return csCache; csCache={}; csSig=sig; all().forEach(function(f){if(isCust(f))csCache[f.id]=custSum(f)}); return csCache}
  function sumOf(f){return sums()[f.id]||{n:0,amt:0,open:0,last:"",top:[],divs:{}}}

  /* ---------- üst kısım ---------- */
  function headHtml(){
    var A=all(), nC=A.filter(isCust).length, nS=A.filter(isSup).length, kbOk=S.tab!=="tedarikci";
    var h='<header class="fm-head"><div class="fm-ht"><span class="fm-eyebrow nocap">CRM · müşteri ve tedarikçi yönetimi</span><h1 class="nocap">Firmalar</h1><p class="nocap">Adaylar, müşteriler ve tedarikçiler · tüm bölümler için ortak</p></div>'+
      '<div class="fm-hb"><button type="button" class="fm-btn ghost" data-fact="exp" title="Görünen listeyi Excel dosyası olarak indir">'+ic("down")+'<span class="nocap">Excel’e aktar</span></button><button type="button" class="fm-btn ghost" data-fact="imp">'+ic("up")+'<span class="nocap">İçe aktar</span></button><button type="button" class="fm-btn" data-fact="new">'+ic("plus")+'<span class="nocap">Firma ekle</span></button></div></header>';
    if(S.msg)h+='<div class="fm-msg nocap" role="status">'+esc(S.msg)+'</div>';
    h+='<div class="fm-nav"><div class="fm-seg fm-vseg" role="group" aria-label="Görünüm">'+[["panel","Panel","grid"],["list","Liste","list"],["kanban","Pano","cols"]].filter(function(v){return v[0]!=="kanban"||kbOk}).map(function(v){return '<button type="button" data-fmode="'+v[0]+'" aria-pressed="'+(S.mode===v[0])+'">'+ic(v[2])+'<span class="nocap">'+v[1]+'</span></button>'}).join("")+'</div>'+
      '<div class="fm-seg" role="group" aria-label="Tür">'+[["musteri","Müşteriler",nC],["tedarikci","Tedarikçiler",nS],["hepsi","Hepsi",A.length]].map(function(t){return '<button type="button" data-ftab="'+t[0]+'" aria-pressed="'+(S.tab===t[0])+'"><span class="nocap">'+t[1]+'</span><em>'+t[2]+'</em></button>'}).join("")+'</div>'+
      '<div class="fm-chips" role="group" aria-label="Bölüm">'+[["","Tüm bölümler"]].concat(DIVS().map(function(d){return [d.id,d.name]})).map(function(d){return '<button type="button" data-fdiv="'+d[0]+'" aria-pressed="'+(S.div===d[0])+'" class="nocap'+(d[0]?' d-'+d[0]:'')+'">'+esc(d[1])+'</button>'}).join("")+'</div></div>';
    return h;
  }
  function barHtml(kb){
    var A=all(), cities={}, tags={}, R=reps(); var cityN={}, tabF=S.tab==="tedarikci"?isSup:S.tab==="musteri"?isCust:null; A.forEach(function(f){var seen={}; f.addrs.forEach(function(a){if(a.city){var ck=fold(a.city); cities[ck]=a.city; if(!seen[ck]&&(!tabF||tabF(f))&&(!S.stage||f.stage===S.stage)&&(!S.div||(f.divs||[]).indexOf(S.div)>=0)){seen[ck]=1; cityN[ck]=(cityN[ck]||0)+1}}}); f.tags.forEach(function(t){tags[fold(t)]=t})});
    var h='<div class="fm-bar"><input class="fm-in fm-q nocap" id="fmq" type="search" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Ara" placeholder="Firma, kişi, telefon, şehir ara…" value="'+esc(S.q)+'">'+
      '<select class="fm-in" data-fsel="city" aria-label="İl">'+opts(Object.keys(cities).sort(function(a,b){return a.localeCompare(b,"tr")}).map(function(k){return [k,cities[k]+" ("+(cityN[k]||0)+")"]}),S.city,"Tüm iller")+'</select>'+
      (kb||S.tab==="tedarikci"?'':'<select class="fm-in" data-fsel="stage" aria-label="Aşama">'+opts(STG.map(function(x){return [x[0],x[1]]}),S.stage,"Tüm aşamalar")+'</select>')+
      '<select class="fm-in" data-fsel="tag" aria-label="Etiket">'+opts(Object.keys(tags).sort().map(function(k){return [k,tags[k]]}),S.tag,"Tüm etiketler")+'</select>'+
      '<select class="fm-in" data-fsel="rep" aria-label="Temsilci">'+opts(Object.keys(R).sort().map(function(k){return [k,R[k]]}),S.rep,"Tüm temsilciler")+'</select>'+
      '<select class="fm-in" data-fsel="last" aria-label="Takip">'+opts([["gec","Takibi geciken"],["nx","Açık görevi olan"],["30","Son 30 günde temas"],["30+","30+ gündür temas yok"],["yok","Hiç temas yok"]],S.last,"Takip: hepsi")+'</select>'+
      (kb||S.stage?'':'<select class="fm-in" data-fsel="act" aria-label="Durum">'+opts([["1","Aktif"],["0","Pasif"]],S.act,"Aktif + pasif")+'</select>')+'</div>';
    var any=S.q||S.city||S.stage||S.tag||S.rep||S.last;
    if(any)h+='<button type="button" class="nocap fm-more fm-clr" data-fact="clr">'+ic("x")+'Filtreleri temizle</button>';
    return h;
  }

  /* ---------- liste ---------- */
  function listHtml(){
    var A=all(), L=filtered(false), h=barHtml(false);
    h+='<div class="fm-cnt nocap">'+L.length+' firma'+(L.length!==A.length?' (toplam '+A.length+')':'')+'</div>';
    if(!A.length)h+=emptyHtml();
    else if(!L.length)h+='<div class="fm-empty nocap"><b>Eşleşen firma yok</b><span>Filtreleri değiştir.</span></div>';
    else{
      h+='<div class="fm-list" role="list"><div class="fm-lh nocap" aria-hidden="true"><span></span><span>Firma</span><span>Konum</span><span>Yetkili</span><span>Takip</span><span>Son sipariş / alım</span><span class="r">Toplam</span><span></span></div>';
      L.slice(0,S.lim||300).forEach(function(f){
        var c=mainC(f), a=addr0(f), st=stats(f), nt=openTasks(f)[0], lt=lastTouch(f);
        h+='<div class="fm-row" role="listitem button" tabindex="0" data-fopen="'+esc(f.id)+'" aria-label="'+esc(f.short||f.name)+'">'+av(f)+
          '<div class="fm-nm"><b class="nocap">'+esc(f.short||f.name)+'</b>'+(fold(f.short)!==fold(f.name)?'<small class="nocap">'+esc(f.name)+'</small>':'')+'<div class="fm-bd">'+badges(f)+'</div></div>'+
          '<div class="fm-loc nocap">'+(a&&(a.city||a.district)?esc([a.district,a.city].filter(Boolean).join(" / ")):'<i>—</i>')+'</div>'+
          '<div class="fm-ct nocap">'+(c&&(c.name||c.phone||c.mobile)?'<b>'+esc(c.name||"")+'</b><small>'+esc(c.mobile||c.phone||c.email||"")+'</small>':'<i>—</i>')+'</div>'+
          '<div class="fm-tk0 nocap">'+(nt?'<b class="'+dueCls(nt.d)+'">'+esc(dueTxt(nt.d))+'</b><small>'+esc(nt.text||"Takip")+'</small>':(lt?'<b>'+esc(agoTxt(lt))+'</b><small>son temas</small>':'<i>—</i>'))+'</div>'+
          '<div class="fm-ls nocap">'+(st.last?'<b>'+trd(st.last)+'</b><small>'+st.n+(isCust(f)&&!isSup(f)?' sipariş':' kayıt')+(st.open?' · '+st.open+' açık':'')+'</small>':'<i>—</i>')+'</div>'+
          '<div class="fm-tt nocap">'+(st.amt?nf(st.amt)+' ₺':'<i>—</i>')+'</div>'+
          '<div class="fm-qas">'+qa(f)+'</div></div>';
      });
      h+='</div>';
      if(L.length>(S.lim||300))h+='<button type="button" class="fm-btn ghost fm-lmore" data-fact="lmore"><span class="nocap">'+(L.length-(S.lim||300))+' firma daha göster</span></button>';
    }
    return h;
  }
  function emptyHtml(){return '<div class="fm-empty nocap"><b>Henüz firma yok</b><span>Araştırılmış firma listesini ya da muhasebe cari listesini “İçe aktar” ile yükleyebilir, “Firma ekle” ile tek tek girebilirsin.</span><button type="button" class="fm-btn" data-fact="imp">'+ic("up")+'İçe aktar</button></div>'}

  /* ---------- pano (kanban) ---------- */
  function kanbanHtml(){
    var L=filtered(true), h=barHtml(true), by={}; STG.forEach(function(x){by[x[0]]=[]}); L.forEach(function(f){(by[f.stage]||by.musteri).push(f)});
    var su=sums(), tod=iso();
    var touch=false; try{touch=window.matchMedia("(hover:none)").matches}catch(e){}
    h+='<p class="fm-kbhint nocap">'+(touch?'Aşamayı değiştirmek için kartın altındaki ‹ › oklarını kullan; sütunlar arasında yana kaydır.':'Kartı sürükleyip başka aşamaya bırak ya da kartın altındaki ‹ › oklarıyla taşı. Klavyede: karta gel, Alt + ← / → .')+'</p>';
    h+='<div class="fm-kbw" role="region" aria-label="Satış hunisi" tabindex="0"><div class="fm-kbd">';
    STG.forEach(function(x,si){
      var arr=by[x[0]].sort(function(a,b){var ta=(openTasks(a)[0]||{}).d||"9", tb=(openTasks(b)[0]||{}).d||"9"; return ta<tb?-1:ta>tb?1:String(a.short).localeCompare(String(b.short),"tr")}), sub="";
      if(x[0]==="teklif"){var qv=0; arr.forEach(function(f){f.quotes.forEach(function(q){if(q.st!=="red"&&q.st!=="kabul"&&(q.cur||"TRY")==="TRY")qv+=+q.amt||0})}); sub=qv?bigMoney(qv)+' açık teklif':''}
      if(x[0]==="musteri"){var cv=0; arr.forEach(function(f){cv+=(su[f.id]||{}).amt||0}); sub=cv?bigMoney(cv)+' sipariş':''}
      var lim=(S.kMore||{})[x[0]]?999:40;
      h+='<section class="fm-kc" style="--sc:'+x[2]+'" aria-label="'+esc(x[1])+'"><header class="fm-kch"><i aria-hidden="true"></i><b class="nocap">'+esc(x[1])+'</b><em>'+arr.length+'</em>'+(sub?'<small class="nocap">'+sub+'</small>':'')+'</header>'+
        '<div class="fm-kl" data-kdrop="'+x[0]+'">'+arr.slice(0,lim).map(function(f){
          var nt=openTasks(f)[0], lt=lastTouch(f), cs=su[f.id]||{}, city=cityOf(f);
          return '<article class="fm-kcard" draggable="true" tabindex="0" data-fopen="'+esc(f.id)+'" data-kid="'+esc(f.id)+'" aria-label="'+esc((f.short||f.name)+" · "+x[1])+'">'+
            '<div class="fm-kct">'+av(f,"sm")+'<div><b class="nocap">'+esc(f.short||f.name)+'</b><small class="nocap">'+esc([city,f.seg].filter(Boolean).join(" · ")||"—")+'</small></div></div>'+
            (verB(f)?'<div class="fm-kcv">'+verB(f)+'</div>':'')+
            '<div class="fm-kcm nocap">'+(nt?'<span class="fm-kn '+dueCls(nt.d)+'">'+ic("bell")+'<b>'+esc(dueTxt(nt.d))+'</b> '+esc(nt.text||"")+'</span>':'<span class="fm-kn mute">'+ic("bell")+'Sonraki adım yok</span>')+
              '<span class="fm-kl2">'+ic("chat")+(lt?'Son temas '+esc(agoTxt(lt)):'Henüz temas yok')+'</span></div>'+
            '<div class="fm-kcf">'+(cs.amt?'<span class="fm-kamt nocap">'+bigMoney(cs.amt)+'<small> · '+cs.n+' sip.</small></span>':'<span></span>')+(f.rep?'<span class="fm-krep nocap" title="Temsilci: '+esc(f.rep)+'">'+esc(f.rep.charAt(0).toLocaleUpperCase("tr"))+'</span>':'')+
              '<span class="fm-kmv"><button type="button" data-kmv="'+esc(f.id)+':-1" aria-label="Önceki aşamaya taşı"'+(si===0?' disabled':'')+'>‹</button><button type="button" data-kmv="'+esc(f.id)+':1" aria-label="Sonraki aşamaya taşı"'+(si===STG.length-1?' disabled':'')+'>›</button></span></div></article>'}).join("")+
          (arr.length>lim?'<button type="button" class="nocap fm-more" data-kmore="'+x[0]+'">+'+(arr.length-lim)+' firma daha</button>':'')+
          (arr.length?'':'<div class="fm-kemp nocap">Buraya sürükle</div>')+'</div></section>';
    });
    return h+'</div></div>';
  }
  function setStage(f,st,why){
    if(!f||!STGN[st]||f.stage===st)return false; var from=f.stage;
    f.stage=st; f.active=st!=="pasif"; if(st==="musteri"&&!f.wonAt)f.wonAt=iso();
    f.log.push({id:uid(),t:"asama",d:iso(),who:me(),text:(STGN[from]?STGN[from].n:"—")+" → "+STGN[st].n+(why?" ("+why+")":""),ts:Date.now()});
    saveFirm(f); return true;
  }

  /* ---------- panel (CRM özeti) ---------- */
  function panelHtml(){
    var C=all().filter(function(f){return isCust(f)&&(!S.div||f.divs.indexOf(S.div)>-1)}), su=sums(), tod=iso();
    if(!all().length)return emptyHtml();
    var cnt={}; STG.forEach(function(x){cnt[x[0]]=0}); C.forEach(function(f){cnt[f.stage]++});
    var pipe=cnt.aday+cnt.iletisim+cnt.teklif, born=C.filter(function(f){return f.born==="aday"}), won=born.filter(function(f){return f.stage==="musteri"}).length;
    var q=[], qOpen=0, qWon=0, qLost=0; C.forEach(function(f){f.quotes.forEach(function(x){if(x.st==="kabul")qWon++; else if(x.st==="red")qLost++; else if((x.cur||"TRY")==="TRY")qOpen+=+x.amt||0})});
    var T=[]; C.concat(all().filter(function(f){return !isCust(f)})).forEach(function(f){openTasks(f).forEach(function(t){if(t.d&&t.d<=tod)T.push([f,t])})}); T.sort(function(a,b){return byD(a[1],b[1])});
    var late=T.filter(function(x){return x[1].d<tod}).length, today=T.length-late;
    var sl=[]; C.forEach(function(f){if(f.stage!=="musteri")return; var s=su[f.id]; if(!s||!s.n)return; var da=daysAgo(s.last); if(da!==null&&da>=60)sl.push([f,da,s])}); sl.sort(function(a,b){return b[1]-a[1]});
    var s90=sl.filter(function(x){return x[1]>=90}).length, slv=S.slp==="90"?sl.filter(function(x){return x[1]>=90}):sl;
    var top=C.filter(function(f){return (su[f.id]||{}).amt>0}).sort(function(a,b){return su[b.id].amt-su[a.id].amt}), totAmt=top.reduce(function(s,f){return s+su[f.id].amt},0);
    var cities={}; C.forEach(function(f){var c=cityOf(f)||"İl girilmemiş", k=fold(c); var o=cities[k]||(cities[k]={n:c,k:k,m:0,a:0,amt:0,none:!cityOf(f)}); if(f.stage==="musteri")o.m++; else if(f.stage!=="pasif")o.a++; o.amt+=(su[f.id]||{}).amt||0});
    var CL=Object.keys(cities).map(function(k){return cities[k]}).filter(function(c){return c.m+c.a>0}).sort(function(a,b){return (b.m+b.a)-(a.m+a.a)||b.amt-a.amt}), cmax=CL.reduce(function(m,c){return Math.max(m,c.m+c.a)},1);
    function kpi(cls,lbl,val,sub,act){return '<button type="button" class="fm-kpi '+cls+'"'+(act?' data-fset="'+act+'"':'')+'><small class="nocap">'+lbl+'</small><b class="nocap">'+val+'</b><em class="nocap">'+sub+'</em></button>'}
    var h='<section class="fm-kpis" aria-label="Özet">'+
      kpi("k-m","Müşteri",nf(cnt.musteri),(cnt.pasif?cnt.pasif+' pasif · ':'')+nf(su?C.filter(function(f){return (su[f.id]||{}).n}).length:0)+' sipariş vermiş',"stage:musteri")+
      kpi("k-a","Aday ve fırsat",nf(pipe),cnt.aday+' aday · '+cnt.iletisim+' görüşülen · '+cnt.teklif+' teklifte',"mode:kanban")+
      kpi("k-c","Dönüşüm",born.length?'%'+Math.round(won*100/born.length):'—',born.length?won+' / '+born.length+' aday müşteri oldu':'adaydan açılmış kayıt yok',"stage:musteri")+
      kpi("k-l"+(late?' bad':''),"Geciken takip",nf(late),today?today+' görev bugün':'bugün görev yok',"last:gec")+
      kpi("k-s"+(sl.length?' warn':''),"Uyuyan müşteri",nf(sl.length),s90+' tanesi 90+ gündür sipariş vermedi',"")+
      kpi("k-q","Açık teklif",qOpen?bigMoney(qOpen):'—',(qWon+qLost)?'kazanma %'+Math.round(qWon*100/(qWon+qLost))+' · '+qWon+' kabul, '+qLost+' red':'sonuçlanan teklif yok',"stage:teklif")+'</section>';
    // huni
    var tot=C.length||1;
    h+='<section class="fm-pbox fm-fun"><div class="fm-ph"><h3 class="nocap">Satış hunisi</h3><button type="button" class="nocap fm-more" data-fmode="kanban">Panoda aç ›</button></div><div class="fm-funb" role="list">'+
      STG.map(function(x){var n=cnt[x[0]]; return '<button type="button" role="listitem" class="fm-fs" data-fset="stage:'+x[0]+'" style="--sc:'+x[2]+';flex-grow:'+Math.max(n,tot*.06)+'" aria-label="'+esc(x[1])+': '+n+'"><b>'+n+'</b><span class="nocap">'+esc(x[1])+'</span></button>'}).join("")+'</div></section>';
    h+='<div class="fm-pg"><div class="fm-col">';
    // bugünkü takipler
    h+='<section class="fm-pbox"><div class="fm-ph"><h3 class="nocap">'+ic("bell")+'Bugünkü ve geciken takipler <em>'+T.length+'</em></h3>'+(T.length>8?'<button type="button" class="nocap fm-more" data-fset="last:gec">Tümü ›</button>':'')+'</div>'+
      (T.length?'<ul class="fm-tdl">'+T.slice(0,8).map(function(x){var f=x[0], t=x[1]; return '<li><label class="fm-tdc"><input type="checkbox" data-ftdone="'+esc(f.id)+':'+esc(t.id)+'" aria-label="Yapıldı: '+esc(t.text||"takip")+'"></label><button type="button" class="fm-tdb" data-fopen="'+esc(f.id)+'">'+av(f,"sm")+'<span><b class="nocap">'+esc(t.text||"Takip")+'</b><small class="nocap">'+esc(f.short||f.name)+(cityOf(f)?' · '+esc(cityOf(f)):'')+'</small></span><em class="nocap '+dueCls(t.d)+'">'+esc(dueTxt(t.d))+'</em></button></li>'}).join("")+'</ul>':'<div class="fm-se nocap">Bugün ya da geçmişte kalmış açık takip yok. 👌</div>')+'</section>';
    // uyuyan
    h+='<section class="fm-pbox"><div class="fm-ph"><h3 class="nocap">Uyuyan müşteriler <em>'+slv.length+'</em></h3><div class="fm-mseg" role="group" aria-label="Süre"><button type="button" class="nocap" data-fslp="60" aria-pressed="'+(S.slp!=="90")+'">60+ gün</button><button type="button" class="nocap" data-fslp="90" aria-pressed="'+(S.slp==="90")+'">90+ gün</button></div></div>'+
      (slv.length?'<ul class="fm-sll">'+slv.slice(0,8).map(function(x){var f=x[0], s=x[2], c=mainC(f)||{}, p=c.mobile||c.phone; return '<li><button type="button" class="fm-tdb" data-fopen="'+esc(f.id)+'">'+av(f,"sm")+'<span><b class="nocap">'+esc(f.short||f.name)+'</b><small class="nocap">son sipariş '+trd(s.last)+' · toplam '+bigMoney(s.amt)+'</small></span><em class="nocap '+(x[1]>=90?'bad':'warn')+'">'+x[1]+' gün</em></button>'+(p?'<a class="fm-qa" href="'+esc(telH(p))+'" aria-label="'+esc(f.short)+' ara">'+ic("tel")+'</a>':'')+'</li>'}).join("")+'</ul>'+(slv.length>8?'<div class="fm-se nocap">+'+(slv.length-8)+' müşteri daha</div>':''):'<div class="fm-se nocap">Bu sürede sessiz kalan müşteri yok.</div>')+'</section>';
    // son aktiviteler
    var acts=[]; all().forEach(function(f){f.log.forEach(function(l){acts.push([f,l])})}); acts.sort(function(a,b){return (b[1].d||"")<(a[1].d||"")?-1:(b[1].d||"")>(a[1].d||"")?1:(b[1].ts||0)-(a[1].ts||0)});
    h+='<section class="fm-pbox"><div class="fm-ph"><h3 class="nocap">Son aktiviteler</h3></div>'+(acts.length?'<ul class="fm-acl">'+acts.slice(0,7).map(function(x){var l=x[1], t=LOGT[l.t]||LOGX[l.t]||LOGT.not; return '<li><i aria-hidden="true">'+t[1]+'</i><button type="button" class="fm-acb" data-fopen="'+esc(x[0].id)+'"><b class="nocap">'+esc(x[0].short||x[0].name)+' <span>· '+t[0]+'</span></b><small class="nocap">'+esc(String(l.text||"").slice(0,110))+'</small></button><em class="nocap">'+trd(l.d).slice(0,5)+(l.who?' · '+esc(l.who):'')+'</em></li>'}).join("")+'</ul>':'<div class="fm-se nocap">Henüz görüşme, arama ya da ziyaret kaydı yok.</div>')+'</section>';
    h+='</div><div class="fm-col">';
    // en çok ciro
    h+='<section class="fm-pbox"><div class="fm-ph"><h3 class="nocap">En çok ciro yapan müşteriler</h3><small class="nocap">tüm bölümlerin siparişleri</small></div>'+(top.length?'<ol class="fm-tpl">'+top.slice(0,8).map(function(f,i){var s=su[f.id], pc=totAmt?s.amt*100/totAmt:0; return '<li><button type="button" class="fm-tpb" data-fopen="'+esc(f.id)+'"><span class="fm-tpn">'+(i+1)+'</span>'+av(f,"sm")+'<span class="fm-tpt"><b class="nocap">'+esc(f.short||f.name)+'</b><span class="fm-tpbar"><i style="width:'+Math.max(2,Math.round(s.amt*100/su[top[0].id].amt))+'%"></i></span></span><span class="fm-tpv nocap"><b>'+bigMoney(s.amt)+'</b><small>%'+(pc<1?pc.toFixed(1).replace(".",","):Math.round(pc))+' · '+s.n+' sip.</small></span></button></li>'}).join("")+'</ol>':'<div class="fm-se nocap">Firmalara bağlanmış sipariş yok.</div>')+'</section>';
    // iller
    h+='<section class="fm-pbox"><div class="fm-ph"><h3 class="nocap">'+ic("map")+'İllere göre dağılım <em>'+CL.filter(function(c){return !c.none}).length+' il</em></h3><span class="fm-lg nocap"><i class="m"></i>müşteri <i class="a"></i>aday</span></div>'+(CL.length?'<ul class="fm-cil">'+CL.slice(0,S.cAll?99:10).map(function(c){return '<li><button type="button" class="fm-cib" data-fcity="'+esc(c.none?"":c.k)+'"'+(c.none?' disabled':'')+'><span class="fm-cin nocap">'+esc(c.n)+'</span><span class="fm-cibar"><i class="m" style="width:'+(c.m*100/cmax)+'%"></i><i class="a" style="width:'+(c.a*100/cmax)+'%"></i></span><span class="fm-civ nocap"><b>'+(c.m+c.a)+'</b>'+(c.amt?'<small>'+bigMoney(c.amt)+'</small>':'')+'</span></button></li>'}).join("")+'</ul>'+(CL.length>10&&!S.cAll?'<button type="button" class="nocap fm-more" data-fact="call">Tüm iller ('+CL.length+') ›</button>':''):'<div class="fm-se nocap">Adresinde il girilmiş firma yok.</div>')+'</section>';
    // bağlanmamış adlar
    var um=unmatched();
    h+='<section class="fm-pbox"><div class="fm-ph"><h3 class="nocap">Firmaya bağlanmamış müşteri adları <em>'+um.length+'</em></h3></div><p class="fm-pp nocap">Siparişlerde geçen ama bir firma kartına bağlı olmayan adlar. Bağlayınca ciro ve sipariş geçmişi karta gelir.</p>'+
      (um.length?um.slice(0,4).map(function(u){return '<div class="fm-um"><span class="nocap"><b>'+esc(u.name)+'</b><small>'+u.n+' sipariş · '+Object.keys(u.divs).map(divName).join(", ")+'</small></span><button type="button" class="nocap fm-mini" data-flink="'+esc(u.name)+'">Firmaya bağla</button></div>'}).join("")+(um.length>4?'<button type="button" class="nocap fm-more" data-fact="unm">Tümünü gör ('+um.length+') ›</button>':''):'<div class="fm-se nocap">Tüm sipariş müşterileri bir firmaya bağlı.</div>')+'</section>';
    h+='</div></div>';
    if(S.unmOpen)h+=unmHtml();
    return h;
  }
  function listPage(){return headHtml()+(S.mode==="panel"?panelHtml():S.mode==="kanban"&&S.tab!=="tedarikci"?kanbanHtml():listHtml())}
  function unmHtml(){
    var um=unmatched(), A=all().filter(isCust).sort(function(a,b){return String(a.short).localeCompare(String(b.short),"tr")});
    return '<section class="fm-unm"><h3 class="nocap">Siparişlerde geçen, firmaya bağlanmamış müşteri adları <button type="button" class="fm-x" data-fact="unmx" aria-label="Kapat">'+ic("x")+'</button></h3>'+
      (um.length?um.map(function(u){return '<div class="fm-um"><span class="nocap"><b>'+esc(u.name)+'</b><small>'+u.n+' sipariş · '+Object.keys(u.divs).map(divName).join(", ")+'</small></span><button type="button" class="nocap fm-mini" data-flink="'+esc(u.name)+'">Firmaya bağla</button></div>'}).join(""):'<div class="fm-se nocap">Hepsi bağlı.</div>')+'</section>';
  }

  /* ---------- firma kartı ---------- */
  function kv(l,v){return v?'<div class="fm-kv"><span class="nocap">'+l+'</span><b class="nocap">'+v+'</b></div>':''}
  function cardHtml(){
    var f=S.edit||byId(S.cur); if(!f){S.view="list"; return listPage()}
    if(S.edit)return editHtml(f);
    var st=stats(f), today=iso(), cs=isCust(f)?sumOf(f):null;
    var h='<div class="fm-card"><div class="fm-ch"><button type="button" class="fm-back" data-fact="back" aria-label="Geri">'+ic("back")+'<span class="nocap">Firmalar</span></button>'+
      '<div class="fm-cht">'+av(f,"lg")+'<div><h1 class="nocap">'+esc(f.short||f.name)+'</h1><p class="nocap">'+esc(f.name)+'</p><div class="fm-bd">'+badges(f)+f.tags.map(function(t){return '<span class="fm-tg">#'+esc(t)+'</span>'}).join("")+'</div>'+
      '<div class="fm-meta nocap">'+[cityOf(f)?ic("map")+esc([addr0(f)&&addr0(f).district,cityOf(f)].filter(Boolean).join(" / ")):"",f.seg?ic("tag")+esc(f.seg):"",f.rep?ic("user")+"Temsilci: "+esc(f.rep):"",lastTouch(f)?ic("chat")+"Son temas "+esc(agoTxt(lastTouch(f))):""].filter(Boolean).map(function(x){return '<span>'+x+'</span>'}).join("")+'</div></div>'+
      '<button type="button" class="fm-btn ghost fm-ed" data-fact="edit"><span class="nocap">Düzenle</span></button></div>';
    if(f.stage){var si=STGN[f.stage].i;
      h+='<div class="fm-stp" role="group" aria-label="Aşama">'+STG.map(function(x,i){return '<button type="button" data-fstg="'+x[0]+'" aria-pressed="'+(f.stage===x[0])+'" class="'+(i<si&&f.stage!=="pasif"?'done':'')+'" style="--sc:'+x[2]+'"><i aria-hidden="true">'+(i<si&&f.stage!=="pasif"?'✓':(i+1))+'</i><span class="nocap">'+esc(x[1])+'</span></button>'}).join("")+'</div>'}
    h+='<div class="fm-qbig">'+qa(f,true)+(f.web?'<a class="nocap fm-qa" href="'+esc(/^https?:/.test(f.web)?f.web:"https://"+f.web)+'" target="_blank" rel="noopener">'+ic("web")+'<span>Web</span></a>':'')+'</div></div>';
    if(cs&&cs.n){var ad=daysAgo(cs.last);
      h+='<div class="fm-cks">'+
        '<div><small class="nocap">Sipariş</small><b class="nocap">'+nf(cs.n)+'</b><em class="nocap">'+(cs.open?cs.open+' açık':'hepsi bitti')+'</em></div>'+
        '<div><small class="nocap">Toplam ciro</small><b class="nocap">'+bigMoney(cs.amt)+'</b><em class="nocap">'+Object.keys(cs.divs).map(function(d){return divName(d)+' '+cs.divs[d]}).join(" · ")+'</em></div>'+
        '<div class="'+(ad>=90?'bad':ad>=60?'warn':'')+'"><small class="nocap">Son sipariş</small><b class="nocap">'+trd(cs.last)+'</b><em class="nocap">'+esc(agoTxt(cs.last))+'</em></div>'+
        '<div><small class="nocap">Ortalama sipariş</small><b class="nocap">'+bigMoney(cs.amt/cs.n)+'</b><em class="nocap">ilk sipariş '+trd(cs.first)+'</em></div></div>'}
    h+='<div class="fm-cg"><div class="fm-col">';
    // görevler
    var OT=openTasks(f), DT=f.tasks.filter(function(t){return t.done}).sort(function(a,b){return (b.doneAt||"")<(a.doneAt||"")?-1:1});
    h+='<section class="fm-box fm-tkb"><h3 class="nocap">'+ic("bell")+'Takip görevleri <small>'+OT.length+' açık'+(OT.filter(function(t){return t.d&&t.d<today}).length?' · <b class="bad">'+OT.filter(function(t){return t.d&&t.d<today}).length+' gecikmiş</b>':'')+'</small></h3>'+
      '<div class="fm-tka"><input class="fm-in nocap" id="fmtkt" placeholder="ör. Fiyat listesini gönder, numune için ara" aria-label="Görev"><input class="fm-in" type="date" id="fmtkd" value="'+esc(isoAddD(1))+'" aria-label="Son tarih"><button type="button" class="fm-btn" data-fact="tkadd"><span class="nocap">Ekle</span></button></div>'+
      '<div class="fm-qd" role="group" aria-label="Hızlı tarih">'+[[0,"Bugün"],[1,"Yarın"],[3,"3 gün"],[7,"1 hafta"],[30,"1 ay"]].map(function(x){return '<button type="button" class="nocap" data-fqd="'+x[0]+'">'+x[1]+'</button>'}).join("")+'</div>'+
      (OT.length?'<ul class="fm-tkl">'+OT.map(function(t){return '<li class="'+dueCls(t.d)+'"><label><input type="checkbox" data-ftk="'+esc(t.id)+'"><span><b class="nocap">'+esc(t.text||"Takip")+'</b><small class="nocap">'+esc(dueTxt(t.d))+(t.d&&dueTxt(t.d)!==trd(t.d)?' · '+trd(t.d):'')+(t.who?' · '+esc(t.who):'')+'</small></span></label><button type="button" class="fm-x" data-ftkdel="'+esc(t.id)+'" aria-label="Görevi sil">'+ic("x")+'</button></li>'}).join("")+'</ul>':'<div class="fm-se nocap">Açık görev yok. Bir sonraki adımı ekle ki unutulmasın.</div>')+
      (DT.length?'<details class="fm-tkd"><summary class="nocap">Tamamlananlar ('+DT.length+')</summary><ul class="fm-tkl">'+DT.slice(0,20).map(function(t){return '<li class="done"><label><input type="checkbox" checked data-ftk="'+esc(t.id)+'"><span><b class="nocap">'+esc(t.text||"Takip")+'</b><small class="nocap">'+(t.doneAt?'yapıldı '+trd(t.doneAt):'')+(t.who?' · '+esc(t.who):'')+'</small></span></label></li>'}).join("")+'</ul></details>':'')+'</section>';
    // kişiler
    h+='<section class="fm-box"><h3 class="nocap">İletişim kişileri <small>'+f.contacts.length+'</small></h3>'+(f.contacts.length?f.contacts.map(function(c){var p=c.mobile||c.phone;
      return '<div class="fm-pc"><div class="fm-pct"><b class="nocap">'+esc(c.name||"İsimsiz")+(c.main?' <em>Ana kişi</em>':'')+'</b><small class="nocap">'+esc([c.role,c.phone,c.mobile,c.email].filter(Boolean).join(" · "))+'</small>'+(c.note?'<small class="nocap">'+esc(c.note)+'</small>':'')+'</div>'+
      '<div class="fm-pca">'+(p?'<a class="fm-qa" href="'+esc(telH(p))+'" aria-label="'+esc((c.name||"")+" ara")+'">'+ic("tel")+'</a><a class="nocap fm-qa fm-qa-wa" target="_blank" rel="noopener" href="'+esc(waH(p))+'" aria-label="WhatsApp">'+ic("wa")+'</a>':'')+(c.email?'<a class="fm-qa" href="mailto:'+esc(c.email)+'" aria-label="E-posta">'+ic("mail")+'</a>':'')+'</div></div>'}).join(""):'<div class="fm-se nocap">Kişi eklenmemiş. “Düzenle” ile ekle.</div>')+'</section>';
    // genel + ticari
    var cur={TRY:"₺ TL",USD:"$ Dolar",EUR:"€ Euro"}[f.cur||"TRY"]||f.cur;
    h+='<section class="fm-box"><h3 class="nocap">Genel ve ticari bilgiler</h3>'+kv("Ünvan",esc(f.name))+kv("Firma türü",esc(f.seg))+kv("Vergi dairesi / no",esc([f.taxOffice,f.taxNo].filter(Boolean).join(" / ")))+kv("Web",f.web?'<a href="'+esc(/^https?:/.test(f.web)?f.web:"https://"+f.web)+'" target="_blank" rel="noopener">'+esc(f.web)+'</a>':"")+
      kv("Ödeme vadesi",f.term!=null&&f.term!==""?f.term+" gün":"")+kv("İskonto",f.disc?"%"+f.disc:"")+kv("Para birimi",cur)+kv("Teslim süresi",f.lead?f.lead+" gün":"")+(isSup(f)?kv("Sağladığı malzemeler",esc(f.cats.join(", "))):"")+
      kv("Bölümler",f.divs.length?esc(f.divs.map(divName).join(", ")):(f.kind!=="musteri"?"Tüm bölümler":""))+kv("Temsilci",esc(f.rep))+kv("Bilgi durumu",f.ver?esc(VER[f.ver]):"")+
      (f.srcs.length?kv("Kaynaklar",f.srcs.map(function(u){var ok=/^https?:\/\//i.test(u); return ok?'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(domainOf(u)||u)+'</a>':esc(u)}).join(", ")):"")+
      (f.note?'<div class="fm-note nocap">'+esc(f.note).replace(/\n/g,"<br>")+'</div>':'')+'</section>';
    // adresler
    h+='<section class="fm-box"><h3 class="nocap">Adresler ve konum <small>'+f.addrs.length+'</small></h3>'+(f.addrs.length?f.addrs.map(function(a){
      return '<div class="fm-ad"><div class="fm-adt"><b class="nocap">'+esc(a.label||"Adres")+'</b><span class="nocap">'+esc([a.addr,[a.zip,a.district].filter(Boolean).join(" "),a.city].filter(Boolean).join(", ")||"—")+'</span>'+(a.lat&&a.lng?'<small class="nocap">📍 '+esc(a.lat)+', '+esc(a.lng)+'</small>':'')+'</div>'+
      '<div class="fm-ada">'+(mapQ(a)?'<a class="nocap fm-mini" target="_blank" rel="noopener" href="'+esc(mapH(a))+'">'+ic("map")+'Haritada aç</a><a class="nocap fm-mini" target="_blank" rel="noopener" href="'+esc(dirH(a))+'">'+ic("dir")+'Yol tarifi</a>':'')+'</div></div>'}).join(""):'<div class="fm-se nocap">Adres eklenmemiş.</div>')+'</section>';
    h+='</div><div class="fm-col">';
    // zaman çizelgesi
    h+='<section class="fm-box"><h3 class="nocap">Aktivite zaman çizelgesi <small>'+f.log.length+'</small></h3>'+
      '<div class="fm-lgf"><div class="fm-lgt" role="group" aria-label="Tür">'+Object.keys(LOGT).map(function(k){return '<button type="button" data-flt="'+k+'" aria-pressed="'+(S.logT===k)+'"><span aria-hidden="true">'+LOGT[k][1]+'</span><span class="nocap">'+LOGT[k][0]+'</span></button>'}).join("")+'</div>'+
      '<textarea class="fm-in nocap" id="fmlgx" rows="2" placeholder="Ne konuşuldu, ne yapıldı?" aria-label="Aktivite notu"></textarea><div class="fm-lgr"><input class="fm-in" type="date" id="fmlgd" value="'+iso()+'" aria-label="Tarih"><button type="button" class="fm-btn" data-fact="logadd"><span class="nocap">Ekle</span></button></div></div>'+
      '<ol class="fm-tl">'+f.log.slice().sort(function(a,b){return (b.d||"")<(a.d||"")?-1:(b.d||"")>(a.d||"")?1:(b.ts||0)-(a.ts||0)}).map(function(l){var t=LOGT[l.t]||LOGX[l.t]||LOGT.not;
        return '<li class="t-'+esc(l.t||"not")+'"><i aria-hidden="true">'+t[1]+'</i><div><div class="fm-tlh nocap"><b>'+t[0]+'</b><span>'+trd(l.d)+(l.who?' · '+esc(l.who):'')+'</span><button type="button" class="fm-x" data-flogdel="'+esc(l.id)+'" aria-label="Kaydı sil">'+ic("x")+'</button></div><p class="nocap">'+esc(l.text||"").replace(/\n/g,"<br>")+'</p></div></li>'}).join("")+'</ol>'+(f.log.length?'':'<div class="fm-se nocap">Henüz kayıt yok.</div>')+'</section>';
    // siparişler
    if(isCust(f)){var O=ordersOf(f).sort(function(a,b){return ordDate(b)<ordDate(a)?-1:1}), op=O.filter(function(o){return !ordDone(o)}).length;
      h+='<section class="fm-box"><h3 class="nocap">Siparişler <small>'+O.length+' sipariş · '+op+' açık · '+nf(st.amt)+' ₺</small></h3>'+
        (cs&&cs.top.length?'<div class="fm-tpr"><span class="nocap">En çok alınan ürünler</span>'+cs.top.map(function(p){return '<div class="fm-tprr"><b class="nocap">'+esc(p.k)+'</b><span class="fm-tpbar"><i style="width:'+Math.max(3,Math.round(p.amt*100/(cs.top[0].amt||1)))+'%"></i></span><em class="nocap">'+nf(p.q)+' ad · '+bigMoney(p.amt)+'</em></div>'}).join("")+'</div>':'')+
        (O.length?'<div class="fm-ol">'+O.slice(0,S.oAll?999:20).map(function(o){var dn=ordDone(o), here=o._div===(window.__DIV||"rotil");
        return '<button type="button" class="fm-or fm-orb" data-fopo="'+esc(o._div)+':'+esc(o.id)+'" title="'+(here?'Siparişi aç':esc(divName(o._div))+' bölümüne geçip siparişi aç')+'"><span class="fm-orc nocap"><b>'+esc(o.code||o.nm||"Sipariş")+'</b><small>'+esc(divName(o._div))+' · '+trd(ordDate(o))+(o.dd?' · termin '+trd(o.dd):'')+'</small></span><span class="fm-orq nocap">'+nf(o.qty)+' ad · '+nf(ordAmt(o))+' ₺</span><em class="'+(dn?'ok':'op')+'">'+(dn?'Bitti':'Açık')+'</em>'+(here?'':'<span class="fm-orx nocap">↗</span>')+'</button>'}).join("")+'</div>'+(O.length>20&&!S.oAll?'<button type="button" class="nocap fm-more" data-fact="oall">+'+(O.length-20)+' sipariş daha</button>':''):'<div class="fm-se nocap">Bu firma adıyla sipariş bulunamadı. Siparişlerde farklı bir ad kullanılıyorsa “Düzenle → Diğer adlar” alanına ekle.</div>')+'</section>'}
    // teklifler
    if(isCust(f)){var Q=f.quotes.slice().sort(function(a,b){return (b.d||"")<(a.d||"")?-1:1}), SQ=slOf(f);
      h+='<section class="fm-box"><h3 class="nocap">Teklifler <small>'+(Q.length+SQ.length)+' teklif</small></h3>'+
        '<div class="fm-qf"><input class="fm-in nocap" id="fmqno" placeholder="Teklif no / konu" aria-label="Teklif no"><input class="fm-in" type="number" inputmode="decimal" id="fmqamt" placeholder="Tutar" aria-label="Tutar"><select class="fm-in" id="fmqcur" aria-label="Para birimi">'+Object.keys(CURS).map(function(c){return '<option value="'+c+'">'+CURS[c]+'</option>'}).join("")+'</select><input class="fm-in" type="date" id="fmqd" value="'+iso()+'" aria-label="Tarih"><button type="button" class="fm-btn" data-fact="qadd"><span class="nocap">Teklif ekle</span></button></div>'+
        (Q.length?'<div class="fm-ol">'+Q.map(function(q){return '<div class="fm-or"><span class="fm-orc nocap"><b>'+esc(q.no||"Teklif")+'</b><small>'+trd(q.d)+(q.who?' · '+esc(q.who):'')+(q.note?' · '+esc(q.note):'')+'</small></span><span class="fm-orq nocap">'+(q.amt?money(q.amt,q.cur):'—')+'</span>'+
          '<select class="fm-in fm-qst q-'+esc(q.st||"bekliyor")+'" data-fqst="'+esc(q.id)+'" aria-label="Teklif durumu">'+Object.keys(QST).map(function(k){return '<option value="'+k+'"'+((q.st||"bekliyor")===k?' selected':'')+'>'+QST[k]+'</option>'}).join("")+'</select><button type="button" class="fm-x" data-fqdel="'+esc(q.id)+'" aria-label="Teklifi sil">'+ic("x")+'</button></div>'}).join("")+'</div>':'')+
        (SQ.length?'<div class="fm-sqh nocap">Satış ekranındaki teklif ve siparişler</div><div class="fm-ol">'+SQ.slice(0,10).map(function(o){var t=0; (o.lines||[]).forEach(function(l){t+=(+l.qty||0)*(+l.price||0)}); return '<button type="button" class="fm-or fm-orb" data-fsl="1"><span class="fm-orc nocap"><b>'+esc(o.ref||"Satış")+'</b><small>'+trd(poDate(o))+' · '+(o.lines||[]).length+' kalem</small></span><span class="fm-orq nocap">'+money(t,o.cur)+'</span><em class="'+(o.status==="done"?'ok':o.status==="cancel"?'':'op')+'">'+esc(SLST[o.status||"rfq"]||o.status)+'</em></button>'}).join("")+'</div>':'')+
        (!Q.length&&!SQ.length?'<div class="fm-se nocap">Henüz teklif yok. Teklif ekleyince aday kartı “Teklif verildi” aşamasına geçer.</div>':'')+'</section>'}
    if(isSup(f)){var P=posOf(f).sort(function(a,b){return poDate(b)<poDate(a)?-1:1});
      h+='<section class="fm-box"><h3 class="nocap">Satın alma siparişleri ve teklifler <small>'+P.length+' kayıt</small></h3>'+(P.length?'<div class="fm-ol">'+P.slice(0,30).map(function(p){var s=p.status||"rfq";
        return '<div class="fm-or"><span class="fm-orc nocap"><b>'+esc(p.no||p.code||((p.lines||[])[0]||{}).name||"Kayıt")+'</b><small>'+trd(poDate(p))+' · '+(p.lines||[]).length+' kalem</small></span><span class="fm-orq nocap">'+nf(poTot(p))+' '+({USD:"$",EUR:"€"}[p.cur]||"₺")+'</span><em class="'+(s==="recv"||s==="done"?'ok':'op')+'">'+(PST[s]||s)+'</em></div>'}).join("")+'</div>':'<div class="fm-se nocap">Bu tedarikçiye ait satın alma kaydı yok.</div>')+'</section>'}
    h+='</div></div></div>';
    return h;
  }
  var SLST={rfq:"Satış teklifi",sent:"Teklif gönderildi",po:"Satış siparişi",partial:"Kısmen sevk",done:"Sevk edildi",cancel:"İptal"};
  function slOf(f){var ks=keysOf(f); return S.sls.filter(function(o){return o.supName&&ks[nkey(o.supName)]})}
  function isoAddD(n){return iso(new Date(Date.now()+n*864e5))}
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
      (f.kind==="tedarikci"?'<label class="fm-ck w2"><input type="checkbox" data-fe="active"'+(f.active?' checked':'')+'><span class="nocap">Aktif firma</span></label>':'')+'</div></section>';
    var R=reps();
    h+='<section class="fm-box"><h3 class="nocap">CRM</h3><div class="fm-fg">'+
      '<label class="fm-f"><span class="nocap">Aşama</span><select class="fm-in" data-fe="stage"'+(f.kind==="tedarikci"?' disabled':'')+'>'+STG.map(function(x){return '<option value="'+x[0]+'"'+(f.stage===x[0]?' selected':'')+'>'+esc(x[1])+'</option>'}).join("")+'</select>'+(f.kind==="tedarikci"?'<small class="nocap">Tedarikçiler satış hunisinde yer almaz.</small>':'')+'</label>'+
      '<label class="fm-f"><span class="nocap">Temsilci</span><input class="fm-in nocap" data-fe="rep" list="fmreps" value="'+esc(f.rep||"")+'" placeholder="Firmayla ilgilenen kişi"><datalist id="fmreps">'+Object.keys(R).map(function(k){return '<option value="'+esc(R[k])+'">'}).join("")+'</datalist></label>'+
      inp("seg","Firma türü",f.seg,"Distribütör, toptancı, perakende…")+
      '<label class="fm-f"><span class="nocap">Bilgi doğrulama</span><select class="fm-in" data-fe="ver"><option value="">—</option>'+Object.keys(VER).map(function(k){return '<option value="'+k+'"'+(f.ver===k?' selected':'')+'>'+VER[k]+'</option>'}).join("")+'</select></label>'+
      inp("srcs","Kaynaklar",(f.srcs||[]).join(" "),"Bilginin alındığı linkler, boşlukla","","w2")+'</div></section>';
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
      if(k==="tags"||k==="cats"||k==="aliases")v=String(v).split(",").map(function(x){return x.trim()}).filter(Boolean);
      if(k==="srcs")v=String(v).split(/[\s,]+/).map(function(x){return x.trim()}).filter(Boolean);
      if(k==="stage"&&e.disabled)return; f[k]=v});
    if(f.kind==="tedarikci")f.stage=""; else{if(!STGN[f.stage])f.stage="aday"; f.active=f.stage!=="pasif"}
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
  /* araştırılmış firma listesi anahtarları (CSV başlığı ya da JSON alanı) — önce birebir eşleşir */
  var HDRX={"ad":"name","firma adi":"name","kisa ad":"short","kisaad":"short","tur":"seg","il":"city","ilce":"district","adres":"addr","lat":"lat","enlem":"lat","lng":"lng","lon":"lng","boylam":"lng","tel":"phone","telefon":"phone","eposta":"email","e posta":"email","email":"email","web":"web","website":"web","kaynaklar":"srcs","kaynak":"srcs","dogrulama":"ver","not":"note","notlar":"note"};
  function toRecs(rows){
    if(!rows.length)return [];
    var h=rows[0].map(fold), map={}, hasH=false;
    h.forEach(function(x,i){if(HDRX[x]&&map[HDRX[x]]==null){map[HDRX[x]]=i; hasH=true}});
    h.forEach(function(x,i){if(HDRX[x])return; Object.keys(HDR).forEach(function(k){if(map[k]==null&&HDR[k].test(x)){map[k]=i; hasH=true}})});
    if(!hasH)map={name:0,kind:1}; if(map.name==null)map.name=0;
    var out=rows.slice(hasH?1:0).map(function(r){var o={}; Object.keys(map).forEach(function(k){o[k]=String(r[map[k]]==null?"":r[map[k]]).trim()}); return o}).filter(function(o){return o.name&&o.name.length>1});
    out.forEach(function(o){
      if(o.seg&&!o.kind&&/^(alici|satici|alici satici|alici ve satici|musteri|tedarikci|ikisi)$/.test(fold(o.seg))){o.kind=o.seg; o.seg=""}
      if(o.phone&&!o.mobile){var ph=o.phone.split(/\s*[\/,;|]\s*/).filter(Boolean); if(ph.length>1){o.phone=ph[0]; o.mobile=ph[1]}}
      if(o.email)o.email=o.email.split(/[\s,;|]+/)[0];
      if(o.ver){var v=fold(o.ver); o.ver=/^(tam|dogru|evet|ok)/.test(v)?"tam":/^kismi/.test(v)?"kismi":/^eksik|^yok|^hayir/.test(v)?"eksik":""}
      if(o.lat)o.lat=String(o.lat).replace(",","."); if(o.lng)o.lng=String(o.lng).replace(",",".");
      if(!/^-?\d{1,3}(\.\d+)?$/.test(o.lat||"")||!/^-?\d{1,3}(\.\d+)?$/.test(o.lng||"")){o.lat="";o.lng=""}
    });
    out.crm=["seg","ver","srcs","web","lat","short"].some(function(k){return map[k]!=null});
    return out;
  }
  /* JSON: dizi ya da {firmalar|firms|data:[…]}; dizi değerleri " | " ile birleşir */
  function jsonRows(txt){
    var j=JSON.parse(String(txt||"").replace(/^\uFEFF/,"")), a=Array.isArray(j)?j:(j&&(j.firmalar||j.firms||j.data||j.items))||[];
    if(!Array.isArray(a))throw new Error("dizi bulunamadı");
    var keys=[]; a.forEach(function(o){if(o&&typeof o==="object")Object.keys(o).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k)})});
    return [keys].concat(a.filter(function(o){return o&&typeof o==="object"}).map(function(o){return keys.map(function(k){var v=o[k]; return v==null?"":Array.isArray(v)?v.join(" | "):typeof v==="object"?JSON.stringify(v):String(v)})}));
  }
  function kindOf(s){s=fold(s); if(/alici/.test(s)&&/satici/.test(s))return "ikisi"; if(/satici|tedarik/.test(s))return "tedarikci"; if(/alici|musteri/.test(s))return "musteri"; return ""}
  function guessDiv(n){n=fold(n); if(/otomotiv|yedek|rotil/.test(n))return "rotil"; if(/baglanti|lanti|elemanlari|civata/.test(n))return "civata"; if(/kapi|aksesuar|rozet/.test(n))return "rozet"; if(/tedari|satici/.test(n))return "*"; return S.div||(window.__DIV||"rotil")}
  function impAddGroup(name,recs){
    var kinds={}; recs.forEach(function(r){var k=kindOf(r.kind); if(k)kinds[k]=(kinds[k]||0)+1});
    var kd=Object.keys(kinds).sort(function(a,b){return kinds[b]-kinds[a]})[0]||(/tedarik/.test(fold(name))?"tedarikci":"musteri");
    var dv=guessDiv(name); if(dv==="*"&&kd==="musteri")dv=window.__DIV||"rotil"; if(kd==="tedarikci"&&/tedari/.test(fold(name)))dv="*";
    S.imp.groups.push({id:uid(),name:name,recs:recs,kind:kd,div:dv,stage:recs.crm&&kd!=="tedarikci"?"aday":"musteri"});
  }
  /* benzer ad: biri diğerinin kelime başından öneki (ör. "genel oto" ~ "genel otomotiv") */
  function simKey(k,ex){var a=k.split(" "); if(!a[0]||a[0].length<3)return null; var best=null;
    Object.keys(ex).forEach(function(e){if(best||e===k)return; var b=e.split(" "); if(b[0]!==a[0]&&!(a[0].length>=4&&b[0].indexOf(a[0])===0)&&!(b[0].length>=4&&a[0].indexOf(b[0])===0))return;
      var s1=a.join(" "), s2=b.join(" "); if(s1.indexOf(s2)===0||s2.indexOf(s1)===0||(a.length>1&&b.length>1&&a[1].slice(0,3)===b[1].slice(0,3)))best=ex[e]}); return best}
  var FILL=["phone","mobile","email","city","district","addr","contact","taxNo","taxOffice","short","seg","web","lat","lng","ver","srcs","note"];
  function lacks(f,r){var m=mainC(f)||{}, a=addr0(f)||{}, L=[];
    if(r.phone&&!m.phone&&!m.mobile)L.push("tel"); if(r.email&&!m.email)L.push("e-posta"); if((r.city||r.addr)&&!a.city&&!a.addr)L.push("adres"); if(r.lat&&!(a.lat&&a.lng))L.push("konum");
    if(r.web&&!f.web)L.push("web"); if(r.seg&&!f.seg)L.push("tür"); if(r.srcs&&!f.srcs.length)L.push("kaynak"); if(r.ver&&!f.ver)L.push("doğrulama"); if(r.taxNo&&!f.taxNo)L.push("vergi no"); return L}
  function impPlan(){
    var ex={}; all().forEach(function(f){Object.keys(keysOf(f)).forEach(function(k){if(!ex[k])ex[k]=f})});
    var plan={}, order=[];
    (S.imp?S.imp.groups:[]).forEach(function(g){g.recs.forEach(function(r){
      var k=nkey(r.name); if(!k)return; var kind=kindOf(r.kind)||g.kind, dv=g.div==="*"?"":g.div;
      var p=plan[k]; if(!p){p=plan[k]={key:k,rec:Object.assign({},r),kinds:{},divs:{},files:{},ex:ex[k]||null,sim:ex[k]?null:simKey(k,ex),dup:0,stage:g.stage}; order.push(k)} else p.dup++;
      p.kinds[kind]=1; if(dv)p.divs[dv]=1; p.files[g.name]=1; if(g.stage==="musteri")p.stage="musteri";
      FILL.forEach(function(f){if(r[f]&&!p.rec[f])p.rec[f]=r[f]});
    })});
    var dec=(S.imp&&S.imp.dec)||{};
    return order.map(function(k){var p=plan[k]; p.dec=dec[k]||(p.ex?"merge":"add"); var tg=p.dec==="merge"?(p.ex||p.sim):null; p.tg=tg;
      var kd=mergeKind(tg?tg.kind:"",Object.keys(p.kinds));
      var nd=Object.keys(p.divs), add=tg?nd.filter(function(d){return tg.divs.indexOf(d)<0}):nd, kch=!!tg&&tg.kind!==kd;
      p.kind=kd; p.newDivs=add; p.fills=tg?lacks(tg,p.rec):[]; p.kindCh=kch; p.change=p.dec!=="skip"&&(!tg||add.length>0||kch||p.fills.length>0); return p});
  }
  function mergeKind(a,list){var c=a==="musteri"||a==="ikisi", s=a==="tedarikci"||a==="ikisi"; list.forEach(function(k){if(k==="musteri"||k==="ikisi")c=true; if(k==="tedarikci"||k==="ikisi")s=true}); return c&&s?"ikisi":s?"tedarikci":"musteri"}
  function impHtml(){
    var I=S.imp, P=impPlan(), nNew=P.filter(function(p){return p.dec==="add"}).length, nUp=P.filter(function(p){return p.tg&&p.change}).length, nSame=P.filter(function(p){return p.tg&&!p.change}).length, nSkip=P.filter(function(p){return p.dec==="skip"}).length, nSim=P.filter(function(p){return p.sim}).length, nDup=P.reduce(function(s,p){return s+p.dup},0), nVer=P.filter(function(p){return p.rec.ver==="kismi"||p.rec.ver==="eksik"}).length;
    var h='<div class="fm-card fm-imp"><div class="fm-ch"><button type="button" class="fm-back" data-fact="back" aria-label="Geri">'+ic("back")+'<span class="nocap">Firmalar</span></button>'+
      '<div class="fm-cht"><div><h1 class="nocap">Firma listesi içe aktar</h1><p class="nocap">Excel (.xlsx), CSV, JSON ya da yapıştırılan liste. Araştırılmış firma listesi için sütunlar: <code>ad, kisa_ad, tur, il, ilce, adres, lat, lng, tel, eposta, web, kaynaklar, dogrulama, not</code>. Muhasebe cari listesinde “Alıcı/Satıcı” sütunu varsa tür oradan alınır.</p></div></div></div>';
    h+='<section class="fm-box"><div class="fm-drop"><label class="fm-btn">'+ic("up")+'<span class="nocap">Dosya seç</span><input type="file" id="fmfile" accept=".xlsx,.csv,.txt,.json,text/csv,application/json" multiple hidden></label><span class="nocap">Birden çok dosya seçebilirsin. Telefon, e-posta, il, ilçe, adres, yetkili, vergi no sütunları varsa onlar da alınır.</span></div>'+
      '<details class="fm-paste"><summary class="nocap">Ya da listeyi yapıştır</summary><textarea class="fm-in nocap" id="fmpaste" rows="5" placeholder="Her satıra bir firma. İstersen sekme ya da ; ile tür ekle: ABC Otomotiv;Alıcı"></textarea><button type="button" class="fm-btn ghost" data-fact="paste"><span class="nocap">Listeye ekle</span></button></details>'+
      (I.err?'<div class="fm-msg bad nocap">'+esc(I.err)+'</div>':'')+'</section>';
    if(I.groups.length){
      h+='<section class="fm-box"><h3 class="nocap">Dosyalar</h3>'+I.groups.map(function(g){
        return '<div class="fm-ig"><div class="fm-igt"><b class="nocap">'+esc(g.name)+'</b><small class="nocap">'+g.recs.length+' satır</small></div>'+
        '<label class="fm-f"><span class="nocap">Tür</span><select class="fm-in" data-fig="'+g.id+':kind"><option value="musteri"'+(g.kind==="musteri"?' selected':'')+'>Müşteri (Alıcı)</option><option value="tedarikci"'+(g.kind==="tedarikci"?' selected':'')+'>Tedarikçi (Satıcı)</option><option value="ikisi"'+(g.kind==="ikisi"?' selected':'')+'>İkisi</option></select></label>'+
        '<label class="fm-f"><span class="nocap">Bölüm</span><select class="fm-in" data-fig="'+g.id+':div"><option value="*"'+(g.div==="*"?' selected':'')+'>Tüm bölümler</option>'+DIVS().map(function(d){return '<option value="'+d.id+'"'+(g.div===d.id?' selected':'')+'>'+esc(d.name)+'</option>'}).join("")+'</select></label>'+
        '<label class="fm-f"><span class="nocap">Yeni kayıtların aşaması</span><select class="fm-in" data-fig="'+g.id+':stage"'+(g.kind==="tedarikci"?' disabled':'')+'>'+STG.slice(0,4).map(function(x){return '<option value="'+x[0]+'"'+(g.stage===x[0]?' selected':'')+'>'+esc(x[1])+'</option>'}).join("")+'</select></label>'+
        '<button type="button" class="fm-x" data-figdel="'+g.id+'" aria-label="Çıkar">'+ic("x")+'</button></div>'}).join("")+'</section>';
      h+='<section class="fm-box"><h3 class="nocap">Önizleme</h3><div class="fm-ist">'+
        '<div><b>'+P.length+'</b><span class="nocap">farklı firma</span></div><div class="ok"><b>'+nNew+'</b><span class="nocap">yeni eklenecek</span></div><div class="up"><b>'+nUp+'</b><span class="nocap">mevcut kayıtla birleşecek</span></div><div><b>'+nSame+'</b><span class="nocap">zaten var, değişiklik yok</span></div>'+(nSim?'<div class="sim"><b>'+nSim+'</b><span class="nocap">benzer adlı kayıt var, kontrol et</span></div>':'')+(nDup?'<div><b>'+nDup+'</b><span class="nocap">listede tekrar eden satır</span></div>':'')+(nSkip?'<div><b>'+nSkip+'</b><span class="nocap">atlanacak</span></div>':'')+(nVer?'<div class="ver"><b>'+nVer+'</b><span class="nocap">bilgisi doğrulanmamış</span></div>':'')+'</div>'+
        '<p class="fm-pp nocap">Aynı ad (ünvan ekleri ve Türkçe harfler yok sayılarak) zaten kayıtlıysa yeni kart açılmaz; sadece boş alanlar doldurulur, mevcut bilgi silinmez. Her satırda ne yapılacağını değiştirebilirsin.</p>'+
        '<div class="fm-il">'+P.slice(0,S.imp.all?5000:300).map(function(p){
          var r=p.rec, st=p.dec==="skip"?'<em class="nocap">Atlanacak</em>':!p.tg?'<em class="ok nocap">Yeni'+(p.kind!=="tedarikci"?' · '+esc(STGN[p.stage==="musteri"?"musteri":p.stage]?STGN[p.stage].n:""):'')+'</em>':p.change?'<em class="up nocap">Birleşecek'+(p.newDivs.length?' +'+esc(p.newDivs.map(divName).join(", ")):'')+(p.fills.length?' · +'+esc(p.fills.join(", ")):'')+(p.kindCh?' · '+KIND[p.kind]:'')+'</em>':'<em class="nocap">Var, değişiklik yok</em>';
          var ex=p.ex||p.sim, info=[[r.district,r.city].filter(Boolean).join(" / "),r.phone,r.email,domainOf(r.web)].filter(Boolean).join(" · ");
          return '<div class="fm-ir'+(p.sim&&!p.ex?' sim':'')+'"><span class="fm-irn nocap"><b>'+esc(r.short||shortOf(r.name))+(r.ver==="kismi"||r.ver==="eksik"?' <span class="fm-vb nocap">bilgi doğrulanmadı</span>':'')+'</b><small>'+esc(r.name)+(p.dup?' · listede '+(p.dup+1)+' kez':'')+'</small>'+(info?'<small>'+esc(info)+'</small>':'')+
            (p.ex?'<small class="fm-irm">Kayıtlı: '+esc(p.ex.name)+'</small>':p.sim?'<small class="fm-irm sim">Benzer kayıt: '+esc(p.sim.name)+' — aynı firmaysa “Birleştir” seç</small>':'')+'</span>'+
            '<span class="fm-bd">'+(p.kind!=="musteri"?'<span class="fm-kb k-'+p.kind+'">'+KIND[p.kind]+'</span>':'')+Object.keys(p.divs).map(function(d){return '<span class="fm-db d-'+d+'">'+esc(divName(d))+'</span>'}).join("")+'</span>'+st+
            '<select class="fm-in fm-idec" data-fidec="'+esc(p.key)+'" aria-label="'+esc(r.name)+' için işlem"><option value="add"'+(p.dec==="add"?' selected':'')+'>Yeni ekle</option>'+(ex?'<option value="merge"'+(p.dec==="merge"?' selected':'')+'>Birleştir</option>':'')+'<option value="skip"'+(p.dec==="skip"?' selected':'')+'>Atla</option></select></div>'}).join("")+'</div>'+
        (P.length>300&&!S.imp.all?'<button type="button" class="nocap fm-more" data-fact="impall">Tüm satırları göster ('+P.length+')</button>':'')+
        '<div class="fm-save"><span class="fm-sm nocap" id="fmism">'+esc(I.msg||"")+'</span><button type="button" class="fm-btn ghost" data-fact="impclr"><span class="nocap">Temizle</span></button><button type="button" class="fm-btn" data-fact="impgo"'+(nNew+nUp?'':' disabled')+'><span class="nocap">'+(nNew+nUp?(nNew+nUp)+' firmayı aktar':'Aktarılacak değişiklik yok')+'</span></button></div></section>';
    }
    return h+'</div>';
  }
  function impFiles(files){
    var L=[].slice.call(files||[]); S.imp.err="";
    return L.reduce(function(pr,f){return pr.then(function(){
      var isX=/\.xlsx$/i.test(f.name), isJ=/\.json$/i.test(f.name);
      return (isX?f.arrayBuffer().then(xlsxRows):f.text().then(function(t){return isJ||/^\s*[\[{]/.test(t)?jsonRows(t):csvRows(t)})).then(function(rows){var h0=(rows[0]||[]).map(function(x){return fold(String(x||""))}); if(h0.some(function(x){return /firma.?sayisi|kaynakli.?sayisi/.test(x)}))throw new Error("bu dosya il özeti, firma listesi değil; firmalar.csv dosyasını seç"); var r=toRecs(rows); if(!r.length)throw new Error("boş"); if(r.every(function(x){return /^[\d.,\s]+$/.test(String(x.name||""))}))throw new Error("firma adı sütunu bulunamadı, adlar sayı gibi görünüyor"); impAddGroup(f.name.replace(/\.[^.]+$/,"").replace(/^[0-9a-f]{6,}-/i,"").replace(/_/g," "),r)}).catch(function(e){S.imp.err=(S.imp.err?S.imp.err+" · ":"")+f.name+": okunamadı ("+(e&&e.message||e)+")"});
    })},Promise.resolve()).then(paint);
  }
  function impGo(){
    var P=impPlan().filter(function(p){return p.change}), n=0, fails=0; if(!P.length)return;
    var btn=document.querySelector('[data-fact="impgo"]'); if(btn)btn.disabled=true;
    var jobs=P.map(function(p){
      var f;
      if(p.tg){f=norm(Object.assign({},p.tg),p.tg._col); f._col=p.tg._col; f.kind=p.kind; p.newDivs.forEach(function(d){if(f.divs.indexOf(d)<0)f.divs.push(d)}); if(p.sim&&!p.ex)f.aliases=(f.aliases||[]).concat([p.rec.name]); fill(f,p.rec)}
      else{var stg=p.kind==="tedarikci"?"":(STGN[p.stage]?p.stage:"musteri"); f=norm({name:p.rec.name,kind:p.kind,divs:Object.keys(p.divs),src:"ice-aktar",stage:stg,active:true,rep:""},colFor(p.kind)); f._col=null; f.id=null; if(stg==="aday")f.born="aday"; if(p.rec.short)f.short=p.rec.short; fill(f,p.rec)}
      return saveFirm(f).then(function(){n++},function(){fails++});
    });
    S.imp.msg="Yazılıyor…"; var sm=$("fmism"); if(sm)sm.textContent=S.imp.msg;
    Promise.all(jobs).then(function(){S.msg=n+" firma aktarıldı"+(fails?", "+fails+" kayıt yazılamadı":"")+"."; S.imp=null; S.view="list"; paint()});
  }
  function fill(f,r){
    if((r.contact||r.phone||r.mobile||r.email)&&!f.contacts.length)f.contacts.push({id:uid(),name:r.contact||"",role:"",phone:r.phone||"",mobile:r.mobile||"",email:r.email||"",note:"",main:true});
    if((r.addr||r.city||r.district)&&!f.addrs.length)f.addrs.push({id:uid(),label:"Merkez",addr:r.addr||"",district:r.district||"",city:r.city||"",zip:"",lat:"",lng:""});
    if(r.taxNo&&!f.taxNo)f.taxNo=r.taxNo; if(r.taxOffice&&!f.taxOffice)f.taxOffice=r.taxOffice;
    var m=mainC(f); if(m){if(r.phone&&!m.phone&&!m.mobile)m.phone=r.phone; if(r.mobile&&!m.mobile)m.mobile=r.mobile; if(r.email&&!m.email)m.email=r.email}
    var a=addr0(f); if(a){if(r.city&&!a.city)a.city=r.city; if(r.district&&!a.district)a.district=r.district; if(r.addr&&!a.addr)a.addr=r.addr; if(r.lat&&r.lng&&!(a.lat&&a.lng)){a.lat=r.lat; a.lng=r.lng}}
    else if(r.lat&&r.lng)f.addrs.push({id:uid(),label:"Merkez",addr:"",district:"",city:"",zip:"",lat:r.lat,lng:r.lng});
    if(r.web&&!f.web)f.web=r.web; if(r.seg&&!f.seg)f.seg=r.seg; if(r.ver&&!f.ver)f.ver=r.ver;
    if(r.srcs&&!f.srcs.length)f.srcs=String(r.srcs).split(/[\s|,;]+/).filter(function(u){return u&&u!=="|"});
    if(r.note){if(!f.note)f.note=r.note; else if(f.note.indexOf(r.note)<0)f.note+="\n"+r.note}
  }

  /* ---------- Excel'e aktar (.xlsx, harici kütüphane yok: sıkıştırmasız zip) ---------- */
  function crc32(u8){var t=crc32.t; if(!t){t=crc32.t=[]; for(var n=0;n<256;n++){var c=n; for(var k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1); t[n]=c>>>0}}
    var c2=0xFFFFFFFF; for(var i=0;i<u8.length;i++)c2=t[(c2^u8[i])&255]^(c2>>>8); return (c2^0xFFFFFFFF)>>>0}
  function zipBlob(files){
    var enc=new TextEncoder(), parts=[], cd=[], off=0;
    files.forEach(function(f){var nm=enc.encode(f.name), data=enc.encode(f.text), crc=crc32(data), sz=data.length;
      var lh=new Uint8Array(30+nm.length), dv=new DataView(lh.buffer); dv.setUint32(0,0x04034b50,true); dv.setUint16(4,20,true); dv.setUint16(6,0x0800,true); dv.setUint16(12,0x0021,true); dv.setUint32(14,crc,true); dv.setUint32(18,sz,true); dv.setUint32(22,sz,true); dv.setUint16(26,nm.length,true); lh.set(nm,30); parts.push(lh,data);
      var ch=new Uint8Array(46+nm.length), cv=new DataView(ch.buffer); cv.setUint32(0,0x02014b50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true); cv.setUint16(8,0x0800,true); cv.setUint16(14,0x0021,true); cv.setUint32(16,crc,true); cv.setUint32(20,sz,true); cv.setUint32(24,sz,true); cv.setUint16(28,nm.length,true); cv.setUint32(42,off,true); ch.set(nm,46); cd.push(ch); off+=lh.length+sz});
    var cs=0; cd.forEach(function(c){cs+=c.length}); var end=new Uint8Array(22), ev=new DataView(end.buffer); ev.setUint32(0,0x06054b50,true); ev.setUint16(8,files.length,true); ev.setUint16(10,files.length,true); ev.setUint32(12,cs,true); ev.setUint32(16,off,true);
    return new Blob(parts.concat(cd,[end]),{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  }
  function xe(v){return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
  function colL(i){var s=""; i++; while(i>0){var m=(i-1)%26; s=String.fromCharCode(65+m)+s; i=Math.floor((i-1)/26)} return s}
  function xlsxOf(name,heads,rows,widths){
    var sd='<row r="1">'+heads.map(function(h,i){return '<c r="'+colL(i)+'1" t="inlineStr" s="1"><is><t>'+xe(h)+'</t></is></c>'}).join("")+'</row>';
    rows.forEach(function(r,ri){var rn=ri+2; sd+='<row r="'+rn+'">'+r.map(function(v,i){if(v===""||v==null)return ""; if(typeof v==="number"&&isFinite(v))return '<c r="'+colL(i)+rn+'"><v>'+v+'</v></c>'; return '<c r="'+colL(i)+rn+'" t="inlineStr"><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'}).join("")+'</row>'});
    var X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var sheet=X+'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map(function(w,i){return '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>'}).join("")+'</cols><sheetData>'+sd+'</sheetData><autoFilter ref="A1:'+colL(heads.length-1)+(rows.length+1)+'"/></worksheet>';
    var ct=X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>';
    var rels=X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    var wb=X+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="'+xe(name)+'" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\''+xe(name)+'\'!$A$1:$'+colL(heads.length-1)+'$'+(rows.length+1)+'</definedName></definedNames></workbook>';
    var wbr=X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var st=X+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFEDE8"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>';
    return zipBlob([{name:"[Content_Types].xml",text:ct},{name:"_rels/.rels",text:rels},{name:"xl/workbook.xml",text:wb},{name:"xl/_rels/workbook.xml.rels",text:wbr},{name:"xl/styles.xml",text:st},{name:"xl/worksheets/sheet1.xml",text:sheet}]);
  }
  var dlApi=null; try{if(window.claude&&window.claude.use)window.claude.use("downloads").then(function(d){dlApi=d||null}).catch(function(){})}catch(e){}
  function saveBlob(blob,fn){
    if(dlApi)return dlApi.save({filename:fn,data:blob});
    return new Promise(function(res){var u=URL.createObjectURL(blob), a=document.createElement("a"); a.href=u; a.download=fn; document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(u); a.remove(); res()},800)});
  }
  function exportRows(L){
    var su=sums();
    var H=["ad","kisa_ad","tur","asama","firma_turu","il","ilce","adres","lat","lng","yetkili","tel","cep","eposta","web","temsilci","bolumler","etiketler","vergi_dairesi","vergi_no","vade_gun","siparis_sayisi","toplam_ciro_tl","son_siparis","son_temas","sonraki_adim","sonraki_adim_tarihi","acik_teklif_tl","dogrulama","kaynaklar","not"];
    var R=L.map(function(f){var c=mainC(f)||{}, a=addr0(f)||{}, s=isCust(f)?(su[f.id]||{}):stats(f), nt=openTasks(f)[0]||{}, qo=0; f.quotes.forEach(function(q){if(q.st!=="red"&&q.st!=="kabul"&&(q.cur||"TRY")==="TRY")qo+=+q.amt||0});
      return [f.name,f.short,KIND[f.kind]||"",f.stage?STGN[f.stage].n:"",f.seg,a.city||"",a.district||"",a.addr||"",a.lat?+a.lat:"",a.lng?+a.lng:"",c.name||"",c.phone||"",c.mobile||"",c.email||"",f.web,f.rep,f.divs.map(divName).join(", "),f.tags.join(", "),f.taxOffice,f.taxNo,
        f.term!=null&&f.term!==""?+f.term:"",s.n||0,Math.round(s.amt||0),s.last||"",lastTouch(f),nt.text||"",nt.d||"",qo||"",f.ver?VER[f.ver]:"",f.srcs.join(" "),f.note||""]});
    return {H:H,R:R};
  }
  function exportXlsx(){
    var L=S.mode==="kanban"?filtered(true):S.mode==="panel"?all().filter(function(f){return S.tab==="hepsi"||(S.tab==="musteri"?isCust(f):isSup(f))}):filtered(false);
    if(!L.length){flash("Aktarılacak firma yok"); return}
    var x=exportRows(L), fn="firmalar-"+iso()+".xlsx";
    var w=[34,22,12,16,16,14,14,36,10,10,20,16,16,26,22,14,18,18,16,14,9,10,14,12,12,30,14,14,14,30,40];
    saveBlob(xlsxOf("Firmalar",x.H,x.R,w),fn).then(function(){flash(L.length+" firma indirildi: "+fn)},function(e){flash((e&&e.code==="declined")?"İndirme iptal edildi.":"İndirilemedi, tekrar dene.")});
  }

  /* ---------- çizim ---------- */
  function paint(){
    var W=$("firms"); if(!W||W.hidden)return;
    var y=window.scrollY;
    W.classList.toggle("fm-yeni",R.getAttribute("data-yeni")==="b");
    var ae=document.activeElement; if(ae&&ae!==document.body&&W.contains(ae)){if(ae.dataset.kid&&!S._focusK)S._focusK=ae.dataset.kid; else if(ae.dataset.kmv)S._focusB='[data-kmv="'+ae.dataset.kmv+'"]'; else if(ae.dataset.fstg)S._focusB='[data-fstg="'+ae.dataset.fstg+'"]'}
    S._sig=(S._sig||0)+1; W.innerHTML='<div class="fm">'+(S.view==="card"?cardHtml():S.view==="imp"?impHtml():listPage())+'</div>';
    var sp=W.querySelector(".fm-stp"), sa=sp&&sp.querySelector('[aria-pressed="true"]'); if(sp&&sa&&sp.scrollWidth>sp.clientWidth)sp.scrollLeft=Math.max(0,sa.offsetLeft-sp.offsetLeft-40);
    if(S._focusB){var fb=W.querySelector(S._focusB); S._focusB=""; if(fb&&!fb.disabled)try{fb.focus({preventScroll:true})}catch(e){}}
    if(S._focusK){var kc=W.querySelector('.fm-kcard[data-kid="'+S._focusK.replace(/"/g,"")+'"]'); S._focusK=""; if(kc)try{kc.focus({preventScroll:true}); kc.scrollIntoView({block:"nearest",inline:"nearest"})}catch(e){}}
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
    if(t.dataset.ftk!=null){var f5=byId(S.cur); if(!f5)return; var tk=f5.tasks.filter(function(q){return q.id===t.dataset.ftk})[0]; if(!tk)return; tk.done=t.checked; tk.doneAt=t.checked?iso():"";
      if(t.checked)f5.log.push({id:uid(),t:"not",d:iso(),who:me(),text:"Görev tamamlandı: "+(tk.text||"takip"),ts:Date.now()}); saveFirm(f5); S._keepY=1; paint(); return}
    if(t.dataset.ftdone){var pp=t.dataset.ftdone.split(":"), f6=byId(pp[0]); if(!f6)return; var tk2=f6.tasks.filter(function(q){return q.id===pp[1]})[0]; if(!tk2)return; tk2.done=true; tk2.doneAt=iso();
      f6.log.push({id:uid(),t:"not",d:iso(),who:me(),text:"Görev tamamlandı: "+(tk2.text||"takip"),ts:Date.now()}); saveFirm(f6); flash("Yapıldı: "+(tk2.text||"takip")); S._keepY=1; paint(); return}
    if(t.dataset.fqst){var f7=byId(S.cur); if(!f7)return; var q7=f7.quotes.filter(function(q){return q.id===t.dataset.fqst})[0]; if(!q7)return; q7.st=t.value;
      f7.log.push({id:uid(),t:"teklif",d:iso(),who:me(),text:(q7.no||"Teklif")+": "+QST[q7.st],ts:Date.now()});
      if(q7.st==="kabul"&&f7.stage!=="musteri")setStage(f7,"musteri","teklif kabul edildi"); else saveFirm(f7); S._keepY=1; paint(); return}
    if(t.dataset.fidec){S.imp.dec[t.dataset.fidec]=t.value; S._keepY=1; paint(); return}
    if(t.dataset.fcmain!=null&&S.edit){readEdit(); S.edit.contacts.forEach(function(c,i){c.main=i===+t.dataset.fcmain})}
  });
  document.addEventListener("keydown",function(e){var t=e.target; if(!t.classList)return;
    if((e.key==="Enter"||e.key===" ")&&(t.classList.contains("fm-row")||t.classList.contains("fm-kcard"))){e.preventDefault(); t.click(); return}
    if(t.classList.contains("fm-kcard")&&e.altKey&&(e.key==="ArrowRight"||e.key==="ArrowLeft")){e.preventDefault(); var f=byId(t.dataset.kid); if(!f)return; var ni=STGN[f.stage].i+(e.key==="ArrowRight"?1:-1); if(STG[ni]){setStage(f,STG[ni][0]); S._focusK=f.id; S._keepY=1; paint(); flash(f.short+" → "+STG[ni][1])}}
  });
  /* pano: sürükle bırak (fare/kalem). Dokunmatikte kartın ‹ › okları kullanılır. */
  var dragId="";
  document.addEventListener("dragstart",function(e){var c=e.target.closest&&e.target.closest(".fm-kcard"); if(!c)return; dragId=c.dataset.kid; c.classList.add("drag"); try{e.dataTransfer.setData("text/plain",dragId); e.dataTransfer.effectAllowed="move"}catch(x){}});
  document.addEventListener("dragend",function(e){dragId=""; [].forEach.call(document.querySelectorAll("#firms .drag,#firms .over"),function(n){n.classList.remove("drag","over")})});
  document.addEventListener("dragover",function(e){if(!dragId)return; var z=e.target.closest&&e.target.closest("[data-kdrop]"); if(!z)return; e.preventDefault(); try{e.dataTransfer.dropEffect="move"}catch(x){}
    [].forEach.call(document.querySelectorAll("#firms .fm-kl.over"),function(n){if(n!==z)n.classList.remove("over")}); z.classList.add("over")});
  document.addEventListener("drop",function(e){var z=e.target.closest&&e.target.closest("[data-kdrop]"); if(!z||!dragId)return; e.preventDefault(); var f=byId(dragId); dragId="";
    if(f&&setStage(f,z.dataset.kdrop)){S._keepY=1; paint(); flash((f.short||f.name)+" → "+STGN[f.stage].n)} else paint()});
  var flT=0;
  function flash(msg){var el=$("fmflash"); if(!el){el=document.createElement("div"); el.id="fmflash"; el.className="fm-flash nocap"; el.setAttribute("role","status"); document.body.appendChild(el)} el.textContent=msg; el.classList.add("on"); clearTimeout(flT); flT=setTimeout(function(){el.classList.remove("on")},2200)}
  function openOrd(v){var p=v.split(":"), dv=p[0], id=p.slice(1).join(":"), here=window.__DIV||"rotil";
    if(dv===here){try{window.UDY.act.openOrder(id)}catch(e){} return}
    try{sessionStorage.setItem("fm_pend",JSON.stringify({o:id,f:S.cur||"",t:Date.now()}))}catch(e){}
    if(window.divSwitchTo)window.divSwitchTo(dv)}
  /* bölüm değiştirip gelindiyse: bekleyen siparişi aç */
  (function(){var j=null; try{j=JSON.parse(sessionStorage.getItem("fm_pend")||"null")}catch(e){} if(!j||Date.now()-j.t>120000)return; var n=0;
    var it=setInterval(function(){n++; var U=window.UDY, ok=U&&(U.orders||[]).some(function(o){return o.id===j.o}); if(ok||n>40){clearInterval(it); try{sessionStorage.removeItem("fm_pend")}catch(e){} if(ok)try{U.act.openOrder(j.o)}catch(e){}}},500)})();
  document.addEventListener("click",function(e){
    var t=e.target; if(!t.closest)return; var W=t.closest("#firms");
    // sipariş kartındaki müşteri adından firma kartına (Firmalar açıkken değil)
    if(!W){var oc=t.closest(".fm-olink"); if(oc){e.preventDefault(); e.stopPropagation(); openByName(oc.dataset.cust)} return}
    if(t.closest("[data-stop]"))return;
    var a=t.closest("[data-fact]"), x;
    if(a){var k=a.dataset.fact, f;
      if(k==="new"){S.view="card"; S.edit=norm({name:"",kind:S.tab==="tedarikci"?"tedarikci":"musteri",divs:S.div?[S.div]:(S.tab==="tedarikci"?[]:[window.__DIV||"rotil"]),contacts:[{id:uid(),name:"",role:"",phone:"",mobile:"",email:"",note:"",main:true}],addrs:[{id:uid(),label:"Merkez",addr:"",district:"",city:"",zip:"",lat:"",lng:""}]},"");S.edit._col=null; S.edit.id=null; S.edit.short=""; if(S.edit.kind!=="tedarikci"){S.edit.stage="aday"; S.edit.active=true} S.edit.rep=me(); paint(); window.scrollTo(0,0); return}
      if(k==="imp"){S.imp=S.imp||{groups:[],err:"",msg:"",dec:{}}; go("imp"); return}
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
        if(!f.id&&f.stage==="aday")f.born="aday";
        var of=f.id?byId(f.id):null; if(of&&of.stage&&f.stage&&of.stage!==f.stage){f.log.push({id:uid(),t:"asama",d:iso(),who:me(),text:STGN[of.stage].n+" → "+STGN[f.stage].n,ts:Date.now()}); if(f.stage==="musteri"&&!f.wonAt)f.wonAt=iso()}
        saveFirm(f).catch(function(){S.msg="Kaydedilemedi, bağlantıyı kontrol et."}); S.cur=f.id; S.edit=null; S.view="card"; paint(); window.scrollTo(0,0); return}
      if(k==="del"){f=S.edit; if(!a.dataset.arm){a.dataset.arm=1; a.textContent="Emin misin? Tekrar bas"; return} delFirm(f); S.edit=null; go("list"); return}
      if(k==="logadd"){f=byId(S.cur); var tx=$("fmlgx").value.trim(); if(!f||!tx)return; f.log.push({id:uid(),t:S.logT,d:$("fmlgd").value||iso(),who:me(),text:tx,ts:Date.now()});
        if(f.stage==="aday"&&S.logT!=="not")setStage(f,"iletisim","ilk temas"); else saveFirm(f); paint(); return}
      if(k==="tkadd"){f=byId(S.cur); var tt=$("fmtkt").value.trim(); if(!f||!tt){var ti=$("fmtkt"); if(ti)ti.focus(); return} f.tasks.push({id:uid(),d:$("fmtkd").value||"",text:tt,done:false,who:me(),ts:Date.now()}); saveFirm(f); paint(); var t2=$("fmtkt"); if(t2)t2.focus(); return}
      if(k==="qadd"){f=byId(S.cur); if(!f)return; var qn=$("fmqno").value.trim(), qa2=+String($("fmqamt").value).replace(",",".")||0; if(!qn&&!qa2){$("fmqno").focus(); return}
        f.quotes.push({id:uid(),d:$("fmqd").value||iso(),no:qn,amt:qa2,cur:$("fmqcur").value||"TRY",st:"bekliyor",note:"",who:me(),ts:Date.now()});
        f.log.push({id:uid(),t:"teklif",d:$("fmqd").value||iso(),who:me(),text:"Teklif verildi: "+(qn||"teklif")+(qa2?" · "+money(qa2,$("fmqcur").value):""),ts:Date.now()});
        if(f.stage==="aday"||f.stage==="iletisim")setStage(f,"teklif","teklif eklendi"); else saveFirm(f); paint(); return}
      if(k==="exp"){exportXlsx(); return}
      if(k==="clr"){S.q="";S.city="";S.stage="";S.tag="";S.rep="";S.last=""; paint(); return}
      if(k==="lmore"){S.lim=(S.lim||300)+300; S._keepY=1; paint(); return}
      if(k==="call"){S.cAll=1; S._keepY=1; paint(); return}
      if(k==="oall"){S.oAll=1; S._keepY=1; paint(); return}
      if(k==="paste"){var rows=csvRows($("fmpaste").value), r=toRecs(rows.length&&rows[0].length===1?rows.map(function(x){return [x[0],""]}):rows); if(r.length){impAddGroup("Yapıştırılan liste",r)} paint(); return}
      if(k==="impclr"){S.imp={groups:[],err:"",msg:"",dec:{}}; paint(); return}
      if(k==="impgo"){impGo(); return}
      if(k==="impall"){S.imp.all=1; S._keepY=1; paint(); return}
      return;
    }
    if((x=t.closest("[data-flink]"))){linkName(x.dataset.flink); return}
    if((x=t.closest("[data-fmode]"))){S.mode=x.dataset.fmode; try{localStorage.setItem("fm_mode",S.mode)}catch(e){} paint(); return}
    if((x=t.closest("[data-kmv]"))){var mv=x.dataset.kmv.split(":"), fk=byId(mv[0]); if(!fk)return; var ni=STGN[fk.stage].i+(+mv[1]); if(STG[ni]){setStage(fk,STG[ni][0]); S._focusK=fk.id; S._keepY=1; paint(); flash(fk.short+" → "+STG[ni][1])} return}
    if((x=t.closest("[data-kmore]"))){S.kMore[x.dataset.kmore]=1; S._keepY=1; paint(); return}
    if((x=t.closest("[data-fstg]"))){var fs2=byId(S.cur); if(fs2&&setStage(fs2,x.dataset.fstg)){paint()} return}
    if((x=t.closest("[data-fslp]"))){S.slp=x.dataset.fslp; S._keepY=1; paint(); return}
    if((x=t.closest("[data-fcity]"))){S.city=x.dataset.fcity; S.mode="list"; paint(); window.scrollTo(0,0); return}
    if((x=t.closest("[data-fqd]"))){var dd=$("fmtkd"); if(dd)dd.value=isoAddD(+x.dataset.fqd); return}
    if((x=t.closest("[data-ftkdel]"))){var f3=byId(S.cur); if(!f3)return; if(!x.dataset.arm){x.dataset.arm=1; x.classList.add("arm"); x.title="Silmek için tekrar bas"; return} f3.tasks=f3.tasks.filter(function(q){return q.id!==x.dataset.ftkdel}); saveFirm(f3); paint(); return}
    if((x=t.closest("[data-fqdel]"))){var f4=byId(S.cur); if(!f4)return; if(!x.dataset.arm){x.dataset.arm=1; x.classList.add("arm"); x.title="Silmek için tekrar bas"; return} f4.quotes=f4.quotes.filter(function(q){return q.id!==x.dataset.fqdel}); saveFirm(f4); paint(); return}
    if((x=t.closest("[data-fopo]"))){openOrd(x.dataset.fopo); return}
    if((x=t.closest("[data-fsl]"))){var nb2=document.querySelector('[data-nav="sl"]'); if(nb2)nb2.click(); else if(window.UDY)UDY.act.navGo("sl"); return}
    if((x=t.closest("[data-ftab]"))){S.tab=x.dataset.ftab; paint(); return}
    if((x=t.closest("[data-fdiv]"))){S.div=x.dataset.fdiv; paint(); return}
    if((x=t.closest("[data-fset]"))){var p=x.dataset.fset.split(":"); if(!p[0])return; S[p[0]]=p[1]; if(p[0]!=="mode"&&S.mode==="panel")S.mode="list"; if(p[0]==="stage"&&S.tab==="tedarikci")S.tab="musteri"; paint(); window.scrollTo(0,0); return}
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
    P+' .fm-lh,'+P+' .fm-row{display:grid;grid-template-columns:44px minmax(200px,2fr) minmax(100px,.8fr) minmax(130px,1fr) minmax(130px,1fr) minmax(110px,.8fr) 104px 172px;gap:12px;align-items:center}',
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
    /* --- CRM eklentileri --- */
    P+' .fm-eyebrow{display:block;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--fa);margin-bottom:4px}',
    P+' .fm-vseg button svg{width:16px;height:16px}',P+' .fm-clr{display:inline-flex;align-items:center;gap:4px;margin:-2px 0 4px}',P+' .fm-clr svg{width:14px;height:14px}',
    P+' .fm-av{position:relative;overflow:hidden}',P+' .fm-back{position:relative;z-index:2}',P+' .fm-logo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:18%;background:#fff;opacity:0;transition:opacity .2s}',P+' .fm-logo.ok{opacity:1}',
    P+' .fm-av.has-logo{box-shadow:inset 0 0 0 1px var(--fl)}',P+' .fm-av.lg .fm-logo{padding:16%}','.fm-dlg .fm-av{position:relative;overflow:hidden}','.fm-dlg .fm-logo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:18%;background:#fff;opacity:0}','.fm-dlg .fm-logo.ok{opacity:1}',
    P+' .fm-stb{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;padding:2px 9px 2px 7px;border-radius:99px;background:color-mix(in srgb,var(--sc) 13%,var(--fc));color:color-mix(in srgb,var(--sc) 88%,#000);white-space:nowrap}',
    P+' .fm-stb i{width:7px;height:7px;border-radius:50%;background:var(--sc)}',
    P+' .fm-vb,'+'.fm-ir .fm-vb{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:99px;background:#fff4d6;color:#8a5a00;border:1px dashed #e2b54a;white-space:nowrap;vertical-align:1px}',
    P+' .fm-vb::before{content:"!";display:inline-flex;align-items:center;justify-content:center;width:12px;height:12px;border-radius:50%;background:#e2a21a;color:#fff;font-size:9px;font-weight:800}',
    /* panel */
    P+' .fm-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;margin:4px 0 14px}',
    P+' .fm-kpi{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:14px 16px 14px;border-radius:18px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);font:inherit;cursor:pointer;min-height:0;width:auto;margin:0;box-shadow:none;text-transform:none;overflow:hidden;min-width:0}',
    P+' .fm-kpi::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--kc,var(--fa))}',P+' .fm-kpi:hover{border-color:color-mix(in srgb,var(--kc,var(--fa)) 45%,var(--fl));transform:translateY(-1px)}',
    P+' .fm-kpi small{font-size:12.5px;color:var(--fm);font-weight:500}',P+' .fm-kpi b{font-size:28px;font-weight:600;letter-spacing:-.02em;line-height:1.15;font-variant-numeric:tabular-nums;white-space:nowrap}',P+' .fm-kpi em{font-style:normal;font-size:12px;color:var(--fm);line-height:1.35}',
    P+' .fm-kpi.k-m{--kc:#2e7a47}'+P+' .fm-kpi.k-a{--kc:#7c4dcc}'+P+' .fm-kpi.k-c{--kc:#2f5fd8}'+P+' .fm-kpi.k-l{--kc:#8b8780}'+P+' .fm-kpi.k-s{--kc:#8b8780}'+P+' .fm-kpi.k-q{--kc:#c46a12}',
    P+' .fm-kpi.bad{--kc:var(--fr);background:color-mix(in srgb,var(--fr) 6%,var(--fc))}',P+' .fm-kpi.bad b{color:var(--fr)}',P+' .fm-kpi.warn{--kc:var(--fo);background:color-mix(in srgb,var(--fo) 6%,var(--fc))}',P+' .fm-kpi.warn b{color:var(--fo)}',
    P+' .fm-pbox{background:var(--fc);border:1px solid var(--fl);border-radius:18px;padding:14px 16px;min-width:0}',
    P+' .fm-ph{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}',P+' .fm-ph h3{display:flex;align-items:center;gap:7px;margin:0 auto 0 0;font-size:15.5px;font-weight:600}',P+' .fm-ph h3 svg{width:16px;height:16px;color:var(--fo)}',
    P+' .fm-ph h3 em{font-style:normal;font-size:12px;font-weight:600;color:var(--fm);background:var(--fs);padding:1px 8px;border-radius:99px}',P+' .fm-ph>small{font-size:12px;color:var(--fm)}',P+' .fm-pp{margin:-2px 0 8px;font-size:12.5px;color:var(--fm)}',
    P+' .fm-fun{margin-bottom:14px}',P+' .fm-funb{display:flex;gap:6px;min-width:0}',
    P+' .fm-fs{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:0;padding:10px 12px;border-radius:12px;border:0;background:color-mix(in srgb,var(--sc) 12%,var(--fc));color:color-mix(in srgb,var(--sc) 85%,#000);font:inherit;cursor:pointer;text-align:left;min-height:0;margin:0;box-shadow:inset 0 -3px 0 var(--sc);text-transform:none;overflow:hidden}',
    P+' .fm-fs b{font-size:22px;font-weight:600;line-height:1.1}',P+' .fm-fs span{font-size:12px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}',P+' .fm-fs:hover{background:color-mix(in srgb,var(--sc) 20%,var(--fc))}',
    P+' .fm-pg{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}',
    P+' .fm-tdl,'+P+' .fm-sll,'+P+' .fm-acl,'+P+' .fm-tpl,'+P+' .fm-cil{list-style:none;margin:0;padding:0}',
    P+' .fm-tdl li,'+P+' .fm-sll li{display:flex;align-items:center;gap:8px;border-top:1px solid var(--fl);padding:4px 0}',P+' .fm-tdl li:first-child,'+P+' .fm-sll li:first-child{border-top:0}',
    P+' .fm-tdc{display:inline-flex;padding:8px;margin:0;cursor:pointer}',P+' .fm-tdc input{width:20px;height:20px;margin:0;accent-color:#2e7a47;cursor:pointer}',
    P+' .fm-tdb{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:6px 4px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px;min-height:0;margin:0;box-shadow:none;text-transform:none}',P+' .fm-tdb:hover{background:var(--fs)}',
    P+' .fm-tdb>span:not(.fm-av){flex:1;min-width:0}',P+' .fm-tdb b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-tdb small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-tdb em,'+P+' .fm-acl em{font-style:normal;font-size:12px;color:var(--fm);white-space:nowrap}',P+' em.bad,'+P+' b.bad{color:var(--fr)!important;font-weight:600}',P+' em.warn,'+P+' b.warn{color:var(--fo)!important;font-weight:600}',
    P+' .fm-sll .fm-qa{width:34px;height:34px;flex:none}',
    P+' .fm-mseg{display:inline-flex;gap:2px;padding:3px;border-radius:10px;background:var(--fs)}',P+' .fm-mseg button{height:28px;padding:0 10px;border-radius:8px;border:0;background:none;color:var(--fm);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;min-height:0;width:auto;margin:0;box-shadow:none;text-transform:none}',P+' .fm-mseg button[aria-pressed=true]{background:var(--fc);color:var(--fi);box-shadow:0 1px 3px rgba(0,0,0,.08)}',
    P+' .fm-acl li{display:flex;align-items:flex-start;gap:10px;padding:7px 0;border-top:1px solid var(--fl)}',P+' .fm-acl li:first-child{border-top:0}',P+' .fm-acl i{font-style:normal;width:28px;height:28px;border-radius:9px;background:var(--fs);display:inline-flex;align-items:center;justify-content:center;flex:none;font-size:14px}',
    P+' .fm-acb{flex:1;min-width:0;border:0;background:none;padding:0;text-align:left;font:inherit;color:inherit;cursor:pointer;min-height:0;margin:0;box-shadow:none;text-transform:none}',P+' .fm-acb b{display:block;font-size:13.5px;font-weight:600}',P+' .fm-acb b span{font-weight:400;color:var(--fm)}',P+' .fm-acb small{display:block;font-size:12.5px;color:var(--fm);overflow-wrap:anywhere}',
    P+' .fm-tpb{display:grid;grid-template-columns:20px 30px minmax(0,1fr) auto;gap:10px;align-items:center;width:100%;padding:6px 4px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px;min-height:0;margin:0;box-shadow:none;text-transform:none}',P+' .fm-tpb:hover{background:var(--fs)}',
    P+' .fm-tpn{font-size:12px;color:var(--fm);font-weight:600;text-align:center}',P+' .fm-tpt{min-width:0}',P+' .fm-tpt b{display:block;font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px}',
    P+' .fm-tpbar{display:block;height:6px;border-radius:99px;background:var(--fs);overflow:hidden}',P+' .fm-tpbar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#2e7a47,#4fa36c)}',
    P+' .fm-tpv{text-align:right}',P+' .fm-tpv b{display:block;font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}',P+' .fm-tpv small{font-size:11.5px;color:var(--fm);white-space:nowrap}',
    P+' .fm-lg{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--fm)}',P+' .fm-lg i{width:9px;height:9px;border-radius:3px;margin-left:6px}',P+' .fm-lg i.m,'+P+' .fm-cibar i.m{background:#2e7a47}',P+' .fm-lg i.a,'+P+' .fm-cibar i.a{background:#a888e0}',
    P+' .fm-cib{display:grid;grid-template-columns:minmax(80px,120px) minmax(0,1fr) 92px;gap:10px;align-items:center;width:100%;padding:6px 4px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;border-radius:10px;min-height:0;margin:0;box-shadow:none;text-transform:none}',P+' .fm-cib:hover:not([disabled]){background:var(--fs)}',P+' .fm-cib[disabled]{cursor:default;opacity:.7}',
    P+' .fm-cin{font-size:13.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-cibar{display:flex;height:10px;border-radius:99px;background:var(--fs);overflow:hidden}',P+' .fm-cibar i{display:block;height:100%}',
    P+' .fm-civ{text-align:right;white-space:nowrap}',P+' .fm-civ b{font-size:13.5px;font-weight:600}',P+' .fm-civ small{display:block;font-size:11px;color:var(--fm)}',
    P+' .fm-tk0{min-width:0}',P+' .fm-tk0 b{display:block;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-tk0 small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-lmore{display:flex;margin:12px auto 0}',
    /* pano */
    P+' .fm-kbhint{margin:0 2px 8px;font-size:12.5px;color:var(--fm)}',
    P+' .fm-kbw{overflow-x:auto;overscroll-behavior-x:contain;padding-bottom:8px;margin:0 -2px;scroll-snap-type:x proximity}',P+' .fm-kbw:focus-visible{outline:2px solid var(--fa);outline-offset:2px;border-radius:12px}',
    P+' .fm-kbd{display:grid;grid-template-columns:repeat(5,minmax(230px,1fr));gap:12px;min-width:1180px;padding:2px}',
    P+' .fm-kc{display:flex;flex-direction:column;min-width:0;background:color-mix(in srgb,var(--sc) 5%,var(--fs));border:1px solid color-mix(in srgb,var(--sc) 14%,var(--fl));border-radius:18px;scroll-snap-align:start}',
    P+' .fm-kch{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px 8px;border-bottom:1px solid color-mix(in srgb,var(--sc) 14%,var(--fl))}',P+' .fm-kch i{width:10px;height:10px;border-radius:50%;background:var(--sc);box-shadow:0 0 0 3px color-mix(in srgb,var(--sc) 20%,transparent)}',
    P+' .fm-kch b{font-size:14.5px;font-weight:600}',P+' .fm-kch em{font-style:normal;font-size:12px;font-weight:600;color:color-mix(in srgb,var(--sc) 85%,#000);background:color-mix(in srgb,var(--sc) 14%,var(--fc));padding:1px 8px;border-radius:99px}',P+' .fm-kch small{flex-basis:100%;font-size:12px;color:var(--fm)}',
    P+' .fm-kl{display:flex;flex-direction:column;gap:8px;padding:10px;min-height:120px;flex:1;border-radius:0 0 18px 18px;transition:background .15s}',P+' .fm-kl.over{background:color-mix(in srgb,var(--sc) 14%,transparent);outline:2px dashed color-mix(in srgb,var(--sc) 55%,transparent);outline-offset:-6px}',
    P+' .fm-kemp{flex:1;display:flex;align-items:center;justify-content:center;font-size:12.5px;color:var(--fm);border:1.5px dashed var(--fl);border-radius:12px;min-height:80px}',
    P+' .fm-kcard{display:flex;flex-direction:column;gap:8px;padding:11px 12px;border-radius:14px;background:var(--fc);border:1px solid var(--fl);box-shadow:0 1px 2px rgba(30,25,15,.04);cursor:grab;min-width:0;transition:box-shadow .15s,transform .15s}',
    P+' .fm-kcard:hover{box-shadow:0 6px 18px rgba(30,25,15,.09);transform:translateY(-1px)}',P+' .fm-kcard:focus-visible{outline:2px solid var(--fa);outline-offset:2px}',P+' .fm-kcard.drag{opacity:.45;cursor:grabbing}',
    P+' .fm-kct{display:flex;gap:9px;align-items:center;min-width:0}',P+' .fm-kct>div{min-width:0;flex:1}',P+' .fm-kct b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-kct small{display:block;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-kcv{margin-top:-2px}',P+' .fm-kcm{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--fm)}',P+' .fm-kcm span{display:flex;align-items:center;gap:5px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-kcm svg{width:13px;height:13px;flex:none}',
    P+' .fm-kn{color:var(--fi)}',P+' .fm-kn b{font-weight:600}',P+' .fm-kn.bad{color:var(--fr)}',P+' .fm-kn.warn{color:var(--fo)}',P+' .fm-kn.mute{color:var(--fm)}',
    P+' .fm-kcf{display:flex;align-items:center;gap:6px;border-top:1px solid var(--fl);padding-top:7px;margin-top:1px}',P+' .fm-kamt{font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;margin-right:auto;white-space:nowrap}',P+' .fm-kamt small{font-weight:400;color:var(--fm)}',P+' .fm-kcf>span:first-child:empty{margin-right:auto}',
    P+' .fm-krep{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--fs);color:var(--fm);font-size:11px;font-weight:700}',
    P+' .fm-kmv{display:inline-flex;gap:2px}',P+' .fm-kmv button{width:28px;height:28px;border-radius:8px;border:1px solid var(--fl);background:var(--fc);color:var(--fi);font:inherit;font-size:17px;line-height:1;cursor:pointer;padding:0 0 2px;min-height:0;margin:0;box-shadow:none}',P+' .fm-kmv button:hover:not([disabled]){border-color:var(--fa);color:var(--fa)}',P+' .fm-kmv button[disabled]{opacity:.3;cursor:default}',
    /* kart: aşama adımları, metrikler, görevler, teklifler */
    P+' .fm-meta{display:flex;gap:6px 14px;flex-wrap:wrap;margin-top:8px;font-size:12.5px;color:var(--fm)}',P+' .fm-meta span{display:inline-flex;align-items:center;gap:5px}',P+' .fm-meta svg{width:14px;height:14px}',
    P+' .fm-stp{display:flex;gap:4px;margin-top:14px;padding:4px;border-radius:14px;background:var(--fs);overflow-x:auto}',
    P+' .fm-stp button{flex:1 1 0;display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:max-content;height:38px;padding:0 12px;border-radius:10px;border:0;background:none;color:var(--fm);font:inherit;font-size:13px;font-weight:600;cursor:pointer;margin:0;min-height:0;box-shadow:none;text-transform:none;white-space:nowrap}',
    P+' .fm-stp button i{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;font-size:11px;background:color-mix(in srgb,var(--fi) 8%,transparent)}',
    P+' .fm-stp button.done{color:color-mix(in srgb,var(--sc) 80%,#000)}',P+' .fm-stp button.done i{background:color-mix(in srgb,var(--sc) 22%,transparent)}',
    P+' .fm-stp button[aria-pressed=true]{background:var(--sc);color:#fff;box-shadow:0 2px 8px color-mix(in srgb,var(--sc) 35%,transparent)}',P+' .fm-stp button[aria-pressed=true] i{background:rgba(255,255,255,.25)}',P+' .fm-stp button:hover:not([aria-pressed=true]){background:var(--fc)}',
    P+' .fm-cks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 14px}',P+' .fm-cks>div{background:var(--fc);border:1px solid var(--fl);border-radius:16px;padding:12px 14px;min-width:0}',
    P+' .fm-cks small{display:block;font-size:12px;color:var(--fm)}',P+' .fm-cks b{display:block;font-size:21px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-cks em{display:block;font-style:normal;font-size:12px;color:var(--fm);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    P+' .fm-cks .bad b{color:var(--fr)}',P+' .fm-cks .warn b{color:var(--fo)}',
    P+' .fm-box h3 svg{width:16px;height:16px;color:var(--fo);align-self:center}',
    P+' .fm-tka{display:grid;grid-template-columns:minmax(0,1fr) 150px auto;gap:8px}',P+' .fm-qd{display:flex;gap:4px;flex-wrap:wrap;margin:8px 0 6px}',
    P+' .fm-qd button{height:28px;padding:0 10px;border-radius:99px;border:1px solid var(--fl);background:var(--fc);color:var(--fm);font:inherit;font-size:12px;cursor:pointer;min-height:0;width:auto;margin:0;box-shadow:none;text-transform:none}',P+' .fm-qd button:hover{color:var(--fa);border-color:var(--fa)}',
    P+' .fm-tkl{list-style:none;margin:0;padding:0}',P+' .fm-tkl li{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--fl)}',P+' .fm-tkl li:first-child{border-top:0}',
    P+' .fm-tkl label{flex:1;min-width:0;display:flex;align-items:flex-start;gap:10px;cursor:pointer;margin:0}',P+' .fm-tkl input{width:20px;height:20px;margin:1px 0 0;flex:none;accent-color:#2e7a47;cursor:pointer}',
    P+' .fm-tkl label>span{min-width:0}',P+' .fm-tkl b{display:block;font-size:14px;font-weight:500;overflow-wrap:anywhere}',P+' .fm-tkl small{display:block;font-size:12px;color:var(--fm)}',
    P+' .fm-tkl li.bad small{color:var(--fr);font-weight:600}',P+' .fm-tkl li.warn small{color:var(--fo);font-weight:600}',P+' .fm-tkl li.done b{text-decoration:line-through;color:var(--fm)}',
    P+' .fm-tkd{margin-top:8px}',P+' .fm-tkd summary{cursor:pointer;font-size:13px;color:var(--fm);padding:4px 0}',
    P+' .fm-tl li.t-asama>i{background:color-mix(in srgb,var(--fa) 12%,var(--fc))}',
    P+' .fm-tpr{display:flex;flex-direction:column;gap:6px;padding:10px 12px;margin-bottom:10px;border-radius:14px;background:var(--fs)}',P+' .fm-tpr>span{font-size:12px;color:var(--fm);font-weight:600}',
    P+' .fm-tprr{display:grid;grid-template-columns:minmax(70px,130px) minmax(0,1fr) auto;gap:10px;align-items:center}',P+' .fm-tprr b{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',P+' .fm-tprr em{font-style:normal;font-size:12px;color:var(--fm);white-space:nowrap;font-variant-numeric:tabular-nums}',P+' .fm-tprr .fm-tpbar{background:var(--fc)}',
    P+' .fm-orb{width:100%;border:0;border-top:1px solid var(--fl);background:none;font:inherit;color:inherit;text-align:left;cursor:pointer;min-height:0;margin:0;box-shadow:none;text-transform:none;border-radius:0;padding:8px 4px}',P+' .fm-ol .fm-orb:first-child{border-top:0}',P+' .fm-orb:hover{background:var(--fs)}',P+' .fm-orb:focus-visible{outline:2px solid var(--fa);outline-offset:-2px}',P+' .fm-orx{font-size:13px;color:var(--fa)}',
    P+' .fm-qf{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 72px 150px auto;gap:8px;margin-bottom:8px}',
    P+' .fm-qst{height:32px;width:auto;font-size:12px;font-weight:600;padding:0 8px;border-radius:99px;flex:none}',P+' .fm-qst.q-kabul{background:#e6f3ea;color:#2e7a47;border-color:#b9dcc4}',P+' .fm-qst.q-red{background:#fbe9e6;color:#b23a22;border-color:#efc2b8}',P+' .fm-qst.q-bekliyor{background:#fdf0e2;color:#9a5410;border-color:#f0d2ad}',
    P+' .fm-sqh{font-size:12px;font-weight:600;color:var(--fm);margin:10px 0 2px}',
    /* içe aktarma ekleri */
    P+' .fm-imp code{font-size:12px;background:var(--fs);padding:1px 5px;border-radius:6px}',P+' .fm-ist .sim{background:#fff4d6}',P+' .fm-ist .ver{background:#fff4d6}',
    P+' .fm-ir.sim{background:color-mix(in srgb,#fff4d6 60%,var(--fc))}',P+' .fm-irm{color:var(--fa)!important}',P+' .fm-irm.sim{color:#8a5a00!important;font-weight:600}',P+' .fm-idec{width:auto;height:34px;font-size:13px;padding:0 8px;flex:none}',
    P+' .fm-ig{grid-template-columns:1fr 180px 160px 180px 32px}',
    '.fm-flash{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 28px);transform:translate(-50%,20px);opacity:0;pointer-events:none;z-index:9998;padding:11px 18px;border-radius:14px;background:#1d1c1a;color:#fff;font-size:14px;font-weight:500;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:all .25s;max-width:calc(100vw - 32px);text-align:center}','.fm-flash.on{opacity:1;transform:translate(-50%,0)}',
    /* tablet */
    '@media (max-width:1180px){'+P+' .fm-sum{grid-template-columns:1fr 1fr}'+P+' .fm-lh,'+P+' .fm-row{grid-template-columns:44px minmax(180px,2fr) minmax(120px,1fr) minmax(120px,1fr) minmax(110px,.9fr) 100px 150px}'+P+' .fm-lh span:nth-child(3),'+P+' .fm-loc{display:none}'+P+' .fm-qas .fm-qa{width:32px;height:32px}'+
      P+' .fm-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}'+P+' .fm-qf{grid-template-columns:1fr 1fr 72px;}'+P+' .fm-qf input[type=date]{grid-column:1/3}}',
    '@media (max-width:980px){'+P+' .fm-pg{grid-template-columns:1fr}'+P+' .fm-cks{grid-template-columns:repeat(2,minmax(0,1fr))}'+P+' .fm-lh span:nth-child(5),'+P+' .fm-tk0{display:none}'+P+' .fm-lh,'+P+' .fm-row{grid-template-columns:44px minmax(180px,2fr) minmax(120px,1fr) minmax(110px,.9fr) 100px 150px}}',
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
      P+' .fm-edit .fm-save{bottom:calc(env(safe-area-inset-bottom,0px) + 92px)}'+P+' .fm-ig{grid-template-columns:1fr 1fr 32px}'+P+' .fm-igt{grid-column:1/-1}'+P+' .fm-ist>div{flex:1 1 40%;min-width:0}'+P+' .fm-ir{flex-wrap:wrap}'+P+' .fm-irn{flex:1 1 100%}'+P+' .fm-sc{min-width:0}'+
      P+' .fm-hb{display:grid;grid-template-columns:1fr 1fr;gap:8px}'+P+' .fm-hb .fm-btn{padding:0 10px}'+P+' .fm-hb .fm-btn:last-child{grid-column:1/-1}'+P+' .fm-head{margin-bottom:12px}'+
      P+' .fm-nav{gap:8px}'+P+' .fm-vseg{order:-1}'+P+' .fm-vseg button{gap:6px}'+P+' .fm-bar .fm-q{grid-column:1/-1}'+
      P+' .fm-kpis{grid-template-columns:1fr 1fr;gap:8px}'+P+' .fm-kpi{padding:12px 12px 12px 14px;border-radius:16px}'+P+' .fm-kpi b{font-size:23px}'+P+' .fm-kpi em{font-size:11.5px}'+
      P+' .fm-funb{flex-wrap:wrap}'+P+' .fm-fs{flex:1 1 30%!important;padding:8px 10px}'+P+' .fm-fs b{font-size:19px}'+P+' .fm-pbox{padding:12px 12px;border-radius:16px}'+
      P+' .fm-cib{grid-template-columns:86px minmax(0,1fr) 74px;gap:8px}'+P+' .fm-tpb{grid-template-columns:16px 30px minmax(0,1fr) auto;gap:8px}'+
      P+' .fm-row{grid-template-areas:"av nm tt" "av ct ct" "av tk tk" "qa qa qa"}'+P+' .fm-tk0{display:block;grid-area:tk}'+P+' .fm-tk0 b,'+P+' .fm-tk0 small{display:inline;margin-right:6px}'+P+' .fm-tk0 i{display:none}'+
      P+' .fm-kbw{margin:0 -12px;padding:0 12px 10px;scroll-snap-type:x mandatory;scroll-padding:0 12px}'+P+' .fm-kbd{grid-template-columns:repeat(5,82vw);min-width:0;width:max-content}'+P+' .fm-kbhint{font-size:12px}'+
      P+' .fm-stp{margin:12px -4px 0}'+P+' .fm-stp button{flex:none;padding:0 10px}'+P+' .fm-cks{grid-template-columns:1fr 1fr;gap:8px}'+P+' .fm-cks b{font-size:18px}'+
      P+' .fm-tka{grid-template-columns:1fr auto}'+P+' .fm-tka #fmtkt{grid-column:1/-1}'+P+' .fm-qf{grid-template-columns:1fr 1fr 72px}'+P+' .fm-qf #fmqno{grid-column:1/-1}'+P+' .fm-qf input[type=date]{grid-column:1/3}'+
      P+' .fm-tprr{grid-template-columns:90px minmax(0,1fr)}'+P+' .fm-tprr em{grid-column:1/-1;margin-top:-4px}'+P+' .fm-or{flex-wrap:wrap}'+P+' .fm-orc{flex:1 1 60%}'+P+' .fm-ig{grid-template-columns:1fr 1fr 32px}'+P+' .fm-ig>label:nth-of-type(3){grid-column:1/3}'+P+' .fm-idec{flex:1 1 100%}'+P+' .fm-meta{gap:4px 10px}}'
    ].join("\n");
    document.head.appendChild(s);
  }
})();
