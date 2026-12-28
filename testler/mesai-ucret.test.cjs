// Maaşlar › Mesailer: kişi başı mesai saat ücreti (maaş ÷ 30 ÷ 10 × 1,5) — ekranda tek mesai (hafta içi / hafta sonu ayrılmaz)
// Çalıştır: node testler/mesai-ucret.test.cjs
// Uydurma veri kullanır; index.html içindeki işlevleri olduğu gibi çekip dener.
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function grab(name){
  const i=html.indexOf('function '+name+'('); if(i<0)throw new Error(name+' bulunamadı');
  let d=0, j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){const c=html[k]; if(c==='{')d++; else if(c==='}'){d--; if(!d)return html.slice(i,k+1)}}
  throw new Error(name+' kapanmadı');
}
function grabVar(re){const m=html.match(re); if(!m)throw new Error('değişken bulunamadı: '+re); return m[0]}
const src=[
  grabVar(/var MS_STD=\d+;/), grabVar(/var MS_ST=\[[\s\S]*?\];/), 'var MS_BY={}; MS_ST.forEach(function(s){MS_BY[s.id]=s});',
  grabVar(/var MS_UCRET=\{[^}]*\};/),
  ...['tmin','durMin','msDow','msCalc','msUcret','msTutar','msHsGun','msAyir','msSaatParse','msSaatStr'].map(grab),
  'this.T={msUcret,msTutar,msHsGun,msAyir,msSaatParse,msSaatStr,MS_UCRET};'
].join('\n');
const ctx={}; vm.createContext(ctx); vm.runInContext(src,ctx);
const {msUcret,msTutar,msAyir,msSaatParse,msSaatStr,MS_UCRET}=ctx.T;
const kr=v=>Math.round(v*100)/100; const yak=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
let n=0; const t=(ad,f)=>{f(); n++; console.log('✓',ad)};

t('formül sabitleri: 30 gün, 10 saat, tek 1,5 kat (ayrı hafta sonu katı yok)',()=>{
  assert.strictEqual(MS_UCRET.ayGun,30); assert.strictEqual(MS_UCRET.gunSaat,10); assert.strictEqual(MS_UCRET.kat,1.5); assert.strictEqual(MS_UCRET.katHs,undefined);
  assert.strictEqual(msUcret(30000,true),msUcret(30000,false));
});
t('tek mesai: tutar = mesai ücreti × toplam saat, eski h.içi + h.sonu ile kuruşu kuruşuna aynı',()=>{
  [[17002,12.5,3],[28000,0,7.25],[41234.56,9,9],[60000,22.75,0],[33333,1/3,2/3]].forEach(([m,hi,hs])=>{
    const r=msTutar(m,hi,hs), tek=msTutar(m,hi+hs,0);
    yak(r.t,r.ui*(hi+hs)); yak(tek.t,r.t); assert.strictEqual(r.ui,r.us);
    yak(r.t,m/30/10*1.5*(hi+hs));   // Excel: maaş/30/10 × 1,5 × saat
  });
});
t('30.000 ₺ maaş → günlük 1.000, saat 100, mesai saati 150 ₺',()=>{
  assert.strictEqual(msUcret(30000,false),150); assert.strictEqual(msUcret(30000,true),150);
});
t('Excel ile aynı: (D/10)+D/10*50/100, D=maaş/30 (kuruşuna kadar)',()=>{
  [17002,28000,41234.56,60000,33333].forEach(c=>{const D=c/30, M=(D/10)+D/10*50/100; assert.strictEqual(kr(msUcret(c,false)),kr(M))});
});
t('tutar: 12 sa h.içi + 4,5 sa h.sonu, 40.000 ₺ maaş',()=>{
  const r=msTutar(40000,12,4.5); assert.strictEqual(kr(r.ui),200); assert.strictEqual(kr(r.ti),2400); assert.strictEqual(kr(r.ts),900); assert.strictEqual(kr(r.t),3300);
});
t('maaş yoksa saat ücreti ve tutar 0 (sessizce uydurmaz)',()=>{
  const r=msTutar(0,10,2); assert.strictEqual(r.ui,0); assert.strictEqual(r.t,0); assert.strictEqual(msUcret(-5),0); assert.strictEqual(msUcret(undefined),0);
});
t('ayar değişirse formül uyar (örn. 2 kat hafta sonu)',()=>{
  const c={ayGun:30,gunSaat:10,kat:1.5,katHs:2}; const r=msTutar(30000,1,1,c); assert.strictEqual(r.ui,150); assert.strictEqual(r.us,200);
});
// 2026-11: 1 Kasım Pazar, 7 Cumartesi, 8 Pazar, 2 Pazartesi
t('hafta sonu ayrımı: "Hafta Sonu Mesaisi" günü ve Cumartesi/Pazar tarihi h.sonu, diğerleri h.içi',()=>{
  const days={
    "02":{s:"yogun",a:"08:30",b:"18:30",ma:"19:00",mb:"22:00"},   // Pzt 3 sa
    "03":{s:"yogun",a:"08:30",b:"18:30",mh:90},                   // Sal 1,5 sa (elle dk)
    "07":{s:"hsm",ma:"08:30",mb:"13:30"},                         // Cmt 5 sa
    "08":{s:"yogun",ma:"09:00",mb:"11:00"},                       // Pazar tarihi, tür yanlış seçilse de h.sonu
    "04":{s:"normal",a:"08:30",b:"18:30"}                         // mesai yok
  };
  const r=msAyir(days,"2026-11",false); assert.strictEqual(r.i,270); assert.strictEqual(r.s,420);
});
t('yabancı uyruklu: gelmediği gün düşümü önce h.içinden, yetmezse h.sonundan; toplam eskisiyle aynı',()=>{
  const days={"02":{s:"yogun",a:"08:30",b:"18:30",ma:"19:00",mb:"23:00"},"07":{s:"hsm",ma:"08:30",mb:"18:30"},"05":{s:"gelmedi"}};
  const r=msAyir(days,"2026-11",true); assert.strictEqual(r.i,0); assert.strictEqual(r.s,240); // 240+600-600
  const r2=msAyir(days,"2026-11",false); assert.strictEqual(r2.i,240); assert.strictEqual(r2.s,600);
  const r3=msAyir({"05":{s:"gelmedi"},"06":{s:"gelmedi"},"07":{s:"hsm",ma:"08:30",mb:"10:30"}},"2026-11",true); assert.strictEqual(r3.i+r3.s,0);
});
t('saat girişi: "11,5" "11.5" "11:30" → 11,5; boş → null; eksi → null',()=>{
  assert.strictEqual(msSaatParse("11,5"),11.5); assert.strictEqual(msSaatParse("11.5"),11.5); assert.strictEqual(msSaatParse("11:30"),11.5);
  assert.strictEqual(msSaatParse(" "),null); assert.strictEqual(msSaatParse("-3"),null); assert.strictEqual(msSaatParse("0"),0); assert.strictEqual(msSaatParse("7:20"),7.33);
  assert.strictEqual(msSaatStr(11.5),"11,5"); assert.strictEqual(msSaatStr(4),"4"); assert.strictEqual(msSaatStr(1/3),"0,33");
});
console.log('\n'+n+' test geçti');
