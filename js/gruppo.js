// Il gruppo di «Dopo le Sirene»: ogni scheda condivisa sta in una stanza sua (stanze.js), che aprono solo i dispositivi di chi la gioca e il Master.
// Un dispositivo che non ha la chiave della stanza la chiede al tavolo: subito se il Master lo conosce già, altrimenti con il suo ok.
import{Rete,smonta,monta,leggi,leggiLink,scriviLink,ID}from'./rete.js';
import{blank,repair,derive}from'./rules.js';
import{fasce,FER,UN}from'./superstite.js';
import Messaggi from'./messaggi.js';
import{Stanze,SEGRETO,bussa,risposta}from'./stanze.js';
import{nuovoId,PUB}from'./posta.js';
const KEY='diari.gruppo',TESTI=new Set(['n','x','note','title','name','player','species','background','align','prof','lang','conc','traits','ideals','bonds','flaws','look','story','allies','notes','eta','job','obj','perso','d','t','pr','hit','dmg','pic']);
export default function(k){const{e,I,ic,DBS,lista,trova,salvaLista,aggiungi,render,paint,toast,untoast,open,close,prova,riga,aperto}=k;
let g=null,rete=null,link=null,hub=null,tR=0,aspetta='',prove=0;
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&leggiLink(scriviLink('',x))){g={db:x.db,code:x.code,base:x.base||{},stanze:{},attesa:x.attesa||{},chiede:x.chiede||null};
  for(const id in x.stanze||{})if(SEGRETO.test(x.stanze[id]))g.stanze[id]=x.stanze[id];
  // schede condivise quando il gruppo era aperto a tutti: la chiave della stanza si chiede al tavolo, le modifiche fatte intanto restano
  for(const id in g.base)if(!g.stanze[id]){g.attesa[id]=g.base[id];delete g.base[id]}}}catch{}
// Le chiavi delle stanze restano anche a chi lascia il gruppo: rientrando ritrova la sua scheda al suo posto.
const tieni=()=>{try{const t=JSON.parse(localStorage.getItem(KEY+'.stanze')||'{}');if(g)t[g.code]=g.stanze;localStorage.setItem(KEY+'.stanze',JSON.stringify(t));return t}catch{return{}}};
const scrivi=()=>{try{g?localStorage.setItem(KEY,JSON.stringify(g)):localStorage.removeItem(KEY)}catch{}};
const campi=c=>{const D=derive(c,DBS().sirene);return{...smonta(c),calc:JSON.stringify({hpMax:D.hpMax,ac:D.ac})}};

