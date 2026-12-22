// Suoni che il Master fa sentire su un solo telefono. Tutto sintetizzato: nessun file da scaricare, funziona appena la scheda è aperta.
let ctx=null;
// I browser fanno partire l'audio solo dopo un tocco: il primo sulla pagina basta per tutta la sessione.
const sveglia=()=>{try{ctx??=new(globalThis.AudioContext||globalThis.webkitAudioContext)();if(ctx.state!=='running')ctx.resume().catch(()=>{})}catch{}};
if(globalThis.addEventListener)for(const x of['pointerup','touchend','keydown'])addEventListener(x,sveglia,{passive:true});

const rumore=(c,s)=>{const b=c.createBuffer(1,Math.ceil(c.sampleRate*s),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=c.createBufferSource();n.buffer=b;return n};
const filtro=(c,type,f,q=1)=>{const x=c.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x};
const vol=(c,v=0)=>{const g=c.createGain();g.gain.value=v;return g};
const lato=(c,p)=>{if(!c.createStereoPanner)return vol(c,1);const x=c.createStereoPanner();x.pan.value=p;return x};
const fila=(...n)=>{for(let i=1;i<n.length;i++)n[i-1].connect(n[i]);return n[0]};
// colpo sordo: un tono che scende, con armoniche che si sentono anche dagli altoparlanti piccoli
function colpo(c,out,t,f,v,dur=.16){for(const[k,g]of[[1,1],[2.02,.5],[3.4,.22]]){const o=c.createOscillator(),a=vol(c);o.frequency.setValueAtTime(f*k*1.5,t);o.frequency.exponentialRampToValueAtTime(f*k,t+.05);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*g,t+.004);a.gain.exponentialRampToValueAtTime(.0001,t+dur);fila(o,a,out);o.start(t);o.stop(t+dur+.02)}}
function soffio(c,out,t,dur,f,q,v,su=.4){const n=rumore(c,dur),b=filtro(c,'bandpass',f,q),a=vol(c);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+dur*su);a.gain.linearRampToValueAtTime(0,t+dur);b.frequency.setValueAtTime(f*.8,t);b.frequency.linearRampToValueAtTime(f*1.25,t+dur*su);b.frequency.linearRampToValueAtTime(f*.7,t+dur);fila(n,b,a,out);n.start(t);n.stop(t+dur)}

const SUONI={
  respiro(c,out,t){const p=lato(c,.5);p.connect(out);for(let i=0;i<3;i++){const x=t+i*2.3;soffio(c,p,x,.95,1500,1.1,.5+i*.12,.6);soffio(c,p,x+1.05,1.15,720,.9,.75+i*.18,.25)}return 7},
  graffio(c,out,t){for(let i=0;i<4;i++){let x=t+i*.85+(i>2?.35:0);const p=lato(c,i%2?.6:-.5),b=filtro(c,'bandpass',2300+i*250,2.2),fine=x+.5+i*.06;fila(b,p,out);
    while(x<fine){const n=rumore(c,.03),a=vol(c),v=.5+Math.random()*.7;a.gain.setValueAtTime(v,x);a.gain.exponentialRampToValueAtTime(.001,x+.028);fila(n,a,b);n.start(x);x+=.011+Math.random()*.02}}return 4.2},
  bussata(c,out,t){[0,.42,.84].forEach((x,i)=>{colpo(c,out,t+x,150,.75+i*.1,.2);soffio(c,out,t+x,.05,900,.8,.5,.1)});return 1.6},
  passi(c,out,t){let x=t;for(let i=0;i<8;i++){const v=.16+i*.1,p=lato(c,i%2?.25:-.25);p.connect(out);colpo(c,p,x,95,v,.17);soffio(c,p,x+.02,.13,520+i*45,.7,v*.7,.15);x+=.72-i*.012}return 6.6},
  battito(c,out,t){let x=t;for(let i=0;i<9;i++){colpo(c,out,x,88,.75,.15);colpo(c,out,x+.24,105,.5,.12);x+=.98-i*.06}return 8},
  sussurro(c,out,t){let x=t;for(let i=0;i<13;i++){const d=.1+Math.random()*.2,p=lato(c,-.7+i*.11);p.connect(out);soffio(c,p,x,d,700+Math.random()*900,3.5,1,.35);soffio(c,p,x,d,2100+Math.random()*1500,4.5,.8,.35);x+=d+(i%4===3?.42:.03)}return 5.5}};

// volume di ognuno, poi un limite morbido: forte abbastanza da un telefono, senza distorcere
const FORZA={respiro:4,graffio:2.4,bussata:1.1,passi:1.6,battito:1.3,sussurro:2.4};
const uscita=(c,s)=>{const g=vol(c,FORZA[s]),l=c.createWaveShaper(),x=new Float32Array(1025);for(let i=0;i<1025;i++)x[i]=.85*Math.tanh((i-512)/512*3);l.curve=x;const d=vol(c,1/3);fila(g,d,l,c.destination);return g};
export const SUONO=s=>Object.hasOwn(SUONI,s);
export const disegna=(c,s,t=0)=>SUONI[s](c,uscita(c,s),t);
// true solo se si sente davvero
export async function suona(s){sveglia();if(!ctx)return false;for(let i=0;i<6&&ctx.state!=='running';i++)await new Promise(r=>setTimeout(r,50));
  if(ctx.state!=='running')return false;disegna(ctx,s,ctx.currentTime+.05);return true}
