"""Completa site/data/2024.json con l'SRD 5.2.1 italiano ufficiale (CC-BY-4.0): dati per la creazione guidata,
background, lingue, categorie dei talenti, proprietà e padronanze delle armi, opzioni di metamagia.
Va lanciato dopo build_data.py e si può ripetere: non tocca gli id già usati dai diari salvati.
Uso: python3 -I tools/build_srd521.py IT_SRD_CC_v5.2.1.pdf site/data/2024.json   (serve pdftotext)"""
import json,re,subprocess,sys,unicodedata
pdf,out=sys.argv[1:3]
d=json.load(open(out))
N=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
def col(p,right,h=740): # una colonna della pagina, nell'ordine di lettura (pagina 594 x 783 pt)
    return subprocess.run(['pdftotext','-f',str(p),'-l',str(p),'-x',str(297 if right else 0),'-y','0','-W','297','-H',str(h),pdf,'-'],capture_output=True,text=True,check=True).stdout.replace('\u00ad','').split('\n')
def entries(lines,names,stop): # titolo su una riga, poi il testo: ricuce gli a capo
    r={};cur=None
    for l in lines:
        t=l.strip()
        if t in stop:cur=None
        elif t in names:cur=t;r[t]=[]
        elif cur and t:
            if not r[cur] or r[cur][-1].startswith('Costo:'):r[cur].append(t)
            else:r[cur][-1]+=' '+t
    assert set(r)==set(names),set(names)-set(r)
    return r
PROP=['Accurata','A due mani','Gittata','Lancio','Leggera','Munizioni','Pesante','Portata','Ricarica','Versatile']
MAST=['Colpo di striscio','Doppio fendente','Fiaccare','Graffio','Lentezza','Rovesciamento','Spinta','Vessazione']
META=['Incantesimo '+x for x in('celato','distante','esteso','intensificato','mirato','potenziato','preciso','raddoppiato','rapido','trasmutato')]
stop={'Proprietà di padronanza','Armi improvvisate','Armi','Lista degli incantesimi da stregone'}
TAB=150 # a pagina 103 la tabella delle armi comincia sotto
pr=entries(col(101,1)+col(102,0),PROP,stop);ma=entries(col(102,1)+col(103,0,TAB)+col(103,1,TAB),MAST,stop);me=entries(col(81,1)+col(82,0)+col(82,1),META,stop)
d['arms']=[{'n':k,'t':'Proprietà','x':'\n\n'.join(v)} for k,v in pr.items()]+[{'n':k,'t':'Padronanza','x':'\n\n'.join(v)} for k,v in ma.items()]

SK={N(n):k for k,n in[('acr','Acrobazia'),('ani','Addestrare animali'),('arc','Arcano'),('atl','Atletica'),('fur','Furtività'),('ind','Indagare'),('ing','Inganno'),('inm','Intimidire'),('int','Intrattenere'),('itu','Intuizione'),('med','Medicina'),('nat','Natura'),('per','Percezione'),('prs','Persuasione'),('rap','Rapidità di mano'),('rel','Religione'),('sop','Sopravvivenza'),('sto','Storia')]}
sk=lambda s:sorted(SK.values()) if s=='*' else [SK[N(x)] for x in s.split(',')]
S={N(s['n']):s['id'] for s in d['spells']};sp=lambda s:[S[N(x)] for x in s.split(',')]
I={};[I.setdefault(i['n'],i['id']) for i in d['items']]
def eq(s): # "2 Pugnale, Libro (preghiere), @musica, 15 mo"; con @ sceglie il giocatore
    r=[];mo=0
    for x in s.split(','):
        x=x.strip();m=re.fullmatch(r'(\d+) mo',x)
        if m:mo=int(m[1]);continue
        m=re.fullmatch(r'(?:(\d+) )?(.+?)(?: \((.+)\))?',x);q,n,nt=m.groups()
        r.append([n if n[0]=='@' else I[n],int(q or 1)]+([f'{n} ({nt})'] if nt else []))
    return{'i':r,'mo':mo}
