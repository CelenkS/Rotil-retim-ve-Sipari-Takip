// Puantaj: elemanın günlük toplam çalışma süresi (saat aralıklarının birleşimi, molalar bir kez düşülür)
// Çalıştır: node testler/puantaj-sure.test.cjs
// Uydurma veri kullanır; index.html içindeki işlevleri olduğu gibi çekip dener.
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function grab(name){
  const i=html.indexOf('function '+name+'('); if(i<0)throw new Error(name+' bulunamadı');
  let d=0, j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){const c=html[k]; if(c==='{')d++; else if(c==='}'){d--; if(!d)return html.slice(i,k+1)}}
  throw new Error(name+' kapanmadı');
}
const wk=html.match(/var WK=\{[^\n]*?\};/)[0];
const ctx={}; vm.createContext(ctx);
vm.runInContext(wk+'\n'+['wkMin','wkNet','wkNetX','wkSpan','wkBrIn','wkUnion','wkHMx','wkFmt'].map(grab).join('\n')+'\nthis.U=wkUnion;this.X=wkNetX;this.F=wkFmt;this.H=wkHMx;',ctx);
const {U,X,F,H}=ctx;
const R=(a,b)=>({a,b});
let n=0; const t=(ad,f)=>{f(); n++; console.log('✓',ad)};

t('aynı saatlerde 2 makine (CNC 7 + CNC 8, 08:40–18:20) → 8 sa 50 dk, toplam değil',()=>{
  const u=U([R('08:40','18:20'),R('08:40','18:20')]);
  assert.strictEqual(u.net,530); assert.strictEqual(F(u.net),'8 sa 50 dk');
  assert.strictEqual(u.sum,1060); assert.strictEqual(u.par,true);
  assert.strictEqual(u.blocks.length,1); assert.strictEqual(JSON.stringify(u.blocks[0].items),JSON.stringify([0,1])); assert.strictEqual(u.blocks[0].br,50);
});
t('kısmi çakışma 08:40–12:00 + 11:00–18:20 → tek blok 08:40–18:20',()=>{
  const u=U([R('11:00','18:20'),R('08:40','12:00')]);
  assert.strictEqual(u.blocks.length,1); assert.strictEqual(H(u.blocks[0].x),'08:40'); assert.strictEqual(H(u.blocks[0].y),'18:20');
  assert.strictEqual(u.net,530); assert.strictEqual(u.par,true); assert.strictEqual(JSON.stringify(u.blocks[0].items.sort()),JSON.stringify([0,1]));
});
t('çakışma yok 08:30–12:00 + 13:30–18:30 → iki blok, süreler toplanır',()=>{
  const u=U([R('08:30','12:00'),R('13:30','18:30')]);
  assert.strictEqual(u.blocks.length,2); assert.strictEqual(u.par,false);
  assert.strictEqual(u.net,X('08:30','12:00').net+X('13:30','18:30').net); assert.strictEqual(u.net,200+290);
});
t('bitişik satırlar (08:30–13:00 + 13:00–18:30) paralel sayılmaz, tam gün 9 sa 10 dk',()=>{
  const u=U([R('08:30','13:00'),R('13:00','18:30')]);
  assert.strictEqual(u.blocks.length,2); assert.strictEqual(u.par,false); assert.strictEqual(u.net,550);
});
t('gece satırı 20:00–04:00 → wkNetX ile aynı (ertesi güne taşar)',()=>{
  const u=U([R('20:00','04:00')]);
  assert.strictEqual(u.net,X('20:00','04:00').net); assert.strictEqual(u.net,480); assert.strictEqual(u.blocks[0].nd,true);
  assert.strictEqual(H(u.blocks[0].y),'04:00');
});
t('gece satırı + aynı gece paralel 22:00–02:00 → birleşim 20:00–04:00',()=>{
  const u=U([R('20:00','04:00'),R('22:00','02:00')]);
  assert.strictEqual(u.blocks.length,1); assert.strictEqual(u.net,480); assert.strictEqual(u.par,true);
});
t('gece satırı ertesi sabahın molasını düşer (20:00–11:00 → 10:30–10:40 molası)',()=>{
  const u=U([R('20:00','11:00')]); assert.strictEqual(u.net,X('20:00','11:00').net); assert.strictEqual(u.br,10);
});
t('saati eksik / geçersiz satırlar süreye girmez, "none" listesine düşer',()=>{
  const u=U([R('',''),R('08:40','18:20'),R('09:00','09:00'),R('08:40','')]);
  assert.strictEqual(u.net,530); assert.strictEqual(JSON.stringify(u.none),JSON.stringify([0,2,3]));
});
t('üç makine: ikisi paralel, biri öğleden sonra ayrı',()=>{
  const u=U([R('08:30','12:00'),R('08:30','12:00'),R('13:30','18:30')]);
  assert.strictEqual(u.blocks.length,2); assert.strictEqual(u.blocks[0].items.length,2); assert.strictEqual(u.net,490); assert.strictEqual(u.sum,690);
});
console.log('\n'+n+' test geçti');
