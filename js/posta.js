// Posta cifrata fra il tavolo del Master e i telefoni dei giocatori, sullo stesso archivio delle schede.
// Lo stesso file gira nel sito (js/posta.js) e nel tavolo (Programma/posta.mjs): tenerli identici.
//
// gruppi/<codice>/posta/tavolo/k                    chiave pubblica del tavolo
//                      /chiavi/<scheda>/<disp>      {k: chiave pubblica, n: «Telefono»}
//                      /giu/<scheda>/<messaggio>    {r: revisione, per: {<disp>: {i,c}}}   dal tavolo al giocatore
//                      /su/<scheda>/<busta>         {d: disp, i, c}                         dal giocatore al tavolo
// Sull'archivio vero questi rami stanno nella stanza della scheda (stanze.js), chiusa agli altri. In più ogni busta si apre solo con la chiave di chi la riceve
// o di chi la manda (ECDH P-256 + AES-GCM), e per lo stesso motivo nessun altro può scriverne una che sembri vera.
const te=new TextEncoder,td=new TextDecoder,C=globalThis.crypto;
const a64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const da64=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
export const PUB=/^[A-Za-z0-9_-]{87}$/,IDP=/^[A-Za-z0-9_-]{1,60}$/;
// id che crescono col tempo: l'ordine alfabetico è l'ordine di partenza
let ultimo=0;
export const nuovoId=()=>{ultimo=Math.max(ultimo+1,Date.now());return ultimo.toString(36).padStart(9,'0')+a64(C.getRandomValues(new Uint8Array(6)))};
export const quando=id=>parseInt(id.slice(0,9),36)||0;
export const cifrabile=()=>!!C?.subtle;
export async function nuovaChiave(){const k=await C.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const{d,x,y}=await C.subtle.exportKey('jwk',k.privateKey);return{s:{d,x,y},k:a64(await C.subtle.exportKey('raw',k.publicKey))}}
// Sei cifre da confrontare a voce per essere sicuri che un dispositivo sia davvero di chi dice.
export async function impronta(pub){const h=new DataView(await C.subtle.digest('SHA-256',te.encode(pub)));const n=String(h.getUint32(0)%1e6).padStart(6,'0');return n.slice(0,3)+' '+n.slice(3)}
const chiavi=new Map();
function segreto(mia,loro){const id=mia.k+loro;if(!chiavi.has(id))chiavi.set(id,(async()=>{
    const s=await C.subtle.importKey('jwk',{kty:'EC',crv:'P-256',...mia.s},{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
    const p=await C.subtle.importKey('raw',da64(loro),{name:'ECDH',namedCurve:'P-256'},false,[]);
    const h=await C.subtle.importKey('raw',await C.subtle.deriveBits({name:'ECDH',public:p},s,256),'HKDF',false,['deriveKey']);
    return C.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te.encode('dopo-le-sirene-posta-1')},h,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])})());
  return chiavi.get(id)}
// `dove` lega la busta al suo posto: spostarla su un'altra scheda o rimandarla con un altro nome la rende illeggibile.
export async function chiudi(mia,loro,o,dove){let t=JSON.stringify(o);let n=te.encode(t).length;t+=' '.repeat((256-n%256)%256); // la lunghezza non racconta niente
  const i=C.getRandomValues(new Uint8Array(12));return{i:a64(i),c:a64(await C.subtle.encrypt({name:'AES-GCM',iv:i,additionalData:te.encode(dove)},await segreto(mia,loro),te.encode(t)))}}
export async function apri(mia,loro,b,dove){try{if(typeof b?.i!=='string'||typeof b.c!=='string'||b.c.length>60000)return null;
    const o=JSON.parse(td.decode(await C.subtle.decrypt({name:'AES-GCM',iv:da64(b.i),additionalData:te.encode(dove)},await segreto(mia,loro),da64(b.c))));return o&&typeof o==='object'?o:null}catch{return null}}
export const doveGiu=(scheda,id,rev,disp)=>`giu|${scheda}|${id}|${rev}|${disp}`,doveSu=(scheda,id,disp)=>`su|${scheda}|${id}|${disp}`;

// Copia sempre aggiornata del ramo «posta». cambia(primo) a ogni novità; primo = appena collegati.
export class Posta{
  constructor(opt){Object.assign(this,{fetch:(...a)=>fetch(...a),Eventi:globalThis.EventSource,...opt});this.radice=`${this.db}/gruppi/${this.code}/posta`;this.t={};this.pronta=false;this.ferma=false;this.prove=0}
  apri(){if(this.ferma)return;clearTimeout(this.tR);this.es?.close();const es=this.es=new this.Eventi(this.radice+'.json');
    const su=patch=>x=>{if(es!==this.es)return;let d;try{d=JSON.parse(x.data)}catch{return}if(d)this.arrivo(d.path,d.data,patch)};
    es.addEventListener('put',su(false));es.addEventListener('patch',su(true));
    for(const f of['cancel','error'])es.addEventListener(f,()=>{if(es===this.es)this.cade()})}
  cade(){this.es?.close();this.es=null;this.pronta=false;clearTimeout(this.tR);if(!this.ferma)this.tR=setTimeout(()=>this.apri(),Math.min(60000,2000*2**Math.min(5,this.prove++)));this.cambia?.(false)}
  riprova(){if(!this.pronta&&!this.ferma){this.prove=0;this.apri()}}
  chiudi(){this.ferma=true;this.pronta=false;clearTimeout(this.tR);this.es?.close();this.es=null}
  segna(p,v){if(!p.length){this.t=v&&typeof v==='object'?v:{};return}if(p.some(k=>k==='__proto__'))return;
    if(v===null){let o=this.t;for(const k of p.slice(0,-1)){o=o[k];if(!o||typeof o!=='object')return}delete o[p.at(-1)];return}
    let o=this.t;for(const k of p.slice(0,-1)){if(!Object.hasOwn(o,k)||!o[k]||typeof o[k]!=='object')o[k]={};o=o[k]}o[p.at(-1)]=v}
  arrivo(path,data,patch){const p=String(path).split('/').filter(Boolean);
    if(patch)for(const k in data||{})this.segna([...p,...k.split('/').filter(Boolean)],data[k]);else this.segna(p,data);
    const primo=!p.length&&!patch;if(primo){this.pronta=true;this.prove=0}this.cambia?.(primo)}
  leggi(...p){let o=this.t;for(const k of p){if(!o||typeof o!=='object'||!Object.hasOwn(o,k))return undefined;o=o[k]}return o}
  async manda(metodo,p,v){try{const r=await this.fetch(`${this.radice}/${p.join('/')}.json?print=silent`,{method:metodo,...(v===undefined?{}:{body:JSON.stringify(v)})});return r.ok}catch{return false}}
  metti(p,v){return this.manda('PUT',p,v)}
  unisci(p,v){return this.manda('PATCH',p,v)}
  togli(p){return this.manda('DELETE',p)}
}
