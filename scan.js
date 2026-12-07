/* Quantinho — ler conta: boleto (código de barras / linha digitável), conta de consumo (convênio) e QR Pix.
 * Tudo é decifrado aqui no aparelho, sem servidor. A câmera só lê; nenhuma imagem é guardada ou enviada.
 * QScan.decode(texto) → {kind,amt,due,name,cat,seg,bank} | {bad:true} (números não fecham) | null (não é conta). */
"use strict";
const QScan=(()=>{
  const digits=s=>String(s).replace(/[\s.\-]/g,'');
  /* dígitos verificadores (FEBRABAN) */
  function mod10(s){let sum=0,w=2;for(let i=s.length-1;i>=0;i--){let p=(+s[i])*w;if(p>9)p=Math.floor(p/10)+p%10;sum+=p;w=w===2?1:2;}return (10-sum%10)%10;}
  function mod11Boleto(s){let sum=0,w=2;for(let i=s.length-1;i>=0;i--){sum+=(+s[i])*w;w=w===9?2:w+1;}const d=11-sum%11;return (d===0||d===10||d===11)?1:d;}
  function mod11Conv(s){let sum=0,w=2;for(let i=s.length-1;i>=0;i--){sum+=(+s[i])*w;w=w===9?2:w+1;}const r=sum%11;return (r===0||r===1)?0:r===10?1:11-r;}
  const BANKS={'001':'Banco do Brasil','033':'Santander','104':'Caixa','237':'Bradesco','341':'Itaú','260':'Nubank','077':'Inter','336':'C6 Bank','756':'Sicoob','748':'Sicredi','422':'Safra','212':'Banco Original','290':'PagBank','323':'Mercado Pago','380':'PicPay','041':'Banrisul','070':'BRB','004':'Banco do Nordeste','021':'Banestes','136':'Unicred','085':'Ailos','655':'Votorantim','208':'BTG Pactual','746':'Modal','389':'Mercantil','399':'HSBC','745':'Citibank'};
  /* segmento da conta de consumo → nome e categoria */
  const SEG={'1':['segCity','imposto'],'2':['segWater','casa'],'3':['segPower','casa'],'4':['segTel','casa'],'5':['segGov','imposto'],'6':['segCarne','outros'],'7':['segFine','transporte'],'9':['segOther','outros']};
  const DAY=864e5;
  const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  /* fator de vencimento: base 07/10/1997; a partir de 22/02/2025 o fator voltou a 1000. Fica a data mais perto de hoje. */
  function fatorDate(f,now){
    if(!f)return null;
    const a=new Date(1997,9,7+f),b=new Date(2025,1,22+(f-1000));
    const n=(now||new Date()).getTime();
    const d=(f>=1000&&Math.abs(b-n)<Math.abs(a-n))?b:a;
    return iso(d);
  }
  function boleto(bc,now){ // 44 dígitos, banco
    if(mod11Boleto(bc.slice(0,4)+bc.slice(5))!==+bc[4])return {bad:true};
    const v=+bc.slice(9,19)/100,bank=bc.slice(0,3);
    return {kind:'boleto',amt:v>0?v:null,due:fatorDate(+bc.slice(5,9),now),bank:BANKS[bank]||'',name:'',cat:'outros'};
  }
  function linhaBoleto(l,now){ // 47 dígitos
    if(mod10(l.slice(0,9))!==+l[9]||mod10(l.slice(10,20))!==+l[20]||mod10(l.slice(21,31))!==+l[31])return {bad:true};
    return boleto(l.slice(0,4)+l[32]+l.slice(33,47)+l.slice(4,9)+l.slice(10,20)+l.slice(21,31),now);
  }
  function conv(bc,now){ // 44 dígitos começando com 8
    const id=bc[2];if(!'6789'.includes(id))return {bad:true};
    const m=(id==='6'||id==='7')?mod10:mod11Conv;
    if(m(bc.slice(0,3)+bc.slice(4))!==+bc[3])return {bad:true};
    const seg=bc[1],v=+bc.slice(4,15)/100;
    const amt=(id==='6'||id==='8')&&v>0?v:null;
    // alguns emissores põem o vencimento AAAAMMDD no começo do campo livre: só aceita se for data próxima
    const free=seg==='6'?bc.slice(23):bc.slice(19);let due=null;
    const y=+free.slice(0,4),mo=+free.slice(4,6),da=+free.slice(6,8);
    if(y>2000&&mo>=1&&mo<=12&&da>=1&&da<=31){const d=new Date(y,mo-1,da);if(d.getMonth()===mo-1){const diff=(d-(now||new Date()))/DAY;if(diff>-45&&diff<120)due=iso(d);}}
    const s=SEG[seg]||SEG['9'];
    return {kind:'conv',amt,due,seg:s[0],name:'',cat:s[1]};
  }
  function linhaConv(l,now){ // 48 dígitos: 4 blocos de 11 + DV
    const id=l[2],m=(id==='6'||id==='7')?mod10:mod11Conv;let bc='';
    for(let i=0;i<4;i++){const b=l.slice(i*12,i*12+11);if(m(b)!==+l[i*12+11])return {bad:true};bc+=b;}
    return conv(bc,now);
  }
  /* Pix (BR Code / EMV) */
  function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF;}return c.toString(16).toUpperCase().padStart(4,'0');}
  function tlv(s){const o={};let i=0;while(i+4<=s.length){const id=s.slice(i,i+2),n=+s.slice(i+2,i+4);if(!(n>=0)||i+4+n>s.length)return null;o[id]=s.slice(i+4,i+4+n);i+=4+n;}return i===s.length?o:null;}
  const title=s=>s.toLowerCase().replace(/(^|[\s\/.-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()).trim();
  function pix(s){
    const k=s.lastIndexOf('6304');if(k<0||k+8!==s.length)return {bad:true};
    if(crc16(s.slice(0,k+4))!==s.slice(k+4).toUpperCase())return {bad:true};
    const t=tlv(s);if(!t)return {bad:true};
    let ok=false;for(let id=26;id<=51;id++){const sub=t[String(id)];if(sub){const st=tlv(sub);if(st&&/^br\.gov\.bcb\.pix$/i.test(st['00']||''))ok=true;}}
    if(!ok)return null;
    const v=parseFloat(t['54']||'');
    return {kind:'pix',amt:v>0?v:null,due:null,name:t['59']?title(t['59']):'',cat:'outros'};
  }
  function decode(raw,now){
    const s=String(raw||'').trim();if(!s)return null;
    if(/^000201/.test(s))return pix(s);
    const d=digits(s);if(!/^\d+$/.test(d))return null;
    if(d.length===44)return d[0]==='8'?conv(d,now):boleto(d,now);
    if(d.length===47&&d[0]!=='8')return linhaBoleto(d,now);
    if(d.length===48&&d[0]==='8')return linhaConv(d,now);
    return null;
  }
  /* parece um código de conta? (para não confundir com "mercado 52,30") */
  const looksLike=raw=>{const s=String(raw||'').trim();if(/^000201/.test(s))return s.length>30;const d=digits(s);return /^\d+$/.test(d)&&(d.length===44||d.length===47||d.length===48);};

  /* ---------- câmera ---------- */
  let detP=null;
  function loadScript(src){return new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=no;document.head.appendChild(e);});}
  // Android Chrome já sabe ler (BarcodeDetector). iPhone/PC: leitor ZXing (wasm), baixado só na primeira vez que a câmera abre.
  function detector(){
    if(detP)return detP;
    detP=(async()=>{
      const want=['itf','qr_code'];
      if('BarcodeDetector' in window){try{const f=await BarcodeDetector.getSupportedFormats();if(want.every(x=>f.includes(x)))return new BarcodeDetector({formats:want});}catch(x){}}
      await loadScript('vendor/barcode-detector-3.2.5.js');
      const A=window.BarcodeDetectionAPI;
      A.prepareZXingModule({overrides:{locateFile:(p,pre)=>p.endsWith('.wasm')?new URL('vendor/zxing_reader-3.1.8.wasm',location.href).href:pre+p},fireImmediately:true});
      return new A.BarcodeDetector({formats:want});
    })();
    detP.catch(()=>{detP=null;});
    return detP;
  }
  let stream=null,run=0;
  function stop(){run++;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}}
  /* abre a câmera no <video>; chama onCode(texto) a cada código lido */
  async function start(video,onCode){
    stop();const my=run;
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('nocam');
    const st=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    if(my!==run){st.getTracks().forEach(t=>t.stop());return;}
    stream=st;
    try{const tr=st.getVideoTracks()[0];tr.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{});}catch(x){}
    video.srcObject=st;video.setAttribute('playsinline','');video.muted=true;await video.play().catch(()=>{});
    const det=await detector();
    const tick=async()=>{
      if(my!==run)return;
      if(video.readyState>=2){try{const r=await det.detect(video);if(my!==run)return;for(const b of r){if(b.rawValue&&onCode(b.rawValue)===true){stop();return;}}}catch(x){}}
      setTimeout(tick,180);
    };
    tick();
  }
  /* foto (arquivo) → lista de textos lidos */
  async function fromFile(file){
    const det=await detector();
    let img=await createImageBitmap(file);
    const mx=2400,sc=Math.min(1,mx/Math.max(img.width,img.height));
    if(sc<1){const c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);img=c;}
    const r=await det.detect(img);return r.map(b=>b.rawValue).filter(Boolean);
  }
  return {decode,looksLike,start,stop,fromFile,detector,_t:{mod10,mod11Boleto,mod11Conv,crc16,fatorDate}};
})();
if(typeof module!=='undefined')module.exports=QScan;
