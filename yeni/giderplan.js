/* yeni/giderplan.js — "Maaş ve giderler" › Plan sekmesi: HAYALİ gider planlaması (sadece sahip).
   KESİN KURAL: Bu dosya gerçek maaş / gider / sigorta / mesai kayıtlarına ASLA yazmaz. Gerçek veriden plana
   yalnızca KOPYA alınır (tek yön). Gerçek veriyi window.__finPlanApi (index.html, salt-okunur köprü) üzerinden okur.
   Kayıt yeri: fin_ay/giderplan/plans/{planId}  — fin_ay altında ayrı bir alt koleksiyon. Üst belge (fin_ay/giderplan)
   hiç yazılmaz, bu yüzden fin_ay koleksiyon okuması (finDocs → toplamlar, geçmiş, ana sayfa, asistan) onu görmez;
   tam yedek fin_ay'ı hiç okumaz. Veritabanı yoksa bu cihazın tarayıcısında (localStorage) tutulur ve ekranda yazar.
   Yazı tipi ayarlanmaz (uygulamanın Outfit tipografisi miras alınır). */
(function(){
  "use strict";
  var A=window.__finPlanApi; if(!A||window.FinPlan)return;
  var D=document, COLP="fin_ay/giderplan/plans", LSK="gp_plans_local", LSC="gp_cur";
  var plans={}, order=[], curId="", unsub=null, watched=false, dirty={}, saveT=null, status="", localMode=false, root=null;
  var sel={}, pick=null, modal=null, pendingRender=false, delArm="", natOpen=false;
  var VI="#7B5CC4";
  function esc(s){return A.esc(String(s==null?"":s))}
  function money(n){return A.money(+n||0)}
  function rid(){return Date.now().toString(36).slice(-4)+Math.random().toString(36).slice(2,7)}
  function num(v){return A.moneyParse(v)}
  function mk(){return A.month}
  function pct(a,b){if(!b)return a?null:0; return (a-b)/b*100}
  function pctTxt(p){if(p===null)return "yeni"; var r=Math.abs(p)<10?Math.round(Math.abs(p)*10)/10:Math.round(Math.abs(p)); return (p>0?"+":p<0?"−":"")+"%"+String(r).replace(".",",")}
  function sgn(d){return (d>0?"+":d<0?"−":"")+money(Math.abs(d))+" ₺"}
  function db(){try{return A.db()}catch(e){return null}}
  function cur(){return plans[curId]||null}

  /* ---------- stil ---------- */
  var CSS=[
  '#fin .gp{--gp:'+VI+';--gpt:color-mix(in srgb,var(--gp) 9%,var(--surface,#fff));--gpl:color-mix(in srgb,var(--gp) 42%,transparent)}',
  '#fin .gp-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:2px 0 12px}',
  '#fin .gp-badge,.gp-ov .gp-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:99px;background:var(--gp,'+VI+');color:#fff;font:800 11.5px var(--font-ui);letter-spacing:.08em;white-space:nowrap}',
  '#fin .gp-badge i{font-style:normal;font-weight:700;letter-spacing:0;opacity:.9}',
  '#fin .gp-chips{display:flex;gap:6px;flex-wrap:wrap;flex:1;min-width:0}',
  '#fin .gp-chip{border:1.5px dashed var(--gpl);background:var(--surface,#fff);color:var(--ink);border-radius:12px;padding:8px 12px;font:700 13px var(--font-ui);cursor:pointer;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#fin .gp-chip[aria-pressed="true"]{background:var(--gp);border-style:solid;border-color:var(--gp);color:#fff}',
  '#fin .gp-chip.add{border-style:solid;border-color:var(--line);color:var(--gp)}',
  '#fin .gp-card{position:relative;background:var(--surface,#fff);border:2px dashed var(--gpl);border-radius:22px;padding:16px;margin-bottom:12px}',
  '#fin .gp-card::before{content:"PLAN";position:absolute;top:-9px;right:16px;background:var(--surface,#fff);color:var(--gp);font:800 10px var(--font-ui);letter-spacing:.14em;padding:0 6px}',
  '#fin .gp-head{background:var(--gpt)}',
  '#fin .gp-head::before{background:var(--gpt);border-radius:4px}',
  '#fin .gp-hrow{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap}',
  '#fin .gp-hrow h2{margin:0;font:800 20px var(--font-head);color:var(--ink);word-break:break-word}',
  '#fin .gp-hrow small{display:block;margin-top:3px;font:600 12.5px var(--font-ui);color:var(--ink2)}',
  '#fin .gp-acts{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}',
  '#fin .gp-b{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface,#fff);color:var(--ink);border-radius:12px;padding:8px 12px;font:700 13px var(--font-ui);cursor:pointer;white-space:nowrap}',
  '#fin .gp-b:hover{border-color:var(--gpl)}',
  '#fin .gp-b.pri{background:var(--gp);border-color:var(--gp);color:#fff}',
  '#fin .gp-b.bad{color:var(--bad,#c0392b)}',
  '#fin .gp-b.arm{background:var(--bad,#c0392b);border-color:var(--bad,#c0392b);color:#fff}',
  '#fin .gp-b:disabled{opacity:.45;cursor:default}',
  '#fin .gp-note{margin-top:10px;font:600 12.5px var(--font-ui);color:var(--ink2);line-height:1.45}',
  '#fin .gp-note b{color:var(--gp)}',
  '#fin .gp-warn{margin-top:10px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,#E3A33C 16%,transparent);font:700 12.5px var(--font-ui);color:var(--ink)}',
  '#fin .gp-sumtop{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end}',
  '#fin .gp-k small{display:block;font:700 11.5px var(--font-ui);color:var(--ink2);letter-spacing:.04em}',
  '#fin .gp-k b{display:block;margin-top:3px;font:800 26px var(--font-num);color:var(--ink);white-space:nowrap}',
  '#fin .gp-k.pl b{color:var(--gp)}',
  '#fin .gp-k.re b{font-size:19px;color:var(--ink2)}',
  '#fin .gp-diff{padding:8px 12px;border-radius:14px;text-align:right;font:800 15px var(--font-num);white-space:nowrap}',
  '#fin .gp-diff small{display:block;font:700 11px var(--font-ui);opacity:.85}',
  '#fin .gp-up{background:color-mix(in srgb,#D9534F 13%,transparent);color:#B2362F}',
  '#fin .gp-dn{background:color-mix(in srgb,#2F9E6E 14%,transparent);color:#1F7A52}',
  '#fin .gp-eq{background:var(--soft);color:var(--ink2)}',
  '#fin .gp-bars{margin-top:14px;display:grid;gap:7px}',
  '#fin .gp-bars .bl{display:grid;grid-template-columns:62px 1fr;gap:8px;align-items:center;font:700 11.5px var(--font-ui);color:var(--ink2)}',
  '#fin .gp-bars .fcbar{height:14px}',
  '#fin .gp-bars .bl.re .fcbar{height:8px;opacity:.55}',
  '#fin .gp-tbl{width:100%;border-collapse:collapse;margin-top:12px;font:600 13px var(--font-ui)}',
  '#fin .gp-tbl th{font:700 11px var(--font-ui);color:var(--ink2);text-align:right;padding:6px 4px;border-bottom:1px solid var(--line);letter-spacing:.03em}',
  '#fin .gp-tbl th:first-child,#fin .gp-tbl td:first-child{text-align:left}',
  '#fin .gp-tbl td{padding:7px 4px;border-bottom:1px solid var(--line);text-align:right;font-family:var(--font-num);white-space:nowrap;color:var(--ink)}',
  '#fin .gp-tbl td:first-child{font-family:var(--font-ui);font-weight:700;white-space:normal}',
  '#fin .gp-tbl td:first-child i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:0}',
  '#fin .gp-tbl tr:last-child td{border-bottom:0}',
  '#fin .gp-tbl tfoot td{font-weight:800;border-top:2px solid var(--line);border-bottom:0}',
  '#fin .gp-tbl .u{color:#B2362F}#fin .gp-tbl .d{color:#1F7A52}#fin .gp-tbl .z{color:var(--ink2)}',
  '#fin .gp-sh{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}',
  '#fin .gp-sh h3{margin:0;font:800 16px var(--font-head);color:var(--ink)}',
  '#fin .gp-sh h3 small{font:700 12px var(--font-ui);color:var(--ink2);margin-left:6px}',
  '#fin .gp-sh .gp-acts{margin-left:auto}',
  '#fin .gp-raise{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:14px;background:var(--gpt);margin-bottom:10px;font:700 13px var(--font-ui);color:var(--ink)}',
  '#fin .gp-raise input[type=text]{width:74px;height:36px;border:1px solid var(--line);border-radius:10px;background:var(--surface,#fff);text-align:right;padding:0 8px;font:800 14px var(--font-num);color:var(--ink)}',
  '#fin .gp-raise label{display:inline-flex;align-items:center;gap:5px;font:600 12.5px var(--font-ui);color:var(--ink2)}',
  '#fin .gp-row{display:grid;grid-template-columns:22px minmax(0,1fr) 118px 108px auto;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line)}',
  '#fin .gp-row.gi{grid-template-columns:36px minmax(0,1fr) 128px auto}',
  '#fin .gp-row:last-of-type{border-bottom:0}',
  '#fin .gp-row input[type=checkbox],.gp-ov input[type=checkbox]{width:18px;height:18px;accent-color:var(--gp,'+VI+');margin:0}',
  '#fin .gp-who{display:flex;align-items:center;gap:10px;min-width:0}',
  '#fin.finplan>.hero,#fin.finplan>.ohero{display:none!important}','#fin.finplan{grid-template-columns:minmax(0,1fr)!important;max-width:none!important}','#fin.finplan>*{grid-column:1/-1!important;max-width:none!important;width:auto!important}','#fin .gp-av.ph{padding:0;overflow:hidden;background:var(--line)}','#fin .gp-av.ph img{width:100%;height:100%;object-fit:cover;display:block}','#fin .gp-av{flex:0 0 auto;width:36px;height:36px;border-radius:12px;display:grid;place-items:center;font:800 13px var(--font-ui);color:#fff;background:#8892A6}',
  '#fin .gp-av.hy{background:transparent;border:1.5px dashed var(--gp);color:var(--gp)}',
  '#fin .gp-ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;font-size:18px;background:color-mix(in srgb,var(--c,#8892A6) 18%,transparent)}',
  '#fin .gp-nm{min-width:0;flex:1}',
  '#fin .gp-nm b{display:block;font:800 14px var(--font-ui);color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#fin .gp-nm .h{display:block;margin-top:2px;font:600 11.5px var(--font-ui);color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '#fin .gp-nm .h em{font-style:normal;font-weight:800;padding:1px 6px;border-radius:6px;margin-left:4px}',
  '#fin .gp-nm .h em.u{background:color-mix(in srgb,#D9534F 13%,transparent);color:#B2362F}',
  '#fin .gp-nm .h em.d{background:color-mix(in srgb,#2F9E6E 14%,transparent);color:#1F7A52}',
  '#fin .gp-nm .h em.hy{background:var(--gpt);color:var(--gp)}',
  '#fin .gp-nm input{display:block;width:100%;height:32px;border:1px dashed var(--gpl);border-radius:9px;background:transparent;padding:0 8px;font:700 13.5px var(--font-ui);color:var(--ink);box-sizing:border-box}',
  '#fin .gp-nm input+input{margin-top:4px;height:28px;font:600 12px var(--font-ui);color:var(--ink2)}',
  '#fin .gp-f{display:block;min-width:0}',
  '#fin .gp-f span{display:block;font:700 10.5px var(--font-ui);color:var(--ink2);letter-spacing:.04em;margin-bottom:3px}',
  '#fin .gp-f input,#fin .gp-mes input{display:block;width:100%;height:40px;border:1.5px dashed var(--gpl);border-radius:12px;background:var(--gpt);color:var(--ink);font:800 15px var(--font-num);text-align:right;padding:0 10px;box-sizing:border-box}',
  '#fin .gp input:focus{outline:0;border-style:solid;border-color:var(--gp);box-shadow:none}',
  '#fin .gp-ra{display:flex;gap:4px;justify-content:flex-end}',
  '#fin .gp-x{width:34px;height:34px;border-radius:10px;border:1px solid var(--line);background:var(--surface,#fff);color:var(--ink2);font:800 15px var(--font-ui);cursor:pointer;display:grid;place-items:center;padding:0}',
  '#fin .gp-x:hover{color:var(--gp);border-color:var(--gpl)}',
  '#fin .gp-x.rm:hover{color:var(--bad,#c0392b)}',
  '#fin .gp-empty{padding:18px 12px;text-align:center;font:600 13px var(--font-ui);color:var(--ink2);border-radius:14px;background:var(--soft)}',
  '#fin .gp-dtw{overflow-x:auto}','#fin .gp-dt{width:100%;border-collapse:collapse;font:600 13px var(--font-ui);color:var(--ink)}','#fin .gp-dt th{font:700 11px var(--font-ui);color:var(--ink2);text-align:right;padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}','#fin .gp-dt th:first-child,#fin .gp-dt td:first-child{text-align:left}','#fin .gp-dt td{text-align:right;padding:9px 8px;border-bottom:1px solid var(--line);font-family:var(--font-num);white-space:nowrap}','#fin .gp-dt td:first-child{font-family:var(--font-ui);white-space:normal}','#fin .gp-dt td small{display:block;font:600 11px var(--font-ui);color:var(--ink2)}','#fin .gp-dt .hm{color:var(--ink2)}','#fin .gp-dt .u{color:#C0392B}','#fin .gp-dt .d{color:#1E8449}','#fin .gp-dt tfoot td{border-bottom:0;border-top:2px solid var(--line);font-weight:800}','@media(max-width:600px){#fin .gp-dt .hm{display:none}#fin .gp-dt td,#fin .gp-dt th{padding:8px 5px;font-size:12px}}','#fin .gp-sub{display:flex;justify-content:space-between;gap:10px;padding-top:10px;margin-top:4px;border-top:2px solid var(--line);font:800 14px var(--font-num);color:var(--ink)}',
  '#fin .gp-nat{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:2px 0 14px}',
  '#fin .gp-nat .nc{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface,#fff);font:600 13px var(--font-ui);color:var(--ink2)}',
  '#fin .gp-nat .nc b{font:700 14px var(--font-ui);color:var(--ink)}',
  '#fin .gp-nat button.nc{cursor:pointer}','#fin .gp-nat button.nc:hover,#fin .gp-nat button.nc[aria-expanded="true"]{border-color:var(--gpl);color:var(--gp)}',
  '#fin .gp-nat .nd{flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;border-radius:14px;background:var(--soft)}',
  '#fin .gp-nat .nd span{font:600 13px var(--font-ui);color:var(--ink2);padding:4px 10px;border-radius:999px;background:var(--surface,#fff)}','#fin .gp-nat .nd span b{color:var(--ink)}',
  '#fin .gp-sub small{font:700 12px var(--font-ui);color:var(--ink2)}',
  '#fin .gp-mes{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;align-items:end}',
  '#fin .gp-mes label span{display:block;font:700 10.5px var(--font-ui);color:var(--ink2);letter-spacing:.04em;margin-bottom:3px}',
  '#fin .gp-mes .eq{height:40px;display:flex;align-items:center;justify-content:flex-end;font:800 17px var(--font-num);color:var(--gp)}',
  '#fin .gp-st{margin-top:6px;font:600 12px var(--font-ui);color:var(--ink2);text-align:center}',
  '#fin .gp-hero{text-align:center;padding:26px 16px}',
  '#fin .gp-hero h2{margin:8px 0 6px;font:800 20px var(--font-head);color:var(--ink)}',
  '#fin .gp-hero p{margin:0 auto 14px;max-width:460px;font:600 13.5px var(--font-ui);color:var(--ink2);line-height:1.5}',
  '@media (max-width:560px){',
  ' #fin .gp-sumtop{grid-template-columns:1fr 1fr}#fin .gp-diff{grid-column:1/-1;text-align:left;display:flex;justify-content:space-between;align-items:center}',
  ' #fin .gp-k b{font-size:22px}#fin .gp-k.re b{font-size:17px}',
  ' #fin .gp-row>.c{grid-area:c}#fin .gp-row>.gp-who{grid-area:w}#fin .gp-row>.fn{grid-area:n}#fin .gp-row>.fs{grid-area:s}#fin .gp-row>.gp-ra{grid-area:a}',
  ' #fin .gp-row{grid-template-columns:22px minmax(0,1fr) minmax(0,1fr) auto;grid-template-areas:"c w w a" ". n s .";row-gap:8px}',
  ' #fin .gp-nm .h{white-space:normal}',
  ' #fin .gp-row.gi{grid-template-columns:36px minmax(0,1fr) auto;grid-template-areas:"i w a" ". v v"}',
  ' #fin .gp-row.gi>.gp-ic{grid-area:i}#fin .gp-row.gi>.gp-nm{grid-area:w}#fin .gp-row.gi>.gp-f{grid-area:v}#fin .gp-row.gi>.gp-ra{grid-area:a}',
  ' #fin .gp-mes{grid-template-columns:1fr 1fr}#fin .gp-mes .eq{grid-column:1/-1;height:auto}',
  ' #fin .gp-tbl{font-size:12px}#fin .gp-tbl td,#fin .gp-tbl th{padding:6px 2px}#fin .gp-tbl .hm{display:none}',
  ' #fin .gp-acts{margin-left:0}',
  '}',
  /* modal */
  '.gp-ov{--gp:'+VI+';--gpt:color-mix(in srgb,var(--gp) 9%,var(--surface,#fff));--gpl:color-mix(in srgb,var(--gp) 42%,transparent);position:fixed;inset:0;z-index:9000;background:rgba(20,18,30,.42);display:flex;align-items:center;justify-content:center;padding:16px;padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(16px,env(safe-area-inset-bottom))}',
  '.gp-md{width:min(560px,100%);max-height:100%;display:flex;flex-direction:column;background:var(--surface,#fff);color:var(--ink);border-radius:24px;border:2px dashed var(--gpl);box-shadow:0 24px 60px rgba(0,0,0,.25);overflow:hidden}',
  '.gp-md .mh{padding:16px 18px 10px;display:flex;align-items:center;gap:10px}',
  '.gp-md .mh h3{margin:0;font:800 18px var(--font-head);flex:1}',
  '.gp-md .mb{padding:0 18px 12px;overflow:auto;flex:1;min-height:0}',
  '.gp-md .mf{padding:12px 18px 16px;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;border-top:1px solid var(--line)}',
  '.gp-md .gp-b{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface,#fff);color:var(--ink);border-radius:12px;padding:10px 14px;font:700 13.5px var(--font-ui);cursor:pointer}',
  '.gp-md .gp-b.pri{background:var(--gp);border-color:var(--gp);color:#fff}',
  '.gp-md .gp-b.bad{background:var(--bad,#c0392b);border-color:var(--bad,#c0392b);color:#fff}',
  '.gp-md .gp-b:disabled{opacity:.45;cursor:default}',
  '.gp-md .gp-in{display:block;width:100%;height:46px;border:1px solid var(--line);border-radius:14px;background:var(--soft);color:var(--ink);padding:0 14px;font:600 15px var(--font-ui);box-sizing:border-box}',
  '.gp-md .gp-in:focus{outline:0;border-color:var(--gp);box-shadow:none;background:var(--surface,#fff)}',
  '.gp-md .gp-srch{padding-left:40px;background:var(--soft) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'18\' height=\'18\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23888\' stroke-width=\'2.2\' stroke-linecap=\'round\'%3E%3Ccircle cx=\'11\' cy=\'11\' r=\'7\'/%3E%3Cpath d=\'M20 20l-3.5-3.5\'/%3E%3C/svg%3E") no-repeat 13px 50%}',
  '.gp-md .lbl{display:block;font:700 12px var(--font-ui);color:var(--ink2);margin:12px 0 6px}',
  '.gp-md .opt{display:flex;gap:10px;align-items:flex-start;padding:12px;border:1.5px solid var(--line);border-radius:14px;margin-bottom:8px;cursor:pointer;font:600 13px var(--font-ui);color:var(--ink2);line-height:1.4}',
  '.gp-md .opt b{display:block;font:800 14px var(--font-ui);color:var(--ink)}',
  '.gp-md .opt:has(input:checked){border-color:var(--gp);background:var(--gpt)}',
  '.gp-md .opt input{margin-top:2px;accent-color:var(--gp)}',
  '.gp-md .dch{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 6px}',
  '.gp-md .dch button{border:1px solid var(--line);background:var(--surface,#fff);color:var(--ink);border-radius:10px;padding:6px 11px;font:700 12.5px var(--font-ui);cursor:pointer}',
  '.gp-md .dch button[aria-pressed="true"]{background:var(--gp);border-color:var(--gp);color:#fff}',
  '.gp-md .pl{display:flex;align-items:center;gap:10px;padding:9px 4px;border-bottom:1px solid var(--line);cursor:pointer;font:600 12px var(--font-ui);color:var(--ink2)}',
  '.gp-md .pl:last-child{border-bottom:0}',
  '.gp-md .pl.dis{opacity:.5;cursor:default}',
  '.gp-md .pl .t{flex:1;min-width:0}',
  '.gp-md .pl .t b{display:block;font:800 13.5px var(--font-ui);color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
  '.gp-md .pl .m{font:800 13px var(--font-num);color:var(--ink);text-align:right;white-space:nowrap}',
  '.gp-md .pl .m small{display:block;font:600 11px var(--font-ui);color:var(--ink2)}',
  '.gp-md .cnt{font:700 12px var(--font-ui);color:var(--ink2);margin:4px 0 2px;display:flex;justify-content:space-between;align-items:center;gap:8px}',
  '.gp-md .cnt button{border:0;background:none;color:var(--gp);font:800 12.5px var(--font-ui);cursor:pointer;padding:4px 0}',
  '.gp-md p{font:600 13.5px var(--font-ui);color:var(--ink2);line-height:1.5;margin:0}'
  ].join("\n");
  var st=D.createElement("style"); st.id="gp-css"; st.textContent=CSS; D.head.appendChild(st);

  /* ---------- kayıt ---------- */
  function lsLoad(){try{var o=JSON.parse(localStorage.getItem(LSK)||"{}"); return o&&typeof o==="object"?o:{}}catch(e){return {}}}
  function lsSave(){try{localStorage.setItem(LSK,JSON.stringify(plans))}catch(e){}}
  function reorder(){order=Object.keys(plans).sort(function(a,b){return (plans[a].ts||0)-(plans[b].ts||0)})}
  function watch(){
    if(watched)return;
    var d=db();
    if(!d){ /* veritabanı (henüz) yok: bu cihazdaki kopyayla çalış; bağlantı gelince buluta geçilir */
      if(!localMode){localMode=true; plans=lsLoad(); reorder(); pickCur()}
      return;
    }
    watched=true;
    if(localMode){localMode=false; Object.keys(plans).forEach(function(id){dirty[id]=1; plans[id].__new=1}); if(Object.keys(dirty).length)setTimeout(flush,0)}
    try{
      unsub=d.collection(COLP).onSnapshot(function(snap){
        var nx={};
        snap.docs.forEach(function(x){var v=x.data(); if(v&&typeof v==="object")nx[x.id]=norm(v)});
        Object.keys(dirty).forEach(function(id){if(plans[id])nx[id]=plans[id]}); // kaydı bekleyen yerel değişiklik ezilmez
        Object.keys(plans).forEach(function(id){if(!nx[id]&&plans[id]&&plans[id].__new)nx[id]=plans[id]});
        plans=nx; reorder(); pickCur(); later();
      },function(){status="Planlar okunamadı (bağlantı ya da yetki)"; later()});
    }catch(e){watched=false; localMode=true; plans=lsLoad(); reorder(); pickCur()}
  }
  function norm(v){
    return {ad:String(v.ad||"Adsız plan"),ts:+v.ts||Date.now(),upd:+v.upd||+v.ts||Date.now(),kaynak:String(v.kaynak||""),
      kisi:(Array.isArray(v.kisi)?v.kisi:[]).map(function(k){return {r:String(k.r||rid()),e:String(k.e||""),ad:String(k.ad||""),rol:String(k.rol||""),n:+k.n||0,s:+k.s||0}}),
      gider:(Array.isArray(v.gider)?v.gider:[]).map(function(g){return {r:String(g.r||rid()),k:String(g.k||""),ad:String(g.ad||""),v:+g.v||0}}),
      mesai:{saat:+((v.mesai||{}).saat)||0,ucret:+((v.mesai||{}).ucret)||0}};
  }
  function clean(p){ /* kaydedilecek düz kopya (yalnız plan alanları) */
    return {ad:p.ad,ts:p.ts,upd:p.upd,kaynak:p.kaynak,
      kisi:p.kisi.map(function(k){return {r:k.r,e:k.e,ad:k.ad,rol:k.rol,n:+k.n||0,s:+k.s||0}}),
      gider:p.gider.map(function(g){return {r:g.r,k:g.k,ad:g.ad,v:+g.v||0}}),
      mesai:{saat:+p.mesai.saat||0,ucret:+p.mesai.ucret||0}};
  }
  function pickCur(){
    if(!curId){try{curId=localStorage.getItem(LSC)||""}catch(e){}}
    if(!plans[curId])curId=order[0]||"";
  }
  function setCur(id){curId=id; sel={}; delArm=""; try{localStorage.setItem(LSC,id)}catch(e){}}
  function touch(id){
    var p=plans[id]; if(!p||!A.owner())return; p.upd=Date.now(); dirty[id]=1; status="Kaydediliyor…"; paintStatus();
    clearTimeout(saveT); saveT=setTimeout(flush,650);
  }
  function flush(){
    clearTimeout(saveT); saveT=null;
    var ids=Object.keys(dirty); if(!ids.length)return;
    if(localMode){dirty={}; ids.forEach(function(id){if(plans[id])delete plans[id].__new}); lsSave(); status="Bu cihaza kaydedildi"; paintStatus(); return}
    var d=db(); if(!d){status="Bağlantı yok, kaydedilemedi"; paintStatus(); return}
    var jobs=ids.map(function(id){
      var p=plans[id]; if(!p)return Promise.resolve();
      return d.doc(COLP+"/"+id).set(clean(p)).then(function(){if(plans[id])delete plans[id].__new});
    });
    dirty={};
    Promise.all(jobs).then(function(){status="Kaydedildi · cihazlar arasında eşitlenir"; paintStatus()}).catch(function(){status="Kaydedilemedi, tekrar dene"; paintStatus()});
  }
  function removePlan(id){
    delete plans[id]; delete dirty[id]; reorder(); if(curId===id)setCur(order[0]||"");
    if(localMode){lsSave(); return}
    var d=db(); if(d)d.doc(COLP+"/"+id).delete().catch(function(){status="Silinemedi, tekrar dene"; paintStatus()});
  }
  function newPlan(ad,full){
    var id="p"+rid(), m=mk(), p={ad:ad||"Yeni plan",ts:Date.now(),upd:Date.now(),kaynak:m,kisi:[],gider:[],mesai:{saat:0,ucret:0},__new:1};
    plans[id]=p; reorder(); setCur(id);
    if(full){A.employees.forEach(function(e){addEmp(p,e)}); copyReal(p,true)}
    touch(id); return id;
  }

  /* ---------- gerçek veriden KOPYA (tek yön) ---------- */
  /* uyruk özeti: Türk / yabancı (tıklayınca uyruklara göre) */
  function natHtml(p,em){
    var t=0,y=0,b=0,hy=0,by={};
    p.kisi.forEach(function(k){if(k.e==="@el")return; if(!k.e){hy++;return} var e=em[k.e], n=e&&e.nat||"";
      if(!n)b++; else if(n==="Türk")t++; else {y++; by[n]=(by[n]||0)+1}});
    if(!t&&!y&&!b&&!hy)return "";
    var ks=Object.keys(by).sort(function(a,c){return by[c]-by[a]||a.localeCompare(c,"tr")});
    return '<div class="gp-nat"><span class="nc"><b>'+t+'</b> Türk</span>'+
      (y?'<button type="button" class="nc" data-gp-act="nat" aria-expanded="'+natOpen+'" aria-controls="gp-natd"><b>'+y+'</b> Yabancı '+(natOpen?'▴':'▾')+'</button>':'<span class="nc"><b>0</b> Yabancı</span>')+
      (b?'<span class="nc"><b>'+b+'</b> uyruk girilmemiş</span>':'')+(hy?'<span class="nc"><b>'+hy+'</b> hayali</span>':'')+
      (y&&natOpen?'<div class="nd" id="gp-natd">'+ks.map(function(n){return '<span><b>'+by[n]+'</b> '+esc(n)+'</span>'}).join("")+'</div>':'')+'</div>';
  }
  function empMap(){var o={}; A.employees.forEach(function(e){o[e.id]=e}); return o}
  function addEmp(p,e){
    if(p.kisi.some(function(k){return k.e===e.id}))return;
    var m=A.maas(e.id,mk());
    p.kisi.push({r:rid(),e:e.id,ad:e.name,rol:[e.role,e.dept].filter(Boolean).join(" · "),n:m.n,s:m.s});
  }
  function realOfRow(k){
    if(k.e==="@el"){var g=A.gider(mk()); return {n:g.maasEl,s:g.sigEl}}
    if(!k.e)return null;
    return A.maas(k.e,mk());
  }
  function copyReal(p,silent){
    var g=A.gider(mk()), m=A.mesai(mk());
    A.items.forEach(function(it){
      var v=g[it[0]]||0, ex=p.gider.filter(function(x){return x.k===it[0]})[0];
      if(ex)ex.v=v; else p.gider.push({r:rid(),k:it[0],ad:it[1],v:v});
    });
    if(g.maasEl||g.sigEl){
      var el=p.kisi.filter(function(k){return k.e==="@el"})[0];
      if(el){el.n=g.maasEl; el.s=g.sigEl} else p.kisi.push({r:rid(),e:"@el",ad:"Elle ek maaş / sigorta",rol:"Giderler sekmesindeki elle girilen tutar",n:g.maasEl,s:g.sigEl});
    }
    p.mesai={saat:Math.round(m.min/60*100)/100,ucret:m.rate||0};
    if(!silent)flash("Bu ayın gerçek giderleri plana kopyalandı (gerçek kayıtlar değişmedi)");
  }

  /* Yemek: plandaki kişilere göre aynı formül (öğün 200 ₺, her öğüne +3). Hayali / uyruğu girilmemiş kişi Türk sayılır. Elle yazılırsa (el) o geçerli. */
  function planYemek(p){
    var em=empMap(), tr=0, yb=0;
    p.kisi.forEach(function(k){if(k.e==="@el")return; var e=k.e&&em[k.e], n=e&&e.nat||""; if(n&&n!=="Türk")yb++; else tr++});
    return A.yemek?A.yemek(mk(),tr,yb):null;
  }
  function syncYemek(p){
    var r=p.gider.filter(function(x){return x.k==="yemek"})[0]; if(!r||r.el)return; var y=planYemek(p); if(y)r.v=y.v;
  }
  /* ---------- hesap ---------- */
  function calc(p){
    syncYemek(p);
    var n=0,s=0,it={},oz=0,man=0;
    p.kisi.forEach(function(k){n+=+k.n||0; s+=+k.s||0});
    p.gider.forEach(function(g){var v=+g.v||0; man+=v; if(g.k)it[g.k]=(it[g.k]||0)+v; else oz+=v});
    var me=Math.round((+p.mesai.saat||0)*(+p.mesai.ucret||0));
    return {n:n,s:s,me:me,it:it,oz:oz,man:man,total:n+s+me+man};
  }
  function realCalc(){
    var t=A.totals(mk()), g=A.gider(mk()), it={};
    A.items.forEach(function(x){it[x[0]]=g[x[0]]||0});
    return {n:t.n,s:t.s,me:t.me,it:it,oz:0,man:t.man,total:t.total};
  }
  function cats(pc,rc){
    var c=[["maas","Maaşlar (net)",A.col.maas,rc.n,pc.n],["sigorta","Sigorta",A.col.sigorta,rc.s,pc.s],["mesai","Mesai",A.col.mesai,rc.me,pc.me]];
    A.items.forEach(function(x){c.push([x[0],x[1],A.col[x[0]]||"#8892A6",rc.it[x[0]]||0,pc.it[x[0]]||0])});
    c.push(["ozel","Plandaki yeni kalemler","#B79CF0",0,pc.oz]);
    return c;
  }

  /* ---------- çizim ---------- */
  function bar(list,tot){
    if(!tot)return '<div class="fcbar"><i style="width:100%;background:var(--line)"></i></div>';
    return '<div class="fcbar">'+list.filter(function(s){return s[1]>0}).map(function(s){return '<i style="width:'+(s[1]/tot*100)+'%;background:'+s[0]+'"></i>'}).join("")+'</div>';
  }
  function sumHtml(p){
    var pc=calc(p), rc=realCalc(), d=pc.total-rc.total, pp=pct(pc.total,rc.total), cl=Math.abs(d)<1?"gp-eq":d>0?"gp-up":"gp-dn";
    var cs=cats(pc,rc), h='';
    h+='<div class="gp-sumtop"><div class="gp-k pl"><small>PLAN TOPLAMI · AYLIK</small><b>'+money(pc.total)+' ₺</b></div>'+
       '<div class="gp-k re"><small>GERÇEK · '+esc(A.monLabel(mk()).toLocaleUpperCase("tr"))+'</small><b>'+money(rc.total)+' ₺</b></div>'+
       '<div class="gp-diff '+cl+'"><small>Fark (plan − gerçek)</small>'+(Math.abs(d)<1?'aynı':sgn(d)+' · '+pctTxt(pp))+'</div></div>';
    var tot=Math.max(pc.total,rc.total);
    h+='<div class="gp-bars"><div class="bl"><span>Plan</span><div style="width:'+(tot?pc.total/tot*100:100)+'%">'+bar(cs.map(function(c){return [c[2],c[4]]}),pc.total)+'</div></div>'+
       '<div class="bl re"><span>Gerçek</span><div style="width:'+(tot?rc.total/tot*100:100)+'%">'+bar(cs.map(function(c){return [c[2],c[3]]}),rc.total)+'</div></div></div>';
    var leg=cs.filter(function(c){return c[4]>0});
    if(leg.length&&pc.total)h+='<div class="fcleg">'+leg.map(function(c){var r=c[4]/pc.total; return '<span><b style="background:'+c[2]+'"></b>'+esc(c[1])+' <em>'+(r<.005?'%1’den az':'%'+Math.round(r*100))+'</em></span>'}).join("")+'</div>';
    h+='<table class="gp-tbl"><thead><tr><th>Kategori</th><th class="hm">Gerçek</th><th>Plan</th><th>Fark</th><th>%</th></tr></thead><tbody>';
    cs.forEach(function(c){
      if(!c[3]&&!c[4])return;
      var dd=c[4]-c[3], q=pct(c[4],c[3]), k=Math.abs(dd)<1?"z":dd>0?"u":"d";
      h+='<tr><td><i style="background:'+c[2]+'"></i>'+esc(c[1])+'</td><td class="hm">'+money(c[3])+'</td><td>'+money(c[4])+'</td><td class="'+k+'">'+(k==="z"?"—":sgn(dd))+'</td><td class="'+k+'">'+(k==="z"?"—":pctTxt(q))+'</td></tr>';
    });
    h+='</tbody><tfoot><tr><td>Toplam</td><td class="hm">'+money(rc.total)+'</td><td>'+money(pc.total)+'</td><td class="'+(Math.abs(d)<1?"z":d>0?"u":"d")+'">'+(Math.abs(d)<1?"—":sgn(d))+'</td><td class="'+(Math.abs(d)<1?"z":d>0?"u":"d")+'">'+(Math.abs(d)<1?"—":pctTxt(pp))+'</td></tr></tfoot></table>';
    return h;
  }
  function inp(attrs,v,lbl){return '<input type="text" inputmode="decimal" data-money="1" autocomplete="off" '+attrs+' value="'+A.moneyStr(v)+'" placeholder="0" aria-label="'+esc(lbl)+'">'}
  function staffHint(k){
    var r=realOfRow(k);
    if(!r)return 'hayali kişi<em class="hy">plan</em>';
    var t=r.n+r.s, pt=(+k.n||0)+(+k.s||0), q=pct(pt,t), em=Math.abs(pt-t)<1?'':'<em class="'+(pt>t?"u":"d")+'">'+pctTxt(q)+'</em>';
    return 'gerçek: '+money(r.n)+(r.s?' + '+money(r.s):'')+' ₺'+em;
  }
  function staffRow(k,em){
    var r=realOfRow(k), e=k.e&&k.e!=="@el"?em[k.e]:null, hy=!k.e, nm=e?e.name:k.ad, diff=r&&(Math.abs((+k.n||0)-r.n)>=1||Math.abs((+k.s||0)-r.s)>=1);
    var gone=k.e&&k.e!=="@el"&&!e;
    var who='<div class="gp-who"><span class="gp-av'+(hy?' hy':'')+(e&&e.photo?' ph':'')+'"'+(e&&!e.photo?' style="background:'+avCol(e)+'"':'')+'>'+(hy?'✦':k.e==="@el"?'✍':(e&&e.photo?'<img src="'+esc(e.photo)+'" alt="">':esc(A.initial(nm))))+'</span><div class="gp-nm">'+
      (hy?'<input type="text" data-gp-k="ad" data-gp-r="'+k.r+'" value="'+esc(k.ad)+'" placeholder="İsim ya da görev (ör. Yeni CNC operatörü)" aria-label="Hayali kişinin adı"><input type="text" data-gp-k="rol" data-gp-r="'+k.r+'" value="'+esc(k.rol)+'" placeholder="Not (isteğe bağlı)" aria-label="Not">'
         :'<b>'+esc(nm||"İsimsiz")+'</b><span class="h" data-gp-hint="'+k.r+'">'+(gone?'eleman kaydı silinmiş · ':'')+staffHint(k)+'</span>')+'</div></div>';
    return '<div class="gp-row" data-gp-row="'+k.r+'"><span class="c"><input type="checkbox" data-gp-sel="'+k.r+'"'+(sel[k.r]?' checked':'')+' aria-label="Seç"></span>'+who+
      '<label class="gp-f fn"><span>NET MAAŞ</span>'+inp('data-gp-k="n" data-gp-r="'+k.r+'"',k.n,"Plan net maaş")+'</label>'+
      '<label class="gp-f fs"><span>SİGORTA</span>'+inp('data-gp-k="s" data-gp-r="'+k.r+'"',k.s,"Plan sigorta")+'</label>'+
      '<div class="gp-ra">'+(r?'<button type="button" class="gp-x" data-gp-rev="'+k.r+'" title="Gerçek tutara döndür" aria-label="Gerçek tutara döndür"'+(diff?'':' disabled style="opacity:.35"')+'>↺</button>':'')+
      '<button type="button" class="gp-x rm" data-gp-rm="'+k.r+'" title="Plandan çıkar" aria-label="Plandan çıkar">×</button></div></div>';
  }
  var AVC=["#E8A24B","#5EA6E6","#9B7BE8","#46C88C","#E36B6B","#3FBFB5"];
  function avCol(e){var i=A.depts.indexOf(e.dept); return i<0?"#8892A6":AVC[i%AVC.length]}
  function giderHint(g){
    if(!g.k)return 'yeni kalem<em class="hy">plan</em>';
    if(g.k==="yemek"){var p0=cur(), y=p0&&planYemek(p0); if(y)return (g.el?'elle girildi · formül: '+money(y.v)+' ₺':'formül: '+y.ogun+' öğün × 200 ₺ · '+y.tr+' Türk, '+y.yb+' yabancı, her öğüne +3')+' · gerçek: '+money(A.gider(mk()).yemek||0)+' ₺'}
    var rv=A.gider(mk())[g.k]||0, em=Math.abs((+g.v||0)-rv)<1?'':'<em class="'+((+g.v||0)>rv?"u":"d")+'">'+pctTxt(pct(+g.v||0,rv))+'</em>';
    return 'gerçek: '+money(rv)+' ₺'+em;
  }
  function giderRow(g){
    var itn=A.items.filter(function(x){return x[0]===g.k})[0], rv=g.k?(A.gider(mk())[g.k]||0):null, diff=rv!==null&&Math.abs((+g.v||0)-rv)>=1;
    return '<div class="gp-row gi" data-gp-row="'+g.r+'"><span class="gp-ic" style="--c:'+(g.k?(A.col[g.k]||"#8892A6"):VI)+'">'+(g.k?(A.icon[g.k]||"🧾"):"✦")+'</span>'+
      '<div class="gp-nm">'+(g.k?'<b>'+esc(itn?itn[1]:g.ad)+'</b>':'<input type="text" data-gp-k="ad" data-gp-r="'+g.r+'" value="'+esc(g.ad)+'" placeholder="Kalem adı (ör. Yeni depo kirası)" aria-label="Kalem adı">')+
      '<span class="h" data-gp-hint="'+g.r+'">'+giderHint(g)+'</span></div>'+
      '<label class="gp-f"><span>AYLIK TUTAR</span>'+inp('data-gp-k="v" data-gp-r="'+g.r+'"',g.v,"Plan tutarı")+'</label>'+
      '<div class="gp-ra">'+(rv!==null?'<button type="button" class="gp-x" data-gp-rev="'+g.r+'" title="Gerçek tutara döndür" aria-label="Gerçek tutara döndür"'+(diff?'':' disabled style="opacity:.35"')+'>↺</button>':'')+
      '<button type="button" class="gp-x rm" data-gp-rm="'+g.r+'" title="Plandan çıkar" aria-label="Plandan çıkar">×</button></div></div>';
  }
  function chips(){
    return '<div class="gp-top"><span class="gp-badge">PLAN <i>· gerçek giderleri etkilemez</i></span><div class="gp-chips">'+
      order.map(function(id){return '<button type="button" class="gp-chip" data-gp-pick="'+id+'" aria-pressed="'+(id===curId)+'" title="'+esc(plans[id].ad)+'">'+esc(plans[id].ad)+'</button>'}).join("")+
      '<button type="button" class="gp-chip add" data-gp-act="new">+ Yeni plan</button></div></div>';
  }
  function html(){
    if(!A.owner())return '';
    var p=cur(), h='<div class="gp" id="gp">';
    h+=chips();
    if(!p){
      h+='<div class="gp-card gp-head gp-hero"><span class="gp-badge">PLAN · HAYALİ</span><h2>Gider planı</h2><p>Burada “ya şöyle olsaydı?” diye düşün: zam, yeni eleman, yeni kira… Elemanları seçip maaşlarını buraya kopyalarsın, istediğin gibi değiştirirsin. <b>Gerçek maaşlar ve giderler hiç değişmez.</b></p><button type="button" class="gp-b pri" data-gp-act="new">+ İlk planını oluştur</button>'+(localMode?'<div class="gp-warn">Veritabanına bağlanılamadı: planlar şimdilik sadece bu cihazda saklanır.</div>':'')+'</div>';
      return h+'</div>';
    }
    var em=empMap(), pc=calc(p);
    h+='<div class="gp-card gp-head"><div class="gp-hrow"><div style="min-width:0;flex:1"><h2>'+esc(p.ad)+'</h2><small>Hayali aylık gider planı · karşılaştırma: '+esc(A.monLabel(mk()))+' gerçek giderleri</small></div>'+
      '<div class="gp-acts"><button type="button" class="gp-b" data-gp-act="ren">✎ Adını değiştir</button><button type="button" class="gp-b" data-gp-act="dup">⧉ Kopyasını oluştur</button>'+
      '<button type="button" class="gp-b '+(delArm===curId?'arm':'bad')+'" data-gp-act="del">'+(delArm===curId?'Emin misin? Sil':'🗑 Sil')+'</button></div></div>'+
      '<div class="gp-note"><b>Sadece plan:</b> buradaki hiçbir tutar gerçek maaşlara, giderlere, toplamlara ya da geçmişe yazılmaz. Gerçek veriden sadece kopya alınır.</div>'+
      (localMode?'<div class="gp-warn">Veritabanına bağlanılamadı: bu plan şimdilik sadece bu cihazda (tarayıcıda) saklanıyor, diğer cihazlara geçmez.</div>':'')+'</div>';
    h+='<div class="gp-card" id="gp-sum">'+sumHtml(p)+'</div>';
    if(p.kisi.length)h+='<div class="gp-card" id="gp-dept">'+deptHtml(p)+'</div>';
    /* kişiler */
    var nsel=p.kisi.filter(function(k){return sel[k.r]}).length;
    h+='<div class="gp-card"><div class="gp-sh"><h3>Kişiler<small>'+p.kisi.length+' kişi</small></h3><div class="gp-acts"><button type="button" class="gp-b pri" data-gp-act="pick">👥 Elemanlardan seç</button><button type="button" class="gp-b" data-gp-act="hypo">✦ Hayali kişi ekle</button></div></div>';
    if(p.kisi.length){
      h+=natHtml(p,em);
      h+='<div class="gp-raise"><label><input type="checkbox" data-gp-all'+(nsel&&nsel===p.kisi.length?' checked':'')+'> Tümünü seç</label><span style="flex:1"></span><span id="gp-nsel">'+(nsel?nsel+' kişi seçili':'Zam için kişi seç')+'</span>'+
        '<input type="text" inputmode="decimal" id="gp-pct" placeholder="%10" aria-label="Zam yüzdesi"><label><input type="checkbox" id="gp-pcts" checked> sigortaya da</label><button type="button" class="gp-b pri" data-gp-act="raise"'+(nsel?'':' disabled')+'>% zam uygula</button></div>';
      h+=p.kisi.map(function(k){return staffRow(k,em)}).join("");
      h+='<div class="gp-sub"><small>Kişiler toplamı (net + sigorta)</small><span id="gp-kt">'+money(pc.n+pc.s)+' ₺</span></div>';
    }else h+='<div class="gp-empty">Henüz kişi yok. “Elemanlardan seç” ile gerçek elemanları maaşlarıyla birlikte kopyala ya da hayali kişi ekle.</div>';
    h+='</div>';
    /* giderler */
    h+='<div class="gp-card"><div class="gp-sh"><h3>Giderler<small>'+p.gider.length+' kalem</small></h3><div class="gp-acts"><button type="button" class="gp-b pri" data-gp-act="copy">⇣ Gerçek giderleri kopyala</button><button type="button" class="gp-b" data-gp-act="item">+ Kalem ekle</button></div></div>';
    h+=p.gider.length?p.gider.map(giderRow).join(""):'<div class="gp-empty">Henüz kalem yok. “Gerçek giderleri kopyala” ile '+esc(A.monLabel(mk()))+' tutarlarından başla ya da kendi kalemini ekle.</div>';
    if(p.gider.length)h+='<div class="gp-sub"><small>Giderler toplamı</small><span id="gp-gt">'+money(pc.man)+' ₺</span></div>';
    h+='</div>';
    /* mesai */
    var rm=A.mesai(mk());
    h+='<div class="gp-card"><div class="gp-sh"><h3>Mesai<small>saat × saat ücreti</small></h3></div><div class="gp-mes">'+
      '<label><span>TOPLAM SAAT</span><input type="text" inputmode="decimal" autocomplete="off" data-gp-m="saat" value="'+(p.mesai.saat?String(p.mesai.saat).replace(".",","):"")+'" placeholder="0" aria-label="Plan mesai saati"></label>'+
      '<label><span>SAAT ÜCRETİ (₺)</span>'+inp('data-gp-m="ucret"',p.mesai.ucret,"Plan mesai saat ücreti")+'</label><div class="eq" id="gp-me">= '+money(pc.me)+' ₺</div></div>'+
      '<div class="gp-note">Gerçek '+esc(A.monLabel(mk()))+': '+(rm.loaded?String(Math.round(rm.min/60*10)/10).replace(".",",")+' saat × '+money(rm.rate)+' ₺ = '+money(rm.amt)+' ₺':'yükleniyor…')+'</div></div>';
    h+='<div class="gp-st" id="gp-st">'+esc(status||(localMode?"Bu cihazda saklanıyor":"Değişiklikler otomatik kaydedilir · cihazlar arasında eşitlenir"))+'</div>';
    return h+'</div>';
  }
  function paintStatus(){var e=D.getElementById("gp-st"); if(e)e.textContent=status}
  function deptHtml(p){ /* bölüm bazında maaş özeti: plan vs gerçek (sadece okunur hesap) */
    var em=empMap(), g={}, ord=[];
    p.kisi.forEach(function(k){
      var e=k.e&&k.e!=="@el"?em[k.e]:null, d=!k.e?"Hayali kişiler":k.e==="@el"?"Elle ek maaş/sigorta":(e&&e.dept)||"Bölümsüz";
      if(!g[d]){g[d]={c:0,n:0,s:0,rn:0,rs:0}; ord.push(d)}
      var r=realOfRow(k)||{n:0,s:0}, x=g[d]; if(k.e!=="@el")x.c++; x.n+=+k.n||0; x.s+=+k.s||0; x.rn+=+r.n||0; x.rs+=+r.s||0;
    });
    if(!ord.length)return '';
    ord.sort(function(a,b){return (g[b].n+g[b].s)-(g[a].n+g[a].s)});
    var T={c:0,n:0,s:0,rn:0,rs:0};
    var rows=ord.map(function(d){var x=g[d]; T.c+=x.c; T.n+=x.n; T.s+=x.s; T.rn+=x.rn; T.rs+=x.rs;
      var pt=x.n+x.s, rt=x.rn+x.rs, dd=pt-rt, k=Math.abs(dd)<1?"z":dd>0?"u":"d";
      return '<tr><td><b>'+esc(d)+'</b>'+(x.c?'<small>'+x.c+' kişi</small>':'')+'</td><td>'+money(x.n)+'</td><td>'+money(x.s)+'</td><td><b>'+money(pt)+'</b></td><td class="hm">'+money(rt)+'</td><td class="'+k+'">'+(k==="z"?"—":(dd>0?"+":"−")+money(Math.abs(dd)))+'</td></tr>'});
    var pt=T.n+T.s, rt=T.rn+T.rs, dd=pt-rt, k=Math.abs(dd)<1?"z":dd>0?"u":"d";
    return '<div class="gp-sh"><h3>Bölümlere göre maaş<small>plan · gerçek</small></h3></div><div class="gp-dtw"><table class="gp-dt"><thead><tr><th>Bölüm</th><th>Net maaş</th><th>Sigorta</th><th>Plan toplam</th><th class="hm">Gerçek</th><th>Fark</th></tr></thead><tbody>'+rows.join("")+
      '</tbody><tfoot><tr><td><b>Toplam</b><small>'+T.c+' kişi</small></td><td>'+money(T.n)+'</td><td>'+money(T.s)+'</td><td><b>'+money(pt)+'</b></td><td class="hm">'+money(rt)+'</td><td class="'+k+'">'+(k==="z"?"—":(dd>0?"+":"−")+money(Math.abs(dd)))+'</td></tr></tfoot></table></div>';
  }
  function paintLive(){ /* yazarken: sadece toplamlar ve satır ipuçları (odak kaybolmasın) */
    var p=cur(); if(!p)return;
    var s=D.getElementById("gp-sum"); if(s)s.innerHTML=sumHtml(p); var dp=D.getElementById("gp-dept"); if(dp)dp.innerHTML=deptHtml(p);
    var pc=calc(p), kt=D.getElementById("gp-kt"), gt=D.getElementById("gp-gt"), me=D.getElementById("gp-me");
    if(kt)kt.textContent=money(pc.n+pc.s)+" ₺"; if(gt)gt.textContent=money(pc.man)+" ₺"; if(me)me.textContent="= "+money(pc.me)+" ₺";
    p.kisi.forEach(function(k){var h=D.querySelector('[data-gp-hint="'+k.r+'"]'); if(h&&k.e)h.innerHTML=(k.e!=="@el"&&!empMap()[k.e]?'eleman kaydı silinmiş · ':'')+staffHint(k); revState(k.r,(function(){var r=realOfRow(k); return r&&(Math.abs(k.n-r.n)>=1||Math.abs(k.s-r.s)>=1)})())});
    p.gider.forEach(function(g){var h=D.querySelector('[data-gp-hint="'+g.r+'"]'); if(h)h.innerHTML=giderHint(g);
      if(g.k==="yemek"&&!g.el){var yi=D.querySelector('[data-gp-k="v"][data-gp-r="'+g.r+'"]'); if(yi&&yi!==D.activeElement)yi.value=A.moneyStr(g.v)} if(g.k)revState(g.r,Math.abs(g.v-(A.gider(mk())[g.k]||0))>=1)});
  }
  function revState(r,on){var b=D.querySelector('[data-gp-rev="'+r+'"]'); if(b){b.disabled=!on; b.style.opacity=on?"":".35"}}
  function render(el){
    watch();
    root=el||root; if(!root)return;
    var ae=D.activeElement;
    if(ae&&root.contains(ae)&&ae.tagName==="INPUT"&&D.getElementById("gp")&&root.contains(D.getElementById("gp"))){pendingRender=true; paintLive(); return}
    pendingRender=false;
    root.innerHTML=html();
    bind();
  }
  function later(){if(A.onPlan&&root&&D.getElementById("gp"))render(root); else if(A.onPlan)A.rerender()}
  function flash(t){status=t; paintStatus(); setTimeout(function(){if(status===t){status="";}},4000)}

  /* ---------- olaylar ---------- */
  function rowOf(p,r){return p.kisi.filter(function(k){return k.r===r})[0]||p.gider.filter(function(g){return g.r===r})[0]||null}
  function bind(){
    var g=D.getElementById("gp"); if(!g||g.__b)return; g.__b=1;
    g.addEventListener("click",function(e){
      e.stopPropagation(); /* uygulamanın #fincontent dinleyicilerine (gerçek kayıt) hiç ulaşmasın */
      if(!A.owner())return;
      var b=e.target.closest("button"); if(!b)return;
      var p=cur(), d=b.dataset;
      if(d.gpPick){setCur(d.gpPick); render(); return}
      if(d.gpRm&&p){
        p.kisi=p.kisi.filter(function(k){return k.r!==d.gpRm}); p.gider=p.gider.filter(function(x){return x.r!==d.gpRm}); delete sel[d.gpRm]; touch(curId); render(); return}
      if(d.gpRev&&p){
        var k=rowOf(p,d.gpRev); if(!k)return;
        if("v" in k){k.v=A.gider(mk())[k.k]||0; if(k.k==="yemek"){k.el=false; syncYemek(cur())}} else {var r=realOfRow(k); if(r){k.n=r.n; k.s=r.s}}
        touch(curId); render(); return}
      var a=d.gpAct; if(!a)return;
      if(a==="new"){openNew(); return}
      if(!p)return;
      if(a==="ren"){openRename(); return}
      if(a==="dup"){var c=clean(p); c.ad=p.ad+" (kopya)"; c.ts=Date.now(); c.upd=Date.now(); var id="p"+rid(); var np=norm(c); np.__new=1; plans[id]=np; reorder(); setCur(id); touch(id); render(); flash("Plan kopyalandı"); return}
      if(a==="del"){if(delArm!==curId){delArm=curId; render(); setTimeout(function(){if(delArm){delArm=""; render()}},4000); return} delArm=""; removePlan(curId); render(); return}
      if(a==="pick"){openPick(); return}
      if(a==="nat"){natOpen=!natOpen; render(); return}
      if(a==="hypo"){var nr={r:rid(),e:"",ad:"",rol:"",n:0,s:0}; p.kisi.push(nr); touch(curId); render(); var f=D.querySelector('[data-gp-r="'+nr.r+'"][data-gp-k="ad"]'); if(f)f.focus(); return}
      if(a==="item"){var ni={r:rid(),k:"",ad:"",v:0}; p.gider.push(ni); touch(curId); render(); var f2=D.querySelector('[data-gp-r="'+ni.r+'"][data-gp-k="ad"]'); if(f2)f2.focus(); return}
      if(a==="copy"){copyReal(p); touch(curId); render(); return}
      if(a==="raise"){
        var pv=parseFloat(String((D.getElementById("gp-pct")||{}).value||"").replace("%","").replace(",",".")), alsoS=(D.getElementById("gp-pcts")||{}).checked;
        if(!isFinite(pv)||!pv){flash("Önce zam yüzdesini yaz (ör. 10)"); return}
        var f3=1+pv/100, cnt=0;
        p.kisi.forEach(function(k){if(!sel[k.r])return; cnt++; k.n=Math.max(0,Math.round(k.n*f3)); if(alsoS)k.s=Math.max(0,Math.round(k.s*f3))});
        touch(curId); render(); flash(cnt+" kişiye "+pctTxt(pv)+" uygulandı (sadece planda)"); return}
    });
    g.addEventListener("change",function(e){
      e.stopPropagation(); /* #fincontent "change" dinleyicisi gerçek kayda yazar; plan girdileri oraya gitmez */
      var t=e.target, p=cur(); if(!p||!A.owner())return;
      if(t.dataset.gpSel){if(t.checked)sel[t.dataset.gpSel]=1; else delete sel[t.dataset.gpSel]; selPaint(); return}
      if(t.hasAttribute("data-gp-all")){p.kisi.forEach(function(k){if(t.checked)sel[k.r]=1; else delete sel[k.r]}); D.querySelectorAll("[data-gp-sel]").forEach(function(c){c.checked=t.checked}); selPaint(); return}
      if(t.dataset.gpK||t.dataset.gpM){apply(t); touch(curId); paintLive(); if(pendingRender)setTimeout(function(){var ae=D.activeElement; if(!(ae&&root&&root.contains(ae)&&ae.tagName==="INPUT"))render()},0)}
    });
    g.addEventListener("input",function(e){ /* durdurulmaz: belge düzeyindeki binlik nokta biçimlendirici çalışsın */
      var t=e.target, p=cur(); if(!p||!A.owner())return;
      if(t.dataset.gpK||t.dataset.gpM){apply(t); touch(curId); paintLive()}
    });
  }
  function apply(t){
    var p=cur(); if(!p)return;
    if(t.dataset.gpM){var m=t.dataset.gpM; p.mesai[m]=m==="saat"?(function(v){v=parseFloat(String(v).replace(/\./g,"").replace(",",".")); return isFinite(v)&&v>0?Math.round(v*100)/100:0})(t.value):num(t.value); return}
    var k=rowOf(p,t.dataset.gpR), f=t.dataset.gpK; if(!k)return;
    if(f==="ad"||f==="rol")k[f]=String(t.value).slice(0,80); else k[f]=num(t.value);
    if(f==="v"&&k.k==="yemek")k.el=true;
  }
  function selPaint(){
    var p=cur(); if(!p)return; var n=p.kisi.filter(function(k){return sel[k.r]}).length;
    var s=D.getElementById("gp-nsel"); if(s)s.textContent=n?n+" kişi seçili":"Zam için kişi seç";
    var b=D.querySelector('[data-gp-act="raise"]'); if(b)b.disabled=!n;
    var al=D.querySelector("[data-gp-all]"); if(al)al.checked=!!n&&n===p.kisi.length;
  }

  /* ---------- pencereler ---------- */
  function closeModal(){if(modal){modal.remove(); modal=null; pick=null; D.removeEventListener("keydown",escKey,true)}}
  function escKey(e){if(e.key==="Escape"){e.stopPropagation(); closeModal()}}
  function openModal(title,body,foot,onClick){
    closeModal();
    modal=D.createElement("div"); modal.className="gp-ov"; modal.setAttribute("role","dialog"); modal.setAttribute("aria-modal","true");
    modal.innerHTML='<div class="gp-md"><div class="mh"><span class="gp-badge">PLAN</span><h3>'+esc(title)+'</h3></div><div class="mb">'+body+'</div><div class="mf">'+foot+'</div></div>';
    modal.addEventListener("click",function(e){if(e.target===modal){closeModal(); return} var b=e.target.closest("button"); if(b)onClick(b,e)});
    D.body.appendChild(modal); D.addEventListener("keydown",escKey,true);
    return modal;
  }
  function openNew(){
    var n=order.length+1;
    openModal("Yeni gider planı",
      '<label class="lbl" for="gp-nad">Plan adı</label><input class="gp-in" id="gp-nad" maxlength="60" value="" placeholder="ör. 2027 zam senaryosu">'+
      '<span class="lbl">Nereden başlasın?</span>'+
      '<label class="opt"><input type="radio" name="gp-st" value="full" checked><span><b>Bu ayın tamamını kopyala</b>'+esc(A.monLabel(mk()))+' gerçek tutarları: tüm elemanlar ('+A.employees.length+' kişi) maaşlarıyla, giderler ve mesai. Sonra istediğini değiştir.</span></label>'+
      '<label class="opt"><input type="radio" name="gp-st" value="empty"><span><b>Boş başla</b>Elemanları ve giderleri kendin seçip eklersin.</span></label>'+
      '<p style="margin-top:6px">Gerçek kayıtlar değişmez; plan ayrı saklanır.</p>',
      '<button type="button" class="gp-b" data-m="x">Vazgeç</button><button type="button" class="gp-b pri" data-m="ok">Planı oluştur</button>',
      function(b){
        if(b.dataset.m==="x"){closeModal(); return}
        if(b.dataset.m==="ok"){
          var ad=(D.getElementById("gp-nad").value||"").trim()||("Plan "+n), full=(modal.querySelector('input[name="gp-st"]:checked')||{}).value==="full";
          closeModal(); newPlan(ad.slice(0,60),full); render(); flash("Plan oluşturuldu");
        }
      });
    setTimeout(function(){var i=D.getElementById("gp-nad"); if(i)i.focus()},30);
    modal.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.id==="gp-nad"){var b=modal.querySelector('[data-m="ok"]'); if(b)b.click()}});
  }
  function openRename(){
    var p=cur(); if(!p)return;
    openModal("Planın adını değiştir",'<label class="lbl" for="gp-rad">Plan adı</label><input class="gp-in" id="gp-rad" maxlength="60" value="'+esc(p.ad)+'">',
      '<button type="button" class="gp-b" data-m="x">Vazgeç</button><button type="button" class="gp-b pri" data-m="ok">Kaydet</button>',
      function(b){
        if(b.dataset.m==="x"){closeModal(); return}
        if(b.dataset.m==="ok"){var v=(D.getElementById("gp-rad").value||"").trim(); if(v){p.ad=v.slice(0,60); touch(curId)} closeModal(); render()}
      });
    setTimeout(function(){var i=D.getElementById("gp-rad"); if(i){i.focus(); i.select()}},30);
    modal.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target.id==="gp-rad"){var b=modal.querySelector('[data-m="ok"]'); if(b)b.click()}});
  }
  function fold(s){return String(s||"").toLocaleLowerCase("tr").replace(/ı/g,"i").replace(/ş/g,"s").replace(/ğ/g,"g").replace(/ü/g,"u").replace(/ö/g,"o").replace(/ç/g,"c").replace(/İ/g,"i")}
  function pickList(){
    var p=cur(); if(!p||!pick)return [];
    var inP={}; p.kisi.forEach(function(k){if(k.e)inP[k.e]=1});
    var q=fold(pick.q).trim();
    return A.employees.filter(function(e){
      if(pick.dept!=="*"&&(pick.dept==="-"?A.depts.indexOf(e.dept)>-1:e.dept!==pick.dept))return false;
      return !q||fold(e.name+" "+e.role+" "+e.dept).indexOf(q)>-1;
    }).sort(function(a,b){return String(a.name).localeCompare(String(b.name),"tr")}).map(function(e){return {e:e,inP:!!inP[e.id]}});
  }
  function pickPaint(){
    if(!modal||!pick)return;
    var L=pickList(), m=mk(), box=modal.querySelector("#gp-pl"), cnt=modal.querySelector("#gp-pc"), ok=modal.querySelector('[data-m="ok"]'), n=Object.keys(pick.ch).length;
    var free=L.filter(function(x){return !x.inP}), allOn=free.length&&free.every(function(x){return pick.ch[x.e.id]});
    if(cnt)cnt.innerHTML='<span>'+L.length+' eleman'+(n?' · <b style="color:var(--gp)">'+n+' seçili</b>':'')+'</span><button type="button" data-m="all">'+(allOn?'Görünenlerin seçimini kaldır':'Görünenlerin hepsini seç')+'</button>';
    if(box)box.innerHTML=L.length?L.map(function(x){var e=x.e, s=A.maas(e.id,m);
      return '<div class="pl'+(x.inP?' dis':'')+'" data-pe="'+esc(e.id)+'"><input type="checkbox" tabindex="-1"'+(x.inP||pick.ch[e.id]?' checked':'')+(x.inP?' disabled':'')+'><div class="t"><b>'+esc(e.name)+'</b>'+esc([e.role,e.dept].filter(Boolean).join(" · ")||"—")+(x.inP?' · zaten planda':'')+'</div><div class="m">'+(s.n||s.s?money(s.n)+' ₺<small>sig. '+money(s.s)+' ₺</small>':'<small>maaş girilmemiş</small>')+'</div></div>'}).join(""):'<p style="padding:16px 4px;text-align:center">Aramana uyan eleman yok.</p>';
    if(ok){ok.disabled=!n; ok.textContent=n?n+" kişiyi plana ekle":"Plana ekle"}
  }
  function openPick(){
    var p=cur(); if(!p)return;
    pick={q:"",dept:"*",ch:{}};
    var ds=A.depts, hasNone=A.employees.some(function(e){return ds.indexOf(e.dept)<0});
    openModal("Elemanlardan seç",
      '<input class="gp-in gp-srch" id="gp-pq" type="search" placeholder="İsim, görev ya da bölüm ara" autocomplete="off" aria-label="Eleman ara">'+
      '<div class="dch" id="gp-pd"><button type="button" data-pd="*" aria-pressed="true">Tümü</button>'+ds.map(function(d){return '<button type="button" data-pd="'+esc(d)+'" aria-pressed="false">'+esc(d)+'</button>'}).join("")+(hasNone?'<button type="button" data-pd="-" aria-pressed="false">Bölümsüz</button>':'')+'</div>'+
      '<div class="cnt" id="gp-pc"></div><div id="gp-pl"></div>'+
      '<p style="margin-top:10px;font-size:12.5px">Seçtiklerinin '+esc(A.monLabel(mk()))+' net maaşı ve sigortası plana <b>kopyalanır</b>; planda değiştirdiğin hiçbir tutar gerçek maaşa yazılmaz.</p>',
      '<button type="button" class="gp-b" data-m="x">Vazgeç</button><button type="button" class="gp-b pri" data-m="ok" disabled>Plana ekle</button>',
      function(b){
        var m=b.dataset.m;
        if(m==="x"){closeModal(); return}
        if(b.dataset.pd){pick.dept=b.dataset.pd; modal.querySelectorAll("[data-pd]").forEach(function(x){x.setAttribute("aria-pressed",x===b)}); pickPaint(); return}
        if(m==="all"){var L=pickList().filter(function(x){return !x.inP}), allOn=L.length&&L.every(function(x){return pick.ch[x.e.id]}); L.forEach(function(x){if(allOn)delete pick.ch[x.e.id]; else pick.ch[x.e.id]=1}); pickPaint(); return}
        if(m==="ok"){
          var em=empMap(), ids=Object.keys(pick.ch), p2=cur(); if(!p2){closeModal(); return}
          ids.forEach(function(id){if(em[id])addEmp(p2,em[id])});
          closeModal(); touch(curId); render(); flash(ids.length+" kişi plana kopyalandı (gerçek maaşlar değişmedi)");
        }
      });
    modal.querySelector("#gp-pl").addEventListener("click",function(e){
      var r=e.target.closest("[data-pe]"); if(!r||r.classList.contains("dis"))return; e.stopPropagation();
      var id=r.dataset.pe; if(pick.ch[id])delete pick.ch[id]; else pick.ch[id]=1; pickPaint();
    });
    modal.querySelector("#gp-pq").addEventListener("input",function(){pick.q=this.value; pickPaint()});
    pickPaint();
    setTimeout(function(){var i=D.getElementById("gp-pq"); if(i&&window.innerWidth>700)i.focus()},30);
  }

  window.addEventListener("pagehide",flush);
  D.addEventListener("visibilitychange",function(){if(D.visibilityState==="hidden")flush()});
  window.FinPlan={render:render, flush:flush, _state:function(){return {plans:plans,curId:curId,localMode:localMode,path:COLP}}};
  watch();
  if(A.onPlan)A.rerender();
})();
