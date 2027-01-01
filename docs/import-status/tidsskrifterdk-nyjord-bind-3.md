# Ny Jord, bind 3 (januar–juni 1889): kildegennemgang og importstatus

Status 30. november 2026: Hele bindets 579 skannede blade er gennemgået ud fra
skanningens sidebilleder, siderækkefølge og registeroplysninger. Alle 14
selvstændige digte i bindets trykte indholdsfortegnelse er transskriberet og lagt
i `fdirs/tidsskrifterdk/1889-ny-jord-bind-3.xml`. Værket er `complete` efter to
fulde facsimilegennemgange og en afsluttende, uafhængig genkontrol. Selvstændig
prosa er ikke transskriberet; jf. den fælles afgrænsning i #2341.

## Kilde

- *Ny Jord. Nordisk Tidsskrift for Literatur, Videnskab og Kunst.* Redigeret af
  Carl Behrens. 3dje Bind (Januar—Juni 1889). København: P. Hauberg & Komp.,
  Hoffensberg & Trap's Etabl.
- [Skanning på Internet Archive](https://archive.org/details/ny-jord-bind-3),
  identifikator `ny-jord-bind-3`, 579 blade. Skanningen af Gentofte-eksemplaret
  gengiver papir og bogkanter i farver.
- [Bindfortegnelse og skanningsnoter](https://uforbederlig.dk/tidsskrifter/Nyjord1888.htm)
  og [Dansk Forfatterleksikon](https://danskforfatterleksikon.dk/1850p/p153669.htm)
  er brugt til at finde og afgrænse bidragene. Oplysningerne er kontrolleret mod
  trykket, ikke overtaget fra registrene.
- Blad 0–1 er registerudskrifter fra Uforbederlig, blad 2 er bindets titelblad,
  blad 3 er et versoblad med et lille ornament, og blad 4–5 er den trykte
  indholdsfortegnelse. Der er ingen særskilt grafisk forside i denne skanning.

## Sidetal og faksimiler

Trykt side *n* svarer til blad *n* + 5 (nulbaseret) og til Kalliopes
facsimileside *n* + 6 (enbaseret). `facs` er altid bladnummeret med tre cifre,
fx `048.jpg` for trykt s. 43. Kilden registrerer
`facsimile="ny-jord-bind-3" facsimile-pages-num="579"` og
`facsimile-pages-offset="6"`. Alle 579 blade og 5.211 miniaturer er
synkroniseret. Alle bladene med medtaget tekst, titelbladet, registret og
slutbladet svarer på webserveren.
[Publiceret facsimile](https://kalliope.org/facsimiles/tidsskrifterdk/ny-jord-bind-3/000.jpg).

Bladnummereringen er kontrolleret mod `Ny_Jord_Bind3_page_numbers.json` og
djvu-XML'ens 579 objekter. Trykt side 1 er ikke genkendt af
sidenummer-metadata, men findes på blad 6. Der er ingen manglende eller
dublerede trykte sidetal mellem 1 og 572; derefter følger den upaginerede side.

## Den tilføjede omslagsside

Kildeoversigten oplyser, at en side »formodentlig fra hæfteomslaget på sidste
hæfte« er tilføjet fra Google-skan. Det er kontrolleret visuelt på blad 578:
siden er upageret, har Google- og Princeton University-mærker i fodnoteområdet
og indeholder »Indsendt til Redaktionen« (boganmeldelseslister), »Til »Ny Jord«s
Læsere!« med meddelelsen om, at der ikke udkommer hæfter i juli, august og
september, og at næste hæfte udgår i oktober, dateret 19—6—89 og underskrevet
Carl Behrens. Siden er annoncerings- og redaktionsstof, ikke lyrik og ikke et
rettelsesark. Den er derfor hverken transskriberet som tekstpost eller
registreret som `<errata>`; kilden har `<errata status="none"/>`, og siden er
nævnt i en redaktionel værknote.

## Afgrænsning

Efter #2341 medtages selvstændig lyrik, herunder oversættelser og
gendigtninger. Prosadigtene »Et Digt i Prosa« af Sophus Michaëlis og
Baudelaire-suiten »Digte i Prosa« i Johannes Marers oversættelse står i
trykkets digtafdeling og er transskriberet som prosatekster, ikke som vers;
de 21 prosadigte i Marers udvalg står som selvstændige tekster under fællestitlen.
»Aandsbrødre« er trykt under pseudonymet Antonius Gynt, som i bind 2 er
dokumenteret som Sophus Claussen; teksten er derfor knyttet til `claussen` med
den trykte signatur bevaret i brødteksten. Verscitater i artikler og
anmeldelser er udeladt. Selvstændig prosa er ikke aftalt for bind 3 og er
registreret nedenfor som fravalgt.

## Bidrag i bindet

Importstatus: **medtaget** = transskriberet som tekstforekomst; **fravalgt** =
registreret i oversigten, men ikke transskriberet efter afgrænsningen.

### Digte

| Trykt ophavsangivelse | Titel | Sider | Status |
| --- | --- | --- | --- |
| Daniel Fallström | Idyll | 43 | medtaget |
| Daniel Fallström | Absinth | 44 | medtaget |
| Soph. Michaëlis | Et Digt i Prosa | 65–67 | medtaget (prosadigt) |
| Gustav Wied | Musik | 131–132 | medtaget |
| Gustav Wied | En Ofring | 133 | medtaget |
| Dr. S. Schandorph | Store Trianon | 145–148 | medtaget |
| Ch. Baudelaire, overs. af Johs. Marer | Digte i Prosa | 213–237 | medtaget (prosadigte) |
| Soph. Claussen | Københavnske Vers | 257–261 | medtaget |
| Antonius Gynt | Aandsbrødre | 287–288 | medtaget |
| Niels Strange | Foraarskantate | 334–335 | medtaget |
| Oscar Madsen | Romeo synger til Julie | 380–381 | medtaget |
| M. Lermontov, overs. af Knud Berlin | Vor Tid | 388–389 | medtaget |
| Otto Rud | Gaa paa! | 394 | medtaget |
| Markus Wesenberg | »Det nytter ej—« | 464–465 | medtaget |

### Noveller, fortællinger, skizzer

| Trykt ophavsangivelse | Titel | Sider | Status |
| --- | --- | --- | --- |
| Amalie Skram | Bobler | 24, 97 | fravalgt (prosa) |
| Mons Lie | »Hvor Loti boede« | 134 | fravalgt (prosa) |
| Rosenkrantz Johnsen | Jarmanns Død | 149 | fravalgt (prosa) |
| Dr. Judæus | Et Clair-obscur | 336 | fravalgt (prosa) |
| Mons Lie | Dunst | 382 | fravalgt (prosa) |
| Ove Rode | Brødre | 401 | fravalgt (prosa) |
| Gabriel Finne | Lastens Vej | 449 | fravalgt (prosa) |
| Simon Hammer | »Oteren« | 466 | fravalgt (prosa) |
| Laurids Bruun | Inspektøren fortæller | 497 | fravalgt (prosa) |

### Literære afhandlinger, biografier m.m.

| Trykt ophavsangivelse | Titel | Sider | Status |
| --- | --- | --- | --- |
| Georg Brandes | Den Heibergske Æsthetik | 1 | fravalgt (prosa) |
| Vald. Vedel | Ung Digtning | 68 | fravalgt (prosa) |
| August Strindberg | Om modernt Drama och modern Teater | 193 | fravalgt (svensk prosa) |
| Paul Bourget | Ch. Baudelaire, overs. af Vald. K. | 238 | fravalgt (oversat prosa) |
| Vald. Vedel | En Replik | 281 | fravalgt (prosa) |
| Gustav Hetsch | Hvad vil Richard Wagner | 305 | fravalgt (prosa) |
| Herman Bang | Josef Kainz | 353 | fravalgt (prosa) |
| J. P. | Af hvem er »Faust«? | 390 | fravalgt (prosa) |
| S. Hansen | Om »Creditorer« af Aug. Strindberg | 422 | fravalgt (prosa) |
| Arthur Aumont | Theater-Jubilarer | 443, 571 | fravalgt (prosa) |
| To utrykte Breve fra Edvard Storm og Tode | — | 488 | fravalgt (prosa) |
| J. Nathansen | Hvad vil Richard Wagner? | 558 | fravalgt (prosa) |
| Gustav Hetsch | Hvad vil Hr. J. Nathansen? | 561 | fravalgt (prosa) |

Øvrige registergrupper (videnskabelige afhandlinger og anmeldelser) er alle
prosa og fravalgt efter samme afgrænsning.

## Tekstkontrol

Alle 14 tekstposter er transskriberet fra sidebillederne med to
Tesseract-gennemgange (PSM 3 og PSM 6) som hjælpemiddel; skanningens egen
OCR-tekst er kun brugt til at finde og kontrollere kandidater. Hver side med et
medtaget bidrag er læst visuelt for ordlyd, tegnsætning, verslinjer, strofer,
indryk og sideskift.

## Kontrol og rettelser efter uafhængig gennemgang

En uafhængig korrekturlæsning sammenlignede alle 14 tekstposter med
sidebillederne og afleverede seks fund. Følgende er rettet i XML og
genkontrolleret af korrekturlæseren:

- »En Ofring« havde et ekstra afsluttende anførselstegn efter kommaet i
  »Nøgen laa Du,«; trykkets lille plet er ikke et tegn.
- Samme digts tankestreger var gengivet med tre streger i første linje; trykket
  har to streger på den linje og tre på den næste.
- »Digte i Prosa« havde »vil idet forøge«; trykket har »vil det forøge« (s. 217).
- »Romeo synger til Julie« havde en fysisk ombrydning efter »besejret« som
  verslinjeskift; linjen er samlet igen som i de øvrige ombrudte linjer i digtet.
- »Vor Tid« og »Det nytter ej« havde blanklinjer mellem næsten hver verslinje.
  De er fjernet, så kun trykkets egne strofegrænser er bevaret.

Korrekturlæseren rejste desuden tvivl om `facsimile-pages`-værdierne. Fundet er
afvist med dokumentation: `facsimile-pages` er et enbaseret interval
(`docs/xml-work-format.md`), og bind 2 bruger `pages="1"` med
`facsimile-pages="7"`. De nuværende værdier følger samme offset på 6, mens
`<pb facs>`-filnavnene er nulbaserede (trykt s. 43 → `048.jpg`).

Helværksstrukturalysen meldte kandidater i Wieds og Claussens frie vers, i
Schandorphs uregelmæssige strofer og i de lange strofer i Lermontov. Alle
kandidater er vurderet mod facsimilet af den uafhængige læser og afvist som
bevidste, trykte former. Korrekturattest: `hy4-flash-free`,
2026-11-30T08:01:42Z.

## Relationer og personer

»Romeo synger til Julie« er knyttet som variant til `madsen2026111708`
(1891-udgaven); relationen er fastslået ud fra identisk førstelinje og
tekstforløb, ikke alene titlen. Efter opdelingen af »Københavnske Vers« er
»Københavnsk« knyttet til »Evaslægt« (1917, `claussen20010413b49`)
og »Balnat« til »Balaften« (1899, `claussen2001031933`), der også er
forbundet med 1910-trykket. Første og tredje strofe af »Aaret rundt«
svarer til »Københavnsk« (1899), anden og fjerde til »Aarstider« (1912).
De to delvise sammenfald er markeret med henvisninger i stedet for at
samle de to senere digte i én variantgruppe.

Nye personposter er oprettet for Carl Behrens (redaktør; ID genbrugt fra
bind-1-branchen), Knud Berlin (oversætter; ID genbrugt fra bind-1-branchen),
Marcus Wesenberg (ID genbrugt fra bind-2-branchen), Daniel Fallström,
Mikhail Lermontov og Johannes Marer. Marer og Berlin er registreret som
oversættere med deres egne tekst-id’er. »Antonius Gynt« er ikke oprettet som
separat person; teksten er knyttet til `claussen` med den trykte signatur
bevaret.

Niels Strange og Otto Rud er kun dokumenteret som trykte signaturer i dette
bind. Deres personposter har `biography-status status="not-found"` med
dokumenteret søgning, og de skal have en synlig biografi, hvis en kilde
senere identificeres.

## Rettelser efter CI

Første CI-kørsel fandt to kategorier af fejl, som er rettet:

- »Musik« havde »forgår«; facsimilet (blad 137, s. 132) viser tydeligt
  »forgaar« med to a'er, og teksten er rettet dertil.
- »Digte i Prosa« har stednavnet »Torneå« (s. 236, blad 241), som er trykt
  med å. Den kildebekræftede særform er bevaret med
  `ignore-tests="single-a-ring-in-text"` på teksten; begrundelsen hører til
  denne overlevering og PR'en, ikke til en læserrettet note.
- Fallströms litterære periode er ændret til `se-nittitalisme`, og Lermontovs
  personpost følger den gældende konvention for udenlandske digtere
  (`country="un" nationality="ru"`), så `build-static` kan registrere
  perioderne inden for landeområdet. Et ikke understøttet `wikipedia-sv`-id er
  fjernet, og Strange og Rud har fået `?`-datoer og en dokumenteret litterær
  periode, som korpustesten kræver for personposter med ukendte livsdata.
- De to prosadigte har ikke længere `<firstline>`, da de har trykt titel og
  kun prosablokke. Et `<pb>` i »Københavnske Vers« stod sidst på forrige
  XML-linje; det er flyttet til første tegn på den nye side (trykt s. 259).

## Validering

- `xmllint --noout --relaxng schemas/kalliopework.rng`: OK for begge nye
  værkfiler.
- `node tools/format-work-xml.js` og `node tools/format-metadata-xml.js`:
  kanonisk output.
- Titelblads-QA: `pass`; `1889-ny-jord-bind-3-p1.jpg` promoveret fra scratch.
- Sideinventar og `audit-pagebreaks.js`: 53 sider, 0 issues.
- Helværksstrukturanalyse og OCR-kandidataudit: kørt på alle digte; kandidater
  vurderet mod sidebillederne. Trykket er Antiqua, så lang-s-kandidaterne er
  alle falske positiver.
- Uafhængig facsimilegennemgang af alle 14 tekstposter: seks fund rettet og
  genkontrolleret, ét dokumentationsfund afvist.
- `npm test -- --runInBand --runTestsByPath __tests__/corpus/pagebreaks.test.js`:
  42/42 bestået.
- `npm run check-text-quality -- --min-date=2021-01-01`: ingen
  tekstkvalitetsfejl (15 eksisterende advarsler andetsteds i korpusset).
- `npm run build-static` med CI-flag: exit 0.
- `make test`: 153 test suites bestået (1 sprunget over), 2.812 tests bestået,
  9 sprunget over, exit 0.

## Usikkerheder

- Indholdsfortegnelsen angiver kun første side for flere digte, der fortsætter
  på næste side; de faktiske sideintervaler er aflæst af trykket og vist
  ovenfor.
- »Gaa paa!« har udråbstegn i den trykte overskrift; Kalliopes titelfelter
  normaliserer afsluttende tegnsætning væk.
- »Det nytter ej—« er trykt med anførselstegn og tankestreg i overskriften;
  titelfeltet er normaliseret til »Det nytter ej«.

## Forlæg for oversættelserne

Johannes Marers »Digte i Prosa« rummer 21 af Charles Baudelaires *Petits
poëmes en prose*, i *Œuvres complètes de Charles Baudelaire*, bind IV,
Michel Lévy frères, Paris, 1869. Førstelinjer, tekstforløb og trykkets
indholdsfortegnelse identificerer originalerne. Tabellen angiver hver
originals første trykte side i denne udgave.
[Digitalisering af 1869-trykket](https://archive.org/details/petitspoemesenp00baudgoog).

| Titel i Ny Jord | Original | Nr. | Begynder s. |
|---|---|---|---:|
| Den Fremmede | L’Étranger | I | 7 |
| Maanens Velgærninger | Les Bienfaits de la lune | XXXVII | 113 |
| Hunden og Flaconen | Le Chien et le Flacon | VIII | 20 |
| Paa Kirkegaarden | Le Tir et le Cimetière | XLV | 131 |
| Kunstnerens Confiteor | Le Confiteor de l’artiste | III | 9 |
| Klokken et om Morgenen | À une heure du matin | X | 25 |
| En Verden i dine Lokker | Un Hémisphère dans une chevelure | XVII | 47 |
| Slaa de Fattige ned! | Assommons les pauvres! | XLIX | 142 |
| Den galante Skytte | Le galant Tireur | XLIII | 128 |
| Berus Jer! | Enivrez-vous | XXXIII | 106 |
| Gid jeg kunde male! | Le Désir de peindre | XXXVI | 111 |
| Thyrsosstaven | Le Thyrse | XXXII | 104 |
| Havnen | Le Port | XLI | 120 |
| Strikken | La Corde | XXX | 92 |
| Allerede! | Déjà! | XXXIV | 107 |
| Hver sin Kimære | Chacun sa chimère | VI | 16 |
| Suppen og Skyerne | La Soupe et les Nuages | XLIV | 130 |
| Den Fattiges Legetøj | Le Joujou du pauvre | XIX | 53 |
| En Spøgefugl | Un Plaisant | IV | 11 |
| En Racehest | Un Cheval de race | XXXIX | 117 |
| Any where out of the world | Any where out of the world — N’importe où hors du monde | XLVIII | 140 |

Knud Berlins »Vor Tid« er Lermontovs »Дума«. Den første trykte russiske
version i *Отечественные записки*, 1839, bd. I, nr. 2, afd. III, s. 148–149,
mangler de to vers om frygt for faren og trældom over for magten, som Berlin
oversætter. [Digitalisering af førstetrykket](https://books.google.com/books?id=dLJiAAAAcAAJ&pg=PA148). `berlin2027010108` henviser til `lermontov2027010101`, den fulde version i *Сочинения М. Ю.
Лермонтова*, udg. Pavel Viskovatov, bind I, V. F. Richter, Moskva, 1891,
s. 272–273. Den danske oversættelse og denne udgave har begge 44 vers.
[Trykt russisk udgave](https://imwerden.de/pdf/lermontov_sochineniya_tom1_1891_text.pdf#page=297).

Oversætternes konkrete eksemplarer er ukendte. Gennemgangen fandt ingen
særskilte mottoer blandt bindets 14 tekstposter.

## Genkorrektur i #2485

Alle 14 tekstposter er genlæst på 53 trykte sider. Titelbladet, begge
indholdsblade og den tilføjede omslagsside er kontrolleret særskilt.
Den uafhængige genkorrektur er attesteret i XML'en den 30. november 2026.

- De to prosateksters afsnitsgrænser, førstelinjeindryk og lodrette afstande
  er genskabt ud fra trykket. Den trykte fodnote til »Strikken« er bevaret,
  og parentesen fra fodnotetegnet er fjernet fra brødteksten.
- Sideskiftene i »Musik« og »Store Trianon« er flyttet til de faktiske
  versgrænser. I »Store Trianon« er del II's udskilte enkeltvers genskabt.
- Indryk og typografi er rettet i blandt andet »Aaret rundt« og
  »Aandsbrødre«. Skillelinjerne i »Foraarskantate« og de to afstande
  mellem versgrupperne i »Romeo synger til Julie« er gengivet.
## Sammenlægning med bind 1 og 2

De 14 poster fra genkorrekturen er fordelt på 36 tekster. »Københavnske Vers«
er delt efter de tre trykte overskrifter på s. 257, 258 og 261. Marers 21
prosadigte har hver sin titel, sit eget sidetal og sin egen forlægsnote
under fællesrubrikken »Digte i Prosa« (s. 213–237). »Den Fremmede« linker
til `baudelaire2026112216`. Alle 21 har nu et internt oversættelseslink.
Den [digitale udgave](https://fr.wikisource.org/wiki/Petits_Po%C3%A8mes_en_prose)
er sammenholdt med de 52 tekster i `baudelaire/1868-1870-oeuvres-completes-4` på tekstniveau
(brevet, nr. I–L og epilogen). De tre eksisterende id’er er bevaret.
Der er ikke udført OCR eller to nye facsimilekorrekturer. Derfor står
værket fortsat som `incomplete`. Samlingen står som sektion i bind IV i
[BnF’s syvbindsudgave](https://catalogue.bnf.fr/ark:/12148/cb30066456s).
Undtagelsen for »Torneå« gælder alene `marer2027010121`.

Dateringerne »Jan.-Febr. 1889.« og »1885.« hos Sophus Claussen er bevaret
i teksten. Ingen af dem angiver en bestemt dag.
