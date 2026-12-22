"""Costruisce site/data/2014.json e 2024.json dai testi SRD italiani (CC-BY-4.0)."""
import json,os,re,sys,unicodedata
RPG,QE,ENG,OUT=sys.argv[1:5]
def norm(s):
    s=unicodedata.normalize('NFD',s.lower()); return re.sub(r'[^a-z0-9]','',''.join(c for c in s if not unicodedata.combining(c)))
rd=lambda p:open(p,encoding='utf8').read()
jl=lambda p:json.load(open(p,encoding='utf8'))
def fm(t):
    m=re.match(r'---\n(.*?)\n---\n?(.*)',t,re.S); d={}
    for l in m[1].split('\n'):
        k=re.match(r'([\w-]+): ?(.*)',l)
        if k: d[k[1]]=k[2].strip().strip('"')
    return d,m[2].strip()
lst=lambda s:[x.strip().strip('"') for x in s.strip('[]').split(',') if x.strip()]
SCH={'abjuration':'Abiurazione','conjuration':'Evocazione','divination':'Divinazione','enchantment':'Ammaliamento','evocation':'Invocazione','illusion':'Illusione','necromancy':'Necromanzia','transmutation':'Trasmutazione'}
CL={'Barbarian':'Barbaro','Bard':'Bardo','Cleric':'Chierico','Druid':'Druido','Fighter':'Guerriero','Rogue':'Ladro','Wizard':'Mago','Monk':'Monaco','Paladin':'Paladino','Ranger':'Ranger','Sorcerer':'Stregone','Warlock':'Warlock'}
CAST={'Bard':('full','cha'),'Cleric':('full','wis'),'Druid':('full','wis'),'Wizard':('full','int'),'Sorcerer':('full','cha'),'Paladin':('half','cha'),'Ranger':('half','wis'),'Warlock':('pact','cha')}
SAVES={'Barbarian':'str con','Bard':'dex cha','Cleric':'wis cha','Druid':'int wis','Fighter':'str con','Rogue':'dex int','Wizard':'int wis','Monk':'str dex','Paladin':'wis cha','Ranger':'str dex','Sorcerer':'con cha','Warlock':'wis cha'}
HD={'Barbarian':12,'Fighter':10,'Paladin':10,'Ranger':10,'Wizard':6,'Sorcerer':6}
KG=lambda lb:round(lb*.5,2) # come nelle edizioni italiane: 1 lb = 0,5 kg
cap=lambda s:s[:1].upper()+s[1:]
DMG={'slashing':'taglienti','piercing':'perforanti','bludgeoning':'contundenti'}
def cap3(s): return cap(re.sub(r'^1 azione','Azione',s))

def sect(md,lev='###'):
    out=[];cur=None
    for l in md.split('\n'):
        m=re.match(r'^(#{2,3}) (.*)',l)
        if m:
            cur=[m[2].strip(),[],m[1]] ; out.append(cur)
        elif cur: cur[1].append(l)
    return [(a,'\n'.join(b).strip(),h) for a,b,h in out]

