// Una stanza per ogni scheda: chi gioca apre solo la sua, il Master le vede tutte. Lo stesso file gira nel sito (js/stanze.js)
// e nel tavolo (Programma/stanze.mjs): tenerli identici, tranne la riga import.
//
// gruppi/<codice>/stanze/<segreto>/id               id della scheda
//                                 /scheda/<campo>   quello che rete.js chiama pg/<id>/<campo>
//                                 /spostata         il Master ha cambiato chiave alla stanza: chi può la richiede al tavolo
//                                 /posta/<ramo>/…   quello che posta.js chiama posta/<ramo>/<id>/…  (ramo = chiavi, giu, su)
//                /arrivi/<richiesta> {d,k,i,c,r}    un dispositivo chiede una scheda (busta per il tavolo), r = risposta (busta per lui)
//                /tavolo {k,v}                      chiave pubblica del tavolo: si scrive una volta sola
//                /capo                              chiave del Master: nessuno la può leggere, si scrive una volta sola
// Le regole di Firebase (vedi regole()) lasciano aprire una stanza solo a chi ne conosce il segreto, 256 bit a caso, e l'elenco
// solo a chi conosce `capo`. rete.js e posta.js non lo sanno: qui sotto trovano un `fetch` e un EventSource che traducono i percorsi.
import{chiudi,apri}from'./posta.js';