// Quello che arriva dalla rete può averlo scritto chiunque abbia il link: tipi giusti, niente codice nei campi che non sono testo.
const innocuo=(v,nome)=>typeof v==='string'?TESTI.has(nome)||!/[<>"'&]/.test(v):v&&typeof v==='object'?Object.entries(v).every(([n,x])=>innocuo(x,Array.isArray(v)?nome:n)):true;
const tipo=v=>Array.isArray(v)?'elenco':v===null?'niente':typeof v;
const MOD=blank('sirene');
function sani(c,f){const o={};
  for(const n in f){const v=leggi(f[n]),[a,b]=n.split('-');const m=b?MOD[a]?.[b]:MOD[a];if(v===undefined||m===undefined||!innocuo(v,b||a))continue;
    const tv=tipo(v),tm=tipo(m);if(!(tv===tm||tm==='niente'&&['number','string'].includes(tv)||tm==='string'&&tv==='number'||tm==='number'&&tv==='string'&&/^\d*$/.test(v)))continue;
    if(n==='pic'&&v&&!/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(v))continue;if(n==='ed'&&v!=='sirene')continue;
    if(tv==='elenco'){if(n==='sir-car'?!v.every(x=>UN[x]):['conds','saves','sir-sk'].includes(n)?!v.every(x=>typeof x==='string'):!v.every(x=>x&&ID.test(x.id)))continue;
      if(n==='sir-fer'&&!v.every(x=>FER[x.k])||n==='classes'&&!v.length)continue}
    o[n]=f[n]}
  const z=repair(monta(JSON.parse(JSON.stringify(c)),o));z.id=c.id;prova(z);return z}

function accendi(){clearTimeout(tR);hub?.chiudi();rete?.chiudi();rete=hub=null;M.accendi(null);if(!g)return;aspetta='';prove=0;entraNelGruppo()}
const chiama=(p,o)=>fetch(`${g.db}/gruppi/${g.code}/${p}.json`,o);
const poi=(s,ms)=>{if(aspetta!==s){aspetta=s;mostra()}clearTimeout(tR);tR=setTimeout(entraNelGruppo,ms)};
// Prima la chiave del tavolo: la scrive il Master quando l'archivio è chiuso. Poi le stanze, poi quello che c'è da chiedere.
async function entraNelGruppo(){clearTimeout(tR);const mio=g;if(!g)return;const passo=Math.min(60000,4000*2**Math.min(4,prove++));let t;
  try{const r=await chiama('tavolo');if(mio!==g)return;if(r.status===401||r.status===403)return poi('negato',passo);if(!r.ok)throw 0;t=await r.json();
    // il Master non ha ancora aperto il tavolo: si comincia lo stesso, ma solo se l'archivio è già chiuso (la chiave del Master non si legge)
    if(!PUB.test(t?.k||'')){t=null;if(!hub&&![401,403].includes((await chiama('capo')).status)){if(mio===g)poi('tavolo',passo);return}}}catch{if(mio===g)poi('rete',passo);return}
  if(mio!==g)return;
  if(!hub){hub=new Stanze({db:g.db,code:g.code,mappa:g.stanze,salva:scrivi,tavola:t,
      spostata(id){if(g.base[id]){g.attesa[id]=g.base[id];rete.scollega(id)}delete rete.la[id];scrivi();mostra();prove=0;entraNelGruppo()}});aspetta='';
    rete=new Rete({...hub.opz(),db:g.db,code:g.code,base:g.base,prendi:id=>{const c=trova(id);return c?campi(c):null},
      metti(id,f){const c=trova(id);if(!c)return;const prima=c.sir?.fas||0;try{Object.assign(c,sani(c,f));if('sir-fas'in f&&rete.la[id]?.orologio==='1')fasce(c,prima)}catch(x){console.error('Scheda ricevuta non valida',x);return}salvaLista();mostra()},
      via(id){const c=trova(id);if(c)toast(`${c.name||'La scheda'} non è più nel gruppo. Il diario resta qui.`)},
      cambia:mostra,salva:scrivi});rete.apri();M.accendi(g,hub.opz());hub.apri();mostra()}
  if(!t){clearTimeout(tR);tR=setTimeout(entraNelGruppo,5000);return}
  hub.chiave(t);const tav=M.tavolo(t.k);if(!tav)return mostra();
  for(const id in g.attesa)if(!trova(id))delete g.attesa[id];
  let manca=false;for(const id of Object.keys(g.attesa))if(!await chiedi(tav,id))manca=true;
  if(mio===g&&g.chiede&&!await chiedi(tav,''))manca=true;
  if(mio===g&&manca)tR=setTimeout(entraNelGruppo,prove<20?3000:20000)}
// Chiede al tavolo una scheda (o quella che dirà il Master). true = non c'è più niente da aspettare
async function chiedi(tav,id){const mio=g,io=await M.io(),q=id?(g.chieste??={}):g,k=id||'chiede';if(!q)return true;
  try{let a=typeof q[k]==='string'?q[k]:'';
    if(a){const r=await chiama('arrivi/'+a);if(!r.ok)return false;const x=await r.json();if(mio!==g)return true;
      if(x&&!x.r)return false;
      const o=x&&await risposta(io,tav,a,x.r);if(x)await chiama('arrivi/'+a,{method:'DELETE'});if(mio!==g)return true;
      if(o){delete q[k];await esito(id,o);scrivi();mostra();return true}}
    a=nuovoId();const r=await chiama('arrivi/'+a,{method:'PUT',body:JSON.stringify(await bussa(io,tav,a,{...(id&&{id}),n:M.dispositivo()}))});if(r.ok&&mio===g){q[k]=a;scrivi();mostra()}return false}catch{return false}}
async function esito(id,o){
  if(SEGRETO.test(o.s||'')&&ID.test(o.id||'')&&(!id||o.id===id)){const la=await hub.entra(o.id,o.s);if(!la)throw 0;const c=trova(o.id);
    // riprende da quello che si era visto l'ultima volta, così le modifiche fatte intanto si uniscono; su un dispositivo nuovo vale l'archivio
    if(c)g.base[o.id]=g.attesa[o.id]||campi(c);else{const n=blank('sirene');n.id=o.id;aggiungi(sani(n,la));g.base[o.id]={...la}}
    delete g.attesa[o.id];scrivi();rete.la[o.id]??=la;rete.riallinea(o.id);rete.tocca();M.cambiato();if(!id)toast(`${nome(la)} è anche su questo dispositivo.`)}
  else if(o.nuova&&id&&trova(id)){await rete.pubblica(id,campi(trova(id)));delete g.attesa[id];M.cambiato()}
  else if(id){delete g.attesa[id];toast('Il Master non ha riconosciuto questo dispositivo. La scheda resta qui, non condivisa.')}
  else toast('Il Master ha detto di no a questo dispositivo.')}
// Ridisegna senza togliere il cursore a chi sta scrivendo, né il pulsante da sotto il dito.
let tD,dito=0;addEventListener('pointerdown',()=>{dito=Date.now()},true);function mostra(){clearTimeout(tD);tD=setTimeout(()=>{const a=document.activeElement;if(Date.now()-dito<350){tD=setTimeout(mostra,200);return}if(/^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName)&&a.type!=='checkbox'){tD=setTimeout(mostra,900);return}
  if(aperto()===dlgGruppo)paint();else if(!aperto())render()},60)}
