# Versionsmærket korpusdatasæt

Kalliopes statiske build publicerer et maskinlæsbart korpus under `/api/v1/`.
Det stabile discovery-endpoint `/api/manifest.json` angiver den aktuelle
version og URL'en til dens manifest. Manifestet indeholder absolutte URL'er,
filstørrelser, SHA-256-checksummer, antal poster, relationer og genbrugsnoter.

## Bulkfiler og stabile felter

- `poets.jsonl.gz`: én `poet` per linje med stabilt `id`, navn, land, sprog,
  type, livsdata (`born`, eventuelt `baptized`, og `dead`), kanonisk URL og
  registrerede eksterne identifikatorer.
  Det valgfrie felt `nationality` angiver nationalt tilhørsforhold med en moderne
  ISO 3166-1 alpha-2-landekode. `country` bevarer Kalliopes landegruppering.
- `works.jsonl.gz`: ét `work` per linje med globalt `id` på formen
  `{poet_id}/{local_id}`, `poet_id`, værkmetadata og kanonisk URL.
- `texts.jsonl.gz`: én indekserbar tekstforekomst per linje med stabilt `id`,
  `poet_id`, `work_id`, kanonisk URL, direkte URL til den komplette eksisterende
  JSON-repræsentation, normaliseret fuldtekst, førstelinje, datoer,
  fodnoteindikator, kildesider og relationer.

`id`, `poet_id`, `work_id`, `canonical_text_id`, `canonical_url` og `api_url`
udgør sammen med de dokumenterede posttyper den offentlige v1-kontrakt.
Tekstposter kan have `debut: true` (litterær debut) og `first_print: true`
(førstetryk). Begge felter er valgfrie og gælder kun den konkrete forekomst.
Samme felter findes på `text` og de enkelte poster i `text.variants` i
tekst-API'et. Fravær af en markering betyder, at den ikke er registreret.

Tekstposter kan have det valgfrie felt `identifiers`, som også findes som
`text.identifiers` i tekst-API'et. `wikidata` er en streng. `dgf-id` og `dv-id`
er arrays med objekter, fx
`{"dgf-id":[{"value":"5","variant":"B","witness":"b"}]}`.
`value` er et normaliseret positivt heltal som streng; `variant`, `witness`
og `appendix` er valgfrie strenge uden blanktegn og bevarer store og små
bogstaver. Numrene identificerer fælles katalogtilknytninger og er hverken
unikke tekst-id'er eller URL-aliaser. Manglende registrering giver ingen
katalognøgle; tekst-API'et bruger et tomt objekt uden identifikatorer.

`ccf-id` registrerer CCF særskilt fra DgF og DV i samme arrayformat og tillader
desuden `part`, fx `{"value":"1","part":"II","variant":"Ab"}`. Del og
recension har forskellige felter; et fælles nummer opretter ingen
variantrelation og sammenlægger ingen tekstforekomster.

Nye valgfrie felter kan tilføjes kompatibelt. Inkompatible ændringer kræver en
ny major-version i URL'en.

Poster er sorteret efter `id`, og gzip-filerne er deterministiske for samme
kildeindhold. Manifestets `built_at` er eksplicit buildmetadata. Tekstudvalget
omfatter de indekserbare, kanoniske tekstforekomster. Antologitekster har digteren
som `poet_id` og antologien som `work_id`. Digterens virtuelle indholdsfortegnelse
er en alternativ indgang og giver ingen ekstra tekstpost.

Buildet gemmer en lokal tilstand i `caches/corpus-dataset.json`. Når metadata,
digternes `info.xml`, de indekserbare teksters API-filer og eksportkoden er
uændrede, og alle outputfiler stadig matcher tilstanden, springes genlæsning
og gzip-komprimering over. Filtilstanden kontrolleres med størrelse, mtime og
ctime. Tilføjelser og sletninger indgår i kontrollen. Manglende eller ændrede
outputfiler, manglende cache og `--force-reload` udløser et nyt eksportbuild.

## Eksisterende statisk JSON-API

- `/api/{poet_id}.json`: digtermetadata.
- `/api/{poet_id}/works.json`: digter og værker.
- `/api/{poet_id}/{local_id}-toc.json`: værkets indholdsfortegnelse.
- `/api/{poet_id}/texts.json`: titel- og førstelinjeregister.
- `/api/texts/{hash-prefix}/{id}.json`: komplet tekst med kilde, noter,
  referencer, varianter og renderingsdata. Klienter skal bruge bulkpostens
  `api_url` og ikke beregne hashstien.
- `/api/{poet_id}/mentions.json`: henvisninger og oversættelser.

I tekst-JSON angiver `blocks[].type` bloktypen: `poetry`, `prose` eller
`epigraph`. `epigraph` bruges til litterære mottoer. Personlister bevares desuden som
`front` eller `castList` med TEI-struktur i `lines`. Bulkpostens `full_text`
udtrækker tekst fra de serialiserede linjetupler, inklusive personer og
fælles beskrivelser, uden XML-markup eller dekorative klammer.
`skip-index="true"` udelukker fortsat selvstændige rollelister fra bulkdatasættet.

Tekstpostens `events` indeholder alle registrerede `written`, `performed` og
`event`-datoer, også flere datoer af samme type. Identiske type/dato-par
optræder kun én gang. Det eksisterende arrayformat er uændret.

De eksisterende ressourcer er applikationsendpoints. Kun de felter og relationer,
der er beskrevet i v1-schemaet og datasættets README, er en stabil
datasætkontrakt.

## Validering og brug