const C=globalThis.crypto,IDS=/^[A-Za-z0-9_-]{1,60}$/,RAMI=['chiavi','giu','su'];
export const SEGRETO=/^[A-Za-z0-9_-]{43}$/;
export const nuovoSegreto=()=>btoa(String.fromCharCode(...C.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
// '!' viene prima di ogni segreto: chiedere l'elenco «a partire da» questa chiave lo restituisce intero
export const nuovoCapo=()=>'!'+nuovoSegreto();
export const tutte=capo=>`orderBy=${encodeURIComponent('"$key"')}&startAt=${encodeURIComponent(JSON.stringify(capo))}`;
export const regole=code=>JSON.stringify({rules:{gruppi:{[code]:{
  tavolo:{'.read':true,'.write':'!data.exists()'},
  capo:{'.write':'!data.exists() && newData.isString() && newData.val().length > 40'},
  arrivi:{'.read':true,$a:{'.write':'!data.exists() || !newData.exists()',r:{'.write':'!data.exists()'}}},
  stanze:{'.read':`query.orderByKey && query.startAt != null && query.startAt == root.child('gruppi/${code}/capo').val()`,
    $s:{'.read':'$s.length > 40','.write':'$s.length > 40'}},
  // copie di prima: non si leggono più, si possono solo cancellare
  pg:{'.write':'!newData.exists()'},posta:{'.write':'!newData.exists()'}}}}},null,2);

// scrive v nel percorso p di un albero; null cancella
export function scrivi(t,p,v){if(p.some(k=>k==='__proto__'))return;let o=t;
  for(const k of p.slice(0,-1)){if(!Object.hasOwn(o,k)||!o[k]||typeof o[k]!=='object'){if(v===null)return;o[k]={}}o=o[k]}
  if(v===null)delete o[p.at(-1)];else o[p.at(-1)]=v}
const parti=s=>String(s).split('/').filter(Boolean);

// Un ascolto su un percorso, che si riapre da solo. su(percorso,dati,patch) a ogni novità; il primo ha percorso vuoto. giu(negato) se cade.
export class Canale{
  constructor(opt){Object.assign(this,{Eventi:globalThis.EventSource,fetch:(...a)=>fetch(...a),prove:0,ok:false,ferma:false,...opt});this.apri()}
  apri(){if(this.ferma)return;clearTimeout(this.tR);this.es?.close();const es=this.es=new this.Eventi(this.url);
    const f=patch=>x=>{if(es!==this.es)return;let d;try{d=JSON.parse(x.data)}catch{return}if(!d)return;const p=parti(d.path);if(!p.length&&!patch){this.ok=true;this.prove=0}this.su(p,d.data??null,patch)};
    es.addEventListener('put',f(false));es.addEventListener('patch',f(true));
    es.addEventListener('cancel',()=>es===this.es&&this.cade(true));es.addEventListener('error',()=>es===this.es&&this.cade())}
  async cade(no){this.es?.close();this.es=null;this.ok=false;clearTimeout(this.tR);if(this.ferma)return;
    this.tR=setTimeout(()=>this.apri(),Math.min(60000,2000*2**Math.min(5,this.prove++)));
    if(!no)try{const r=await this.fetch(this.url);r.body?.cancel?.().catch(()=>{});no=r.status===401||r.status===403}catch{}
    if(!this.ferma&&!this.ok)this.giu?.(!!no)}
  riprova(){if(!this.ok&&!this.ferma){this.prove=0;this.apri()}}
  chiudi(){this.ferma=true;this.ok=false;clearTimeout(this.tR);this.es?.close();this.es=null}
}

// opt: db, code, mappa {id scheda: segreto} (viva: si aggiorna qui), salva() la mappa è cambiata, tavola {k,v} se già nota
//      capo = il tavolo, che vede tutte le stanze; senza, un giocatore con le sue
export class Stanze{
  constructor(opt){const h=this;Object.assign(this,{fetch:(...a)=>fetch(...a),Eventi:globalThis.EventSource,...opt});
    this.radice=`${this.db}/gruppi/${this.code}`;this.t={};this.canali=new Map;this.finte=new Set;this.pronte=false;this.negato=false;
    // quello che rete.js e posta.js usano al posto dell'EventSource vero
    this.eventi=class{constructor(url){this.l={};this.ramo=/\/posta\.json$/.test(url)?'posta':'pg';h.finte.add(this);queueMicrotask(()=>{if(h.pronte)this.dai('put',[],h.vista(this.ramo))})}
      addEventListener(n,f){(this.l[n]??=[]).push(f)}
      dai(n,p,data){if(h.finte.has(this))for(const f of this.l[n]||[])f({data:JSON.stringify({path:'/'+p.join('/'),data})})}
      close(){h.finte.delete(this)}}}
  opz(){return{fetch:(u,o)=>this.chiama(u,o),Eventi:this.eventi}}
  apri(){if(this.capo)this.ascolta('*',`${this.radice}/stanze.json?${tutte(this.capo)}`);else for(const s of Object.values(this.mappa))this.ascolta(s);this.forse()}
  ascolta(s,url=`${this.radice}/stanze/${s}.json`){this.canali.get(s)?.chiudi();
    this.canali.set(s,new Canale({url,fetch:this.fetch,Eventi:this.Eventi,su:(p,d,patch)=>this.arriva(s==='*'?p:[s,...p],d,patch),giu:no=>{this.negato=no;this.pronte=false;for(const f of[...this.finte])f.dai('error',[],null)}}))}
  forse(){if(!this.pronte&&[...this.canali.values()].every(c=>c.ok)){this.pronte=true;this.negato=false;for(const f of[...this.finte])f.dai('put',[],this.vista(f.ramo));return true}return false}
  // il tavolo impara gli id dalle stanze; se due dicono lo stesso id vale quella già conosciuta
  impara(){let mosso=false;for(const s of Object.keys(this.t).sort()){const id=this.t[s]?.id;if(SEGRETO.test(s)&&IDS.test(id||'')&&this.mappa[id]!==s&&!this.t[this.mappa[id]]){this.mappa[id]=s;mosso=true}}if(mosso)this.salva?.()}
  idDi(s){return Object.keys(this.mappa).find(id=>this.mappa[id]===s)}
  arriva(p,d,patch){
    if(patch){if(p[1]==='scheda'&&p.length===2&&this.pronte){for(const k in d)scrivi(this.t,[...p,...parti(k)],d[k]);const id=this.idDi(p[0]);if(id)this.di('pg','patch',[id],d);return}
      for(const k in d||{})this.arriva([...p,...parti(k)],d[k],false);return}
    if(!p.length){this.t=d&&typeof d==='object'?d:{};this.impara();if(!this.forse())for(const f of[...this.finte])f.dai('put',[],this.vista(f.ramo));return}
    const[s,ramo,...r]=p;let id=this.idDi(s);scrivi(this.t,p,d);if(this.capo&&(!ramo||ramo==='id')){this.impara();id??=this.idDi(s);queueMicrotask(()=>this.nuove?.())}
    if(this.forse()||!this.pronte||!id)return;
    if(!this.capo&&(ramo==='spostata'||!ramo&&d?.spostata)){this.lascia(id);this.spostata?.(id);return}
    if(!ramo||ramo==='id'){this.stanza(id);if(d===null&&!ramo&&!this.capo)this.lascia(id)}
    else if(ramo==='scheda')this.di('pg','put',[id,...r],d);
    else if(ramo==='posta'){if(r.length)this.di('posta','put',[r[0],id,...r.slice(1)],d);else this.poste(id)}}
  lascia(id){const s=this.mappa[id];this.canali.get(s)?.chiudi();this.canali.delete(s);delete this.mappa[id];delete this.t[s];this.salva?.()}
  di(ramo,n,p,d){for(const f of[...this.finte])if(f.ramo===ramo)f.dai(n,p,d)}
  poste(id){for(const x of RAMI)this.di('posta','put',[x,id],this.t[this.mappa[id]]?.posta?.[x]??null)}
  stanza(id){this.di('pg','put',[id],this.t[this.mappa[id]]?.scheda??null);this.poste(id)}
  vista(ramo){const o=ramo==='pg'?{}:{tavolo:this.tavola||null,chiavi:{},giu:{},su:{}};
    for(const id in this.mappa){const q=this.t[this.mappa[id]];if(!q)continue;if(ramo==='pg'){if(q.scheda)o[id]=q.scheda}else for(const x of RAMI)if(q.posta?.[x])o[x][id]=q.posta[x]}return o}
  // da percorso di rete.js / posta.js a percorso vero
  dove(url){const p=parti(decodeURIComponent(url.slice(this.radice.length)).replace(/\.json(\?.*)?$/,''));
    const[id,r]=p[0]==='pg'?[p[1],['scheda',...p.slice(2)]]:[p[2],['posta',p[1],...p.slice(3)]],s=Object.hasOwn(this.mappa,id||'')&&this.mappa[id];return s?`${this.radice}/stanze/${s}/${r.join('/')}.json?print=silent`:''}
  async chiama(url,o={}){if(/\/pg\.json\?shallow/.test(url))return{ok:!this.negato,status:this.negato?401:200};const m=url.slice(this.radice.length).match(/^\/pg\/([^/]+)\.json/);
    // togliere una scheda intera = chiudere la sua stanza; metterne una nuova = aprirla
    if(m&&(o.method==='DELETE'||o.method==='PUT'&&!Object.hasOwn(this.mappa,decodeURIComponent(m[1]))))try{const id=decodeURIComponent(m[1]);if(o.method==='DELETE')await this.togli(id);else await this.crea(id,JSON.parse(o.body));return{ok:true,status:200}}catch(x){return{ok:false,status:+x.message||0}}
    const u=this.dove(url);return u?this.fetch(u,o):{ok:false,status:404}}
  chiave(t){if(JSON.stringify(t)!==JSON.stringify(this.tavola||null)){this.tavola=t;this.di('posta','put',['tavolo'],t)}}
  riprova(){for(const c of this.canali.values())c.riprova()}
  chiudi(){for(const c of this.canali.values())c.chiudi();this.canali.clear();this.finte.clear();this.pronte=false}
  async scrive(metodo,p,v){const r=await this.fetch(`${this.radice}/${p}.json?print=silent`,{method:metodo,...(v===undefined?{}:{body:JSON.stringify(v)})});if(!r.ok)throw Error(r.status)}
  // giocatore: una scheda sua che c'è già; si risolve quando è arrivata
  async entra(id,s){this.mappa[id]=s;this.salva?.();this.ascolta(s);for(let i=0;i<100&&!this.canali.get(s)?.ok;i++)await new Promise(r=>setTimeout(r,100));if(!this.canali.get(s)?.ok)throw Error('stanza');return this.t[s]?.scheda||null}
  // giocatore: scheda nuova
  async crea(id,scheda){const s=nuovoSegreto();this.mappa[id]=s;this.salva?.();try{await this.scrive('PUT','stanze/'+s,{id,scheda})}catch(x){delete this.mappa[id];this.salva?.();throw x}this.ascolta(s)}
  async togli(id){const s=this.mappa[id];if(!s)return;if(!this.capo)this.canali.get(s)?.chiudi();
    try{await this.scrive('DELETE','stanze/'+s)}catch(x){if(!this.capo)this.ascolta(s);throw x}this.lascia(id)}
  // tavolo: la stessa scheda in una stanza nuova (dispositivo ripulito, scheda ripresa da un backup): decide il Master quale vale
  doppie(){return Object.entries(this.t).filter(([s,q])=>SEGRETO.test(s)&&IDS.test(q?.id||'')&&q.scheda&&this.mappa[q.id]!==s).map(([s,q])=>({id:q.id,s}))}
  async scegli(id,s){const v=this.mappa[id];this.mappa[id]=s;this.salva?.();this.stanza(id);if(this.t[v])await this.scrive('PUT','stanze/'+v,{spostata:true})}
  // tavolo: la stanza prende un segreto nuovo, che chi è stato tolto non riceve. La vecchia resta vuota, con scritto che si è spostata.
  async cambia(id,disp){const s=this.mappa[id],q=this.t[s];if(!q)return;const n=nuovoSegreto(),v={...q,id,posta:{...q.posta,chiavi:Object.fromEntries(Object.entries(q.posta?.chiavi||{}).filter(([d])=>disp.includes(d)))}};
    await this.scrive('PUT','stanze/'+n,v);this.t[n]=v;this.mappa[id]=n;this.salva?.();await this.scrive('PUT','stanze/'+s,{spostata:true})}
}

// Richieste di un dispositivo al tavolo. La busta prova che chi chiede ha davvero quella chiave; la risposta la apre solo lui.
export const bussa=async(io,tav,a,o)=>({d:io.id,k:io.k,...await chiudi(io,tav,o,`arrivo|${a}|${io.id}`)});
export const senti=(io,a,x)=>apri(io,x.k,x,`arrivo|${a}|${x.d}`);
export const rispondi=(io,a,x,o)=>chiudi(io,x.k,o,`risposta|${a}|${x.d}`);
export const risposta=(io,tav,a,r)=>apri(io,tav,r,`risposta|${a}|${io.id}`);
