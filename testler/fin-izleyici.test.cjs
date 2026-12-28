// Maaş ve giderler: muhasebe (Giderler + Maaşlar'da yazabilir, Plan ve ekran dışı yok) — finOwner / finViewer / finAcc / finEdit
// Çalıştır: node testler/fin-izleyici.test.cjs — e-postalar index.html'den okunur, ekrana yazılmaz.
const fs=require('fs'), path=require('path'), vm=require('vm'), assert=require('assert');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function grab(name){
  const i=html.indexOf('function '+name+'('); if(i<0)throw new Error(name+' bulunamadı');
  let d=0, j=html.indexOf('{',i);
  for(let k=j;k<html.length;k++){const c=html[k]; if(c==='{')d++; else if(c==='}'){d--; if(!d)return html.slice(i,k+1)}}
  throw new Error(name+' kapanmadı');
}
const OW=html.match(/var FIN_OWNERS=\[[^\]]*\];/)[0], VW=html.match(/var FIN_VIEWERS=\[[^\]]*\];/)[0];
const ctx={firebase:{auth:()=>({currentUser:ctx.__u})}}; vm.createContext(ctx);
vm.runInContext([OW,VW,grab('finOwner'),grab('finViewer'),grab('finAcc'),grab('finEdit')].join('\n')+'\nthis.O=finOwner;this.V=finViewer;this.R=finAcc;this.E=finEdit;this.OL=FIN_OWNERS;this.VL=FIN_VIEWERS;',ctx);
const {O,V,R,E,OL,VL}=ctx; const as=e=>{ctx.__u=e===null?null:{email:e}};
let n=0; const t=(ad,f)=>{f(); n++; console.log('✓',ad)};
t('listeler dolu ve ayrık',()=>{assert.ok(OL.length>=1&&VL.length>=1); VL.forEach(v=>assert.ok(OL.indexOf(v)<0))});
t('sahip: sahip + açar + yazar, muhasebe değil',()=>{as(OL[0]); assert.strictEqual(O(),true); assert.strictEqual(V(),true); assert.strictEqual(R(),false); assert.strictEqual(E(),true)});
t('muhasebe: sahip DEĞİL, açar ve yazar',()=>{as(VL[0]); assert.strictEqual(O(),false); assert.strictEqual(V(),true); assert.strictEqual(R(),true); assert.strictEqual(E(),true)});
t('izleyici büyük harfle girse de tanınır',()=>{as(VL[0].toUpperCase()); assert.strictEqual(V(),true); assert.strictEqual(O(),false)});
t('başka e-posta: hiçbiri',()=>{as('baska@ornek.test'); assert.strictEqual(O(),false); assert.strictEqual(V(),false); assert.strictEqual(R(),false); assert.strictEqual(E(),false)});
t('benzer ama farklı e-posta tanınmaz',()=>{as('x'+VL[0]); assert.strictEqual(V(),false); as(VL[0]+'.tr'); assert.strictEqual(V(),false)});
t('oturum yok / e-postasız (anonim): hiçbiri',()=>{as(null); assert.strictEqual(V(),false); as(''); assert.strictEqual(V(),false); ctx.__u={}; assert.strictEqual(V(),false)});
// maaş ekranında yazanlar sahip ya da muhasebe ister (başka kullanıcı yazamaz)
['finSave','finBrSave','finMsoSave','brAvOpen','brAvSave','brAvDel','brAvClick'].forEach(fn=>t(fn+' sahip/muhasebe kilitli',()=>{
  const b=grab(fn); assert.ok(/finEdit\(\)/.test(b.split('\n').slice(0,3).join('\n')),fn)}));
// ekran dışı (gelecek planı hesaplayıcı, kasa) yalnız sahip
['calcSaveNow','openCalc','openFV'].forEach(fn=>t(fn+' yalnız sahip',()=>{
  const b=grab(fn); assert.ok(/finOwner\(\)/.test(b.split('\n').slice(0,3).join('\n')),fn)}));
t('brAvSet kilitli',()=>assert.ok(/function brAvSet\(eid,list\)\{if\(!finEdit\(\)\)return;/.test(html)));
t('Plan dalı yalnız sahipte çizilir; izleyicide plan durumu Giderler’e döner',()=>{const b=grab('renderFin'); assert.ok(/finTab==="plan"&&finOwner\(\)/.test(b)); assert.ok(/ro&&finTab==="plan"\)finTab="gider"/.test(b)); assert.ok(/\$\("finTabP"\)\.hidden=ro/.test(b))});
t('Plan düğmesi tıklaması sahip ister',()=>assert.ok(/\$\("finTabP"\)\.addEventListener\("click",function\(\)\{if\(!finOwner\(\)\)return;/.test(html)));
t('yenilikler "sahip" maddeleri hâlâ yalnız sahibe (izleyiciye değil)',()=>assert.ok(/window\.__finOwner=finOwner;/.test(html)));
t('Plan api owner() sahibe bağlı',()=>assert.ok(/owner:function\(\)\{return finOwner\(\)\}/.test(html)));
console.log('\n'+n+' test geçti');
