// Regole e calcoli: nessun accesso alla pagina, così un altro sistema di gioco può affiancarsi a D&D.
import{start,apply}from'./superstite.js';
export const AB=[['str','Forza','FOR'],['dex','Destrezza','DES'],['con','Costituzione','COS'],['int','Intelligenza','INT'],['wis','Saggezza','SAG'],['cha','Carisma','CAR']];
export const SK=[['acr','Acrobazia','dex','Acrobatics'],['ani','Addestrare animali','wis','Animal Handling'],['arc','Arcano','int','Arcana'],['atl','Atletica','str','Athletics'],['fur','Furtività','dex','Stealth'],['ind','Indagare','int','Investigation'],['ing','Inganno','cha','Deception'],['inm','Intimidire','cha','Intimidation'],['int','Intrattenere','cha','Performance'],['itu','Intuizione','wis','Insight'],['med','Medicina','wis','Medicine'],['nat','Natura','int','Nature'],['per','Percezione','wis','Perception'],['prs','Persuasione','cha','Persuasion'],['rap','Rapidità di mano','dex','Sleight of Hand'],['rel','Religione','int','Religion'],['sop','Sopravvivenza','wis','Survival'],['sto','Storia','int','History']];
export const EDS={2014:'D&D 5e (2014)',2024:'D&D 5e (2024)'};
export const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const sg=n=>(n<0?'−':'+')+Math.abs(n);
export const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const FULL=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],[4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]];
const nine=a=>Array.from({length:9},(_,i)=>a?.[i]||0);

export function blank(ed='2014'){
  const c={id:uid(),v:1,sys:'dnd',ed,name:'',player:'',species:'',background:'',align:'',xp:0,color:0,pic:'',
    classes:[{id:uid(),name:'',sub:'',l:1}],ab:{str:10,dex:10,con:10,int:10,wis:10,cha:10},saves:[],sk:{},
    hp:{max:null,cur:null,tmp:0},hd:{},death:{s:0,f:0},ac:null,init:null,speed:9,insp:false,exh:0,conds:[],conc:null,
    slots:{max:null,used:nine()},pact:0,ru:{},res:[],spells:[],atk:[],inv:[],coin:{mr:0,ma:0,me:0,mo:0,mp:0},
    prof:'',lang:'',feats:[],log:[],bio:{traits:'',ideals:'',bonds:'',flaws:'',look:'',story:'',allies:'',notes:''}};
  if(ed==='sirene'){start(c);c.saves=['con','wis']}return c;
}
export function repair(c){ // un file salvato da una versione precedente o incompleto resta leggibile
  const b=blank(['2024','sirene'].includes(c.ed)?c.ed:'2014');
  for(const k in b){if(c[k]===undefined||c[k]===null&&b[k]!==null)c[k]=b[k];else if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&typeof c[k]==='object')c[k]={...b[k],...c[k]};else if(Array.isArray(b[k])&&!Array.isArray(c[k]))c[k]=b[k]}
  c.ed=b.ed;c.slots.used=nine(c.slots.used);if(!c.classes.length)c.classes=b.classes;if(c.ed==='sirene')start(c);
  for(const l of [c.classes,c.res,c.atk,c.inv,c.feats,c.log,c.spells])for(const x of l)if(!x.id)x.id=uid();
  return c;
}
export const level=c=>Math.min(20,c.classes.reduce((a,k)=>a+(+k.l||0),0))||1;
export const cls=(c,db)=>c.classes.map(k=>{const n=norm(k.name);const d=db?.classes.find(x=>norm(x.n)===n||norm(x.en)===n);return{...k,d,hd:+k.hd||d?.hd||8,cast:k.cast||d?.cast||(/mistic|arcane trick|eldritch kn/i.test(k.sub||'')&&/guerriero|ladro|fighter|rogue/i.test(k.name)?'third':null),ab:k.ab||d?.ab||'int'}});
export const mod=v=>Math.floor(((+v||10)-10)/2);

