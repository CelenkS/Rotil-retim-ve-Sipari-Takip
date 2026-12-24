// Puantaj: elemanın günlük toplam çalışma süresi (saat aralıklarının birleşimi, molalar bir kez düşülür)
// + mesai ayrımı: satırın 18:30 sonrası (gece yarısını geçen kısım dahil) mesai puantajına gider, normal toplama girmez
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
vm.runInContext(wk+'\n'+['wkMin','wkNet','wkNetX','wkSpan','wkBrIn','wkUnion','wkHMx','wkFmt','puSplit','puSplitRows'].map(grab).join('\n')+'\nthis.U=wkUnion;this.X=wkNetX;this.F=wkFmt;this.H=wkHMx;this.S=puSplitRows;',ctx);
const {U,X,F,H,S}=ctx;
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

/* ---- mesai ayrımı ---- */
const RQ=(id,a,b,q)=>({id,a,b,q});
t('gece satırı 20:00–04:00 tamamen mesai: normal toplama girmez, mesai toplamında 8 sa',()=>{
  const s=S([RQ('n1','08:30','18:30',500),RQ('g1','20:00','04:00',210)]);
  assert.strictEqual(s.n.length,1); assert.strictEqual(s.n[0].id,'n1'); assert.strictEqual(U(s.n).net,550);
  assert.strictEqual(s.m.length,1); assert.strictEqual(s.m[0].id,'g1'); assert.strictEqual(U(s.m).net,480); assert.strictEqual(s.m[0].q,210);
});
t('18:30 ve sonrası başlayan satır (18:30–22:00) mesai, 18:30 biten satır normal',()=>{
  const s=S([RQ('a','13:30','18:30',100),RQ('b','18:30','22:00',190)]);
  assert.strictEqual(s.n.map(r=>r.id).join(),['a'].join()); assert.strictEqual(s.m.map(r=>r.id).join(),['b'].join());
  assert.strictEqual(U(s.m).net,210);
});
t('taşan satır 17:00–20:00 bölünür: 17:00–18:30 normal, 18:30–20:00 mesai, adet orantılı',()=>{
  const s=S([RQ('x','17:00','20:00',200)]);
  assert.strictEqual(s.n[0].a,'17:00'); assert.strictEqual(s.n[0].b,'18:30'); assert.strictEqual(s.m[0].a,'18:30'); assert.strictEqual(s.m[0].b,'20:00');
  assert.strictEqual(U(s.n).net,90); assert.strictEqual(U(s.m).net,90);
  assert.strictEqual(s.n[0].q+s.m[0].q,200); assert.strictEqual(s.n[0].q,100);
  assert.strictEqual(s.n[0]._pt,'n'); assert.strictEqual(s.m[0]._pt,'m'); assert.strictEqual(s.m[0]._b0,'20:00');
});
t('16:00–02:00 gece yarısını geçen satır: 16:10 molası normal kısımdan düşer, mesai 7 sa 30 dk',()=>{
  const s=S([RQ('y','16:00','02:00',300)]);
  assert.strictEqual(U(s.n).net,140); assert.strictEqual(U(s.m).net,450);
  assert.strictEqual(s.n[0].q,Math.round(300*140/590)); assert.strictEqual(s.n[0].q+s.m[0].q,300);
});
t('mesai molası yalnızca içine düşerse düşülür (20:00–11:00 → ertesi sabah 10:30–10:40)',()=>{
  const s=S([RQ('z','20:00','11:00',1)]); assert.strictEqual(U(s.m).br,10); assert.strictEqual(U(s.m).net,900-10);
});
t('saatsiz ve 08:30 öncesi başlayan satırlar normal tarafta kalır; adet boşsa boş kalır',()=>{
  const s=S([RQ('s','','',5),RQ('e','07:30','12:00',90),RQ('b','17:00','19:00','')]);
  assert.strictEqual(s.n.map(r=>r.id).join(),['s','e','b'].join()); assert.strictEqual(s.m.map(r=>r.id).join(),['b'].join());
  assert.strictEqual(s.n[2].q,''); assert.strictEqual(s.m[0].q,'');
});
t('normal toplam + mesai toplamı = tüm satırların birleşimi (gün içi + gece)',()=>{
  const rows=[RQ('a','08:30','18:30',1),RQ('b','17:00','20:00',1),RQ('c','20:00','04:00',1)], s=S(rows);
  assert.strictEqual(U(s.n).net+U(s.m).net,U(rows).net);
});
console.log('\n'+n+' test geçti');
