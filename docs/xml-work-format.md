# Kalliopes XML-vaerkformat

Dette er et internt overblik over XML-formatet for vaerkfiler i `fdirs/<digter>/<vaerk>.xml`.
Det er ikke en formel schemafil, men en praktisk kortlaegning af de elementer og attributter
som build-systemet laeser i dag.

Formatet er tilpasset Kalliopes behov: vaerkmetadata, indholdsfortegnelse, digttekster,
prosa, noter, kilder, faksimiler, varianter, henvisninger og billeder.

## Formatering

Strukturtags står i kolonne 0, også når de er indlejret. Det gælder
`<workhead>`, `<workbody>`, `<text>`, `<section>`, `<head>`, `<content>`,
`<body>`, `<poetry>`, `<prose>`, `<epigraph>` og `<subwork>` samt deres slut-tags.
Metadatafelter inde i `<head>` og `<workhead>` indrykkes med to mellemrum for
hvert niveau.

Indholdet i `<notes>` og `<pictures>` står altid på egne linjer. `<note>` og
`<picture>` indrykkes ét niveau i forhold til deres beholder.

I både `<workhead>` og tekstens `<head>` står `<line>`-elementer i `<subtitle>`
på egne linjer og indrykkes ét niveau i forhold til `<subtitle>`, ligesom noter
i `<notes>`. En undertitel uden `<line>` bliver på én linje.

`<line>` må ikke begynde med komma, punktum, semikolon, kolon, udråbstegn
eller spørgsmålstegn, heller ikke efter mellemrum eller inde i typografisk
markup. Korpustesten håndhæver reglen. Citattegn, parenteser og replikstreger
kan være meningsbærende og er tilladt.

Brug kun `<line>` i `<subtitle>`, når undertitlen består af mindst to linjer.
En undertitel med én linje skrives direkte, fx
`<subtitle>Act. I. Scen. I.</subtitle>`. Korpustesten afviser en overflødig
`<line>`-wrapper i både værk- og teksthoveder.

Der skal være én blank linje mellem to `<text>`-elementer og én blank linje før
og efter et `<section>`-element. Mellemrum og blanke linjer i selve brødteksten
ændres ikke, fordi de har betydning for tekstens layout og strofestruktur.

En eller flere værkfiler kan formateres uden at ændre brødteksten med:

```sh
node tools/format-work-xml.js fdirs/<digter>/<vaerk>.xml
```

Testen i `__tests__/corpus/work-corpus.test.js` kontrollerer den strukturelle
formatering i alle sporede værkfiler.

## Grundstruktur

En vaerkfil har normalt denne form:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<kalliopework id="1856" author="daugaard" status="complete" type="poetry">
  <workhead>
    <title>Lyngblomster</title>
    <year>1856</year>
  </workhead>
  <workbody>
    <text id="daugaard1856a0">
      <head>
        <title>Hederne</title>
        <firstline>De guldhenboelgende Vaenge</firstline>
      </head>
      <body>
        <poetry>
De guldhenboelgende Vaenge
        </poetry>
      </body>
    </text>
  </workbody>
</kalliopework>
```

`<kalliopework>` er roden. Den har disse attributter:

- `id`: vaerkets id. Skal svare til filnavnet uden `.xml`.
- `author`: digterens id. Skal svare til mappen i `fdirs`.
- `status`: typisk `complete` eller `incomplete`.
- `type`: typisk `poetry`; enkelte værker bruger `prose`. Antologier bruger
  `anthology`, uanset hvilken mappe værkfilen ligger i.
- `sort-order`: valgfri positiv heltalsværdi til en særlig visningsrækkefølge.
  Værker med værdien vises først, sorteret numerisk. Værdien skal være unik
  inden for digterens mappe og kunne repræsenteres sikkert som et JavaScript-heltal.
  Brug fx 10, 20, 30, så indskud normalt ikke kræver omnummerering. Uden
  attributten bruges den normale sortering efter år og titel, med »Andre digte«
  og det virtuelle antologiværk til sidst. Det gælder både værklisten og
  forrige/næste-navigation. I det eksisterende værk-API hedder feltet `sort_order`;
  det offentlige v1-bulkformat er uændret.
- `parent`: valgfri. Bruges naar et vaerk er en underdel af et andet vaerk hos samme digter.
- `ignore-tests`: kommaseparerede, navngivne undtagelser fra enkelte semantiske
  tests. Brug kun en dokumenteret undtagelse og aldrig som generel testafbrydelse.

`<workhead>` indeholder metadata for hele vaerket. `<workbody>` indeholder tekster,
sektioner og eventuelle underværker.

I `andre.xml` må en `<source>` ikke ligge i `<workhead>`; den fulde kilde skal
angives direkte i hvert berørt digts `<head>`. Se
`docs/originaltekster-til-oversaettelser.md` for kildevalg og -angivelse ved
originaltekster til oversættelser.

## Sammenhængende digte inde i andre tekster

Et digt i fx en dramatisk akt registreres som en `<text>` direkte i aktens
`<body>`, mellem de omgivende `<prose>`-blokke. Det får eget globalt ID,
`<head>` og `<body>` med præcis én `<poetry>`-blok. Teksten lagres kun her:
buildet danner både den selvstændige digtside og gengivelsen i akten.
Indlejring i noter, i en prosa-/poesiblok eller i endnu et indlejret digt
understøttes ikke. Afbrudte digte kan ikke samles fra flere passager.

```xml
<text id="akt" skip-index="true">
<head>
  <title>Tredie Akt</title>
</head>
<body>
<prose>
Dialog før digtet.
</prose>

<text id="digt" context-font-size="small" context-indent="8" context-quotes="stanzas">
<head>
  <firstline>Du deilig Rosenknop</firstline>
</head>
<body>
<poetry>
Du deilig Rosenknop,
Lad mig dig ret betragte
</poetry>
</body>
</text>

<prose>
Dialog efter digtet.
</prose>
</body>
</text>
```

De valgfrie `context-*`-attributter gælder kun gengivelsen i den omgivende
tekst: `context-font-size="small"` bruger lille skrift, `context-indent`
angiver ekstra indryk i samme mellemrumsenheder som brødtekstens indryk,
og `context-quotes="stanzas"` sætter »…« om hver strofe. De må kun stå på
indlejrede tekster. Den fælles ordlyd, strofer, tegnsætning og indre typografi
bevares i begge visninger; citationstegn, der alene indrammer stroferne i
dramaet, lagres ikke i digtteksten.

Digtet indekseres normalt og vises under sin akt i værkets indholdsfortegnelse.
Det bliver i samme udgivelse og flyttes ikke til et virtuelt udvalg eller
*Andre digte*. Metadata fra digtets `<head>` vises som udgangspunkt kun på
dets egen side. Brug `context-heading="true"` på den indlejrede `<text>`,
når titel og eventuel undertitel er trykt over versene i den omgivende tekst.
Visningen genbruger `<title>` og `<subtitle>` som centrerede, unummererede
linjer med én blank linje efter en eventuel undertitel. Gentag dem ikke
i `<poetry>`. Inline-noter i versene vises også i
sammenhængen. Angiv kilde og sidetal på
samme måde som for andre tekster i udgivelsen. Ved flytning af en tidligere
kopi bevares dens ID på den indlejrede tekst.

Et fysisk sideskift præcis før en indlejret tekst eller en anden indholdsblok
kan stå direkte i den omgivende `<body>`: skriv fx
`<pb n="259" facs="285.jpg"/><text id="...">` på samme XML-linje.
Flere tilstødende markører kan registrere mellemliggende blanke sider.
Markørerne skal efterfølges af en indholdsblok og gælder kun den omgivende
tekst; de indgår ikke i det indlejrede digts selvstændige tekstkrop.
Opret ikke en tom prosablok alene for at bære sideskiftet.

Tekst-API'et får det valgfrie `text.parent_text_id`; på den omgivende tekst
har digtets blok et `anchor` med digtets ID. Siden bruger
`#embedded-<id>` som mål for »Læs i sammenhæng«. TOC-poster af typen `text`
kan nu have et valgfrit `content` med deres indlejrede digte. Det offentlige
v1-bulkformat beholder én post pr. indekserbar tekstforekomst.

For indlejrede digte dannes oprindelsesnoten automatisk i sidepanelet og
slutter med »Læs i sammenhæng«. Registrér ikke en gentagelse af denne note
som en XML-note. Det valgfrie `text.parent_context` i tekst-JSON indeholder
`title` og `parts`, der enten har `number` og `unit` (`akt`, `scene`, `optog`
eller `optrin`) eller en scene- eller afsnitstitel i `title`. I prosaværker
bruges bogens titel og den omgivende teksts overskrift. Noten viser også
bogens forfatter, bind, udgivelsesår og digtets trykte sidetal, når de er
angivet. For drama udledes metadata af værkets
og sektionernes titler, den omgivende tekst og den seneste genkendelige
sceneoverskrift før digtet. Et navngivet underværk som *Freyas Altar*
foretrækkes frem for samlingens titel. Placering og linktekst gengives på
sidens sprog; manglende scener udledes ikke af dialogen.

## Workhead

Almindelige felter i `<workhead>`:

- `<title>`: vaerkets titel.
- `<year>`: udgivelsesaar eller andet lovligt aarudtryk. Maa ikke vaere `?`.
- `<subtitle>`: valgfri undertitel. Kan ogsaa bestaa af flere `<line>` elementer.
- `<toctitle>`: titel i indholdsfortegnelser, hvis den skal afvige fra `<title>`.
- `<linktitle>`: titel i links, hvis den skal afvige.
- `<breadcrumbtitle>` angiver en særskilt titel i brødkrummestien. Skriv
  normalt kun bindbetegnelsen, fx `Første Bind`. Visningen tilføjer `<year>`.
  Et årstal eller årsspænd, der allerede står i titlen, må kun vises én gang.
  Har tidsskrift og bind samme årsspænd, vises det kun ved bindet. Bevar
  forskellige tidsrum, fx `Taarnet (1893–1894) → Andet Bind (1894)`.
- `<notes>`: noter om hele vaerket. `<note>` i `<workhead>` må ikke være tom;
  whitespace, kommentarer og tom typografisk markup tæller ikke som indhold.
  Korpustesten håndhæver reglen.
- `<pictures>`: billeder knyttet til hele vaerket.
- `<source>`: kildeangivelser, som tekster kan arve eller referere til.
- `<dates>`: datoer for vaerket.
- `<pagebreaks/>`: erklærer, at alle interne sideskift i de inkluderede
  tekstkroppe er registreret med `<pb>`.
- `<errata>`: eksplicit sidekontrol og eventuelle indførte trykte rettelsesark.
- `<proofreadings>`: attester fra afsluttende facsimilekorrekturer med
  modelnavn eller navn på den manuelle korrekturlæser.

Et værks metadata kan have typevaliderede eksterne identifikatorer:

```xml
<workhead>
  <title>Lyngblomster</title>
  <year>1856</year>
  <identifiers>
    <wikidata>Q123</wikidata>
    <openlibrary-work>OL4525390W</openlibrary-work>
  </identifiers>
</workhead>
```

Identifikatorerne gemmes separat i work-metadata.

For værker er `wikidata`, `dbc-work`, `openlibrary-work`,
`dansklitteraturshistorie-lex-dk` og `runeberg-book` tilladt. For konkrete source-udgaver er
`wikidata`, `kb-alma`, `dbc-pid` og `openlibrary-edition` tilladt.

Titelfelter kan bruge `<num>` som prefix:

```xml
<title><num>III.</num>Digtets titel</title>
```

Det bliver splittet i `prefix` og egentlig titel i indholdsfortegnelsen.

Teksters `<title>`, `<toctitle>`, `<linktitle>` og `<indextitle>` må ikke
bestå af et løbenummer alene (arabertal eller romertal), heller ikke når et
andet titelfelt er udfyldt. Et `<num>`-prefix skal efterfølges af en titel.
Firecifrede arabertal tillades som årstalstitler, fx `1836`.
Ved et unavngivet, nummereret digt bruges førstelinjen efter nummeret:

```xml
<title><num>I</num>Mig gribe lyse Tanker, og med dem jeg flyver væk</title>
<firstline>Mig gribe lyse Tanker, og med dem jeg flyver væk</firstline>
```

`<firstline>` bevares uden `<num>`. Korpustjekket håndhæver reglen i hvert
af de fire titelfelter, også på tekster med `skip-index="true"`.


### Workhead pagebreaks

Nye værker, der er transskriberet fra et komplet facsimile, skal erklære den
fuldstændige registrering af sideskift i `<workhead>`:

```xml
<workhead>
  <title>Lyngblomster</title>
  <year>1856</year>
  <pagebreaks/>
</workhead>
```

`<pagebreaks/>` betyder, at alle fysiske sideskift **inde i** hver inkluderet
tekst er kontrolleret og markeret efter reglerne nedenfor. Elementet betyder
ikke, at værket nødvendigvis indeholder et `<pb>`: hvis hver tekst står på én
side, er der ingen interne sideskift at indsætte. Fravær af `<pagebreaks/>` i en
ældre værkfil betyder derfor »ikke oplyst«, ikke at kilden er uden sideskift.

### Trykte rettelsesark

Kontrollér hele kilden for rettelsesark. Et fundet ark skal indføres; det er en
fejl at springe det over, og arket må aldrig blive en selvstændig `<text>`.
Registrér gennemgangen i `<workhead>`:

```xml
<errata status="none"/>
<errata status="applied" pages="[392]" facsimile-pages="415"/>
<errata status="reviewed" pages="532-534" facsimile-pages="536-538"/>
```