AB=dict(For='str',Des='dex',Cos='con',Int='int',Sag='wis',Car='cha')
#          primarie   serie standard      quante abilità, da quali                                  armature | armi | strumenti
C={
'Barbaro':('For','15 13 14 10 12 8',2,'Addestrare animali,Atletica,Intimidire,Natura,Percezione,Sopravvivenza','leggere, medie e scudi','semplici e da guerra','',
  ['Ascia bipenne,4 Ascia,Dotazione da esploratore,15 mo','75 mo']),
'Bardo':('Car','8 14 12 13 10 15',3,'*','leggere','semplici','tre strumenti musicali',
  ['Cuoio,2 Pugnale,@musica,Dotazione da intrattenitore,19 mo','90 mo']),
'Chierico':('Sag','14 8 13 10 15 12',2,'Intuizione,Medicina,Persuasione,Religione,Storia','leggere, medie e scudi','semplici','',
  ['Giaco di maglia,Scudo,Mazza,@simbolo,Dotazione da sacerdote,7 mo','110 mo']),
'Druido':('Sag','8 12 14 13 15 10',2,'Addestrare animali,Arcano,Intuizione,Medicina,Natura,Percezione,Religione,Sopravvivenza','leggere e scudi','semplici','borsa da erborista',
  ['Cuoio,Scudo,Falcetto,Bastone ferrato (focus druidico),Dotazione da esploratore,Borsa da erborista,9 mo','50 mo']),
'Guerriero':('For,Des','15 14 13 8 10 12',2,'Acrobazia,Addestrare animali,Atletica,Intimidire,Intuizione,Percezione,Persuasione,Sopravvivenza,Storia','leggere, medie, pesanti e scudi','semplici e da guerra','',
  ['Cotta di maglia,Spadone,Mazzafrusto,8 Giavellotto,Dotazione da avventuriero,4 mo','Cuoio borchiato,Scimitarra,Spada corta,Arco lungo,20 Frecce,Faretra,Dotazione da avventuriero,11 mo','155 mo']),
'Ladro':('Des','12 15 13 14 10 8',4,'Acrobazia,Atletica,Furtività,Indagare,Inganno,Intimidire,Intuizione,Percezione,Persuasione,Rapidità di mano','leggere','semplici, e da guerra accurate o leggere','arnesi da scasso',
  ['Cuoio,2 Pugnale,Spada corta,Arco corto,20 Frecce,Faretra,Arnesi da scasso,Dotazione da scassinatore,8 mo','100 mo']),
'Mago':('Int','8 12 13 15 14 10',2,'Arcano,Indagare,Intuizione,Medicina,Natura,Religione,Storia','','semplici','',
  ['2 Pugnale,Bastone ferrato (focus arcano),Tunica,Libro degli incantesimi,Dotazione da studioso,5 mo','55 mo']),
'Monaco':('Des,Sag','12 15 13 10 14 8',2,'Acrobazia,Atletica,Furtività,Intuizione,Religione,Storia','','semplici, e da guerra leggere','uno strumento da artigiano o musicale',
  ['Lancia,5 Pugnale,@scelto,Dotazione da esploratore,11 mo','50 mo']),
'Paladino':('For,Car','15 10 13 8 12 14',2,'Atletica,Intimidire,Intuizione,Medicina,Persuasione,Religione','leggere, medie, pesanti e scudi','semplici e da guerra','',
  ['Cotta di maglia,Scudo,Spada lunga,6 Giavellotto,@simbolo,Dotazione da sacerdote,9 mo','150 mo']),
'Ranger':('Des,Sag','12 15 13 8 14 10',3,'Addestrare animali,Atletica,Furtività,Indagare,Intuizione,Natura,Percezione,Sopravvivenza','leggere, medie e scudi','semplici e da guerra','',
  ['Cuoio borchiato,Scimitarra,Spada corta,Arco lungo,20 Frecce,Faretra,Rametto di vischio (focus druidico),Dotazione da esploratore,7 mo','150 mo']),
'Stregone':('Car','10 13 14 8 12 15',2,'Arcano,Inganno,Intimidire,Intuizione,Persuasione,Religione','','semplici','',
  ['Lancia,2 Pugnale,Cristallo (focus arcano),Dotazione da avventuriero,28 mo','50 mo']),
'Warlock':('Car','8 14 13 12 10 15',2,'Arcano,Indagare,Inganno,Intimidire,Natura,Religione,Storia','leggere','semplici','',
  ['Cuoio,Falcetto,2 Pugnale,Globo (focus arcano),Libro (scienze occulte),Dotazione da studioso,15 mo','100 mo'])}
