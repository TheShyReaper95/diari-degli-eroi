// Creazione guidata con le regole 2024 (SRD 5.2.1): quali scelte servono e come diventano una scheda. Nessun accesso alla pagina.
import{AB,SK,blank,uid,norm}from'./rules.js';
export const PASSI=['Classe','Origini','Punteggi','Abilità','Zaino','Magia','Fine'];
export const SERIE=[15,14,13,12,10,8],COSTO={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9};
export const ALL=['Legale buono','Neutrale buono','Caotico buono','Legale neutrale','Neutrale','Caotico neutrale','Legale malvagio','Neutrale malvagio','Caotico malvagio'];
export const bozza=()=>({v:1,st:0,l:1,c:{},met:'std',pm:null,rl:null,pb:{},mn:{},subx:'',name:'',player:'',align:'',color:0});
const ab=k=>AB.find(a=>a[0]===k)[1],skn=k=>SK.find(s=>s[0]===k)[1],AO=l=>l.map(k=>[k,ab(k)]);
const MENT=['int','wis','cha'],AUM='Aumento dei punteggi di caratteristica',INI='Iniziato alla magia';
const oltre=(l,...p)=>p.reduce((a,[da,n])=>a+(l>=da?n:0),0);
export const mastro=i=>/padronanza: ([^,]+)/.exec(i.w?.pr||'')?.[1]||'';

/* Tutte le scelte che la bozza richiede in questo momento, in ordine. Ognuna: k chiave, s passo, t titolo, n quante,
   o opzioni [valore, nome, nota], v valori validi scelti (o quelli proposti), ui come si mostra: r righe, s menu, t etichette, m incantesimi. */
