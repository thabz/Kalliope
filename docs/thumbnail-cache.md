# Thumbnail-cache

`build-static` bygger billeder fra `public/images` og `public/kunst` med uændrede
filnavne, URL'er, størrelser og JPEG-indstillinger. Trinnet bruger ikke den globale
filcache til at afgøre, om et billede er færdigt. `--force-reload` ændrer derfor
ikke thumbnail-kontrollen.

## Normal kontrol og fuld integritetskontrol

Normal kontrol genbruger tidligere SHA-256-hashes, når filens identitet og
metadata er uændrede: device, inode, størrelse samt mtime og ctime med
nanosekunders præcision. Der foretages stadig et stat-opslag for hver kilde og
hvert output. Manglende eller ændrede fingeraftryk medfører indholdslæsning;
ukendt device/inode deaktiverer metadata-genbrug. En berørt kilde hashes én gang,
og uændret indhold med ændret mtime medfører ikke genkodning. Samme størrelse og
bevaret mtime er utilstrækkeligt til et cachehit: ctime og filidentitet skal også
være uændrede.

Kontrollen forudsætter, at filsystemet opdaterer ctime/filidentitet ved normale
filskrivninger og erstatninger. Nanosekundsfelter garanterer ikke filsystemets
faktiske tidsopløsning: grov opløsning eller gendannelse af både indhold og
metadata fra et snapshot kan skjule ændringer. Sletninger opdages altid.
Metadata alene kan heller ikke opdage lagerfejl, som ændrer indhold uden at
ændre metadata, eller en manipuleret cache, der indeholder forkerte hashes. Cachefilerne er lokal,
betroet build-tilstand. Efter mistanke om lagerfejl eller ved behov for fuld
kontrol køres:

```shell
node tools/build-static.js --verify-image-thumbnails --timings
```

Alternativt sættes `KALLIOPE_VERIFY_IMAGE_THUMBNAILS=true`; miljøvariablen gælder
også ved direkte kald til `buildThumbnails`, inklusive facsimilebyggeren.
Fuld kontrol læser og hasher alle kilder og output med matchende
genereringsnøgle, uanset metadata, og reparerer manglende og beskadigede output.
Output med forkert genereringsnøgle bliver genkodet direkte. Kontrollen kræver
fortsat troværdige tidligere hashes; fjern cachetilstanden og genbyg fra
verificerede kilder, hvis selve cachen er beskadiget eller utroværdig.

## Tilstand og genoptagelse

- `caches/thumbnails/<outputsti-hash>.json` er det eksisterende checkpoint pr.
  output med genereringsnøgle og indholdshash. Det skrives kun efter et færdigt
  output og bruges også af gamle builds.
- `caches/thumbnail-state/<billedrod-hash>.json` er et versionsmærket manifest
  med verificerede hashes, fingeraftryk og genereringsnøgler. Ét manifest pr.
  billedrod erstatter de mange receipt-læsninger under normal kontrol.
- Manglende, ældre eller ulæseligt manifest falder tilbage til receipts og fuld
  indholdskontrol. Gyldige eksisterende billeder genbruges uden genkodning.
  Manglende eller ulæselige receipts medfører genkodning, når manifestet heller
  ikke dokumenterer outputtet.
- Billeder, receipts og manifester publiceres med atomisk rename af midlertidige
  filer. Et manifest publiceres først, når alle opgaver for roden er færdige.
  Afbrydes bygget før dette, kan nyere receipts dokumentere de allerede færdige
  output, også ved ændret kilde eller generator. Delvise billeder godkendes
  ikke. Dette er genoptagelse efter procesafbrydelse, ikke en fsync-garanti ved
  strømsvigt. Efter SIGKILL kan midlertidige filer blive liggende; de bruges ikke
  som output eller cache.
- Genereringsnøglen inkluderer kildehash, `resize-image.js`, Sharp-versioner,
  bredde, format og eventuelle særskilte resize-/encoderindstillinger. Andre ændringer i XML-/HTML-hjælpefunktioner invaliderer
  ikke billederne.

`KALLIOPE_THUMBNAIL_CONCURRENCY` styrer den fælles kodningsgrænse på tværs af
billedrødder (standard 1, Docker Compose bruger 4). Hver rod har højst dette
antal opgaver under behandling eller ventende på grænsen; der oprettes ikke
promises for alle output. Kildelisten og manifestet vokser med antallet af filer,
men billedbuffere og opgavekø gør ikke.

## Målinger

