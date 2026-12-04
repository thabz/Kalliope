# Ude og Hjemme, anden årgang: import standset ved kildehul

Status: ufuldstændig. Opgave: #2512. Kildekontrol udført 4. december 2026.
Der er ikke indsat nye tekster eller ændret eksisterende tekst-id'er.

## Kilde og dokumenteret mangel

*Ude og Hjemme. Nordisk illustreret Ugeblad*, anden årgang, 1878–1879,
udgivet af F. Hendriksen, Kjøbenhavn, hovedkommission Gyldendalske
Boghandels Sortiment (Lehmann & Stage), trykt hos J. Jørgensen & Co.

Kilden er [Internet Archives farvescanning](https://archive.org/details/ude-og-hjemme-aarg-2),
PDF-filen [Ude_og_Hjemme_Aarg2.pdf](https://archive.org/download/ude-og-hjemme-aarg-2/Ude_og_Hjemme_Aarg2.pdf),
med 547 scanningssider. De trykte sider **506–507 mangler** i nr. 103:

| Scanblad (nulbaseret) | PDF-side (enbaseret) | Facsimilefil | Faktisk trykt side |
| --- | --- | --- | --- |
| 524 | 525 | `524.jpg` | 505 |
| 525 | 526 | `525.jpg` | 508 |

Sidetal og tekst er kontrolleret direkte i
[farvebilledet af side 505](https://archive.org/download/ude-og-hjemme-aarg-2/page/n524.jpg)
og [det umiddelbart følgende farvebillede af side 508](https://archive.org/download/ude-og-hjemme-aarg-2/page/n525.jpg).
Side 505 slutter midt i artiklen »Vittorio Alfieri«, efter ordene
»ved lange Perioder«. Side 508 begynder midt i Jakob Løkkes indlæg,
»fatteren i en ny Form, men ansaa’ det«. Indholdsfortegnelsen placerer
»En Rettelse fra Overlærer Løkke« på side 507.

Scandata-metadata angiver fejlagtigt scanblad 524 som side 507.
En sammenhængende række metadata-sidetal dokumenterer derfor ikke,
at de trykte sider er bevaret. De seks helopslag efter bindets slutning
(scanblad 541–546) er billedtillæg og indeholder ikke de manglende tekstsider.

## Betydning for importen

»Susannes Mand« på side 505 afslutter sit føljetonafsnit med
»Hvorfor kommer du dog heller ikke?« og »(Sluttes.)« før Alfieri-artiklen.
Der er ikke dokumenteret et hul i selve novellen ud fra disse nabosider.
Om de manglende sider også indeholder digte, noveller eller indlejrede
vers, kan ikke afgøres sikkert uden siderne. Et komplet udvalg kan derfor
ikke attesteres.

Importens videre OCR, transskription og korrektur er standset efter
`pdf-to-kalliope`-arbejdsgangens regel om manglende facsimilesider.
Ingen tekst er rekonstrueret fra en anden udgave.

## Faktisk udført arbejde

- Kildens titelblad og indholdsfortegnelse er læst mod farvebillederne.
- Alle 547 scanblade er hentet som arbejdsvisninger og screenet visuelt
  for sideflader; dette er ikke fuld tekstkorrektur eller et færdigt
  indholdsinventar.
- Indholdsfortegnelsen giver 29 digtposter og 24 poster under »Fortællinger
  og Skitser«, hvis genre og fulde tekstintervaller fortsat kræver kontrol.
  Hertil kommer sangtekst i noderne til »Lille Lise sover!« og indlejrede vers.
- Det mistænkte hul er verificeret på fuldopløste nabobilleder af en
  uafhængig session og kontrolleret igen af editoren.
- Frisk OCR med dansk Tesseract, PSM 3 og 6, blev påbegyndt på renderinger
  ved 300 dpi. Fire PDF-sider blev journalført færdige; kørslen blev afbrudt
  ved fundet. OCR er ikke brugt som korrekturattest.
- Samtlige 547 forventede offentlige facsimilefiler `000.jpg`–`546.jpg`
  svarede med HTTP 200 og JPEG-type. Dette beviser tilgængelighed, ikke
  den trykte kildes komplethed. De offentlige billeder `524.jpg` og
  `525.jpg` er også visuelt kontrolleret og har samme spring fra 505 til 508.
- En afgrænset søgning i Internet Archive og på nettet fandt ikke en
  verificeret erstatning for de manglende sider. KB-filen
  `130017165764.pdf` er et andet materiale og er ikke anvendt som supplement.

Alle arbejdsbilleder, OCR-resultater, kandidatlister og detaljerede
kildejournaler ligger uden for repositoryet. Der er ikke publiceret nye
eller ufuldstændige facsimiler.

## Forudsætning for at fortsætte

Der skal fremskaffes verificerbare billeder af de trykte sider 506–507 i
anden årgang, nr. 103, fra samme udgave. Sidernes placering, oprindelse og
indhold skal kontrolleres før genoptagelse. Derefter resterer det komplette
indholdsinventar, alle tekstindsættelser, originalrelationer, variantkontrol,
to fulde facsimilekorrekturer og slutvalidering. Issue #2512 er ikke løst.

## Repositorykontrol

`make test` bestod med exitkode 0: 161 testsuiter og 2.913 tests bestod;
én suite og ni tests blev sprunget over af den eksisterende konfiguration.
`git diff --check` bestod. Disse kontroller attesterer ikke tekstimporten.
