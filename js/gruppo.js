// Il gruppo di «Dopo le Sirene»: schede condivise con il tavolo del Master e con gli altri dispositivi di chi gioca.
import{Rete,smonta,monta,leggi,leggiLink,scriviLink,ID}from'./rete.js';
import{blank,repair,derive}from'./rules.js';
import{FER,UN}from'./superstite.js';
import Messaggi from'./messaggi.js';
const KEY='diari.gruppo',TESTI=new Set(['n','x','note','title','name','player','species','background','align','prof','lang','conc','traits','ideals','bonds','flaws','look','story','allies','notes','eta','job','obj','perso','d','t','pr','hit','dmg','pic']);
export default function(k){const{e,I,ic,DBS,lista,trova,salvaLista,aggiungi,render,paint,toast,untoast,open,close,prova,riga,aperto}=k;
let g=null,rete=null,link=null;
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&leggiLink(scriviLink('',x)))g={db:x.db,code:x.code,base:x.base||{}}}catch{}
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

function accendi(){rete?.chiudi();rete=null;M.accendi(g);if(!g)return;
  rete=new Rete({db:g.db,code:g.code,base:g.base,prendi:id=>{const c=trova(id);return c?campi(c):null},
    metti(id,f){const c=trova(id);if(!c)return;try{Object.assign(c,sani(c,f))}catch(x){console.error('Scheda ricevuta non valida',x);return}salvaLista();mostra()},
    via(id){const c=trova(id);if(c)toast(`${c.name||'La scheda'} non è più nel gruppo. Il diario resta qui.`)},
    cambia:mostra,salva:scrivi});rete.apri()}
// Ridisegna senza togliere il cursore a chi sta scrivendo.
let tD;function mostra(){clearTimeout(tD);tD=setTimeout(()=>{const a=document.activeElement;if(/^(INPUT|TEXTAREA|SELECT)$/.test(a?.tagName)&&a.type!=='checkbox'){tD=setTimeout(mostra,900);return}
  if(aperto()===dlgGruppo)paint();else if(!aperto())render()},60)}
addEventListener('online',()=>{rete?.riprova();M.riprova()});document.addEventListener('visibilitychange',()=>{if(!document.hidden){rete?.riprova();M.riprova()}else rete?.manda()});

const stato=()=>!rete?'':{collegato:rete.sospese()?'Sto mandando le modifiche…':'Collegato, tutto aggiornato.',attesa:'Mi collego…',offline:'Senza rete. Le modifiche restano qui e partono appena torni in linea.',negato:'Il gruppo non risponde più a questo link. Chiedi al Master quello nuovo.'}[rete.stato];
// Entrare nel gruppo non basta: finché non si condivide una scheda, il Master non vede nessuno. Va detto dove si guarda.
const fuori=()=>g&&!lista().some(c=>dentro(c.id));
const nome=o=>leggi(o?.name)||'Senza nome',dentro=id=>!!g?.base[id],alTavolo=id=>dentro(id)&&rete?.la[id]?.tavolo==='1';
// una pagina di diario scritta dal Master; arriva una volta sola anche se la scheda è su più dispositivi
function pagina(id,p){const c=trova(id);if(!c||c.log.some(l=>l.id===p.id))return;c.log.push(p);salvaLista();rete?.tocca()}
const M=Messaggi({e,I,ic,lista,trova,dentro,collegata:alTavolo,pagina,toast,untoast,open,close,paint,mostra});
function dlgGruppo(){
  if(!g)return['Gruppo','<p>Non sei in un gruppo. Apri il link che ti manda il Master.</p>'];
  const mie=lista().filter(c=>c.ed==='sirene'),altre=rete.pronta?Object.entries(rete.la).filter(([id,o])=>o&&o.name&&!trova(id)):[];
  return['Il gruppo',`<div class="stk"><div class="${rete.stato==='negato'?'warn':'note'}" role="status"><b>${stato()}</b></div>
  ${fuori()&&rete.stato!=='negato'?`<div class="warn"><b>Il Master non ti vede ancora.</b><br>${mie.length?'Premi «Condividi» accanto al tuo personaggio.':'Qui non c’è una scheda di «Dopo le Sirene»: creane una, poi condividila. Se l’hai fatta su un altro dispositivo o in un altro browser, apri il link lì.'}</div>`:''}
  <section><h2>Le tue schede</h2><p class="mute small">Quelle condivise si aggiornano da sole insieme al tavolo del Master.</p>${mie.map(c=>`<div class="li"><div class="g"><b>${e(c.name||'Senza nome')}</b><small>${dentro(c.id)?rete.la[c.id]?.tavolo==='1'?'Condivisa e collegata al tavolo':'Condivisa. Il Master deve ancora collegarla':e(riga(c))}</small></div>${dentro(c.id)?`<button class="b s" data-a="g_togli" data-v="${c.id}">Togli</button>`:`<button class="b s p" data-a="g_metti" data-v="${c.id}" ${rete.pronta?'':'disabled'}>Condividi</button>`}</div>`).join('')||'<p style="margin:10px 0">Non hai ancora una scheda di «Dopo le Sirene» su questo dispositivo.</p>'}${lista().some(c=>c.ed!=='sirene')?'<p class="mute small">Le schede di D&amp;D 2014 e 2024 non si possono condividere: il tavolo del Master legge solo quelle di «Dopo le Sirene».</p>':''}<button class="b s" style="margin-top:10px" data-a="new">Nuova scheda</button></section>
  ${altre.length?`<section><h2>Già nel gruppo</h2><p class="mute small">Aprine una solo se è la tua, per esempio se l’hai creata su un altro dispositivo.</p>${altre.map(([id,o])=>`<div class="li"><div class="g"><b>${e(nome(o))}</b><small>${e(leggi(o.player)||'')}</small></div><button class="b s" data-a="g_apri" data-v="${id}">È la mia</button></div>`).join('')}</section>`:''}
  <p class="mute small">Chi ha il link del gruppo può leggere e cambiare tutta la scheda condivisa, diario compreso. Non girarlo ad altri. La chat con il Master, i documenti, il tuo segreto, i riassunti e gli appunti «Solo per te» restano invece tuoi.</p>
  ${M.impostazioni()}
  <button class="b r" data-a="g_lascia">Lascia il gruppo</button></div>`]}
