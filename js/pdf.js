// Legge un PDF (moduli compilabili o testo) e ne ricava una bozza di scheda. Tutto avviene sul dispositivo.
import{AB,SK,blank,norm,uid,mod}from'./rules.js';
import{mestiere,pronto,item}from'./superstite.js';
let lib;
export async function read(file,onp){
  if(!lib){lib=await import('../vendor/pdf.min.js');lib.GlobalWorkerOptions.workerSrc=new URL('../vendor/pdf.worker.min.js',import.meta.url).href}
  const doc=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useSystemFonts:true}).promise;
  const W=[],T=[];
  for(let p=1;p<=Math.min(doc.numPages,40);p++){
    onp?.(p,doc.numPages);const pg=await doc.getPage(p);
    for(const a of await pg.getAnnotations()){if(a.subtype!=='Widget'||!a.fieldName)continue;
      const[x0,y0,x1,y1]=a.rect;let v=a.fieldValue;if(Array.isArray(v))v=v.join(', ');
      if(a.checkBox||a.radioButton)W.push({p,k:a.fieldName,chk:1,on:!!v&&v!=='Off'&&(a.checkBox||v===a.buttonValue),x0,y0,x1,y1});
      else W.push({p,k:a.fieldName,v:String(v??'').replace(/\r\n?/g,'\n').trim(),x0,y0,x1,y1})}
    let last=null;
    for(const i of (await pg.getTextContent()).items){if(!i.str?.trim()){continue}
      const h=Math.abs(i.transform[3])||i.height||8,x=i.transform[4],y=i.transform[5];
      // unisce i frammenti vicini della stessa riga
      if(last&&last.p===p&&Math.abs(last.y-y)<1.5&&x-last.x1<h*.35&&x-last.x1>-2){last.s+=(x-last.x1>h*.12&&!/\s$/.test(last.s)?' ':'')+i.str;last.x1=x+i.width}
      else T.push(last={p,s:i.str,x,y,x1:x+i.width,h})}
  }
  T.forEach(t=>t.s=t.s.replace(/\s+/g,' ').trim());
  const rows=[];for(const t of [...T].sort((a,b)=>a.p-b.p||b.y-a.y||a.x-b.x)){const r=rows.at(-1);r&&r.p===t.p&&Math.abs(r.y-t.y)<3?r.t.push(t):rows.push({p:t.p,y:t.y,t:[t]})}
  const text=rows.map(r=>r.t.sort((a,b)=>a.x-b.x).map(t=>t.s).join('  ')).join('\n');
  return{W,T,text,pages:doc.numPages};
}
const L={ // chiave: [nomi normalizzati di campo o etichetta]
  name:/^(charactername|nomedelpersonaggio|nomepersonaggio|nomepg|personaggio)\d*$/,player:/^(playername|nomedelgiocatore|nomegiocatore|giocatore|player)$/,
  cls:/^(classlevel|classeelivello|classelivello|classe?i?|class|classandlevel|classes)$/,lvl:/^(level|livello|lv|liv|charlevel)$/,sub:/^(subclass|sottoclasse|archetipo)$/,
  species:/^(race|razza|species|specie)$/,background:/^(background|backgrnd|trascorsi)$/,align:/^(alignment|allineamento)$/,xp:/^(xp|experiencepoints|puntiesperienza|pe|px|exp)$/,
  hpm:/^(hpmax|maxhp|hitpointmaximum|puntiferitamassimi|massimopuntiferita|massimodeipuntiferita|pfmax|pfmassimi|puntiferitamax|hitpointsmax|puntiferita|hitpoints|hp|pf)$/,hpc:/^(hpcurrent|currenthp|currenthitpoints|puntiferitaattuali|pfattuali|hitpointscurrent)$/,hpt:/^(hptemp|temphp|temporaryhitpoints|puntiferitatemporanei|pftemporanei|pftemp)$/,
  ac:/^(ac|armorclass|classearmatura|ca)$/,init:/^(initiative|init|iniziativa)$/,speed:/^(speed|velocita)$/,pb:/^(profbonus|proficiencybonus|bonusdicompetenza|bonuscompetenza)$/,
  traits:/^(personalitytraits?|tratticaratteriali|trattodellapersonalita|trattidellapersonalita|personalita)$/,ideals:/^(ideals?|ideali|ideale)$/,bonds:/^(bonds?|legami|legame)$/,flaws:/^(flaws?|difetti|difetto)$/,
  lang:/^(proficiencieslang|proficienciesandlanguages|otherproficiencieslanguages|competenzeelinguaggi|altrecompetenzeelinguaggi|altrecompetenzelinguaggi|linguaggi|languages|lingue)$/,
  equip:/^(equipment|equipaggiamento|inventario|inventory|zaino)\d*$/,feat:/^(featuresandtraits|featurestraits\d*|feattraits|privilegietratti|privilegi|additionalfeaturestraits|altriprivilegietratti|classfeatures|speciestraits|feats|talenti)\d*$/,
  story:/^(backstory|characterbackstory|storiadelpersonaggio|storia)$/,allies:/^(allies|alliesorganizations|alleatieorganizzazioni|alleati)$/,look:/^(appearance|aspetto|characterappearance|aspettodelpersonaggio)$/,treasure:/^(treasure|tesoro)$/,notes:/^(notes|additionalnotes\d*|note)\d*$/,
  mr:/^(cp|mr)$/,ma:/^(sp|ma)$/,me:/^(ep|me)$/,mo:/^(gp|mo)$/,mp:/^(pp|mp)$/};
