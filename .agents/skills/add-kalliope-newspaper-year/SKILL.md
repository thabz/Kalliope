---
name: add-kalliope-newspaper-year
description: Gennemgå en avisårgang eller en dateret række avis- eller ugebladsnumre og indsæt udvalgte genrer på Kalliope. Brug også ved genoptagelse og Stop tokenspild. Ved ren kildekontrol af et issue bruges create-kalliope-work-issue.
---

# Indsæt en avisårgang

Læs `AGENTS.md`, `docs/alle-danske-digtere.md`, `docs/style-guide.md`,
`docs/xml-work-format.md` og `docs/facsimile-korrektur.md`. Brug
`$add-kalliope-work` til import og aflevering. Ved PDF/OCR er første
værktøj `tools/ocr-environment`. Følg `$pdf-to-kalliope` for scannede
PDF'er, inklusive valideret modelvalg, transskription og korrektur.

## Faksimilens ophav

Kontrollér hver PDF fra første side, før omslag og krediteringssider
eventuelt udelades. Se også skanningsmetadata. Registrér dokumenteret
ophav i `source/@facsimile-by` efter `docs/xml-work-format.md`.
Kontrollér forslag fra `tools/facsimile-credits` mod kilden. Vært og
uploader er ikke i sig selv belæg. Værknoten dannes automatisk.

## Afgræns serien før import

Læs både årgangens issue, hovedissuet og kommentarerne til begge, også når
brugeren kun nævner underissuet. Find hovedissuet via GitHubs overordnede
issue eller en henvisning i beskrivelsen. Notér issue-numrene og de fælles
aftaler om udvalg, id’er, faksimiler og fortsættelser i arbejdslisten.
Fasthold de bestilte
genrer og datoer. Skeln mellem kalenderår og trykt årgang. Fx dækker #2935
Fædrelandet fra 1. januar til 31. december 1847 i serien
`faedrelandet1834`. Kun lyrik og noveller er bestilt, inklusive oversættelser
og tillæg. Brug aldrig denne afgrænsning som standard for andre aviser.

Ved Stop tokenspild gælder `STOP-TOKENSPILD.md` fra valg og reservation til
PR. Afprøv adgang til selve siderne før reservation. En katalogpost eller
søgeliste alene dokumenterer ikke adgang. Kontrollér de publicerede
facsimiler pr. kilde, også når værk-id og facsimile-id er forskellige.
Ved mangler følges vejledningens procedure for kontakt til redaktionen.
Kør aldrig serversynkronisering fra et fork.

## Fædrelandet i Mediestream

Brug årgangsissuets kalenderlink og afprøvede hentekommandoer. Afstem
alle datoer med `hasData` og alle resultatsider. Skeln mellem `editionUUID`
(udgave) og `pageUUID` (en vilkårlig træffers side). Flere udgaver kan
dele dato. Brug postens `pages` i rækkefølge og sammenhold med
`pageCount`. Bevar permanente handle-links. Gem aldrig midlertidige
downloadadresser eller adgangsbilletter i Git eller på GitHub.

Når årgangens facsimiler er publiceret, brug issuets sideoversigt og
kontrollér opslag mod nummerhoveder og sidste sider. Registrér afvigelser
mellem katalogdato og trykt dato. Mediestreams informationsblad indgår
ikke i årgangens facsimiler. Afstem derfor PDF-position og facsimileposition
pr. nummer, før du overfører sidehenvisninger.

## Opstil nummerlisten uafhængigt af fundene

- Hent alle resultatsider for den valgte avis og periode i Mediestream
  eller gennemgå det indbundne binds faktiske nummerfølge. Gem stabile
  kildelinks pr. nummer, fx KB's handle. Kontrollér dato, trykt årgang,
  nummer og sidetal eller spalter på billederne. Afstem dobbeltnumre,
  særudgaver, tillæg og dubletter. Undersøg spring mod nabonumre og
  udgivelsesrytme. Dokumentér uafklarede huller, også helt manglende numre.
- Genbrug eksisterende poster. Læs `docs/corpus-dataset.md` og brug
  bulkdata til opslag. Kontrollér det konkrete hovedværks `subwork`-liste
  og relevante XML-filer før oprettelse. En tidligere import kan være
  begrænset til én forfatter. Gennemgå også disse numre i deres helhed.
