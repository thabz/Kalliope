# Don Quixote: kapitel XI og XIV for #2530

Importen omfatter kapitel XI og XIV fra Biehls førsteudgave og Liebenbergs
reviderede udgave samt tre spanske originaltekster fra 1755. Alle tre
publikationsværker står som `incomplete`, fordi resten af romanen ikke indføres.

## Registrering

| Fil | Indhold |
| --- | --- |
| `fdirs/biehl/1776.xml` | To kapitler med Biehls tre indlejrede oversættelser |
| `fdirs/biehl/1865.xml` | To kapitler med Schandorphs tre indlejrede oversættelser |
| `fdirs/cervantes/1755.xml` | Antonios sang, Chrysostomos sang og gravskriften på spansk |

Hver af de ni verstekster har eget tekst-id. De danske digte lagres kun én gang,
inde i kapitlerne; deres selvstændige sider og henvisninger til sammenhængen
bygges fra samme registrering. De seks oversættelser har hver en relation til
den tilsvarende konkrete originaltekst. Biehls og Schandorphs oversættelser er
ikke registreret som varianter af hinanden.

Cervantes er originalforfatter. Biehl krediteres som oversætter i førsteudgaven;
i den reviderede udgave krediteres Biehl og Schandorph som oversættere og
Liebenberg som udgiver. Arbejdsdelingen dokumenteres af F. L. Liebenbergs
*Nogle Optegnelser om mit Levned*, 1894, s. 90–91, i
[det verificerede facsimile](https://slaegtsbibliotek.dk/920128.pdf#page=98).
Schandorph er de tre indlejrede digtes effektive tekstforfatter i 1865-udgaven.

## Kilder og afgrænsning

| Udgave | Kapitel/tekst | Trykte sider | PDF-sider, 1-baseret |
| --- | --- | --- | --- |
| Biehl, første tome, 1776 | XI | 83–91 | 98–106 |
| Biehl, første tome, 1776 | XIV | 110–120 | 125–135 |
| Liebenberg, første del, 1865 | XI | 67–74 | 113–120 |
| Liebenberg, første del, 1865 | XIV | 90–99 | 136–145 |
| Cervantes, tomo primero, 1755 | Antonio | 92–94 | Google Books `RA1-PA92`–`RA1-PA94` |
| Cervantes, tomo primero, 1755 | Cancion de Grisostomo | 117–121 | Google Books `RA1-PA117`–`RA1-PA121` |
| Cervantes, tomo primero, 1755 | Gravskrift | 128 | Google Books `RA1-PA128` |

Biehls [KB-PDF](https://www.kb.dk/e-mat/dod/115808135648.pdf) har 329 sider og
SHA-256 `e0ae04464f2ad770949dc45354887c086c9ea68fa2c7672cd4e2db2455c4390f`.
Titelbladet på PDF8 angiver Kiöbenhavn, Gyldendals Forlag, 1776 og oversættelse
efter Amsterdam- og Leipzig-oplaget fra 1755.

Den reviderede udgaves [IA-PDF](https://archive.org/download/densindriigeade00saavgoog/densindriigeade00saavgoog.pdf)
har 602 sider. PDF13 bekræfter anden udgave, første del, Kjøbenhavn,
Fr. Wøldikes Forlags-Expedition, 1865. Kapitel XI begynder nederst på s. 67
og slutter øverst på s. 74; de omgivende kapitlers tekst er udeladt.

De spanske originaler følger [Arkstée og Merkus' 1755-udgave](https://books.google.com/books?id=54VjAAAAcAAJ),
Amsterdam og Lipsia, identificeret mod det faktiske titelblad. Facsimilet er
et udvalg på ti kildebilleder: titelblad, tre sider med Antonio, fem med
Chrysostomos sang og gravskriftens side. Det er ikke en komplet digitalisering
af bogen. Google Books' side-id'er og den udvalgte billedrækkefølge er
kontrolleret særskilt. Ingen fuld rettelsesarkskontrol af alle 448 Google-sider
attesteres.

Begge danske versioner er sammenholdt med disse tre originaler i deres fulde
omfang: Antonios kærlighedssang og slutning om kapucinerlivet, den fortvivlede
sangs gennemgående forløb og mytologiske påkaldelser samt gravskriftens otte
linjer. Schandorphs konkrete spanske udgave er ikke identificeret. Relationerne
angiver et sikkert tekstligt match, ikke at han dokumenteret brugte 1755-trykket.

## Kildeskader og kildebekræftede særheder

Biehl-PDF'en mangler trykte sider 22–23 mellem PDF36 (s. 21) og PDF37 (s. 24).
Hullet ligger i kapitel III, uden for udvalget. Brugeren har udtrykkeligt bedt
om at fortsætte og ignorere disse huller. Ingen manglende sider er rekonstrueret,
og den eksisterende PDF-rækkefølge er bevaret i facsimilehenvisningerne.

På Biehls s. 83, PDF98, er præpositionen i »De vare sex [ulæseligt] denne Hytte«
dækket af en overstregning. Markøren i `biehl2026120701` gengiver denne
ulæselighed uden gæt. En sikker læsning kræver en bedre gengivelse eller et
andet eksemplar af samme udgave. Skaden berører prosaen, ikke digtene.

Biehls trykte `ö`/`Ö` er bevaret i prosa og vers. `Fordærvel-` på s. 86 og
`har,.` på s. 88 er kildebekræftede former; sidstnævnte har kun en lokal
`comma-period`-testundtagelse på Antonios sang. De spanske tekster bevarer
1755-trykkets accenter og ordformer, blandt andet `Balando`, `Desafiòme`,
`llevàdos`, `Yaze aquì` og `ganàdo`.

## Afsluttende kontrol

Alle 47 inkluderede tekstsider er gennemgået mod facsimilerne med særskilt,
uafhængig slutkorrektur. Ordlyds-, tegnsætnings-, typografi- og strukturfund er
genkontrolleret. De 40 interne sideskift er registreret; alle tre sideaudits
består. Tre titelblade har bestået billed-QA, og facsimilerne er synkroniseret.

Værkafgrænset variantkontrol gav ingen kandidater. Det statiske build og
API-kontrollen bekræfter ni selvstændige digte, korrekt tekstforfatter,
kapitelsammenhæng og to danske oversættelser pr. original. Tekstønskeregisterets
kontrol gav ingen fejl eller relevante nye matcher.

`make test` afsluttede med exitkode 0: 162 testsuiter og 2.947 tests bestod;
én suite og ni tests blev sprunget over. `git diff --check` bestod. Det statiske
build blev kørt uden Elasticsearch-opdatering og uden billedthumbnail-trinnet;
facsimilethumbnails blev genereret og kontrolleret særskilt.
