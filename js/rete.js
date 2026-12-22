// Schede condivise del gruppo su Firebase Realtime Database (solo REST, nessuna libreria).
// Lo stesso file gira nel sito (js/rete.js) e nel tavolo del Master (Programma/rete.mjs): tenerli identici.
//
// Sull'archivio: gruppi/<codice>/pg/<id scheda>/<campo> = testo JSON del campo. Il posto vero è la stanza della scheda: traduce stanze.js.
// Ogni campo viaggia da solo, così chi cambia i PF non tocca lo zaino di un altro.
// `base` è l'ultimo valore visto sull'archivio: un campo diverso dalla base è una modifica da mandare,
// anche se è stata fatta senza rete o prima di riaprire il programma.

const DIVISI=['hp','ab','bio','sir'],FUORI=['id','v','sys'];
export const CAMPO=/^[a-zA-Z0-9]{1,30}(-[a-zA-Z0-9]{1,30})?$/,ID=/^[A-Za-z0-9_-]{1,60}$/;

// scheda → {campo: testo JSON}
export function smonta(c){const o={};
  for(const k in c){if(FUORI.includes(k)||c[k]===undefined)continue;
    if(DIVISI.includes(k)){for(const s in c[k])if(c[k][s]!==undefined)o[k+'-'+s]=JSON.stringify(c[k][s])}else o[k]=JSON.stringify(c[k])}
  return o}
export function leggi(t){try{return JSON.parse(t)}catch{return undefined}}
// scrive nella scheda i campi ricevuti; un campo sconosciuto o illeggibile non passa
export function monta(c,campi){for(const f in campi){const v=leggi(campi[f]);if(v===undefined||!CAMPO.test(f))continue;const[k,s]=f.split('-');
    if(FUORI.includes(k)||!Object.hasOwn(c,k)||DIVISI.includes(k)!==!!s)continue;if(s){if(Object.hasOwn(c[k],s))c[k][s]=v}else c[k]=v}
  return c}

const conId=a=>Array.isArray(a)&&a.length&&a.every(x=>x&&typeof x==='object'&&x.id);
// Tutti e due hanno cambiato lo stesso campo: si uniscono le modifiche dove ha senso, altrimenti vale quella di qui.
export function unisci(f,base,qui,la){const b=leggi(base),q=leggi(qui),l=leggi(la);
  if(f==='hp-cur'&&[b,q,l].every(Number.isFinite))return JSON.stringify(Math.max(0,l+q-b));
  if(f==='sir-car'&&[b,q,l].every(Array.isArray)){const r=[...l],via=[...b];
    for(const u of q){const i=via.indexOf(u);if(i<0)r.push(u);else via.splice(i,1)}
    for(const u of via){const i=r.indexOf(u);if(i>=0)r.splice(i,1)}return JSON.stringify(r)}
  if([q,l].every(Array.isArray)&&(conId(q)||conId(l))&&[...q,...l].every(x=>x?.id)){const B=new Map((Array.isArray(b)?b:[]).map(x=>[x.id,JSON.stringify(x)])),Q=new Map(q.map(x=>[x.id,x])),r=[];
    for(const x of l){const y=Q.get(x.id),z=B.get(x.id);if(!y){if(z===undefined||z!==JSON.stringify(x))r.push(x)}else r.push(z!==undefined&&JSON.stringify(y)===z?x:y)}
    for(const y of q)if(!l.some(x=>x.id===y.id)&&(!B.has(y.id)||B.get(y.id)!==JSON.stringify(y)))r.push(y);
    return JSON.stringify(r)}
  return qui}

// Il link del gruppo porta indirizzo e codice dopo il #: il browser non li manda a nessun sito.
export function indirizzo(t){let u;try{u=new URL(String(t).trim())}catch{return''}
  const locale=u.protocol==='http:'&&u.hostname==='127.0.0.1'&&['127.0.0.1','localhost'].includes(globalThis.location?.hostname||'127.0.0.1');
  return locale||u.protocol==='https:'&&/^[a-z0-9-]+(\.[a-z0-9-]+)?\.(firebasedatabase\.app|firebaseio\.com)$/.test(u.hostname)?u.origin:''}