`schema.json` beskriver de tre JSONL-posttyper. `README.md` i datasættet viser
streaming med `gzip` og `jq`, opslag via id-felter og fuldtekstsøgning uden
udpakket mellemfil.
Static-buildet afviser ukendte `poet_id`- og `work_id`-referencer og beregner
checksums efter alle filer er skrevet.

SQLite er ikke del af det offentlige datasæt. Ved lokale, komplekse relationelle
audits kan et valgfrit indeks bygges med `make build-sqlite`; se
`docs/sqlite-index.md`.

## Variantkontrol

Ved værktilføjelse og senere kontrol af et bestemt værk kan kandidater findes
uden et nyt static-build:

```sh
node tools/find-variant-candidates.js fdirs/antologierdk/1881.xml
npm run find-variant-candidates -- fdirs/antologierdk/1881.xml --json
```

Værktøjet ændrer ingen filer. Ved værkkontrol læses inputteksterne fra
XML med Kalliopes normale forfatterarv. Korpusfilen streames én gang.
For hver tekst søges hos den effektive digter, også i antologier og
tidsskrifter. For anonyme bidrag (digter-id med præfikset `anonym`) søges
desuden efter identiske normaliserede førstelinjer hos alle andre digtere.
Hvert par involverer mindst én inputtekst. Selvtræffere og gentagne
placeringer af samme tekst udelades.
Interne kandidatpar i inputværket medtages. `skip-index`-tekster springes over,
og tekster uden førstelinje tælles særskilt.

Til en samlet kontrol på tværs af digtere bruges et aktuelt static-build og

```sh
node tools/find-variant-candidates.js --all-anonymous --json
```

Her er input alle kanoniske `text`-poster under `anonym*` i bulkfilen, uden
afgrænsning efter sprog, periode eller værktype. Denne kørsel bruger kun
opslag på identiske normaliserede førstelinjer på tværs af digtere.
Bulkfilen skelner ikke vers fra prosa og indeholder også poster med
`skip-index`. Disse medtages på lige fod med andre poster (`skipped: null`).
Ved optælling af digte og særskilt kontrol af `skip-index` skal id'erne
derfor sammenholdes med værkernes XML.

Begge kørsler viser nye par og kendte forbindelser på tværs af digtere
særskilt i `crossAuthor.candidates` og `crossAuthor.alreadyLinked`. Kendte
oversættelser vises i `crossAuthor.translations` uden at forbinde variantgrupper.
Kontrollér hele teksterne og kilderne før ændringer af ophav eller varianter.

Søgningen normaliserer Unicode, store/små bogstaver, mellemrum og tegnsætning,
men rapporten bevarer ordlyden. Hos samme digter har kandidater enten ens normaliserede
førstelinjer, de samme tre indledende ord med mindst 12 bogstaver i begyndelsen,
eller mindst 85 % lighed efter normaliseret Levenshtein-afstand blandt de to
efterfølgende naboer i dansk sortering. Nabokontrollen kræver mindst 15
bogstaver i begge førstelinjer; identiske linjer grupperes inden sorteringen.

Kun kandidaternes konkrete tekst-JSON læses for at kontrollere eksisterende
variantforbindelser. Indirekte forbindelser medtages sammen med inputværkets
aktuelle XML-relationer. Hos samme digter tælles allerede forbundne par særskilt og vises ikke
som udestående kandidater. Manglende data og uløste referencer rapporteres.

Rapporten angiver datasættets buildtid og giver førstelinjer, titler, id'er,
links og matchgrunde grupperet efter digter. Kandidater kræver tekstlig
vurdering; ens begyndelser er ikke i sig selv bevis for et variantforhold.
Stærkt omskrevne begyndelser kan overses. Korpusopslag afspejler den eksisterende
genererede version, mens inputværket altid læses i sin aktuelle form. Manglende
eller ugyldig XML/JSONL giver exitkode 1; kandidatfund og rapporterede
dataproblemer giver exitkode 0, men dataproblemer skal afklares før færdigstatus.

Kalliopes software er GPL-2.0. Korpusset består hovedsageligt af public
domain-tekster, men rettigheder til kilder, redaktionelt materiale, billeder og
tredjepartsdata kan variere. Kildeoplysninger og kreditering skal bevares, og
genbrugsretten skal vurderes for den konkrete anvendelse.

Metadata-noter i tekst-JSON kan have det valgfrie booleske felt
`editorial: true`, når noten er tilføjet af Kalliopes redaktion. Uden feltet
vises intet mærkat; fraværet fastslår ikke notens ophav. Inline-noter i
`content_html` bevarer den tilsvarende XML-attribut `editorial="true"`.

Sammenhængende digte indlejret i andre tekster har eget stabilt tekst-ID og
samme `work_id` som deres omgivende tekst. De får én selvstændig bulkpost,
når de er indekserbare; der dannes ingen ekstra udvalgspublikation.
Tekst-JSON har det valgfrie `text.parent_text_id`, og den omgivende teksts
blok har `anchor` med digtets ID. I værkets TOC kan en tekstpost have et
valgfrit `content` med de indlejrede digte.

For indlejrede digte dannes oprindelsesnoten automatisk i sidepanelet og
slutter med »Læs i sammenhæng«. Registrér ikke en gentagelse af denne note
som en XML-note. Det valgfrie `text.parent_context` i tekst-JSON indeholder
`title` og `parts`, der enten har `number` og `unit` (`akt`, `scene`, `optog`
eller `optrin`) eller en scenetitel i `title`. Metadata udledes af værkets
og sektionernes titler, den omgivende tekst og den seneste genkendelige
sceneoverskrift før digtet. Et navngivet underværk som *Freyas Altar*
foretrækkes frem for samlingens titel. Placering og linktekst gengives på
sidens sprog; manglende scener udledes ikke af dialogen.
