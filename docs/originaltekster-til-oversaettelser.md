# Originaltekster til oversættelser

Denne vejledning er den autoritative arbejdsgang, når en originaltekst skal
opspores, udvælges, indsættes og forbindes med en oversættelse i Kalliope.
Målet er at dokumentere den konkrete tekstversion, som oversættelsen bygger på
eller med sikkerhed svarer til. Det er ikke tilstrækkeligt at finde samme
abstrakte digtværk.

## Krav til identifikationen

Opret kun en oversættelsesrelation, når originalen kan identificeres sikkert.
Sammenhold som minimum titel eller førstelinje, tekstens omfang, strofe- og
linjestruktur samt karakteristiske formuleringer. Forfatter- og titelmatch alene
er ikke bevis for, at den rette version er fundet.

Hvis originalværket ikke kan identificeres sikkert, bevares eller oprettes den
eksisterende markering med `note/@unknown-original-by`, når originalforfatteren
er kendt. Opret ikke en omtrentlig relation til et beslægtet værk.

## Markering af forlæg og forgæves søgning

En tekst må højst have én af disse fire markeringer.

- Ved et forlæg i Kalliope bruges en note med `<xref type="translation" poem="..."/>`.
   Ved uddrag bruges fx `<xref type="translation" poem="id" verses="15-16"/>`
   i en note med `editorial="true"`. Hold id’et rent. Tilføj kun
   `target-verses` ved afvigende linjenumre, eller brug det alene, hvis
   versene allerede er nævnt. Se afsnittet om vershenvisninger i `docs/xml-work-format.md`.
- Ved et identificeret forlæg uden for Kalliope bruges en bibliografisk `<note type="translation-source">` uden internt link.
- Ved kendt originalforfatter og uidentificeret forlæg bruges `unknown-original-by`.
- Ved forgæves søgning uden kendt originalforfatter angives den faktiske
  søgedato på oversættelsen, fx `<text id="eksempel" original-not-found-on="2026-12-24">`.

Når et oversættelseslink tilføjes, fjernes `type="translation-source"` fra
noten. Find forlæg uden internt link med `rg 'type="translation-source"' fdirs content`.
Indlejrede tekster vurderes hver for sig.

Opdatér datoen ved næste forgæves forsøg. Fjern attributten, så snart
originalforfatteren eller forlægget er identificeret, også hvis originalteksten endnu ikke er indsat.
Markeringen er redaktionel og indgår hverken på hjemmesiden eller i det
offentlige API. Find de markerede tekster med `rg 'original-not-found-on=' fdirs content`.

## Valg af tekstversion og kilde

Vælg i denne rækkefølge:

1. Den trykte udgave eller det konkrete eksemplar, som oversætteren dokumenteret
   har benyttet.
2. Den nærmeste samtidige trykte udgave før oversættelsen, som indeholder samme
   tekstlige form.
3. En troværdig nyere trykt, videnskabelig eller institutionel digital udgave,
   når en dokumenteret søgning ikke har fundet et egnet historisk forlæg.

Det historisk korrekte forlæg foretrækkes, men er ikke et adgangskrav: manglen
på det må ikke blokere for indsættelsen af en original, som kan identificeres
sikkert i en nyere udgave. Den ældste udgave har ingen automatisk forrang. En
senere redaktionel eller moderniseret tekst må kun bruges, når forskellene ikke
skaber tvivl om identifikationen; dokumentér den nyere kilde på originalteksten
og i PR-beskrivelsen.

Kontrollér bibliografiske oplysninger mod titelblad, kolofon,
bibliotekskatalog eller en tilsvarende autoritativ kilde. Hvis valget kræver
ekstern søgning, skal PR-beskrivelsen kort angive de undersøgte kataloger og
udgaver, fravalgte kandidater og begrundelsen for den valgte version.

## Repræsentation i korpus

En identificeret trykt publikation oprettes normalt som et selvstændigt
Kalliope-værk hos originalforfatteren. Medtag kun de transskriberede tekster og
sæt værket til `status="incomplete"`, hvis publikationen ikke er indført
komplet. Brug `$add-kalliope-work` til selve værkindsættelsen og desuden
`$pdf-to-kalliope`, hvis en komplet scannet PDF skal transskriberes.

Forbind oversættelsen med den konkrete originaltekst gennem den gældende
oversættelsesrelation, normalt en `<xref type="translation" poem="..."/>` i en
note. Relationens mål skal være tekst-id'et for den valgte tekstforekomst, ikke
blot forfatteren. En nyere tekstforekomst kan bruges, når originalværket er
sikkert identificeret, og et historisk korrekt forlæg ikke er tilgængeligt.

