// Pagine della creazione guidata 2024. Riceve gli attrezzi comuni da app.js; la bozza resta sul dispositivo finché non diventa un diario.
import{AB,SK,sg,mod,die,derive}from'./rules.js';
import{PASSI,SERIE,COSTO,ALL,bozza,scelte,riserva,perm,base,spesi,punteggi,manca,costruisci}from'./creazione.js';
export default function(k){const{e,I,ic,DB24,paint,toast,open,md,add}=k,KEY='diari.bozza';
let B=null,ap='',vis='',lv={};const $=s=>document.querySelector(s);
const leggi=()=>{try{const b=JSON.parse(localStorage.getItem(KEY));return b?.v===1?{...bozza(),...b}:null}catch{return null}};
const salva=()=>{try{localStorage.setItem(KEY,JSON.stringify(B))}catch{}};
const ck=I('<path d="M5 13l4 4L19 7"/>'),cerchio=on=>`<span class="ic" style="color:var(--teal)">${on?ck:I('<circle cx="12" cy="12" r="8"/>')}</span>`;
const spx=i=>{const s=DB24().spells.find(x=>x.id===i);return`**${s.l?s.l+'° livello':'Trucchetto'}, ${s.s.toLowerCase()}.** ${s.t} · ${s.g} · ${s.d}\n\n${s.x}`};
const riga=(c,o,on)=>{const x=c.ui==='m'?spx:c.x,id=c.k+'|'+o[0];return`<div class="li"><button class="g row" style="gap:6px;flex-wrap:nowrap" data-a="c_pick" data-v="${e(o[0])}" data-i="${c.k}" aria-pressed="${on}">${cerchio(on)}<span class="g"><b>${e(o[1])}</b>${o[2]?`<small>${e(o[2])}</small>`:''}</span></button>${x?`<button class="b s" data-a="c_vis" data-v="${e(id)}" aria-expanded="${vis===id}">${vis===id?'Chiudi':'Leggi'}</button>`:''}</div>${x&&vis===id?`<div class="box md" style="margin:8px 0">${md(x(o[0])||'')}</div>`:''}`};
function scelta(c){const pieno=c.v.length>=c.n,conta=c.n>1?`<span class="mute num" ${pieno?'':'style="color:var(--blood);font-weight:700"'}>${c.v.length} di ${c.n}</span>`:'';
  if(c.ui==='s')return`<label for="c-${c.k}">${e(c.t)}<select id="c-${c.k}" data-a2="c_sel" data-i="${c.k}">${c.v.length?'':'<option value="">Scegli</option>'}${c.o.map(o=>`<option value="${e(o[0])}" ${c.v[0]===o[0]?'selected':''}>${e(o[1])}</option>`).join('')}</select></label>${c.h?`<p class="mute small">${c.h}</p>`:''}`;
  let h=`<section><div class="hd"><h3>${e(c.t)}</h3>${conta}</div>${c.h?`<p class="mute small">${c.h}</p>`:''}`;
  if(c.ui==='t')h+=`<div class="tags" style="margin-top:8px">${c.o.map(o=>`<button class="tag ${c.v.includes(o[0])?'on':''}" data-a="c_pick" data-v="${e(o[0])}" data-i="${c.k}" aria-pressed="${c.v.includes(o[0])}">${e(o[1])}${o[2]?` <small>(${e(o[2])})</small>`:''}</button>`).join('')}</div>`;
  else if(c.n===1&&pieno&&ap!==c.k&&c.ui==='r')h+=riga(c,c.o.find(o=>o[0]===c.v[0]),true)+(c.o.length>1?`<button class="b s" style="margin-top:8px" data-a="c_ap" data-v="${c.k}">Cambia</button>`:'');
  else{let o=c.o;const L=[...new Set(o.map(x=>x[3]))].filter(x=>x!==undefined);
    if(L.length>1){const at=L.includes(lv[c.k])?lv[c.k]:L[0];h+=`<div class="tags" style="margin:8px 0">${L.map(x=>`<button class="tag ${x===at?'on':''}" data-a="c_lv" data-v="${c.k}" data-i="${x}" aria-pressed="${x===at}">${x?x+'°':'Trucchetti'}${(n=>n?` (${n})`:'')(o.filter(y=>y[3]===x&&c.v.includes(y[0])).length)}</button>`).join('')}</div>`;o=o.filter(x=>x[3]===at)}
    h+=o.map(x=>riga(c,x,c.v.includes(x[0]))).join('')}
  return h+'</section>'}
const METODI=[['std','Serie standard'],['pb','Costo in punti'],['roll','Tira i dadi'],['man','A mano']];
function punti({G,R}){const b=base(B,G.cl),t=punteggi(B,G),p=perm(B,G.cl),q=riserva(B),pool=(B.met==='std'||B.met==='roll')&&q;
  return`<div class="seg" role="group" aria-label="Come scegli i punteggi">${METODI.map(([v,n])=>`<button class="tag ${B.met===v?'on':''}" data-a="c_met" data-v="${v}" aria-pressed="${B.met===v}">${n}</button>`).join('')}</div>
  <p class="mute small">${B.met==='std'?`15, 14, 13, 12, 10 e 8${G.cl?`, già disposti come consigliato per la classe ${G.cl.n}. Cambiane uno e gli altri si scambiano`:''}.`:B.met==='pb'?`Restano <b>${27-spesi(B)}</b> punti su 27.`:B.met==='roll'?'Sei volte 4d6, scartando il dado più basso.':'Scrivi i punteggi prima degli aumenti del background.'}</p>
  ${B.met==='roll'?`<button class="b ${B.rl?'':'p'}" data-a="c_roll">${B.rl?'Tira di nuovo':'Tira i dadi'}</button>`:''}
  ${B.met==='roll'&&!B.rl?'':`<div>${AB.map(([k,n])=>`<div class="li"><div class="g"><b>${n}</b><small class="num">${t[k]!==b[k]?`${b[k]} ${sg(t[k]-b[k])} = `:''}<b style="display:inline">${t[k]}</b>, modificatore ${sg(mod(t[k]))}</small></div>${pool?`<select id="p-${k}" style="width:92px" data-a2="c_pool" data-i="${k}" aria-label="${n}">${q.map((v,i)=>`<option value="${i}" ${p[k]===i?'selected':''}>${v}</option>`).join('')}</select>`:B.met==='pb'?`<div class="step"><button data-a="c_pb" data-v="${k}" data-i="-1" aria-label="${n}: meno">−</button><b class="num">${b[k]}</b><button data-a="c_pb" data-v="${k}" data-i="1" aria-label="${n}: più">+</button></div>`:`<input id="p-${k}" style="width:92px" type="number" inputmode="numeric" min="3" max="20" data-a2="c_man" data-i="${k}" value="${b[k]}" aria-label="${n}">`}</div>`).join('')}</div>`}
  ${G.bg?'':'<p class="note">Scegli il background nel passo «Origini»: aggiunge fino a 3 punti.</p>'}${G.au.length?`<h3>Livelli successivi</h3><div class="f2">${R.filter(c=>c.s===2).map(c=>`<div class="${c.k[0]==='f'?'full':''}">${scelta(c)}</div>`).join('')}</div>`:R.filter(c=>c.s===2).map(scelta).join('')}`}
function fine(X){const{G}=X,m=manca(B,X).filter(x=>x[0]<6),c=G.cl&&costruisci(B,DB24()),D=c&&derive(c,DB24());
  return`<div class="f2"><label for="c-name" class="full">Nome<input id="c-name" data-a2="c_txt" data-i="name" value="${e(B.name)}" autocomplete="off"></label><label for="c-player">Giocatore<input id="c-player" data-a2="c_txt" data-i="player" value="${e(B.player)}" autocomplete="off"></label><label for="c-align">Allineamento<select id="c-align" data-a2="c_txt" data-i="align"><option value="">Scegli</option>${ALL.map(a=>`<option ${B.align===a?'selected':''}>${a}</option>`).join('')}</select></label></div>
  <div class="row"><span class="mute">Copertina</span>${[0,1,2,3,4,5].map(i=>`<button class="ic k${i}" style="${B.color===i?'outline:3px solid var(--teal);outline-offset:2px':''}" data-a="c_col" data-v="${i}" aria-label="Colore ${i+1}" aria-pressed="${B.color===i}"></button>`).join('')}</div>
  ${c?`<section><h3>Riepilogo</h3><p>${e([G.sp?.n,`${G.cl.n} ${B.l}`,G.sub,G.bg?.n].filter(Boolean).join(' · '))}</p><div class="stats num" style="margin:10px 0"><div><b>${D.hpMax}</b>Punti ferita</div><div><b>${D.ac}</b>Classe armatura</div><div><b>${sg(D.init)}</b>Iniziativa</div></div><p>${AB.map(([k,,s])=>`${s} ${c.ab[k]}`).join(' · ')}</p><p>${e(Object.entries(c.sk).map(([k,v])=>SK.find(s=>s[0]===k)[1]+(v===2?' ×2':'')).join(', '))}</p></section>`:''}
  ${m.length?`<div class="warn"><p><b>Manca ancora qualcosa.</b> Puoi creare il diario lo stesso e completarlo dopo.</p>${m.map(([s,t])=>`<button class="li" data-a="c_st" data-v="${s}"><span class="g"><b>${e(t)}</b><small>${PASSI[s]}</small></span></button>`).join('')}</div>`:''}
  <button class="b p" style="width:100%" data-a="c_go" ${G.cl?'':'disabled'}>Crea il diario</button>`}
function dlg(){const X=scelte(B,DB24()),{R,G}=X,m=manca(B,X),s=B.st,qui=R.filter(c=>c.s===s);let h;
  if(s===0)h=`<label for="c-l">Livello<select id="c-l" data-a2="c_l">${Array.from({length:20},(_,i)=>`<option ${B.l===i+1?'selected':''}>${i+1}</option>`).join('')}</select></label>`+qui.map(c=>scelta(c)+(c.k==='sub'&&c.v[0]==='*'?`<label for="c-subx">Nome della sottoclasse<input id="c-subx" data-a2="c_txt" data-i="subx" value="${e(B.subx)}" autocomplete="off"></label>`:'')).join('')+(B.c.cl?'<button class="b s r" style="justify-self:start" data-a="c_zero">Ricomincia da capo</button>':'');
  else if(s===2)h=punti(X);else if(s===6)h=fine(X);
  else h=qui.map(scelta).join('')||`<p class="mute">${G.cl?s===5?'Con queste scelte non lanci incantesimi: vai avanti.':'Niente da scegliere qui.':'Scegli prima la classe.'}</p>`;
  if(s===5&&G.fiss.size)h=`<p class="note"><b>Sempre pronti, senza sceglierli:</b> ${e([...G.fiss.keys()].map(i=>DB24().spells.find(x=>x.id===i).n).join(', '))}.</p>`+h;
  return['Crea il personaggio',`<div class="seg" role="group" aria-label="Passi">${PASSI.map((n,i)=>`<button class="tag ${s===i?'on':''}" data-a="c_st" data-v="${i}" ${s===i?'aria-current="step"':''}>${i+1}. ${n}${i<6&&!m.some(x=>x[0]===i)&&B.c.cl?' ✓':''}</button>`).join('')}</div><div class="stk" style="gap:18px">${h}</div><div class="cnav">${s?`<button class="b" data-a="c_st" data-v="${s-1}">Indietro</button>`:'<span></span>'}${s<6?`<button class="b p" data-a="c_st" data-v="${s+1}">Avanti: ${PASSI[s+1].toLowerCase()}</button>`:''}</div>`]}
const rifai=t=>{const s=t&&(t.id?'#'+t.id:`[data-a="${t.dataset.a}"][data-v="${CSS.escape(t.dataset.v||'')}"]${t.dataset.i?`[data-i="${t.dataset.i}"]`:''}`);salva();paint();centra();if(s)$('#dlg '+s)?.focus({preventScroll:true})};
const centra=()=>{const g=$('#dlg .seg'),o=g?.querySelector('.on');if(o)g.scrollLeft=o.offsetLeft-g.offsetLeft-(g.clientWidth-o.offsetWidth)/2};
const attivo=()=>document.activeElement?.closest?.('[data-a]');
const passo=n=>{B.st=n;ap=vis='';salva();paint();const d=$('#dlg .db');d.scrollTop=0;centra()};
const A={
  crea(){B=leggi()||bozza();ap=vis='';open(dlg,{big:1});passo(B.st)},c_st(v){passo(+v)},c_ap(v){ap=v;rifai()},c_vis(v){const t=attivo();vis=vis===v?'':v;rifai(t)},c_lv(v,i){const t=attivo();lv[v]=+i;vis='';rifai(t)},
  c_pick(v,i){const t=attivo(),c=scelte(B,DB24()).R.find(x=>x.k===i);if(!c)return;let n;if(c.n===1){n=c.v[0]===v&&ap!==i&&c.ui!=='r'?[]:[v];ap=''}else if(c.v.includes(v))n=c.v.filter(x=>x!==v);else if(c.v.length>=c.n)return toast(`Ne hai già ${c.n}: togline uno per cambiarlo.`);else n=[...c.v,v];
    if(i==='cl'&&c.v[0]!==v)B.pm=null;B.c[i]=n;rifai(t)},
  c_met(v){B.met=v;if(v==='std'||v==='roll')B.pm=null;rifai(attivo())},c_roll(){B.rl=Array.from({length:6},()=>{const d=[0,0,0,0].map(()=>die(6)).sort((a,b)=>b-a);return d[0]+d[1]+d[2]}).sort((a,b)=>b-a);B.pm=null;rifai(attivo())},
  c_pb(v,i){const t=attivo(),n=(B.pb[v]||8)+ +i;if(!(n in COSTO))return;const o=B.pb[v];B.pb[v]=n;if(spesi(B)>27){B.pb[v]=o;return toast('Non hai abbastanza punti.')}rifai(t)},
  c_col(v){B.color=+v;rifai(attivo())},c_zero(){const o=B;B=bozza();passo(0);toast('Ricominciato da capo.',()=>{B=o;salva();if($('#dlg').open)paint()})},
  c_go(){const c=costruisci(B,DB24());c.color=B.color;try{localStorage.removeItem(KEY)}catch{}B=null;add(c)}};
function change(t){const i=t.dataset.i,a=t.dataset.a2;if(!B)return;
  if(a==='c_sel')B.c[i]=t.value?[t.value]:[];if(a==='c_l')B.l=+t.value;if(a==='c_man')B.mn[i]=Math.max(1,Math.min(30,+t.value||10));
  if(a==='c_pool'){const p={...perm(B,scelte(B,DB24()).G.cl)},n=+t.value,k=Object.keys(p).find(x=>p[x]===n);p[k]=p[i];p[i]=n;B.pm=p}
  if(a==='c_txt'){B[i]=t.value;if(i!=='align')return salva()}rifai(t)}
const input=t=>{if(t.dataset.a2!=='c_txt'||!B)return false;B[t.dataset.i]=t.value;salva();return true};
const voce=()=>{const b=leggi(),d=b?.c.cl&&DB24().classes.find(c=>c.id===b.c.cl[0]);return d?`Riprendi: ${d.n}, passo ${b.st+1} di 7`:'Sette passi, con le regole italiane già dentro'};
return{A,change,input,voce}}
