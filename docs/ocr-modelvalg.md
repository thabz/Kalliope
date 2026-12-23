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
