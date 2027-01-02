/* Quantinho — app (정식판 v1, 견본 v3 바탕). Sem conta: tudo fica neste aparelho (db.js / IndexedDB).
 * Textos: i18n.js (T, LOCALE, CATS, UCOL, KW). Kit Duriup: kit/duriup-kit.js (faixa, opinião, Mais, voltar, estatística). */
"use strict";
const VERSION='1.4.19'; // sw.js 의 v · index.html 의 dk-copia data-v · novidades.json 맨 앞 판과 같게
try{history.scrollRestoration='manual';}catch(e){} // 아이폰 홈 화면 앱: 내린 채 새로 열면 머리줄이 빈 채 그려짐 [실측 1223]
/* ========== estado ========== */
const LSG=(k,d)=>{try{return localStorage.getItem(k)||d;}catch(x){return d;}},LSS=(k,v)=>{try{localStorage.setItem(k,v);}catch(x){}};
// 개인/MEI 는 탭으로 나눔 — 고른 탭이 곧 적는 곳 [KIL 1218]
let S=null, lang, view, scope=LSG('quantinho_scope','p')==='m'?'m':'p', recSort=LSG('quantinho_recSort','order'), recF=LSG('quantinho_recF','all'), lastNew=null, curTab='home', showPaid=false, msYear=String(new Date().getFullYear());
const today=new Date();
const pad=n=>String(n).padStart(2,'0');
const ym=d=>d.getFullYear()+'-'+pad(d.getMonth()+1);
const CUR=ym(today);
const TODAY=CUR+'-'+pad(today.getDate());
function addM(m,k){const [y,mo]=m.split('-').map(Number);return ym(new Date(y,mo-1+k,1));}
function diffM(a,b){const [ya,ma]=a.split('-').map(Number),[yb,mb]=b.split('-').map(Number);return (yb-ya)*12+(mb-ma);}
function dim(m){const [y,mo]=m.split('-').map(Number);return new Date(y,mo,0).getDate();}
const uid=()=>Math.random().toString(36).slice(2,9);
/* exemplo: números inventados (지어낸 숫자만) */
function sample(day){ // day = 예시를 만든 날(옛 예시 상태를 알아볼 때만 넘김)
  const CUR=(day||TODAY).slice(0,7),dN=+(day||TODAY).slice(8);
  const m0=CUR,m1=addM(CUR,-1),m2=addM(CUR,-2),m3=addM(CUR,-3);
  const dd=Math.max(1,Math.min(dN,dim(CUR)));
  const d=(m,x)=>m+'-'+pad(Math.min(x,dim(m)));
  const E=(m,x,amt,type,cat,desc,sc)=>({id:uid(),d:d(m,x),amt,type,cat,desc,scope:sc||'p'});
  const e=[];
  [m3,m2,m1].forEach(m=>{e.push(E(m,5,3200,'in','renda','Salário'));e.push(E(m,8,640,'out','mercado','Mercado do mês'));e.push(E(m,12,180,'out','transporte','Uber'));e.push(E(m,18,220,'out','comida','iFood'));e.push(E(m,14,1350,'in','renda','Vendas de bolo','m'));});
  e.push(E(m0,5,3200,'in','renda','Salário'));
  e.push(E(m0,Math.min(2,dd),1100,'in','renda','Vendas de bolo','m'));
  e.push(E(m0,Math.min(3,dd),286.4,'out','mercado','Mercado'));
  e.push(E(m0,Math.min(4,dd),52.3,'out','mercado','Feira'));
  e.push(E(m0,Math.min(4,dd),38.9,'out','transporte','Uber'));
  e.push(E(m0,Math.min(6,dd),64,'out','comida','iFood'));
  e.push(E(m0,Math.min(6,dd),47.8,'out','saude','Farmácia'));
  e.push(E(m0,Math.min(7,dd),55.9,'out','assin','Netflix'));
  e.push(E(m0,Math.min(5,dd),35,'out','outros','Presente aniversário'));
  e.push(E(m0,Math.min(5,dd),210,'out','outros','Ingredientes bolo','m'));
  const s={v:2,sample:true,mei:true,guideOff:false,entries:e,cats:[],
    bills:[{id:uid(),name:'Aluguel',amt:1100,day:10},{id:uid(),name:'Luz',amt:160,day:15},{id:uid(),name:'Internet',amt:100,day:20},{id:uid(),name:'Celular',amt:50,day:25}],
    paid:{},
    inst:[{id:uid(),desc:'Geladeira',total:2400,n:10,start:addM(CUR,-3),cat:'compras'},{id:uid(),desc:'TV 50"',total:1800,n:6,start:addM(CUR,-1),cat:'compras'},{id:uid(),desc:'Curso online',total:600,n:3,start:CUR,cat:'outros'}],
    dasCfg:{amt:80,due:20},das:{},lastBackup:null};
  const p=s.paid[CUR]={};s.bills.forEach(b=>{if(b.day<dN)p[b.id]=true;});
  return s;
}
function blank(){return {v:2,sample:false,mei:false,guideOff:false,entries:[],cats:[],bills:[],paid:{},inst:[],dasCfg:{amt:'',due:20},das:{},lastBackup:null};}
function valid(j){return j&&j.v===2&&Array.isArray(j.entries)&&Array.isArray(j.bills)&&Array.isArray(j.inst)&&typeof j.paid==='object';}
function fix(j){j.cats=j.cats||[];j.das=j.das||{};j.dasCfg=j.dasCfg||{amt:'',due:20};j.paid=j.paid||{};return j;}
/* 예시는 "예시 보기"를 누른 사람에게만, 메모리에만 — 저장하지 않으므로 내 기록과 섞이지 않는다 [KIL 1225] */
let demo=false,own=null;
function isEmpty(s){return !s.entries.length&&!s.bills.length&&!s.inst.length&&!s.cats.length&&!Object.keys(s.das).length&&!Object.values(s.meiSales||{}).some(o=>Object.keys(o).length)&&!s.meiLim&&!s.dasCfg.amt&&!(s.monthly||[]).length;}
function enterDemo(){if(demo||!isEmpty(S))return;own=S;demo=true;S=sample();scope='p';view=CUR;lastNew=null;render();window.scrollTo(0,0);}
function leaveDemo(){if(!demo)return;demo=false;S=own;own=null;scope='p';lastNew=null;render();}
/* 옛 판(1.4.11 까지)은 처음부터 예시를 저장해 두었다. 손대지 않은 예시만 비우고, 하나라도 적거나 고쳤으면 그대로 둔다 */
const eKey=e=>JSON.stringify([e.d,e.amt,e.type,e.cat,e.desc,e.scope,!!e.sched,e.due||'']),bKey=b=>JSON.stringify([b.name,b.amt,b.day]),iKey=i=>JSON.stringify([i.desc,i.total,i.n,i.start,i.cat]);
function paidOf(s,b){return JSON.stringify(Object.keys(s.paid).sort().filter(m=>s.paid[m][b.id]).map(m=>[m,s.paid[m][b.id]]));}
function sampleDays(){const r=[];for(let k=1;k>=-12;k--){const m=addM(CUR,k);for(let d=dim(m);d>=1;d--)r.push(m+'-'+pad(d));}return r;}
function sampleSig(s){return JSON.stringify([s.entries.map(eKey),s.bills.map(b=>bKey(b)+paidOf(s,b)),s.inst.map(iKey),[+s.dasCfg.amt,+s.dasCfg.due]]);}
function untouchedSample(s){
  if(!s.sample||s.cats.length||Object.keys(s.das).length||s.meiLim||Object.values(s.meiSales||{}).some(o=>Object.keys(o).length))return false;
  const g=sampleSig(s);return sampleDays().some(d=>sampleSig(sample(d))===g);
}
/* 예시와 섞인 옛 자료: 처음 넣어 준 줄과 똑같은 것만 빼고(차례도 같아야 함), 적거나 고치거나 낸 표시를 한 것은 남긴다 */
function stripSample(s){
  const cut=(L,X,key)=>{let k=0;const out=[];L.forEach(x=>{let j=k;while(j<X.length&&key(X[j])!==key(x))j++;if(j<X.length)k=j+1;else out.push(x);});return out;};
  let best=null;
  sampleDays().forEach(d=>{const x=sample(d),pk=new Map(x.bills.map(b=>[bKey(b),paidOf(x,b)]));
    const r={entries:cut(s.entries,x.entries,eKey),inst:cut(s.inst,x.inst,iKey),bills:s.bills.filter(b=>pk.get(bKey(b))!==paidOf(s,b))};
    r.n=r.entries.length+r.inst.length+r.bills.length;if(!best||r.n<best.n)best=r;});
  const o=Object.assign({},s,{sample:false,entries:best.entries,inst:best.inst,bills:best.bills,paid:{}});
  Object.keys(s.paid).forEach(m=>{const q={};o.bills.forEach(b=>{if(s.paid[m][b.id])q[b.id]=s.paid[m][b.id];});if(Object.keys(q).length)o.paid[m]=q;});
  if(+s.dasCfg.amt===80&&+s.dasCfg.due===20)o.dasCfg={amt:'',due:20};
  o.mei=!!s.mei&&(o.entries.some(e=>e.scope==='m')||!isEmpty(Object.assign({},o,{entries:[],bills:[],inst:[],cats:[]})));
  return o;
}
let saveFailShown=false;
function save(){if(demo)return Promise.resolve();return DB.put('state',S).catch(()=>{if(!saveFailShown){saveFailShown=true;toast(t('saveErr'),true);}});}
lang=(()=>{try{return localStorage.getItem('quantinho_lang');}catch(e){return null;}})()||(/^(es|en|ko|zh)/.exec((navigator.language||'').slice(0,2))||['pt'])[0];
if(!T[lang])lang='pt';
view=CUR;
/* ========== utilidades ========== */
const $=s=>document.querySelector(s);
const t=(k,o)=>{let s=(T[lang]&&T[lang][k])||T.pt[k]||k;if(o)for(const x in o)s=s.split('{'+x+'}').join(o[x]);return s;};
const money=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v);
const pct=v=>Math.round(v*100)+'%';
const mName=(m,short)=>{const [y,mo]=m.split('-').map(Number);const s=new Date(y,mo-1,1).toLocaleDateString(LOCALE[lang],short?{month:'short'}:{month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1);};
const dName=d=>new Date(d+'T12:00').toLocaleDateString(LOCALE[lang],{day:'numeric',month:'short'});
const dShort=d=>new Date(d+'T12:00').toLocaleDateString(LOCALE[lang],{day:'2-digit',month:'2-digit'});
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(msg,long){const el=$('#toast');el.textContent=msg;el.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>el.classList.remove('on'),long?6000:3200);}
function parseNum0(s){s=String(s).trim().replace(/^r\$\s*/i,'');if(!s)return NaN;if(s.includes(','))return parseFloat(s.replace(/\./g,'').replace(',','.'));if(/^\d{1,3}(\.\d{3})+$/.test(s))return parseFloat(s.replace(/\./g,''));return parseFloat(s);}
function parseNum(s){const v=parseNum0(s);return isNaN(v)?v:Math.round(v*100)/100;} // 금액은 늘 소수점 두 자리 [KIL 1214]
const NF2=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const numIn=v=>(v||v===0)&&v!==''?NF2.format(+v):''; // 입력 칸에 넣는 금액 = 1.052,30 꼴
function catName(c){if(T.pt['c_'+c])return t('c_'+c);const u=(S.cats||[]).find(x=>x.id===c);return u?u.name:t('c_outros');}
function catColor(c){if(CATS[c])return CATS[c];const i=(S.cats||[]).findIndex(x=>x.id===c);return i>=0?UCOL[i%UCOL.length]:CATS.outros;}
function guessCat(txt,isIn){if(isIn)return 'renda';for(const [c,re] of KW){if(c!=='renda'&&re.test(txt))return c;}return 'outros';}
/* ---- frase rápida → lançamento (aceita vários jeitos de escrever) ---- */
const NUM='(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
const UNIT='(?:x|vezes|vez|parcelas?|presta[cç](?:[oõ]es|[aã]o)|meses|cuotas?|times|installments?|months|번|회|개월|달|期|个月)';
const INSTKW=/parcel|presta[cç]|cuota|installment|할부|分期|vezes|\d\s*x\b/i;
function parseQuick(raw){
  let s=' '+raw.trim()+' ';if(!raw.trim())return null;
  let isIn=/^\s*\+/.test(s);s=s.replace(/^\s*\+\s*/,' ');
  let n=0,per=0,m;
  m=s.match(new RegExp('(?:^|\\s|em\\s*|en\\s*|in\\s*|[분分]\\s*)(\\d{1,2})\\s*'+UNIT+'\\s*(?:de|of|×|\\*)\\s*(?:r\\$\\s*)?'+NUM,'i'));
  if(m){n=+m[1];per=parseNum(m[2]);s=s.replace(m[0],' ');}
  else{
    m=s.match(new RegExp('(?:^|\\s|[분分]\\s*)(?:em\\s*|en\\s*|in\\s*)?(\\d{1,2})\\s*'+UNIT+'(?![a-zà-ú0-9])','i'));
    if(m){n=+m[1];s=s.replace(m[0],' ');}
    else{
      m=s.match(/(?:parcelad[oa]s?\s*(?:em\s*)?|dividid[oa]\s*em\s*|할부\s*|分期\s*)(\d{1,2})(?![\d.,])/i);
      if(m){n=+m[1];s=s.replace(m[0],' ');}
    }
  }
  let nums=[...s.matchAll(new RegExp(NUM,'g'))].map(x=>({t:x[0],i:x.index,v:parseNum(x[0])})).filter(x=>x.v>0);
  if(!n&&INSTKW.test(raw)&&nums.length>=2){
    const ints=nums.filter(x=>/^\d{1,2}$/.test(x.t)&&x.v>=2&&x.v<=48);
    if(ints.length){const k=ints.reduce((a,b)=>a.v<b.v?a:b);n=k.v;s=s.slice(0,k.i)+' '+s.slice(k.i+k.t.length);nums=[...s.matchAll(new RegExp(NUM,'g'))].map(x=>({t:x[0],i:x.index,v:parseNum(x[0])})).filter(x=>x.v>0);}
  }
  let amt;
  if(per>0&&n){amt=per*n;}
  else{
    if(!nums.length)return {err:true};
    const big=nums.reduce((a,b)=>a.v>=b.v?a:b);
    amt=big.v;s=s.slice(0,big.i)+' '+s.slice(big.i+big.t.length);
  }
  if(!(amt>0))return {err:true};
  let desc=s.replace(/r\$|reais|sem juros|sin inter[eé]s|no cart[aã]o|parcelad[oa]s?|parcelas?|할부로?|일시불|分期|무이자/ig,' ')
    .replace(/\s+/g,' ').trim().replace(/^(em|de|en|in|of)\s+|\s+(em|de|en|in|of|no|na)$/i,'').trim();
  if(!isIn&&KW[0][1].test(desc)&&!/compr|gast|산|샀/i.test(desc))isIn=true;
  const cat=guessCat(desc,isIn);
  if(!desc)desc=catName(cat);
  desc=desc.charAt(0).toUpperCase()+desc.slice(1);
  if(n<2||n>48||isIn)n=0;
  return {amt,desc,cat,isIn,n};
}
/* ========== cálculos ========== */
const inScope=(e,sc=scope)=>!S.mei||(e.scope||'p')===sc;
// 6달 막대: 금액 글이 막대보다 넓으면 여섯 개를 같은 크기로 줄임(금액은 자르거나 반올림하지 않음) [기획부 1225]
function fitBars(){const c=$('#instBars');if(!c||!c.clientWidth)return;c.style.setProperty('--bf','11px');let k=1;c.querySelectorAll('em,small').forEach(x=>{const w=x.getBoundingClientRect().width,b=x.parentNode.clientWidth;if(w>b)k=Math.min(k,b/w);});if(k<1)c.style.setProperty('--bf',Math.max(6,Math.floor(110*k)/10)+'px');}
if(window.ResizeObserver)new ResizeObserver(()=>fitBars()).observe($('#instBars'));
function instAmt(m){let v=0;S.inst.forEach(i=>{const k=diffM(i.start,m);if(k>=0&&k<i.n)v+=i.total/i.n;});return v;}
function monthCalc(m,sc=scope){
  const es=S.entries.filter(e=>e.d.slice(0,7)===m&&inScope(e,sc));
  const inc=es.filter(e=>e.type==='in').reduce((a,e)=>a+e.amt,0);
  const out=es.filter(e=>e.type==='out').reduce((a,e)=>a+e.amt,0);
  const pers=!S.mei||sc!=='m';
  const bills=pers?S.bills.reduce((a,b)=>a+b.amt,0):0;
  const inst=pers?instAmt(m):0;
  return {es,inc,out,bills,inst,left:inc-out-bills-inst};
}
function avgIncome(){const ms=[0,1,2,3].map(k=>addM(CUR,-k));const v=ms.map(m=>S.entries.filter(e=>e.d.slice(0,7)===m&&e.type==='in'&&(!S.mei||e.scope==='p')).reduce((a,e)=>a+e.amt,0)).filter(x=>x>0);return v.length?v.reduce((a,b)=>a+b,0)/v.length:0;}
/* estado de cada conta / DAS: um lugar só (앱-원칙 9) */
function payRec(b,m){const r=(S.paid[m]||{})[b.id];return r?(r===true?{}:r):null;} // 옛 기록 true = 날짜 없이 냄
function billState(b,m){const r=payRec(b,m);if(r)return r.s&&r.s>TODAY?'sched':'paid';if(m>CUR)return 'wait';if(m<CUR)return 'late';const d=b.day-today.getDate();return d<0?'late':d<=5?'todo':'later';}
function dasState(){const r=S.das[CUR];if(r)return r.sched&&r.date>TODAY?'sched':'paid';const due=+S.dasCfg.due||20;const d=today.getDate();return d>due?'late':d===due?'today':'todo';}
const isInc=e=>e.type==='in'&&(!S.mei||(e.scope||'p')==='p'),hasInc=m=>S.entries.some(e=>isInc(e)&&e.d.slice(0,7)===m);
// 받는 돈은 달마다 다시 봄: 이번 달 것이 없으면 ✓ 를 풂 [KIL 0101]
function guideSteps(){return [hasInc(CUR),S.bills.length>0,S.inst.length>0];}
/* 매달 들어오는 돈 [KIL 0101]: S.monthly=[{id,desc,amt,day,next}] — next 달이 되면 그 달 기록으로 한 번 적음(기록의 rec = 이 id). 처음 받는 돈을 적을 때 한 번 묻고, 기록 수정 창에서 켜고 끔 */
function applyMonthly(){let n=0;(S.monthly||[]).forEach(r=>{while(r.next<=CUR){S.entries.push({id:uid(),d:r.next+'-'+pad(Math.min(r.day,dim(r.next))),amt:r.amt,type:'in',cat:r.cat||'renda',desc:r.desc,scope:'p',rec:r.id});r.next=addM(r.next,1);n++;}});return n;}
function setMonthly(e,on){
  const L=S.monthly=S.monthly||[],r=L.find(x=>x.id===e.rec),m=e.d.slice(0,7),day=+e.d.slice(8);
  if(!on){if(r){S.monthly=L.filter(x=>x!==r);S.entries.forEach(x=>{if(x.rec===r.id)delete x.rec;});}return;}
  if(r){Object.assign(r,{desc:e.desc,amt:e.amt,cat:e.cat});if(day!==Math.min(r.day,dim(m)))r.day=day;return;}
  // 지난달 것을 켰는데 이번 달 받는 돈이 아직 없으면 이번 달부터
  const id=uid();e.rec=id;L.push({id,desc:e.desc,amt:e.amt,cat:e.cat,day,next:m<CUR&&!hasInc(CUR)?CUR:addM(m>CUR?m:CUR,1)});applyMonthly();
}
/* ========== desenho ========== */
const TITLE={home:'tHome',inst:'tInst',mei:'MEI',more:'tMore'};
function i18nStatic(){document.documentElement.lang=LOCALE[lang];document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));$('#scrTitle').textContent=t(TITLE[curTab]);$('#ver').textContent='Quantinho v'+VERSION;}
function dot(cat){return `<span class="dot" style="background:${catColor(cat)}">${esc(catName(cat).charAt(0))}</span>`;}
function render(){
  if(!S)return;
  $('#demo').style.display=S.sample?'flex':'none';
  $('#demoTxt').textContent=t(demo?'demoNote':'demoMix');$('#demoClear').textContent=t(demo?'demoClear':'demoStrip');
  // 처음 온 사람(아무것도 없음): 무엇부터 적을지 한 줄 + 적는 칸 + 예시 보기 [KIL 1225]
  const empty=!demo&&isEmpty(S);document.body.classList.toggle('vazio',empty);
  // 개인 / MEI 탭: 탭마다 이번 달 남는 돈을 작게 — 두 쪽을 한눈에 [KIL 1218]
  const isM=S.mei&&scope==='m';
  $('#scopeTabs').style.display=S.mei?'flex':'none';
  if(S.mei)$('#scopeTabs').innerHTML=['p','m'].map(k=>{const v=monthCalc(view,k).left;return `<button class="stab ${k} ${scope===k?'on':''}" role="tab" aria-selected="${scope===k}" data-scope="${k}"><b>${k==='p'?'👤':'💼'} ${t(k==='p'?'scopeP':'scopeM')}</b><small>${t(k==='p'?'tabPSub':'tabMSub')}</small><em class="${v<0?'neg':''}">${money(v)}</em></button>`;}).join('');
  document.body.classList.toggle('sc-m',isM);
  $('#qWho').style.display=S.mei?'block':'none';$('#qWho').textContent=(isM?'💼 ':'👤 ')+t(isM?'writeM':'writeP');
  // primeiros passos (não aparece no exemplo): um próximo passo + barra
  const g=$('#guide'),st=guideSteps(),k=st.filter(Boolean).length,nowI=st.indexOf(false);
  const everInc=S.entries.some(isInc),showGuide=!empty&&!S.sample&&!S.guideOff&&view===CUR&&nowI>=0&&!(everInc&&st[1]&&st[2]);
  g.style.display=showGuide?'block':'none';
  if(showGuide){
    g.innerHTML=`<b>${t('gTitle',{k})}</b><div class="prog"><i style="width:${k/3*100}%"></i></div><ul class="steps">${['g1','g2','g3'].map((s,i)=>`<li class="${st[i]?'ok':i===nowI?'now':''}"><b>${st[i]?'✓':i+1}</b><span>${t(s==='g1'&&everInc&&!st[0]?'g1New':s)}</span></li>`).join('')}</ul><div class="acts"><button class="btn orange" id="gGo">${t('gGo'+(nowI+1))}</button><button class="linkbtn" id="gSkip">${t('gSkip')}</button></div>`;
  }
  const pulse=empty||(showGuide&&nowI===0)||(!S.sample&&view===CUR&&!S.entries.some(e=>e.d.slice(0,7)===CUR));
  $('#here').classList.toggle('on',pulse);$('#quickBox').classList.toggle('pulse',pulse);
  const ph=view>CUR?'phFut':isM?'phM':!S.entries.some(e=>e.type==='in'&&e.d.slice(0,7)===view)?'ph1':'ph2';
  $('#q').placeholder=t(ph);$('#qHint').textContent=t('qHint');$('#qCamHint').textContent=t('qCamHint');$('#qCam').setAttribute('aria-label',t('qCam'));
  // início
  $('#mName').textContent=mName(view);
  const c=monthCalc(view);
  const L=$('#left');L.textContent=money(c.left);// 이번 달 받는 돈을 아직 안 적었으면 "더 썼다"가 아니라 적어 달라고 [KIL 0101]
  const noInc=!isM&&view===CUR&&!c.inc;L.classList.toggle('neg',c.left<0&&!noInc);
  let pd;
  if(view<CUR)pd=esc(t('perDayPast'));
  else if(view>CUR)pd=esc(t('perDayFut'));
  else if(noInc)pd='<b>'+esc(t('incNone'))+'</b>';
  else if(c.left<0)pd=esc(t('perDayNeg',{v:money(-c.left)}));
  else{const d=dim(CUR)-today.getDate()+1;pd=esc(t('perDay',{v:'\u0001',d})).replace('\u0001','<b>'+money(c.left/d)+'</b>');}
  $('#perDay').innerHTML=pd;
  $('#kIn').textContent=money(c.inc);$('#kOut').textContent=money(c.out);$('#kBills').textContent=money(c.bills);$('#kInst').textContent=money(c.inst);
  // MEI 탭: 같은 칸에 사업 숫자(판매·비용·DAS·올해 판매)
  $('#lLeft').textContent=t(isM?'leftLblM':'leftLbl');$('#lIn').textContent=t(isM?'kInM':'kIn');$('#lOut').textContent=t(isM?'kOutM':'kOut');$('#lBills').textContent=t(isM?'kDas':'kBills');$('#lInst').textContent=t(isM?'kYear':'kInst');
  if(isM){const y=view.slice(0,4),yt=MM.reduce((a,mm)=>a+msVal(y,mm),0),LIM=+S.meiLim||81000,dr=S.das[view];
    $('#kBills').textContent=money(dr?dr.amt:(+S.dasCfg.amt||0));$('#kInst').textContent=money(yt);
    $('#perDay').innerHTML=esc(t('meiDay',{v:'\u0001',p:pct(yt/LIM)})).replace('\u0001','<b>'+money(yt)+'</b>');}
  $('#hero').classList.toggle('mei',isM);$('#kInst').classList.toggle('warn',!isM);$('#billsSec').style.display=isM?'none':'';
  // contas fixas: só ✎ Editar na linha; pagar/agendar fica dentro do Editar; paga sai da lista [KIL 1214]
  if(!S.bills.length)$('#bills').innerHTML=`<div class="empty">${t('noBills')}</div>`;
  else{
    const all=S.bills.slice().sort((a,b)=>a.day-b.day),open=all.filter(b=>billState(b,view)!=='paid'),done=all.filter(b=>billState(b,view)==='paid');
    const row=b=>{const s=billState(b,view),r=payRec(b,view);
      const tag=s==='paid'?`<span class="tag ok">${r.d?t('paidOn',{d:dShort(r.d)}):t('stPaid')}</span>`:s==='sched'?`<span class="tag wait">${t('stSched',{d:dShort(r.s)})}</span>`:s==='late'?`<span class="tag new">${t('stLate')}</span>`:s==='wait'?`<span class="tag wait">${t('stWait')}</span>`:s==='later'?`<span class="tag wait">${t('stToPay')}</span>`:`<span class="tag new">${t('stToPay')}</span>`;
      const cls=s==='paid'?'paid':(s==='wait'||s==='later'||s==='sched')?'waiting':'todo';
      return `<div class="row ${cls}"><div class="txt" data-bill="${b.id}"><b>${esc(b.name)}</b><span>${t('dueD',{d:b.day})}${tag}</span></div><div class="amt" data-bill="${b.id}">${money(b.amt)}</div><button class="edit" data-bill="${b.id}">✎ ${t('edit')}</button></div>`;};
    $('#bills').innerHTML=(open.length?open.map(row).join(''):`<div class="empty ok">✓ ${t('billsAllDone')}</div>`)
      +(done.length?`<button class="linkbtn" id="billsDone">${showPaid?t('billsDoneHide'):t('billsDoneShow',{n:done.length})}</button>${showPaid?done.map(row).join(''):''}`:'');
  }
  // 기록: 기본 = 적은 순서(방금 적은 것이 맨 위 — 눈으로 바로 확인) + 정렬·보기 고르기 [KIL 1218]
  const ix=new Map(S.entries.map((e,k)=>[e.id,k]));
  let items=c.es.map(e=>({id:e.id,ix:ix.get(e.id),d:e.d,amt:e.amt,f:e.type==='in'?'in':e.sched?'sched':'out',html:`<div class="row${lastNew===e.id?' fresh':''}" data-entry="${e.id}">${dot(e.cat)}<div class="txt"><b>${esc(e.desc)}</b><span>${dName(e.d)}${e.sched?` · <i class="sch">🗓 ${t('schedTag')}</i>`:''}${e.rec?' · 🔁 '+t('mTag'):''}${e.due?' · '+t('dueShort',{d:dShort(e.due)}):''} · ${e.cat==='outros'?`${catName('outros')} · <span class="cat-link">✎ ${t('changeCat')}</span>`:esc(catName(e.cat))}</span></div><div class="amt ${e.type==='in'?'in':'out'}">${e.type==='in'?'+':'−'}${money(e.amt)}</div><button class="edit" data-entry="${e.id}">✎ ${t('edit')}</button></div>`}));
  if(!isM)S.inst.forEach((i,k)=>{const k2=diffM(i.start,view);if(k2>=0&&k2<i.n)items.push({id:i.id,ix:-1-k,d:view+'-01',amt:i.total/i.n,f:'inst',html:`<div class="row${lastNew===i.id?' fresh':''}" data-inst="${i.id}">${dot(i.cat)}<div class="txt"><b>${esc(i.desc)}<span class="tag">${k2+1}/${i.n}</span></b><span>${t('kInst')}</span></div><div class="amt warn">−${money(i.total/i.n)}</div><button class="edit" data-inst="${i.id}">✎ ${t('edit')}</button></div>`});});
  if(lastNew&&S.inst.some(i=>i.id===lastNew))items.forEach(x=>{if(x.id===lastNew)x.ix=1e9;}); // 방금 넣은 할부도 맨 위
  let okF={all:x=>true,in:x=>x.f==='in',out:x=>x.f==='out'||x.f==='inst',sched:x=>x.f==='sched',inst:x=>x.f==='inst'}[recF]||(x=>true);
  const cmp={order:(a,b)=>b.ix-a.ix,new:(a,b)=>b.d.localeCompare(a.d)||b.ix-a.ix,old:(a,b)=>a.d.localeCompare(b.d)||a.ix-b.ix,amt:(a,b)=>b.amt-a.amt}[recSort]||((a,b)=>b.ix-a.ix);
  if(lastNew){const it=items.find(x=>x.id===lastNew);if(it&&!okF(it)){recF='all';LSS('quantinho_recF',recF);okF=x=>true;}} // 방금 적은 것이 보기에 가려지면 전체로 — 적은 것을 눈으로 확인 [KIL 1218]
  const shown=items.filter(okF).sort((a,b)=>(b.id===lastNew)-(a.id===lastNew)||cmp(a,b)); // 방금 적은 것은 어떤 정렬이든 맨 위(다음 손짓까지)
  $('#recSort').innerHTML=[['order','soOrder'],['new','soNew'],['old','soOld'],['amt','soAmt']].map(([v,k])=>`<option value="${v}" ${recSort===v?'selected':''}>${t(k)}</option>`).join('');
  $('#recF').innerHTML=[['all','fAll'],['in','fIn'],['out','fOut'],['sched','fSched']].concat(isM?[]:[['inst','fInst']]).map(([v,k])=>`<option value="${v}" ${recF===v?'selected':''}>${t(k)}</option>`).join('');
  $('#recSort').setAttribute('aria-label',t('recSortL'));$('#recF').setAttribute('aria-label',t('recFL'));
  $('#entries').innerHTML=shown.length?shown.map(x=>x.html).join(''):`<div class="empty">${t(items.length?'noMatch':'noEntries')}</div>`;
  // parcelas
  const ms=[0,1,2,3,4,5].map(x=>addM(CUR,x));const vals=ms.map(instAmt);const mx=Math.max(1,...vals);const avg=avgIncome();
  $('#instBars').innerHTML=ms.map((m,i)=>{const r=avg?vals[i]/avg:0;return `<div class="bar"><em>${vals[i]?money(vals[i]).replace(/^R\$\s*/,''):''}</em><i class="${r>.3?'vhi':r>.15?'hi':''}" style="height:${Math.round(vals[i]/mx*100)}%"></i><small>${mName(m,true)}</small></div>`;}).join('');fitBars();
  const nm=addM(CUR,1);
  $('#instNote').textContent=avg?t('instNote',{m:mName(nm,true),v:money(vals[1]),p:pct(vals[1]/avg)}):t('instNoteNo');
  $('#instList').innerHTML=S.inst.length?S.inst.map(i=>{const k2=Math.min(i.n,Math.max(0,diffM(i.start,CUR)+1));const leftV=i.total/i.n*(i.n-k2);return `<div class="row" data-inst="${i.id}">${dot(i.cat)}<div class="txt"><b>${esc(i.desc)}</b><span>${t('of',{k:k2,n:i.n})} · ${t('left2',{v:money(leftV)})} · ${t('ends',{m:mName(addM(i.start,i.n-1),true)})}</span></div><div class="amt">${money(i.total/i.n)}</div><button class="edit" data-inst="${i.id}">✎ ${t('edit')}</button></div>`;}).join(''):`<div class="empty">${t('noInst')}</div>`;
  // MEI
  $('#meiTog').classList.toggle('on',S.mei);$('#meiBody').style.display=S.mei?'block':'none';
  renderDas();
  renderMeiSales();
  const mon=S.entries.filter(e=>e.d.slice(0,7)===CUR);const net=s2=>mon.filter(e=>e.scope===s2).reduce((a,e)=>a+(e.type==='in'?e.amt:-e.amt),0);
  $('#spP').textContent=money(net('p'));$('#spM').textContent=money(net('m'));
  // Mais: última cópia
  // marcas nas abas (앱-원칙 2): contas para pagar logo, DAS perto do vencimento
  const todoBills=S.bills.filter(b=>{const s=billState(b,CUR);return s==='late'||(s==='todo'&&b.day-today.getDate()<=3);}).length; // 낸 것·예약한 것은 빼고
  setBdg('home',todoBills);
  const ds=S.mei?dasState():'paid';
  setBdg('mei',(ds==='paid'||ds==='sched')?0:(ds==='late'||ds==='today'||(+S.dasCfg.due||20)-today.getDate()<=5)?'!':0);
  setBdg('inst',0);setBdg('more',0);
}
function setBdg(tab,v){const b=$('#bdg-'+tab);b.textContent=v||'';b.classList.toggle('on',!!v);}
function renderDas(){
  const box=$('#dasCard'),st=dasState(),due=+S.dasCfg.due||20,r=S.das[CUR];
  box.className='card '+(st==='paid'?'done':st==='sched'?'':'attn');
  const stTxt=st==='paid'?`<span class="status ok">${t('stPaid')}</span>`:st==='sched'?`<span class="status wait">${t('schedTag')}</span>`:`<span class="status new">${st==='late'?t('stLate'):t('stToPay')}</span>`;
  const dueTxt=`<div class="note">${t('dueD',{d:due})}</div>`;
  if(r){
    box.innerHTML=`<b>${t('dasH')}</b>${stTxt}<div class="note" style="margin:8px 0 2px">${st==='sched'?'🗓 '+t('dasSchedTxt',{d:dName(r.date),v:money(r.amt)}):'✓ '+t('dasPaidTxt',{d:dName(r.date),v:money(r.amt)})}</div>${dueTxt}<div class="acts"><button class="btn sec" id="dasUndo">${t('dasUndo')}</button></div>${calBox('dasCal')}`;
    return;
  }
  const msg=st==='late'?t('dasLate',{d:due}):st==='today'?t('dasToday',{d:due}):t('dasLeft',{d:due,n:due-today.getDate()});
  box.innerHTML=`<b>${t('dasH')}</b>${stTxt}<div class="note" style="margin:6px 0 10px;font-weight:600;color:${st==='late'?'var(--red)':'var(--new)'}">${msg}</div>
   <div class="two">${fld('dasamt',t('dasAmt'),`<input id="f-dasamt" inputmode="decimal" placeholder="0,00" value="${numIn(S.dasCfg.amt)}">`)}${fld('dasdue',t('dasDue'),`<input id="f-dasdue" inputmode="numeric" value="${due}">`)}</div>
   <label class="chk"><input type="checkbox" id="f-dassch"> ${t('schedBank')}</label>
   ${fld('dasdate',t('dasDate'),`<input id="f-dasdate" type="date" value="${TODAY}">`)}
   <div class="acts"><button class="btn orange" id="dasSave">${t('dasSave')}</button></div><div class="hint">${t('dasHint')}</div>${calBox('dasCal')}`;
}
/* MEI: vendas por mês (12 meses) → ano dentro ou fora do limite [KIL 1214] */
const msAuto=(y,mm)=>S.entries.filter(e=>e.scope==='m'&&e.type==='in'&&e.d.slice(0,7)===y+'-'+mm).reduce((a,e)=>a+e.amt,0);
const MM=['01','02','03','04','05','06','07','08','09','10','11','12'];
function msVal(y,mm){const v=((S.meiSales||{})[y]||{})[mm];return v!=null?v:msAuto(y,mm);}
function renderMeiYear(){
  const y=msYear,LIM=+S.meiLim||81000,tot=MM.reduce((a,mm)=>a+msVal(y,mm),0),cy=String(today.getFullYear());
  $('#meiYearH').textContent=t('meiYearY',{y});
  $('#meiProg').style.width=Math.min(100,tot/LIM*100)+'%';$('#meiProg').style.background=tot/LIM>.85?'var(--red)':tot/LIM>.6?'var(--new)':'var(--green)';
  $('#meiYearTxt').textContent=t('meiYearTxt',{v:money(tot),l:money(LIM),p:pct(tot/LIM),r:money(Math.max(0,LIM-tot))});
  let msg,cls;
  if(tot>LIM){msg=t('overNow',{v:money(tot-LIM)});cls='bad';}
  else if(y===cy){const mi=today.getMonth()+1,proj=tot/mi*12,left=12-mi;
    msg=(proj>LIM?t('projOver',{v:money(proj)}):t('projIn',{v:money(proj)}))+(left>0?' '+t('perMonthLeft',{n:left,v:money((LIM-tot)/left)}):'');cls=proj>LIM?'warn':'ok';}
  else{msg=t('yrIn');cls='ok';}
  const pj=$('#meiProj');pj.textContent=msg;pj.className='proj '+cls;
}
function renderMeiSales(){
  const y=msYear,man=(S.meiSales||{})[y]||{};
  $('#msGrid').innerHTML=MM.map(mm=>{const a=msAuto(y,mm);return `<label class="ms"><span>${mName(y+'-'+mm,true)}</span><input inputmode="decimal" data-ms="${mm}" value="${man[mm]!=null?numIn(man[mm]):''}" placeholder="${a?numIn(a):'0,00'}"></label>`;}).join('');
  $('#msLim').value=numIn(+S.meiLim||81000);
  renderMeiYear();
}
/* ========== folha (bottom sheet) — o "voltar" do celular fecha a folha (kit nav, overlays:#sheet) ========== */
const sheetEl=()=>$('#sheet');
let askDone=null;
function openSheet(html,bind){const sh=sheetEl();sh.innerHTML=html;sh.scrollTop=0;sh.classList.add('on');bind&&bind(sh);}
/* 키보드가 열리면 창을 키보드 위로(visualViewport) — meta interactive-widget 을 모르는 브라우저용 [AppDev 공통 1214] */
(function(){const vv=window.visualViewport;if(!vv)return;const fit=()=>{const sh=sheetEl();const kb=Math.max(0,Math.round(innerHeight-vv.height-vv.offsetTop));sh.style.bottom=kb>60?kb+'px':'';sh.style.maxHeight=kb>60?Math.round(vv.height*.92)+'px':'';};vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit);})();
document.addEventListener('focusin',e=>{if(e.target.closest&&e.target.closest('#sheet')&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))setTimeout(()=>e.target.scrollIntoView({block:'center'}),300);});
function closeSheet(){sheetEl().classList.remove('on');}
new MutationObserver(()=>{if(sheetEl().classList.contains('on'))return;QScan.stop();if(askDone){const f=askDone;askDone=null;f(false);}}).observe(document.getElementById('sheet'),{attributes:true,attributeFilter:['class']});
$('#scrim').onclick=()=>closeSheet();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheetEl().classList.contains('on'))closeSheet();});
/* pergunta dentro do app (sem confirm() do navegador) */
function ask(msg,yes,danger){return new Promise(res=>{openSheet(`<div class="q">${esc(msg)}</div><div class="acts"><button class="btn sec" id="aNo">${t('cancel')}</button><button class="btn ${danger?'red':''}" id="aYes">${esc(yes)}</button></div>`,box=>{
  askDone=res;box.querySelector('#aNo').onclick=()=>closeSheet();
  box.querySelector('#aYes').onclick=()=>{const f=askDone;askDone=null;closeSheet();f&&f(true);};});});}
