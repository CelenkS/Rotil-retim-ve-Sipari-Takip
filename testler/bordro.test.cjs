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
vm.runInContext(html.match(/var MS_UCRET=\{[^}]*\};/)[0]+'\n'+['msUcret','brHesap','brToplam'].map(grab).join('\n')+'\nthis.B=brHesap;this.T=brToplam;',ctx);
const {B,T}=ctx; const kr=v=>Math.round(v*100)/100;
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
console.log('\n'+n+' test geçti');