export const scriviLink=(sito,g)=>`${sito}#gruppo=${encodeURIComponent(g.db)}~${g.code}`;
export function leggiLink(t){const m=String(t).match(/#gruppo=([^~\s]+)~([A-Za-z0-9_-]{20,64})\s*$/);if(!m)return null;let d;try{d=decodeURIComponent(m[1])}catch{return null}const db=indirizzo(d);return db?{db,code:m[2]}:null}

// opt: db, code, base {id:{campo:testo}} · prendi(id) → {campo:testo} di adesso, o null se qui non si può leggere
//      metti(id,campi) applica · via(id) la scheda non è più nel gruppo · cambia() stato o elenco cambiati · salva() la base è cambiata
export class Rete{
  constructor(opt){Object.assign(this,{attesa:700,fetch:(...a)=>fetch(...a),Eventi:globalThis.EventSource,...opt});
    this.radice=`${this.db}/gruppi/${this.code}/pg`;this.la={};this.volo={};this.parte={};this.stato='attesa';this.pronta=false;this.prove=0;this.ferma=false}
  apri(){if(this.ferma)return;clearTimeout(this.tR);this.es?.close();const es=this.es=new this.Eventi(this.radice+'.json');
    const su=f=>x=>{if(es!==this.es)return;let d=null;try{d=JSON.parse(x.data)}catch{}f(d)};
    es.addEventListener('put',su(d=>d&&this.arrivo(d.path,d.data,false)));es.addEventListener('patch',su(d=>d&&this.arrivo(d.path,d.data,true)));
    es.addEventListener('cancel',su(()=>this.cade('negato')));es.addEventListener('error',()=>{if(es===this.es)this.cade()})}
  segna(s){if(s!==this.stato){this.stato=s;this.cambia?.()}}
  async cade(s){this.es?.close();this.es=null;this.pronta=false;this.segna(s||'offline');clearTimeout(this.tR);if(this.ferma)return;
    this.tR=setTimeout(()=>this.apri(),Math.min(60000,2000*2**Math.min(5,this.prove++)));
    if(!s)try{const r=await this.fetch(this.radice+'.json?shallow=true');if(!this.ferma&&!this.pronta&&(r.status===401||r.status===403))this.segna('negato')}catch{}}
  riprova(){if(!this.pronta&&!this.ferma){this.prove=0;this.apri()}}
  chiudi(){this.ferma=true;clearTimeout(this.tR);clearTimeout(this.tM);this.es?.close();this.es=null}
  pulito(o){const r={};if(o&&typeof o==='object')for(const f in o)if(CAMPO.test(f)&&typeof o[f]==='string'&&o[f].length<400000)r[f]=o[f];return r}
  arrivo(path,data,patch){const p=String(path).split('/').filter(Boolean);
    if(!p.length){const tutto=data||{};
      if(!patch){for(const id in this.la)if(!tutto[id])this.la[id]=null;for(const id in this.base)if(!tutto[id])this.la[id]=null;for(const k in this.volo)if(this.volo[k].ok)delete this.volo[k]}
      const ids=new Set([...Object.keys(tutto),...(patch?[]:Object.keys(this.la))]);
      for(const id of ids)if(ID.test(id)){if(tutto[id])this.riceve(id,this.pulito(tutto[id]),!patch);else this.tolta(id)}
      if(!patch){this.pronta=true;this.prove=0;this.segna('collegato')}}
    else{const id=p[0];if(!ID.test(id))return;
      if(p.length===1){if(data===null)this.tolta(id);else this.riceve(id,this.pulito(data),!patch)}
      else if(p.length===2&&data===null){delete this.la[id]?.[p[1]];if(this.base[id])delete this.base[id][p[1]]}
      else if(p.length===2&&CAMPO.test(p[1])&&typeof data==='string')this.riceve(id,this.pulito({[p[1]]:data}),false)}
    this.cambia?.();this.manda()}
  tolta(id){delete this.la[id];for(const k in this.volo)if(k.startsWith(id+'/'))delete this.volo[k];if(this.base[id]){delete this.base[id];this.salva?.();this.via?.(id)}}
  riceve(id,campi,intera){this.la[id]=intera?campi:{...this.la[id],...campi};const B=this.base[id];if(!B)return;
    const qui=this.prendi(id),nuovi={};let mosso=false;
    for(const f in campi){const v=campi[f],k=id+'/'+f,w=this.volo[k];
      if(w){if(v!==w.v)continue;delete this.volo[k];if(B[f]!==v){B[f]=v;mosso=true}continue}
      if(B[f]===v)continue;
      if(!qui)continue; // qui non c'è dove scriverla: la base resta indietro e si riprova con riallinea()
      if(qui[f]===undefined||qui[f]===B[f])nuovi[f]=v;else if(qui[f]!==v){const u=unisci(f,B[f],qui[f],v);if(u!==qui[f])nuovi[f]=u}
      B[f]=v;mosso=true}
    if(Object.keys(nuovi).length)this.metti(id,nuovi);if(mosso)this.salva?.()}
  // dopo che una scheda è tornata leggibile (per esempio il suo token è di nuovo su una mappa)
  riallinea(id){if(this.pronta&&this.la[id]&&this.base[id])this.riceve(id,this.la[id],true)}
  diverse(id){const q=this.prendi(id),B=this.base[id],o={};if(q&&B)for(const f in q){const w=this.volo[id+'/'+f];if(q[f]!==(w?w.v:B[f]))o[f]=q[f]}
    // `calc` si ricava dagli altri campi: da solo non parte, o due versioni diverse se lo rimanderebbero all'infinito
    return Object.keys(o).every(f=>f==='calc')?{}:o}
  sospese(){return Object.keys(this.base).reduce((n,id)=>n+Object.keys(this.diverse(id)).length,0)+Object.keys(this.volo).length}
  tocca(){clearTimeout(this.tM);this.tM=setTimeout(()=>this.manda(),this.attesa)}
  async manda(){if(!this.pronta||this.ferma)return;clearTimeout(this.tM);
    await Promise.all(Object.keys(this.base).map(async id=>{const o=this.diverse(id),ks=Object.keys(o);if(!ks.length)return;
      // una spedizione alla volta per scheda: due insieme potrebbero arrivare in ordine scambiato
      if(this.parte[id]){this.parte[id]=2;return}this.parte[id]=1;
      const giri={};for(const f of ks)giri[f]=this.volo[id+'/'+f]={v:o[f]};
      let ok=false;try{const r=await this.fetch(`${this.radice}/${id}.json?print=silent`,{method:'PATCH',body:JSON.stringify(o)});ok=r.ok;if(r.status===401||r.status===403)this.segna('negato')}catch{}
      for(const f of ks){const k=id+'/'+f,w=this.volo[k];if(w!==giri[f])continue;
        if(!ok)delete this.volo[k];else{w.ok=1;
          // l'eco di solito arriva dal canale; se il valore era già quello, Firebase non la manda
          setTimeout(()=>{if(this.volo[k]===w){delete this.volo[k];if(this.base[id]&&this.la[id]?.[f]!==undefined)this.riceve(id,{[f]:this.la[id][f]},false)}},4000)}}
      const altre=this.parte[id]===2;delete this.parte[id];if(!ok)this.cade();else if(altre)this.manda();this.cambia?.()}))}
  // mette una scheda di qui nel gruppo, o ne collega una che c'è già (campi = com'è adesso sull'archivio)
  async pubblica(id,campi){const r=await this.fetch(`${this.radice}/${id}.json?print=silent`,{method:'PUT',body:JSON.stringify(campi)});if(!r.ok)throw Error(r.status);
    this.base[id]={...campi};this.la[id]={...campi};this.salva?.();this.cambia?.()}
  collega(id){this.base[id]={...this.la[id]};this.salva?.()}
  scollega(id){delete this.base[id];for(const k in this.volo)if(k.startsWith(id+'/'))delete this.volo[k];this.salva?.();this.cambia?.()}
  async togli(id){const r=await this.fetch(`${this.radice}/${id}.json?print=silent`,{method:'DELETE'});if(!r.ok)throw Error(r.status);this.scollega(id);delete this.la[id];this.cambia?.()}
}