SV={'Barbaro':'For Cos','Bardo':'Des Car','Chierico':'Sag Car','Druido':'Int Sag','Guerriero':'For Cos','Ladro':'Des Int','Mago':'Int Sag','Monaco':'For Des','Paladino':'Sag Car','Ranger':'For Des','Stregone':'Cos Car','Warlock':'Sag Car'}
for c in d['classes']:
    p,arr,n,frm,arm,armi,stru,e=C[c['n']];assert set(c['sv'])=={AB[x] for x in SV[c['n']].split()},c['n']
    c.update(pri=[AB[x] for x in p.split(',')],arr=dict(zip(AB.values(),map(int,arr.split()))),skn=n,skf=sk(frm),eq=[eq(x) for x in e],
      pr=f"**Armature:** {'Armature '+arm if arm else 'Nessuna'}\n\n**Armi:** Armi {armi}\n\n**Strumenti:** {stru[0].upper()+stru[1:] if stru else 'Nessuno'}")
    c['mas']=[x.get('weaponMastery',2) for x in c['cs']] if c['n'] in('Barbaro','Guerriero') else [2]*20 if c['n'] in('Paladino','Ranger','Ladro') else None

SEMPL='Ascia,Bastone ferrato,Falcetto,Giavellotto,Lancia,Martello leggero,Mazza,Pugnale,Randello,Randello pesante,Arco corto,Balestra leggera,Dardo,Fionda'.split(',')
assert set(SEMPL)<=set(I)
for i in d['items']:
    if i['n'] in SEMPL and i.get('w'):i['w']['sm']=1

d['bg']=[{'n':n,'ab':[AB[x] for x in ab.split()],'ft':ft,'sk':sk(s),'tl':tl,'eq':[eq(e),eq('50 mo')]} for n,ab,ft,s,tl,e in[
 ('Accolito','Int Sag Car','Iniziato alla magia (Chierico)','Intuizione,Religione','Scorte da calligrafo','Scorte da calligrafo,Libro (preghiere),@simbolo,10 Pergamena,Tunica,8 mo'),
 ('Criminale','Des Cos Int','Allerta','Rapidità di mano,Furtività','Arnesi da scasso','2 Pugnale,Arnesi da scasso,Piede di porco,2 Borsa,Abiti da viaggiatore,16 mo'),
 ('Sapiente','Cos Int Sag','Iniziato alla magia (Mago)','Arcano,Storia','Scorte da calligrafo','Bastone ferrato,Scorte da calligrafo,Libro (storia),8 Pergamena,Tunica,8 mo'),
 ('Soldato','For Des Cos','Aggressore selvaggio','Atletica,Intimidire','@gioco','Lancia,Arco corto,20 Frecce,@gioco,Borsa del guaritore,Faretra,Abiti da viaggiatore,14 mo')]]

