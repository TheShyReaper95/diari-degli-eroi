// Regole di «Dopo le Sirene» (D&D 5e 2024 senza magia, con sopravvivenza). Nessun accesso alla pagina.
const md=v=>Math.floor(((+v||10)-10)/2),nid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
export const PX=[0,2,4,7,10,14,19];
export const pxLevel=x=>PX.filter(v=>(+x||0)>=v).length;
export const TEN=['Crollo','Al limite','Scosso','Scosso','Teso','Teso','Lucido'],FAT=['Riposato','','Stanco','Sfinito','Collasso'];
export const UN={A:'Acqua',C:'Cibo',P:'Parti',M:'Cura',E:'Energia'};
export const FER={costole:['Costole','Svantaggio a For e Atletica',2],taglio:['Taglio','1 M entro 3 giorni',0],caviglia:['Caviglia','−3 m di Velocità',2],mano:['Mano','Svantaggio agli attacchi',3],commozione:['Commozione','Svantaggio a Int e Sag',1],cicatrice:['Cicatrice','Resta, e si vede',0],perdita:['Perdita permanente','Ispirazione a ogni sessione',0]};
export const ferOf=r=>['costole','costole','taglio','caviglia','mano','commozione','cicatrice','perdita'][r-1];
export const DADI=[12,10,8,6,4,0];
export const sirBlank=()=>({m:'',a:'',eta:'',job:'',sk:[],ten:6,tmax:6,fat:0,fas:0,luce:0,car:[],tasca:false,esp:0,feb:false,fer:[],fid:{},all:0,pre:0,rip:0,obj:'',perso:''});
export function start(c){c.sys='sirene';c.sir={...sirBlank(),...c.sir};if(!Array.isArray(c.sir.car))c.sir.car=[];if(!Array.isArray(c.sir.fer))c.sir.fer=[];
  c.classes=[{...(c.classes?.[0]||{}),id:c.classes?.[0]?.id||nid(),name:'Superstite',sub:'',l:Math.min(7,+c.classes?.[0]?.l||1)}];return c}

export const cap=c=>5+(c.sir.tasca?1:0);
export const load=c=>c.sir.car.length+c.inv.reduce((a,i)=>a+(i.eq?0:+i.sl||0),0);
export const count=(c,u)=>c.sir.car.filter(x=>x===u).length;
export function spend(c,u){const i=c.sir.car.indexOf(u);if(i<0)return false;c.sir.car.splice(i,1);return true}
export const item=(x,o={})=>({id:nid(),r:x.id,n:x.n,q:1,kg:0,...(x.w&&{w:{...x.w},us:x.us,sl:1}),...(x.a&&{a:x.a,eq:1}),...o});

export function mestiere(c,db,id){const s=c.sir,m=db.mest.find(x=>x.id===id),old=db.mest.find(x=>x.id===s.m);
  for(const k of s.sk)delete c.sk[k];s.sk=[];s.m=m?.id||'';
  if(m){for(const k of m.sk)if(!c.sk[k]){c.sk[k]=1;s.sk.push(k)}}
  c.speed=m?.v||9;
  const line=x=>`Armi semplici.${x.pr?` ${x.pr[0].toUpperCase()+x.pr.slice(1)}.`:''} Attrezzo: ${x.at}.`;
  if(!c.prof||old&&c.prof===line(old))c.prof=m?line(m):''}
export function pronto(c,db,p){start(c);Object.assign(c,{name:p.n,ab:Object.fromEntries(['str','dex','con','int','wis','cha'].map((k,i)=>[k,p.ab[i]])),saves:['con','wis']});
  c.sir.eta=p.eta;c.sir.job=p.job;c.sir.a=p.a;mestiere(c,db,p.m);c.bio.story=p.vita;c.bio.traits=p.tratto;
  const add=(n,us)=>{const x=db.items.find(i=>i.n===n&&i.w)||{id:'',n,w:us===6?{d:'1d4',t:'perforanti',f:1,pr:'Silenziosa'}:{d:'1d4',t:'contundenti',f:0,pr:'Sorda'},us};c.inv.push(item(x,{eq:1,us}))};
  p.w?add(p.w,12):add('Coltello da cucina',12);add(p.b,6);
  for(const q of p.eq){const coat=q[0]==='*';c.inv.push({id:nid(),n:coat?q.slice(1):q,q:1,kg:0,...(coat&&{a:{p:1},eq:1})})}return c}