function autoSlots(ks,ed){
  const cs=ks.filter(k=>['full','half','third'].includes(k.cast)&&k.l>0);if(!cs.length)return nine();
  let L;
  if(cs.length===1){const k=cs[0],l=+k.l;L=k.cast==='full'?l:k.cast==='half'?(ed==='2014'&&l<2&&!/artefice|artificer/i.test(k.name)?0:Math.ceil(l/2)):l<3?0:Math.ceil(l/3)}
  else L=cs.reduce((a,k)=>a+(k.cast==='full'?+k.l:k.cast==='half'?(ed==='2024'||/artefice|artificer/i.test(k.name)?Math.ceil(k.l/2):Math.floor(k.l/2)):Math.floor(k.l/3)),0);
  return nine(FULL[Math.min(L,20)-1]);
}
const st=(l,...p)=>{let v=0;for(const[a,b]of p)if(l>=a)v=b;return v};
// rest: 's' torna col riposo breve, 'l' col lungo, '1' uno col breve e tutti col lungo
function classRes(k,ed,m){
  const l=+k.l,n=k.d?.en,o=ed==='2014',r=[];const add=(key,name,max,rest)=>max>0&&r.push({k:n+key,n:name,max,rest,auto:1});
  if(n==='Barbarian')l>=20&&o?r.push({k:n+'ira',n:'Ira (illimitata)',max:0,rest:'l',auto:1}):add('ira','Ira',st(l,[1,2],[3,3],[6,4],[12,5],[17,6]),o?'l':'1');
  if(n==='Bard')add('isp','Ispirazione bardica',Math.max(1,m.cha),l>=5?'s':'l');
  if(n==='Cleric')add('inc','Incanalare divinità',o?st(l,[2,1],[6,2],[18,3]):st(l,[2,2],[6,3],[18,4]),o?'s':'1');
  if(n==='Druid')l>=20&&o?r.push({k:n+'for',n:'Forma selvatica (illimitata)',max:0,rest:'s',auto:1}):add('for','Forma selvatica',o?st(l,[2,2]):st(l,[2,2],[6,3],[17,4]),o?'s':'1');
  if(n==='Fighter'){add('rec','Recuperare energie',o?1:st(l,[1,2],[4,3],[10,4]),o?'s':'1');add('imp','Azione impetuosa',st(l,[2,1],[17,2]),'s');add('ind','Indomabile',st(l,[9,1],[13,2],[17,3]),'l')}
  if(n==='Monk'&&l>1)add('ki',o?'Punti ki':'Punti disciplina',l,'s');
  if(n==='Paladin'){add('mani','Imposizione delle mani (PF)',l*5,'l');if(o)add('per','Percezione del divino',1+Math.max(0,m.cha),'l');add('inc','Incanalare divinità',o?st(l,[3,1]):st(l,[3,2],[11,3]),o?'s':'1')}
  if(n==='Ranger'&&!o)add('nem','Marchio del cacciatore gratuito',st(l,[1,2],[5,3],[9,4],[13,5],[17,6]),'l');
  if(n==='Sorcerer'&&l>1)add('str','Punti stregoneria',l,'l');
  if(n==='Wizard')add('rec','Recupero arcano',1,'l');
  if(n==='Warlock')for(const[a,b]of[[11,6],[13,7],[15,8],[17,9]])if(l>=a)add('arc'+b,`Arcanum mistico (${b}°)`,1,'l');
  return r;
}
// PF in più salendo di un livello nella classe k: Robustezza nanica e Resilienza draconica (2024)
const nano=c=>/^(nano|dwarf)/.test(norm(c.species))?1:0;
export const hpLv=(c,k)=>c.ed!=='2024'?0:nano(c)+(!draco(k)||+k.l<2?0:+k.l===2?3:1);
const draco=k=>/^(stregone|sorcerer)$/.test(norm(k.name))&&/dracon/.test(norm(k.sub));
export function derive(c,db){
  const lv=level(c),pb=2+Math.floor((lv-1)/4),m={},ks=cls(c,db);
  for(const[a]of AB)m[a]=mod(c.ab[a]);
  const has=s=>ks.some(k=>k.d?.en===s&&k.l>0);
  const jack=ks.some(k=>k.d?.en==='Bard'&&k.l>=2),ex=c.ed==='2014'?0:-2*c.exh;
  const saves=Object.fromEntries(AB.map(([a])=>[a,m[a]+(c.saves.includes(a)?pb:0)+ex]));
  const sk=Object.fromEntries(SK.map(([k,,a])=>[k,m[a]+(c.sk[k]===2?2*pb:c.sk[k]===1?pb:c.sk[k]===.5||jack?Math.floor(pb/2):0)+ex]));
  const eq=c.inv.filter(i=>i.eq),arm=eq.find(i=>i.a?.b),sh=eq.find(i=>i.a?.sh);
  let ac=arm?arm.a.b+Math.min(m.dex,arm.a.dx)+(+arm.bon||0):10+m.dex;
  if(arm&&arm.a.dx===0)ac=arm.a.b+(+arm.bon||0);
  if(!arm&&has('Barbarian'))ac=Math.max(ac,10+m.dex+m.con);
  if(!arm&&!sh&&has('Monk'))ac=Math.max(ac,10+m.dex+m.wis);
  const n24=c.ed==='2024',tal=(...n)=>n24&&c.feats.some(f=>n.includes(norm(f.n)));
  if(!arm&&n24&&ks.some(k=>k.l>=3&&draco(k)))ac=Math.max(ac,10+m.dex+m.cha);if(arm&&tal('difesa','defense'))ac++;
  if(sh)ac+=2+(+sh.bon||0);
  let hp=0;ks.forEach((k,i)=>{hp+=k.l*(k.hd/2+1+m.con)+(i?0:k.hd/2-1)});if(n24)for(const k of ks)hp+=k.l*(nano(c)+(k.l>=3&&draco(k)?1:0));hp=Math.max(lv,hp);for(const r of c.res)if(r.pb)r.max=pb;
  const auto=autoSlots(ks,c.ed),slots=nine((c.slots.max||auto).map((v,i)=>v??auto[i]));
  const wl=ks.find(k=>k.cast==='pact'),pact=wl&&wl.l?{l:Math.min(5,Math.ceil(wl.l/2)),max:st(wl.l,[1,1],[2,2],[11,3],[17,4])}:null;
  const casters=ks.filter(k=>k.cast&&k.l).map(k=>{const i=Math.min(20,k.l)-1,d=k.d,o={n:k.name,ab:k.ab,dc:8+pb+m[k.ab],atk:pb+m[k.ab]+ex,ct:d?.ct?.[i]};
    if(d?.kn)o.kn=d.kn[i];else if(d?.pp)o.pp=d.pp[i];else if(d)o.pp=Math.max(1,m[k.ab]+(k.cast==='half'?Math.floor(k.l/2):+k.l));return o});
  const kg=c.inv.reduce((a,i)=>a+(+i.kg||0)*(+i.q||0),0)+Object.values(c.coin).reduce((a,b)=>a+(+b||0),0)*.01;
  const res=[...ks.flatMap(k=>k.d?classRes(k,c.ed,m):[]).map(r=>({...r,used:Math.min(r.max,c.ru[r.k]||0)})),...c.res];
  const ft=db?ks.flatMap(k=>k.d?db.features.filter(f=>f.cl===k.d.n&&f.l<=k.l&&!f.opt&&(!f.sub||norm(f.sub)===norm(k.sub))):[]):[];
  const atk=[...eq.filter(i=>i.w&&i.us!==0).map(i=>{const a=i.w.r?'dex':i.w.f?(m.dex>m.str?'dex':'str'):'str',b=+i.bon||0,t=m[a]+b;return{n:i.n,hit:m[a]+pb+b+ex+(i.w.r&&tal('tiro','archery')?2:0),dmg:`${i.w.d}${t?(t<0?'-':'+')+Math.abs(t):''} ${i.w.t||''}`.trim(),x:i.w.pr,auto:1,iv:i.id}}),...c.atk];
  const spd=c.ed==='2024'?Math.max(0,(+c.speed||0)-1.5*c.exh):c.exh>=5?0:c.exh>=2?(+c.speed||0)/2:+c.speed||0;
  const O={lv,pb,m,ks,saves,sk,ac:c.ac??ac,acAuto:ac,hpAuto:hp,hpMax:c.hp.max??hp,init:c.init??m.dex+(jack&&c.ed==='2014'?Math.floor(pb/2):0)+(tal('allerta','alert')?pb:0)+ex,pass:10+sk.per,slots,auto,pact,casters,kg:Math.round(kg*100)/100,cap:(+c.ab.str||10)*7.5,res,ft,atk,spd,hdice:ks.filter(k=>k.l>0).map(k=>({id:k.id,n:k.name,d:k.hd,max:+k.l,used:Math.min(+k.l,c.hd[k.id]||0)}))};
  return c.ed==='sirene'?apply(c,O,db):O;
}
export const cur=(c,D)=>Math.max(0,Math.min(D.hpMax,c.hp.cur??D.hpMax));
export function damage(c,D,n){let r=n;const t=Math.min(c.hp.tmp||0,r);c.hp.tmp=(c.hp.tmp||0)-t;r-=t;const h=cur(c,D);
  if(h===0&&r>0)c.death.f=Math.min(3,c.death.f+1);
  c.hp.cur=Math.max(0,h-r);const dead=h>0&&r-h>=D.hpMax;if(dead)c.death.f=3;
  const conc=c.conc;if(c.hp.cur===0)c.conc=null;return{dead,down:h>0&&c.hp.cur===0,dc:conc&&c.hp.cur>0?Math.max(10,Math.floor(n/2)):0,lost:conc&&c.hp.cur===0?conc:null}}