function fieldErr(box,id,msg){const e=box.querySelector('#e-'+id);e.textContent=msg;e.classList.toggle('on',!!msg);if(msg)box.querySelector('#f-'+id).scrollIntoView({block:'center'});return !msg;}
const catOpts=sel=>Object.keys(CATS).map(c=>`<option value="${c}" ${c===sel?'selected':''}>${t('c_'+c)}</option>`).join('')+(S.cats||[]).map(c=>`<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.name)}</option>`).join('')+`<option value="__new">${t('newCat')}</option>`;
const fld=(id,label,inp)=>`<div class="fld" id="w-${id}"><label for="f-${id}">${label}</label>${inp}<div class="err" id="e-${id}"></div></div>`;
const catFields=sel=>fld('c',t('category'),`<select id="f-c">${catOpts(sel)}</select>`)+`<div id="cnWrap" style="display:none">${fld('cn',t('catName'),`<input id="f-cn" maxlength="24">`)}</div>`;
function bindCat(box){const s=box.querySelector('#f-c');const w=box.querySelector('#cnWrap');s.onchange=()=>{w.style.display=s.value==='__new'?'block':'none';if(s.value==='__new')box.querySelector('#f-cn').focus();};}
function readCat(box){const v=box.querySelector('#f-c').value;if(v!=='__new')return v;const name=box.querySelector('#f-cn').value.trim();if(!fieldErr(box,'cn',name?'':t('errCat')))return null;let u=(S.cats||[]).find(x=>x.name.toLowerCase()===name.toLowerCase());if(!u){u={id:'u_'+uid(),name};S.cats=S.cats||[];S.cats.push(u);}return u.id;}
const sheetActs=isNew=>`<div class="acts" id="sActs">${isNew?'':`<button class="btn danger" id="sDel">🗑 ${t('del')}</button>`}<button class="btn sec" id="sCan">${t('cancel')}</button><button class="btn" id="sOk">${t('save')}</button></div><div id="sConfirm"></div>`;
/* Excluir: pergunta uma vez, dentro da própria folha (앱-원칙 7) */
function wireDel(box,label,fn){const b=box.querySelector('#sDel');if(!b)return;b.onclick=()=>{
  box.querySelector('#sActs').style.display='none';
  const c=box.querySelector('#sConfirm');c.innerHTML=`<div class="confirm"><p>${esc(t('delAsk',{d:label}))}</p><div class="acts"><button class="btn sec" id="dNo">${t('cancel')}</button><button class="btn red" id="dYes">🗑 ${t('del')}</button></div></div>`;
  c.querySelector('#dNo').onclick=()=>{c.innerHTML='';box.querySelector('#sActs').style.display='';};
  c.querySelector('#dYes').onclick=()=>{fn();commit(t('deleted'));closeSheet();};
  c.scrollIntoView({block:'end'});};}