// aggiunge ai valori D&D quello che mestiere, abitudine, corpo e mente cambiano
export function apply(c,D,db){const s=c.sir,m=db?.mest.find(x=>x.id===s.m),a=db?.abit.find(x=>x.id===s.a),L=load(c),ef=[],dis={sk:{},ab:{},sv:{},atk:0};
  const has=k=>s.fer.some(f=>f.k===k),sk=(...k)=>k.forEach(x=>dis.sk[x]=1),CH=['ing','inm','int','prs'],W=['ani','itu','med','per','sop'],N=['arc','ind','nat','rel','sto'];
  if(s.ten===1)ef.push('**Al limite.** Svantaggio ai TS Sag e alle prove di Car. Al primo pericolo della scena tira 1d6: con 1 resti bloccato un round.');
  else if(s.ten===2||s.ten===3)ef.push('**Scosso.** Svantaggio ai TS Sag e alle prove di Car.');else if(!s.ten)ef.push('**Crollo.** Sei fuori scena fino a domenica.');else if(s.ten===6)ef.push('**Lucido.** Puoi ripetere un TS Sag a sessione.');
  if(s.ten<=3){dis.sv.wis=1;dis.ab.cha=1;sk(...CH)}
  if(s.fat>=3){ef.push('**Sfinito.** Svantaggio a tutte le prove, niente uccisioni silenziose.');for(const k of['str','dex','con','int','wis','cha'])dis.ab[k]=1;sk(...CH,...W,...N,'acr','fur','rap','atl')}
  else if(s.fat===2){ef.push('**Stanco.** Svantaggio a Furtività.');sk('fur')}else if(!s.fat)ef.push('**Riposato.** +1d4 a una prova nella giornata.');
  if(c.exh)ef.push(`**Indebolimento ${c.exh}.** −${2*c.exh} a ogni d20 e −${String(1.5*c.exh).replace('.',',')} m, già contati.`);
  if(has('costole')){ef.push('**Costole.** Svantaggio a For e Atletica.');dis.ab.str=1;sk('atl')}
  if(has('mano')){ef.push('**Mano.** Svantaggio agli attacchi.');dis.atk=1}
  if(has('commozione')){ef.push('**Commozione.** Svantaggio a Int e Sag.');dis.ab.int=dis.ab.wis=1;sk(...N,...W)}
  if(s.fer.some(f=>f.k==='taglio'))ef.push('**Taglio.** Serve 1 M entro 3 giorni.');
  let v=+c.speed||0;if(has('caviglia')){ef.push('**Caviglia.** −3 m, già contati.');v-=3}
  if(L>=5){ef.push('**Carico pieno.** −1,5 m, già contati.');v-=1.5}
  if(m?.id==='custode'&&L>=4){ef.push('**Schiena del custode.** Svantaggio ad Acrobazia e Furtività per il carico.');sk('acr','fur')}
  for(const x of[m,a])if(x?.sv)sk(...x.sv);
  D.spd=Math.max(0,v-1.5*c.exh);if(a?.in&&c.init===null)D.init+=a.in;
  const coat=c.inv.some(i=>i.eq&&i.a?.p)?1:0;D.acAuto+=coat;D.ac=c.ac??D.acAuto;
  for(const x of[m,a])if(x?.r){const k='s'+x.id;D.res.unshift({k,n:x.r[0],max:1,rest:x.r[1],auto:1,used:Math.min(1,c.ru[k]||0)})}
  D.atk=D.atk.map(t=>({...t,us:t.iv?c.inv.find(i=>i.id===t.iv).us:undefined}));
  return Object.assign(D,{dis,ef,load:L,cap:cap(c),mest:m,abit:a,lvPx:pxLevel(c.xp)})}