- Vælg farveudgaven, når den findes. Kontrollér at første og sidste billede
  samt overgange mellem numre svarer til kilden. En komplet serie af
  enkeltnumre kan bruges uden samlet års-PDF. Registrér separat trykt
  pagination, billedposition fra 1 og filnavn fra 000.jpg.

## Gennemgå og genoptag

Gem nummerliste, journal, kildeversioner og fund uden for Git i en vedvarende
arbejdsmappe. Brug fx disse to UTF-8-filer med tabulatorer og kolonneoverskrifter.
Eksemplet viser en igangværende kontrol af et eksisterende nummer.

```tsv
del	kilde	fra	til
1848-07-25-nr189	https://hdl.handle.net/109.3.1/uuid:b096c035-303b-470f-9d4c-88a90ed11047	1	4
```

```tsv
del	side	resultat
1848-07-25-nr189	1	fund=kierkegaard2026121802
1848-07-25-nr189	2	åben
```

Brug entydig nøgle pr. nummer og særskilt tillæg. Angiv inklusive
billedpositioner i den konkrete kilde. Journalfør hver side én gang efter
gennemsyn, også blanke sider. Brug `ingen` ved ingen relevante fund,
`åben` ved tvivl og `fund=` med en eller flere kommaseparerede fundnøgler.
Genbrug fundnøglen på alle bidragets sider. Hold for hvert fund styr på
sted, genre, ophav, beslutning, tekst-id og begge korrekturgennemgange.

```sh
python3 .agents/skills/add-kalliope-newspaper-year/scripts/check_pages.py "$arbejde/numre.tsv" "$arbejde/sider.tsv"
```

Kør ved genoptagelse og før aflevering. Kode 1 viser manglende eller åbne
sider, 2 fejl i data. Kode 0 dækker kun journalen mod de opførte intervaller.
Afstem altid listen mod kilden og fundene mod XML. Ved ændret kilde eller
siderækkefølge kontrollér berørte rækker igen. Gem ved pause stier, gren,
sidste kontrol og næste handling.

Læs alle spalter i rækkefølge, også under stregen, i blandet stof og
annoncer. OCR-søgning og indholdsfortegnelse kan hjælpe med at finde
kandidater. Se efter usignerede digte, vers uden titel og fortællinger
uden genrebetegnelse. Skeln mellem selvstændige bidrag, citater og
omtaler. En føljeton kan også være en artikel. Læs begyndelse og slutning
før genrevalg. Registrér tvivlstilfælde med kilde og begrundelse i
arbejdsloggen. Undgå at importere en hel artikel alene for et verscitat.

## Saml numrene i én årgangsfil

Brug som standard én XML-værkfil pr. årgang, også for Fædrelandet og
også når kilden er enkeltnumre. Følg opgavens årsinddeling. For #2935
samles kalenderåret i `fdirs/tidsskrifterdk/1847-faedrelandet.xml` med
`parent="1834-1882-faedrelandet"`. Indsæt én kronologisk
`<subwork ref="1847-faedrelandet"/>` i hovedværket. Bevar den trykte
årgang i kildedata, også når den skifter midt i kalenderåret.

