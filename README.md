# gloriabifani

Sito di Gloria Bifani, consulente finanziaria (provincia di Ancona, clienti in tutta Italia).

Una sola pagina, senza passaggi di build. Le animazioni usano GSAP 3.12.5, ScrollTrigger e Lenis 1.1.13, salvati nella cartella `vendor/` (nessun caricamento da siti esterni).

| File | Cosa contiene |
|---|---|
| `index.html` | Testi e struttura: presentazione, per chi, come lavoro, simulatori, chi sono, domande e glossario, contatti |
| `style.css` | Colori, caratteri, impaginazione, stati di partenza e animazioni in loop delle icone |
| `script.js` | Motion graphics (apertura, titoli cinetici, scene fissate allo scorrimento), simulatori mutuo e risparmio, modulo contatti |
| `favicon.svg` | Icona del sito |

## Come vederlo

Apri `index.html` nel browser. Per metterlo online basta GitHub Pages (Settings → Pages → cartella principale del ramo).

## Animazioni

Ispirate ai video di prompt-motion.com: ogni sezione è una "scena" con il suo movimento.

1. **Apertura**: nome che sale lettera per lettera, contatore a rulli 000→100%, poi il sipario sale.
2. **Hero**: titolo lettera per lettera, parola finale che ruota (progetti, casa, risparmi, futuro, impresa), campo di punti con un'onda che parte dal sole e segue il mouse, alba che si apre a cerchio, schede che si girano in 3D e galleggiano.
3. **Parole in movimento**: tre righe giganti che scorrono in direzioni opposte, accelerano e si inclinano con la velocità dello scorrimento.
4. **Per chi**: schede che arrivano in 3D e si inclinano sotto il mouse, icone animate in loop.
5. **Metodo**: la sezione si ferma e scorre in orizzontale, una pallina rimbalza sui tre passi e accende i numeri.
6. **Il tempo**: 30 anni di risparmio in uno scorrimento, grafico che si disegna e contatore a rulli.
7. **Simulatori**: il pannello arriva inclinato in 3D e si raddrizza.
8. **Chi sono**: forma che cambia (cerchio, stella, fiore) con punti in orbita, frase che si accende parola per parola.
9. **Domande**: anello di testo che gira, più veloce quando scorri.
10. **Contatti**: "Parliamone." cade e rimbalza, fondo di tessere che ruotano a onde.
11. **Piè di pagina**: il nome gigante sale lettera per lettera.

Sempre presenti: cornice da showreel con scena corrente e timecode, fondi colorati che si aprono a pieno schermo, cursore e pulsanti magnetici sul desktop.

Le animazioni partono anche sui dispositivi con "riduci movimento" attivo: in quel caso l'apertura è più rapida e lo scorrimento resta quello normale del sistema. Se JavaScript è disattivato, la pagina resta completa e ferma.

## Prima di pubblicare

- [ ] Numero di iscrizione all'Albo OCF nel piè di pagina (ora c'è scritto "da inserire").
- [ ] Confermare la ragione sociale della mandante (ora: Credem – Credito Emiliano S.p.A.) e che l'uso del logo nel piè di pagina rispetti le regole del marchio Credem.
- [ ] Via libera della società mandante per il sito e soprattutto per i simulatori.
- [ ] Informativa privacy (il modulo apre l'app di posta del visitatore; i caratteri arrivano da Google Fonts).
- [ ] Gloria rilegge i testi: primo incontro senza costi, firma digitale, videochiamata, risposte alle domande.
- [ ] Facoltativo: foto di Gloria, numero di telefono o WhatsApp.
- [ ] Dominio gloriabifani.com da collegare quando il sito è approvato.