export function tire(c,n=1){const s=c.sir;s.fat=Math.max(0,s.fat+n);if(s.fat>=4){s.fat=3;c.exh=Math.min(6,c.exh+1);return true}return false}
// Fasce contate dal tavolo: la luce si consuma, la Fatica la segna il Master.
export const FASCE=['Mattina 1/4','Mezzogiorno 2/4','Pomeriggio 3/4','Sera 4/4','Notte'];
export function fasce(c,prima){const s=c.sir,n=s.fas-prima;if(!n)return;if(c.ru.sfumatore)c.ru.sfumatore=0;s.luce=s.fas?Math.max(0,s.luce-Math.max(0,n)):0}
export function fascia(c){const s=c.sir,o=[];s.fas++;if(c.ru.sfumatore)c.ru.sfumatore=0;if(s.luce>0&&!--s.luce)o.push('La luce si spegne.');
  if(s.fas>3)o.push(tire(c)?'Collasso: +1 Indebolimento, Fatica 3.':'Fatica +1.');return o}
// o: {dove:'rif'|'gua'|'fuo'|'sve', a/c:'rif'|'car'|'no'|'str', cal:'si'|'no'}
export function night(c,D,o,rest){const s=c.sir,t=[];for(const[k,u]of[['a','A'],['c','C']])if(o[k]==='car'&&!spend(c,u))o[k]='no';
  const ok=o.a!=='no'&&o.c!=='no',long=ok&&(o.dove==='rif'||o.dove==='gua'),ex=c.exh;
  if(long){rest.long(c,D);c.exh=Math.max(Math.min(ex,s.feb?1:0),ex-1);t.push('Riposo Lungo'+(c.exh<ex?', Indebolimento −1':''))}else{rest.short(c,D);t.push('Solo Riposo Breve')}
  for(const r of D.res)if(r.rest==='a'||r.rest==='f'){if(r.auto)c.ru[r.k]=0;else r.used=0}
  if(!ok){c.exh=Math.min(6,ex+1);t.push(`senza ${[o.a==='no'?'acqua':'',o.c==='no'?'cibo':''].filter(Boolean).join(' e ')}: Indebolimento +1`)}
  if(o.dove==='sve')t.push(tire(c,2)?'Collasso, Indebolimento +1':'Fatica +2');else s.fat=o.dove==='rif'?0:o.dove==='gua'?1:Math.max(0,s.fat-1);
  s.fas=0;s.all=0;const todo=[];
  if(s.esp===1||s.esp===2){todo.push(`TS Cos CD 11 per l’Esposizione, ${s.esp===1?'prima':'seconda'} notte`);s.esp++}
  if(o.cal==='no')todo.push('TS Cos contro il freddo: CD 10 a novembre e dicembre, 13 a gennaio e febbraio, 15 nella settimana del gelo');
  return{t:t.join(', ')+'.',todo}}
// ferite: la Tenuta l'ha già segnata il Master dal tavolo
export function sunday(c,calm,ferite){const s=c.sir,o=[];if(ferite);else if(!s.ten){s.tmax=Math.max(1,s.tmax-1);s.ten=Math.min(2,s.tmax);o.push(`Torni in scena con Tenuta ${s.ten}, massimo ${s.tmax}`)}else if(calm&&s.ten<s.tmax){s.ten++;o.push('Tenuta +1')}
  for(const f of s.fer)if(f.w>0&&!--f.w)f.ok=1;const g=s.fer.filter(f=>f.ok);s.fer=s.fer.filter(f=>!f.ok);if(g.length)o.push('guarisci: '+g.map(f=>FER[f.k][0].toLowerCase()).join(', '));return o.join(', ')}
export function wear(i,r){const k=DADI.indexOf(+i.us);if(r>2||k<0||k>4)return false;i.us=DADI[k+1];return true}
