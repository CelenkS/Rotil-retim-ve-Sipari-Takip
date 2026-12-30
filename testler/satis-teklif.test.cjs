// Satış teklifleri: toplamlar (iskonto + KDV), yüzde değişim, teklif no sırası, durum geçişleri,
// versiyon karşılaştırması ve teklif → üretim siparişi satırı eşlemesi.
// Çalıştır: node testler/satis-teklif.test.cjs — örnek veriler hayalîdir.
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function grab(name){
  const i=html.indexOf('function '+name+'('); if(i<0)throw new Error(name+' bulunamadı');
  let d=0, j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){const c=html[k]; if(c==='{')d++; else if(c==='}'){d--; if(!d)return html.slice(i,k+1)}}
  throw new Error(name+' kapanmadı');
}
const ST=html.match(/var SQ_ST=\{[^}]*\};/)[0];
const fns=['sqR2','sqUnitNet','sqLine','sqTotals','sqPct','sqNextRef','sqStOf','sqTabOf','sqNext','sqCompare','sqOrderLines'];
const ctx={}; vm.createContext(ctx);
vm.runInContext([ST].concat(fns.map(grab)).join('\n')+'\n'+fns.map(f=>'this.'+f+'='+f+';').join(''),ctx);
const S={}; fns.forEach(f=>{S[f]=(...a)=>{const r=ctx[f](...a); return r&&typeof r==='object'?JSON.parse(JSON.stringify(r)):r}});
let n=0; const t=(ad,f)=>{f(); n++; console.log('✓',ad)};
const L=(key,qty,price,disc)=>({key,mid:key,name:key.toUpperCase(),code:key.toUpperCase(),qty,price,disc:disc||0});

