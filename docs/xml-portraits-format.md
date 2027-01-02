# Kalliopes portraits.xml-format

Dette er et internt overblik over `fdirs/<id>/portraits.xml`.
Filen beskriver portrætter, som vises på biografisider og bruges til kvadratiske social
portraits. Portrætter kan også genbruges fra andre XML-filer via `portrait="digter/pN"`.

Se også `docs/style-guide.md` for de generelle regler om billedplacering og GitHub-sprog.

## Formatteringsregel

Kør den fælles metadataformatter efter ændringer i `portraits.xml`:

```sh
node tools/format-metadata-xml.js fdirs/<id>/portraits.xml
```

Testpakken håndhæver formatterens output for alle versionsstyrede `portraits.xml`.
Den samme formatter og kontrol gælder `artwork.xml`.

## Grundstruktur

```xml
<?xml version="1.0" encoding="UTF-8"?>
<pictures>
  <picture src="p3.jpg" primary="true" square-src="p3-square.jpg" year="1822">
    Heinrich Christoph Kolbe: <i>Goethe</i>, 1822, olie på lærred.
  </picture>
  <picture artwork="thorvaldsen/1836-schiller"/>
</pictures>
```

Roden er altid `<pictures>`, og hvert portræt er et `<picture>`.

Buildet tillader højst ét primært portræt. Både `primary` og `square-src` er
valgfrie. Et familieportræt eller et barndomsportræt kan dermed vises i galleriet
uden at blive valgt som digterens repræsentative portræt, sideikon eller social
portrait.

## Lokale portrætter

Et direkte `<picture>` kan have typevaliderede identifikatorer:

```xml
<picture src="p1.jpg">
  Billedtekst.
  <identifiers>
    <wikidata>Q123</wikidata>
    <smk>12345</smk>
  </identifiers>
</picture>
```

Et `<picture>` med `artwork` eller `portrait` må ikke have egne identifikatorer;
de hentes fra den refererede billedpost.

Den mest almindelige form er et lokalt billede i `public/images/<id>/`:

```xml
<picture src="p1.jpg" primary="true" square-src="p1-square.jpg" year="1793">
  Ludovike Simanowiz (1759-1827): <i>Friedrich Schiller</i>, mellem 1793 og 1794.
</picture>
```

Attributter:

- `src`: filnavn under `public/images/<id>/`.
- `primary="true"`: markerer portrættet som det primære på biografisiden.
- `square-src`: kvadratisk fil under `public/images/<id>/`, brugt til social portrait.
- `year`: år eller årinterval for billedet.
- `museum`: museums-id fra `content/museums.xml`.
- `objid`, `invnr`: bruges til remote museum-link.

Wikidata-ID’er angives i `<identifiers><wikidata>...</wikidata></identifiers>`.
- `clip-path`: CSS clip-path til beskæring.

`src`-billedet skal være en billedfil, typisk `.jpg`, og thumbnails genereres under
`public/images/<id>/t/`.

## Artwork-portrætter

Et portræt kan pege på et artwork i stedet for at gentage billedmetadata:

```xml
<picture artwork="kroyer/1900-brandes-1" />
```

`artwork` har formen:

- `<kunstner-id>/<picture-id>` for `fdirs/<kunstner-id>/artwork.xml`
- `kunst/<picture-id>` for globale billeder i `content/artwork.xml`

Når `artwork` bruges, hentes billedsti, billedtekst, museum, note og kunstnerdata fra
artwork-posten.

Det er især nyttigt når samme billede både skal være kunstværk og portræt.

## Portrait-reference

Efter picture-reference-mekanismen kan andre XML-filer referere til et portræt:

```xml
<picture portrait="hugo/p3" />
```

Dette peger på et lokalt portræt i `fdirs/hugo/portraits.xml`.

Praktisk form:

- `portrait="digter/p1"` peger på `src="p1.jpg"`.
- `portrait="digter/p3"` peger på `src="p3.jpg"`.

Portrætter, som selv er `artwork`, registreres ikke som lokale portrait keys på samme måde.
Brug i så fald hellere den samme `artwork="..."` direkte.

