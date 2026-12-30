# Valg af OCR-model ved PDF-import

Kør først `tools/ocr-environment`. Brug en ny arbejdsmappe uden for Git til
hver PDF. Bevar den indtil kontrollen i `review-checkpoint.js` er afsluttet.

```sh
pdf=/sti/til/kilde.pdf
scratch=$(mktemp -d)
tools/select-ocr-model prepare "$pdf" "$scratch"
```

## Stikprøve og reference

`prepare` finder sidetallet med `pdfinfo` og deler siderne fra side 6 i
`sample_size` omtrent lige store intervaller (normalt fem). I hvert interval
trækkes op til fem sider uden tilbagelægning. PDF'ens SHA-256 styrer rækkefølgen,
og `bundle.json` gemmer hvert udtræk i `draws`. Kun de udtrukne sider gengives
ved 300 DPI, orienteringskontrolleres og læses med Tesseract.

Siden med flest genkendte tegn vælges, hvis den har mindst 50 tegn.
Grænsen frasorterer bl.a. sider med kun sidetal eller en kort overskrift.
Ellers trækkes op til fem nye sider i samme interval, indtil det er tømt.
Manglende pladser fyldes først med de bedste ubrugte tekstsider fra de
andre intervaller, derefter med nye udtræk derfra og til sidst fra side 1–5.
Findes der færre brugbare sider end ønsket, bruges alle. Kontrollér visuelt,
at de viste sider dækker trykket.

Transskriber hver vist side i sin helhed fra billedet, og kontrollér den igen
mod facsimilet. Gem f.eks. teksten til `images/original/page-0012.png` som
`truth/page-0012.txt` i arbejdsmappen. Brug UTF-8. Bevar sidetal, tegnsætning,
orddeling, mellemrum og linjeskift. Hold referencen uafhængig af OCR-output,
PDF'ens tekstlag og andre udgaver. Programmet kan kontrollere filernes
integritet, men den visuelle kontrol afgør, om afskriften er korrekt.

## Kandidater

Gennemgå listen fra `prepare`. Tesseract leverer installerede danske modeller
(`dan`, `dan_*`, `dan-*` og navne med `Danish`), `frk`, modeller med
`Fraktur` i navnet og `script/Latin`. Kraken-modeller findes rekursivt i
`htrmopo` under XDG's datamappe og macOS' Application Support. Filer med
endelsen `.mlmodel` eller `.safetensors` medtages, bortset fra filnavne med
`segment` eller `baseline`. Identiske Kraken-vægte tæller kun én gang.

Tilføj relevante sprog fra `tesseract --list-langs` og andre lokale
Kraken-genkendelsesmodeller i den valgfrie `$scratch/models.json`. Eksempel
for en flersproget bog med en ekstra lokalt installeret model følger her.

```json
{
  "tesseract": ["swe", "nor"],
  "kraken": ["/sti/til/ekstra.mlmodel"],
  "sample_size": 8
}
```

Alle felter kan udelades. Listen udvider de automatiske kandidater.
Kør `tools/select-ocr-model sample "$pdf" "$scratch"` efter ændringer og
kontrollér alle viste sider. Ved blandet sats eller delt førsteplads kan
`sample_size` hæves. Det ændrer intervallerne og kan give nye sider.
Hvis ingen flere sider findes og resultatet står lige, skal uklarheden
rapporteres. En manglende eller fejlende kandidat skal undersøges.

## Beregning og fuld OCR

```sh
tools/select-ocr-model select "$pdf" "$scratch"
tools/select-ocr-model verify "$pdf" "$scratch"
tools/select-ocr-model recognize "$pdf" "$scratch"
```

`select` kører mindst to modeller på de samme originalbilleder. Tesseract
bruger PSM 3 og Kraken bruger binarisering og bokssegmentering. Resultatet
gælder disse indstillinger og denne stikprøve. CER er summen af sidernes
Levenshtein-afstande divideret med det samlede antal referencetegn. Der
tælles Unicode-kodepunkter efter NFC-normalisering, ensretning af linjeskift
og fjernelse af ét afsluttende linjeskift. Kun en entydigt laveste CER
giver en valgt model i `ocr-selection.json`.

