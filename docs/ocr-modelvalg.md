# Valg af OCR-model ved PDF-import

Kør først `tools/ocr-environment`. Brug en ny arbejdsmappe uden for Git til
hver PDF. Bevar den indtil kontrollen i `review-checkpoint.js` er afsluttet.

```sh
pdf=/sti/til/kilde.pdf
scratch=$(mktemp -d)
tools/select-ocr-model prepare "$pdf" "$scratch"
```

## Stikprøve og reference

`prepare` aflæser først sidetallet med `pdfinfo` og beregner PDF'ens SHA-256,
før nogen sider gengives. De første fem sider udelades, medmindre bogen har
højst fem sider. Det relevante interval deles i så mange omtrent lige
store grupper, som `sample_size` angiver (som standard fem). Med PDF'ens
SHA-256 som seed blandes hver gruppe deterministisk. Første runde trækker
op til fem sider uden tilbagelægning fra hver gruppe. Kun de udtrukne sider
gengives ved 300 DPI, orienteringskontrolleres og læses med Tesseract.

En referenceside skal have mindst 500 genkendte tegn uden mellemrum.
Hver gruppe uden en brugbar side får op til fem nye sider ad gangen, indtil
den har en brugbar side eller er udtømt. I en teksttung bog med fem grupper
kræver første runde højst 25 OCR-læsninger.

Fra hver gruppe vælges den brugbare side med flest genkendte tegn.
For udtømte grupper uden brugbare sider suppleres med de mest teksttætte
ubrugte referencesider fra andre grupper. Om nødvendigt trækkes flere sider
fra de resterende grupper og til sidst fra de første fem sider. Er der stadig
for få brugbare sider, bruges alle, der findes. Er der ingen, stopper `prepare`
med en fejl.

De udtrukne sidetal, grupperne, seedet (PDF'ens SHA-256) og hver udvidelses
runde med årsag gemmes i `sample-plan.json` i arbejdsområdet. Samme PDF,
sidetal og indstilling giver derfor samme stikprøve ved kontrol:
`verify` genberegner planen fra SHA-256, sidetallet og de gemte
spejderoptællinger og afviser rapporten, hvis planen afviger. Kontrollér
visuelt, at de viste sider dækker trykket.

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
`sample_size` hæves. Kommandoen `sample` supplerer da fra den gemte
stikprøve med uændret gruppeinddeling. Ønskes flere grupper, eller mangler
der brugbare sider, så angiv den nye størrelse i `models.json` i en ny
arbejdsmappe før `prepare`.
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
PDF, sidebilleder, modelvægte, motorversioner, stikprøveplan og referencer mod
rapporten. `recognize` udfører samme kontrol før fuld OCR, forbereder derefter
de sider, der ikke indgik i stikprøven, og gemmer teksten fra hele bogen i
`primary/`.
Ved ændringer i kilden skal der oprettes en ny arbejdsmappe. Ved ændrede
modeller eller referencer skal `select` køres igen. Bevar de supplerende
læsninger og TSV-data til geometrikontrol efter PDF-skillens anvisninger.
Facsimilet er fortsat grundlaget for korrekturen.