t('satır tutarı: miktar × fiyat, iskonto düşülür',()=>{
  assert.deepStrictEqual(S.sqLine(L('a',500,142)),{gross:71000,disc:0,net:71000});
  assert.deepStrictEqual(S.sqLine(L('b',300,210,5)),{gross:63000,disc:3150,net:59850});
  assert.strictEqual(S.sqUnitNet(L('b',300,210,5)),199.5);
});
t('iskonto 0–100 arasına sıkıştırılır; boş/hatalı değerler 0',()=>{
  assert.strictEqual(S.sqLine(L('a',10,10,150)).net,0);
  assert.strictEqual(S.sqLine(L('a',10,10,-5)).net,100);
  assert.deepStrictEqual(S.sqLine({qty:'',price:'x'}),{gross:0,disc:0,net:0});
});
t('toplamlar: ara toplam, iskonto, KDV hariç, KDV, genel toplam',()=>{
  const ls=[L('a',500,142),L('b',800,98),L('c',300,210,5)];
  assert.deepStrictEqual(S.sqTotals(ls,true,20),{gross:212400,disc:3150,net:209250,kdv:41850,total:251100});
  assert.deepStrictEqual(S.sqTotals(ls,false,20),{gross:212400,disc:3150,net:209250,kdv:0,total:209250});
  assert.deepStrictEqual(S.sqTotals([],true,20),{gross:0,disc:0,net:0,kdv:0,total:0});
});
t('kuruş yuvarlama iki hane',()=>{
  const x=S.sqTotals([L('a',3,0.333)],true,20); assert.strictEqual(x.net,1); assert.strictEqual(x.kdv,0.2); assert.strictEqual(x.total,1.2);
  assert.strictEqual(S.sqR2(0.1+0.2),0.3);
});
t('yüzde değişim tek ondalık; taban 0 ise null',()=>{
  assert.strictEqual(S.sqPct(209250,220850),5.5);
  assert.strictEqual(S.sqPct(142,130),-8.5);
  assert.strictEqual(S.sqPct(100,100),0);
  assert.strictEqual(S.sqPct(0,50),null);
  assert.strictEqual(S.sqPct(undefined,50),null);
});
t('teklif no: yıl içinde en büyük + 1, üç hane',()=>{
  assert.strictEqual(S.sqNextRef([],2026),'TK-2026-001');
  assert.strictEqual(S.sqNextRef([{ref:'TK-2026-007'},{ref:'TK-2026-012'},{ref:'TK-2025-099'},{ref:'xx'},{}],2026),'TK-2026-013');
  assert.strictEqual(S.sqNextRef([{ref:'TK-2026-999'}],2026),'TK-2026-1000');
  assert.strictEqual(S.sqNextRef([{ref:'TK-2025-040'}],2027),'TK-2027-001');
});
t('süresi dolan: yalnız gönderilen/pazarlıktaki teklif geçerlilik geçince',()=>{
  assert.strictEqual(S.sqStOf({status:'gonderildi',valid:'2026-12-01'},'2026-12-30'),'sure');
  assert.strictEqual(S.sqStOf({status:'pazarlik',valid:'2026-12-30'},'2026-12-30'),'pazarlik');
  assert.strictEqual(S.sqStOf({status:'taslak',valid:'2026-01-01'},'2026-12-30'),'taslak');
  assert.strictEqual(S.sqStOf({status:'onay',valid:'2026-01-01'},'2026-12-30'),'onay');
  assert.strictEqual(S.sqStOf({status:'bilinmeyen'},'2026-12-30'),'taslak');
  assert.strictEqual(S.sqStOf({},'2026-12-30'),'taslak');
});
t('sekmeler: kaybedilen = reddedildi + süresi doldu; siparişe dönüşen onaylananda',()=>{
  assert.strictEqual(S.sqTabOf('red'),'kayip'); assert.strictEqual(S.sqTabOf('sure'),'kayip');
  assert.strictEqual(S.sqTabOf('siparis'),'onay'); assert.strictEqual(S.sqTabOf('pazarlik'),'pazarlik');
});
t('durum geçişleri',()=>{
  assert.strictEqual(S.sqNext('taslak','send'),'gonderildi');
  assert.strictEqual(S.sqNext('pazarlik','send'),'pazarlik');
  assert.strictEqual(S.sqNext('gonderildi','counter'),'pazarlik');
  assert.strictEqual(S.sqNext('taslak','counter'),null);
  assert.strictEqual(S.sqNext('pazarlik','approve'),'onay');
  assert.strictEqual(S.sqNext('onay','convert'),'siparis');
  assert.strictEqual(S.sqNext('pazarlik','convert'),null);
  assert.strictEqual(S.sqNext('siparis','reject'),null);
  assert.strictEqual(S.sqNext('siparis','approve'),null);
  assert.strictEqual(S.sqNext('red','reopen',true),'pazarlik');
  assert.strictEqual(S.sqNext('red','reopen',false),'gonderildi');
});
t('karşılaştırma: ilk / karşı teklif / son, satır ve toplam yüzdeleri',()=>{
  const r1={kind:'biz',lines:[L('a',500,142),L('b',800,98),L('c',300,210,5)]};
  const r2={kind:'musteri',lines:[L('a',500,130),L('b',1000,90),L('c',300,210,5)]};
  const r3={kind:'biz',lines:[L('a',500,136),L('b',1000,93),L('c',300,210,5)]};
  const C=S.sqCompare([r1,r2,r3]);
  assert.strictEqual(C.rows.length,3);
  const a=C.rows[0]; assert.strictEqual(a.cells[1].dPrice,-8.5); assert.strictEqual(a.cells[2].dPrice,4.6); assert.strictEqual(a.pctUnit,-4.2);
  assert.ok(a.cells[1].chP); assert.ok(!a.cells[1].chQ);
  const b=C.rows[1]; assert.ok(b.cells[1].chQ); assert.strictEqual(b.first.net,78400); assert.strictEqual(b.last.net,93000);
  const c=C.rows[2]; assert.ok(!c.cells[2].chP); assert.strictEqual(c.pctUnit,0);
  assert.deepStrictEqual(C.tots.map(x=>x.net),[209250,214850,220850]);
  assert.strictEqual(C.pctNet,5.5); assert.strictEqual(C.diffNet,11600);
});
t('karşılaştırma: sonradan eklenen ve çıkarılan satır',()=>{
  const C=S.sqCompare([{lines:[L('a',1,10),L('b',1,20)]},{lines:[L('a',1,10),L('d',2,5)]}]);
  const b=C.rows.find(r=>r.key==='b'), d=C.rows.find(r=>r.key==='d');
  assert.ok(b.removed); assert.strictEqual(b.cells[1],null); assert.strictEqual(b.pctUnit,null);
  assert.strictEqual(d.cells[0],null); assert.ok(d.cells[1].isNew); assert.ok(!d.removed);
});
t('kayıtlı toplam varsa (tot) o kullanılır',()=>{
  const C=S.sqCompare([{tot:{net:100},lines:[L('a',1,1)]},{tot:{net:110},lines:[]}]);
  assert.strictEqual(C.pctNet,10);
});
t('teklif → sipariş satırları: iskontolu birim fiyat, satır termini, 0 adet atlanır',()=>{
  const rev={kdvOn:true,kdv:20,lines:[L('a',500,136),L('c',300,210,5),L('z',0,10)]};
  const o=S.sqOrderLines(rev,{a:'2027-02-01'},'2027-01-29');
  assert.strictEqual(o.length,2);
  assert.strictEqual(o[0].price,136); assert.strictEqual(o[0].dd,'2027-02-01'); assert.strictEqual(o[0].tax,20); assert.strictEqual(o[0].qty,500);
  assert.strictEqual(o[1].price,199.5); assert.strictEqual(o[1].dd,'2027-01-29'); assert.strictEqual(o[1].mid,'c'); assert.strictEqual(o[1].oid,'');
  assert.strictEqual(S.sqOrderLines({kdvOn:false,kdv:20,lines:[L('a',1,1)]})[0].tax,0);
  assert.deepStrictEqual(S.sqOrderLines(null),[]);
});
t('slMakeOrders satır terminini kullanır (yoksa beklenen teslim)',()=>assert.ok(/dd:l\.dd\|\|o\.expected\|\|""/.test(grab('slMakeOrders'))));
t('Satış menüde: yan çubuk ve hızlı kutucuk',()=>{assert.ok(/it\("sl","sl","Satış"\)/.test(html)); assert.ok(/\["sl","sl","Satış"\]/.test(html))});
console.log('\n'+n+' test geçti');