Trinnet logger fremdrift for både kontrollerede og genererede billeder.
Statistik returneres til kalderen og vises af `tools/measure-thumbnails.js`,
men udskrives ikke i det normale build-output. Statistikken indeholder kildeantal, cachehits, genererede
output og reparationer (en delmængde af genererede output med allerede matchende
genereringsnøgle), receipt-/manifestlæsninger, billedhash-læsninger og bytes.
`receiptReads` og `manifestReads` tæller læseforsøg, inklusive manglende filer;
Bytes tæller kun læst indhold. `readBytes` summerer billedhash-, receipt- og
manifestbytes. Generatorens lille kodefil og Sharps native læsninger under
kodning indgår ikke. Tallene angiver
læste payload-bytes, ikke fysiske disklæsninger eller operativsystemets sidecache.

`scanMs` måler scanning og sortering. `checkMs` summerer synkront kontrolarbejde,
`encodeMs` summerer tid omkring kodning, og `checkpointMs` måler publicering af
tilstand. Kodningstider kan overlappe ved parallelitet; brug `elapsedMs` til
samlet vægtid. `maxInFlight` tæller højeste antal igangværende/ventende opgaver
for roden.

Sammenlign på samme maskine med samme billeder og opvarmet thumbnail-cache i
en separat scratch-mappe, som indeholder `public/images` og `public/kunst`:

```shell
KALLIOPE_THUMBNAIL_CONCURRENCY=4 node tools/measure-thumbnails.js /absolut/scratch-mappe
```

Kommandoen bygger thumbnails i scratch-mappen og viser tid, højeste proces-RSS
og målte fil-læsninger. Første kørsel opvarmer eller migrerer cachen; mål mindst
tre efterfølgende kørsler i separate processer. Som valgfrit andet argument kan
man angive stien til det tidligere `helpers.js`-modul. Det skal stadig ligge ved
sine oprindelige afhængigheder. Dermed kan før/efter bruge samme tællere og
identiske billedfiler. Eftermålingen skal have nul genererede output, samme
antal cachehits og uændrede outputchecksums. Serverens mekaniske disk kan give
andre tider end en lokal SSD; sammenlign ikke direkte med en anden maskines
historiske buildtid.

## Publicering af facsimiler

`tools/build-facsimiles.js` udtrækker PDF-billeder i en midlertidig mappe og
kopierer kun de valgte JPEG-sider til det færdige udtræk. Både almindelig
PDF-rendering og direkte billedudtræk validerer den sammenhængende,
nulbaserede JPEG-serie før publicering. Andre filer, mapper og symbolske
links i et nyt udtræk afvises; midlertidige PPM/PBM-filer ryddes op.

`tools/sync-facsimiler.sh` bruger en NUL-separeret positivliste fra
`tools/prepare-facsimile-sync.js`. Kilderoden skal have den normale struktur
`<digter>/<værk>`; følgende almindelige filer godkendes:

- `<digter>/<værk>.pdf` (og store bogstaver i PDF-endelsen).
- `<digter>/<værk>/<side>.jpg`, hvor side er mindst tre cifre, fx `000` eller `1000`.
- `<digter>/<værk>/t/<side>-w<bredde>.jpg` i facsimileprofilens tre bredder: 250, 500 og 800 px.

Skjulte mapper, AppleDouble-filer, symbolske links, PPM/PBM, JP2, andre
billedformater og midlertidige kodningsfiler sendes ikke. Kilde-PDF'er skal
være almindelige filer, ikke symbolske links til midlertidige arbejdsmapper.
Kun godkendte kildefiler og deres overmapper får normaliseret rettigheder
til 644/755. Rsync modtager kun filstier, så medtagne overmapper udløser
ikke rekursiv kopiering af arbejdsfiler. Synkronisering sletter ikke
allerede eksisterende filer på destinationen; historiske rester kræver
særskilt kontrolleret oprydning.


## Facsimileprofil og vedligeholdelse

Facsimiler har en fælles profil i `common/facsimile-images.js`: JPEG med
MozJPEG aktiveret, kvalitet 86 og bredder 250/500/800. Sidepanelet bruger kun
disse bredder; overlayets 800-pixelvisning og download af den udtrukne side
bevares. Portrætter og kunst beholder de ni normale bredder og JPEG-kvalitet 82.
Facsimiler skaleres til præcist `min(kildebredde, målbredde)` og den afrundede
proportionale højde; der foretages ingen opskalering. Profilens indstillinger
indgår i genereringsnøglen, så tidligere miniaturer ikke accepteres som hits.