- Genbrug en eksisterende årgangsfil. Følg nummersektionerne i
  `fdirs/tidsskrifterdk/1880-1881-ude-og-hjemme.xml` og se afrapporteringen i
  `docs/import-status/tidsskrifterdk-1880-1881-ude-og-hjemme.md` (#2693).
  Brug en `section` med titel som »Nr. 189, 25. juli 1848.«, fuld
  `head/dates/published` og bidrag i `content` i trykt orden.
  Skeln tydeligt mellem hovednummer og tillæg. Dokumentér numre uden
  fund i journalen. Bevar `status="incomplete"` ved udvalg.
- Ved et samlet årgangsfacsimile bruges én kilde og gennemgående
  billedpositioner, også når KB leverer separate PDF'er. Fx har
  Fædrelandet 1834 `facsimile="1834-faedrelandet" facsimile-pages-num="112"`
  på `workhead/source`. Nr. 2 begynder på `008.jpg`, dvs. facsimileside 9.
  Læg nummerets startside minus én til lokale, enbaserede billednumre.
  Omregn også ældre henvisninger og kontrollér hvert sideskift.
- Kun ved særskilte facsimiler pr. nummer oprettes en `workhead/source` pr. anvendt kilde med entydigt
  lokalt id, permanent link, facsimile-id og sidetal. Vælg den eksplicit
  på teksten med `in`. Fx kan kilden for nr. 189 fra 1848 få
  `id="nr189" facsimile="1848-faedrelandet-189" facsimile-pages-num="4"`
  og teksten `<source in="nr189" issue="189" facsimile-pages="1-4"/>`.
  Bevar eventuelle særskilte tekstlinks. Kontrollér at billedtællingen
  starter forfra ved kildeskift. En årsfil kræver ingen ny sammenføjet PDF.
- Ældre enkeltfiler som `1848-faedrelandet-189.xml` (#2777) er kilder
  ved sammenlægning. Flyt alle eksisterende bidrag i det behandlede år,
  også andre genrer, ind i deres nummersektioner. Bevar tekst-id'er,
  metadata, kommentarer, korrektur, links og facsimiler. Afstem id'er og
  indhold før og efter. Erstat de gamle nummerreferencer i hovedværket
  med årsreferencen og fjern overførte nummerfiler i samme ændring.
  Kontrollér indgående værklinks og referencer, så intet peger på en
  fjernet fil. Lad andre år stå urørt.
- Registrér trykt `source/@issue`, fuld udgivelsesdato i `dates/published`,
  trykte sider og faktiske `facsimile-pages`. Bevar spaltehenvisninger
  efter værkets praksis. Brug aldrig spaltenumre som billedpositioner.
  Kør `node tools/find-variant-candidates.js VÆRKFIL` på årgangen. Gennemgå
  også anonyme bidrags træffere hos andre digtere mod hele tekster og kilder.
  Kontrollér ophav, oversætter, genoptryk og varianter. Følg XML-guidens
  id-regler for anonyme bidrag og AGENTS.md for førstetryk og originaler.
  Brug `$add-translation-original` ved alle mulige oversættelser og
  bearbejdelser. Afstem hele bindets arbejdsliste ved afleveringen,
  også de bidrag hvor trykket kun oplyser forfatterens navn.
- Følg fortsættelser bagud og fremad, også hen over nytår. Bevar hvert
  afsnit under udgivelsesnummeret og forbind med `series-prev` til det
  foregående tekst-id. Buildet supplerer modsat retning. Kontrollér
  afsnitstal, signaturer og tekstovergange. Hvis naboen uden for perioden
  endnu ikke er registreret, dokumentér nummer, dato og kilde til senere
  sammenkædning. Undgå opdigtede mål og spring over manglende led.

## Bidrag i flere dele

Læs seriens fællesindledning og sammenhold de enkelte dele på tværs af
numre, før du fordeler overskrifter, prosa, mottoer og digte. En indledning
kan forklare, hvem der har skrevet mottoerne, og hvad de hører til.

- Registrér en selvstændig fællesindledning og de enkelte digterportrætter
  som hver sin `<text>`. Angiv introduktionens forfatter som ophav og den
  portrætterede digters person-id i `<keywords>`.
- Knyt hvert `<epigraph>` til den tekst, det indleder. Hvis mottoet hører
  til portrættet, skal dets kildehenvisning også stå dér. Kontrollér især
  overgangen til det første digt.
- Følg [Prosaafsnit](../../../docs/xml-work-format.md#prosaafsnit).
  Kontrollér afsnitsgrænser, førstelinjeindryk og ekstra lodret afstand
  hver for sig mod trykket, også efter overskrifter og ved sideskift.
- Bevar nummeret som øverste sektion. Brug `<section level="2">` til
  undersektioner og `<section level="3">` til næste niveau. Kontrollér i
  den byggede indholdsfortegnelse, at underoverskrifterne er mindre, og
  at næste nummer igen står på øverste niveau.

## Aflevering

Afstem antal forventede, gennemgåede og manglende numre, tillæg og sider.
Redegør særskilt for nye og eksisterende bidrag, fravalg og åbne forbindelser.
Gennemfør begge korrekturgennemgange med selvstændig anden kontrol.
Kontrollér navigation mellem hovedværk, nummer, tekst, facsimile og
fortsættelser. Kør `npm run check-facsimiles` og `make test` før PR.
Følg værkvejledningens PR-krav. Henvis med `Fixes` til den løste delopgave
og referér til hovedissuet uden at lukke det. Beskriv dokumenterede
kildehuller præcist. Meld aldrig en delvis gennemgang som fuld dækning.
