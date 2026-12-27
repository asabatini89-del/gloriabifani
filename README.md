# Sito di Gloria Bifani

Pagina unica statica (HTML, CSS, JavaScript senza librerie), pubblicata con GitHub Pages da questo ramo.
Le decisioni di progetto sono in `DIREZIONE.md` e in `progetto/quadro-decisioni.html`.

## Struttura
- `index.html`: tutti i testi della pagina, sezione per sezione (commenti `<!-- 1 · Apertura -->` ecc.).
- `style.css`: colori e caratteri sono variabili in `:root` all'inizio del file.
- `script.js`: ingresso dei blocchi, numeri che contano, simulatore di risparmio, modulo contatti.
- `fonts/`: Cormorant Garamond, Inter, Montserrat (licenza SIL Open Font License 1.1).
- `img/`: monogramma GB (vettoriale ricalcato dalle prove logo), foto di Gloria, logo Credem.
- `progetto/`: tavola del logo, bozze delle direzioni, quadro delle decisioni.

## Come modificare i testi
Apri `index.html` e cambia il testo tra i tag. I punti ancora da completare hanno la classe `tbd`
(appaiono evidenziati in giallo): quando inserisci il testo vero, togli `tbd`.

### Recensioni Google
Nella sezione `<!-- 3 · Recensioni -->` sostituisci ogni blocco segnaposto con:
```html
<figure class="rev rv"><blockquote>Testo della recensione.</blockquote><figcaption>Nome come su Google · mese anno</figcaption></figure>
```

## Il modulo contatti
Non usa server: prepara un'email a gbifani@pfcredem.it nell'app di posta del visitatore.

## Cosa manca prima di pubblicare
- Testi delle 12 recensioni Google e link diretto alla scheda.
- Approvazione Credem: qualifica "Consulente patrimoniale", numeri (15 mln, 100+ clienti, 10+ anni),
  recensioni e testi del sito.
- Come è remunerata la consulenza; se esiste un patrimonio minimo.
- Due o tre frasi di Gloria su di sé.
- Numero di iscrizione all'albo OCF e informativa privacy.
- Foto di Gloria in alta risoluzione (quella attuale è 317×422).
- Dominio gloriabifani.com.