# specie: taglia, velocità, discendenza da scegliere [nome, trucchetti, incantesimi al 3° e al 5° livello, nota] e usi giornalieri
L=lambda n,c='',s='',x='',**k:{'n':n,'c':sp(c) if c else [],'s':sp(s) if s else [],'x':x,**k}
SPE={
'Dragonide':(['Media'],9,'Antenato draconico',[L(a,x=f'Soffio e resistenza: danni da {t}.') for a,t in[('Argento','freddo'),('Bianco','freddo'),('Blu','fulmine'),('Bronzo','fulmine'),('Nero','acido'),('Oro','fuoco'),('Ottone','fuoco'),('Rame','acido'),('Rosso','fuoco'),('Verde','veleno')]],[['Soffio',0,1],['Volo draconico',1,5]]),
'Elfo':(['Media'],9,'Lignaggio elfico',[L('Drow','Luci danzanti','Luminescenza,Oscurità','Scurovisione fino a 36 metri.'),L('Elfo alto','Prestidigitazione','Individuazione del magico,Passo velato','Dopo un riposo lungo puoi cambiare il trucchetto con un altro da mago.'),L('Elfo dei boschi','Artificio druidico','Passo veloce,Passare senza tracce','Velocità 10,5 metri.',v=10.5)],[]),
'Gnomo':(['Piccola'],9,'Lignaggio gnomesco',[L('Gnomo delle foreste','Illusione minore','','Parlare con gli animali è sempre preparato.',sm=sp('Parlare con gli animali'),u=[['Parlare con gli animali gratuito',0,1]]),L('Gnomo delle rocce','Riparare,Prestidigitazione','','Puoi creare piccoli dispositivi meccanici.')],[]),
'Goliath':(['Media'],10.5,'Discendenza gigantica',[L(n,x=x,u=[[n,0,1]]) for n,x in[('Brivido gelante','Gigante del gelo.'),('Forza della collina','Gigante delle colline.'),('Fuoco bruciante','Gigante del fuoco.'),('Resistenza della pietra','Gigante delle pietre.'),('Salta-nuvole','Gigante delle nuvole.'),('Tuono tempestoso','Gigante delle tempeste.')]],[['Forma Grande',1,5]]),
'Halfling':(['Piccola'],9,'',[],[]),
'Nano':(['Media'],9,'',[],[['Esperto minatore',0,1]]),
'Orco':(['Media'],9,'',[],[['Resistenza implacabile',1,1]]),
'Tiefling':(['Media','Piccola'],9,'Retaggio immondo',[L('Abissale','Spruzzo velenoso,Taumaturgia','Raggio di infermità,Blocca persone','Resistenza ai danni da veleno.'),L('Ctonio','Tocco gelido,Taumaturgia','Vita falsata,Raggio di affaticamento','Resistenza ai danni necrotici.'),L('Infernale','Dardo di fuoco,Taumaturgia','Intimorire infernale,Oscurità','Resistenza ai danni da fuoco.')],[]),
'Umano':(['Media','Piccola'],9,'',[],[])}
for s in d['species']:s['sz'],s['v'],s['ln'],s['li'],s['u']=SPE[s['n']]
assert len(d['species'])==len(SPE)

O=[f['n'] for f in d['feats']]
for f in d['feats']:
    n=f['n'];f['cat']='D' if n.startswith('Dono') else 'S' if n in('Difesa','Tiro','Combattere con armi possenti','Combattere con due armi') else 'O' if n in('Abile','Aggressore selvaggio','Allerta') or n.startswith('Iniziato') else 'G'
    if f['cat']=='D':f['req']='19° livello'+(', saper lanciare incantesimi' if 'richiamo' in n else '')
    if n=='Lottatore':f['req']='4° livello, Forza o Destrezza 13'
    if n.startswith('Aumento'):f['req']='4° livello'
    f['ab']={'Lottatore':['str','dex'],"Dono dell'offensiva irresistibile":['str','dex'],'Dono del richiamo degli incantesimi':['int','wis','cha']}.get(n,list(AB.values()) if f['cat']=='D' else None)
    if not f['ab']:del f['ab']