`verify` genberegner resultatet fra de gemte læsninger og kontrollerer bl.a.
PDF, sidebilleder, modelvægte, motorversioner og referencer mod rapporten.
`recognize` udfører samme kontrol før fuld OCR og gemmer teksten i `primary/`.
Ved ændringer i kilden skal der oprettes en ny arbejdsmappe. Ved ændrede
modeller eller referencer skal `select` køres igen. Bevar de supplerende
læsninger og TSV-data til geometrikontrol efter PDF-skillens anvisninger.
Facsimilet er fortsat grundlaget for korrekturen.

## Direkte udtræk eller rendering

`prepare` og `sample` bruger fortsat 300 dpi til sideudvælgelsen. Dermed
afhænger stikprøven og referencebillederne ikke af de valgfrie værktøjer.
`select` prøver desuden den oprindelige opløsning på de valgte sider.

- `qpdf` med JSON v2 læser sidestruktur og billedstrømme. JPEG kræver
  ingen særskilt dekoder. JPEG 2000 kræver `opj_decompress` fra OpenJPEG
  med TIFF-understøttelse. ImageMagick 7 håndterer indlejrede PDF-farveprofiler.
  Se `tools/ocr-environment` for lokale installationer.
- Kun ét opretstående 8-bit billede, der dækker hele siden, kan bruges.
  Højst en halv billedpixel ved hver kant tolereres som afrunding. Et
  efterfølgende tekstlag accepteres kun ved kendte, usynlige tekstkommandoer.
  Teksten indgår aldrig som OCR eller reference.
- Flere billeddele, synlige overlejringer, masker, klipning, afvigende
  CropBox, rotation, ukendte operatorer og manglende værktøjer giver
  automatisk rendering med `pdftoppm` ved 300 dpi på den berørte side.
  Begge metoder bruger samme orienteringskontrol og efterbehandling.

Alle modeller måles først på de renderede sider. Kan mindst ét billede
udtrækkes, måles alle modeller også på den samme stikprøve med direkte
udtræk og de nødvendige renderede sider. Der bruges én samlet CER pr.
kombination af metode og model, aldrig et udvalg af de bedste enkeltsider.
Ved højere bedste CER for udtræk beholdes rendering for hele bogen.
Ved samme laveste CER for samme model foretrækkes udtræk. Deler flere
modeller førstepladsen, skal stikprøven udvides.

Rapportens `policy` er `render` eller `native`. `comparison` indeholder
begge målinger og oplysninger om udtræksforsøget. `sample` viser den valgte
metode, opløsning og billedhash pr. side. `verify` kontrollerer også
`native.json`, billeder og OCR-tekster for begge gennemløb. Kør `select` igen
ved ældre rapporter. Brug samme PDF og arbejdsmappe i `recognize`.
De valgte stikprøvebilleder genbruges direkte. Øvrige sider følger samme
regel. `primary-images.json` angiver filsti, metode, dpi og SHA-256 i
PDF-rækkefølge. Ved en ny kørsel flyttes tidligere primær OCR til
`previous-*/`. Brug billedets egne koordinater til geometrikontrol.

### Måleeksempel fra Ranch

På [KB's PDF](https://www.kb.dk/e-mat/dod/130020700271.pdf) blev side 21,
148, 254, 364 og 440 målt med samme kontrollerede referencer (6.716 tegn)
og den tidligere validerede model Tesseract 5.5.4, `script/Latin`, PSM 3.
Tiderne er sekunder for alle fem sider i én lokal kørsel pr. metode.

| Trin | JPEG 2000, 250 ppi | Rendering, 300 dpi |
| --- | ---: | ---: |
| PDF-inventar og udtræk eller rendering | 0,33 | 50,20 |
| Afkodning og konvertering | 2,22 | indgår i rendering |
| Efterbehandling inkl. orienteringskontrol | 11,61 | 13,95 |
| Klar til OCR | 14,16 | 64,15 |
| OCR | 11,11 | 12,68 |
| Samlet vægtid inkl. filhåndtering | 25,37 | 76,94 |
| Tegnfejl | 327 (4,87 %) | 283 (4,21 %) |

Kør `prepareImage` fra `tools/ocr-images.js` på de samme fem sider i to
nye arbejdsmapper, først med funktionen fra `inspectPdf(pdf)`, så uden.
Summér `timing_ms` og medregn inventaret én gang. Mål OCR på hver
`variants.original.path` med samme validerede model. Tiderne omfatter
hverken stikprøveudvælgelsen eller afprøvningen af de øvrige modeller.
Den hurtigere metode gav flere fejl med denne model.