## Billedtekst og noter

Medtag dokumenterede fysiske mål i billedteksten som højde × bredde med
enhed, fx `80 × 60 cm`. Søg målene i katalog- eller museumsopslaget, og
bevar dem ved senere redigering. Angiv, om målene gælder billedflade, blad
eller ramme, når kilden skelner. Hvis målene ikke kan dokumenteres, gemmes
den oplysning i en XML-kommentar ved billedet. Filens pixelmål er ikke
værkets fysiske mål.

Den enkle form er tekst direkte i `<picture>`:

```xml
<picture src="p2.jpg">
  Nadar: <i>Victor Hugo</i>, fotografi.
</picture>
```

Hvis der skal være interne redaktionelle noter om et portræt, kan de gemmes som XML-kommentarer.
De skjules for frontend og kan læses i Git, fx:

```xml
<picture src="p1.jpg">
  <description>
    Kunstner: <i>Titel</i>, år.
  </description>
  <!-- Ekstra intern bemærkning om billedet. -->
</picture>
```

Kommentarer er ikke en del af de renderede billedfelter, så de når ikke ud til brugerne.

Vis kun fotografens navn som kunstner, når selve værket er et fotografi.
Skriv fx `Frederik Riise: <i>Peter Hansen</i>, 1888–1905, fotografi.`
Ved affotografering af et maleri eller et andet værk gemmes fotografens
navn i en XML-kommentar ved billedet. Det samme gælder fotografen bag et
forlæg. Selve forlægget og dets datering kan beskrives i billedteksten.
Gem altid inventarnumre i `invnr`, også når museet mangler et id.
Alle rettigheds- og licensoplysninger gemmes ligeledes i
XML-kommentarer. De må ikke stå i billedteksten, `description`, `picture-note`
eller andre offentlige felter. Reglen gælder alle billeder i Kalliope,
også uden for `portraits.xml`, jf. `docs/style-guide.md`.

```xml
<picture src="p1.jpg">
  Kunstner: <i>Portræt</i>, år, maleri.
  <!-- Affotografering: fotografens navn. Rettigheder og licens: dokumenterede oplysninger og kilde. -->
</picture>
```

## Museumsdata

Lokale portrætter kan få eksternt museumslink via attributter:

```xml
<picture src="p1.jpg"
         museum="npg"
         objid="1234"
         invnr="NPG 1234"
         year="1880">
  Billedtekst.
</picture>
```

Typiske attributter:

- `museum`: id fra `content/museums.xml`.
- `objid`: objekt-id hos museet.
- `invnr`: inventarnummer.
- `wikidata`: Wikidata-id.

Remote URL bygges i `tools/build-static/museums.js`.

For kunstværker er `wikidata`, `smk` og `kid` tilladt.

Museumposter i `content/museums.xml` kan desuden have typevaliderede
identifikatorer. For museer er `wikidata` tilladt:

```xml
<museum id="smk">
  <name>Statens Museum for Kunst</name>
  <country>dk</country>
  <identifiers><wikidata>Q2015876</wikidata></identifiers>
</museum>
```

## Square portraits

`square-src` bruges som kilde til et genereret billede:

```text
public/images/<id>/social/<id>.jpg
```

JPEG-billedet er 600 × 600 px og bruges til Open Graph, Twitter Cards og som
sideikon i sidens overskrift. Kildebilledet skal derfor være et kvadrat på højst
600 × 600 px, gemt som JPEG uden overflødige metadata og med anbefalet kvalitet
omkring 82. Hold kildefilen lille; normalt bør den være under 350 KiB.

Regler:

- `square-src` er valgfri. Uden den genereres intet social portrait eller sideikon.
- Kun det primære portræt (`primary="true"`) må have `square-src` og en separat
  kvadratisk beskæringsfil. Korpustesten håndhæver attributreglen.
- Ved skift af primært portræt fjernes den tidligere `square-src` og dens
  beskæringsfil, hvis filen ikke bruges andetsteds.