/* ========== 달력에 넣기 [기획부 1223]: 내기 전날 09시, 매달 반복 — 파일(.ics)은 이 기기 안에서 만든다(서버 없음) ========== */
// 내는 날 d 의 전날을 매달 반복으로. 1일 → 앞달 마지막 날, 30일 → 29일(2월은 28일), 31일 → 마지막 날의 전날
function calRule(d){return d===1?'BYMONTHDAY=-1':d===31?'BYMONTHDAY=-2':d===30?'BYMONTHDAY=28,29;BYSETPOS=-1':'BYMONTHDAY='+(d-1);}
function calFirst(d,skipCur,now){ // 다음 알림 날: 이미 냈으면 이번 달은 건너뜀
  now=now||new Date();
  for(let k=skipCur?1:0;k<4;k++){const y=now.getFullYear(),m=now.getMonth()+k,last=new Date(y,m+1,0).getDate();
    const x=new Date(y,m,d===1?0:d===31?last-1:Math.min(d-1,last),9,0,0);if(x>now)return x;}
}
function calIcs(uidv,title,d,skipCur){
  const f=calFirst(d,skipCur),st=f.getFullYear()+pad(f.getMonth()+1)+pad(f.getDate()),x=v=>String(v).replace(/\\/g,'\\\\').replace(/([;,])/g,'\\$1').replace(/\r?\n/g,' ');
  const enc=new TextEncoder(),fold=l=>{let o='',n=0;for(const ch of l){const b=enc.encode(ch).length;if(n+b>73){o+='\r\n ';n=1;}o+=ch;n+=b;}return o;}; // 한 줄 75바이트까지(RFC 5545)
  const now=new Date().toISOString().replace(/[-:]|\.\d+/g,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Duriup//Quantinho//PT','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uidv+'@quantinho.duriup.com.br','DTSTAMP:'+now,'DTSTART:'+st+'T090000','DTEND:'+st+'T091500','RRULE:FREQ=MONTHLY;'+calRule(d),'SUMMARY:'+x(title),'DESCRIPTION:'+x(t('calDesc')),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+x(title),'TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n');
}
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),isAnd=/Android/.test(navigator.userAgent);
// 안드로이드 = Google 캘린더 '일정 만들기' 화면(크롬은 내려받은 .ics 의 [열기]가 달력을 안 부름). 기본 알림이 30분 전이라 09:30 으로 넣어 09:00 에 울림 [회사폰 실측 1223]
function calGoogle(title,d,skipCur){const f=calFirst(d,skipCur),st=f.getFullYear()+pad(f.getMonth()+1)+pad(f.getDate());
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(title)+'&dates='+st+'T093000/'+st+'T094500&details='+encodeURIComponent(t('calDesc'))+'&recur='+encodeURIComponent('RRULE:FREQ=MONTHLY;'+calRule(d));}
function calOpen(uidv,title,d,skipCur){
  try{window.gtag&&gtag('event','calendar_add',{kind:uidv==='das'?'das':'bill'});}catch(x){}
  if(isAnd){window.open(calGoogle(title,d,skipCur),'_blank','noopener');return;}
  const file=new Blob([calIcs(uidv,title,d,skipCur)],{type:'text/calendar;charset=utf-8'}),u=URL.createObjectURL(file),a=document.createElement('a');
  a.href=u;if(!isIOS)a.download='quantinho-'+uidv+'-'+Date.now().toString(36)+'.ics'; // 아이폰은 download 가 없어야 달력 창이 바로 열림 [아이폰 6s·iOS 15.8 실측 1223]
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
const calBox=id=>`<div class="calbox"><button type="button" class="btn sec" id="${id}">📅 ${t('calBtn')}</button><div class="hint">${t('calHint')}</div><div class="calok" id="${id}Ok" role="status"></div></div>`;
const calDoneKey=()=>isIOS?'calOkIos':isAnd?'calOkAnd':'calOk';
const calDone=id=>{const e=$('#'+id+'Ok');if(e){e.textContent=t(calDoneKey());e.classList.add('on');}};
function billSheet(b){
  let isNew=!b;b=b||{name:'',amt:'',day:10};
  const r=isNew?null:payRec(b,view);
  const payBox=isNew?'':`<div class="paybox"><b>${t('payH',{m:mName(view)})}</b>`+(r?`<div class="note">${r.s&&r.s>TODAY?'🗓 '+t('schedOn',{d:fmtD(r.s)}):'✓ '+(r.d||r.s?t('paidOn',{d:fmtD(r.d||r.s)}):t('stPaid'))}</div><div class="acts"><button class="btn sec" id="payUndo">${t('dasUndo')}</button></div>`
    :`${fld('pd',t('payDate'),`<input id="f-pd" type="date" value="${TODAY}">`)}<div class="acts"><button class="btn" id="payNow">✓ ${t('payNow')}</button><button class="btn sec" id="paySched">🗓 ${t('paySched')}</button></div><div class="hint">${t('paySchedHint')}</div>`)+`</div>`;
  openSheet(`<h3>${isNew?t('billNew'):t('billEdit')}</h3>${fld('name',t('name'),`<input id="f-name" value="${esc(b.name)}">`)}<div class="two">${fld('amt',t('value'),`<input id="f-amt" inputmode="decimal" placeholder="0,00" value="${numIn(b.amt)}">`)}${fld('day',t('dueDay'),`<input id="f-day" inputmode="numeric" value="${b.day}">`)}</div>${payBox}${calBox('billCal')}${sheetActs(isNew)}`,box=>{
    box.querySelector('#sCan').onclick=()=>closeSheet();
    wireDel(box,b.name,()=>{S.bills=S.bills.filter(x=>x.id!==b.id);});
    const keep=()=>{const name=box.querySelector('#f-name').value.trim(),amt=parseNum(box.querySelector('#f-amt').value),day=parseInt(box.querySelector('#f-day').value,10);
      if(!fieldErr(box,'name',name?'':t('errName')))return false;if(!fieldErr(box,'amt',amt>0?'':t('errVal')))return false;if(!fieldErr(box,'day',day>=1&&day<=31?'':t('errDay')))return false;
      if(!isNew)b=Object.assign(S.bills.find(x=>x.id===b.id),{name,amt,day});else{b={id:uid(),name,amt,day};S.bills.push(b);isNew=false;}return true;};
    // 달력에 넣기: 적은 것을 먼저 저장하고(새 고정 지출도) 달력을 연다. 창은 열어 둔다 — 닫으면서 뒤로 가기가 달력 열기를 끊지 않게
    box.querySelector('#billCal').onclick=()=>{if(!keep())return;commit();const st=billState(b,CUR);calOpen('conta-'+b.id,t('calBill',{n:b.name}),b.day,st==='paid'||st==='sched');calDone('billCal');box.querySelector('#sCan').textContent=t('close');};
    box.querySelector('#sOk').onclick=()=>{if(!keep())return;commit(t('saved'));closeSheet();};
    const pay=sched=>{const d=box.querySelector('#f-pd').value;if(!fieldErr(box,'pd',d?'':t('errDate')))return;if(!sched&&d>TODAY&&!fieldErr(box,'pd',t('errFuture')))return;if(!keep())return;
      const p=S.paid[view]=S.paid[view]||{};p[b.id]=sched?{s:d}:{d};commit(sched&&d>TODAY?t('schedOn',{d:fmtD(d)}):t('paidOn',{d:fmtD(d)}));closeSheet();};
    const pn=box.querySelector('#payNow');if(pn){pn.onclick=()=>pay(false);box.querySelector('#paySched').onclick=()=>pay(true);}
    const pu=box.querySelector('#payUndo');if(pu)pu.onclick=()=>{delete (S.paid[view]||{})[b.id];commit();closeSheet();};
  });
}
function instSheet(i){
  const isNew=!i;i=i||{desc:'',total:'',n:10,start:CUR,cat:'compras'};
  const ms=[-6,-5,-4,-3,-2,-1,0,1,2,3].map(k=>addM(CUR,k));if(!ms.includes(i.start))ms.unshift(i.start);
  const mopts=ms.map(m=>`<option value="${m}" ${m===i.start?'selected':''}>${mName(m)}</option>`).join('');
  openSheet(`<h3>${isNew?t('instNew'):t('instEdit')}</h3>${fld('name',t('name'),`<input id="f-name" value="${esc(i.desc)}">`)}<div class="two">${fld('amt',t('total'),`<input id="f-amt" inputmode="decimal" placeholder="0,00" value="${numIn(i.total)}">`)}${fld('n',t('nParc'),`<input id="f-n" inputmode="numeric" value="${i.n}">`)}</div>${fld('m',t('firstM'),`<select id="f-m">${mopts}</select>`)}${catFields(i.cat)}${sheetActs(isNew)}`,box=>{
    bindCat(box);box.querySelector('#sCan').onclick=()=>closeSheet();
    wireDel(box,i.desc,()=>{S.inst=S.inst.filter(x=>x.id!==i.id);});
    box.querySelector('#sOk').onclick=()=>{const desc=box.querySelector('#f-name').value.trim(),total=parseNum(box.querySelector('#f-amt').value),n=parseInt(box.querySelector('#f-n').value,10),start=box.querySelector('#f-m').value;
      if(!fieldErr(box,'name',desc?'':t('errName')))return;if(!fieldErr(box,'amt',total>0?'':t('errVal')))return;if(!fieldErr(box,'n',n>=2&&n<=48?'':t('errN')))return;
      const cat=readCat(box);if(!cat)return;
      if(!isNew)Object.assign(S.inst.find(x=>x.id===i.id),{desc,total,n,start,cat});else S.inst.push({id:uid(),desc,total,n,start,cat});commit(t('saved'));closeSheet();};
  });
}
const dateFlds=(d,sched,due)=>`<label class="chk"><input type="checkbox" id="f-sch" ${sched?'checked':''}> ${t('schedBank')}</label><div class="two">${fld('dt',t(sched?'schedDate':'payDate2'),`<input id="f-dt" type="date" value="${d}">`)}${fld('due',t('dueDate'),`<input id="f-due" type="date" value="${due||''}">`)}</div>`;
function bindDate(box){const c=box.querySelector('#f-sch');c.onchange=()=>{box.querySelector('#w-dt label').textContent=t(c.checked?'schedDate':'payDate2');fieldErr(box,'dt','');};}
function readDate(box,keep){const d=box.querySelector('#f-dt').value,sched=box.querySelector('#f-sch').checked,due=box.querySelector('#f-due').value;
  if(!fieldErr(box,'dt',d?'':t('errDate')))return null;if(!sched&&d>TODAY&&d!==keep&&!fieldErr(box,'dt',t('errFuture')))return null;return {d,sched,due};}
const setDate=(e,x)=>{e.d=x.d;if(x.sched)e.sched=true;else delete e.sched;if(x.due)e.due=x.due;else delete e.due;return e;};
function entrySheet(e){
  openSheet(`<h3>${t('entryEdit')}</h3>${fld('name',t('name'),`<input id="f-name" value="${esc(e.desc)}">`)}<div class="two">${fld('amt',t('value'),`<input id="f-amt" inputmode="decimal" placeholder="0,00" value="${numIn(e.amt)}">`)}${fld('ty','&nbsp;',`<select id="f-ty"><option value="out" ${e.type==='out'?'selected':''}>${t('expense')}</option><option value="in" ${e.type==='in'?'selected':''}>${t('income')}</option></select>`)}</div>${S.mei?fld('sc',t('scopeF'),`<select id="f-sc"><option value="p" ${(e.scope||'p')==='p'?'selected':''}>👤 ${t('scopeP')}</option><option value="m" ${e.scope==='m'?'selected':''}>💼 ${t('scopeM')}</option></select>`):''}<label class="chk" id="w-mon"><input type="checkbox" id="f-mon" ${(S.monthly||[]).some(r=>r.id===e.rec)?'checked':''}> ${t('mChk')}</label>${dateFlds(e.d,e.sched,e.due)}${catFields(e.cat)}${sheetActs(false)}`,box=>{
    bindCat(box);bindDate(box);
    const monOk=()=>box.querySelector('#f-ty').value==='in'&&(!box.querySelector('#f-sc')||box.querySelector('#f-sc').value==='p'),monSee=()=>{box.querySelector('#w-mon').style.display=monOk()?'':'none';};monSee();['#f-ty','#f-sc'].forEach(k=>{const x=box.querySelector(k);if(x)x.onchange=monSee;});box.querySelector('#sCan').onclick=()=>closeSheet();
    wireDel(box,e.desc,()=>{if(e.rec&&e.d.slice(0,7)>=CUR)setMonthly(e,false);S.entries=S.entries.filter(x=>x.id!==e.id);Object.keys(S.das).forEach(m=>{if(S.das[m].entryId===e.id)delete S.das[m];});});
    box.querySelector('#sOk').onclick=()=>{const desc=box.querySelector('#f-name').value.trim(),amt=parseNum(box.querySelector('#f-amt').value);
      if(!fieldErr(box,'name',desc?'':t('errName')))return;if(!fieldErr(box,'amt',amt>0?'':t('errVal')))return;
      const x=readDate(box,e.rec&&e.d);if(!x)return;const cat=readCat(box);if(!cat)return;
      const mon=monOk()&&box.querySelector('#f-mon').checked;
      const scEl=box.querySelector('#f-sc'),was=e.scope||'p';if(scEl)e.scope=scEl.value;
      setDate(Object.assign(e,{desc,amt,type:box.querySelector('#f-ty').value,cat}),x);if(mon||e.rec)setMonthly(e,mon);commit(scEl&&scEl.value!==was?t('movedTo',{s:t(scEl.value==='m'?'scopeM':'scopeP')}):t('saved'));closeSheet();};
  });
}
function commit(msg){save();render();if(msg)toast(msg);}
/* ========== eventos ========== */
const DRAFT='quantinho_draft';
/* 적은 줄과 남는 돈을 적는 칸 바로 위에 잠깐 — 자판이 열려 있으면 위의 큰 숫자와 아래 기록이 가려짐 [KIL 0101] */
let doneH=0;
function hideDone(){clearTimeout(doneH);$('#qDone').classList.remove('on');}
function showDone(msg,askRec,note){
  const el=$('#qDone'),isM=S.mei&&scope==='m',v=monthCalc(view).left;clearTimeout(doneH);
  el.innerHTML=`<b>✓ ${esc(msg)}</b><span>${t(isM?'leftLblM':'leftLbl')}: <strong>${money(v)}</strong></span>${note?`<small>${esc(note)}</small>`:''}${askRec?`<div class="mq"><b>${t('mAsk')}</b><div class="acts"><button class="btn sec sm" id="mNo">${t('mNo')}</button><button class="btn sm" id="mYes">${t('mYes')}</button></div></div>`:''}`;
  el.classList.add('on');
  if(askRec){const end=on=>{const e=S.entries.find(x=>x.id===askRec);S.incAsked=true;if(e&&on)setMonthly(e,true);save();render();el.innerHTML=`<b>✓ ${esc(t(on?'mOn':'mOff',{d:e?+e.d.slice(8):''}))}</b>`;doneH=setTimeout(hideDone,8000);};
    $('#mYes').onclick=()=>end(true);$('#mNo').onclick=()=>end(false);}
  else doneH=setTimeout(hideDone,8000);
  // 아이폰은 자판에 밀린 만큼이 이미 scrollY 에 들어 있어 offsetTop 을 더하면 안 됨 → pageTop-scrollY [iOS 15.8 실측 0101]
  const see=()=>{if(!el.classList.contains('on'))return;const vv=window.visualViewport,off=vv?vv.pageTop-scrollY:0,top=Math.max(off,document.querySelector('header').getBoundingClientRect().bottom)+8,bot=off+(vv?vv.height:innerHeight)-8,a=el.getBoundingClientRect(),b=$('#quickBox').getBoundingClientRect();if(a.top<top||b.bottom>bot)window.scrollBy(0,a.top-top);};
  requestAnimationFrame(see);setTimeout(see,400);
}
function quickAdd(){
  if(tryCode())return;
  const inp=$('#q'),err=$('#qErr');const r=parseQuick(inp.value);
  if(!r)return;
  if(r.err){err.textContent=t('qErr');err.classList.add('on');inp.focus();return;}
  err.classList.remove('on');
  const wasDemo=demo;leaveDemo(); // 예시를 보다가 적으면 예시를 닫고 내 기록에
  const sc=S.mei?scope:'p';let doneMsg,note='',askRec=null;
  if(r.n){const nid=uid();lastNew=nid;S.inst.push({id:nid,desc:r.desc,total:r.amt,n:r.n,start:view,cat:r.cat});commit();doneMsg=t('addedInst',{d:r.desc,n:r.n,v:money(r.amt/r.n),t:money(r.amt)});}
  else{const d=view===CUR?TODAY:view+'-01';
    const nid=uid();lastNew=nid;S.entries.push({id:nid,d,amt:r.amt,type:r.isIn?'in':'out',cat:r.cat,desc:r.desc,scope:sc});
    doneMsg=r.desc+' '+(r.isIn?'+':'−')+money(r.amt);if(r.isIn&&sc==='p'&&view<=CUR&&!S.incAsked)askRec=nid;
    if(r.cat==='outros')note=t('addedOther');commit();} // 까만 알림은 자판이 열리면 질문·단추를 덮어 칸 위에만 보임 [회사폰 실측 0101]
  if(wasDemo)note=t('demoLeft');
  inp.value='';try{localStorage.removeItem(DRAFT);}catch(x){}
  showDone(doneMsg,askRec,note);
  setTimeout(()=>{lastNew=null;document.querySelectorAll('#entries .fresh').forEach(r=>r.classList.remove('fresh'));},4000);
}
$('#qGo').onclick=quickAdd;
$('#recSort').onchange=e=>{recSort=e.target.value;LSS('quantinho_recSort',recSort);lastNew=null;render();};
$('#recF').onchange=e=>{recF=e.target.value;LSS('quantinho_recF',recF);lastNew=null;render();};
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')quickAdd();});
/* o que está sendo escrito fica guardado (celular pode recarregar a página) */
$('#q').addEventListener('input',()=>{$('#qErr').classList.remove('on');if(tryCode())return;try{localStorage.setItem(DRAFT,$('#q').value);}catch(x){}});
/* ========== ler conta: números colados, código de barras ou QR Pix (scan.js — tudo no aparelho) ========== */
function tryCode(){
  const inp=$('#q'),err=$('#qErr');if(!S||!QScan.looksLike(inp.value))return false;
  const r=QScan.decode(inp.value);
  if(!r||r.bad){err.textContent=t(r?'billBad':'camNotBill');err.classList.add('on');return true;}
  inp.value='';inp.blur();try{localStorage.removeItem(DRAFT);}catch(x){}err.classList.remove('on');readSheet(r);return true; // blur: 자판을 내려 창 버튼이 가리지 않게 [실기기 1210]
}
const fmtD=d=>new Date(d+'T12:00').toLocaleDateString(LOCALE[lang],{day:'2-digit',month:'2-digit',year:'numeric'});
function billName(r){if(r.kind==='pix')return r.name||'Pix';if(r.kind==='conv')return t(r.seg);return r.bank?t('boletoOf',{b:r.bank}):'Boleto';}
function readSheet(r){
  leaveDemo();
  QScan.stop();
  const name=billName(r),cat=r.kind==='pix'?guessCat(r.name,false):r.cat;
  const info=[r.due?t('billDue',{d:fmtD(r.due)}):'',r.amt?'':t('billNoAmt')].filter(Boolean);
  openSheet(`<h3>${t('billRead')}</h3>${info.length?`<div class="readinfo">${info.map(esc).join('<br>')}</div>`:''}${fld('name',t('name'),`<input id="f-name" value="${esc(name)}">`)}<div class="two">${fld('amt',t('value'),`<input id="f-amt" inputmode="decimal" placeholder="0,00" value="${numIn(r.amt)}">`)}</div>${dateFlds(TODAY,false,r.due)}${catFields(cat)}<div class="acts stick"><button class="btn sec" id="sCan">${t('cancel')}</button><button class="btn" id="sOk">${t('billAsExp')}</button></div><button class="linkbtn" id="sFix">${t('billAsFixed')}</button>`,box=>{
    bindCat(box);bindDate(box);box.querySelector('#sCan').onclick=()=>closeSheet();
    const read=()=>{const desc=box.querySelector('#f-name').value.trim(),amt=parseNum(box.querySelector('#f-amt').value);
      if(!fieldErr(box,'name',desc?'':t('errName')))return null;if(!fieldErr(box,'amt',amt>0?'':t('errVal')))return null;return {desc,amt};};
    box.querySelector('#sOk').onclick=()=>{const v=read();if(!v)return;const x=readDate(box);if(!x)return;
      const c=readCat(box);if(!c)return;
      S.entries.push(setDate({id:uid(),amt:v.amt,type:'out',cat:c,desc:v.desc,scope:S.mei?scope:'p'},x));view=x.d.slice(0,7);
      commit(t('added',{d:v.desc,v:'−'+money(v.amt)}));closeSheet();};
    box.querySelector('#sFix').onclick=()=>{const v=read();if(!v)return;
      const due=box.querySelector('#f-due').value||r.due;S.bills.push({id:uid(),name:v.desc,amt:v.amt,day:due?+due.slice(8):today.getDate()});commit(t('saved'));closeSheet();};
    if(!r.amt)setTimeout(()=>{const a=box.querySelector('#f-amt');a&&a.focus();},250);
  });
}
function camSheet(){
  openSheet(`<h3>${t('camTitle')}</h3><div class="cam"><video id="camV" playsinline muted></video><i class="aim"></i></div><div class="note" id="camMsg">${t('camLoading')}</div><div class="err" id="camErr"></div><div class="acts"><button class="btn sec" id="sCan">${t('cancel')}</button><button class="btn sec" id="camPhoto">📷 ${t('camPhoto')}</button></div><input type="file" id="camFile" accept="image/*" capture="environment" hidden><div class="hint">${t('camPaste')}</div>`,box=>{
    const er=box.querySelector('#camErr'),msg=box.querySelector('#camMsg');
    const showErr=k=>{er.textContent=t(k);er.classList.add('on');};
    let warned=false;
    const onCode=txt=>{const r=QScan.decode(txt);if(r&&!r.bad){readSheet(r);return true;}if(!warned&&r===null){warned=true;showErr('camNotBill');}return false;};
    box.querySelector('#sCan').onclick=()=>closeSheet();
    box.querySelector('#camPhoto').onclick=()=>box.querySelector('#camFile').click();
    box.querySelector('#camFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;er.classList.remove('on');
      try{const list=await QScan.fromFile(f);for(const x of list){if(onCode(x))return;}if(!list.length)showErr('camNotFound');}catch(x){showErr('camNoTool');}};
    QScan.start(box.querySelector('#camV'),onCode).then(()=>{msg.textContent=t('camHint');}).catch(e=>{
      msg.textContent='';showErr(e&&(e.name==='NotAllowedError'||e.name==='NotFoundError'||e.name==='NotReadableError'||e.name==='SecurityError'||e.message==='nocam')?'camNoCam':'camNoTool');});
  });
}
$('#qCam').onclick=()=>{if(S)camSheet();};
$('#mPrev').onclick=()=>{hideDone();view=addM(view,-1);render();};
$('#mNext').onclick=()=>{hideDone();view=addM(view,1);render();};
$('#addBill').onclick=()=>billSheet();
$('#addInst').onclick=()=>instSheet();
function setLang(l){lang=l;try{localStorage.setItem('quantinho_lang',lang);}catch(x){}i18nStatic();render();if(window.DuriupKit&&DuriupKit.relang)DuriupKit.relang();}
$('#demoClear').onclick=async()=>{if(demo){leaveDemo();window.scrollTo(0,0);return;}
  if(await ask(t('confirmMix'),t('clearYes'),true)){S=stripSample(S);scope='p';commit();}};
$('#demoSee').onclick=()=>{if(S)enterDemo();};
/* 예시를 보는 동안 고치기·넣기·지우기는 막고 "내 것 시작하기"를 묻는다 — 예시에 적은 것이 사라지는 일이 없게 */
document.addEventListener('click',async e=>{
  if(!demo)return;const el=e.target.closest('[data-bill],[data-entry],[data-inst],#addBill,#addInst,#qCam,#dasCard input,#dasCard button,#msGrid input,#msLim,#meiTog');if(!el)return;
  e.preventDefault();e.stopPropagation();if(document.activeElement)document.activeElement.blur();
  if(!(await ask(t('demoAsk'),t('demoClear'))))return;
  leaveDemo();if(el.id==='addBill')billSheet();else if(el.id==='addInst')instSheet();else if(el.id==='qCam')camSheet();else if(el.id==='meiTog'){S.mei=true;commit();}else window.scrollTo(0,0);
},true);
$('#meiTog').onclick=()=>{S.mei=!S.mei;if(!S.mei)scope='p';commit();};
function goTab(name,fromUser){
  curTab=name;
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===name));
  document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('on',s.id==='t-'+name));
  $('#scrTitle').textContent=t(TITLE[name]);
  if(name==='inst')fitBars();
  window.scrollTo(0,0);
  if(fromUser&&window.DuriupKit&&DuriupKit.navTab)DuriupKit.navTab(name);
}
document.addEventListener('click',async e=>{
  if(!S)return;
  const g=k=>e.target.closest('['+k+']');let el;
  if(e.target.closest('#gGo')){const i=guideSteps().indexOf(false);if(i===0){$('#q').value='+';$('#q').focus();$('#quickCard').scrollIntoView({block:'center'});}else if(i===1)billSheet();else{goTab('inst',true);instSheet();}return;}
  if(e.target.closest('#gSkip')){S.guideOff=true;commit();return;}
  if(e.target.closest('#dasSave')){const box=$('#dasCard');const amt=parseNum(box.querySelector('#f-dasamt').value),due=parseInt(box.querySelector('#f-dasdue').value,10),date=box.querySelector('#f-dasdate').value;
    if(!fieldErr(box,'dasamt',amt>0?'':t('errVal')))return;if(!fieldErr(box,'dasdue',due>=1&&due<=31?'':t('errDay')))return;if(!fieldErr(box,'dasdate',date?'':t('errDate')))return;const sched=box.querySelector('#f-dassch').checked;if(!sched&&date>TODAY&&!fieldErr(box,'dasdate',t('errFuture')))return;
    S.dasCfg={amt,due};const id=uid();const en={id,d:date,amt,type:'out',cat:'imposto',desc:'DAS',scope:'m'};if(sched)en.sched=true;S.entries.push(en);S.das[CUR]={amt,date,entryId:id,sched};commit(t('saved'));return;}
  if(e.target.closest('#dasCal')){const f=$('#f-dasdue');let due=+S.dasCfg.due||20;if(f){due=parseInt(f.value,10);if(!fieldErr($('#dasCard'),'dasdue',due>=1&&due<=31?'':t('errDay')))return;}calOpen('das',t('calDas'),due,!!S.das[CUR]);calDone('dasCal');return;}
  if(e.target.closest('#dasUndo')){const r=S.das[CUR];if(r){S.entries=S.entries.filter(x=>x.id!==r.entryId);delete S.das[CUR];}commit();return;}
  if(e.target.closest('#sheet'))return; // dentro da folha: cada botão tem o seu
  if(e.target.closest('#billsDone')){showPaid=!showPaid;render();return;}
  if(el=g('data-msy')){msYear=String(+msYear+(+el.dataset.msy));renderMeiSales();return;}
  if(el=g('data-bill')){billSheet(S.bills.find(b=>b.id===el.dataset.bill));return;}
  if(el=g('data-entry')){const x=S.entries.find(y=>y.id===el.dataset.entry);if(x)entrySheet(x);return;}
  if(el=g('data-inst')){const x=S.inst.find(y=>y.id===el.dataset.inst);if(x)instSheet(x);return;}
  if(el=g('data-scope')){hideDone();scope=el.dataset.scope==='m'?'m':'p';LSS('quantinho_scope',scope);lastNew=null;if(recF==='inst'&&scope==='m'){recF='all';LSS('quantinho_recF',recF);}render();return;}
  if(el=g('data-tab')){goTab(el.dataset.tab,true);return;}
});
/* mudar o dia/valor do DAS já guarda (mesmo sem pagar) */
document.addEventListener('input',e=>{if(!S)return;const mm=e.target.dataset&&e.target.dataset.ms;if(!mm)return;const v=e.target.value.trim(),n=parseNum(v);
  S.meiSales=S.meiSales||{};const o=S.meiSales[msYear]=S.meiSales[msYear]||{};if(!v)delete o[mm];else if(n>=0)o[mm]=n;else return;save();renderMeiYear();});