Forlægsnoten skal nævne originalforfatteren, når denne er kendt, og forklare relationen, fx
`<note>Oversættelse af Goethes <xref type="translation" poem="..."/>.</note>`.
»Gendigtning af«, »Fri gendigtning af« og andre forklarende formuleringer er
også tilladt, ligesom præciseringer og flere digtlinks i samme note. Digttitlen
og citationstegnene leveres af linkets visning. Digternavnet skrives som almindelig tekst;
kun digtlinks på formen `<xref poem="..."/>` må være klikbare i forlægsnoten. En note må ikke kun bestå af
et digtlink; forfatterens navn alene er heller ikke en forklaring.

Både fuldt navn og efternavn alene er tilladt. Vælg efter sammenhængen:
»Byron«, »Schiller« og »Goethe« kan stå alene, mens fx »Møller« kan kræve mere
af navnet for at identificere personen entydigt. Der kræves ikke konsekvent
brug af hverken fuldt navn eller efternavn alene.

Forlægsnoten beskriver relationen mellem teksterne. Oplysninger om måltekstens
registrerede udgave, kilde eller indførelse hører hjemme på målteksten selv,
ikke i den henvisende note. Skriv fx ikke »Originalteksten er registreret efter
udgaven fra 1847.« i oversættelsens forlægsnote. Oplysningerne skal kunne ændres
på målteksten uden at efterlade forældede beskrivelser ved de indgående links.
Undlad også generiske forbehold som »det benyttede eksemplar er ikke
dokumenteret« og »oversætterens benyttede udgave er ikke identificeret« i
forlægsnoten. Dokumentér udgavevalget og usikkerheden på originalteksten og i
PR-beskrivelsen.
Dokumenterede oplysninger om oversætterens historiske brug af et forlæg og
tekstlige forskelle er fortsat relevante for relationen.

Eksisterende relationer migreres ikke automatisk. Ret dem kun, når opgaven og
kildegrundlaget giver belæg for en mere præcis relation.

## Kildeangivelse

En trykt kilde citeres i rækkefølgen:

> Forfatter: *Titel*, redaktør og bind når relevant, forlag, udgivelsessted, år.

Brug den trykte publikations titelblad og kolofon som grundlag. Sidetal angives
i `source/@pages`; et stabilt link til en digitalisering angives i
`source/@href`. Titlen må ikke omsluttes af et eksternt `<a>`-element. Rendereren
viser selv det krøllede kildeikon `↬` fra `href`.

For et almindeligt publikationsværk står den fulde bibliografiske kilde i
`<workhead>`, mens hvert digt peger på kilden og angiver sider:

```xml
<workhead>
  <title>Publikationens titel</title>
  <year>1850</year>
  <source href="https://example.org/stabil-digitalisering">
    Forfatter: <i>Publikationens titel</i>, Udgiver, Forlag, By, 1850.
  </source>
</workhead>
...
<source pages="12-13"/>
```

I `andre.xml` må der ikke stå en kilde i `<workhead>`. Den fulde kilde skal stå
direkte i hvert berørt digts `<head>`, også når flere digte bruger samme kilde:

```xml
<source href="https://example.org/stabil-digitalisering" pages="226-228">
  Forfatter: <i>Publikationens titel</i>, Udgiver, Forlag, By, 1850.
</source>
```

Interne Kalliope-links som `<a poet="...">` må fortsat bruges i en
kildeangivelse. Et `<source>` må derimod ikke indeholde eksterne `<a href="...">`; det
eksterne link skal ligge i `source/@href`.

Brug `<source>` til kildeproveniens. En `<note>` må ikke bruges som erstatning
med formuleringen »Teksten følger ...«. Bevar kun selvstændige tekstkritiske
eller historiske oplysninger som noter.

## Eksterne kildehenvisninger

Vis eksterne kildehenvisninger med Kalliopes krøllede kildeikon `↬`, aldrig
som tekstlinks. Brug `source/@href` til tekstens kilde; i en selvstændig
historisk eller tekstkritisk note står citationen som tekst efterfulgt af
`<a href="https://example.org/digitalisering">↬</a>`. Interne tekstlinks er tilladt.
Link aldrig direkte til digte på eksterne hjemmesider, heller ikke med et ikon.
Indsæt digtet på Kalliope og link internt, eller giv en bibliografisk henvisning
til en trykt kilde. Et link til digitaliseringen af den trykte kilde må vises
med kildeikonet. Dette gælder også originaltekster til oversættelser.

## Kontrol før aflevering

Kontrollér før review og PR, at:

- tekst og version er sikkert identificeret mod den valgte kilde;
- den valgte udgave følger prioriteringen ovenfor, og en nyere kilde er tydeligt
  dokumenteret som nyere;
- den fulde citation og sidetallene er kontrolleret;
- `andre.xml` har kilden på hvert digt og ikke i `<workhead>`;
- eksterne kildelinks alene bruger `source/@href`;
- oversættelsesrelationen peger på den konkrete originaltekst;
- den oprindelige ortografi, tegnsætning, versdeling og strofestruktur er
  bevaret;
- hele repositoryets testpakke består.