- `square-src` er en manuelt beskåret kvadratisk fil, fx `p1-square.jpg`, på
  højst 600 × 600 px.

## Standard for beskæring af portrætter til runde ikoner

Beskær altid portrættet til et **kvadrat**, men optimer beskæringen til den
**indskrevne cirkel**, da billedet vises som et rundt ikon.

* **Ansigtet skal være hovedmotivet** og være tydeligt læsbart også i lille
  størrelse.
* Beskær **relativt stramt**, så hoved og ansigt fylder godt i cirklen.
* **Hele ansigtet, hårtop og hage** skal være synlige inden for den indskrevne
  cirkel.
* **Øjnene placeres lidt over midten**, typisk ca. **40–45 % nede fra toppen**
  af kvadratet.
* Medtag gerne lidt **hals og skuldre**, men undgå så meget torso eller baggrund,
  at ansigtet virker lille.
* Bevar en **naturlig portrætkomposition**; motivet behøver ikke være matematisk
  centreret, hvis en let asymmetri giver et bedre resultat.
* Prioritér motivets placering efter **cirklens synlige flade**, ikke efter
  kvadratets hjørner.
* Undgå beskæringer med **for meget tom baggrund**, **for lille ansigt** eller
  **for tæt udsnit**, hvor hår eller hage presses mod kanten.

### Prioritet

Ved tvivl prioriteres i denne rækkefølge:

1. Tydeligt og genkendeligt ansigt i rund visning
2. Hele ansigtet synligt inden for cirklen
3. Passende hovedstørrelse
4. Naturlig komposition
5. Hals og skuldre som sekundære elementer

Eksempel:

```xml
<picture src="p1.jpg" primary="true" square-src="p1-square.jpg">
  ...
</picture>
```

## Primary

Der må højst være ét primært portræt:

```xml
<picture src="p1.jpg" primary="true" square-src="p1-square.jpg">...</picture>
```

`primary` vælger startbilledet i galleriet på biografisiden og gør portrættet
berettiget til automatisk visning under **I dag**. Uden `primary` starter galleriet
ved det første billede, men billederne bruges ikke automatisk under **I dag**.
Hvis flere billeder har `primary="true"`, fejler buildet.

## Registrering i collected.artwork

Lokale portrætter fra `portraits.xml` registreres også i `collected.artwork` med nøgler som:

```text
portrait/<id>/p1.jpg
```

Portrait-referencer accepterer både `portrait/<id>/p1` og `portrait/<id>/p1.jpg` internt,
så XML kan skrive:

```xml
<picture portrait="spenser/p1" />
```

## Kendte faldgruber

- `primary="true"` må højst findes én gang.
- Angiv kun `square-src` på det primære portræt.
- `artwork="..."` skal pege på et kendt artwork-id.
- Lokale `src`-billeder skal ligge i `public/images/<id>/`.
- `square-src` skal også ligge i `public/images/<id>/`.
- `museum` skal være et kendt museums-id for at give meningsfuldt link.
- Ukendte attributter på `<picture>` er build-fejl. Brug fx `museum`, `invnr` og
  `year`; gamle stavefejl som `musem`, `invbr` og `yaer` må ikke genindføres.

## Nyttige eksempler

- `fdirs/goethe/portraits.xml`: flere lokale portrætter og square portrait.
- `fdirs/brandes/portraits.xml`: blanding af lokale portrætter og artwork.
- `fdirs/steffens/portraits.xml`: portræt udelukkende via artwork.
- `fdirs/hugo/portraits.xml`: lokalt portræt, som også genbruges fra keyword-data.
- `fdirs/luther/portraits.xml`: Cranach-billede via `kunst/cranach-luther`.
- `fdirs/lundca/portraits.xml`: familieportræt uden primary og square portrait.

Nye direkte portrætregistreringer kræver metadatagennemgang og kommentaren
`<!-- metadata checked: YYYY-MM-DD -->` efter `docs/style-guide.md`.
Markeringen sættes på den refererede billedpost ved brug af artwork-referencer.