def e2014():
    W,T=RPG+'/world',RPG+'/translations/it/world'
    q=jl(QE+'/srd-5e/spells.json'); q=q if isinstance(q,list) else list(q.values())[0]; Q={norm(x['name']):x for x in q}
    sp=[];cl=[];ft=[];sub=[];fe=[]
    for f in sorted(os.listdir(W+'/topics')):
        d,en=fm(rd(f'{W}/topics/{f}')); 
        if not os.path.exists(f'{T}/topics/{f}'): continue
        t,it=fm(rd(f'{T}/topics/{f}')); n=t['name']; E=f[:-3]; c=d.get('category')
        if c=='spell':
            x=Q[norm(n)]; h=''
            m=re.search(r'\*\*\*Ai livelli superiori\.?\*\*\*\.?\s*(.*)',it,re.S|re.I)
            if m: h=m[1].strip(); it=it[:m.start()].strip()
            o=dict(id=norm(E),n=n,en=E,l=int(d['spell-level']),s=SCH[d['school'].lower()],r=int(d.get('ritual')=='true'),c=int('oncentra' in d['duration']),t=cap3(x['casting_time']),g=cap(x['range']),d=cap(x['duration']),k=x['components'],cl=[CL[z] for z in lst(d['spell-lists']) if z in CL],x=it)
            if h:o['h']=h
            sp.append(o)
        elif c=='class':
            ss=[s for s in sect(it)]; tab=[r for r in it.split('\n') if re.match(r'\| \d+° \|',r)]; hdr=[x.strip() for x in next(r for r in it.split('\n') if r.startswith('| Livello |')).strip('|').split('|')]
            rows=[[x.strip() for x in r.strip('|').split('|')] for r in tab][:20]; pi=hdr.index('Privilegi')
            kind,ab=CAST.get(E,(None,None)); o=dict(id=norm(E),n=n,en=E,hd=HD.get(E,8),sv=SAVES[E].split())
            if kind:o.update(cast=kind,ab=ab)
            for i,h in enumerate(hdr):
                num=lambda:[int(re.sub(r'\D','',r[i]) or 0) for r in rows]
                if re.match('trucchetti',h,re.I):o['ct']=num()
                if re.match('incantesimi con',h,re.I):o['kn']=num()
            lvl={}
            for i,r in enumerate(rows):
                for p in r[pi].split(','): lvl.setdefault(norm(re.sub(r'\(.*?\)','',p)),i+1)
            pro=[]
            for a,b,h in ss:
                if h=='##' : 
                    if 'Privilegi di classe' in a: continue
                    break
                if norm(a)in('puntiferita','equipaggiamento'):continue
                if norm(a)=='competenze': o['pr']=b; continue
                k=norm(a); L=lvl.get(k) or next((v for z,v in lvl.items() if z and (k.startswith(z) or z.startswith(k))),None)
                if not L:
                    m=re.search(r'(?:dal|al|del|raggiunge il|il) (\d+)° livello',b); L=int(m[1]) if m else 1; print('2014 livello stimato',E,a,L)
                ft.append(dict(n=a,cl=n,l=L,x=b))
            o['tab']=[hdr,rows]; cl.append(o)
        elif c=='subclass':
            C=CL[re.search(r'\[\[(.*?)\]\]',d['class'])[1]]; s0=[(a,b) for a,b,h in sect(it) if h=='###']; F=lst(d['features'])
            sub.append(dict(n=n,en=E,cl=C,x=re.split(r'\n#',it)[0].strip()))
            if len(F)!=len(s0): print('2014 sottoclasse',E,F,[a for a,b in s0])
            for i,(a,b) in enumerate(s0):
                m=re.search(r'(\d+)° livello',b); L=int(F[i].split()[-1]) if len(F)==len(s0) else int(m[1]) if m else 3
                ft.append(dict(n=a,cl=C,sub=n,l=L,x=b))
        elif c=='feat': fe.append(dict(n=n,en=E,x=it))
    rc=[]
    for f in sorted(os.listdir(W+'/creatures')):
        d,en=fm(rd(f'{W}/creatures/{f}'))
        if d.get('category') in('race','species','subrace') and os.path.exists(f'{T}/creatures/{f}'):
            t,it=fm(rd(f'{T}/creatures/{f}')); rc.append(dict(n=t['name'],en=f[:-3],x=it))
    its=[]
    PR={'versatile':'versatile','light':'leggera','finesse':'accurata','thrown':'lancio','heavy':'pesante','two-handed':'a due mani','reach':'portata','loading':'ricarica','ammunition':'munizioni','special':'speciale'}
    ENF=[('armor (','Armatura magica'),('weapon (','Arma magica'),('light armor','Armatura leggera'),('medium armor','Armatura media'),('heavy armor','Armatura pesante'),('shield','Scudo'),('weapon','Arma'),('ammunition','Munizioni'),('potion','Pozione'),('ring','Anello'),('rod','Verga'),('staff','Bastone'),('wand','Bacchetta'),('scroll','Pergamena'),('wondrous','Oggetto meraviglioso'),('tool','Strumenti'),('gaming','Strumenti'),('musical','Strumenti'),('pack','Dotazione'),('vehicle','Veicolo'),('saddle','Finimenti'),('tack','Finimenti'),('focus','Focus'),('symbol','Focus')]
    for f in sorted(os.listdir(W+'/items')):
        d,en=fm(rd(f'{W}/items/{f}')); c=d.get('category','')
        if c=='unarmed strike' or not os.path.exists(f'{T}/items/{f}'): continue
        t,it=fm(rd(f'{T}/items/{f}')); o=dict(id=norm(f[:-3]),n=t['name'],en=f[:-3],c=next((v for k,v in ENF if re.search(r'(^|\W)'+re.escape(k),c)),'Equipaggiamento'))
        m=re.match(r'([\d./]+) ?lb',d.get('weight','')); 
        if m:o['kg']=KG(eval(m[1]) if re.fullmatch(r'[\d./]+',m[1]) else 0)
        m=re.match(r'([\d,.]+) (\w+)',d.get('cost',''))
        if m:o['p']=m[1].replace(',','.')+' '+{'gp':'mo','sp':'ma','cp':'mr','pp':'mp','ep':'me'}.get(m[2],m[2])
        if d.get('rarity'):
            o['m']=1
        if d.get('damage'):
            m=re.match(r'(\S+) (\w+)',d['damage'])
            if m:
                pr=lst(re.sub(r'\([^)]*\)',lambda z:z[0].replace(',',';'),d.get('properties','[]')));o['w']=dict(d=m[1],t=DMG.get(m[2],m[2]),f=int(any('finesse' in p for p in pr)),r=int('ranged' in c),pr=', '.join(re.sub(r'\brange\b','gittata',PR.get(p.split()[0],p.split()[0])+(' '+' '.join(p.split()[1:]) if '(1d' in p else '')) for p in pr))
        m=re.match(r'(\d+)( \+ (?:min\(.*?2.*?\)|dex-mod))?',d.get('armor-class',''))
        if m:o['a']=dict(b=int(m[1]),dx=0 if not m[2] else 2 if 'medium' in c else 9)
        if c=='shield':o['a']=dict(sh=2)
        if it:o['x']=it
        its.append(o)
    cd=[(a,b) for a,b,h in sect(rd(RPG+'/translations/it/rules/Conditions.md'))]
    return dict(spells=sp,classes=cl,subs=sub,features=ft,feats=fe,species=rc,items=its,conds=[dict(n=a,x=b) for a,b in cd])