`tools/maintain-facsimiles.js ROOT STATE` arbejder kun med allerede udtrukne,
regulære `ROOT/<digter>/<værk>/<side>.jpg`. Ingen PDF åbnes. Kør i afgrænsede
portioner med samme normale mappestruktur og en separat tilstandsmappe.
Værktøjet bruger `jpegtran -copy all -optimize -progressive`, validerer APP-/COM-
metadata og identiske afkodede RGB-pixels og erstatter kun med en mindre fil.
Kildeændringer undervejs, pixelafvigelser og encoder-/afkodningsfejl stopper
kørslen; originalen bevares ved den fejlede optimering. Kandidater med ændrede
metadata kasseres, originalen beholdes byte for byte, og undtagelsen registreres
som `jpeg-metadata-change` i `retainedSources`. Det gælder også, når jpegtran
alene tilføjer en JFIF-header til en fil, som ikke havde den. Historiske `.jpg`-filer, som reelt indeholder
PNG-data, bevares byte for byte og registreres i
`retainedSources`; deres JPEG-miniaturer kan stadig genbygges. Andre formater og
beskadigede billeder afbryder kørslen uden forsøg på PDF-rendering. Færdige sider har checksum-checkpoints,
og de nye miniaturer bruger den normale miniaturecache. Alle nye miniaturer
afprøves ved fuld afkodning og kontrol af pixelmål før et outputmanifest skrives.

Eksempel, uden PDF-udtræk:

```sh
KALLIOPE_OPTIMIZE_CONCURRENCY=2 KALLIOPE_THUMBNAIL_CONCURRENCY=2 \
  node tools/maintain-facsimiles.js /data/job/root /data/job/state
```

Bevar en verificeret rollbackkopi før ændring af originalfiler. ROOT og STATE
skal være på samme filsystem, så validerede filer kan publiceres med atomisk
rename. I Docker skal deres fælles overmappe bind-monteres én gang, fx
`-v /data/job:/job`, med argumenterne `/job/root /job/state`; to separate
bind-mounts kan give `EXDEV`, selv når værtsmapperne ligger på samme disk.
Kør containeren med værtens bruger-id og en skrivbar cachemappe. Compose-tjenesten
`facsimile-builder` gemmer cachen i værtens `caches`, så checkpoints overlever
containerens levetid. `jpegtran`
findes i facsimile-builder-imaget; lokalt kan binæren vælges med
`KALLIOPE_JPEGTRAN`.

### Gamle URL'er og oprydning

Applikationen omdirigerer de seks udfasede JPEG-bredder og de ni gamle WebP-
varianter til nærmeste større beholdte JPEG-bredde. Begge URL-præfikser
`/facsimiles/` og `/static/facsimiles/` understøttes. Servere, som leverer
billeder direkte via nginx, skal have de tilsvarende regler før oprydning:

```sh
node tools/facsimile-nginx-locations.js > facsimile-redirects.conf
```

Medtag den genererede fil inde i nginx-serverblokken uden at gøre den normale
facsimile-location til `^~`. Kontrollér konfigurationen med `nginx -t` før
reload. De midlertidige 302-redirects bevarer queryparametre og undgår loops
for de beholdte JPEG-filer. Udrul renderer og kontroller redirects og nye filer,
før gamle filer fjernes.

Oprydningen bruger et eksternt manifest over de allerede synkroniserede og
checksumverificerede nye filer (array med `path`, `bytes` og `hash`). Plan og
sletning køres særskilt:

```sh
python3 tools/facsimile-cleanup.py plan ROOT VERIFIED_OUTPUTS_JSON DELETE_MANIFEST
python3 tools/facsimile-cleanup.py apply ROOT DELETE_MANIFEST
```

Planen omfatter kun kendte, udfasede miniaturer for verificerede sider samt
deres konkrete AppleDouble-modparter. Symbolske metadata-mapper følges ikke.
Ukendte navne, sider uden verificeret
erstatning, kilde-PDF'er og side-JPEG'er bevares. Manifestet og tilstandsmapper
skal ligge uden for det offentlige billedtræ. Før første sletning verificeres
hele planen, dens checksum, filernes identitet og erstatningsfilerne. Ændringer
mellem plan og apply afbryder kørslen. Der bruges ikke global `rsync --delete`.
Bevar manifest og rapporter efter afslutning, og rapportér både filvolumen og
allokeret diskplads; de er ikke identiske mål.