const riprova=()=>{if(!g)return;prove=0;hub?.riprova();rete?.riprova();M.riprova();if(!hub||g.chiede||Object.keys(g.attesa).length)entraNelGruppo()};
addEventListener('online',riprova);document.addEventListener('visibilitychange',()=>{if(!document.hidden)riprova();else rete?.manda()});

const inAttesa=()=>Object.keys(g?.attesa||{}).length;
const stato=()=>!g?'':!rete?{rete:'Senza rete. Le modifiche restano qui e partono appena torni in linea.',tavolo:'Aspetto il Master: ci si collega appena apre il suo tavolo.',negato:'Il gruppo non risponde a questo link. Chiedi al Master quello nuovo.'}[aspetta]||'Mi collego…':rete.stato==='collegato'&&inAttesa()?'Aspetto il tavolo del Master per ricollegare la tua scheda. Quello che scrivi resta qui.':{collegato:rete.sospese()?'Sto mandando le modifiche…':'Collegato, tutto aggiornato.',attesa:'Mi collego…',offline:'Senza rete. Le modifiche restano qui e partono appena torni in linea.',negato:'Il gruppo non risponde più a questo link. Chiedi al Master quello nuovo.'}[rete.stato];
// Entrare nel gruppo non basta: finché non si condivide una scheda, il Master non vede nessuno. Va detto dove si guarda.
const fuori=()=>g&&!lista().some(c=>dentro(c.id));
const nome=o=>leggi(o?.name)||'Senza nome',dentro=id=>!!(g?.base[id]||g?.attesa[id]),alTavolo=id=>dentro(id)&&rete?.la[id]?.tavolo==='1',
  // il tavolo nuovo segna lui la fascia (campo sir-fas): qui non si passa più a mano
  orologio=id=>alTavolo(id)&&rete.la[id].orologio==='1';
// una pagina di diario scritta dal Master; arriva una volta sola anche se la scheda è su più dispositivi
function pagina(id,p){const c=trova(id);if(!c||c.log.some(l=>l.id===p.id))return;c.log.push(p);salvaLista();rete?.tocca()}
const M=Messaggi({e,I,ic,lista,trova,dentro,collegata:alTavolo,pagina,toast,untoast,open,close,paint,mostra,riprovaGruppo:()=>riprova()});
function dlgGruppo(){
  if(!g)return['Gruppo','<p>Non sei in un gruppo. Apri il link che ti manda il Master.</p>'];
  const mie=lista().filter(c=>c.ed==='sirene'),pronta=!!rete?.pronta;
  return['Il gruppo',`<div class="stk"><div class="${rete?.stato==='negato'||!rete&&aspetta==='negato'?'warn':'note'}" role="status"><b>${stato()}</b></div>
  ${fuori()&&pronta&&!g.chiede?`<div class="warn"><b>Il Master non ti vede ancora.</b><br>${mie.length?'Premi «Condividi» accanto al tuo personaggio.':'Qui non c’è una scheda di «Dopo le Sirene»: creane una e condividila, oppure chiedi quella che hai su un altro dispositivo.'}</div>`:''}
  <section><h2>Le tue schede</h2><p class="mute small">Quelle condivise si aggiornano da sole insieme al tavolo del Master. Gli altri giocatori non le vedono.</p>${mie.map(c=>`<div class="li"><div class="g"><b>${e(c.name||'Senza nome')}</b><small>${g.attesa[c.id]?'Condivisa. Aspetto il tavolo del Master':dentro(c.id)?rete?.la[c.id]?.tavolo==='1'?'Condivisa e collegata al tavolo':'Condivisa. Il Master deve ancora collegarla':e(riga(c))}</small></div>${dentro(c.id)?`<button class="b s" data-a="g_togli" data-v="${c.id}" ${pronta?'':'disabled'}>Togli</button>`:`<button class="b s p" data-a="g_metti" data-v="${c.id}" ${pronta?'':'disabled'}>Condividi</button>`}</div>`).join('')||'<p style="margin:10px 0">Non hai ancora una scheda di «Dopo le Sirene» su questo dispositivo.</p>'}${lista().some(c=>c.ed!=='sirene')?'<p class="mute small">Le schede di D&amp;D 2014 e 2024 non si possono condividere: il tavolo del Master legge solo quelle di «Dopo le Sirene».</p>':''}<button class="b s" style="margin-top:10px" data-a="new">Nuova scheda</button></section>
  <section><h2>Un altro dispositivo</h2>${g.chiede?`<div class="note"><b>Il Master deve dire di sì dal suo tavolo.</b><br>Digli questo codice: <b class="num">${M.codice()}</b></div><button class="b s" style="margin-top:10px" data-a="g_nonchiede">Annulla la richiesta</button>`:`<p class="mute small">Hai già la scheda sul telefono e la vuoi anche qui? Chiedila al Master: arriva appena dice di sì.</p><button class="b s" data-a="g_chiede" ${pronta?'':'disabled'}>Chiedi la mia scheda</button>`}</section>
  <p class="mute small">La tua scheda la vedete solo tu e il Master. I messaggi, il tuo segreto e i riassunti restano fra voi due, e gli appunti «Solo per te» non li legge nemmeno lui.</p>
  ${M.impostazioni()}
  <button class="b r" data-a="g_lascia">Lascia il gruppo</button></div>`]}