def e2024():
    D=lambda f:jl(f'{ENG}/data/srd52/{f}.json')['entries']; I=lambda f:jl(f'{ENG}/locales/it/srd52/{f}.json'); N=lambda f:jl(f'{ENG}/locales/en/srd52/{f}.json'); s=lambda i:i.split('/')[-1]
    bold=lambda t:re.sub(r'\n(?=[^\n])','\n\n',t)
    sp=[];L,En=I('spells'),N('spells')
    for e in D('spells'):
        k=s(e['id']);d=e['data'];m=L.get(k+'.material')
        o=dict(id=norm(k),n=L[k+'.name'],en=En[k+'.name'],l=d['level'],s=SCH[d['school']],r=int(d['ritual']),c=int(d['concentration']),t=cap(L[k+'.castingTime']),g=cap(L[k+'.range']),d=cap(L[k+'.duration']),k=', '.join(d['components'])+(f' ({m})' if m else ''),cl=[CL[cap(s(c))] for c in d['classes']],x=bold(L[k+'.desc']))
        if L.get(k+'.higherLevel'):o['h']=L[k+'.higherLevel']
        sp.append(o)
    LF=I('features');lc,sl=I('classes'),I('subclasses');cl=[];ft=[];sub=[];fc={};mark={}
    for e in D('classes'):
        k=s(e['id']);E=cap(k);d=e['data'];lv=d['levels'];o=dict(id=norm(k),n=lc[k+'.name'],en=E,hd=d['hitDie'],sv=[x['target'] for x in e['effects'] if x.get('category')=='save'])
        assert sorted(o['sv'])==sorted(SAVES[E].split()),E
        if E in CAST:o.update(cast=CAST[E][0],ab=CAST[E][1],pp=[l['spellsKnown'] for l in lv])
        if lv[0].get('cantripsKnown'):o['ct']=[l.get('cantripsKnown',0) for l in lv]
        i=1;t=[]
        while f'{k}.spellcasting.{i}.name' in lc: t.append(f"**{lc[f'{k}.spellcasting.{i}.name']}.** "+bold(lc.get(f'{k}.spellcasting.{i}.desc',''))); i+=1
        fc[E]='\n\n'.join(t); cl.append(o)
        o['cs']=[l.get('classSpecific',{}) for l in lv]
    P={}
    for e in D('subclasses'):
        k=s(e['id']);C=CL[cap(s(e['parent']))];P[e['id']]=(C,sl[k+'.name']);sub.append(dict(n=sl[k+'.name'],en=k.replace('-',' ').title(),cl=C))
    seen=set()
    for e in D('features'):
        k=s(e['id']);d=e['data'];n=LF.get(k+'.name');x=LF.get(k+'.desc','')
        if not n: continue
        if 'subclass' in d:C,S=P[d['subclass']]
        else:C,S=CL[cap(s(d['class']))],None
        if not x and ('spellcasting' in k or 'pact-magic' in k): x=fc[cap(s(d['class']))]
        if (n,C,S) in seen or not x: 
            if not x:print('2024 senza testo',k)
            continue
        seen.add((n,C,S)); o=dict(n=n,cl=C,l=d['level'],x=bold(x))
        if S:o['sub']=S
        if 'prerequisites' in d or 'invocation' in k:o['opt']=1
        ft.append(o)
    lf=I('feats');fe=[dict(n=lf[k],x=bold(lf.get(k[:-5]+'.desc',''))) for k in lf if k.endswith('.name') and lf.get(k[:-5]+'.desc')]
    LT=I('traits');ls=I('species');rc=[]
    for e in D('species'):
        k=s(e['id']);ids=[s(x['id']) for x in e['effects'] if x['type']=='trait']+[s(y) for x in e['effects'] if x['type']=='choice' and x.get('grants')=='trait' for y in x['from']]
        rc.append(dict(n=ls[k+'.name'],en=cap(k),x='\n\n'.join(f"### {LT[i+'.name']}\n\n{bold(LT.get(i+'.desc',''))}" for i in ids if i+'.name' in LT)))
    li=I('items');ne=N('items');lp=I('properties');its=[]
    U={'gp':'mo','sp':'ma','cp':'mr','pp':'mp','ep':'me'}; AC={'light':'Armatura leggera','medium':'Armatura media','heavy':'Armatura pesante','shield':'Scudo'}
    for e in D('items'):
        k=s(e['id']);d=e['data'];n=li.get(k+'.name')
        if not n: continue
        o=dict(id=norm(k),n=n,en=ne.get(k+'.name',''),c={'magic-items':'Oggetto magico','adventuring-gear':'Equipaggiamento','weapon':'Arma','tools':'Strumenti','mounts-and-vehicles':'Cavalcature e veicoli','armor':'Armatura'}[d['category']])
        if d.get('weight'):o['kg']=KG(d['weight'])
        if d.get('cost',{}).get('amount'):o['p']=f"{d['cost']['amount']} {U[d['cost']['unit']]}"
        if d['category']=='magic-items':o['m']=1
        w=d.get('weapon')
        if w and w.get('damage'):
            pp=[s(p) for p in w.get('properties',[])];o['w']=dict(d=w['damage']['dice'],t=DMG.get(w['damage']['type'],w['damage']['type']),f=int('finesse' in pp),r=int(w['kind']=='ranged'),pr=', '.join([lp.get(p+'.name',p).lower()+(f" ({w['twoHandedDamage']['dice']})" if p=='versatile' and w.get('twoHandedDamage') else '') for p in pp]+([ 'padronanza: '+lp.get(s(w['mastery'])+'.name','').lower()] if w.get('mastery') else [])))
        a=d.get('armor')
        if a:
            if a['category'] in('shield','shields'):o['a']=dict(sh=2);o['c']='Scudo'
            else:o['a']=dict(b=a['base'],dx=0 if not a.get('dexBonus') else a.get('maxDexBonus') or 9);o['c']=AC[a['category']]
        if li.get(k+'.desc'):o['x']=bold(li[k+'.desc'])
        its.append(o)
    lcn=I('conditions')
    return dict(spells=sp,classes=cl,subs=sub,features=ft,feats=fe,species=rc,items=its,conds=[dict(n=lcn[k],x=bold(lcn[k[:-5]+'.desc'])) for k in lcn if k.endswith('.name')])
def clean(o):
    if isinstance(o,str): return re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]',r'\1',o.replace('\u00ad','').replace('\u00a0',' '))
    if isinstance(o,list): return [clean(x) for x in o]
    if isinstance(o,dict): return {k:clean(v) for k,v in o.items()}
    return o
for ed,fn in(('2014',e2014),('2024',e2024)):
    r=clean(fn()); r['spells'].sort(key=lambda x:(x['l'],x['n']))
    p=f'{OUT}/{ed}.json'
    with open(p,'w',encoding='utf8') as h:
        h.write('{'+',\n'.join(f'"{k}":[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in v)+']' for k,v in r.items())+'}')
    json.load(open(p)); print(ed,{k:len(v) for k,v in r.items()},os.path.getsize(p)//1024,'KB')