d['lang']={'std':['Lingua dei segni comune','Draconico','Nanico','Elfico','Gigante','Gnomesco','Goblin','Halfling','Orchesco'],'rare':['Abissale','Celestiale','Druidico','Gergo delle profondità','Gergo ladresco','Infernale','Primordiale','Silvano','Sottocomune']}
ids=lambda s:[I[x] for x in s.split(',')]
d['pick']={'musica':ids('Ciaramella,Cornamusa,Corno,Dulcimer,Flauto,Flauto di pan,Lira,Liuto,Tamburo,Viola'),'gioco':ids('Carte da gioco,Dadi,Scacchi dei draghi,Tre draghi al buio'),'simbolo':ids('Amuleto,Emblema,Reliquiario'),
 'artigiano':ids('Scorte da alchimista,Scorte da birraio,Scorte da calligrafo,Strumenti da calzolaio,Strumenti da cartografo,Strumenti da conciatore,Utensili da cuoco,Strumenti da fabbro,Strumenti da falegname,Strumenti da gioielliere,Strumenti da intagliatore,Strumenti da inventore,Strumenti da muratore,Strumenti da pittore,Strumenti da soffiatore,Strumenti da tessitore,Strumenti da vasaio')}

# incantesimi sempre preparati delle sottoclassi
SUB={'Dominio della Vita':{3:'Aiuto,Benedizione,Cura ferite,Ristorare inferiore',5:'Parola guaritrice di massa,Rinascita',7:'Aura di vita,Interdizione alla morte',9:'Ristorare superiore,Cura ferite di massa'},
'Giuramento di devozione':{3:'Protezione dal bene e dal male,Scudo della fede',5:'Aiuto,Zona di verità',9:'Faro di speranza,Dissolvi magie',13:'Libertà di movimento,Guardiano della fede',17:'Comunione,Colpo infuocato'},
'Stregoneria draconica':{3:'Alterare se stesso,Globo cromatico,Comando,Soffio del drago',5:'Paura,Volare',7:'Occhio arcano,Charme sui mostri',9:'Conoscenza delle leggende,Richiama drago'},
'Patrono immondo':{3:'Comando,Mani brucianti,Raggio rovente,Suggestione',5:'Nube maleodorante,Palla di fuoco',7:'Muro di fuoco,Scudo di fuoco',9:'Costrizione,Piaga degli insetti'}}
TERRA={'Arida':'Dardo di fuoco,Mani brucianti,Sfocatura|Palla di fuoco|Inaridire|Muro di pietra','Polare':'Blocca persone,Nube di nebbia,Raggio di gelo|Tempesta di nevischio|Tempesta di ghiaccio|Cono di freddo','Temperata':'Passo velato,Sonno,Stretta folgorante|Fulmine|Libertà di movimento|Traslazione arborea','Tropicale':'Fiotto acido,Raggio di infermità,Ragnatela|Nube maleodorante|Metamorfosi|Piaga degli insetti'}
for s in d['subs']:
    if s['n'] in SUB:s['sp']={k:sp(v) for k,v in SUB.pop(s['n']).items()}
    if s['n']=='Circolo della Terra':s['terra']={k:dict(zip((3,5,7,9),map(sp,v.split('|')))) for k,v in TERRA.items()};TERRA=None
assert not SUB and TERRA is None,(SUB,[s['n'] for s in d['subs']])

d['features']=[f for f in d['features'] if f['n'] not in META]+[{'n':k,'cl':'Stregone','l':2,'x':'\n\n'.join(v),'opt':1} for k,v in me.items()]
for f in d['features']:
    m=f.get('opt') and re.match(r'Prerequisito: warlock di (\d+)',f['x'],re.I)
    if m:f['lv']=int(m[1])
    m=f.get('opt') and re.match(r"[^\n]*supplica\s+(?:del )?(Patto \w+ \w+|Lama \w+)",f['x'])
    if m:f['need']=m[1]
json.dump(d,open(out,'w'),ensure_ascii=False,separators=(',',':'))
print({k:len(v) for k,v in d.items()},[(f['n'],f.get('lv'),f.get('need')) for f in d['features'] if f.get('need')])
