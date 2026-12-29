[![CI](https://github.com/thabz/Kalliope/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/thabz/Kalliope/actions/workflows/ci.yml)

# Kalliope

## Udvikling og tekstredigering lokalt

Brug denne arbejdsgang når du udvikler på appen eller redigerer tekster i
`fdirs/` og `content/`.

Krav:

- Node.js 22 eller nyere (versionen i `.nvmrc` kan vælges med `nvm install`)
- Docker, hvis Elasticsearch skal køres lokalt via Compose
- Make til genvejene omkring Docker Compose

React 19's serverrendering bruger `ArrayBuffer.prototype.detached`, som ikke
findes i Node.js 20. Lokal udvikling, Docker og CI bruger derfor Node.js 22.

Installer afhængigheder:

```shell
npm install
```

Start Elasticsearch på `localhost:9200`:

```shell
make elasticsearch
```

Byg de statiske data og start appen:

```shell
npm run build-static
npm run dev
```

Appen kører på http://localhost:3000/.

På `localhost` kan du folde **DEBUG** ud på tekst-, værk-, biografi-,
værkliste-, nøgleords- og søgesider samt i billedviseren. Klik på et id for
at kopiere det. Genindlæs siden efter et build for at hente en ny XML-kopi.
Ved lokal udvikling med `npm run dev` kan du også åbne kilden i VS Code,
se Elasticsearch-forespørgslen og læse billedkommentarer fra lokale
portræt- og kunstfiler.

Buildet publicerer XML-filerne uændret, inklusive kommentarer, under
`/api/<digter>/<værk>.xml`, `/api/<digter>/info.xml` og
`/api/keywords/<nøgleord>.xml` på samme måde som de tilhørende JSON-data.

Når du ændrer XML-filer i `fdirs/` eller `content/`, skal de statiske data bygges
igen:

```shell
npm run build-static
```

Hvis cachede build-data driller, kan hele static-buildet tvinges igennem:

```shell
npm run build-static-force-reload
```

Profilér et fuldt build med `make profile-build-static`. CPU-profilen
(`.cpuprofile`) og logs (`build.log` og `image-build.log`) gemmes i en ny
mappe under `caches/profiles/`.

Thumbnail-trinnet logger cachehits, læste bytes og delarbejdets tider. Ved behov
for fuld indholdskontrol og reparation af billeder køres
`node tools/build-static.js --verify-image-thumbnails --timings`. Se
[`docs/thumbnail-cache.md`](docs/thumbnail-cache.md) for integritetsmodel, cache
og reproducerbare målinger.

## Forespørgsler i korpusdata

Static-buildet opretter et versionsmærket korpusdatasæt som JSONL-gzipfiler i
`public/api/v1/`. Se [`docs/corpus-dataset.md`](docs/corpus-dataset.md) for
felter og eksempler. Ved komplekse relationelle audits kan et valgfrit lokalt
SQLite-indeks bygges og åbnes med:

```shell
make build-sqlite
make sqlite
```

Se [`docs/sqlite-index.md`](docs/sqlite-index.md) for skema og begrænsninger.
Brug de genererede bulkfiler før en gennemgang af alle XML-filer; gå kun til
XML, når de nødvendige oplysninger ikke findes i datasættet, eller når
kilde-XML'en skal kontrolleres.

Kør testene før større ændringer eller pull requests:

```shell
make test
```

Søgeregressionstesten kræver en kørende Elasticsearch og data fra et fuldt
static-build. Den opretter et isoleret `kalliope-ci`-indeks med et mindre udvalg
af digtere:

```shell
make elasticsearch
KALLIOPE_SKIP_ELASTICSEARCH=true KALLIOPE_SKIP_IMAGE_THUMBNAILS=true npm run build-static
npm run test-search-integration
```

Søgeindekseringen har løbende bulkopbygning og et selvstændigt checkpoint.
Se [`docs/elasticsearch-build.md`](docs/elasticsearch-build.md) for
buffergrænser, genoptagelse, logstatistik og før/efter-målinger med
`tools/measure-elasticsearch.js`.

## Facsimile-generering

Facsimiler bygges i en separat Docker Compose-service. Læg PDF'er i
`facsimiles/<poet>/<work>.pdf`; mappen er lokal og committes ikke.

Sync køres fra hosten, så containeren ikke får adgang til lokale SSH-nøgler.

Udtræk sider fra nye PDF'er:

```shell
make extract-facsimiles
```

Overskriv eksisterende output for fundne PDF'er:

```shell
make reextract-facsimiles
```

Kør hele kæden med udtrækning og thumbnails:

```shell
make build-facsimiles
```

PDF-udtræk bruger som standard `KALLIOPE_FACSIMILE_EXTRACTOR=auto`, som
udtrækker sikre indlejrede JPEG-sidebilleder med `pdfimages` og renderer resten
med `pdftoppm`. Sæt `KALLIOPE_FACSIMILE_EXTRACTOR=pdftoppm` for kun at rendere
med `pdftoppm`, eller justér fallback-opløsningen med
`KALLIOPE_FACSIMILE_RENDER_DPI` (default `300`).

Upload derefter fra hosten til `jec@10.0.0.5:/Volumes/Alma/Faksimiler`:

```shell
./tools/sync-facsimiler.sh
```

## Deploy på prod og opdatering af prod

Produktionen køres med Docker Compose. Prod-serveren bygger appen, bygger de
statiske data og opdaterer Elasticsearch.

Log ind på prod-serveren og gå til repoet.

Hent seneste kode:

```shell
git pull --ff-only
```

Byg og kør static-builderen:

```shell
make build-static
```

Byg og genstart appen:

```shell
make app
```

Tjek at containerne kører:

```shell
make status
```

Ved større dataændringer kan static-buildet køres med fuld reload:

```shell
make build-static-force-reload
```