Brug kun `none`, når der ikke findes et rettelsesark. Ved fund angives ét
element pr. ark. Brug `applied`, når sikre rettelser er indført i teksten,
og `reviewed`, når arket er gennemgået, men ingen sikre rettelser berører
de inkluderede tekster. `reviewed` er relevant for udvalg og kræver ikke
kunstige rettelser eller rettelseskommentarer. Tentative forslag fra
udgiveren kan dokumenteres i almindelige noter uden at ændre hovedteksten.
`pages` følger trykkets sideangivelse, også når den
er redaktionelt sat i kantede parenteser. Brug `pages="[upagineret]"`, når
rettelsesblokken står på et blad uden sidetal; `facsimile-pages` er et enbaseret
sideinterval. Ved flere kilder peger `in` på et `<source id="…">` i samme
`<workhead>`. Rettelserne indføres i de berørte tekster med en usynlig XML-kommentar på
samme linje:

```xml
Med magisk Kunst<!-- Rettelsesark: Kunst] Kraft --> jeg ved din Side staar.
```

Venstre side af `]` er Kalliopes rettede læsemåde, højre side er trykkets
oprindelige læsemåde. Brug `∅` for en manglende læsemåde ved tilføjelse eller
sletning. Alle rettelseskommentarer skal have begge sider af `]` udfyldt med forskellige
læsemåder. `applied` kræver mindst én gyldig rettelseskommentar, og kommentarer
kræver en `applied`-registrering. Rettelsesfodnoter er ikke tilladt i værker.
Kommentarerne skal stå inline og må ikke ændre mellemrum, verslinjer eller
strofer. De vises hverken som tekst eller notemarkører.
Værknoten med facsimilelink bygges automatisk af `<errata>`; skriv den ikke
også manuelt.

### Korrekturattester

Et facsimileværk må først sættes til `status="complete"`, når det er gennemgået
side for side to gange. Anden gennemgang udføres af en anden model eller session
end producenten. Efter bestået slutkontrol indeholder værkets `<workhead>` én
beholder med én eller flere attester:

```xml
<proofreadings>
  <proofreading model="gpt-5.6-sol"
                datetime="2026-09-01T21:00:00+02:00"/>
</proofreadings>
```

En modelattest indeholder kun `model` og slutkontrollens tidspunkt i ISO 8601
med tidszone. Brug det præcise modelnavn, hvis det kendes, ellers den
dokumenterede modelfamilie, fx `Claude`. Brug `model="unknown"`, hvis navnet
er ukendt eller ikke må offentliggøres. Manglende modelnavn alene forhindrer
ikke attestation af en dokumenteret, bestået anden korrektur.

Afsluttet manuel korrektur kan attesteres af redaktøren med `reviewer`
i stedet for `model`:

```xml
<proofreadings>
  <proofreading reviewer="Jesper Christensen"
                datetime="2026-10-16T08:00:00+02:00"/>
</proofreadings>
```

Angiv præcis én af `model` og `reviewer` pr. attest. Ved en senere bekræftelse
af tidligere manuel korrektur er `datetime` bekræftelsens tidspunkt; det
oprindelige korrekturtidspunkt må ikke gættes. En manuel attest angiver ikke,
at en ny modelkorrektur er udført. Kontrol af rettelsesark registreres fortsat
særskilt i `<errata>`.

Der tilføjes ingen hash eller reference til en sidecarfil. En senere,
bedre model kan tilføje en ny `<proofreading>`; tidligere attester bevares, og
Git dokumenterer den attesterede version og efterfølgende ændringer.

Ved den første overgang fra manglende eller `incomplete` til `complete` kræver
CI, at hvert inkluderet teksthoved har kvalitetsflagene
`korrektur1,korrektur2,kilde,side`, og at værket har mindst én gyldig attest.
Senere note-, metadata- og tekstændringer udløser ikke automatisk krav om en ny
attest.

Et indholdsbind med `<subwork>`-henvisninger kan markeres komplet, når alle
henviste underværker er komplette. Færdigkontrollen opløser henvisningerne i
den validerede Git-version og kontrollerer tekstkvalitet, attester og
rettelsesark rekursivt. Manglende, ufuldstændige eller cykliske henvisninger
afvises; en tom oversigtsfil uden henvisninger er fortsat ugyldig.

### Workhead source

Bibliografiske oplysninger kan angives struktureret på både værk- og tekstniveau:

```xml
<source href="https://example.org/udgave">
  <author id="heiberg">Peter Andreas Heiberg</author>
  <title>Udvalgte Skrifter</title>
  <editor id="borchsenius">Otto Borchsenius</editor>
  <editor id="winkel-horn">Fr. Winkel Horn</editor>
  <place>København</place>
  <publisher>Otto B. Wroblewskys Forlag</publisher>
  <year>1884</year>
</source>
```

- `title` er obligatorisk. `edition`, `volume`, `place`, `publisher`, `printer`,
  `year` og `publication-year` er valgfrie og kan forekomme højst én gang. Alle
  felter indeholder ikke-tom ren tekst. Uden `publication-year` kan `year` bevare
  usikkerhed, fx `[1804]`.
- `publication-year` angiver det faktiske udgivelsesår, når det afviger fra
  titelbladets årstal i `year`. Begge gemmes som rene årstal. Kildevisningen
  føjer `year` til den kursiverede titel og viser `publication-year` i kantede
  parenteser sidst i kildeangivelsen. Uden `publication-year` er visningen
  uændret, og feltet bruges hverken i værklister, navigation eller sortering.
- `author`, `editor` og `translator` kan gentages. `id` er valgfrit og bevares
  i metadata. Kildevisningen gengiver personnavne og publikationstitler uden
  links; digitaliseringen linkes med kildeikonet fra `source/@href`. Det gælder
  også ældre fritekstkilder. Antologikilder har ingen `author`; samlere angives
  som `editor`.
- `author` kan have `realname="…"` ved udgivelse under pseudonym eller en anden
  navneform. Elementets tekst er udgivelsesnavnet, og `realname` er det navn,
  der vises i parentes: `<author id="larsent" realname="Thøger Larsen">Thøger
  Underbjerg</author>` vises som »Thøger Underbjerg (Thøger Larsen)«.
  Attributten skal indeholde ikke-tom tekst og må kun bruges på `author`.
  Visningen fungerer med og uden `id`; parentesnavnet hentes aldrig fra
  `info.xml`. Uden `realname` er navnevisningen uændret. Kontrollér altid den
  konkrete udgaves navneangivelse, også ved genoptryk.
- For hver forskellig forfattertekst med `realname` i en struktureret
  værkkilde under `workhead` dannes automatisk værknoten »Udgivet under
  pseudonymet Thøger Underbjerg.« Navnet kommer fra `author`-teksten. Gentages
  samme pseudonym i flere værkkilder, vises noten kun én gang. Teksternes egne
  kilder skaber ikke værknoter. Gem ikke den automatiske note som en ekstra
  XML-note: fjern eksisterende manuelle dubletter ved konvertering, men bevar
  andre oplysninger i blandede noter, fx et titelbladsmotto.
- Når en værkkilde i `workhead` angiver `author/@id` eller `translator/@id`,
  skal mindst ét af disse id'er matche `kalliopework/@author`. Ved en oversættelse
  kan værkets digter være oversætteren. Kontrollen gælder hver værkkilde særskilt;
  person-id'er er fortsat valgfrie. Antologier og tidsskrifter uden en individuel
  værkforfatter er undtaget, og teksternes egne kildeangivelser kontrolleres ikke
  mod værkets forfatter, da teksten kan have en anden forfatter.
- `editor` uden `type` vises som `udg. af`. Brug `type="editor"` for en
  redaktør i snævrere forstand, fx ved antologier; det vises som `red. af`.
  Typen bevares som valgfrit `type` på redaktøren i JSON. Andre typer afvises.
- Alle værker med `type="anthology"` skal have mindst én struktureret
  `<source>` i `<workhead>`, og hver værkkilde skal angive mindst én `<editor>`.
  Teksternes egne bibliografiske kildeangivelser skal ligeledes være
  strukturerede med en redaktør; tomme side-/kildereferencer arver værkkilden.
  Korpustesten bruger udelukkende værkets type, uanset mappe og færdigstatus.
- En struktureret kilde må ikke blandes med fritekst. Eksisterende fritekstkilder
  fungerer fortsat. Kildeattributter og `identifiers` bevares i begge formater.
- Supplerende kildeforklaringer placeres i `<workhead><notes><note>`, med tydelig
  angivelse af den relevante kilde. Serienavne indgår ikke i kildeformatet.
- Visningen formateres centralt med kursiveret titel, `udg. af` eller `red. af`, `overs. af`,
  udgave, `bind` og udgivelsessted. Forlag vises, når det findes; ellers vises
  trykkeriet med `trykt hos`. Begge oplysninger bevares i maskindata.
- Et tekstniveau med egen kildeangivelse erstatter hele den bibliografiske
  angivelse fra den valgte værkkilde. Et tomt `<source pages="…"/>` arver den.
  Eksisterende regler for URL, sidetal og facsimile er uændrede.

JSON-API'et bevarer `source` som formatteret kilde og tilføjer valgfrit
`bibliography`. Personrollerne hedder `authors`, `editors` og `translators`
og er arrays med `name` og valgfrit `id`. Forfattere bevarer desuden `realname`
som et særskilt valgfrit felt; `name` indeholder kun udgivelsesnavnet.
Øvrige felter har XML-felternes navne
og er strenge. Manglende felter udelades. Biografier og bulkdatasættet bruger
fortsat deres eksisterende format.

»Andre udgaver«, »Omtalt i« og henvisninger til gendigtninger genbruger
kildeformatteringen og indleder hver henvisning med
den linkede teksttitel i `»…«` efterfulgt af `, i: `. Den valgte kilde arves
fra værket, medmindre teksten har sin egen kildeangivelse. Bibliografiske
personnavne og publikationens titel vises uden links, også for antologier,
tidsskrifter og aviser. Bind forkortes til
`bd.` i disse henvisninger; »Kilde« bevarer `bind`. Sidetal tilføjes med `s.`
og tankestreg i intervaller i begge sektioner.

Begge sektioner viser også `realname` i parentes, inklusive ved kildearv fra
værk til tekst. Parser- og schematests afviser tomme `realname`-værdier;
renderingstests dækker personlink, manglende id, kildearv, automatiske noter
og fjernelse af manuelle dubletter i de konverterede værker.

Fritekstkilder bevares med bibliografiske links fjernet. Mangler
kildeangivelsen, bruges
tilgængelig værktitel, år og eventuel værkforfatter uden at tilføje ukendte
udgivelsesoplysninger. I tekst-JSON får poster i `variants` et valgfrit
`citation` med den samlede henvisning som inline XML. De eksisterende
referencefelter bevares. Det samme `citation`-felt bruges i `refs` og
`translations`. Ændringer i en udgaves kildefiler genopbygger også
henvisningerne hos de øvrige varianter og de tekster, som udgaven henviser til.

Under »Gendigtninger« viser tekstsiden desuden gendigtningens digternavn
efterfulgt af kolon foran den linkede titel, fx `Lyder Sagen: »Til en ung
Pige«, i: …`. Navnet hentes fra tekstforekomstens effektive forfatter, også
når kilden er en antologi med en anden redaktør.


En kilde kan have typevaliderede eksterne identifikatorer. I første version er
kun `<wikidata>` tilladt:

```xml
<source>
  Erica: <i>Lyngblomster</i>, 1856.
  <identifiers><wikidata>Q123</wikidata></identifiers>
</source>
```

Identifikatorerne gemmes separat fra den synlige kildeangivelse.

En kilde paa vaerkniveau kan bruges som default for tekster i samme vaerk:

```xml
<source facsimile="115308051039_color"
        facsimile-pages-num="66"
        facsimile-pages-offset="8">
  Erica: <i>Lyngblomster</i>, 1856.
</source>
```

En stabil digitalisering kan tilføjes på kilde-niveau:

```xml
<source href="https://www.kb.dk/en/..." facsimile="115308051039_color"
        facsimile-pages-num="66"
        facsimile-pages-offset="8">
  Erica: <i>Lyngblomster</i>, 1856.
</source>
```

Attributter:

- `id`: valgfri kilde-id. Uden `id` bliver kilden `default`.
- `facsimile`: mappe/id for faksimile. `.pdf` fjernes automatisk, hvis det er angivet.
- `facsimile-by` angiver den person eller institution, der fremstillede
  faksimilet. Brug fx `facsimile-by="Niels Jensen"`. Værksiden viser
  »Faksimile fremstillet af Niels Jensen.« efter øvrige noter og rettelsesark.
  Hvert navn vises kun én gang. Brug også attributten ved eksterne PDF'er
  uden lokal billedmappe. Skriv ikke en ekstra note i XML.
- `facsimile-poet`: digter-id for billedmappen, når samme skanning genbruges fra en anden digter. Angives sammen med `facsimile`, fx `facsimile-poet="reenberg"` i `anonym1700fr/1769.xml`.
- `facsimile-pages-num`: antal sider i faksimilen. Paakraeves naar `facsimile` bruges.
- `facsimile-pages-offset`: tal der laegges til trykte sidetal for at finde faksimilesider.
- `href`: valgfri URL til en stabil digital udgave af teksten.