const entra=()=>['Entrare nel gruppo?',`<div class="stk" style="gap:12px"><p>Il link porta al gruppo di «Dopo le Sirene» del tuo Master. Poi scegli tu quale scheda condividere.</p>${g?'<p class="warn">Sei già in un altro gruppo: lo lasci, e le schede restano su questo dispositivo.</p>':''}<button class="b p" data-a="g_entra">Entra</button><button class="b" data-a="close">Non ora</button></div>`];
const A={
  g_apri_dlg(){open(dlgGruppo)},
  g_entra(){if(link){rete?.chiudi();g={...link,base:{}};link=null;scrivi();accendi()}open(dlgGruppo)},
  async g_metti(id){const c=trova(id);if(!c||!rete)return;try{await rete.pubblica(id,campi(c));M.cambiato();toast(`${c.name||'La scheda'} è nel gruppo.`)}catch{toast('Non riesco a condividerla adesso. Controlla la connessione e riprova.')}render();mostra()},
  async g_togli(id){const c=trova(id);try{await rete.togli(id);M.via(id);toast(`${c?.name||'La scheda'} non è più nel gruppo.`)}catch{toast('Serve la connessione per toglierla dal gruppo.')}render();mostra()},
  g_apri(id){const o=rete?.la[id];if(!o||trova(id))return;try{const c=blank('sirene');c.id=id;aggiungi(sani(c,o));rete.collega(id);M.cambiato();toast(`${nome(o)} è anche su questo dispositivo.`)}catch(x){console.error(x);toast('Questa scheda è incompleta: chiedi a chi l’ha condivisa di rimandarla.')}mostra()},
  g_lascia(){rete?.chiudi();rete=null;g=null;M.accendi(null);scrivi();close();render();toast('Hai lasciato il gruppo. Le schede restano qui, ma non si aggiornano più.')}};
Object.assign(A,M.A);
return{A,dentro,alTavolo,tiro:M.tiro,posta:id=>M.striscia(id)+(g&&!dentro(id)?`<button class="note row posta" data-a="g_apri_dlg"><span class="g"><b>Questa scheda non è condivisa</b><br><span class="small">Il Master e il gruppo non la vedono.</span></span><b>Condividi</b></button>`:''),messaggi:M.elenco,soloTu:M.soloTu,sessioni:M.sessioni,privati:M.privati,chat:M.tasto,
  tocca(){rete?.tocca()},via(id){if(dentro(id))rete?.scollega(id)},
  segno:id=>dentro(id)?rete?.stato==='collegato'?' · condivisa':' · condivisa, non in linea':'',
  striscia:()=>g?`${M.striscia()}<button class="note row" style="width:100%;text-align:left;margin-bottom:22px" data-a="g_apri_dlg"><span class="g"><b>${fuori()?'Il Master non ti vede ancora':'Il gruppo'}</b><br><span class="small">${fuori()?'Sei nel gruppo, ma non hai condiviso nessuna scheda. Tocca qui.':stato()}</span></span><b>Apri</b></button>`:'',
  avvia:accendi,
  daLink(h){const l=leggiLink('#'+h);if(!l)return false;if(g&&g.db===l.db&&g.code===l.code){open(dlgGruppo);return true}link=l;open(entra);return true}}}