const ABN={str:/^(str|strength|for|forza|strscore|strengthscore)$/,dex:/^(dex|dexterity|des|destrezza|dexscore|dexterityscore)$/,con:/^(con|constitution|cos|costituzione|conscore|constitutionscore)$/,int:/^(int|intelligence|intelligenza|intscore|intelligencescore)$/,wis:/^(wis|wisdom|sag|saggezza|wisscore|wisdomscore)$/,cha:/^(cha|charisma|car|carisma|chascore|charismascore)$/};
const NUM=new Set(['lvl','xp','hpm','hpc','hpt','ac','init','speed','pb','mr','ma','me','mo','mp']);
const key=s=>{const n=norm(s);for(const k in L)if(L[k].test(n))return k;for(const k in ABN)if(ABN[k].test(n))return'ab.'+k;return null};
const num=s=>{const m=String(s??'').replace(/−|–/g,'-').replace(/(\d)[.' ](\d{3})\b/g,'$1$2').match(/[+-]?\d+([.,]\d+)?/);return m?parseFloat(m[0].replace(',','.')):null};
const skOf=s=>{const n=norm(String(s).replace(/\(.*$/,''));return SK.find(([,i,,e])=>norm(i)===n||norm(e)===n)?.[0]};
const abOf=s=>{const n=norm(String(s).replace(/\(.*$/,''));return Object.keys(ABN).find(k=>ABN[k].test(n))};

export function finder(list){const m=new Map();for(const x of list){m.set(norm(x.n),x);if(x.en&&!m.has(norm(x.en)))m.set(norm(x.en),x);const z=norm(x.n.replace(/,.*$/,''));if(!m.has(z))m.set(z,x)}
  return s=>{const c=String(s).replace(/\[.*?\]|\((r|c|ritual[ei]?|conc\w*)\)/gi,'').trim();return m.get(norm(c))||m.get(norm(c.replace(/\(.*?\)/g,'')))||m.get(norm(c.replace(/^(melf|mordenkainen|bigby|tasha|otto|leomund|tenser|drawmij|nystul|evard|otiluke|rary|hadar)['’]?s?\s+/i,'').replace(/\s+d[ie]\s+(melf|mordenkainen|bigby|tasha|otto|leomund|tenser|drawmij|nystul|evard|otiluke|rary)$/i,'')))}}

function classes(s,lvl,dbs){
  const all=new Map();for(const d of dbs)for(const c of d.classes){all.set(c.n.toLowerCase(),c.n);all.set(c.en.toLowerCase(),c.n)}
  for(const[a,b]of[['artefice','Artefice'],['artificer','Artefice'],['rodomonte','Ladro']])all.set(a,b);
  const out=[];const re=new RegExp(`(?:(\\d{1,2})\\s*[°º]?\\s*(?:livello|level|liv\\.?|lv\\.?)?\\s*)?\\b(${[...all.keys()].join('|')})\\b\\s*(?:\\(([^)\\d]+)\\))?[^\\d/,;+]{0,24}?(\\d{1,2})?(?=\\D|$)`,'gi');
  for(const m of s.matchAll(re)){const n=all.get(m[2].toLowerCase());if(!out.some(o=>o.name===n))out.push({id:uid(),name:n,sub:(m[3]||'').trim(),l:Math.min(20,+(m[4]||m[1])||0)})}
  if(out.length===1&&!out[0].l)out[0].l=Math.min(20,lvl||num(s)||1);out.forEach(o=>o.l=o.l||1);
  for(const o of out){const t=norm(s+' '+o.sub);const sb=dbs.flatMap(d=>d.subs).find(x=>x.cl===o.name&&(t.includes(norm(x.n))||t.includes(norm(x.en))));if(sb)o.sub=sb.n}
  return out;
}
export function guessEd(r){return/heroic inspiration|ispirazione eroica|weapon mastery|padronanza d.arm|\bspecies\b|\bspecie\b|5\.2\.1|\b5\.5e?\b|class features[\s\S]*species traits/i.test(r.text+' '+r.W.map(w=>w.k).join(' '))?'2024':'2014'}

export function draft(r,dbs){ // dbs: {2014,2024}
  const ed=guessEd(r),db=dbs[ed],D=[db,dbs[ed==='2014'?'2024':'2014']],c=blank(ed),F={},src={},miss=[];
  const put=(k,v)=>{if(v===''||v==null)return;if(NUM.has(k)||k.startsWith('ab.')){if(num(v)===null)return}else if(!/[\p{L}\d]/u.test(v))return;
    if(['feat','equip','notes'].includes(k)){F[k]=F[k]?F[k]+'\n'+v:v}else if(F[k]===undefined)F[k]=v};
  const near=(w,f,max=60)=>{let b=null,bd=max;const cx=(w.x0+w.x1)/2;for(const t of r.T){if(t.p!==w.p||!f(t))continue;const dx=Math.max(0,t.x-w.x1,w.x0-t.x1),dy=Math.max(0,t.y-w.y1,w.y0-t.y-t.h);const d=dx+dy+Math.abs((t.x+t.x1)/2-cx)*.05;if(d<bd){bd=d;b=t}}return b};
  // 1. campi compilabili, riconosciuti dal nome e poi dall'etichetta vicina
  const spells=[],weapons=[],eqn=[],skv={},sav={},prof={},svp=new Set();let used=new Set();
  for(const w of r.W){const n=norm(w.k);
    if(w.chk){if(!w.on)continue;const t=near(w,t=>Math.abs(t.y-w.y0)<8&&t.x>=w.x1-2&&(skOf(t.s)||abOf(t.s)),95);
      const m=w.k.match(/^Check Box (\d+)$/i),i=m?+m[1]:0;const s=t&&skOf(t.s),a=t&&abOf(t.s);
      if(s)prof[s]=1;else if(a)svp.add(a);
      else if(i>=23&&i<=40)prof[[...SK].sort((x,y)=>x[3]<y[3]?-1:1)[i-23][0]]=1;else if(i===11)svp.add('str');else if(i>=18&&i<=22)svp.add(['dex','con','int','wis','cha'][i-18]);
      continue}
    if(!w.v)continue;let m;
    if(m=n.match(/^(.+)prof$/)){const s=skOf(m[1])||SK.find(x=>norm(x[3]).startsWith(m[1]))?.[0],a=abOf(m[1]);if(/^[•●xpe✓✔]/i.test(w.v)){if(a)svp.add(a);else if(s)prof[s]=/^e/i.test(w.v)?2:1}continue}
    if(m=n.match(/^st(.+)$/)){const a=abOf(m[1]);if(a){sav[a]=num(w.v);continue}}
    if(/^(spells?\d+|spellname\d+|incantesim[oi]\d+|trucchett[oi]\d+)$/.test(n)){spells.push({s:w.v,w});continue}
    if(/^(wpnname|weaponname|nomearma|arma|attackname)\d*$/.test(n)){weapons.push({n:w.v,i:+(n.match(/\d+$/)?.[0]||1)});continue}
    if(m=n.match(/^(?:wpn|weapon|arma)(\d+)?(atkbonus|attackbonus|bonus|damage|danni|dmg)(\d+)?$/)){(F.wx??={})[(m[1]||m[3]||1)+(/^(d)/.test(m[2])?'d':'h')]=w.v;continue}
    if(m=n.match(/^eqname(\d+)$/)){const g=x=>r.W.find(q=>norm(q.k)===x+m[1])?.v;eqn.push({n:w.v,q:num(g('eqqty'))||1,kg:Math.round((num(g('eqweight'))||0)*50)/100});continue}
    if(/^spellcastingability/.test(n)||/^spell(savedc|atkbonus|castingclass)/.test(n)||/^(slots|spellslot|spellheader|spellprepared|spellsource|spellrange|spellduration|spellnotes|spellpage|spellcomponents|spellcasting|spellatkhit|eqqty|eqweight)/.test(n))continue;
    if(m=n.match(/^(str|dex|con|int|wis|cha|for|des|cos|sag|car)(mod|modificatore)$/)){F['md.'+abOf(m[1])]=num(w.v);continue}
    const s=skOf(w.k)||(n.length>4&&SK.find(x=>norm(x[3]).startsWith(n))?.[0]);if(s){skv[s]=num(w.v);continue}
    if(['age','eta','height','altezza','weight','peso','eyes','occhi','skin','carnagione','hair','capelli','gender','size'].includes(n)){const it={age:'Età',height:'Altezza',weight:'Peso',eyes:'Occhi',skin:'Carnagione',hair:'Capelli',gender:'Genere',size:'Taglia'}[n]||w.k;F.lk=(F.lk?F.lk+' · ':'')+it+': '+w.v;continue}
    let k=key(w.k);
    if(!k){const t=near(w,t=>key(t.s),30);k=t&&key(t.s)}
    if(k){put(k,w.v);used.add(w)}
  }
  // 2. testo: "etichetta valore" sulla stessa riga, tabelle, poi vicinanza sulla pagina
  const X=r.text.replace(/−|–/g,'-');
  const form=r.W.some(w=>w.v);
  const get=(k,re)=>{if(F[k]!==undefined)return;const m=X.match(re);if(m)put(k,m[1])};
  if(!form||F['ab.str']===undefined){
    const row=X.match(/(?:FOR|STR)\w*\s+(?:DES|DEX)\w*\s+(?:COS|CON)\w*\s+INT\w*\s+(?:SAG|WIS)\w*\s+(?:CAR|CHA)\w*[^\d]*((?:\d{1,2}(?:\s*\([+-]?\d+\))?\s*){6})/i);
    if(row)row[1].replace(/\([^)]*\)/g,'').trim().split(/\s+/).slice(0,6).forEach((v,i)=>put('ab.'+AB[i][0],v));
    for(const[a,it,sh]of AB){const en={str:'strength|str',dex:'dexterity|dex',con:'constitution|con',int:'intelligence|int',wis:'wisdom|wis',cha:'charisma|cha'}[a];get('ab.'+a,new RegExp(`(?:^|[^\\p{L}])(?:${it}|${sh}|${en})\\.? ?[:=]? ?(\\d{1,2})(?![\\d+])(?!\\s*(?:danni|piedi|ft))`,'imu'))}
  }
  if(!form){
    get('name',/(?:nome(?: del)? personaggio|character name|^nome|^name)\s*[:]\s*([^\n]+?)(?:\s{2,}|\n|$)/im);
    get('cls',/(?:classe(?: e livello| & livello)?|class(?: (?:&|and) level)?)\s*:\s*([^\n]+?)(?:\s{2,}|\n|$)/i);get('lvl',/(?:livello|level)\s*[:]?\s*(\d{1,2})/i);
    get('species',/(?:razza|race|specie|species)\s*:\s*([^\n]+?)(?:\s{2,}|\n|$)/i);get('background',/background\s*:\s*([^\n]+?)(?:\s{2,}|\n|$)/i);get('align',/(?:allineamento|alignment)\s*:\s*([^\n]+?)(?:\s{2,}|\n|$)/i);get('player',/(?:giocatore|player(?: name)?)\s*:\s*([^\n]+?)(?:\s{2,}|\n|$)/i);
    get('ac',/(?:classe armatura|armor class|\bCA|\bAC) ?(?:\(CA\))? ?[:=]? ?(\d{1,2})\b/);get('hpm',/(?:punti ferita(?: massimi)?|hit points(?: maximum)?|\bPF(?: max| massimi)?|\bHP) ?(?:\(PF\))? ?[:=]? ?(\d{1,3})\b/i);
    get('init',/(?:iniziativa|initiative) ?[:=]? ?([+-]?\d{1,2})/i);get('speed',/(?:velocit[àa]|speed) ?[:=]? ?(\d+(?:[.,]\d)?\s*(?:m|ft|piedi)?)/i);get('pb',/(?:bonus (?:di )?competenza|proficiency bonus) ?[:=]? ?(\+?\d)/i);
    for(const k of['traits','ideals','bonds','flaws','lang','equip']){const lab={traits:'tratti caratteriali|personality traits?',ideals:'ideali?|ideals?',bonds:'legam[ei]|bonds?',flaws:'difett[oi]|flaws?',lang:'(?:altre )?competenze e linguaggi|linguaggi|lingue|languages',equip:'equipaggiamento|equipment|inventario'}[k];get(k,new RegExp(`(?:^|\\n)\\s*(?:${lab})\\s*:\\s*([^\\n]+(?:\\n(?![^\\n:]{2,40}:)[^\\n]+){0,14})`,'i'))}
    const isv=(k,s)=>NUM.has(k)?/^[+-]?\d+([.,]\d+)?\s*(m|ft\.?|piedi|metri)?$/i.test(s.trim()):k.startsWith('ab.')?/^\d{1,2}$/.test(s.trim()):!key(s)&&!skOf(s)&&!abOf(s)&&/\p{L}{2}/u.test(s);
    // caratteristiche: i sei valori stanno tutti alla stessa distanza dalla propria etichetta
    const la=AB.map(([a])=>r.T.filter(t=>abOf(t.s)===a)),va=r.T.filter(t=>/^\d{1,2}$/.test(t.s)&&+t.s>=3&&+t.s<=30),mid=t=>(t.x+t.x1)/2;let best=null;
    for(const l0 of la.flat())for(const v0 of va){const dx=mid(v0)-mid(l0),dy=v0.y-l0.y,d=Math.hypot(dx,dy);if(v0.p!==l0.p||d>95)continue;
      const hit=la.map(ls=>{for(const l of ls){const v=va.find(v=>v.p===l.p&&Math.abs(mid(v)-mid(l)-dx)<16&&Math.abs(v.y-l.y-dy)<5);if(v)return v}}),n=new Set(hit.filter(Boolean)).size;
      if(n>=4&&(!best||n>best.n||n===best.n&&d<best.d))best={n,d,hit}}
    if(best&&AB.filter(([a])=>F['ab.'+a]!==undefined).length<6)AB.forEach(([a],i)=>{if(best.hit[i])F['ab.'+a]=best.hit[i].s});
    for(const t of r.T){const k=key(t.s);if(!k||F[k]!==undefined||['feat','equip','lang','notes','story','allies','treasure'].includes(k))continue;
      const lim=k.startsWith('ab.')?48:NUM.has(k)?45:34;let b=null,bd=lim;
      for(const v of r.T){if(v===t||v.p!==t.p||!isv(k,v.s))continue;const dx=Math.max(0,v.x-t.x1,t.x-v.x1),dy=Math.abs(v.y-t.y);if(k.startsWith('ab.')&&dx>(dy<3?45:14))continue;const d=dx*1.2+dy-(k.startsWith('ab.')?v.h*.8:0);if(d<bd){bd=d;b=v}}
      if(b)put(k,b.s)}
  }
  for(const t of r.T){const s=skOf(t.s);if(!s||skv[s]!==undefined)continue;let b=null,bd=45;for(const v of r.T){if(v.p!==t.p||Math.abs(v.y-t.y)>4||!/^[+-−]?\s?\d{1,2}$/.test(v.s))continue;const d=Math.max(0,v.x-t.x1,t.x-v.x1);if(d<bd){bd=d;b=v}}if(b)skv[s]=num(b.s)}
  if(!form&&F.equip){const l=F.equip.split('\n'),i=l.findIndex((x,j)=>j&&(/^[^a-zà-ÿ]{5,}$/.test(x.trim())||key(x)||/^(incantesimi|spells|trucchetti|cantrips|privilegi|tratti|note)\b/i.test(x)));if(i>0)F.equip=l.slice(0,i).join('\n')}
  // 3. scheda
  const S=k=>F[k]===undefined?'':String(F[k]).trim();
  c.name=S('name').slice(0,80);c.player=S('player');c.background=S('background');c.align=S('align');c.xp=num(F.xp)||0;
  const sp=D.flatMap(d=>d.species),fs=finder(sp),sx=S('species');c.species=fs(sx)?.n||sx;
  const ks=classes(S('cls')+(S('sub')?` (${S('sub')})`:''),num(F.lvl),D);if(ks.length)c.classes=ks;else if(S('cls'))c.classes=[{id:uid(),name:S('cls').replace(/\s*\d+.*$/,''),sub:S('sub'),l:num(F.lvl)||num(F.cls)||1}];
  else{const k=classes(X.slice(0,1500),num(F.lvl),D)[0];if(k){c.classes=[k];}}
  for(const[a]of AB){let v=num(F['ab.'+a]);const o=num(F['md.'+a]);if(v===null&&o!==null)v=o;if(v!==null&&o!==null&&v<=5&&o>=6&&mod(o)===v)v=o;if(v!==null&&v>=1&&v<=30)c.ab[a]=v}
  const lv=c.classes.reduce((a,k)=>a+k.l,0),pb=num(F.pb)||2+Math.floor((lv-1)/4);
  c.sk=prof;for(const s in skv){if(skv[s]===null)continue;const a=SK.find(x=>x[0]===s)[2],d=skv[s]-mod(c.ab[a]);if(d===2*pb)c.sk[s]=2;else if(d===pb&&!c.sk[s])c.sk[s]=1}
  for(const a in sav)if(sav[a]!==null&&sav[a]-mod(c.ab[a])===pb)svp.add(a);
  c.saves=[...svp];if(!c.saves.length){const k=db.classes.find(x=>x.n===c.classes[0].name);if(k)c.saves=[...k.sv]}
  if(F.hpm!==undefined)c.hp.max=num(F.hpm);if(F.hpc!==undefined)c.hp.cur=num(F.hpc);c.hp.tmp=num(F.hpt)||0;
  if(F.ac!==undefined)c.ac=num(F.ac);if(F.init!==undefined&&num(F.init)!==mod(c.ab.dex))c.init=num(F.init);
  if(F.speed!==undefined){const v=num(F.speed);c.speed=/m\b|metri/i.test(F.speed)||v<20&&!/ft|piedi/i.test(F.speed)?v:v/5*1.5}
  for(const k of['mr','ma','me','mo','mp'])c.coin[k]=num(F[k])||0;
  for(const k of['traits','ideals','bonds','flaws','story','allies'])c.bio[k]=S(k);c.bio.look=[S('look'),F.lk].filter(Boolean).join('\n');c.bio.notes=S('notes');
  c.lang=S('lang');if(S('feat'))c.feats.push({id:uid(),n:'Privilegi e tratti dal PDF',x:S('feat')});
  const fi=finder(db.items),it=(n,q,kg)=>{const x=fi(n);c.inv.push(x?{id:uid(),r:x.id,n:x.n,q,kg:x.kg||kg||0,...(x.w&&{w:x.w}),...(x.a&&{a:x.a})}:{id:uid(),n,q,kg:kg||0})};
  for(const w of weapons){const g=F.wx||{};c.atk.push({id:uid(),n:w.n,hit:num(g[w.i+'h'])??0,dmg:g[w.i+'d']||''});if(!eqn.length&&fi(w.n))it(w.n,1)}
  eqn.forEach(e=>it(e.n,e.q,e.kg));
  for(let e of (S('equip')+'\n'+S('treasure')).split(/\n|,(?![^(]*\))|;|•/)){e=e.trim().replace(/^[-–·*]\s*/,'').replace(/\.$/,'');if(!/\p{L}{2}/u.test(e))continue;let q=1,m;
    if(m=e.match(/^(\d+)\s*[x×]?\s+(.+)$/))[,q,e]=m;else if(m=e.match(/^(.+?)\s*(?:[x×]\s*(\d+)|\((\d+)\))$/)){q=m[2]||m[3];e=m[1]}
    e=e.replace(/^(un[oa']?|una|a|an)\s+/i,'');if(e.length>70){c.bio.notes+=(c.bio.notes?'\n':'')+e;continue}if(!c.inv.some(i=>norm(i.n)===norm(e)))it(e[0].toUpperCase()+e.slice(1),+q||1)}
  // incantesimi: dai campi, oppure cercando nel testo i nomi del grimorio
  const fz=D.map(d=>finder(d.spells)),seen=new Set(),addS=(x)=>{if(seen.has(x.id))return;seen.add(x.id);c.spells.push({id:uid(),r:x.id,n:x.n,l:x.l,p:x.l?1:0})};
  for(const{s}of spells){if(/^=+|^-+$/.test(s))continue;const x=fz[0](s)||fz[1](s);if(x)addS(x);else{miss.push(s);c.spells.push({id:uid(),n:s,l:1,x:'',p:0,own:1})}}
  const h=X.search(/incantesim[io]|\bspells?\b|trucchett[io]|cantrips?/i); // solo dopo un titolo che parla di magie
  if(!spells.length&&h>=0)for(const t of X.slice(h).split(/[,;•·:\n]|\s{2,}/)){const x=t.trim().length>3&&!key(t)&&(fz[0](t)||fz[1](t));if(x)addS(x)}
  const lab={name:'nome',cls:'classe e livello',species:'specie o razza',background:'background',hpm:'punti ferita',ac:'classe armatura',speed:'velocità',traits:'personalità',lang:'competenze e lingue',feat:'privilegi'};
  const ok=[],no=[];for(const k in lab)(F[k]!==undefined?ok:no).push(lab[k]);
  const na=AB.filter(([a])=>F['ab.'+a]!==undefined||F['md.'+a]!==undefined).length;(na===6?ok:no).push(na===6?'caratteristiche':na?`caratteristiche (${na} su 6)`:'caratteristiche');
  if(Object.keys(c.sk).length)ok.push('abilità');if(c.spells.length)ok.push(`${c.spells.length} incantesimi`);if(c.inv.length)ok.push(`${c.inv.length} oggetti`);if(c.atk.length)ok.push(`${c.atk.length} attacchi`);
  return{c,ok,no,miss,text:r.W.filter(w=>w.v&&!w.chk).map(w=>w.k.trim()+': '+w.v).join('\n')+(X.trim()?'\n\n'+X:''),empty:!X.trim()&&!r.W.some(w=>w.v)};
}

// Schede di «Dopo le Sirene»: una per pagina col titolo «Scheda del Superstite». Il retro è solo tracciati.
export function superstiti(r,db){const out=[];
  for(const p of new Set(r.T.map(t=>t.p))){const T=r.T.filter(t=>t.p===p),X=T.map(t=>t.s).join('\n');if(!/SCHEDA DEL SUPERSTITE/i.test(X)||/SUPERSTITE\s*·\s*RETRO|Tracker di sopravvivenza/i.test(X))continue;
    const sub=T.find(t=>/·\s*\d{1,3}\s*anni/i.test(t.s)),head=T.filter(t=>sub&&t.y>sub.y&&t.y-sub.y<60&&Math.abs(t.x-sub.x)<25&&!/SCHEDA/i.test(t.s)).sort((a,b)=>b.h-a.h)[0],name=head?T.filter(t=>Math.abs(t.y-head.y)<2&&Math.abs(t.h-head.h)<1).sort((a,b)=>a.x-b.x).reduce((o,t)=>({s:o.s+(o.x1!==null&&t.x-o.x1>t.h*.12?' ':'')+t.s,x1:t.x1}),{s:'',x1:null}).s:'';
    const rd=db.pronti.find(x=>norm(x.n)===norm(name)),after=(re,l)=>{const t=T.find(t=>re.test(t.s)),n=t&&norm(t.s.replace(re,''));return n&&l.find(x=>norm(x.n)===n)?.id};
    const M=after(/^MESTIERE\s*·\s*/i,db.mest),B=after(/^ABITUDINE\s*·\s*/i,db.abit),ab={};
    for(const[a,n]of AB){const l=T.find(t=>norm(t.s)===norm(n)&&t.s===t.s.toUpperCase());if(!l)continue;const m=(l.x+l.x1)/2,v=T.filter(t=>/^\d{1,2}$/.test(t.s)&&Math.abs((t.x+t.x1)/2-m)<12&&l.y-t.y>12&&l.y-t.y<60)[0];if(v)ab[a]=+v.s}
    const same=rd&&rd.m===M&&rd.a===B&&AB.every(([a],i)=>ab[a]===rd.ab[i]);
    if(same){out.push({c:pronto(blank('sirene'),db,rd),note:'Scheda pronta riconosciuta: ho compilato tutto, equipaggiamento e armi compresi.',ab});continue}
    const c=blank('sirene'),no=[];c.name=name;Object.assign(c.ab,ab);if(M)mestiere(c,db,M);else no.push('mestiere');if(B)c.sir.a=B;else no.push('abitudine');if(!name)no.unshift('nome');if(Object.keys(ab).length<6)no.push('caratteristiche');
    if(sub){const[,j,e]=sub.s.match(/^(.*?)\s*·\s*(\d+)/)||[];c.sir.job=j||'';c.sir.eta=+e||''}
    const at=T.find(t=>/^ATTACCHI/i.test(t.s)),me=T.find(t=>/^MESTIERE\s*·/i.test(t.s)),eq=T.find(t=>/^EQUIPAGGIAMENTO/i.test(t.s)),le=T.find(t=>/^Legame$/i.test(t.s));
    if(at&&me)for(const t of T.filter(t=>t.y<at.y-16&&t.y>me.y+6&&Math.abs(t.x-at.x)<8)){const w=T.filter(z=>Math.abs(z.y-t.y)<7&&z.x>t.x1).map(z=>z.s).join(' '),d=w.match(/\d*d\d+/);if(!d)continue;const n=t.s.replace(/\s*\((randello|pugnale|lama).*$/i,''),s=/silenziosa/i.test(w);
      c.inv.push({...item(db.items.find(i=>i.n===n&&i.w)||{id:'',n,us:s?6:12,w:{d:d[0],t:s?'perforanti':'contundenti',f:s?1:0,pr:s?'Silenziosa':'Sorda'}}),eq:1})}
    if(eq){const s=T.filter(t=>t.y<eq.y-2&&t.y>(le?le.y+4:eq.y-60)&&t.x>=eq.x-5).sort((a,b)=>b.y-a.y||a.x-b.x).map(t=>t.s).join(' ').replace(/ e (?=[^,]*\((?:randello|lama piccola|pugnale)\))/i,', ');for(const q of s.split(/,(?![^(]*\))/)){const n=q.trim().replace(/\.$/,'');if(/\p{L}{2}/u.test(n)&&!/randello|lama piccola|pugnale/i.test(n))c.inv.push({id:uid(),n:n[0].toUpperCase()+n.slice(1),q:1,kg:0})}}else no.push('equipaggiamento');
    out.push({c,ab,note:no.length?`Da completare: ${no.join(', ')}. Quello che è scritto a penna non si può leggere.`:'Ho letto mestiere, abitudine, caratteristiche, armi ed equipaggiamento. Controlla che sia tutto giusto.'})}
  return out}