const entra=()=>['Entrare nel gruppo?',`<div class="stk" style="gap:12px"><p>Il link porta al gruppo di «Dopo le Sirene» del tuo Master. Poi scegli tu quale scheda condividere.</p>${g?'<p class="warn">Sei già in un altro gruppo: lo lasci, e le schede restano su questo dispositivo.</p>':''}<button class="b p" data-a="g_entra">Entra</button><button class="b" data-a="close">Non ora</button></div>`];
const A={
  g_apri_dlg(){open(dlgGruppo)},
  g_entra(){if(link){const s=tieni()[link.code]||{};g={...link,base:{},stanze:Object.fromEntries(Object.entries(s).filter(([,x])=>SEGRETO.test(x))),attesa:{},chiede:null};link=null;scrivi();accendi()}open(dlgGruppo)},
  async g_metti(id){const c=trova(id);if(!c||!rete)return;if(Object.keys(g.stanze).length>=4)return toast('Da un dispositivo si possono condividere al massimo 4 schede. Prima togline una.');try{await rete.pubblica(id,campi(c));M.cambiato();toast(`${c.name||'La scheda'} è nel gruppo.`)}catch{toast('Non riesco a condividerla adesso. Controlla la connessione e riprova.')}render();if(aperto()===dlgGruppo)paint()},
  async g_togli(id){const c=trova(id);try{if(g.attesa[id]){delete g.attesa[id];scrivi()}else await rete.togli(id);toast(`${c?.name||'La scheda'} non è più nel gruppo.`)}catch{toast('Serve la connessione per toglierla dal gruppo.')}render();if(aperto()===dlgGruppo)paint()},
  async g_chiede(){if(!rete)return;await M.io();g.chiede=true;prove=0;scrivi();paint();entraNelGruppo()},
  g_nonchiede(){const a=g?.chiede;if(typeof a==='string')chiama('arrivi/'+a,{method:'DELETE'}).catch(()=>{});if(g)g.chiede=null;scrivi();paint()},
  g_lascia(){tieni();g=null;accendi();scrivi();close();render();toast('Hai lasciato il gruppo. Le schede restano qui, ma non si aggiornano più.')}};
Object.assign(A,M.A);
return{A,dentro,alTavolo,orologio,inGruppo:()=>!!g,tiro:M.tiro,posta:id=>M.striscia(id)+(g&&!dentro(id)?`<button class="note row posta" data-a="g_apri_dlg"><span class="g"><b>Questa scheda non è condivisa</b><br><span class="small">Il Master non la vede.</span></span><b>Condividi</b></button>`:''),messaggi:M.elenco,soloTu:M.soloTu,sessioni:M.sessioni,privati:M.privati,chat:M.tasto,
  tocca(){rete?.tocca()},via(id){if(g?.attesa[id]){delete g.attesa[id];scrivi()}else if(dentro(id))rete?.scollega(id)},
  segno:id=>dentro(id)?rete?.stato==='collegato'?' · condivisa':' · condivisa, non in linea':'',
  striscia:()=>g?`${M.striscia()}<button class="note row" style="width:100%;text-align:left;margin-bottom:22px" data-a="g_apri_dlg"><span class="g"><b>${fuori()?'Il Master non ti vede ancora':'Il gruppo'}</b><br><span class="small">${fuori()?'Sei nel gruppo, ma non hai condiviso nessuna scheda. Tocca qui.':stato()}</span></span><b>Apri</b></button>`:'',
  avvia:accendi,
  daLink(h){const l=leggiLink('#'+h);if(!l)return false;if(g&&g.db===l.db&&g.code===l.code){open(dlgGruppo);return true}link=l;open(entra);return true}}}
