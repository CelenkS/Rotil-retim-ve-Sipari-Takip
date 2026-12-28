// Maaşlar › Bordro: muhasebe tablosunun formülleri (brHesap / brToplam)
// Çalıştır: node testler/bordro.test.cjs — uydurma tutarlar; index.html içindeki işlevler olduğu gibi çekilir.
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function grab(name){
  const i=html.indexOf('function '+name+'('); if(i<0)throw new Error(name+' bulunamadı');
  let d=0, j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){const c=html[k]; if(c==='{')d++; else if(c==='}'){d--; if(!d)return html.slice(i,k+1)}}
  throw new Error(name+' kapanmadı');
}
const ctx={}; vm.createContext(ctx);
vm.runInContext([html.match(/var MS_UCRET=\{[^}]*\};/)[0], html.match(/var MS_STD=\d+;/)[0], html.match(/var MS_ST=\[[\s\S]*?\];/)[0], 'var MS_BY={}; MS_ST.forEach(function(s){MS_BY[s.id]=s});']
  .concat(['tmin','durMin','msDow','msCalc','msHsGun','msAyir','msUcret','brHesap','brToplam','brAvList','brAvSum','brGelmedi','brGunElle'].map(grab)).join('\n')+
  '\nthis.B=brHesap;this.T=brToplam;this.AL=brAvList;this.AS=brAvSum;this.GL=brGelmedi;this.GE=brGunElle;this.AY=msAyir;',ctx);
const {B,T,AL,AS,GL,GE,AY}=ctx; const kr=v=>Math.round(v*100)/100; const yak=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
let n=0; const t=(ad,f)=>{f(); n++; console.log('✓',ad)};

