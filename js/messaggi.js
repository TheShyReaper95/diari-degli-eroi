// Quello che il Master manda sul telefono: messaggi segreti, documenti trovati, riepiloghi e votazioni. E i tiri che partono da qui.
// I testi restano su questo dispositivo, fuori dalla scheda condivisa: la scheda la legge tutto il gruppo, questi no.
import{Posta,nuovaChiave,nuovoId,impronta,quando,chiudi,apri,doveGiu,doveSu,cifrabile,PUB,IDP}from'./posta.js';
const KEY='diari.posta',TIENI=60;
const testo=(v,n)=>typeof v==='string'?v.slice(0,n):'';
export default function(k){const{e,I,ic,lista,trova,dentro,collegata,pagina,toast,open,close,paint,mostra}=k;
let P={},posta=null,gruppo='',cifre='';
const carica=()=>{try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');P=x&&typeof x==='object'?x:{}}catch{P={}}P.gruppi??={}};
const salva=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch{}};
carica();addEventListener('storage',x=>{if(x.key===KEY){carica();mostra()}});
const Q=()=>P.gruppi[gruppo]??={tav:'',msg:{},coda:[]};
const dispositivo=()=>/iPad|Tablet/i.test(navigator.userAgent)?'Tablet':/Mobi|Android|iPhone/i.test(navigator.userAgent)?'Telefono':'PC';
const mie=()=>lista().filter(c=>c.ed==='sirene'&&dentro(c.id));

function accendi(g){posta?.chiudi();posta=null;gruppo=g?.code||'';if(!g||!cifrabile())return;posta=new Posta({db:g.db,code:g.code,cambia:()=>giro()});posta.apri()}
// Un giro alla volta: chiavi, messaggi arrivati, risposte da mandare.
let corre=false,ancora=false;
async function giro(){if(corre){ancora=true;return}corre=true;try{do{ancora=false;await unGiro()}while(ancora)}catch(x){console.error('Posta',x)}finally{corre=false}}
async function unGiro(){const p=posta,cod=gruppo;if(!p?.pronta)return;
  if(!P.io){const io=await nuovaChiave();carica();P.io??={id:nuovoId(),...io};salva()}
  cifre||=await impronta(P.io.k);if(p!==posta)return;const q=Q(),io=P.io,tav=p.leggi('tavolo','k');
  if(PUB.test(tav)){if(!q.tav){q.tav=tav;salva()}const nuova=tav===q.tav?'':tav;if((q.nuova||'')!==nuova){q.nuova=nuova;salva();mostra()}}
  const nuovi=[];
  for(const c of mie()){const id=c.id;if(!IDP.test(id))continue;
    if(p.leggi('chiavi',id,io.id,'k')!==io.k)await p.metti(['chiavi',id,io.id],{k:io.k,n:dispositivo()});
    const box=q.msg[id]??={},giu=p.leggi('giu',id)||{};
    for(const m of Object.keys(giu).sort()){const r=giu[m]?.r,b=giu[m]?.per?.[io.id],ho=box[m];if(!IDP.test(m)||!b||!Number.isInteger(r)||ho?.r>=r)continue;
      const o=q.tav&&valido(await apri(io,q.tav,b,doveGiu(id,m,r,io.id)));if(p!==posta)return;if(!o)continue;
      box[m]={...o,r,...(ho?.mio!==undefined&&{mio:ho.mio}),...(ho?.letto&&!(o.k==='voto'&&o.fine)&&{letto:1})};if(!ho||!box[m].letto)nuovi.push([id,m]);
      if(o.k==='recap')pagina(id,{id:'r'+m,t:quando(m)||Date.now(),title:o.n,x:o.x})}
    const tutti=Object.keys(box).sort();for(const m of tutti.slice(0,-TIENI))delete box[m]}
  if(nuovi.length){salva();avviso(nuovi);mostra()}
  if(q.tav&&!q.nuova)for(const x of[...q.coda]){if(await p.metti(['su',x.s,x.id],{d:io.id,...await chiudi(io,q.tav,x.o,doveSu(x.s,x.id,io.id))})){const z=P.gruppi[cod].coda;const i=z.findIndex(y=>y.id===x.id);if(i>=0)z.splice(i,1);salva()}else break}}
function valido(o){if(!o)return null;const q=testo(o.q,60);
  if(o.k==='msg')return{k:'msg',x:testo(o.x,3000),q};
  if(o.k==='doc')return{k:'doc',n:testo(o.n,120)||'Un foglio',x:testo(o.x,4000),d:['diario','biglietto','radio'].includes(o.d)?o.d:'biglietto',da:testo(o.da,60),q};
  if(o.k==='recap')return{k:'recap',n:testo(o.n,120)||'La sessione',x:testo(o.x,8000),p:testo(o.p,1000),q};
  if(o.k==='voto'&&Array.isArray(o.o)&&o.o.length>1&&o.o.length<13)return{k:'voto',n:testo(o.n,200),o:o.o.map(x=>testo(x,160)),fine:!!o.fine,c:Array.isArray(o.c)?o.c.map(x=>+x||0):[],q};
  return null}
const nome=id=>trova(id)?.name||'il tuo personaggio';
function avviso(l){const[id,m]=l.at(-1),o=Q().msg[id][m],chi=e(nome(id));navigator.vibrate?.([120,70,120]);
  toast('',null,`<span class="g">${l.length>1?`${l.length} cose nuove dal Master`:{msg:`Un messaggio segreto per ${chi}`,doc:`${chi} ha in mano qualcosa da leggere`,recap:'Il riepilogo della sessione è nel diario',voto:o.fine?'La votazione è chiusa':'Il Master vi chiede di votare'}[o.k]}.</span><button data-a="m_apri" data-v="${id}" data-i="${m}">Leggi</button>`)}
function manda(s,o){Q().coda.push({s,id:nuovoId(),o});salva();giro()}

const box=id=>Object.entries(gruppo?Q().msg[id]||{}:{}).sort((a,b)=>a[0]<b[0]?1:-1);
const daLeggere=id=>box(id).filter(([,o])=>!o.letto||o.k==='voto'&&!o.fine&&o.mio===undefined);
const TIPO={msg:'Messaggio segreto',doc:'Documento',recap:'Riepilogo',voto:'Votazione'},CARTA={diario:'Diario',biglietto:'Biglietto',radio:'Messaggio radio'};
const titolo=o=>o.k==='msg'?'Messaggio segreto':o.n;
function dlgLeggi(id,m){return()=>{const o=Q().msg[id]?.[m];if(!o)return['Messaggio','<p>Questo messaggio non c’è più.</p>'];const fuori=!posta?.pronta?'<p class="mute small">Sei senza rete: la risposta parte appena torni in linea.</p>':'';
  if(o.k==='voto'){const tot=o.c.reduce((a,b)=>a+b,0),max=Math.max(...o.c,0);return[o.fine?'Votazione chiusa':'Il gruppo decide',`<div class="stk" style="gap:9px"><h3>${e(o.n)}</h3>${o.o.map((x,i)=>o.fine?`<div class="li"><div class="g"><b>${e(x)}</b><small>${o.c[i]||0} ${o.c[i]===1?'voto':'voti'}${max&&o.c[i]===max?' · la più votata':''}</small></div></div>`:`<button class="b ${o.mio===i?'p':''}" style="min-height:52px;padding:8px 14px;text-align:left;justify-content:flex-start" data-a="m_vota" data-v="${id}|${m}" data-i="${i}" aria-pressed="${o.mio===i}">${e(x)}</button>`).join('')}<p class="mute small">${o.fine?`Hanno votato in ${tot}. Alla prossima sessione si riparte da qui.`:o.mio===undefined?'Tocca la tua scelta. Puoi cambiarla finché il Master non chiude.':'Voto segnato. Puoi cambiarlo finché il Master non chiude.'}</p>${o.fine?'':fuori}</div>`]}
  return[e(titolo(o)),`<div class="stk" style="gap:12px">${o.k==='doc'?`<div class="carta ${o.d}"><small>${CARTA[o.d]}</small><p>${e(o.x)}</p></div>${o.da?`<p class="mute">Te lo mostra ${e(o.da)}.</p>`:`<p class="mute small">${o.mostrato?'L’hai mostrato al gruppo.':'Per ora lo hai letto solo tu. Dirlo agli altri è una tua scelta.'}</p>${o.mostrato?'':`<button class="b" data-a="m_mostra" data-v="${id}" data-i="${m}">Mostralo al gruppo</button>${fuori}`}`}`:`<p style="white-space:pre-line;${o.k==='msg'?'font-size:21px;line-height:1.4':''}">${e(o.x)}</p>${o.k==='msg'?`<p class="mute small">Lo sai solo ${e(nome(id))}.</p>`:`${o.p?`<div class="note"><b>Come stai, e lo leggi solo tu</b><p style="white-space:pre-line">${e(o.p)}</p></div>`:''}<p class="mute small">Il riepilogo è anche fra le pagine del diario.</p>`}`}<button class="b p" data-a="close">Chiudi</button></div>`]}}
const A={
  m_apri(id,m){id||=mie().find(c=>daLeggere(c.id).length)?.id;if(!id)return;m||=daLeggere(id).at(-1)?.[0]||box(id)[0]?.[0];const o=Q().msg[id]?.[m];if(!o)return;
    if(!o.letto){o.letto=1;salva();if(o.k!=='recap')manda(id,{k:'letto',m})}open(dlgLeggi(id,m))},
  m_vota(v,i){const[id,m]=v.split('|'),o=Q().msg[id]?.[m];if(!o||o.fine)return;o.mio=+i;salva();manda(id,{k:'voto',m,o:+i});paint()},
  m_mostra(id,m){const o=Q().msg[id]?.[m];if(!o)return;o.mostrato=1;salva();manda(id,{k:'mostra',m});paint();toast(`«${o.n}»: ora lo vedono tutti.`)},
  m_tiri(){const q=Q();q.zitto=!q.zitto;salva();paint()},
  m_chiave(){const q=Q();if(q.nuova){q.tav=q.nuova;q.nuova='';salva();paint();giro()}}};
return{A,accendi,cambiato:()=>giro(),riprova:()=>posta?.riprova(),
  via(id){for(const x of['chiavi','giu','su'])posta?.togli([x,id])},
  // un tiro interessa adesso o mai più: senza rete non si mette in coda
  tiro(id,o){const q=gruppo&&Q();if(!q||!posta?.pronta||!q.tav||q.nuova||q.zitto||!P.io||!collegata(id))return false;const p=posta,s=nuovoId();
    chiudi(P.io,q.tav,{k:'tiro',...o},doveSu(id,s,P.io.id)).then(b=>p.metti(['su',id,s],{d:P.io.id,...b}));return true},
  striscia(id){const n=(id?[id]:mie().map(c=>c.id)).reduce((a,x)=>a+daLeggere(x).length,0);if(!n)return'';
    return`<button class="note row posta" data-a="m_apri" ${id?`data-v="${id}"`:''}><span class="g"><b>${n===1?'C’è una cosa per te dal Master':`Ci sono ${n} cose per te dal Master`}</b><br><span class="small">Leggila senza farti vedere.</span></span><b>Apri</b></button>`},
  elenco(id){const l=box(id);if(!l.length)return'';return`<section><h2>Dal Master</h2>${l.map(([m,o])=>`<button class="li" data-a="m_apri" data-v="${id}" data-i="${m}"><span class="g"><b>${e(titolo(o))}</b><small>${[o.k==='doc'?CARTA[o.d]:o.k==='msg'?'':TIPO[o.k],o.q&&e(o.q),!o.letto?'da leggere':o.k==='voto'?o.fine?'chiusa':o.mio===undefined?'da votare':'hai votato':''].filter(Boolean).join(' · ')}</small></span></button>`).join('')}<p class="mute small" style="margin-top:6px">Restano su questo dispositivo: gli altri giocatori non li leggono.</p></section>`},
  impostazioni(){if(!posta)return'';const q=Q();return`${q.nuova?'<div class="warn"><p><b>Il tavolo del Master ha una chiave nuova.</b> Capita se il Master ha cambiato PC. Chiedigli conferma a voce prima di accettarla.</p><button class="b s" style="margin-top:8px" data-a="m_chiave">Me l’ha confermato</button></div>':''}
  <section><h2>Messaggi e tiri</h2><label class="ck"><input type="checkbox" data-a="m_tiri" ${q.zitto?'':'checked'}>Il Master vede i tiri che faccio da qui</label>${cifre?`<p class="mute small">Codice di questo dispositivo: <b class="num">${cifre}</b>. Il Master può chiedertelo prima di mandarti cose segrete.</p>`:''}</section>`}}}
