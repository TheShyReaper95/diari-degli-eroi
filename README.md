# Diari degli eroi

Schede dei personaggi come diari, per D&D 5e (2014 e 2024) e per la campagna «Dopo le Sirene». App statica: i diari restano sul dispositivo di chi gioca, tranne quelli condivisi con il gruppo.

- `js/` interfaccia, regole e lettura dei PDF.
- `data/` testi SRD italiani (CC-BY-4.0) e materiale per i giocatori della campagna. Fonti e licenze sono elencate nell'app.
- `js/creazione.js` e `js/crea.js`: creazione guidata delle schede 2024, con i dati che `sorgenti/tools/build_srd521.py` legge dal PDF italiano dell'SRD 5.2.1.
- `js/stanze.js`: ogni scheda condivisa sta in una stanza sua, che si apre solo con il suo segreto. Chi gioca ha la chiave della propria, il Master l'elenco di tutte. Le regole di Firebase da pubblicare le scrive `regole()`. Identico a `Programma/stanze.mjs` del tavolo, tranne la riga import.
- `js/rete.js` e `js/gruppo.js`: schede condivise con il tavolo del Master su Firebase Realtime Database. Indirizzo e codice del gruppo arrivano solo dal link del Master: non vanno mai scritti in questo repository. `rete.js` è identico a `Programma/rete.mjs` del tavolo.
- `js/posta.js` e `js/messaggi.js`: chat privata, documenti, riassunti di sessione, segreti, morsi, votazioni e tiri fra il Master e i giocatori. Cifrati per il singolo dispositivo (ECDH P-256 e AES-GCM); la chiave privata resta nel browser. `posta.js` è identico a `Programma/posta.mjs` del tavolo.
- Quando il tavolo scrive `orologio` nella scheda, la fascia del giorno (`sir-fas`) la segna il Master: sul telefono sparisce «Passa una fascia». Con un tavolo più vecchio resta tutto a mano.
- `js/suoni.js`: i suoni che il Master fa sentire su un solo telefono, sintetizzati sul posto.
- `sorgenti/tools/` gli script che generano `data/`.
- A ogni nuova versione cambiare `V` in `sw.js`.

App non ufficiale, non affiliata a Wizards of the Coast.