document.addEventListener('focusout',e=>{const el=e.target;if(el.tagName==='INPUT'&&el.inputMode==='decimal'&&el.value.trim()){const n=parseNum(el.value);if(n>=0)el.value=numIn(n);}}); // 금액 칸은 나가면 52,30 꼴로
document.addEventListener('change',e=>{if(!S)return;if(e.target.id==='f-dassch'){const b=$('#dasCard');b.querySelector('#w-dasdate label').textContent=t(e.target.checked?'schedDate':'dasDate');b.querySelector('#dasSave').textContent=t(e.target.checked?'dasSaveSched':'dasSave');fieldErr(b,'dasdate','');}
  if(e.target.id==='msLim'){const v=parseNum(e.target.value);if(v>0){S.meiLim=v;save();renderMeiYear();}}if(e.target.id==='f-dasdue'){const v=parseInt(e.target.value,10);if(v>=1&&v<=31){S.dasCfg.due=v;save();setTimeout(()=>{const b=$('#dasCard');if(!b.contains(document.activeElement)&&!b.querySelector('.calok.on'))render();},500);}}if(e.target.id==='f-dasamt'){const v=parseNum(e.target.value);if(v>0){S.dasCfg.amt=v;save();}}});
/* ========== cópia de segurança (.json) — linhas "Seus dados" do Mais (kit 1.4 data:{backup,restore,wipe}) ========== */
function backupOut(){
  if(!S)return;leaveDemo();S.lastBackup=Date.now();
  const blob=new Blob([JSON.stringify(Object.assign({app:'quantinho',exported:new Date().toISOString()},S),null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='quantinho-copia-'+TODAY+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  save();render();toast(t(isIOS?'bkIos':'saved'),isIOS); // 아이폰은 한 번 더 눌러야 파일이 남음 [실측 1223]
}
$('#bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!S)return;
  let j;try{j=JSON.parse(await f.text());if(!valid(j))throw 0;}catch(x){toast(t('bkErr'),true);return;}
  if(!(await ask(t('bkAsk',{n:j.entries.length,b:j.bills.length,i:j.inst.length}),t('bkReplace'),true)))return;
  delete j.app;delete j.exported;demo=false;own=null;S=fix(j);S.sample=false;scope='p';view=CUR;hideDone();applyMonthly();commit(t('bkOk'));};
async function wipeAll(){leaveDemo();if(S&&await ask(t('wipeAsk'),t('wipeYes'),true)){
  if(window.DuriupCopia)await DuriupCopia.wipe();try{localStorage.removeItem('quantinho_state:state');}catch(x){} // 폰 안 사본도 같이 지움 [KIL 0102]
  hideDone();S=blank();scope='p';view=CUR;commit(t('wiped'));}}
/* ========== nova versão (service worker) ========== */
// 새 판 알림·업데이트 창은 kit 가 맡는다(init 의 updates + kit/dk-sw.js): [업데이트]를 누를 때만 바뀐다 [KIL 1227]
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
/* sem internet: aviso calmo (cinza) */
function netState(){$('#offline').classList.toggle('on',navigator.onLine===false);}
window.addEventListener('online',netState);window.addEventListener('offline',netState);
/* virou o dia com o app aberto: recarrega para as datas ficarem certas (sw 는 꽂힌 판을 내주므로 새 판이 몰래 들어오지 않음) */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&ym(new Date())+'-'+pad(new Date().getDate())!==TODAY)location.reload();});
/* instalar: tudo no kit 1.4 (faixa #dkInstall no Início + linha "Instalar" no Mais) — o app não escuta beforeinstallprompt */
/* ========== tema: claro / escuro (só dois) [KIL 1213] ========== */
let curTheme=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';
function applyTheme(m){
  curTheme=m==='dark'?'dark':'light';
  document.documentElement.setAttribute('data-theme',curTheme);
  try{localStorage.setItem('quantinho_theme',curTheme);}catch(x){}
  const mt=document.getElementById('metaTheme');if(mt)mt.setAttribute('content',curTheme==='dark'?'#0f1412':'#0f9d58');
  if(window.DuriupKit&&DuriupKit.themeSync)DuriupKit.themeSync();
}
/* ========== como usar (Mais → Ajuda → Como usar, e o (?) do topo): imagem real da tela + texto curto [KIL 1213] ========== */
const HOWTO_T=[
 {t:{pt:'1. Quanto sobra no mês',es:'1. Cuánto sobra en el mes',en:'1. What is left this month',ko:'1. 이번 달 남는 돈',zh:'1. 本月还剩多少'},
  d:{pt:'No Início, o número grande é o que sobra este mês. Embaixo: quanto dá para gastar por dia.',es:'En Inicio, el número grande es lo que sobra este mes. Debajo: cuánto puedes gastar por día.',en:'On Home, the big number is what is left this month. Below: how much you can spend per day.',ko:'첫 화면의 큰 숫자가 이번 달 남는 돈이에요. 그 밑에 하루에 써도 되는 돈이 나와요.',zh:'首页的大数字就是本月剩下的钱。下面是每天可以花多少。'}},
 {t:{pt:'2. Anote do seu jeito',es:'2. Anota a tu manera',en:'2. Type it your way',ko:'2. 편한 말로 적기',zh:'2. 随意记下'},
  d:{pt:'Escreva "mercado 52,30" e toque em Anotar. Com "+" é dinheiro que entrou: "+salário 3200". 📷 lê o código do boleto.',es:'Escribe "súper 52,30" y toca Anotar. Con "+" es dinero que entró: "+sueldo 3200". 📷 lee el código del boleto.',en:'Type "groceries 52,30" and tap Add. "+" means money in: "+salary 3200". 📷 reads the boleto code.',ko:'"마트 52,30" 처럼 적고 적기를 누르세요. "+" 를 붙이면 들어온 돈이에요("+월급 3200"). 📷 는 청구서 코드를 읽어요.',zh:'输入 "超市 52,30"，点 记下。带 "+" 是收入："+工资 3200"。📷 可扫描账单码。'}},
 {t:{pt:'3. Contas fixas do mês',es:'3. Cuentas fijas del mes',en:'3. Fixed bills this month',ko:'3. 이번 달 고정 지출',zh:'3. 本月固定支出'},
  d:{pt:'Toque em "+ Conta fixa" para aluguel, luz, internet. Para pagar, toque em ✎ Editar e escolha "Paguei" ou "Agendei no banco". A paga sai da lista.',es:'Toca "+ Cuenta fija" para alquiler, luz, internet. Para pagar, toca ✎ Editar y elige "Pagué" o "Programé en el banco". La pagada sale de la lista.',en:'Tap "+ Fixed bill" for rent, power, internet. To pay, tap ✎ Edit and choose "Paid" or "Scheduled at the bank". Paid bills leave the list.',ko:'"+ 고정 지출" 로 월세·전기·인터넷을 넣어요. 낼 때는 ✎ 수정을 눌러 "냈어요"나 "은행에 예약했어요"를 고르세요. 낸 것은 목록에서 빠져요.',zh:'点"+ 固定支出"添加房租、电费、网费。付款时点 ✎ 编辑，选"已付"或"已在银行预约"。付过的会从列表移走。'}},
 {t:{pt:'4. Parcelas dos próximos meses',es:'4. Cuotas de los próximos meses',en:'4. Installments ahead',ko:'4. 앞으로 몇 달의 할부',zh:'4. 未来几个月的分期'},
  d:{pt:'Na aba Parcelas você vê quanto já está preso no cartão em cada mês. Toque em "+ Parcela" ou escreva "tv 1800 em 6x" no Início.',es:'En la pestaña Cuotas ves cuánto ya está comprometido cada mes. Toca "+ Cuota" o escribe "tv 1800 en 6x" en Inicio.',en:'The Installments tab shows how much is already locked each month. Tap "+ Installment" or type "tv 1800 in 6x" on Home.',ko:'할부 탭에서 달마다 이미 묶인 돈을 봐요. "+ 할부" 를 누르거나 첫 화면에 "tv 1800 6개월 할부" 처럼 적으세요.',zh:'在 分期 页可以看到每个月已被分期占用多少。点 "+ 分期"，或在首页输入 "电视 1800 分6期"。'}},
 {t:{pt:'5. Tem MEI? Separe o dinheiro',es:'5. ¿Tienes MEI? Separa el dinero',en:'5. Have a MEI? Keep money apart',ko:'5. MEI 라면 돈을 나눠요',zh:'5. 有 MEI？把钱分开'},
  d:{pt:'Na aba MEI, ligue o Modo MEI. No Início aparecem duas abas, 👤 Pessoal e 💼 MEI — cada uma com suas contas. Na aba MEI: DAS do mês (pago ou agendado) e as vendas de cada mês — o app avisa se o ano cabe no limite.',es:'En la pestaña MEI, activa el Modo MEI. En Inicio aparecen dos pestañas, 👤 Personal y 💼 MEI — cada una con sus cuentas. En la pestaña MEI: DAS del mes (pagado o programado) y las ventas de cada mes — la app avisa si el año cabe en el límite.',en:'In the MEI tab, turn on MEI mode. Home then shows two tabs, 👤 Personal and 💼 MEI — each with its own money. In the MEI tab: this month\'s DAS (paid or scheduled) and sales for each month — the app tells you if the year fits the limit.',ko:'MEI 탭에서 MEI 모드를 켜면 첫 화면 위에 👤 개인 · 💼 MEI 탭이 생겨 돈을 따로 봐요. 또 이번 달 DAS(냄·예약)와 달마다 판매액을 적는 칸이 나와요. 올해 한도 안인지 알려 줘요.',zh:'在 MEI 页打开 MEI 模式。首页会出现 👤 个人 和 💼 MEI 两个标签，各算各的钱。MEI 页里：本月 DAS（已付或已预约）和每月销售额——应用会提示全年是否在上限内。'}},
 {t:{pt:'6. Seus dados ficam no celular',es:'6. Tus datos quedan en el celular',en:'6. Your data stays on the phone',ko:'6. 자료는 이 폰에만',zh:'6. 数据只在手机里'},
  d:{pt:'Sem cadastro. Em Mais, toque em "Fazer cópia de segurança" de vez em quando para guardar um arquivo.',es:'Sin registro. En Más, toca "Hacer copia de seguridad" de vez en cuando para guardar un archivo.',en:'No sign-up. In More, tap "Back up" now and then to save a file.',ko:'가입이 없어요. 가끔 더 보기에서 "백업 만들기" 를 눌러 파일로 남겨 두세요.',zh:'无需注册。偶尔在 更多 里点 "备份"，保存一个文件。'}}
];
const HOWTO=HOWTO_T.map((x,k)=>{const im={};['pt','es','en','ko','zh'].forEach(l=>{im[l]='howto/'+l+'-'+(k+1)+'.webp';});return {img:im,t:x.t,d:x.d};});
/* ========== kit Duriup ========== */
const SRC=(window.DuriupKit&&DuriupKit.src&&DuriupKit.src())||((new URLSearchParams(location.search).get('src')||'').toLowerCase())||null; // antes de stats() apagar (앱-원칙 18)
function kitStart(){
  if(!window.DuriupKit)return;
  try{
    DuriupKit.init({app:'quantinho',appName:'Quantinho',lang:()=>lang,
      track:(ev,p)=>{try{window.gtag&&gtag('event',ev,p);}catch(x){}},
      houseUrl:'https://sortemax.duriup.com.br/house-ads.json',
      houseFallback:[{id:'duriup-apps',kind:'site',live:true,name:'Apps Duriup',line:{pt:'Todos os apps grátis da Duriup',es:'Todas las apps gratis de Duriup',en:'All free Duriup apps',ko:'두리업 무료 앱 모음',zh:'Duriup 全部免费应用'},url:'https://duriup.com.br/apps/?utm_source=house',icon:'icons/icon-192.png'}],
      email:'contato@duriup.com.br',fbMount:'#dkFb',storePrefix:'qt_dk_',stats:true,
      installMount:'#dkInstall',icon:'icons/icon-192.png',appStart:'source=pwa',
      copia:{label:(n,l)=>({pt:n+(n===1?' registro':' registros'),es:n+(n===1?' registro':' registros'),en:n+(n===1?' entry':' entries'),ko:'기록 '+n+'개',zh:n+' 条记录'})[l]||String(n)}, // 이전 자료로 되돌리기 창의 셈(지출·고정·할부) [KIL 0102]
      temDados:()=>!!S&&!demo&&!isEmpty(S), /* 삼성 인터넷 등에서 적어 둔 것은 크롬으로 안 따라감을 알림 [KIL 1231] */
      tabs:'#tabs', /* 아래 탭·홍보 띠·‹ › 자리와 크기는 kit 가 정함 [KIL 1227] */
      updates:{notes:'novidades.json',busy:()=>!!document.querySelector('#sheet.on')},
      nav:{home:'home',direct:true,
        tab:curTab,overlays:[{sel:'#sheet',openClass:'on'}],showTab:id=>goTab(id,false)}});
    DuriupKit.mountMais({mount:'#dkMais',
      shareUrl:'https://quantinho.duriup.com.br/',shareQr:'icons/qr-quantinho.svg',
      shareText:l=>((T[l]&&T[l].shareText)||T.pt.shareText)+'\nhttps://quantinho.duriup.com.br/?src=wa',
      shareTitle:'Quantinho',
      // 다른 앱과 같은 두 줄 [기획부 1223]. 소개 페이지 duriup.com.br/apps/quantinho/ 가 생기면 주소만 바꾼다(지금은 404 라 앱 모음으로)
      aboutUrl:'https://duriup.com.br/apps/?src=quantinho-mais',
      notifyUrl:'https://formspree.io/f/xnjrkrkp',notifyKey:'qt_notify', // SorteMax 와 같은 Duriup 폼 — 메일 제목에 앱 이름이 붙음
      // kit 1.4.9: 언어 창·테마 스위치·사용법 화면은 kit 가 그림 — 앱은 바꾸는 함수와 사용법 내용만 [KIL 1213]
      lang:{set:setLang},
      theme:{get:()=>curTheme,set:applyTheme},
      howto:{steps:HOWTO},
      data:{backup:backupOut,restore:()=>$('#bkFile').click(),wipe:wipeAll},
      privacyUrl:'privacidade/',hideOnMais:'.foot',version:VERSION,toast:(m,long)=>toast(m,long)});
    DuriupKit.mountHead({mount:'#dkHead'}); // 머리줄 (?) = 사용법 · 테마 · 언어 [KIL 1213]
  }catch(err){console.warn('kit',err);}
}
/* ========== começar ========== */
i18nStatic();netState();
// entrada pelo caminho certo: ?src=...parcelas / #parcelas → Parcelas, mei → MEI; sem nada → Início
(function(){const q=(SRC||location.hash.slice(1)||'').toLowerCase();if(/parcel|calc/.test(q))curTab='inst';else if(/mei/.test(q))curTab='mei';})();
goTab(curTab,false);
kitStart();
// 아이폰 홈 화면 앱(사파리와 기록이 따로): ① 옮기는 법 한 줄 ② 새로 열린 뒤 붙박이 머리줄이 안 그려져 빈 채 남음 → 2px 밀었다 되돌림 [아이폰 6s·iOS 15.8 실측 1223]
if(isIOS&&navigator.standalone){$('#demoIos').hidden=false;
const redo=()=>{const a=document.activeElement;if(scrollY>4||(a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName)))return;scrollTo(0,2);setTimeout(()=>{if(scrollY<=4)scrollTo(0,0);},60);};
  [400,1500,3000].forEach(ms=>setTimeout(redo,ms));}
try{$('#q').value=localStorage.getItem(DRAFT)||'';}catch(x){}
// 처음 온 사람은 빈 상태(적기 전에는 저장도 안 함) [KIL 1225]
DB.get('state').then(j=>{S=valid(j)?fix(j):blank();if(untouchedSample(S)){S=blank();save();}else if(S.sample&&isEmpty(S))S.sample=false;if(applyMonthly())save();render();}).catch(()=>{S=blank();render();});