Kontrollér PDF'ens første sider, også før titelbladet, og dokumentér
ophavet med en offentlig kilde. Undersøg
eventuelt kolofon, vandmærke og skanningsmetadata. Udelad attributten ved
tvivl. Et værtsnavn, en uploader eller en programpakke er utilstrækkeligt.
[Charis 1801](https://archive.org/download/charis-1801/Charis_1801.pdf)
viser på første side både »Den uforbederlige bibliotekar« og Niels Jensens
navn. Brug navnet, når signaturen er verificeret på eksemplaret.

Kør `tools/facsimile-credits` fra repositoryets rod for en TSV-oversigt.
`--pdf-dir` peger på lokale PDF'er under `<digter>/<faksimile>.pdf`.
`--metadata-dir` kan indeholde svar fra
`https://archive.org/metadata/<id>/metadata` gemt som `<id>.json`.
Forslag fra tekstlaget og metadata kræver manuel kontrol. Ved manglende
tekstlag kontrolleres sidebilledet direkte. Se også
[opgørelsen over faksimiler](facsimile-credits.md).

Flere kilder kan defineres ved at give dem hver deres `id`:

```xml
<source id="bd1" facsimile="..." facsimile-pages-num="..." facsimile-pages-offset="6">...</source>
<source id="bd2" facsimile="..." facsimile-pages-num="..." facsimile-pages-offset="8">...</source>
```

### Workhead dates

```xml
<dates>
  <published>1856</published>
</dates>
```

Understottede felter er:

- `<published>`: bruges som vaerkets publiceringsdato i tidslinjer; falder tilbage til `<year>`.
- `<written>`
- `<performed>`
- `<event>`

Tekstdatoer beskrives nedenfor. De tre sidste samles ogsaa i `caches/collected.dates.json`.

## Workbody

`<workbody>` kan indeholde:

- `<text>`: en normal tekst- eller digtpost. Selvstændig prosa registreres også
  som `<text>` med brødteksten i `<body><prose>...</prose></body>`.
- `<prose>`: en ældre form for selvstændige prosatekster. Brug `<text>` ved nye
  eller redigerede tekstforekomster.
- `<section>`: en gruppe tekster, eventuelt linkbar hvis den har `id`.
- `<subwork ref="..."/>`: henviser til et andet værk hos samme digter.
  I hovedværker med `type="periodical"` skal årgange og enkeltnumre stå
  kronologisk efter underværkets `<workhead><year>`. Ved årsspænd bruges
  startåret. Medtag også numre uden tekster, som vises uden link.
  Indholdsfortegnelsen følger XML-rækkefølgen. Kontrollér både den foregående
  og den efterfølgende post ved indsættelse. Korpustesten i
  `__tests__/corpus/subwork-hierarchy.test.js` kontrollerer årstallene.
  Kontrollér selv nummerfølgen inden for samme år.

### Antologitekster og virtuelle indholdsfortegnelser

En tekst i en antologi findes kun én gang, med XML'ens `text/@id`. Teksten
hører til antologiens værk, mens dens effektive `author` identificerer digteren.
Buildet opretter automatisk digterens virtuelle værk »Tekster i andre udgivelser«;
dets indholdsfortegnelse refererer direkte til de samme tekstposter og URL'er.
Forskellige historiske udgaver har deres egne tekstposter.
Tekstens eksplicitte `aliases` angiver alternative ID'er, der viderestilles
til den kanoniske tekst.

### Text

En normal tekst ser saadan ud:

```xml
<text id="winther2018081001" variant="winther1999032201" aliases="gammelt-id">
  <head>
    <title>Titel</title>
    <firstline>Foerste linje</firstline>
    <keywords>romantikken,heine</keywords>
  </head>
  <body>
    <poetry>
Foerste verslinje
Anden verslinje
    </poetry>
  </body>
</text>
```

Attributter paa `<text>`:

- `id`: globalt tekst-id. Bruges i URL'er og links. Alle `id`-attributter
  skal være rene id’er uden side- og vershenvisninger, komma, mellemrum,
  spørgsmålstegn eller fragmenttegn. Sæt sidetal i `source/@pages` og
  eventuelle afvigende facsimilesider i `source/@facsimile-pages`.
- `author`: valgfrit forfatter-id, hvis teksten har en anden forfatter end værket.
- `debut="true"`: forfatterens litterære debut.
- `first-print="true"`: tekstens førstetryk.
- `original-not-found-on="YYYY-MM-DD"`: dato for seneste forgæves søgning
  efter oversættelsens forlæg. Følg [vejledningen om originaltekster](originaltekster-til-oversaettelser.md).
- `variant`: tekst-id for en variant af samme tekst. Variantgrafen bliver symmetrisk.
- `series-prev` og `series-next`: tekst-id for det foregående eller næste afsnit.
- `aliases`: kommaseparerede gamle id'er, der bevarer links til denne tekst.
  Hvis både tekst-id og alias indeholder en gyldig oprettelsesdato, skal
  datoerne ligge mindst 30 kalenderdage fra hinanden. Kravet gælder ikke,
  hvis datoen i aliaset ligger mere end 30 kalenderdage før dags dato i Danmark.
- `skip-index`: hvis sat, udelades teksten fra titel/foerstelinjeindekser.
- `lang`: valgfrit sprog for teksten, hvis den afviger fra digterens `lang`.
- `ignore-tests`: bruges af tests til enkelte dokumenterede undtagelser. Værdien
  `pagebreak-count` springer kun sammenligningen mellem `source/@pages` og antal
  `<pb>` over for teksten.

#### Fortsættelser

Forbind afsnit i udgivelsesrækkefølge, også på tværs af værkfiler. Brug
én henvisning pr. forbindelse, fx `<text id="b" series-prev="a">` og
`<text id="c" series-prev="b">`. Henvisningen fra a til b kan også stå
som `series-next="b"` på a. Buildet supplerer den modsatte retning og
accepterer samstemmende henvisninger. Brug kanoniske tekst-id’er.
Ukendte mål, forgreninger og cirkler giver buildfejl.

Tekstsiden viser »Fortsættelse« før øvrige noter med afsnittets placering
i den registrerede kæde og links til naboerne. Nummeret hentes fra naboens
`source/@issue` eller en omgivende sektions titel af formen »Nr. 209, …«.
Ellers bruges tekstens linktitel. Bevar trykte fortsættelsesangivelser,
men undlad redaktionelle navigationsnoter. Værkets bladring er uafhængig
af kæden.

Ved omtaler og henvisninger til andre udgaver bruges samme nummer sammen
med tidsskriftets titel og udgivelsesdato, fx »Ude og Hjemme, Nr. 190,
22. maj 1881«. Et eksplicit `issue` med tekstens udgivelsesdato har
forrang for nummer og dato fra en omgivende sektion.

#### Litterær debut og førstetryk

Markér kun den konkrete oprindelige offentliggørelse. De to attributter er
uafhængige. Udelad attributten, når forholdet ikke er dokumenteret. Kun
værdien `true` er tilladt. Hverken datoen eller rækkefølgen af Kalliopes
udgaver er i sig selv belæg.

Angiv en verificerbar kilde, helst med URL, i en XML-kommentar umiddelbart
før `<text>`. Én kommentar kan dække begge oplysninger. Eksempel på starten
af en registrering af det oprindelige avistryk af *Raab til Polen* med et
illustrativt tekst-id.

```xml
<!-- Debut og førstetryk: https://tekstnet.dk/books/paludan-mueller-fr_dandserinden/introduction/ -->
<text id="eksempel" debut="true" first-print="true">
```

Kommentaren er redaktionel og vises ikke. Bevar den almindelige kildeangivelse.
Et genoptryk kan henvise til originaltrykket med `variant`. Under »Andre
udgaver« vises markeringerne ved den udgave, de tilhører.

Debuten vises på forfatterens biografiside, også for tekster med særskilt
`author`. Datoen hentes fra tekstens `dates/published`, ellers fra udgavens
udgivelsesdato eller år. Kun daterede debuter vises på tidslinjen.
En eksisterende tekstbegivenhed i digterens `events.xml` med samme dato og
link til samme tekst vises i stedet for den automatiske begivenhed.

#### Tekstens alternative identifikatorer

I tekstens `<head>` kan `<identifiers>` indeholde `<wikidata>`, `<dgf-id>`,
`<dv-id>` og `<ccf-id>`. DgF, DV og CCF er forskellige registre; numrene må ikke blandes.
Beholderen står efter datoer og før noter i den kanoniske formatering.

```xml
<identifiers>
  <wikidata>Q123</wikidata>
  <dgf-id variant="B" witness="b">5</dgf-id>
  <dv-id>59</dv-id>
</identifiers>
```

`dgf-id` og `dv-id` indeholder et normaliseret positivt heltal uden præfiks,
foranstillede nuller eller blanktegn. Begge kan gentages med forskellige numre,
og samme nummer kan bruges på flere tekster. Gentagelse af samme nummer i samme
register på én tekst afvises, også med forskellige attributter.

De valgfrie attributter `variant`, `witness` og `appendix` bevarer særskilt
variantbetegnelse, vidnebetegnelse og tillægsbetegnelse som ikke-tomme værdier
uden blanktegn. Store og små bogstaver bevares. Et vidne kan registreres uden
kendt variant. Eksempelvis er `<dgf-id appendix="c">149</dgf-id>` et tillæg,
ikke variant C. Attributterne ændrer ikke selve katalognummeret.

Identifikatorerne er valgfrie og opretter hverken aliases, sammenlægninger
eller `text/@variant`-relationer. Registrér kun kildebelagte oplysninger.

CCF (*Corpus Carminum Færoensium*) følger samme nummerformat og kvalifikatorer.
Kun CCF tillader desuden `part` til en navngiven del af et kvad:
`<ccf-id part="II" variant="Ab">1</ccf-id>`. Del og recension registreres
hver for sig; en fælles CCF-tilknytning dokumenterer ikke tekstidentitet.
Feltet bevares som arrayet `ccf-id` i tekst-API og bulkdata, med `value` og
de faktisk registrerede kvalifikatorer.

I tekst-API'ets `text.identifiers` og bulkpostens `identifiers` bevares
`wikidata` som en streng. De to katalogtyper er altid arrays med objekter:
`{"dgf-id":[{"value":"5","variant":"B","witness":"b"}]}`.
Nummeret i `value` er en streng; de tre attributter er valgfrie strenge.

#### Tekst-id

Nye id'er på `<text>` og `<section>` består af det effektive digter-id, oprettelsesdatoen i
formatet `YYYYMMDD` og et løbenummer på mindst to cifre:

```text
winther2018081001
winther2018081002
```

Det effektive digter-id findes i elementets eget `author`, derefter i den
nærmeste omsluttende sektions `author` og ellers i værkets
`kalliopework/@author`. Antologi- og tidsskrift-id’er (præfikserne `^antologier` og `^tidsskrifter`) må aldrig bruges
som præfiks for tekst- eller section-id’er. Ved ukendt forfatter angives en
passende `anonym*`-post som `author`, fx `author="anonym1700dk"` og
`id="anonym1700dk2026081501"`. Løbenumre må ikke genbruges, hvis en tekst slettes
eller sammenlægges. Tekster og sektioner deler id-navnerum og løbenumre.

Næste ledige id kan genereres uden at ændre værkfilen:

```sh
npm run new-text-id -- fdirs/antologierdk/1872.xml --author anonym1800dk
npm run new-text-id -- fdirs/antologierdk/1872.xml --author aarestrup
```

CI sammenligner tekst- og section-id'erne semantisk mellem base- og HEAD-committen. Kun
id'er, der ikke fandtes i base-committen, håndhæves efter dette format, så
historiske id-formater fortsat kan bevares uændret.
Korpustesten sammenligner arbejdsfilerne med den fælles base for `origin/master`
og `HEAD`, så nye id'er også kontrolleres lokalt inden commit.
Korpustesten afviser desuden eksisterende tekst- og section-id'er med
antologi- eller tidsskriftpræfiks i alle tilfælde, også ved ukendt forfatter og `skip-index="true"`.
Id-generatoren afviser ligeledes antologi- og tidsskriftpræfikser.

### Text head

`<head>` paa en tekst kan indeholde:

- `<title>`: tekstens titel. Den del, der bruges i titelindekset efter et
  eventuelt `<num>`, skal begynde med et Unicode-bogstav eller et tal, medmindre
  en lovlig `<indextitle>` bruges i stedet. `force-index="true"` viser en
  ikke-primaer variant i titelindekset.
- `<firstline>`: foerstelinje. Maa ikke indeholde markup. En ikke-tom
  førstelinje skal begynde med et Unicode-bogstav eller et tal; indledende
  citationstegn og anden tegnsætning bevares kun i brødteksten. `force-index="true"`
  viser en ikke-primaer variant i foerstelinjeindekset.
- `<indextitle>`: titel brugt i titelindekset, hvis den skal afvige.
  `force-index="true"` virker som paa `<title>`.
- `<toctitle>`: titel i vaerkets indholdsfortegnelse.
- `<linktitle>`: titel i links. Den effektive linktitel må ikke have omgivende
  blanktegn eller begynde med en guillemet (`«`, `»`, `‹` eller `›`), fordi
  visningen selv indleder titlen med en guillemet. Guillemets må gerne afslutte
  titlen. Andre citationstegn som `„…“`, `“…”` og `,,…''` er også tilladt,
  ligesom intern tegnsætning og afsluttende spørgsmålstegn, udråbstegn og
  apostroffer i ord.
- `<subtitle>`: undertitel. Kan indeholde flere `<line>`.
- `<suptitle>`: overtitel. Kan indeholde flere `<line>`.
- `<nofirstline/>`: markerer bevidst manglende foerstelinje.
- `<keywords>`: komma-separerede ids for keywords eller personer/digtere.
- `<places>`: stedrelationer, der peger på lokale id'er i `content/places.xml`.
- `<notes>`: noter til teksten.
- `<pictures>`: billeder til teksten.
- `<source>`: kilde for teksten.
- `<dates>`: datoer for teksten.
- `<metre>`: en eller flere automatiske, reproducerbare metriske analyser.
- `<form>`: en eller flere automatiske, reproducerbare klassifikationer af
  poetisk form.
- `<rhyme>`: en eller flere automatiske, reproducerbare analyser af rimskema.
- `<structure>`: den observerede, reproducerbare strofe- og linjestruktur.
- `<syllables>`: en eller flere automatiske analyser af digtets stavelsesmønster.
- `<quality>`: redaktionelle kvalitetsflag. Feltet står altid sidst i tekstens
  metadata.

Formatteren ordner de direkte metadatafelter i denne kanoniske rækkefølge:

```text
suptitle, title, subtitle, toctitle, indextitle, linktitle, breadcrumbtitle,
firstline, nofirstline, year, dates, written, performed, event, begivenhed,
notes, pictures, source, keywords, places, form, metre, rhyme, structure,
syllables, quality
```

Stedrelationer står i tekstens `<head>`. `ref` er stedets stabile Kalliope-id;
Wikidata-id'et står kun i det centrale stedregister. `relation` kan være
`subject` (centralt emne), `setting` (sted for scenen eller rejsen),
`mentioned` (omtalt sted) eller `writtenAt` (sted hvor digtet er skrevet eller
stedfæstet). Brug `primary="true"`, når stedet er markeret som primært:

```xml
<places>
  <place ref="rome" relation="subject" primary="true"/>
  <place ref="capri" relation="writtenAt"/>
</places>
```

Gentagne felter beholder deres indbyrdes rækkefølge. En XML-kommentar på sin
egen linje foran et metadatafelt følger feltet ved sortering; en kommentar på
samme linje som et felt følger dette felt. Afsluttende kommentarer bliver
stående efter det sidste metadatafelt. Rækkefølgen gælder kun teksternes
`<head>`, ikke `<workhead>` eller sektionshoveder.

`<title>` og `<subtitle>` samt de enkelte `<line>`-elementer i en undertitel
kan indeholde `<footnote>`. Fodnoten vises og nummereres sammen med digtet, men
udelades fra linktitler, indeks og indholdsfortegnelser:

```xml
<title>Gravsang<footnote>Af Sørge-Cantaten.</footnote></title>
<subtitle>
  <line>Første undertitellinje</line>
  <line>Anden linje<footnote>Kildens note.</footnote></line>
</subtitle>
```

`<title>` må indeholde tekst, `<footnote>`
og et `<num>`-prefix uden indlejret markup. `<toctitle>` må desuden bruge
`<w>` og `<i>`. Andre typografiske tags er ikke tilladt i `<title>` uden for
fodnoter, og `<indextitle>` og
`<linktitle>` må kun indeholde tekst og et `<num>`-prefix uden indlejret
markup. Korpustesten kontrollerer hvert felt direkte, også når teksten har
`<indextitle>` eller `skip-index="true"`. Reglerne gælder også værk- og
sektionshoveder.

### Kildebaseret titelstruktur

Titelfelterne skal gengive kildens trykte overskrifter, ikke en redaktionelt
forbedret eller katalogiseret titel. Kontrollér tekstens første kildeside og
bevar hver trykt overskriftslinjes ordlyd, historiske stavning, bøjning, interne
tegnsætning og indbyrdes rækkefølge. Afsluttende tegnsætning normaliseres efter
reglen nedenfor.

Hvis en tekst ingen trykt overskrift har, angives dens førstelinje i
`<firstline>`, også ved prosa. Kalliope bruger automatisk førstelinjen som
titel. Tilføj ikke en redaktionel titel i firkantede klammer.

Gentag ikke en eksplicit `<title>` som første særskilte linje i prosa eller
vers. Korpustesten ser bort fra forskelle på store og små bogstaver.
En registreret førstelinje, der også bruges som titel, bevares. Har linjen
en selvstændig funktion, fx en talerangivelse, kan den konkrete tekst få
`ignore-tests="repeated-title"` med en begrundelse i en XML-kommentar.

Brug felterne efter den trykte funktion og placering:

- linjer over hovedtitlen skrives i `<suptitle>`
- hovedtitlen skrives i `<title>`
- linjer under hovedtitlen skrives i `<subtitle>`
- flere trykte linjer i samme over- eller undertitel bevares som særskilte
  `<line>`-elementer i den oprindelige rækkefølge

Eksempelvis skal de tre trykte linjer i `baggesen2026090116`, »Begyndelse af
Digtet Odin.«, »(I Hexametre).« og »Første Sang.«, ikke omskrives til en
konstrueret titel som »Odin. Begyndelsen af første Sang i Hexametrer«. De kan
repræsenteres sådan:

```xml
<title>Begyndelse af Digtet Odin</title>
<subtitle>
  <line>(I Hexametre).</line>
  <line>Første Sang.</line>
</subtitle>
```

Et tilsvarende flerlinjet overtitelparti bruger `<suptitle>` med ét `<line>`
pr. trykt linje. En overskrift, der indleder en intern del af teksten, hører
derimod til i brødteksten med den relevante eksisterende overskriftsstruktur;
den må ikke flyttes til tekstens metadata alene på grund af skriftstørrelse
eller centrering.

Sammenskriv, ombyt eller parafrasér aldrig kildeoverskrifter, og ændr ikke ord,
præpositioner, bøjninger eller talformer for at gøre titlen tydeligere eller
entydig i et indeks. `<toctitle>`, `<linktitle>` og `<indextitle>` kan bruges,
når Kalliopes visning kræver en særskilt dokumenteret titelvariant, men de må
ikke erstatte eller begrunde en omskrivning af de kildebaserede titelfelter.

Kvalitetskontrollen advarer med `subtitle-slash`, når `subtitle` eller
`suptitle` indeholder en skråstreg med blanktegn på begge sider, også inde i
et `line`-element. Kontrollér, om skråstregen erstatter et trykt linjeskift;
i så fald bruges særskilte `line`-elementer. En dokumenteret trykt skråstreg
kan undtages med `ignore-tests="subtitle-slash"` på den konkrete tekst eller
sektion, eller på værkroden for værkhovedet. Begrund undtagelsen i en
XML-kommentar. Undtagelsen arves ikke af underliggende tekster.
Advarslen vises i korpustesten og `npm run check-text-quality`, men giver
ikke fejlstatus. JSON-rapportens `summary.warnings` tæller advarsler,
mens `summary.qualityIssues` kun tæller blokerende fund. Titelbladets
`transcription` er ikke omfattet.

En overskrift, der typografisk er sat helt med versaler eller kapitæler,
normaliseres til læsbar brug af store og små bogstaver; den typografiske
fremhævelse må ikke transskriberes som fulde versaler. Skriv eksempelvis
`FØRSTE SANG` som `Første Sang` og `TILEGNELSE` som `Tilegnelse`. Bevar derimod
blandet brug af store og små bogstaver, når den er tekstligt betydningsfuld,
herunder egennavne og egentlige initialord. Reglen gælder både titelfelter og
interne overskrifter i brødteksten.

Korpustesten håndhæver normaliseringen i `title`, `indextitle`, `toctitle`,
`linktitle`, `breadcrumbtitle`, `subtitle` og `suptitle`, også linjevis i
flerlinjede over- og undertitler. Romertal og initialrækker er tilladt.
Et dokumenteret initialord kan undtages med `ignore-tests="uppercase-heading"`
på den konkrete tekst eller sektion; på værkroden gælder undtagelsen kun
værkhovedet. Skriv begrundelsen i en XML-kommentar. Titelblokke og titelbladets
`transcription` bevarer kildens typografi og er ikke omfattet af testen.
Interne overskrifter uden entydig strukturel markering kontrolleres manuelt.

Hvis hierarkiet ikke kan afgøres sikkert fra kilden, bevares de sikre
oplysninger, og tvivlen markeres med en eksplicit `TODO:`-note i stedet for at
blive løst med et gæt.

### Automatisk formklassifikation

Formklassifikatoren kombinerer de uafhængige analyser af struktur, rim, metrik
og stavelsesantal. Den genkender sonetter samt petrarcanske og shakespeareske
undertyper, terza rima, ottava rima, rime royal, balladestrofer,
alexandriner, distika, quatrains, blankvers og knittelvers:

```xml
<form>
  <analysis pattern="sonnet" confidence="0.99"/>
  <analysis pattern="petrarchan-sonnet" confidence="0.96"/>
</form>
```

Fjorten linjer er et stærkt, men ikke tilstrækkeligt signal. Manglende
strofegrænser sænker sikkerheden uden automatisk at diskvalificere digtet, og
undertypen udelades, når kun den overordnede form er sikker. Eksisterende
`<form>` betragtes som manuelt kurateret og overskrives aldrig.

De specifikke rimformer kræver deres karakteristiske lokale rimskema og
strofestruktur. Distikon og quatrain beskriver derimod først og fremmest den
observerede strofestruktur og kan derfor foreslås uden enderim. Blankvers kræver
både jambisk pentameter og fravær af systematisk enderim. Knittelvers kræver
parrim og et sikkert firefodsmål. Rimanalysen klassificerer hver strofe lokalt;
et terza-rima-gæt kan derfor genkende `ABA`-terzetterne, men ikke i sig selv
bevise rimkæden mellem to nabostrofer.

Uden `--form` vurderes og gemmes alle sikre former; en balladestrofe kan derfor
også få den bredere klassifikation `quatrain`. `--form` begrænser både søgning
og foreslået XML til det valgte mønster.

De understøttede mønsternavne er `sonnet`, `terza-rima`, `ottava-rima`,
`alexandrine`, `rime-royal`, `ballad-stanza`, `distich`, `quatrain`,
`blank-verse` og `knittelvers`. Alexandriner kræver både seks jambiske fødder
og et sikkert tolvstavelsesmønster; formen tildeles ikke alene ud fra
linjelængden.

En samlet, skrivebeskyttet rapport for ét digt-id viser alle delanalyser og den
resulterende formklassifikation:

```sh
npm run poetic-form -- oehlen1999062839
```

De underliggende værktøjer til at skrive, afgrænse, evaluere og træne
analyserne køres direkte med Node og er dokumenteret i
[`tools/poetic-form/README.md`](../tools/poetic-form/README.md).

### Automatisk metrisk analyse

Et kvalificeret automatisk gæt på digtets grundmeter gemmes i tekstens `<head>`:

```xml
<metre>
  <analysis pattern="iambic-pentameter" confidence="0.91"/>
  <analysis pattern="hendecasyllabic" confidence="0.84"/>
</metre>
```

`confidence` er et decimaltal mellem 0 og 1, og analyserne står med den højeste
confidence først. Flere analyser bruges kun, når en rytmisk og en
stavelsesbaseret beskrivelse er kompatible. Eksisterende `<metre>` betragtes som
manuelt kurateret og overskrives ikke af analyseværktøjet.

`--only-missing` kan angives eksplicit; værktøjet springer af hensyn til manuelt
kuraterede oplysninger altid tekster med eksisterende `<metre>` over. Den
danske trykheuristik springer desuden tekster over, når tekstens eller digterens
metadata angiver et andet sprog end `da`.

### Kinesiske vers

Kinesiske vers vises som udgangspunkt lodret. Brug
`<poetry writing-mode="horizontal-tb">` på hver blok, når kilden har vandret
skrift. Nummererede dele kan stå i samme blok med en blanklinje imellem.
Sæt fx `<nonum><b>一</b></nonum>` på sin egen linje, så overskriften ikke
tælles som vers.

### Automatisk strukturanalyse

Den observerede strofe- og linjestruktur gemmes i tekstens `<head>`:

```xml
<structure>
  <analysis pattern="4-4-3-3" confidence="1.0"/>
</structure>
```

Tallene er antallet af egentlige verslinjer i hver eksplicit afgrænset strofe.
Et digt med 14 sammenhængende linjer får derfor mønsteret `14`; værktøjet
gætter ikke strofegrænser for at få teksten til at passe til en kendt versform.
Tomme linjer og semantiske speciallinjer som `<nonum>`, `<versenum>`, `<hr>` og
`<metrik>` afgrænser strofer, men tæller ikke som verslinjer. Inline noter,
linjenumre og sideskift tæller heller ikke som selvstændige verslinjer.

Analysen er deterministisk for korrekt XML og får derfor `confidence="1.0"`.
Uden `--only-missing` erstattes en eksisterende strukturanalyse med den aktuelt
observerede struktur. `--dry-run` viser antallet af foreslåede analyser uden at
ændre værkfilerne.

### Automatisk stavelsesanalyse

Et gennemgående stavelsestal gemmes uafhængigt af den rytmiske analyse:

```xml
<syllables>
  <analysis pattern="decasyllabic" confidence="0.94"/>
  <analysis pattern="hendecasyllabic" confidence="0.81"/>
</syllables>
```

Analysen kombinerer et lille udtaleleksikon med regler for moderne og historisk
dansk og en fallback for ukendte ord. Confidence afspejler linjernes
regelmæssighed, udtaleusikkerheden og antallet af analyserede linjer. Naboantal
kan begge gemmes, når fx maskuline og feminine linjeudgange gør dem plausible.

Værktøjet overskriver aldrig et eksisterende `<syllables>`-element og springer
tekster over, når tekstens eller digterens metadata angiver et andet sprog end
`da`. `--debug` viser stavelsestallet for hver linje og markerer ord, der er
behandlet med de mindre sikre historiske regler eller elisionsregler.

Titel-fallbacks:

- `title` falder tilbage til `firstline`.
- `indextitle` falder tilbage til `title`.
- `linktitle` falder tilbage til `indextitle` og derefter `title`.
- `toctitle` falder tilbage til `title`.

Kontrollerne af indeks- og linktitler gælder de effektive værdier efter disse
fallbacks. En blank specialtitel tilsidesætter derfor ikke en gyldig fallback.
Tekster med `skip-index` er undtaget fra kontrollen af indekstitlen, men ikke
fra kontrollen af linktitlen.

Afsluttende komma er tilladt i `<title>`, uanset om der er en undertitel.
Når titlen slutter med komma, skal de effektive `toctitle` og `linktitle`
angives uden komma gennem særskilte titelfelter. Kontrollen gælder også
fallbacks fra `title` og `firstline`, inklusive værk- og sektionshoveder.
Andre titelfelter (`<indextitle>`, `<toctitle>`, `<breadcrumbtitle>`,
`<linktitle>`, `<subtitle>` og `<suptitle>`) må aldrig slutte med komma.
Kommaforbuddet kan ikke undtages med `ignore-tests`.

Titelfelter er redaktionelle metadata og skrives normalt uden afsluttende
punktum, kolon eller semikolon. Fjern derfor disse tegn til sidst i `<title>`,
`<indextitle>`, `<toctitle>` og `<breadcrumbtitle>`, også når tegnet står i den
trykte overskrift. Et nødvendigt tegn, eksempelvis punktummet i en afsluttende
forkortelse, bevares med den lokale undtagelse
`ignore-tests="title-trailing-punctuation"` på det relevante `<text>`-element
eller, for et felt i `<workhead>`, på `<kalliopework>`. En afsluttende ellipse
med mindst tre punktummer, herunder formen `. . .`, er tilladt uden undtagelse.
Undtagelsen på `<kalliopework>` gælder kun værkhovedet. Reglen gælder ikke
`<linktitle>`, `<subtitle>`, `<suptitle>` eller den diplomatiske transskription i
tekstlegemet, hvor kildens tegnsætning bevares.

### Keywords

```xml
<keywords>romantikken,heine</keywords>
```

Hvert id kan vaere:

- et keyword i `content/keywords/*.xml`
- en digter/person i `fdirs/<id>/info.xml`
- et frit subject-id, hvis ingen af de to findes

Brug det kanoniske keyword-id fra `content/keyword-taxonomy.json` i nye
registreringer. Ældre aliaser omskrives af buildet, men skal ikke kopieres til
ny XML. Se `docs/keyword-system.md` for afgrænsning, kategorier og redaktionel
kontrol.

Hvis en tekst allerede linker til en digter via et digtlink i noter, maa samme digter ikke
ogsaa sta som keyword. Buildet fejler med `Overfloedig keyword-reference`.

### Text source

En tekstkilde kan bruge default-kilden fra `<workhead>`:

```xml
<source pages="11-12"/>
```

```xml
<source href="https://archive.org/details/..." pages="11-12"/>
```

Eller en navngivet kilde:

```xml
<source in="bd2" pages="55-56"/>
```

Attributter:

- `in`: kilde-id fra `<workhead><source id="...">`. Uden `in` bruges `default`.
- `issue`: trykt nummer i et tidsskrift eller en avis. Angiv nummeret på
  tekstens strukturerede eller nedarvede kilde og den fulde udgivelsesdato
  i `<dates><published>`. Ved flere numre, fx `issue="71 72 73"`, skal der
  stå én `<published>` pr. nummer i samme rækkefølge. Kildevisningen parrer
  hvert nummer med dag og måned og viser årstallet én gang for samme årgang.
- `pages`: trykte sidetal.
- `href`: valgfri URL til teksten eller den digitale udgave. Tilsidesætter evt. `href` på den arvede værkkilde.
- `facsimile`: override af faksimile.
- `facsimile-pages`: konkret faksimileside eller interval.

Eksempel (text kilde med arv og override):

```xml
<source href="https://kb.dk/some-stable-record">...</source>
<source in="bd2" href="https://kb.dk/manual-override">...</source>
```

Regler:

- Når den valgte værkkilde har både `facsimile` og `facsimile-pages-num`, skal
  hver tekst angive `source/@pages` eller, for unummererede sider,
  `source/@facsimile-pages`. Det gælder også prosa og tekster i sektioner.
  Facsimileintervaller er enbaserede, lukkede og ikke-faldende og må ikke
  overskride kildens sideantal. Korpustesten håndhæver kravet.
- `pages` skal være én fuld sidebetegnelse eller et lukket, ikke-faldende
  interval. Skriv eksempelvis `102-108`, aldrig den bibliografiske forkortelse
  `102-08`; åbne intervaller som `106-` er ugyldige.
- `<workhead><source href="...">` sættes på værkniveau og kan arves af tekster uden egen kilde-href.
- Et tekstniveau `<source href="...">` erstatter URL'en fra den arvede værk-kilde.
- `href`: valgfri URL til den digitale kilde for teksten/udgaven.

`href` arves fra den valgte værkkilde, når teksten ikke selv angiver sin egen `href`.
Hvis teksten angiver en `href`, tilsidesætter den arvet `href`.

Eksterne links fra en kilde skal ligge i `source/@href`. Et `<source>` må ikke
indeholde eksterne `<a href="...">`; interne Kalliope-links som `<a poet="...">` er
fortsat tilladt.

Hvis `facsimile-pages` mangler, men `pages` og `facsimile-pages-offset` findes,
beregnes faksimilesiderne automatisk.

Indhold i tekstens `<source>` override'r kildeteksten:

```xml
<source pages="7">En anden kildeangivelse</source>
```

### Text dates

Korpustesten kræver datometadata for entydige, fulde datoer i tekstens `title`,
`subtitle` og `suptitle` samt afsluttende dateringslinjer i `body`. Den genkender
månedsnavne og almindelige forkortelser på dansk, svensk, norsk, engelsk, tysk
og fransk, historiske dagendelser som `5te` og `1ste` samt ISO-datoer.
Delvise datoer, usikre datoer og datoer i noter eller bibliografiske kilder
udløser ikke kontrollen. Almindelige datoomtaler inde i brødteksten samt
dateringer fulgt af en signatur kræver fortsat manuel kontrol.
Testen kontrollerer datoens tilstedeværelse; dens type skal vurderes ud fra
kildens sammenhæng. Den trykte ordlyd bevares.

Registrér alle sikre datoer i én `dates`-beholder. En type kan gentages, fx
`<event>1800-01-01</event><event>1880-02-02</event>` for fødsel og død.
Alle gentagelser indgår i datorelationerne og korpusdatasættets `events`.
Buildets interne metadata bevarer de hidtidige første-dato-felter; yderligere
datoer gemmes i `additional` som objekter med `type` og `date`.
Datoer placeret direkte i `head` uden en `dates`-beholder bruges ikke af buildet.


```xml
<dates>
  <written>1871-03-12</written>
  <performed>1871-04</performed>
  <event>1871</event>
</dates>
```

Understottede felter:

- `<published>`
- `<written>`
- `<performed>`
- `<event>`

`written`, `performed` og `event` samles i `caches/collected.dates.json` og bruges til
`andre tekster knyttet til samme dato`.

For tekst-hoveder (`<text><head><dates>`) skal disse felter som minimum være fulde datoer:
`YYYY-MM-DD` på formen år-måned-dag.
Datohjaelperne kender også negative år og enkelte `ca.`-udtryk i andre sammenhænge.

## Body og tekstblokke

`<body>` indeholder en eller flere blokke:

- `<poetry>`: poesi. Linjer nummereres automatisk.
- `<prose>`: prosa. Renderes som prosalinjer/afsnit.
- `<epigraph>`: litterært motto eller epigraf.

### Prosaafsnit

Indlagte afsnitsoverskrifter i prosa, fx `IV.`, skal altid have en blank linje
før og efter overskriften, så den står tydeligt adskilt fra brødteksten.

Facsimilet bestemmer prosaens afsnitsgrænser, førstelinjeindryk og afstand
mellem afsnit. Skriv hvert sammenhængende afsnit på én XML-linje i `<prose>`;
repræsentér trykte førstelinjeindryk med indledende mellemrum. Kontrollér
indrykket for hvert afsnit, også første afsnit efter en overskrift, som kan
stå uden indryk.

Indsæt kun en blanklinje mellem afsnit, når facsimilet viser ekstra lodret
afstand. Et nyt afsnit eller et førstelinjeindryk er ikke i sig selv grund til
en blanklinje. Indryk må ikke erstattes med blanklinjer. Saml trykkets fysiske
linjeombrydninger inden for afsnittet, og lad ikke et sideskift skabe et nyt
afsnit eller ekstra afstand; bevar `<pb>` på det præcise tekststed.
OCR'ens linjeskift, blokopdeling og mellemrum er ikke facit.

### Blokattributter

- `max-width="..."`: valgfri maksimal bredde for især `<epigraph>`.
- `lang="la"` på `<poetry>`, `<prose>` eller `<epigraph>`: sprog for hele blokken,
  angivet med en ISO 639-1-kode. Markér kun hele blokken, når brødteksten har
  samme sprog. I blandede blokke bruges `<span lang="...">` på de fremmedsprogede
  tekststykker. En note på et andet sprog end blokken kan tilsvarende have
  en `<span lang="...">` omkring sin tekst.

`<epigraph>` renderes med mindre skrift, naturlig bredde og placeres mod højre.
Brug kun `max-width`, når et langt motto skal begrænses yderligere.

Et `<epigraph>` markeres efter sin funktion som motto og må stå før, mellem
eller efter tekstens øvrige blokke, også foran en intern scene eller sang.
Et citat er ikke i sig selv et motto. Indlejrede digte og verscitater bruger
`<poetry>`, mens prosacitater kan markeres med `<blockquote>` i `<prose>`.
`<blockquote>` indrykkes som standard fire tegn (`4ch`), vises med 90 %
skriftstørrelse og får en kvart linjes luft før og efter (`0.25lh`).
Attributterne `left` og `right` kan angive andre vandrette indryk.
Skift mellem `<prose>` og `<poetry>`
inden for samme `<body>`, når prosaen indeholder vers.

Eksempel:

```xml
<body>
  <poetry>
<nonum><right>Til N. N.</right></nonum>
Foerste verslinje
Anden verslinje

----

Tredje verslinje
  </poetry>
  <epigraph max-width="70%">
Et motto
  </epigraph>
</body>
```

I `<poetry>` laves linjenummerering automatisk. Hver femte linje faar visningsnummer,
medmindre teksten bruger egne `<num>` eller `<margin>`.

Verslinjernes indrykning skal være relativ til tekstens venstrekant. Hvis alle
egentlige verslinjer i en tekst har den samme positive grundindrykning, skal den
fælles indrykning trækkes fra alle linjerne. Et mønster på eksempelvis `2, 4, 2`
skrives derfor som `0, 2, 0`. Sideskift, noter, talerangivelser og andre
ikke-verslinjer indgår ikke i denne vurdering.

### Sideskift i kilden

Et fysisk sideskift inde i en tekstkrop markeres ved begyndelsen af den nye
kildeside:

```xml
Sidste verslinje på den trykte side
<pb n="12" facs="019.jpg"/>Første verslinje på den næste trykte side
```

Attributterne har forskellig betydning:

- `n`: den nye trykte sides nummer eller trykte sidebetegnelse. Attributten kan
  udelades, når siden ikke har en trykt betegnelse, eller den ikke kan læses
  sikkert. Beskriv en usikker trykt betegnelse i en kildebaseret note frem for
  at indsætte det forventede tal som en sikker læsning.
- `facs`: det obligatoriske filnavn på facsimilebilledet for den nye side, fx
  `019.jpg`. Angiv kun filnavnet, ikke en sti. Kalliopes genererede
  facsimilefiler er nulbaserede, så PDF-side 20 hedder `019.jpg`.

Et sideskift i en titel- eller undertitelfodnote markeres også med `<pb>`
inde i fodnoten. Fodnotens sideskift er uafhængigt af brødtekstens.

`<pb>` placeres præcis før det første transskriberede tegn eller inline-element
på den nye side. Hvis en sætning, en verslinje eller et ord fortsætter over
sideskiftet, står markøren inline på det nøjagtige sted:

```xml
En verslinje som fort<pb n="12" facs="019.jpg"/>sætter
```

En indrykning på den nye sides første linje placeres tilsvarende efter
markøren: `<pb n="12" facs="019.jpg"/>    Indrykket linje`. Mellemrummene må
ikke stå foran `<pb>`, da de i så fald hører til den foregående kildeside.

En `<pb>` må ikke stå på en selvstændig XML-linje i `<poetry>`, fordi den så kan
forveksles med en vers- eller strofegrænse. Ved sideskift mellem verslinjer eller
strofer sættes markøren derfor umiddelbart foran den første tekst på den nye
side. Markøren opretter ikke en verslinje, en blanklinje, en strofe eller et
prosaafsnit og renderes ikke visuelt.

Hvis både hovedteksten og en fodnote fortsætter på næste fysiske side,
registreres sideskiftet i begge tekststrømme, også inde i et ord i fodnoten.
Markørerne har samme `n` og `facs`. Sidetalsintervallet tæller den fysiske
sideovergang én gang; hver notes og hovedtekstens rækkefølge kontrolleres
særskilt. En markør må ikke gentages inden for samme tekststrøm.

Der indsættes ikke `<pb>` ved begyndelsen eller slutningen af en `<text>` alene
for at gentage tekstens `<source pages="...">`. Derfor kan et værk med
`<pagebreaks/>` lovligt indeholde nul `<pb>`-elementer. I værker med
`<pagebreaks/>` er `facs` redaktionelt obligatorisk på hvert `<pb>`. Schemaet
tillader fortsat ældre `<pb>` uden `facs` af hensyn til bagudkompatibilitet.

Inden for hver tekstpost må de arabiske værdier i `pb/@n` ikke falde. De kan
begynde forfra ved en ny tekstpost, når kilden har selvstændig paginering. De
numeriske facsimilefilnavne i `pb/@facs` må ikke falde inden for den samme
facsimilekilde. I ældre værkfiler med flere kilder begynder en ny rækkefølge,
når tekstens `source/@in` skifter. Uden `source/@in` gælder én rækkefølge for
hele værket. Spring er gyldige, fordi sideskift mellem to tekstposter ikke får
en markør. Romertalsværdier i `n` indgår ikke i den maskinelle
rækkefølgekontrol. Sideskift inde i hver note kontrolleres i deres egen
rækkefølge, fordi en slutnote kan være trykt senere end det vers, dens
notemarkør er knyttet til.

Ved dokumenteret fejltrykt arabisk sidetal bevares det faktisk trykte tal i
`n`. Angiv det tilsigtede tal særskilt med `corrected-n`, fx
`<pb n="101" corrected-n="201" facs="253.jpg"/>`. Rettelsen skal være
kontrolleret mod facsimilet og forklaret i værkets eller tekstens noter.
`corrected-n` skal være et andet positivt arabisk heltal; det kræver både et
arabisk `n` og et numerisk facsimilefilnavn. Rækkefølgekontrollen bruger det
tilsigtede tal, mens det trykte tal bevares uændret. `source/@pages` kan da
angive det tilsigtede bibliografiske interval; noten forklarer afvigelsen.
Hvis fejltallet står på tekstens første side, bruges i stedet
`<source pages="610-613" first-n="630" facsimile-pages="663-666"/>`.
`first-n` bevarer det faktisk trykte arabiske tal; intervallet er det
tilsigtede. Der indsættes fortsat ikke et kunstigt `<pb>` ved tekststart.
Sideinventaret bevarer både `printed_page` og, ved rettelse, `corrected_page`.

Når pagineringen springer tal over eller på anden måde ikke svarer til de
fysiske sider, bruges `<pagebreaks count-by="facsimile"/>`. Hver tekst skal
da have et positivt numerisk `source/@facsimile-pages`-interval. Kontrollen
kræver præcis alle fysiske overgange i intervallet, med de korrekte nulbaserede
filnumre; et tilsvarende antal forkerte sider accepteres ikke. Hovedtekst og
parallelle noter må markere samme overgang. Denne kontrol kan ikke slås fra
med `ignore-tests="pagebreak-count"`. Uden `count-by` gælder den hidtidige
optælling efter det trykte sideinterval.

Hvis et lovligt sideinterval undtagelsesvis ikke kan omsættes til
`slutside - startside` interne markører, kan den konkrete tekst bruge
`ignore-tests="pagebreak-count"`. Undtagelsen må ikke bruges til forkortede,
åbne eller faldende `pages`-værdier og springer ikke kravene til `facs`,
placering eller rækkefølge over. Sæt kun undtagelsen på `<kalliopework>`, hvis
den dokumenterede pagineringsafvigelse gælder hele værket.

Når en tekst står på unummererede sider uden `source/@pages`, kontrolleres
antallet af interne sideskift i stedet mod `source/@facsimile-pages`, hvis det
angiver et almindeligt numerisk interval.


Ved hele paralleltekster på skiftende sider kan `<pagebreaks order="text"/>`
erklære rækkefølge pr. tekstpost. Hver tekst skal da angive
`source/@facsimile-sequence`, fx `44 46 48`: en strengt stigende,
mellemrumsepareret liste af positive enbaserede fysiske facsimilesider.
Listen angiver hovedtekstens sider, inklusive startsiden; `<pb>` skal svare
præcis til listens øvrige sider. `facsimile-pages="44-48"` angiver fortsat
hele det dækkende interval, inklusive noter. Noternes sideskift valideres
særskilt og ændrer ikke hovedtekstens aktive side. Modsprogets sider kræver
ingen kunstige markører. Uden `order="text"` gælder den eksisterende model.

Særlige linjeformer:

- En blank linje bevares.
- En linje med kun tal eller romertal bliver `<versenum>`.
- En linje med `---` bliver automatisk en centreret streg (`<hr width="3"/>`).
  Skriv den som en selvstændig linje uden tags; formen
  `<nonum><center>---</center></nonum>` er ulovlig og afvises af korpustesten.
- En linje med `----` bliver `<hr width="4"/>`.
- En linje med `====` bliver `<hr width="4" class="double"/>`.
- Skriv ikke `<hr/>` direkte i værkfilen; brug en skillelinje på sin egen linje.
- Indledende mellemrum bliver til non-breaking spaces.
- Linjer med kun `***`, `___` eller lignende pakkes i `<nonum>`.

### Enkeltstående dobbelt blanklinje i poesi

Korpustesten afviser en `<poetry>`-blok med mindst fire adskillelser på én
blanklinje og præcis én adskillelse på to blanklinjer, når passagen efter den
dobbelte afstand har mere end én linje. Reglen hedder
`isolated-double-poetry-gap` og fejler `make test`.

En enkeltstående linje efter den dobbelte afstand er tilladt, hvis den følges
af en blanklinje eller blokslutningen. Det gælder også overskrifter som
»Moral«, talerangivelser, afsnitsnumre, ornamenter og afsluttende krediteringer.
En overskrift direkte efterfulgt af vers uden en mellemliggende blanklinje
fritager derimod ikke afstanden.

Hver poesiblok vurderes for sig. Linjer med kun mellemrum eller tabulatorer
regnes som blanke; afstand ved blokgrænser samt blanklinjer i noter,
fodnoter og XML-kommentarer tælles ikke med. Linjer tælles i kilde-XML'en,
inklusive inline-markup. Der gættes ikke på strofegrænser eller strofelængde.

Reglen håndhæver kun det beskrevne mønster: flere dobbelte adskillelser
udløser den ikke, og en afstand på tre eller flere blanklinjer tæller hverken
som en enkelt eller dobbelt adskillelse. En anden større afstand i samme blok
fritager ikke den enkeltstående dobbelte afstand.

## Sections

Sektioner grupperer tekster og kan nestes. Hver sektion skal have et
`<head>` efterfulgt af ét `<content>`, som omslutter teksterne og eventuelle
undersektioner. RELAX NG-valideringen håndhæver strukturen:

```xml
<section id="hansenfj2026081501" author="hansenfj" level="2">
  <head>
    <title>Foerste del</title>
  </head>
  <content>
    <text id="...">...</text>
  </content>
</section>
```

Attributter paa `<section>`:

- `id`: gor sektionen linkbar og giver den egen tekstside med intern TOC.
  Nye id'er følger samme format og validering som tekst-id'er.
- `author`: valgfrit forfatter-id, som arves af alle tekster og undersektioner.
  Et `author` direkte paa en indlejret `<section>` eller `<text>` overskriver den
  arvede forfatter i den paagaeldende gren.
- `level`: overskriftsniveau i indholdsfortegnelsen.
- `variant`: variant-id, ligesom paa `<text>`.
- `aliases`: gamle id'er, ligesom paa `<text>`.

`<section><head>` bruger især `<title>`, `<toctitle>` og `<linktitle>`.

Sektionens `<content>` kan indeholde `<text>`, `<prose>` og nye `<section>`.

## Prose som tekstpost

Der findes to forskellige ting med navnet `<prose>`:

1. Som tekstpost direkte i `<workbody>` eller `<section><content>`, med `<head>` og `<body>`.
2. Som tekstblok inde i `<body>`.

Som tekstpost ligner den `<text>`:

```xml
<prose id="...">
  <head>
    <title>Prosatekst</title>
  </head>
  <body>
    <prose>
Selve prosateksten.
    </prose>
  </body>
</prose>
```

## Subworks

```xml
<subwork ref="1856-2"/>
```

`ref` skal pege på et værk-id hos samme digter. Værkfilen skal ligge i
digterens mappe, hvor den registreres automatisk uden en liste i `info.xml`.

Værkhierarkiet har højst tre niveauer, eksempelvis samlet udgivelse →
afdeling → bind. Brug kun værkniveauer til bibliografisk dokumenterede
udgivelsesdele; interne digtgrupper, kapitler og lignende opdeles med
`<section>`. Et fjerde værkniveau er ikke tilladt.

Korpustesten sammenholder relationer angivet med `parent` og henvisninger
med `<subwork ref="…"/>`. Den afviser ukendte værker, cykler (herunder
selvreferencer), flere forskellige forældre og kæder med mere end tre
værkniveauer. En gentaget angivelse af samme relation med både `parent` og
`<subwork>` er tilladt.

## Noter

Noter paa vaerk- og tekstniveau:

```xml
<notes>
  <note type="credits">Indtastet af ...</note>
  <note unknown-original-by="heine"/>
</notes>
```

Paa vaerk- og tekstniveau skal `<note>` altid ligge i en `<notes>`-wrapper.
En direkte `<note>` under `<workhead>` eller `<head>` er ugyldig. Noter og
fodnoter i selve brødteksten kan fortsat staa direkte i tekstblokkene.

Når en trykt fodnote har en anden, kendt ophavsmand end tekstens forfatter,
angives person-id på fodnoten, fx `<footnote author="borchsenius">…</footnote>`.
Mærkaten viser efternavnet og har hjælpeteksten »Note af Otto Borchsenius«.
`author` og `editorial="true"` udelukker hinanden.

Henvis til tekster i Kalliope med `<xref poem="…"/>`, også når de står i
et andet bind af samme årgang. Bevar trykte sidetal som almindelig tekst.
Undlad links i `<note>` og `<footnote>` til tekstens eller værkets egne
faksimiler. Det gælder alle bind i værkets `<workhead>`, også når noten
ikke har et tekstlink. Det omfatter PDF'er med og uden sideanker, samme
bind hos Google Bøger uanset domæne og side samt Kalliopes egne sidebilleder.

Når en note eller fodnote linker til en anden tekst med `<a poem="…">` eller
`<xref poem="…"/>`, skal den ikke også linke til den teksts digitale kilde.
Bevar sidetal og versnumre. Et link til samme PDF med et andet sideanker
eller til en anden side i samme bind hos Google Bøger gentager kilden.
Et kildeikon til en anden udgave eller et selvstændigt belæg kan godt stå
i samme note.

Attributter paa `<note>`:

- `type`: bruges fx til `credits` og `source`.
- `editorial="true"`: markerer en redaktionel note fra Kalliope og viser mærkatet
  »Kalliope«. Kan også bruges på `<footnote>` og kombineres med `type`.
  Udelad attributten på forfatterens egne noter og ved ukendt ophav.
  Ved blandede noter udskilles selvstændige Kalliope-tilføjelser som egne,
  mærkede noter. Et tilføjet link alene ændrer ikke en trykt notes ophav.
  Brug ikke indledende asterisker til at skelne forfatternoter fra Kalliopes
  noter; markeringen og den almindelige notenummerering varetager dette.
  Bevar særskilte ophavsoplysninger, hvis den trykte udgivers noter skal
  skelnes fra digterens. Stjerner med andre funktioner berøres ikke.
  Se `docs/editorial-notes-audit.md` for korpusgennemgangen og dens undtagelser.
- `lang`: sprog for noten; default er `da`.
- `unknown-original-by`: digter-id. Giver noten typen `unknown-original` og bruges som oversaettelsesreference.

Brug `<note unknown-original-by="..."/>`, når originalens ophavsmand er kendt,
men forlægget ikke er identificeret. Noten skal være tom. Skriv eventuelle
præciseringer i en særskilt note. Brug `<note type="translation-source">` til
et identificeret forlæg uden for Kalliope og `<xref type="translation" poem="..."/>`
i en almindelig note, når originalteksten findes i Kalliope.

Kildeproveniens skal angives med `<source>`. Brug ikke en `<note>` med
formuleringen »Teksten følger ...« som erstatning for en struktureret kilde.

Kildens egentlige tabeller i `<note>` og `<footnote>` skrives som semantiske
HTML-tabeller: `<table>`, valgfrit `<thead>`, obligatorisk `<tbody>`, og en
eller flere `<tr>` med `<th>` eller `<td>`. Celler kan have positivt
`colspan` og `rowspan`; `<th>` kan have `scope="row"` eller `scope="col"`.
Brug kun overskriftsceller, når kilden har en tilsvarende funktion. Bevar
række- og kolonneindholdet, også når en fælles celle spænder over flere
kolonner. Tilføj ikke separatorord eller tegnsætning. Bøjningsskemaer er
ikke vers og må ikke gengives med `<poetry>` eller `<two-columns>`.
En tabel fortsat på en ny fysisk side kan have `<pb>` i den relevante celle;
hele tabellens rækker og celler bevares.

Eksempel på et bøjningsskema i en kildenote:

```xml
<footnote>Tajr deklineres saaledes i Plurali:
<table><tbody>
<tr><th scope="row">Nom.</th><td>Tajr</td><td>teâr</td><td>tej.</td></tr>
<tr><th scope="row">Gen.</th><td>Tajrra</td><td>tajrra</td><td>tajrra</td></tr>
<tr><th scope="row">Dat.</th><td colspan="3">Tajm eller Tajmun.</td></tr>
<tr><th scope="row">Acc.</th><td>Tajr</td><td>teâr</td><td>tej.</td></tr>
</tbody></table></footnote>
```

Noter i selve teksten kan skrives som `<note>` eller `<footnote>` i tekstblokkene:

```xml
Linje med note<note>Tekstkritisk note.</note>
Prosatekst<footnote>Fodnote.</footnote>
```

I `<poetry>` skal noten stå på samme linje som det ord, vers eller den
overskrift, den henviser til. En note må ikke stå alene på en linje, heller
ikke når den er trykt nederst på en side i kilden: det giver en løsrevet
notemarkør. Renderingen placerer selv noteteksten under digtet.

Verscitater i noter og fodnoter markeres med `<poetry>` med én verslinje pr.
XML-linje og blanke linjer mellem strofer, ligesom i hovedteksten. Brug ikke
`<br/>` til disse linjeskift. Linjeskift lige efter åbningstagget og lige før
sluttagget er formatering og giver ikke ekstra luft ved visningen.
Visningen indrykker hele verscitatet i forhold til
noteteksten og tilføjer lidt luft over citatet. Mellemrum angiver yderligere
indrykning af enkelte verslinjer; `<center>`, `<right>`
og `<nonum>` kan markere centrering og oplysninger uden for versene.
`<column>` og `<two-columns>` må ikke bruges i noter: trykkets kolonneopsætning
overføres ikke til XML. Almindelig notetekst behøver ingen blokmarkering.
Brug aldrig `<prose>` i en fodnote, heller ikke i titel- eller undertitelfodnoter;
korpustesten kontrollerer alle fodnoter i værkfilen.
`<poetry>` må stå direkte i `<body>`, `<note>` eller `<footnote>`;
`<prose>` og `<epigraph>` skal være direkte børn af `<body>`.

Analyseværktøjerne bevarer ældre sidemarkører, der kun står i en note, som
sideovergange for den omgivende tekst. Når samme facsimileside har sin egen
markør i hovedteksten, følger hovedtekst og note hver deres markør.

Links i noter og fodnoter indgaar i referenceopsamlingen.

## Billeder

`<pictures>` kan staa i `<workhead>` og i tekstens `<head>`.

Lokalt billede:

```xml
<picture src="1856-p1.jpg" type="titlepage" primary="true"><transcription>Lyngblomster / af / Erica. // Kjøbenhavn. / Boghandler G. E. C. Gad. / Thieles Bogtrykkeri. / 1856.</transcription></picture>
```

Fælles artwork:

```xml
<picture artwork="eckersberg/thorvaldsen-1814" />
```

Portraet:

```xml
<picture portrait="hugo/p3" />
```

Attributter:

- `src`: lokalt billede. Relative paths slaas op under `/images/<digter>`.
- `href`: eksplicit link til billedets kildeside. Vises som et linkikon ved billedteksten
  og har forrang for et link dannet af museumsmetadata.
- `artwork`: reference til et billede i `content/artwork.xml` eller `fdirs/<kunstner>/artwork.xml`.
- `portrait`: reference til et portraet i `fdirs/<digter>/portraits.xml`.
- `primary="true"`: markerer primaert billede.
- `year`: aar for billedet.
- `museum`, `objid`, `invnr`: bruges til museumslinks.
- `clip-path`: bruges til visuel beskæring.
- `type`: fri type, fx `titlepage`, `frontpage`, `illustration`, `score`.
  Brug `score` til nodegengivelser; `illustration` er til kunstneriske illustrationer.
- `lang`: sprog for lokal billedtekst; default er `da`.

Nye kunstneriske billeder kræver metadatagennemgang og XML-markeringen
`metadata checked` efter `docs/style-guide.md`. Titelbladsscanninger og
nodegengivelser er undtaget.

Hvert billede med `type="titlepage"` i et værk skal have præcis én ikke-tom
`<transcription>` med den trykte ordlyd. Brug `/` mellem trykte linjer og `//`
mellem større afsnit. Bevar stavning, store og små bogstaver samt tegnsætning.
Hold transskriptionen på én XML-linje uden tabulatorer, linjeskift eller
indledende og afsluttende whitespace.
Skriv kun ordlyden i feltet, ikke en indledning som »Titelbladet lyder«.
En billedtekst er valgfri og bruges kun til oplysninger, som transskriptionen
ikke allerede giver. Korpustesten håndhæver feltets tilstedeværelse; korrekt
ordlyd skal kontrolleres mod billedet.

Redaktionelle billedtekster må kun give dokumenterede fakta. Undlad
beskrivelser og fortolkninger af billedet, også i `description`. Ved en
forside uden yderligere fakta er `<picture type="frontpage" src="x.jpg"/>`
tilstrækkeligt for selve visningen. Bevar kilde- og metadatakommentarer.

For lokale billeder kan billedteksten enten vaere direkte indhold:

```xml
<picture src="x.jpg">Billedtekst.</picture>
```

Eller splittes op:

```xml
<picture src="x.jpg">
  <description>Billedtekst.</description>
  <!-- Ekstra intern note til redaktøren. -->
</picture>
```

Hvis billedteksten skal opdeles, bruges `description`; der er ikke brug for `<picture-note>`
til interne redaktionelle kommentarer.

## Links og inline-tags

`<subtitle>` må aldrig indeholde `<a>` eller `<xref>`, heller ikke i indlejret
markup. Bevar undertitlens ordlyd og placér henvisningen i en særskilt note i
`<head>` eller `<workhead>`. Korpustesten håndhæver forbuddet.

Inline XML bliver renderet client-side af `components/textcontent.js`.

Layout- og typografitags skal have indhold. Tomme `<center>`, `<right>`,
`<nonum>`, `<wrap>`, `<blockquote>` og tilsvarende formateringstags afvises af
korpustesten `empty-layout-tags`. Whitespace, kommentarer, tomme indlejrede
tags og usynlige `<pb/>`- eller `<br/>`-markører tæller ikke som indhold.
Brug blanklinjer til afstand. Tags med synlige billeder eller ornamenter er
ikke tomme; selvstændige markører som `<pb/>`, `<br/>` og `<asterism/>` er tilladt.

Almindelige inline-tags:

- `<i>`, `<b>`, `<u>`, `<sup>`, `<sub>`, `<strike>`
- Trykte forkortelsesstreger skrives med U+0305 COMBINING OVERLINE efter
  det omfattede bogstav, fx `ha̅ns` (`ha\u0305ns` i JavaScript). Bogstaverne
  bevares uden at opløse forkortelsen. Brug samme Unicode-tegn i titler,
  førstelinjer og brødtekst; egentlige makroner bevares som makroner.
- `<span lang="sv">`: markerer et inline-tekststykke på et andet sprog uden
  at ændre typografien. Brug ISO 639-1-sprogkoder som `sv`, `de` og `fr`.
- `<span id="don-quixote">I den samme Uge</span>`: giver en passage et stabilt
  anker til links som `/da/text/tekst-id#don-quixote`. Brug et unikt id på
  tekstens side og bevar passageordlyden.
- `<s>` og `<small>`: lille skrift. Gennemstregning angives med `<strike>`.
- `<w>`: spatieret tekst; renderes aktuelt som kursiv.
- `<sc>`: small caps.
- `<year>`: semantisk aar, renderes som indholdet.
- `<br/>`
- `<pb n="..." facs="..."/>`: fysisk sideskift i kilden; renderes ikke
  visuelt. Se de fulde regler ovenfor.
- `<colored color="...">`
- `<metrik>`: metriske tegn, hvor `u`, `_`, `-` omsaettes til metrikglyphs.
- `<asterism/>`
- `<center>`, `<right>`, `<block-center>`
- `<blockquote left="50%" right="0">`
- `<two-columns>` med `<column>`
- `<img src="..." width="..." alt="..."/>`

### Trestjernede ornamenter

Brug kun `<asterism/>` for ⁂. For tre spredte stjerner angiver
`variant="raised"`, `variant="lowered"` eller `variant="flat"`, om den
midterste står højere, lavere eller på linje med de to andre. Markøren
centreres automatisk og tæller ikke som vers. Udelad `center` og `nonum`.

```xml
Her slutter det foregående afsnit.

<asterism variant="lowered"/>

Her begynder det næste afsnit.
```

Sæt præcis én tom linje på hver side, også ved afsnitsgrænser og sideskift.
Et eventuelt `<pb/>` kan stå umiddelbart foran markøren på samme linje.
Flere ornamenter på samme trykte linje skrives f.eks.
`<asterism/> <asterism/>` med luft omkring hele gruppen.
Kun en tungtvejende typografisk grund i trykket kan begrunde afvigende
afstand. Skriv da en kommentar på den tilstødende linje i formen
`<!-- asterism-spacing: konkret typografisk grund https://eksempel.dk/side.jpg -->`.
Kontrollér begrundelsen mod siden ved review.

## Eksterne kildehenvisninger

Vis eksterne kildehenvisninger med Kalliopes krøllede kildeikon `↬`, aldrig
som tekstlinks. Brug `source/@href` til tekstens kilde; i en selvstændig
historisk eller tekstkritisk note står citationen som tekst efterfulgt af
`<a href="https://example.org/digitalisering">↬</a>`. Interne tekstlinks er tilladt.
Link aldrig direkte til digte på eksterne hjemmesider, heller ikke med et ikon.
Indsæt digtet på Kalliope og link internt, eller giv en bibliografisk henvisning
til en trykt kilde. Et link til digitaliseringen af den trykte kilde må vises
med kildeikonet. Dette gælder også originaltekster til oversættelser.

Links:

I værkfiler må links kun bruges i `<note>` og `<footnote>`, ikke direkte i
digte, prosa eller citatblokke under `<body>`. Bevar omtalen som almindelig
tekst i brødteksten, og læg en eventuel redaktionel henvisning i en `<note>`.
Brug `<footnote>` til fodnoter, der stammer fra kilden, samt til de særskilt
typemærkede rettelser fra trykte rettelsesark. Linkmetadata som
`<source href="...">` er ikke inline-links og er fortsat tilladt.

```xml
<note>Se <a poet="heine">Heine</a>.</note>
<note>Se <a person="steffens">Steffens</a>.</note>
<note>Se <a poem="schiller2018011501">Die Goetter Griechenlands</a>.</note>
<note>Se <a text="...">teksten</a>.</note>
<note>Se <a keyword="romantikken">romantikken</a>.</note>
<note>Se <a dict="...">ordbogsopslaget</a>.</note>
<note>Se <a work="goethe/1819">West-oestlicher Divan</a>.</note>
<note>Se den trykte kilde <a href="https://example.org/digitalisering">↬</a>.</note>
<note>Se <a bible="bibeljohn03,16">Joh 3,16</a>.</note>
```

`<xref ...>` er en genvej, der i buildet omskrives til `<a ...>`. I værkfiler
skal den ligesom `<a>` placeres i en note eller fodnote:

```xml
<note editorial="true">Se Schillers <xref poem="schiller2018011501"/>.</note>
<note>Gendigtning af Heines <xref type="translation" poem="heine..."/>.</note>
<note>Se <xref keyword="romantikken"/>.</note>
<note>Se <xref dict="..."/>.</note>
<note>Se <xref bible="bibeljohn03,16"/>.</note>
```

I Kalliopes egne noter og fodnoter (`editorial="true"`) står værktitler i
kursiv og digttitler i »…« uden kursiv. Brug `<xref poem="…"/>` til digte.
Det indsætter selv titlen og anførselstegnene. I Kalliope-noter
(`<note editorial="true">` og `<footnote editorial="true">`) skrives digterens
navn som almindelig tekst ved henvisningen. Navnet kan undlades, når det
digt, der henvises til, er anonymt eller har samme digter som kildeteksten.
Kildens egne noter bevarer deres ordlyd. Ét navn kan dække flere digte af
samme digter i en opremsning.

Brug normalt for- og efternavn i nye redaktionelle henvisninger.
Står der `<name note-form="lastname">` i digterens `info.xml`, bruges normalt
kun efternavnet, fx »Goethes«, »Shakespeares« og »Oehlenschlägers«.

Hvis en anden titelform er nødvendig, skal en XML-kommentar umiddelbart
før `<a poem="…">` begrunde undtagelsen. Typografien gælder stadig.

```xml
<note editorial="true">Se Horats’ <xref poem="horats2026010401" verses="351"/>.</note>
<footnote editorial="true">Se <a work="liebenberg/1894"><i>Nogle Optegnelser om mit Levned</i></a> (1894).</footnote>
<note editorial="true">Se Schillers <!-- xref: Titlen citeres med førsteudgavens stavemåde. --><a poem="id">»Titel«</a>.</note>
```

**Vershenvisninger.** På både `xref` og `a` indeholder `poem` kun tekstens id.
Brug aldrig `poem="id,15-16"`. Angiv positive linjenumre som `15`, `15-16`
eller `15ff` (fra vers 15 og frem).

- I Kalliope-noter tilføjer `verses="15-16"` automatisk `, vers 15–16`
  efter linket og markerer de samme linjer i målteksten. Skriv selv
  sætningens tegnsætning. Undgå at gentage versnumrene.
- Ved afvigende nummerering bruges `verses` til trykkets tal og
  `target-verses` til Kalliopes linjenumre. Udelad `target-verses`, når tallene er ens.
- `target-verses` alene markerer linjerne uden at tilføje tekst. Brug denne
  form i kildenoter, biografier og når versangivelsen allerede indgår i ordlyden.

```xml
<note editorial="true">Citat fra Goethes <i>Faust II</i>, <xref poem="goethe20000828104" verses="11582" target-verses="629"/>.</note>
<note>Jvf. <a poem="molbech2026081648" target-verses="46ff">Helv. XIV. 46 flg.</a></note>
```

Korpustesten kontrollerer interne digt- og værklinks. Titler i fri tekst
kræver redaktionel gennemgang. I øvrige noter og fodnoter bevares trykkets
ordlyd og typografi, også når redaktionen har indsat links.

En bibliografisk forlægsnote uden et internt tekstlink mærkes eksplicit med
`type="translation-source"`, så den vises under »Forlæg«. Fjern denne attribut,
når noten får et oversættelseslink. Følg reglerne om de fire gensidigt
udelukkende markeringer i [vejledningen om originaltekster](originaltekster-til-oversaettelser.md).

```xml
<note editorial="true" type="translation-source">Oversættelse af Karl Emil Franzos: <i>Mein Onkel Bernhard</i> in: <i>Vom Don zur Donau</i>, 1878.</note>
```

`type="translation"` paa digtlinks bruges til oversaettelsesrelationer.
En forlægsnote skal nævne originalforfatteren, når denne er kendt, og forklare relationen, fx
»Oversættelse af«, »Gendigtning af« eller »Fri gendigtning af«. Fri formulering,
præciseringer og flere digtlinks er tilladt. Noter med digtlinks må ikke kun
indeholde selve linket. Digternavnet skrives som almindelig tekst;
kun digtlinks på formen `<xref poem="..."/>` må være klikbare i forlægsnoten.
Fuldt navn og efternavn alene er begge tilladt; vælg efter sammenhængen og
brug mere af navnet, når efternavnet kan være tvetydigt, fx »Møller«.
Oplysninger om måltekstens registrerede udgave og kilde hører til på målteksten. Se `docs/originaltekster-til-oversaettelser.md`.

## Linjenummerering og layout-tags

Disse tags paavirker linjenummerering eller linjelayout:

- `<nonum>...</nonum>`: linjen faar ikke automatisk nummer.
- `<num>...</num>`: manuelt visningsnummer for linjen.
- `<margin>...</margin>`: margintekst/visningsnummer i venstre side.
- `<margin side="right">...</margin>`: kildens højre margintekst i en poesiblok.
- `<resetnum/>`: nulstiller automatisk linjenummerering til 1.
- `<wrap>...</wrap>`: undgaar poesilinje-layout for lange linjer.

- `<center>...</center>` og `<right>...</right>`: linjejustering.

`<nonum>` er den yderste markør for en unummereret linje. En eventuel
linjejustering står inden i `<nonum>`, og typografiske markører står inderst:

```xml
<nonum><right><i>F. H. Guldberg</i></right></nonum>
```

En linje må højst have én linjejustering og må derfor aldrig indeholde både
`<right>` og `<center>`. Typografiske markører som `<i>`, `<small>`, `<w>`,
`<b>` og `<sc>` kan indlejres i vilkårlig rækkefølge.

Højre margintekst skrives på samme XML-linje som det vers, den hører til:

```xml
<margin side="right">Gen. VII.</margin>ſom byllien ey kwndhæ brydhæ,
```

Den udtrækkes til linjens `rightMargin` i `content_html` og vises i en særskilt
kolonne til højre. Både vers og margintekst ombrydes på smalle skærme uden
overlap. Marginteksten bevarer inline-typografi og slår ikke automatiske
linjenumre fra. Udeladt `side` bevarer den eksisterende venstremargin;
andre værdier end `right` understøttes ikke.

Hvis en linje indeholder `<num>` eller `<margin>` uden `side`, regnes teksten for at have egne
visningsnumre, og automatisk visning af hver femte linje slaas fra.

### Dramatiske tekster: talere, regi og rollelister

Se [Dramatiske tekster](dramatiske-tekster.md) ved skuespil, versdramaer og
dramatiske samtaler.

## Typiske valideringer og faldgruber

Buildet tjekker blandt andet:

- `kalliopework@id` skal matche filnavnet.
- `kalliopework@author` skal matche digtermappen.
- `<year>` maa ikke vaere `?` og skal kunne fortolkes som aar.
- En tekst skal have `title`, `linktitle` eller `firstline`.
- `firstline` maa ikke indeholde markup.
- `indextitle` maa ikke indeholde markup.
- En blank `<firstline>` fejler.
- `source in="..."` skal pege paa en kilde defineret i `<workhead>`.
- Faksimileintervaller maa ikke gaa baglaens eller ud over faksimile-sidetallet.
- Tekstaliases maa ikke konflikte med rigtige tekst-id'er eller andre aliases.
- Digtlinks, keywordlinks, dictlinks og bibellinks skal kunne resolves.
- `variant` maa pege paa en kendt tekst.
- `artwork` skal have mappe, fx `kunst/id` eller `kunstner/id`.
- `portrait` skal have formen `digter/pN`.

## Nyttige eksempler at kigge i

- `fdirs/daugaard/1856.xml`: vaerk med kilde, faksimile og titelblad.
- `fdirs/ingemann/1832.xml`: stort vaerk med mange tekster.
- `fdirs/winther/1860-1.xml` og `fdirs/winther/1860-2.xml`: varianter.
- `fdirs/hugo/portraits.xml`: portraetter, inkl. genbrugt keyword-billede.
- `content/keywords/rom.xml`: billeder via `artwork`.
- `content/about/tags.xml`: aeldre, kommenteret oversigt over inline-tags.

## Bibliografiske blankværker

Et dokumenteret hovedværk kan registreres med `status="incomplete"`, normalt
`workhead` og tomt `<workbody/>`. Opret ingen tomme `<text>`-poster.
Sådanne værker kan modtage værklinks, men tæller ikke som indsat digttekst.
Ved personoprettelse undersøges både gældende videnskabelig standardudgave og
forfatterautoriseret samlet udgave; forskellige udgaver registreres særskilt.
Ved PR-forberedelsen efter tekstimport afstemmes tekstønsker med scriptet i
`add-kalliope-person` mod et opdateret JSONL-korpus, så mulige opfyldelser
opdages. Rapporten køres ikke af `build-static`. Se `docs/person-editorial.md`.

## Udførlige titelpartier

Brug kun `<titleblock>` til komplekse titelopsætninger med flere linjer og
flere skriftstørrelser i tryk før 1800. Årstallet gælder det tryk, hvis
titelopsætning gengives, også når den konkrete kilde er en nyere udgave.
Brug de almindelige titelfelter til øvrige overskrifter.
En `<titleblock>` skal have mindst tre linjer i alt på tværs af alle `<part>`.
Korpustesten tæller hvert direkte `<line>`- eller `<p>`-barn af `<part>`
som én linje.

Et valgfrit `<titleblock>` efter `<title>` i `<head>` eller `<workhead>`
erstatter visningen af titel, overtitel og undertitel på læsesiden.
`<title>` bevarer den normaliserede titel til søgning og navigation.
Titelblokken gengiver kildens versaler og typografi.

Blokken indeholder ordnede `<part type="main|sub|dedication|byline|tune|imprint">`.
Hver del indeholder enten `<line>` til bevidst linjedeling eller `<p>` til
sammenhængende prosa. Rent typografiske orddelinger samles. `align` kan være
`left`, `center` eller `right` (standard `left`); `size` kan være `small`,
`normal` eller `large` (standard `normal`). Eksisterende inline-typografi,
sprogmarkeringer og fodnoter understøttes. De erstattede subtitle/suptitle-
felter udelades, så den fulde gengivelse kun vedligeholdes ét sted.
Buildets tekst- og værk-JSON har et valgfrit `title_block` med delene og deres
indholdsblokke; det offentlige JSONL-format er uændret.

### Parallelle sangstrofer over et nodeopslag

Når flere strofer hver især begynder på samme fysiske side og fortsætter på
opslagets næste side, kan hver strofe stå i sin egen `<poetry facs="397.jpg">`.
Attributten angiver denne parallelle tekststrøms første facsimile; den er ikke
et sideskift. Bevar sideskiftet inde i hver strofe som almindelig `<pb>` på det
præcise sted, også midt i en verslinje. Sideskift skal gå fremad inden for hver
strøm. Startfacsimilet skal ligge inden for tekstens `source/@facsimile-pages`
(som er enbaseret, mens JPEG-filnavnet er nulbaseret). Uden `facs` arver et
poetry-element fortsat den almindelige sidestrøm. Brug kun denne form, når
kilden faktisk har parallelle sangtekster eller de nedenfor beskrevne
parallelle verscitater i noter; den må ikke skjule fejlagtig
læserækkefølge. Korrekturværktøjerne samler alle fragmenter på deres fysiske
side og kontrollerer hver strofe mod det rigtige facsimile.

I `order="text"` kan dokumenterede parallelle verscitater i samme note
registreres som selvstændige `<poetry facs="156.jpg">`-strømme. Hver blok
bevarer hele sit citat, selv når original og oversættelse begge fortsætter
på `157.jpg`; dens egne `<pb>` skal gå fremad fra blokkens startfacsimile.
Start og overgange skal ligge inden for tekstens `facsimile-pages`. En ny
parallelblok kan genoptage samme fysiske startside uden at flytte notens
eller hovedtekstens øvrige tekst. Brug ikke kolonnemarkup i noter.

## Udeladte bidrag i ufuldstændige værker

Et værk kan være ufuldstændigt. Hver publiceret tekst skal være fuldstændig.
Det gælder også lang prosa. Respektér den etablerede bibliografiske afgrænsning.
Udelad hele novellen, hvis et opslag mangler. Selvstændige breve eller kapitler
kan publiceres, når de i forvejen behandles som selvstændige tekster.
Opdel aldrig en tekst for at omgå reglen.

Sæt `status="incomplete"` på værket. Indsæt én `missing-text` på bidragets
plads i `workbody` eller i en sektions `content`. Brug kildebelagt titel i
ren tekst og det faktiske opfølgningsissues nummer. Her er to formeksempler.

```xml
<missing-text reason="facsimile" pages="158-159" issue="1234">
<title>Krigerfesten</title>
</missing-text>
<missing-text reason="copyright" issue="1235" review-year="2032">
<title>Efteraar</title>
<author id="digterid">Digternavn</author>
</missing-text>
```

Posten har intet tekst-id og vises uden link. Den tæller ikke som en tekst.
Ved ukendt titel dokumenteres manglen alene i importstatus og opfølgningsissue.
Gæt aldrig på indholdet. En dokumenteret blankside kræver ingen post.

### Manglende digitalisering

Gennemfør sideinventaret. Kontrollér tekstgrænser, også på nabosiderne.
Søg de manglende sider i et andet verificeret eksemplar af samme udgave.
Dokumentér supplerende kilder. Brug aldrig lakuner for skanningsfejl.
Historisk fragmentariske kilder, skader og ulæseligheder i selve kilden
kan gengives med tydelig markering efter dokumenteret redaktionel vurdering.

Følg [vejledningen med skabelon til reparationsissues](reparationsissues.md).
Genbrug eller opret ét issue pr. digitalisering med labelen
**Afventer reparation**. Angiv kilde, manglende trykte sider (`pages`),
tilstødende PDF-sider og filnavne, belæg, berørte tekster, eventuel kontakt
til biblioteket og links til importissue og PR. Ved reparation kontrolleres
alle ændrede PDF-sidetal, filnavne, sideskift og facsimilehenvisninger.

### Ophavsret

Redaktøren alene undersøger og afgør ophavsretten. Agenten foretager ingen
rettighedskontrol og bruger kun `reason="copyright"` efter redaktørens anvisning.
Registrér de angivne bidrag med titel, forfatterens Kalliope-id og navn.
Følg redaktørens anvisninger om udeladelse af tekst og facsimiler, også på
delte sider. En fuld synkronisering må ikke medtage fravalgte billeder.

Genbrug eller opret ét opfølgningsissue pr. antologi med labelen
**Afventer ophavsretsudløb**. Angiv kun `review-year`, hvis redaktøren
har oplyst et genvurderingsår. Redaktøren kan køre
`node tools/review-copyright.js` fra repositoryets rod for at se forfaldne
og udaterede poster med fil, år, forfatter, titel og issue. Årstallet
udløser ingen automatisk publicering.

### Aflevering og opfølgning

Gennemfør begge korrekturer og alle normale kvalitetskontroller for de
inkluderede tekster. Angiv præcist det kontrollerede omfang i importstatus
og PR. Luk importissuet med `Fixes` og henvis til åbne opfølgningsissues
uden lukkeord. Erstat ved senere import hver post på stedet med den
fuldt kontrollerede tekst. Luk først opfølgningsissuet, når alle dets
mangler er afhjulpet. Foretag normal færdigkontrol af hele værket før
overgang til `complete`.

## Paratekster på værksiden

Placér `<paratext>` direkte i `workhead` eller i den pågældende sektions
`head`. Brug rækkefølgen i trykket. Kontrollér bladene mod facsimilet.
`facsimile-pages` tælles fra 1 og kan være et interval. Brug `in` til
kildens id ved flere bind. `lang` gælder transskriptionen.

```xml
<paratext type="dedication" facsimile-pages="18"><transcription>Til min Ven / MOGENS BALLIN</transcription></paratext>
<paratext type="contents" facsimile-pages="11-14"/>
```

Brug titelbladets transskriptionsregler med / og //. Transskription kræves
for dedication, half-title, series-title, part-title, colophon, imprimatur
og privilege. For subscribers og contents kan den udelades. Paratekster
vises i sidebaren uden tekst-id. Bevar særskilt registrering af titelblade,
rettelsesblade, litterære mottoer og illustrationer.