export function scelte(B,db){
  const R=[],l=B.l,add=(k,s,t,n,o,x={})=>{n=Math.min(n,o.length);if(n<1)return[];const ok=(B.c[k]||[]).filter(v=>o.some(y=>y[0]===v)).slice(0,n);R.push({k,s,t,n,o,ui:n===1?'s':'t',...x,v:ok.length?ok:x.d?.filter(v=>o.some(y=>y[0]===v)).slice(0,n)||[]});return R.at(-1).v};
  const uno=(...a)=>add(...a)[0],G={l,fe:[],fiss:new Map(),usi:[]},sid=n=>db.spells.find(s=>s.n===n).id,ft=n=>db.feats.find(f=>f.n===n);
  const sempre=(id,da)=>G.fiss.has(id)||G.fiss.set(id,da),talento=(n,k)=>n&&G.fe.push({n,k});
  // classe
  const icl=uno('cl',0,'Classe',1,db.classes.map(c=>[c.id,c.n,`${c.pri.map(ab).join(' e ')} · dado vita d${c.hd}${c.cast?' · incantesimi':''}`]),{ui:'r'}),cl=G.cl=db.classes.find(c=>c.id===icl);
  const C=cl?.n,feat=(n,sub)=>db.features.find(f=>f.cl===C&&f.n===n&&(!sub||f.sub))?.x||'';
  if(cl&&l>=3){const v=uno('sub',0,'Sottoclasse',1,[...db.subs.filter(s=>s.cl===C).map(s=>[s.n,s.n,'Dalle regole libere']),['*','Un’altra','Dal tuo manuale: scrivi il nome']],{ui:'r'});G.sub=v==='*'?B.subx:v||''}
  const S=db.subs.find(s=>s.cl===C&&s.n===G.sub);
  if(C==='Chierico')G.ord=uno('ordc',0,'Ordine divino',1,[['Protettore','Protettore','Armi da guerra e armature pesanti'],['Taumaturgo','Taumaturgo','Un trucchetto in più, bonus ad Arcano e Religione']],{ui:'r'});
  if(C==='Druido')G.ord=uno('ordd',0,'Ordine primordiale',1,[['Custode','Custode','Armi da guerra e armature medie'],['Mago','Mago','Un trucchetto in più, bonus ad Arcano e Natura']],{ui:'r'});
  const stili=x=>[...db.feats.filter(f=>f.cat==='S').map(f=>[f.n,f.n]),...x],hasSt=C==='Guerriero'||(C==='Paladino'||C==='Ranger')&&l>=2;
  if(hasSt){G.sty=uno('sty',0,'Stile di combattimento',1,stili(C==='Paladino'?[['Guerriero benedetto','Guerriero benedetto','Due trucchetti da chierico']]:C==='Ranger'?[['Guerriero druidico','Guerriero druidico','Due trucchetti da druido']]:[]),{ui:'r',x:n=>ft(n)?.x});if(ft(G.sty))talento(G.sty,'sty')}
  if(G.sub==='Campione'&&l>=7)talento(uno('sty2',0,'Secondo stile di combattimento',1,stili([]).filter(o=>o[0]!==G.sty),{ui:'r',x:n=>ft(n)?.x}),'sty2');
  const opz=n=>db.features.find(f=>f.cl===C&&f.opt&&f.n===n);
  if(C==='Stregone')G.opz=add('meta',0,'Opzioni di metamagia',oltre(l,[2,2],[10,2],[17,2]),db.features.filter(f=>f.cl===C&&f.opt).map(f=>[f.n,f.n,f.x.split('\n')[0]]),{ui:'r',x:n=>opz(n).x});
  if(C==='Warlock'){const raw=B.c.sup||[];G.opz=add('sup',0,'Suppliche occulte',cl.cs[l-1].eldritchInvocations||0,db.features.filter(f=>f.cl===C&&f.opt&&f.n!=='Suppliche occulte'&&(f.lv||1)<=l&&(!f.need||raw.includes(f.need))).map(f=>[f.n,f.n]),{ui:'r',x:n=>opz(n).x});
    for(const n of G.opz){const m=/^Conoscenze degli Antichi \((.+)\)/.exec(n);if(m)talento(m[1],'sup'+norm(m[1]))}}
  if(S?.terra)G.terra=uno('terra',0,'Tipo di terra',1,Object.keys(S.terra).map(t=>[t,t]),{h:'Dopo ogni riposo lungo puoi cambiarla.'});

  // origini
  const nbg=uno('bg',1,'Background',1,db.bg.map(b=>[b.n,b.n,`${b.ab.map(ab).join(', ')} · ${b.ft} · ${b.sk.map(skn).join(' e ')}`]),{ui:'r'}),bg=G.bg=db.bg.find(b=>b.n===nbg);
  if(bg){const pr=[...bg.ab].sort((a,b)=>(cl?cl.arr[b]-cl.arr[a]:0));G.bm=uno('bm',1,'Aumenti del background',1,[['2','+2 a una e +1 a un’altra'],['1','+1 a tutte e tre']],{d:['2']});
    if(G.bm==='2'){const a=uno('b2',1,'Aumento di 2',1,AO(bg.ab),{d:[pr[0]]}),r=bg.ab.filter(x=>x!==a);G.bb={[a]:2,[uno('b1',1,'Aumento di 1',1,AO(r),{d:[pr.find(x=>x!==a)]})]:1}}else G.bb=Object.fromEntries(bg.ab.map(x=>[x,1]));talento(bg.ft,'bg')}
  const nsp=uno('sp',1,'Specie',1,db.species.map(s=>[s.n,s.n,`Taglia ${s.sz.join(' o ').toLowerCase()} · ${String(s.v).replace('.',',')} m${s.ln?' · '+s.ln.toLowerCase():''}`]),{ui:'r',x:n=>db.species.find(s=>s.n===n).x.split(/\n### (?:Antenato draconico:|[^\n]*: )/)[0]}),sp=G.sp=db.species.find(s=>s.n===nsp);
  if(sp){if(sp.li.length){const n=uno('li',1,sp.ln,1,sp.li.map(x=>[x.n,x.n,[x.x,[...x.c,...x.s].length?[...x.c,...x.s].map(i=>db.spells.find(s=>s.id===i).n).join(', '):''].filter(Boolean).join(' ')]),{ui:'r'});G.li=sp.li.find(x=>x.n===n)}
    G.sz=uno('sz',1,'Taglia',1,sp.sz.map(x=>[x,x]),{d:[sp.sz[0]]});
    if(sp.n==='Umano')talento(uno('hft',1,'Talento dell’umano',1,db.feats.filter(f=>f.cat==='O'&&!/\(/.test(f.n)).filter(f=>f.n!==bg?.ft||f.n==='Abile').map(f=>[f.n,f.n]),{ui:'r',x:n=>ft(n).x}),'hft');
    for(const u of sp.u)if(l>=u[2])G.usi.push(u);if(G.li){for(const u of G.li.u||[])G.usi.push(u);G.li.c.forEach(i=>sempre(i,sp.n));(G.li.sm||[]).forEach(i=>sempre(i,sp.n));G.li.s.forEach((i,j)=>{if(l>=(j?5:3)){sempre(i,sp.n);G.usi.push([db.spells.find(s=>s.id===i).n+' gratuito',1,1])}});
      if(G.li.c.length)G.sma=uno('sma',1,'Caratteristica per la magia della specie',1,AO(MENT),{d:[MENT.includes(cl?.ab)?cl.ab:'cha']})}}

  // aumenti e talenti dei livelli
  G.au=[];if(cl)for(const L of[4,8,12,16,19,...(C==='Guerriero'?[6,14]:C==='Ladro'?[10]:[])].sort((a,b)=>a-b).filter(x=>x<=l)){
    const presi=G.fe.map(f=>f.n),n=uno('f'+L,2,`Talento del ${L}° livello`,1,db.feats.filter(f=>!/\(/.test(f.n)&&(f.cat==='G'||f.cat==='O'||f.cat==='S'&&hasSt||f.cat==='D'&&L===19)&&(!/richiamo/.test(f.n)||cl.cast)&&(f.n===AUM||f.n==='Abile'||f.n===INI||!presi.includes(f.n))).sort((a,b)=>'GOSD'.indexOf(a.cat)-'GOSD'.indexOf(b.cat)).map(f=>[f.n,f.n+(f.req&&f.cat==='G'&&f.n!==AUM?` (${f.req})`:'')]),{d:[AUM]});
    if(n===AUM){for(const x of['a','b'])G.au.push([uno(x+L,2,`+1 (${L}° livello)`,1,AO(AB.map(a=>a[0])),{d:[x==='a'?cl.pri[0]:cl.pri[1]||cl.pri[0]]}),20])}else{const f=ft(n);talento(n,'f'+L);if(f?.ab)G.au.push([uno('a'+L,2,`+1 da «${n}»`,1,AO(f.ab),{d:[f.ab.includes(cl.pri[0])?cl.pri[0]:f.ab[0]]}),f.cat==='D'?30:20])}}

  // abilità, lingue, strumenti, padronanze
  G.sk=new Set(bg?.sk||[]);G.tl=[];const SO=l=>l.filter(k=>!G.sk.has(k)).map(k=>[k,skn(k)]).sort((a,b)=>a[1].localeCompare(b[1],'it')),pren=v=>v.forEach(k=>G.sk.add(k)),tutte=SK.map(s=>s[0]),it=i=>db.items.find(x=>x.id===i),IO=l=>l.filter(i=>!G.tl.includes(it(i).n)).map(i=>[i,it(i).n]);
  if(sp?.n==='Elfo')pren(add('sens',3,'Sensi acuti dell’elfo',1,SO(['itu','per','sop'])));
  if(cl){pren(add('sk',3,`Abilità da ${C.toLowerCase()}`,cl.skn,SO(cl.skf)));if(C==='Barbaro'&&l>=3)pren(add('sk3',3,'Conoscenza primordiale',1,SO(cl.skf)));if(G.sub==='Collegio della Sapienza')pren(add('sks',3,'Competenze bonus del collegio',3,SO(tutte)))}
  if(sp?.n==='Umano')pren(add('hsk',3,'Pluriabilità dell’umano',1,SO(tutte)));
  if(bg&&bg.tl[0]!=='@')G.tl.push(bg.tl);if(C==='Druido')G.tl.push('Borsa da erborista');if(C==='Ladro'&&!G.tl.includes('Arnesi da scasso'))G.tl.push('Arnesi da scasso');
  if(bg?.tl==='@gioco'){G.gioco=uno('gio',3,'Gioco del soldato',1,IO(db.pick.gioco));if(G.gioco)G.tl.push(it(G.gioco).n)}
  if(C==='Bardo'){G.mus=add('mus',3,'Strumenti musicali',3,IO(db.pick.musica));G.tl.push(...G.mus.map(i=>it(i).n))}
  if(C==='Monaco'){G.mon=uno('mon',3,'Strumento del monaco',1,IO([...db.pick.artigiano,...db.pick.musica]));if(G.mon)G.tl.push(it(G.mon).n)}
  for(const f of G.fe.filter(f=>f.n==='Abile')){const v=add('ab'+f.k,3,'Talento Abile: abilità o strumenti',3,[...SO(tutte),...IO([...db.pick.artigiano,...db.pick.gioco,...db.pick.musica,...db.items.filter(i=>['Arnesi da scasso','Borsa da erborista','Arnesi da falsario','Trucchi per il camuffamento','Strumenti da navigatore','Sostanze da avvelenatore'].includes(i.n)).map(i=>i.id)])]);for(const x of v)tutte.includes(x)?G.sk.add(x):G.tl.push(it(x).n)}
  const exn=C==='Ladro'?oltre(l,[1,2],[6,2]):C==='Bardo'?oltre(l,[2,2],[9,2]):C==='Ranger'?oltre(l,[2,1],[9,2]):C==='Mago'?oltre(l,[2,1]):0;
  G.ex=add('ex',3,'Maestria (competenza doppia)',exn,[...G.sk].filter(k=>C!=='Mago'||['arc','ind','med','nat','rel','sto'].includes(k)).map(k=>[k,skn(k)]),{h:'Fra le abilità in cui sei competente.'});
  const lf=['Comune',...(C==='Druido'?['Druidico']:C==='Ladro'?['Gergo ladresco']:[])],L2=add('lang',3,'Lingue, oltre al Comune',2,db.lang.std.map(x=>[x,x]));
  G.la=[...lf,...L2,...add('lang2',3,'Altre lingue della classe',C==='Ladro'?1:C==='Ranger'&&l>=2?2:0,[...db.lang.std,...db.lang.rare].filter(x=>!lf.includes(x)&&!L2.includes(x)).map(x=>[x,x]))];
  if(cl?.mas)G.mas=add('mas',3,'Padronanza d’armi',cl.mas[l-1],db.items.filter(i=>i.c==='Arma'&&mastro(i)&&(C==='Barbaro'?!i.w.r:C==='Ladro'?i.w.sm||/accurata|leggera/.test(i.w.pr):1)).sort((a,b)=>a.n.localeCompare(b.n,'it')).map(i=>[i.id,i.n,mastro(i)]),{h:'Dopo un riposo lungo puoi cambiarle.'});

  // equipaggiamento
  const no=x=>x[2]||(x[0]==='@simbolo'?'simbolo sacro':x[0]==='@musica'?'strumento musicale':x[0]==='@gioco'?'gioco':x[0]==='@scelto'?'strumento scelto':it(x[0]).n),des=q=>[...q.i.map(x=>(x[1]>1?x[1]+' ':'')+no(x).toLowerCase()),q.mo+' mo'].join(', ');
  G.eq=[];const equip=(k,t,E,suf)=>{const q=E[uno(k,4,t,1,E.map((q,i)=>[String(i),q.i.length?`Dotazione ${'ABC'[i]}`:`Solo monete: ${q.mo} mo`,q.i.length?des(q):'Compri tutto da te']),{ui:'r',d:['0']})];if(!q)return;
    G.eq.push({mo:q.mo,i:q.i.map(x=>[x[0]==='@simbolo'?uno('sim'+suf,4,'Simbolo sacro',1,IO(db.pick.simbolo),{d:[db.pick.simbolo[0]]}):x[0]==='@musica'?G.mus.length?uno('mui',4,'Strumento musicale che porti',1,G.mus.map(i=>[i,it(i).n]),{d:[G.mus[0]]}):null:x[0]==='@gioco'?G.gioco:x[0]==='@scelto'?G.mon:x[0],x[1],x[2]]).filter(x=>x[0])})};
  if(cl)equip('eqc',`Da ${C.toLowerCase()}`,cl.eq,'c');if(bg)equip('eqb',`Dal background ${bg.n.toLowerCase()}`,bg.eq,'b');

  // magia
  const mx=G.mx=!cl?.cast?0:cl.cast==='pact'?Math.min(5,Math.ceil(l/2)):cl.cast==='half'?Math.ceil(Math.ceil(l/2)/2):Math.min(9,Math.ceil(l/2)),dai=t=>t.forEach(i=>sempre(i,G.sub));
  if(S?.sp)for(const L in S.sp)if(l>=L)dai(S.sp[L]);if(S?.terra&&G.terra)for(const L in S.terra[G.terra])if(l>=L)dai(S.terra[G.terra][L]);
  for(const[k,L,n]of[['Druido',1,'Parlare con gli animali'],['Ranger',1,'Marchio del cacciatore'],['Paladino',2,'Punizione divina'],['Paladino',5,'Trova cavalcatura'],['Warlock',9,'Contattare altri piani']])if(C===k&&l>=L){sempre(sid(n),C);if(k==='Paladino'||k==='Warlock')G.usi.push([n+' gratuito',1,1])}
  if(G.opz?.includes('Patto della catena'))sempre(sid('Trova famiglio'),'Patto della catena');
  const usati=new Set(G.fiss.keys()),SP=f=>db.spells.filter(s=>f(s)&&!usati.has(s.id)).sort((a,b)=>a.l-b.l||a.n.localeCompare(b.n,'it')).map(s=>[s.id,s.n,[s.s,s.c?'concentrazione':'',s.r?'rituale':''].filter(Boolean).join(', '),s.l]),mag=(k,t,n,f,x)=>{const v=add(k,5,t,n,SP(f),{ui:'m',...x});v.forEach(i=>usati.add(i));return v},da=(...c)=>s=>c.some(x=>s.cl.includes(x));
  G.can=[];G.pre=[];G.lib=[];G.ext=[];
  if(cl?.cast){const li=C==='Bardo'&&l>=10?da('Bardo','Chierico','Druido','Mago'):da(C);
    if(cl.ct)G.can.push(...mag('can',`Trucchetti da ${C.toLowerCase()}`,cl.ct[l-1]+(['Taumaturgo','Mago'].includes(G.ord)?1:0),s=>!s.l&&da(C)(s)));
    if(C==='Mago'){G.lib=mag('lib','Il tuo libro degli incantesimi',6+2*(l-1),s=>s.l&&s.l<=mx&&da(C)(s));G.pre=add('pre',5,'Preparati oggi, dal libro',cl.pp[l-1],G.lib.map(i=>{const s=db.spells.find(x=>x.id===i);return[i,s.n,'',s.l]}),{h:'Dopo un riposo lungo puoi cambiarli.'})}
    else G.pre=mag('pre',`Incantesimi preparati da ${C.toLowerCase()}`,cl.pp[l-1],s=>s.l&&s.l<=mx&&li(s));
    if(C==='Warlock')for(const[L,g]of[[11,6],[13,7],[15,8],[17,9]])if(l>=L)G.ext.push(...mag('arc'+g,`Arcanum mistico di ${g}° livello`,1,s=>s.l===g&&da(C)(s)))}
  if(G.sty==='Guerriero benedetto'||G.sty==='Guerriero druidico'){const k=G.sty==='Guerriero benedetto'?'Chierico':'Druido';G.can.push(...mag('scan',`Trucchetti da ${k.toLowerCase()}, dallo stile`,2,s=>!s.l&&da(k)(s)))}
  if(G.sub==='Collegio della Sapienza'&&l>=6)G.ext.push(...mag('sco','Scoperte magiche',2,s=>s.l<=mx&&da('Chierico','Druido','Mago')(s)));
  if(G.opz?.includes('Patto del tomo')){G.can.push(...mag('tomo','Trucchetti del Libro delle Ombre',3,s=>!s.l));G.ext.push(...mag('tomr','Rituali del Libro delle Ombre',2,s=>s.l===1&&s.r))}
  G.ini=[];const liste=G.fe.map(f=>/^Iniziato.*\((.+)\)/.exec(f.n)?.[1]).filter(Boolean);
  for(const f of G.fe.filter(f=>f.n.startsWith(INI))){let k=/\((.+)\)/.exec(f.n)?.[1];if(!k){k=uno('il'+f.k,5,'Iniziato alla magia: da quale lista?',1,['Chierico','Druido','Mago'].filter(x=>!liste.includes(x)).map(x=>[x,x]));if(k)liste.push(k)}if(!k)continue;
    const q=` (${k.toLowerCase()})`;G.can.push(...mag('ic'+f.k,'Trucchetti da Iniziato alla magia'+q,2,s=>!s.l&&da(k)(s)));const v=mag('is'+f.k,'Incantesimo da Iniziato alla magia'+q,1,s=>s.l===1&&da(k)(s))[0];f.li=k;f.ab=uno('ia'+f.k,5,'Caratteristica per questi incantesimi',1,AO(MENT),{d:[MENT.includes(cl?.ab)?cl.ab:k==='Mago'?'int':'wis']});if(v){G.ini.push(v);G.usi.push([db.spells.find(s=>s.id===v).n+' gratuito',1,1])}}
  return{R,G};
}

export const riserva=B=>B.met==='roll'?B.rl:SERIE;
export function perm(B,cl){if(B.pm)return B.pm;const o=AB.map(a=>a[0]).sort((a,b)=>(cl?cl.arr[b]-cl.arr[a]:0));return Object.fromEntries(o.map((k,i)=>[k,i]))}
export const base=(B,cl)=>Object.fromEntries(AB.map(([k])=>[k,B.met==='pb'?B.pb[k]||8:B.met==='man'?+B.mn[k]||10:riserva(B)?.[perm(B,cl)[k]]??10]));
export const spesi=B=>AB.reduce((a,[k])=>a+COSTO[B.pb[k]||8],0);
export function punteggi(B,G){const a=base(B,G.cl);for(const k in G.bb||{})if(k in a)a[k]=Math.min(20,a[k]+G.bb[k]);for(const[k,m]of G.au)if(k)a[k]=Math.max(a[k],Math.min(m,a[k]+1));return a}
export function manca(B,X){const r=X.R.filter(c=>c.v.length<c.n).map(c=>[c.s,c.n>1?`${c.t}: ${c.v.length} di ${c.n}`:c.t]);if(B.met==='roll'&&!B.rl)r.push([2,'Tira i dadi per i punteggi']);if(B.met==='pb'&&spesi(B)<27)r.push([2,`Punti da spendere: ${27-spesi(B)}`]);if(B.c.sub?.[0]==='*'&&B.l>=3&&!B.subx)r.push([0,'Nome della sottoclasse']);if(!B.name.trim())r.push([6,'Nome']);return r.sort((a,b)=>a[0]-b[0])}

export function costruisci(B,db){
  const{G}=scelte(B,db),{cl,bg,sp,l}=G,C=cl?.n,c=blank('2024'),k=c.classes[0],feat=(n,x)=>c.feats.push({id:uid(),n,x:x||''}),F=n=>db.features.find(f=>f.cl===C&&f.n===n);
  Object.assign(c,{name:B.name.trim(),player:B.player.trim(),align:B.align,species:sp?.n||'',background:bg?.n||'',ab:punteggi(B,G)});Object.assign(k,{name:C||'',l,sub:G.sub||''});
  c.saves=[...new Set([...(cl?.sv||[]),...(C==='Ladro'&&l>=15?['wis','cha']:C==='Monaco'&&l>=14?AB.map(a=>a[0]):[])])];
  for(const s of G.sk)c.sk[s]=1;for(const s of G.ex)c.sk[s]=2;
  c.speed=(G.li?.v||sp?.v||9)+(C==='Barbaro'&&l>=5||C==='Ranger'&&l>=6?3:0)+(C==='Monaco'?(cl.cs[l-1].unarmoredMovementBonus||0)*.3:0);
  if(cl){const p=cl.pr.replace(/\*/g,'').split('\n\n').filter(x=>!/Nessun|^Strumenti/.test(x));if(G.ord==='Protettore'){p[0]='Armature: Armature leggere, medie, pesanti e scudi';p[1]='Armi: Armi semplici e da guerra'}if(G.ord==='Custode'){p[0]='Armature: Armature leggere, medie e scudi';p[1]='Armi: Armi semplici e da guerra'}if(G.tl.length)p.push('Strumenti: '+[...new Set(G.tl)].join(', '));c.prof=p.join('\n')}
  c.lang='Lingue: '+G.la.join(', ');if(G.sz)c.bio.look=`Taglia ${G.sz.toLowerCase()}.`;
  // talenti e scelte
  if(G.li){const x=[G.li.x,G.sma?`Caratteristica per questi incantesimi: ${ab(G.sma)}.`:''].filter(Boolean).join('\n\n');feat(`${sp.ln}: ${G.li.n}`,x)}
  for(const f of G.fe){const d=db.feats.find(y=>y.n===f.n);feat(f.li?`${INI} (${f.li})`:f.n,(d?.x||'')+(f.ab?`\n\nCaratteristica scelta: ${ab(f.ab)}.`:''))}
  if(G.ord)feat(`${C==='Chierico'?'Ordine divino':'Ordine primordiale'}: ${G.ord}`,(F(C==='Chierico'?'Ordine divino':'Ordine primordiale')?.x.split('\n\n').find(p=>p.startsWith(G.ord+'.'))||''));
  if(/^Guerriero (benedetto|druidico)/.test(G.sty||''))feat(G.sty,F('Stile di combattimento')?.x.split('\n\n').filter(p=>p.startsWith(G.sty))[0]);
  for(const n of G.opz||[])if(!/^Conoscenze degli Antichi/.test(n))feat(n,db.features.find(f=>f.cl===C&&f.opt&&f.n===n)?.x);
  if(G.terra)feat('Terra scelta: '+G.terra,'Dopo un riposo lungo puoi scegliere un altro tipo di terra: cambiano gli incantesimi sempre preparati.');
  if(G.mas?.length){const L=G.mas.map(i=>db.items.find(x=>x.id===i)),M=[...new Set(L.map(mastro))];feat('Armi in cui hai padronanza',L.map(i=>`- ${i.n}: ${mastro(i)}`).join('\n')+'\n\n'+M.map(m=>db.arms.find(a=>norm(a.n)===norm(m))).filter(Boolean).map(a=>`**${a.n}.** ${a.x}`).join('\n\n'))}
  for(const[n,m]of G.usi)c.res.push({id:uid(),n,max:m||2+Math.floor((l-1)/4),used:0,rest:'l',...(!m&&{pb:1})});
  // incantesimi
  const sp1=(i,o)=>{const s=db.spells.find(x=>x.id===i);if(s&&!c.spells.some(x=>x.r===i))c.spells.push({id:uid(),r:i,n:s.n,l:s.l,p:0,...(s.l?o:{})})};
  for(const[i]of G.fiss)sp1(i,{p:1,sp:1});for(const i of[...G.ini,...G.ext])sp1(i,{p:1,sp:1});G.can.forEach(i=>sp1(i));G.pre.forEach(i=>sp1(i,{p:1}));G.lib.forEach(i=>sp1(i,{p:0}));
  // zaino: indossa armatura e scudo, tiene pronte le armi
  let arm=0;for(const q of G.eq){c.coin.mo+=q.mo;for(const[i,n,nome]of q.i){const x=db.items.find(y=>y.id===i),o=c.inv.find(y=>y.r===i&&y.n===(nome||x.n));if(o){o.q+=n;continue}const on=x.w||x.a&&(x.a.sh||!arm);if(x.a?.b)arm=1;c.inv.push({id:uid(),r:i,n:nome||x.n,q:n,kg:n>=20?(x.kg||0)/20:x.kg||0,...(x.w&&{w:x.w}),...(x.a&&{a:x.a}),...(on&&{eq:1})})}}
  return c;
}
