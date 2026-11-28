# Andersen: Digte (1854), bind XV–XVI — status

Arbejdet med issue #2319 er i gang. Den tidligere session kunne ikke
modtage billedinput og afleverede derfor kun en statusrapport. I denne
session er facsimilebillederne blevet læst direkte, og de første 58 trykte
sider af bind XV er transskriberet og indsat i `fdirs/andersen/1854.xml`.
Værket er stadig `status="incomplete"`; der er endnu ikke gennemført to
fulde korrekturer.

## Kilde

Den anvendte kilde er Det Kgl. Biblioteks farvedigitalisering:

- [Digitalisering af bind XV–XVI](https://www.kb.dk/e-mat/dod/115208016110-color.pdf)
- 441 PDF-sider; ingen brugbar tekstlayer.
- PDF'en er hentet på ny i scratch-mappen, og de indlejrede JPEG'er er
  ekstraheret direkte med `pdfimages` til `img/p-NNN.jpg`. For PDF-side N
  (N ≥ 2) gælder `p-NNN.jpg`; PDF-side 1 indeholder kun et lille
  forlægsbillede og ingen trieside.

## Sidekort

Filnavnene er nulbaserede i Kalliopes facsimilekonvention; PDF-siderne er
enbaserede. Trykt side N i bind XV svarer til PDF-side N+15, og trykt side
N i bind XVI svarer til PDF-side N+237.

| Indhold | Trykte sider | PDF-sider | Facsimilefiler |
| --- | --- | --- | --- |
| Omslag, forblade, titelblad, indhold | — | 1–15 | `000`–`014` |
| *Digte, Første Deel* / bind XV | 1–211 | 16–226 | `015`–`225` |
| Mellemblade, titelblad, indhold til anden del | — | 227–237 | `226`–`236` |
| *Digte, Anden Deel* / bind XVI | 1–198 | 238–435 | `237`–`434` |
| Blanke efterblade | — | 436–441 | `435`–`440` |

Begge indholdsfortegnelser er læst visuelt. Flere trykte titler afviger fra
fortegnelsens kortere eller forkerte former; den trykte overskrift på
tekstens egen første side er altid brugt som facit. Blandt andet står der
*Aftenlandskab*, *Tanker ved en ituflagen Sylpotte*, *Hjertetyven*,
*Rimedjævelen*, *Rabbi Meyer* og *Sommerflugt og — Hvile*, ikke
fortegnelsens *Aftenlandstab*, *Lanfer…*, *Hjertetsven*,
*Rimdjævelen*, *Rabbi-Meyer* og *Sommerflugt og Hvile*.

Siderne `225` (trykt s. 210 i bind XV), `435` (trykt s. 198 i bind XVI) og
`436` er kontrolleret visuelt: de afslutter bindene med digte og et blankt
efterblad. Der er ikke set et rettelsesark dér; hele kilden er endnu ikke
gennemgået med dette formål.

## Dækning i XML

Før denne session havde `fdirs/andersen/1854.xml` 72 `<text>`-poster med
`status="incomplete"`. Der er nu indsat 12 nye poster med ID'erne
`andersen2002122801`–`andersen2002122821`, som dækker trykt s. 3–58 i bind
XV. De eksisterende 72 poster og den ene variantrelation er bevaret
uændret. Værket har nu 93 tekstposter og 46 `<pb>`-markører i de nye
tekster.

De nye tekster er transskriberet fra facsimilet med frisk OCR og
sammenlignelige Kalliope-udgaver som hjælpemidler. Strofegrænserne i batch 2 er desuden kontrolleret af en uafhængig
læser, som målte linjeafstanden på de relevante billeder for at afgøre
18 strofegrænsekandidater. To
skjulte strofegrænser ved sideskift er tilføjet; de øvrige kandidater er
bibeholdt som dokumenterede, kildeægte uregelmæssigheder.

Kildeafvigelser, der er bevaret bevidst, omfatter *elsked' mig* og
*Herren hører mig* (s. 3), mottoet *erkohren* i *Sjelen* (s. 4; ældre
udgaver har *erkoren*), *de forte Vinger* (s. 7), *Krandjen* og
*henspinder* (s. 8), *Blidstille* (s. 25; ældre udgaver har *Blikstille*)
samt den tyske Heine-linje *Ich ward'* (s. 18; mulig trykfejl for
*werd'*). Også *Slaaentjornen* og *Møsters Skjermbræt* følger den trykte
overskrift. I *Et Digt om Romerne* står der med mellemrum »hvad — ?« i
trykket; teksten har derfor en dokumenteret `space-before-question`-undtagelse.
Tvivlsomme ordlyder er markeret med XML-kommentarer på stedet.

## Udestående

- Trykt s. 59–211 i bind XV og s. 1–198 i bind XVI mangler fortsat
  langt de fleste tekstposter. De eksisterende poster på disse sider
  skal kontrolleres mod facsimilet i den forbindelse.
- Et eventuelt rettelsesark skal findes ved fuld sidegennemgang. Indtil
  det er sket, tilføjes hverken `<errata>` eller `<pagebreaks/>`.
- De to fulde korrekturer mangler. Først herefter kan `korrektur2`,
  modelattest og `status="complete"` tilføjes.
- De nye tekster mangler gennemgang af interne referencer og eventuelle
  originaltekstrelationer på tværs af korpusset.

## Validering

- `xmllint --noout fdirs/andersen/1854.xml`: bestået.
- RELAX NG-validering af scratch-fragmenterne: bestået.
- `node .agents/skills/pdf-to-kalliope/scripts/analyze-whole-work.js`:
  alle nye tekster har 0 indrykningskandidater; tilbageværende
  strofekandidater er vurderet mod facsimilet af en uafhængig læser.
- `make test`: exitkode 0; 153 af 154 testsuiter bestået, 2.806 tests
  bestået, 9 sprunget over. Advarslen `fatal: Needed a single revision`
  blev skrevet, men testkørslen afsluttede uden fejl.
- `git diff --check`: bestået.
- Visuel strukturkontrol: gennemført for trykt s. 3–58, ikke for resten
  af kilden.
- Sidehenvisningerne i de nye `<pb>` er kontrolleret mod de trykte sidetal;
  en systematisk forskydning i tredje batch er rettet.
