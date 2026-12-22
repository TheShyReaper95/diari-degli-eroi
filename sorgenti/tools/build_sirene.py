"""Dati per i giocatori di «Dopo le Sirene», dal PDF "Personaggi e background" e dal Promemoria.
Solo materiale per i giocatori: niente dal manuale del Master.
Uso: python3 -I tools/build_sirene.py site/data   (dopo build_data.py, da cui riprende condizioni e talenti 2024)"""
import json,sys,os
out=sys.argv[1]
b=json.load(open(os.path.join(out,'2024.json')))
# id, nome, altri nomi, competenze, altra competenza, attrezzo, forza, testo, limite, testo, extra
M=[
('super','Addetta/o al supermercato','ind per sop','','Taglierino, pennarello','Inventario a occhio','Vantaggio alle Ricerche in negozi, market e magazzini. Guardando una stanza già esplorata il DM le dice onestamente se resta qualcosa da prendere.','Mai fatto a botte','Svantaggio al primo tiro per colpire di ogni combattimento.',{}),
('custode','Custode di condominio','atl per','attrezzi da scasso','Mazzo di chiavi, nastro, guanti','Mazzo di chiavi','Apre senza prova, con un’azione, cantine, locali caldaia e porte di servizio dei condomini. Vantaggio con gli attrezzi da scasso sulle serrature ordinarie.','Schiena del custode','Con 4 o più unità di carico ha svantaggio alle prove di Destrezza (Acrobazia, Furtività).',{}),
('comune','Impiegata/o comunale','ind prs itu','','Taccuino, tessera municipale','Sa leggere un timbro','Vantaggio a Indagare per valutare avvisi, registri e documenti. Una volta per alba il DM le dice chi ha prodotto una fonte esaminata e quando.','Fiato da scrivania','Dopo uno Scatto ha svantaggio alle prove di Forza e Destrezza fino alla fine del suo turno successivo.',{'r':['Sa leggere un timbro','a']}),
('corriere','Corriere in bicicletta','acr fur sop','','Lampada frontale, pompa','Gambe da corriere','Velocità 10,5 m. Una volta per alba può usare Scatto come azione bonus.','Non sa aspettare','Se il gruppo resta nascosto o in attesa per un round intero, quel round ha svantaggio a Furtività.',{'v':10.5,'r':['Scatto come azione bonus','a']}),
('oss','Operatore socio-sanitario','med prs itu','','Guanti, garze, agenda','Mani gentili','Quando spende 1 M per curare fuori combattimento aggiunge +2 PF. Stabilizza con vantaggio.','Nessuno resta indietro','Per allontanarsi da una persona ferita in vista serve un TS Saggezza CD 12. Se fallisce, il suo turno seguente lo dedica ad aiutarla.',{}),
('scuola','Collaboratrice/ore scolastica','itu prs per','','Chiavi della scuola, fischietto','Voce da corridoio','Una volta per alba può usare Aiutare su un alleato fino a 9 m di distanza, se lui può sentirla. Conosce gli accessi della Scuola Monteverde.','Ginocchia stanche','Velocità 7,5 m. Le scale contano sempre come terreno difficile.',{'v':7.5,'r':['Voce da corridoio','a']}),
('cuoco','Cuoco di trattoria','sop atl itu','','Coltello da cucina, fornelletto','Dispensa magra','Una volta per notte, con un fornello o un fuoco, trasforma 2 C in 3 razioni di Cibo.','Odore di cucina','Il fornello si sente: cucinare fuori dal rifugio aggiunge 1 Allarme. Se salta un pasto, il giorno dopo ha svantaggio alle prove di Saggezza.',{'r':['Dispensa magra','a']}),
('farmacia','Commessa/o in farmacia','med ind fur','','Pinzette, forbici, prontuario','Conosce le confezioni','Vantaggio a Medicina per identificare farmaci. Una volta per luogo, in farmacie e ambulatori trova 1 M in più se è ancora disponibile.','Mai visto un morto','Il primo non morto che vede ogni giorno le impone un TS Saggezza CD 10: se fallisce è Spaventata fino alla fine del suo prossimo turno.',{}),
('muratore','Muratore in pensione','atl per','attrezzi da muratore','Martello, livella, metro','Occhio da cantiere','Vantaggio alle prove per sfondare, puntellare o barricare. Una volta per campagna riduce di 1 P il costo di un progetto del rifugio.','Anni sulle spalle','Velocità 7,5 m. Svantaggio alle prove di Destrezza (Acrobazia).',{'v':7.5,'sv':['acr'],'r':['Progetto a −1 P (una per campagna)','n']}),
('polizia','Agente di polizia locale','per inm prs','','Fischietto, torcia lunga, radio scarica','La divisa','Vantaggio a Persuasione e Intimidire con civili spaventati. Con un’azione può far muovere un PNG non ostile di metà della sua Velocità.','Il dovere','La riconoscono. Una volta per sessione il DM può far arrivare una richiesta d’aiuto diretta a lei: se la ignora ha svantaggio a Persuasione fino all’alba.',{}),
('studente','Studente liceale','acr ind fur','','Telefono, powerbank, cavi','Smanettone','Spendendo 1 E rimette in funzione un apparecchio (telefono, radio, videocamera, centralina) per una fascia. Vantaggio a Indagare sui dispositivi.','Solo un ragazzo','Gli adulti non lo prendono sul serio: svantaggio a Persuasione con i PNG adulti finché non gli ha reso un servizio.',{}),
('camion','Autotrasportatore','atl sop','veicoli terrestri','Chiave inglese, patente C','Patente C','Sa avviare, spostare e guidare furgoni e camion. Vantaggio ad Atletica per spingere, sollevare e trascinare carichi.','Ore al volante','Svantaggio alle prove di Furtività quando si muove a piedi per più di una zona.',{}),
('capelli','Parrucchiera/e','prs itu rap','','Forbici, phon a batteria scarico','Tutti le raccontano tutto','Una volta per alba fa una domanda in più a un PNG amichevole senza spendere una fascia.','Pelle sottile','Svantaggio ai TS Costituzione contro Esposizione.',{'r':['Una domanda in più','a']}),
('operaio','Operaio di fabbrica','atl ind','attrezzi da meccanico','Cacciavite grande, guanti','Turni duri','Una volta per alba ignora la riduzione di Velocità del carico.','Mani rovinate','Svantaggio alle prove di Rapidità di mano e con attrezzi di precisione.',{'sv':['rap'],'r':['Turni duri','a']}),
('insegnante','Insegnante','sto prs itu','','Registro, gesso, chiavi di un’aula','Calma in classe','Una volta per alba un alleato entro 9 m che fallisce un TS Saggezza contro Spaventato può ritirarlo.','Le mani di una persona di libri','Svantaggio alle prove di Atletica per arrampicarsi o forzare.',{'r':['Calma in classe','a']}),
('disoccupato','Disoccupato da tempo','fur sop ing','','Coltellino, accendino','Abituato a stringere','Una notte senza Cibo non gli dà Indebolimento (una volta ogni tre notti). L’Acqua resta necessaria.','Brutta fama','I PNG del quartiere che lo conoscono partono diffidenti: la prima prova di Persuasione con ciascuno ha svantaggio.',{}),
]
A=[
('fumatore','Fumatore','Ha sempre un accendino: una volta per fascia può fare luce per un’azione e cercare senza svantaggio al buio in quell’azione.','Svantaggio ai TS Costituzione per sforzi prolungati e corse. Senza sigarette per un giorno intero: svantaggio alle prove di Saggezza.',{'r':['Accendino','f']}),
('sportivo','Sportivo della domenica','Una volta per alba ha vantaggio su una prova di Atletica.','Muscoli freddi: svantaggio alla prima prova di Forza o Destrezza dopo un Riposo Lungo.',{'r':['Vantaggio in Atletica','a']}),
('genitore','Genitore','Vantaggio ai TS contro Spaventato quando protegge un bambino o un ferito.','Ha qualcuno fuori dal quartiere. Finché non ha notizie, svantaggio ai TS Saggezza.',{}),
('occhiali','Occhiali da vista','Vantaggio a Indagare su testi e mappe.','Se li perde (un colpo critico subito o una caduta), svantaggio a Percezione e ai tiri per colpire oltre 3 m finché non li recupera.',{}),
('insonne','Insonne','Una notte su due può fare la guardia e ottenere comunque il Riposo Lungo.','Svantaggio alle prove di Percezione nella prima fascia del mattino.',{}),
('asmatico','Asmatico','Conosce ambulatori e farmacie del quartiere: vantaggio a Persuasione con il personale sanitario.','Dopo uno Scatto, TS Costituzione CD 10 o perde la reazione e metà del movimento nel turno seguente. Ogni 3 giorni consuma 1 M per l’inalatore.',{}),
('civile','Volontario di Protezione civile','Vantaggio a Sopravvivenza in piena, allagamenti e crolli. Conosce le procedure di evacuazione.','Si fida dei timbri: svantaggio a Intuizione per mettere in dubbio un avviso ufficiale.',{}),
('scout','Scout da ragazzo','Nodi, fuoco e orientamento: una volta per alba vantaggio su una prova di Sopravvivenza.','Non sa mentire: svantaggio alle prove di Inganno.',{'sv':['ing'],'r':['Vantaggio in Sopravvivenza','a']}),
('ansioso','Ansioso','Sempre all’erta: +2 all’Iniziativa.','Svantaggio ai TS Saggezza contro Spaventato.',{'in':2}),
('praticante','Praticante','Una volta per alba può ritirare un TS Saggezza fallito.','Prima di prendere scorte da una casa dove qualcuno è morto si ferma: quella Ricerca costa un round o un’azione in più.',{'r':['Ritirare un TS Saggezza','a']}),
('chiacchiere','Chiacchierone','Vantaggio a Persuasione per ottenere informazioni da un PNG che non è ostile.','Svantaggio a Furtività quando si muove insieme ad altri.',{}),
('allergico','Allergico','Tiene un kit personale: una volta per campagna ha 1 M in tasca che non conta nel carico.','In magazzini polverosi, serre e cantine, TS Costituzione CD 10 alla prima Ricerca: se fallisce starnutisce, +1 Allarme.',{'r':['1 M in tasca (una per campagna)','n']}),
('diabetico','Diabetico','Sa razionare: con 1 C in più al giorno non subisce alcun effetto della malattia.','Senza 1 M ogni 4 giorni (insulina o farmaci) prende 1 livello di Indebolimento che non si recupera finché non la assume.',{}),
('animalista','Animalista','Gli animali domestici rimasti nel quartiere non lo temono: vantaggio a Addestrare Animali.','Non abbandona un animale in pericolo: per farlo serve un TS Saggezza CD 12.',{}),
]
# nome, età, lavoro in scheda, mestiere, abitudine, For Des Cos Int Sag Car, arma, lama, equipaggiamento, vita, tratto
P=[
('Giulia Neri',29,'Addetta al supermercato','super','sportivo',[10,12,12,14,12,10],'Ombrello robusto','Taglierino',['Zaino','Pennarello'],'Sa orientarsi tra porte di servizio, rotte di consegna e depositi. Faceva i turni del mattino al market di via Argine.','Non spreca niente, anche se ciò significa tornare sui propri passi.'),
('Luca Ferri',47,'Custode di condominio','custode','fumatore',[14,12,14,10,10,10],'Torcia metallica scarica','Cacciavite',['Guanti','Nastro','Chiavi del Deposito'],'A Iris e al Deposito riconosce attrezzature e accessi ordinari. Ha le chiavi di mezzo isolato.','Resta indietro quando qualcuno ha bisogno di una via d’uscita.'),
('Marta Riva',38,'Impiegata comunale','comune','occhiali',[10,10,12,14,12,14],'Ombrello robusto','Taglierino',['Taccuino','Matita','Tessera municipale'],'Sa rintracciare l’autore di un avviso e distinguere un registro da una copia. Lavorava all’anagrafe.','Tiene il conto dei nomi che gli altri tendono a dimenticare.'),
('Nico Serra',23,'Corriere in bicicletta','corriere','ansioso',[10,14,12,10,12,10],'Pompa','Cacciavite',['Lampada frontale (una fascia)','Telefono senza rete','Mantella'],'Memorizza passaggi, ritmo del traffico e ingressi laterali. Conosce ogni scorciatoia tra il canale e la ferrovia.','Parte per primo anche quando sarebbe meglio aspettare.'),
('Samir Conti',35,'Assistente in una casa di riposo','oss','praticante',[12,10,12,10,14,14],'Manico di legno','Coltello da cucina',['Borsa leggera','Coperta','Agenda'],'Sa associare una voce o un gesto familiare a chi si sente smarrito. Ha lavorato otto anni alla RSA del Pioppo.','Lascia sempre un posto anche per chi non era previsto.'),
('Teresa Gallo',61,'Collaboratrice scolastica','scuola','chiacchiere',[12,10,12,10,14,14],'Scopa con manico in ferro','Coltello da cucina',['Chiavi della Scuola Monteverde','Fischietto','Thermos'],'Trent’anni alla Monteverde. Conosce ogni famiglia del quartiere per nome e sa chi ha bisogno di cosa.','Dà ordini a tutti, ma è la prima a tirarsi su le maniche.'),
('Davide Russo',34,'Cuoco di trattoria','cuoco','insonne',[14,12,14,10,12,10],None,'Taglierino',['Fornelletto a gas con mezza bombola','Grembiule','Sale'],'Lavorava alla Trattoria del Ponte. Sa tirare fuori un pasto da qualsiasi avanzo.','Non sopporta di vedere qualcuno mangiare in piedi.'),
('Irene Marchi',26,'Commessa in farmacia','farmacia','allergico',[10,12,12,14,14,10],'Ombrello','Coltello da cucina',['Forbici','Pinzette','Prontuario tascabile'],'Studentessa di farmacia, faceva il tirocinio alla San Rocco. Sa cosa scade e cosa no.','Legge sempre il foglietto illustrativo, anche quando non c’è tempo.'),
('Franco Deiana',66,'Muratore in pensione','muratore','civile',[14,10,14,12,12,10],'Martello','Cacciavite',['Livella','Metro','Cazzuola','Berretto di lana'],'Ha tirato su mezzo quartiere negli anni Ottanta. Sa quali muri reggono e quali no.','Dice sempre «si può fare», poi spiega quanto costerà.'),
('Sara Fontana',41,'Agente di polizia locale','polizia','genitore',[12,14,10,10,14,12],'Torcia lunga','Coltello da cucina',['Fischietto','Radio portatile scarica','Giacca catarifrangente'],'Vigile di quartiere da dodici anni. La pistola l’ha riconsegnata al comando la mattina delle sirene.','Prova sempre a mettere ordine, anche dove non si può.'),
('Tommaso Villa',17,'Studente liceale','studente','asmatico',[10,14,12,14,12,10],'Mazza da hockey','Taglierino',['Zaino di scuola','Telefono','Powerbank (1 E)','Cavi'],'Quarto anno all’istituto tecnico. Ripara i telefoni dei vicini per pochi euro.','Ha sempre un’idea, raramente la più prudente.'),
('Giorgio Esposito',49,'Autotrasportatore','camion','diabetico',[14,10,14,10,12,12],'Chiave inglese','Cacciavite',['Patente C','*Giubbotto imbottito','Mappa stradale'],'Faceva le consegne notturne per i market della provincia. Conosce ogni strada larga abbastanza per un camion.','Parla poco, mantiene ogni promessa.'),
]
rand=lambda n:{'n':n,'c':'Randello','w':{'d':'1d4','t':'contundenti','f':0,'pr':'Sorda'},'us':12}
lama=lambda n,us=6:{'n':n,'c':'Lama piccola','w':{'d':'1d4','t':'perforanti','f':1,'pr':'Silenziosa'},'us':us}
I=[rand(n) for n in['Ombrello robusto','Torcia metallica','Manico di legno','Mazza da hockey','Chiave inglese','Martello','Pompa','Scopa con manico in ferro']]+[lama(n) for n in['Taglierino','Cacciavite','Coltello da cucina']]
I+=[{'n':n,'c':'Abiti pesanti, +1 alla CA','a':{'p':1}} for n in['Giacca da lavoro','Giubbotto imbottito']]
I+=[{'n':n,'c':'Oggetto'} for n in['Accendino','Borsa leggera','Cavi','Coperta','Fischietto','Forbici','Fornelletto','Garze','Guanti','Lampada frontale','Mantella','Mappa stradale','Mazzo di chiavi','Nastro','Pennarello','Pinzette','Powerbank','Radio portatile','Taccuino','Telefono','Thermos','Torcia a cono','Zaino']]
for i,x in enumerate(I):x['id']='s%d'%i;x['en']=''
R=[
('Come si sopravvive','Primi passi','''Siete persone normali. Non vince chi uccide di più: vince chi torna al rifugio con le scorte e senza farsi sentire. Un combattimento aperto è un piano fallito.

**Ditevi il piano.** Un piano detto ad alta voce dà un vantaggio, uno riuscito dà Ispirazione Eroica.

- Ascolta prima di aprire. Il silenzio del Master è una domanda.
- Decidi prima la via di fuga. Una via preparata ti fa uscire senza attacchi.
- Non finire le fasce. La terza fuori è quella che stanca, la quarta è quella che uccide.
- Non tutto va preso. Una cassa lasciata è meglio di un compagno lasciato.
- Parla con gli umani. Ogni sparo è una pallottola in meno e un nemico in più.
- Le promesse contano. Il quartiere si ricorda di tutto.
- Sii umano. Raccontare, cucinare, seppellire: tiene in piedi la Tenuta.'''),
('Davanti a una porta','Ascoltare, sbirciare, aprire','''| Cosa fai | Tempo | Prova | Rischio |
|---|---|---|---|
| Ascolti | 1 round | Sag (Percezione) CD 12: sai se c’è qualcosa e quanto | |
| Sbirci | 1 round | Des (Furtività) CD 12 | Se fallisci ti sentono |
| Apri piano | 1 round | Des (Furtività) CD 12 | Se fallisci: cigolio, Allarme +1 |
| Forzi (piede di porco) | 2 round | For (Atletica) CD 12 | Sempre Allarme +1 |
| Sfondi | 1 azione | For CD 15 | Sempre Allarme +2 |'''),
('Uccidere in silenzio','Agguato con arma Silenziosa','''Arrivi a 1,5 m da un morto che non ti ha notato (Furtività contro la sua Percezione) con un’arma **Silenziosa**, come la piccola lama che ognuno ha in scheda.

- Lento ed Eco muoiono con un colpo.
- Un Ghermitore solo con un colpo ottimo o tenuto fermo da un compagno.
- Gonfi e Branco: non si può, evitali.

Se manchi, ti afferra.'''),
('Il rumore e l’Allarme','Da 0 a 6, si azzera all’alba','''- Ogni round di mischia aperta: Allarme +1, con qualunque arma.
- Uno sparo: +2. In mischia conta solo il +1 a round.
- Un colpo d’agguato con arma Sorda su un bersaglio ignaro: +1.
- Armi Rumorose: sempre +2.

A **3** arrivano altri morti. A **6** arriva qualcosa di molto peggio.

Lanciare un sasso o un’esca a sveglia sposta l’attenzione altrove.'''),
('Le armi','Etichette, usura, riparazioni','''**Silenziosa.** Coltello, cacciavite, mannaia, ascia, lancia, picozza, balestra: uccidi senza rumore.

**Sorda.** Ombrelli, torce, mazze, tubi, martello, piede di porco: niente uccisione silenziosa, un colpo d’agguato fa Allarme +1.

**Rumorosa.** Pistola, molotov, esca: Allarme +2.

**Usura.** Tira il dado a fine scena se l’arma ha colpito, e subito con un 1 naturale. Con 1 o 2 scende di un passo: d12, d10, d8, d6, d4. Un d4 che fa 1 o 2 rompe l’arma.

**Riparare.** 1 P e una fascia al banco. Con il nastro si arriva solo fino a d6.

Due armi in scheda non occupano slot. Le altre ne occupano 1, o 2 se a due mani.'''),
('Barricare','Puntellare, barricare, rinforzare','''| Livello | Come | Tempo | Regge a |
|---|---|---|---|
| Puntellata | Sedia sotto la maniglia | 1 round, in silenzio | CD 12 |
| Barricata | Mobili pesanti | 2 round (1 in due), Rumore +1 | CD 15 |
| Rinforzata | Assi e chiodi, 1 P | 3 round, Rumore +1 | CD 18 |

Ogni personaggio che tiene la porta (usa la sua azione) toglie 2 alla spinta dei morti.'''),
('Esplorare e cercare','La giornata in quattro fasce','''Una giornata ha **4 fasce** da circa 3 ore. Muoversi, cercare, trattare: ognuna costa tempo. Potete dividere il gruppo: più cose nella stessa fascia, più rischi.

**Ricerca.** Int (Indagare) o Sag (Percezione) CD 15. Successo: fino a 5 unità. Al buio hai svantaggio.

**Fonti.** Una fonte è un’ipotesi. Due fonti indipendenti fanno una Verifica: PX e vantaggio, una volta al giorno, su una prova che la riguarda.

**Luce.** 1 E vale una fascia di luce per la squadra.'''),
('Scorte e carico','A, C, P, M, E','''**A** acqua · **C** cibo · **P** parti · **M** medicine · **E** energia.

Porti 5 unità più l’equipaggiamento in scheda. Da 5 unità la Velocità cala di 1,5 m. Una cassa vale 7 unità: servono due persone o un mezzo.

Ogni notte: 1 A e 1 C a testa, o prendi Indebolimento e fai solo un Riposo Breve.'''),
('Tenuta','La mente, da 6 a 0','''**−1** per il primo Branco del giorno o per aver visto qualcuno trasformarsi (TS Sag CD 12 fallito), per aver ucciso un umano o un morto che conoscevi, per la morte di un compagno o di un PNG caro, per aver abbandonato chi chiedeva aiuto.

**+1** la domenica senza ammanchi e per un momento umano giocato, una volta a sessione.

- **6 Lucido:** ripeti un TS Sag a sessione.
- **5 e 4 Teso:** nessun effetto.
- **3 e 2 Scosso:** svantaggio ai TS Sag e alle prove di Car.
- **1 Al limite:** come Scosso, e al primo pericolo della scena tira 1d6: con 1 resti bloccato un round.
- **0 Crollo:** fuori scena fino a domenica, poi riparti da 2 con il massimo ridotto di 1 per sempre.'''),
('Fatica','Il corpo, da 0 a 4','''**+1** per ogni fascia oltre la terza, uno scontro lungo, una corsa, tenere una porta. **+2** per una notte senza dormire.

- **0 Riposato:** +1d4 a una prova nella giornata.
- **2 Stanco:** svantaggio a Furtività.
- **3 Sfinito:** svantaggio a tutte le prove, niente uccisioni silenziose.
- **4 Collasso:** +1 Indebolimento e torni a 3.

**Recupero.** Riposo breve −1. Notte al rifugio: torni a 0, o a 1 se hai fatto un turno di guardia. Notte fuori: −1.'''),
('Indebolimento','−2 ai d20 e −1,5 m per livello','''**+1** per una notte senza A o C, per il freddo senza Calore, per la Febbre del canale, per un collasso da Fatica.

Ogni livello toglie 2 a ogni d20 e 1,5 m di Velocità. A 6 si muore.

**−1** con un Riposo Lungo al riparo, mangiato e bevuto.'''),
('Morso, febbre e ferite gravi','Quando il corpo cede','''**Esposizione.** TS Cos CD 11 subito dopo il morso, poi la prima e la seconda notte. 1 M entro la notte la cancella. Nasconderlo è una scelta, e ha un prezzo.

**Febbre del canale.** 1 livello di Indebolimento che resta finché non ricevi 1 M e una settimana di riposo.

**Ferite gravi.** A 0 PF e vivo, tira 1d8.

| d8 | Ferita | Effetto |
|---|---|---|
| 1–2 | Costole | Svantaggio a For e Atletica, 2 settimane |
| 3 | Taglio | 1 M entro 3 giorni |
| 4 | Caviglia | −3 m, 2 settimane |
| 5 | Mano | Svantaggio agli attacchi, 3 settimane |
| 6 | Commozione | Svantaggio a Int e Sag, 1 settimana |
| 7 | Cicatrice | |
| 8 | Perdita permanente | Ispirazione a ogni sessione |'''),
('Riposo, freddo e notte','Dove dormi conta','''Il Riposo Lungo si fa solo al riparo e con la razione. All’aperto c’è solo il Riposo Breve.

**Calore.** Serve dal 15 novembre. Senza: TS Cos CD 10 (novembre e dicembre), 13 (gennaio e febbraio), 15 nella settimana del gelo.'''),
('Al rifugio, la domenica','Bocche, lavori, Calore','''Si sfamano le bocche (1 cassa A e 1 cassa C a testa), si assegnano i lavori: orti, pesca, legna, guardia, cura, costruire, trattare, officina. Dal 15 novembre serve Calore. Chi resta a stomaco vuoto prende Indebolimento.'''),
('Trattare','Con gli umani si parla','''Persuasione o Intimidire CD 15, con un’offerta. Le fazioni ricordano: patto mantenuto +1 Fiducia, promessa rotta −2.

A +2 la fazione offre il suo aiuto speciale. A −2 smette di trattare. A −3 diventa ostile.'''),
('Costruire','Al banco o sul campo','''Al banco: base e Parti, prova di Int CD 10, 12 o 15, qualche fascia di tempo.

Con nastro e 10 minuti, sul campo: lancia, fionda, molotov.'''),
('Esperienza','PX del gruppo e livelli','''I PX arrivano da Verifiche, soccorsi, opere al rifugio e obiettivi d’atto. Uccidere non dà PX. Sono condivisi da tutto il gruppo.

| PX | 0 | 2 | 4 | 7 | 10 | 14 | 19 |
|---|---|---|---|---|---|---|---|
| Livello | 1 | 2 | 3 | 4 | 5 | 6 | 7 |

A ogni livello: +5 + Cos PF e un talento. Dal 5° la competenza sale a +3.'''),
('Creare un Superstite','Sei passi','''1. **Caratteristiche:** distribuisci 14, 14, 12, 12, 10, 10. Nessuno parte con più di 14.
2. **Mestiere:** tre competenze, un attrezzo, un Punto di forza e un Limite obbligatorio.
3. **Abitudine:** un lato buono e uno cattivo.
4. **Calcoli:** PF 8 + Cos, CA 10 + Des (+1 con giacca da lavoro o abiti pesanti, a discrezione del DM), competenza +2, TS Cos e Sag, Velocità 9 m.
5. **Armi:** un oggetto di tutti i giorni come randello e una piccola lama a scelta tra taglierino, cacciavite e coltello da cucina.
6. **Legame** con un altro del gruppo e un **oggetto affettivo** che porti gratis.

Quando un Limite o un’abitudine costa davvero qualcosa, ricevi Ispirazione Eroica.'''),
]
magic=('Iniziato alla magia','Dono ','Incantatore')
S={'classes':[{'id':'sup','n':'Superstite','en':'Superstite','hd':8,'sv':['con','wis']}],'subs':[],'features':[],'species':[],'spells':[],'items':I,
 'conds':b['conds'],'feats':[f for f in b['feats'] if not f['n'].startswith(magic)],
 'mest':[dict(id=i,n=n,sk=s.split(),pr=p,at=a,f=[fn,ft],l=[ln,lt],**x) for i,n,s,p,a,fn,ft,ln,lt,x in M],
 'abit':[dict(id=i,n=n,f=g,l=c,**x) for i,n,g,c,x in A],
 'pronti':[dict(n=n,eta=e,job=j,m=m,a=a,ab=ab,w=w,b=bl,eq=q,vita=v,tratto=t) for n,e,j,m,a,ab,w,bl,q,v,t in P],
 'regole':[dict(n=n,s=s,x=x) for n,s,x in R],
 'fazioni':[['cortile','Comitato Cortile','Ivo'],['officina','Officina','Ada'],['ambulatorio','Ambulatorio','Elena'],['guardia','Guardia dell’Argine','Valli'],['traghetti','Traghettatori','Rosa'],['silos','Predoni del Silos','Fausto']]}
json.dump(S,open(os.path.join(out,'sirene.json'),'w'),ensure_ascii=False,separators=(',',':'))
print(len(M),len(A),len(P),len(R),[f['n'] for f in S['feats']])