t('tamamı bankaya: 30.000 maaş, 2 gün gelmedi, 5.000 avans, 10 sa mesai',()=>{
  const r=B({maas:30000,gun:2,avans:5000,bm:'t',hi:10,hs:0});
  assert.strictEqual(r.D,1000); assert.strictEqual(r.F,2000); assert.strictEqual(r.G,28000); assert.strictEqual(r.J,23000);
  assert.strictEqual(r.K,23000); assert.strictEqual(r.L,0); assert.strictEqual(r.M,150); assert.strictEqual(r.S,1500); assert.strictEqual(r.T,1500);
});
t('sabit tutar bankaya: kalanı elden',()=>{
  const r=B({maas:36000,avans:3000,bm:'s',bv:20000}); assert.strictEqual(r.J,33000); assert.strictEqual(r.K,20000); assert.strictEqual(r.L,13000); assert.strictEqual(r.T,13000);
});
t('resmi maaş üzerinden: resmi − avans − kesinti',()=>{
  const r=B({maas:45000,gun:1,avans:4000,bm:'r',bv:25000}); assert.strictEqual(r.F,1500); assert.strictEqual(r.K,25000-4000-1500); assert.strictEqual(r.L,r.J-r.K); assert.strictEqual(r.J,39500);
});
t('ek kesinti: bankadan düşer, elden de ödenmez',()=>{
  const r=B({maas:40000,avans:10000,bm:'t',bx:6000}); assert.strictEqual(r.K,24000); assert.strictEqual(r.J,30000); assert.strictEqual(r.L,0);
});
t('mod yok / tamamı elden: banka 0, hepsi elden; sabit modda ek kesinti yok sayılır',()=>{
  const r=B({maas:27000,avans:2000,hi:4,hs:6}); assert.strictEqual(r.K,0); assert.strictEqual(r.L,25000); assert.strictEqual(kr(r.S),1350); assert.strictEqual(kr(r.T),26350);
  const s=B({maas:27000,bm:'s',bv:10000,bx:5000}); assert.strictEqual(s.bx,0); assert.strictEqual(s.L,17000);
});
t('BES gösterilir ama hiçbir tutardan düşülmez',()=>{
  const a=B({maas:30000,bes:900,bm:'t'}), b=B({maas:30000,bm:'t'}); assert.strictEqual(a.H,900); ['G','J','K','L','T'].forEach(k=>assert.strictEqual(a[k],b[k]));
});
t('kesirli gün (3,5) ve hafta sonu mesaisi aynı 1,5 kat',()=>{
  const r=B({maas:28000,gun:3.5,hs:5}); assert.strictEqual(kr(r.F),3266.67); assert.strictEqual(kr(r.N),140); assert.strictEqual(kr(r.R),700);
});
t('toplamlar: elden = Σ toplam elden, banka = Σ banka, toplam = elden + banka',()=>{
  const rs=[B({maas:30000,avans:5000,bm:'t',hi:10}),B({maas:36000,avans:3000,bm:'s',bv:20000}),B({maas:27000})];
  const o=T(rs); assert.strictEqual(o.elden,1500+13000+27000); assert.strictEqual(o.banka,25000+20000); assert.strictEqual(o.I,8000); assert.strictEqual(o.toplam,o.elden+o.banka);
});
t('tek mesai sütunu: MH = toplam saat, S = M × MH = eski Q + R; Excel maaş/30/10 × 1,5 × saat',()=>{
  [[30000,10,0],[28000,4.5,5],[41234.56,7.25,3.5],[33333,0,1/3]].forEach(([m,hi,hs])=>{
    const r=B({maas:m,hi,hs,bm:'t'}); assert.strictEqual(r.MH,hi+hs); assert.strictEqual(r.S,r.Q+r.R); yak(r.S,r.M*r.MH); yak(r.S,m/30/10*1.5*(hi+hs));
    const tek=B({maas:m,hi:hi+hs,hs:0,bm:'t'}); ['C','G','J','K','L','S','T'].forEach(k=>yak(tek[k],r[k]));   // {i:toplam,s:0} düzeltmesi aynı sonucu verir
  });
  const o=T([B({maas:30000,hi:10}),B({maas:28000,hi:2,hs:3})]); assert.strictEqual(o.MH,15); assert.strictEqual(kr(o.S),1500+700);
});
t('avans listesi: toplam, boş / bozuk kayıtlar atlanır',()=>{
  const l=AL({av:[{t:'2026-12-03',a:5000,n:'elden'},{t:'2026-12-15',a:2500.5},{t:'x',a:0},null]});
  assert.strictEqual(l.length,2); assert.strictEqual(AS(l),7500.5); assert.strictEqual(l[1].n,''); assert.strictEqual(l[0].t,'2026-12-03');
  assert.strictEqual(AS([]),0); assert.strictEqual(AL({}).length,0); assert.strictEqual(AL(undefined).length,0);
});
t('eski kayıt (sadece a, liste yok) tarihsiz tek avans olarak gelir, kaybolmaz; liste varsa o geçerli',()=>{
  const l=AL({a:7000,g:1}); assert.strictEqual(l.length,1); assert.strictEqual(l[0].a,7000); assert.strictEqual(l[0].t,''); assert.strictEqual(AS(l),7000);
  const l2=AL({a:7000,av:[{t:'2026-12-01',a:1000}]}); assert.strictEqual(AS(l2),1000);
  const yeni=l.concat([{t:'2026-12-20',a:3000,n:''}]); assert.strictEqual(AS(yeni),10000);   // eskiye yeni eklenince eski korunur
});
t('brHesap: tek avans (a) ile aynı toplamlı avans listesi aynı sonucu verir',()=>{
  const eski=B({maas:36000,gun:1,avans:8000,bm:'r',bv:25000,hi:6,hs:2}), yeni=B({maas:36000,gun:1,avans:AS(AL({av:[{a:5000},{a:3000}]})),bm:'r',bv:25000,hi:6,hs:2});
  Object.keys(eski).forEach(k=>assert.strictEqual(yeni[k],eski[k]));
});
// 2026-12: 15 Salı, 16 Çarşamba, 1 Salı, 5 Cumartesi
const gunler={"01":{s:"yogun",a:"08:30",b:"18:30",ma:"19:00",mb:"23:00"},"05":{s:"hsm",ma:"08:30",mb:"18:30"},"15":{s:"gelmedi"},"16":{s:"gelmedi"},"17":{s:"izin"},"18":{s:"rapor"}};
t('Türk eleman, 2 gün gelmedi (izin / rapor sayılmaz): kesinti = günlük ücret × 2, mesai aynen',()=>{
  const g=GL(gunler,false); assert.strictEqual(g.ad,2); assert.strictEqual(g.dd,0);
  const a=AY(gunler,'2026-12',false), r=B({maas:30000,gun:g.ad,bm:'e',hi:a.i/60,hs:a.s/60});
  assert.strictEqual(r.E,2); assert.strictEqual(r.F,2000); assert.strictEqual(r.G,28000); assert.strictEqual(r.MH,14); assert.strictEqual(r.S,2100); assert.strictEqual(r.T,28000+2100);
});
t('yabancı eleman, 2 gün gelmedi: gün görünür, maaştan kesinti 0, mesai net 20 saat azalır',()=>{
  const g=GL(gunler,true); assert.strictEqual(g.ad,2); assert.strictEqual(g.dd,1200); assert.strictEqual(g.g,840); assert.strictEqual(g.kd,360);   // 14 sa mesai, 20 sa düşülecek → 6 sa karşılanamadı
  const a=AY(gunler,'2026-12',true), r=B({maas:30000,gun:g.ad,bm:'e',hi:a.i/60,hs:a.s/60,fe:true});
  assert.strictEqual(a.i+a.s,0); assert.strictEqual(r.E,2); assert.strictEqual(r.F,0); assert.strictEqual(r.G,30000); assert.strictEqual(r.S,0); assert.strictEqual(r.fe,true);
  const g2=GL({"01":{s:"yogun",a:"08:30",b:"18:30",ma:"19:00",mb:"23:00"},"05":{s:"hsm",ma:"08:30",mb:"20:30"},"15":{s:"gelmedi"}},true), a2=AY({"01":{s:"yogun",a:"08:30",b:"18:30",ma:"19:00",mb:"23:00"},"05":{s:"hsm",ma:"08:30",mb:"20:30"},"15":{s:"gelmedi"}},'2026-12',true);
  assert.strictEqual(g2.kd,0); assert.strictEqual((a2.i+a2.s)/60,16-10);   // 16 sa − 10 sa = net 6 sa
  const elle=B({maas:30000,gun:3,fe:true}); assert.strictEqual(elle.F,0); assert.strictEqual(elle.E,3);   // elle girilen gün de yabancıda kesilmez
});
t('gelmediği gün: elle (gm:1 ya da eski g>0) / otomatik (yok ya da eski g:0)',()=>{
  assert.strictEqual(GE({}),false); assert.strictEqual(GE({g:0}),false); assert.strictEqual(GE({g:2}),true); assert.strictEqual(GE({g:0,gm:1}),true); assert.strictEqual(GE({a:5}),false);
  const oto=GL(gunler,false).ad, cur={g:4,gm:1}; assert.strictEqual(GE(cur)?cur.g:oto,4);
  delete cur.g; delete cur.gm; assert.strictEqual(GE(cur)?cur.g:oto,2);   // otomatiğe dön
});
console.log('\n'+n+' test geçti');