export function heal(c,D,n){const h=cur(c,D);c.hp.cur=Math.min(D.hpMax,h+n);if(c.hp.cur>0)c.death={s:0,f:0}}
export function shortRest(c,D){for(const r of D.res){const back=r.rest==='s'?r.used:r.rest==='1'?Math.min(1,r.used):0;if(!back)continue;if(r.auto)c.ru[r.k]=r.used-back;else r.used-=back}c.pact=0}
export function longRest(c,D){
  c.hp.cur=D.hpMax;c.hp.tmp=0;c.death={s:0,f:0};c.slots.used=nine();c.pact=0;c.conc=null;c.exh=Math.max(0,c.exh-1);c.ru=Object.fromEntries(D.res.filter(r=>r.auto&&r.rest==='n').map(r=>[r.k,r.used]));for(const r of c.res)if(r.rest!=='n')r.used=0;
  let back=c.ed!=='2014'?99:Math.max(1,Math.floor(D.lv/2));for(const h of [...D.hdice].sort((a,b)=>b.d-a.d)){const x=Math.min(back,h.used);c.hd[h.id]=h.used-x;back-=x}
}
export const die=n=>1+Math.floor(Math.random()*n);
export function rollExpr(s){ // "2d6+3 taglienti" → {tot, txt}
  const m=String(s).replace(/−/g,'-').match(/\d*d\d+(\s*[+-]\s*(\d*d\d+|\d+))*/i);if(!m)return null;let tot=0;const parts=[];
  for(const[,g,t]of m[0].replace(/\s/g,'').matchAll(/([+-]?)(\d*d\d+|\d+)/gi)){const q=g==='-'?-1:1;if(/d/i.test(t)){const[a,b]=t.toLowerCase().split('d'),r=Array.from({length:Math.min(+a||1,60)},()=>die(+b));tot+=q*r.reduce((x,y)=>x+y,0);parts.push((g||'')+'('+r.join('+')+')')}else{tot+=q*+t;parts.push(g+t)}}
  return{tot:Math.max(0,tot),txt:parts.join(' ')};
}
