# Don Quixote: standset import for #2530

Status 7. december 2026: **blokeret af manglende facsimilesider**.
Ingen værk-XML, tekstregistreringer eller publicerede billedfiler er oprettet.
Issue #2530 er ikke løst.

## Bestilt omfang

Kapitel XI og XIV fra Biehls førsteudgave og Liebenbergs reviderede udgave
skal indføres hos Biehl som ufuldstændige publikationsværker. De seks danske
verstekster skal registreres på deres oprindelige plads i kapitlerne med egne
tekst-id'er og forbindes med tre spanske originaltekster fra 1755-udgaven hos
Cervantes. Det samlede omfang er fire kapitler og ni selvstændigt indekserede
verstekster, ikke hele romanen.

## Den konkrete blokering

Kilden er [Biehls første bind hos Det Kgl. Bibliotek](https://www.kb.dk/e-mat/dod/115808135648.pdf),
downloadet 7. december 2026. Filen har 329 PDF-sider og SHA-256:

`e0ae04464f2ad770949dc45354887c086c9ea68fa2c7672cd4e2db2455c4390f`

**Trykte sider 22–23 mangler i den downloadede PDF.**

| PDF-side (1-baseret) | Trykt side | Nulbaseret facsimilefil |
| --- | --- | --- |
| 36 | 21 | `035.jpg` |
| 37 | 24 | `036.jpg` |

De to tilstødende PDF-sider er læst direkte som billeder af både producent og
uafhængig reviewer. Side 21 slutter med »(og de havde giort vel i at komme«
og kustoden »ind«. Side 24 begynder »der stod tilbage at forrettes«.
Det er et manglende tekstforløb i kapitel III, ikke blot usikker OCR af sidetal.

Hullet ligger uden for de bestilte kapitler XI og XIV. Importen er alligevel
standset efter [PDF-skillens](../../.agents/skills/pdf-to-kalliope/SKILL.md)
afsnit »Missing facsimile pages: stop the import and deliver a PR«, som kræver
stop ved manglende sider i hele kildepublikationen, også under det indledende
inventar. Der er ikke fortsat med OCR, transskription eller korrektur efter
konstateringen. Ingen tekst er rekonstrueret eller hentet fra en anden udgave.

## Kontroller gennemført før stoppet

- `tools/ocr-environment` bekræftede de eksisterende PDF-, billed- og
  OCR-værktøjer; ingen systemværktøjer blev installeret.
- Korpusopslag viste eksisterende personposter for Biehl, Cervantes og
  Schandorph og ingen eksisterende Don Quixote-værker hos Biehl eller Cervantes
  i det lokale JSONL-datasæt.
- Den gældende XML-model understøtter indlejrede `<text>`-elementer med egne
  id'er og selvstændig indeksering. Der er derfor ikke påvist behov for en
  kodeændring eller duplikerede digtregistreringer.
- Biehls titelblad på PDF-side 8 blev kontrolleret direkte: første tome,
  Kiøbenhavn 1776, trykt paa Gyldendals Forlag. Det angiver oversættelse efter
  det spanske oplag udgivet i Amsterdam og Leipzig 1755.
- [1865-PDF'ens](https://archive.org/download/densindriigeade00saavgoog/densindriigeade00saavgoog.pdf)
  titelblad på PDF-side 13 blev kontrolleret direkte: *Den sindriige Adelsmand
  Don Quixote af la Manchas Levnet og Bedrivter*, første del, anden udgave,
  revideret af F. L. Liebenberg, med billeder af W. Marstrand, Kjøbenhavn,
  Fr. Wøldikes Forlags-Expedition, 1865. Filen har 602 PDF-sider.
- [Google Books' 1755-post](https://books.google.com/books?id=54VjAAAAcAAJ)
  og titelbladsbilledet bekræftede *Vida y hechos del ingenioso hidalgo don
  Quixote de la Mancha*, tomo primero, Arkstée og Merkus, Amsterdam og Leipzig,
  1755. PDF-hentning gav HTTP 429; et signeret sidebilledlink gav adgang til
  trykt s. 92 med begyndelsen af Antonios sang. De tre originaltekster er ikke
  transskriberet eller fuldt kontrolleret.

Følgende kapitelgrænser blev observeret i facsimilerne før stoppet:

| Udgave | Kapitel | Trykte sider | PDF-sider (1-baseret) |
| --- | --- | --- | --- |
| Biehl 1776 | XI | 83–91 | 98–106 |
| Biehl 1776 | XIV | 110–120 | 125–135 |
| Liebenberg 1865 | XI | 67–74 | 113–122 |
| Liebenberg 1865 | XIV | 90–99 | 136–145 |

Tabellen er en foreløbig kildeafgrænsning, ikke en korrekturattest. Kapitel XI
i 1865 begynder nederst på s. 67 og slutter øverst på s. 74. Hele PDF'ernes
endelige sideinventar og rettelsesarkskontrol er ikke afsluttet. Eksisterende
PDF-tekst er kun brugt diagnostisk. Frisk OCR og tekstkorrektur er ikke udført.
Sidebilleder og arbejdsrapporter ligger uden for repositoryet.

## Genoptagelse og udestående arbejde

Agenten skal først fremskaffe og verificere et facsimile af de manglende
trykte sider 22–23 fra samme udgave, eller en komplet digitalisering af denne
udgave. En rettet kilde skal have ny checksum og et nyt kontrolleret sideinventar;
PDF-sidetal og senere `pb/@facs` må ikke ukritisk videreføres fra filen ovenfor.

Derefter mangler hele tekstimporten: frisk OCR, transskription af de fire
kapitler og tre originaler, de ni versteksters registrering, fuld kilde- og
krediteringskontrol, oversættelsesrelationer, titelbladsbehandling, facsimiler,
to korrekturgennemgange, værkafgrænset variantkontrol og slutvalidering.
Schandorphs konkrete spanske udgave må fortsat ikke hævdes identificeret.
Ingen af disse punkter er attesteret som udført.

## Kontrol af statusrapporten

`make test` afsluttede med exitkode 0: 162 testsuiter og 2.947 tests bestod;
én suite og ni tests blev sprunget over. `git diff --check` bestod.
Resultatet gælder repositoryet med statusrapporten, ikke en gennemført import.
