# Korrektur mod facsimile

Denne vejledning beskriver en praktisk arbejdsgang for agenter, der skal
færdiggøre eller kontrollere en transskription mod et facsimile. Den supplerer
de redaktionelle principper i `docs/kalliope-masterplan.md` og formatreglerne i
`docs/xml-work-format.md`.

Målet er ikke blot en tekst uden oplagte OCR-fejl. Resultatet skal bevare
kildens ordlyd, verslinjer, strofer, overskrifter, tegnsætning og relevante
typografiske træk og samtidig være gyldigt Kalliope-XML.

## To korrekturgennemgange før færdigstatus

En PDF-import er en kladde med `status="incomplete"`, indtil to fulde,
side-for-side-gennemgange mod facsimilet er afsluttet. `txt2xml` tildeler aldrig
kvalitetsmærker. Producentens første gennemgang må tilføje
`korrektur1,kilde,side`, men værket forbliver `incomplete`.

Den anden gennemgang udføres af en anden model eller session, som læser alle
relevante sider uden selv at redigere XML. Editoren retter reviewerens fund;
revieweren genkontrollerer rettelserne, så fund går fra `fixed` til `verified`.
Et fund, der blot er rettet, er ikke afsluttet.

Slutcheckpointet blokerer, hvis en side er gennemgået af producenten, et fund
er `open` eller `fixed`, en OCR-, side-, strofe- eller indrykningskandidat ikke
er vurderet mod facsimilet, eller XML-/repositorytests ikke består. Først når
checkpointets krav er opfyldt, tilføjes `korrektur2`, værket sættes til
`complete`, og reviewerens modelattest registreres efter
`docs/xml-work-format.md`.

## Grundregel

Basér facsimiler på farveudgaven, når den findes til den valgte kilde. Brug kun
sort-hvid-udgaven, når der ikke findes en farveudgave. Kontrollér ved skift af
PDF, at sidetal, siderækkefølge, kildeintervaller og `pb/@facs` stadig passer.

Facsimilet er facit. OCR, eksisterende transskriptioner, metadata og kendskab
til en strofeform er hjælpemidler, ikke selvstændige tekstvidner.

Kontrollér også hele trykket for rettelsesark. Et fundet ark skal registreres i
`<workhead>`, og alle relevante rettelser skal indføres med
`<!-- Rettelsesark: rettet] trykt -->` ved tekststedet. Arket må
ikke oprettes som en selvstændig tekstpost. Se `docs/xml-work-format.md`.

En ny tekstforekomst må ikke oprettes ved at kopiere brødteksten fra en anden
udgave eller variant. Opret først et kildebaseret udkast fra det aktuelle
facsimile og frisk OCR. Brug derefter eksisterende transskriptioner til
sammenligning og relationsfinding. Ordlyd, tegnsætning, linje- og
strofegrænser, indrykning, overskrifter, noter, sideskift og typografi må aldrig
overføres fra varianten uden selvstændig kontrol mod det aktuelle facsimile.

En usædvanlig form eller stavemåde må ikke rettes, blot fordi den ser
mistænkelig ud. Hvis facsimilet tydeligt har formen, skal den bevares. Hvis
læsningen ikke kan afgøres forsvarligt, skal usikkerheden synliggøres i stedet
for at blive skjult med et gæt.

## Løbende strofer i `<wrap>`

En trykt strofe i løbende sats er ikke én verslinje. Helværksanalysen
registrerer derfor `<wrap>` særskilt som `run_in.units`, med førstelinjeindryk
og ét tekstfragment per fysisk facsimileside. Et sideskift i et ord forbliver
inde i ordet. Analysen udsender en `run_in_structure_review`-kandidat;
en tom liste med observerede verslinjer dokumenterer ikke disse strofer.

Når helværksanalysen får en TSV-mappe, matcher den desuden hvert sidefragment
mod sammenhængende fysiske OCR-linjer i `run_in.geometry`. Matchningen følger
sidens rækkefølge og genbruger ikke linjer til flere strofer. Rapporten angiver
valgt OCR-pass, linjebokse, faktisk matchet linjetal og konkurrerende placeringer
eller pass med forskelligt linjetal. Manglende og tvetydige match kræver manuel
kontrol. OCR-geometrien erstatter ikke den uafhængige visuelle optælling.
Indlejrede tekster ejer deres egne digtblokke og tælles ikke igen under
hovedteksten; deres sideskift føres videre til hovedtekstens efterfølgende blokke.

Ved slutcheckpointet kræver hver sådan blok desuden
`visual_run_in_units` i sin uafhængige visuelle strukturkontrol. Listen følger
XML'ens stroferækkefølge og har `unit_index`, `indentation` og `segments`.
Hvert segment skal angive `facsimile`, et positivt heltal i
`physical_line_count` samt kildekontrollerede `first_text` og `last_text`.
Optæl de faktisk trykte satslinjer på billedet, ikke moderne vers rekonstrueret
fra skråstreger. Udelad kustoder og sidehoveder. En strofe, der krydser et
sideskift, har særskilte linjetal og ordankre på begge sider.

Kontrollen sammenholder strofer, indryk og sidefragmenter med XML og afviser
manglende poster og tomme linje-/ordankre. Den attesterer ikke selve den
visuelle optællings rigtighed; den skal dokumenteres med direkte
facsimilekontrol. Den almindelige verslinjegeometri må fortsat ikke bruges som
bevis for `<wrap>`-indhold, som dens linjemodel ikke matcher.

## 1. Afgræns arbejdet

Læs altid `AGENTS.md`, `docs/style-guide.md` og den specialdokumentation, som
stilguiden henviser til, før der ændres filer.

Fastlæg derefter:

- hvilken fysisk udgave der transskriberes
- hvilke trykte sider og PDF-sider der hører til teksten
- hvordan trykte sidetal mappes til facsimilesider
- hvilke XML-filer og forfatterregistre der skal ændres
- om arbejdet tilhører en eksisterende PR-branch

Kontrollér både første og sidste relevante side direkte. Et angivet sideinterval
kan være forkert, og en tekst kan fortsætte på næste side uden ny overskrift.

Hvis det almindelige arbejdstræ indeholder andre ændringer, så brug en separat
worktree til en selvstændig dokumentations- eller værktøjs-PR. Bland aldrig en
tekstkorrektur med uvedkommende ændringer.

## 2. Lav et sideinventar

Ingen side må forsvinde mellem OCR og korrektur. Lav derfor en midlertidig liste
over alle relevante sider med mindst:

- trykt sidetal
- PDF-side eller billedfil
- facsimilebilledets stabile filnavn, fx `019.jpg`
- tekst eller afsnit
- første og sidste synlige verslinje
- status for strukturkontrol
- status for tekstkontrol
- eventuelle tvivlstilfælde

Listen er arbejdsdata og skal normalt ikke committes. Den skal gøre det muligt
at se, om hver side faktisk er blevet behandlet.

## 3. Kontrollér strukturen før enkeltordene

Begynd med en visuel gennemgang af facsimilet uden at stole på den eksisterende
XML-opdeling. Registrer:

- tekstens begyndelse og slutning
- titler, undertitler og deloverskrifter (brug standardtitelfelterne.
  `<titleblock>` er forbeholdt komplekse titelopsætninger med flere linjer og
  flere skriftstørrelser i tryk før 1800)
- strofegrænser og ekstra blanklinjer
- nummererede og unummererede strofer
- skillelinjer, signaturer og andre ikke-verslinjer
- indrykninger og centrerede linjer
- sideskift midt i en strofe

Et blankt mellemrum i trykket er redaktionel information. Det må hverken
fjernes, fordi nabostrofer har samme rimskema, eller tilføjes alene ud fra en
formodet strofeform.

### Prosaafsnit

Kontrollér hvert prosaafsnit visuelt mod facsimilet i begge
korrekturgennemgange. Gennemgå afsnitsgrænser, førstelinjeindryk og afstanden
mellem afsnit hver for sig. Kontrollér også afsnit uden indryk, herunder
første afsnit efter en overskrift; overfør ikke automatisk naboafsnittenes
indryk.

En blanklinje skal svare til ekstra lodret afstand i trykket. Et almindeligt
afsnitsskift med førstelinjeindryk må ikke få tilføjet en blanklinje, og en
blanklinje må ikke erstatte et trykt indryk. Gennemgå både eksisterende
blanklinjer og steder, hvor trykkets afstand eller indryk mangler i XML.

Følg kodningen i `docs/xml-work-format.md`: ét sammenhængende afsnit pr.
XML-linje med indledende mellemrum for dokumenterede førstelinjeindryk.
Trykte linjeombrydninger og sideskift inde i et fortsat afsnit må ikke skabe
nye afsnit eller ekstra afstand. OCR-opdelingen må ikke være styrende.
Registrér fund i det eksisterende fundregister. Strofe- og indrykningsanalyser
for digte dokumenterer ikke, at prosaen er kontrolleret.

### Regelmæssige strofeformer

**Kør altid strofeanalyseværktøjet, når strofelængder eller strofegrænser
skal vurderes eller rettes.** Visuel læsning, manuel linjetælling og den
eksisterende XML-opdeling kan ikke erstatte dette trin.

Kør fra repositoryets rod:

```sh
node .agents/skills/pdf-to-kalliope/scripts/analyze-whole-work.js fdirs/<digter>/<værk>.xml > /tmp/strofeanalyse.json
jq --arg id '<tekst-id>' '.poems[] | select(.text_id == $id) | {stanza, candidates}' /tmp/strofeanalyse.json
```

Hvis OCR-geometri er tilgængelig, angives dens TSV-mappe som andet argument
til `analyze-whole-work.js`. Vurder værktøjets forslag om manglende eller
overflødige strofegrænser mod facsimilet, også ved sideskift. Et sideskift er
ikke i sig selv belæg for, at en strofe fortsætter; en blanklinje mellem
strofer kan være skjult dér. Registrér værktøjets forslag og begrund den
endelige afgørelse. Ved usikkert belæg skal usikkerheden fremgå.

Efter en rettelse køres analysen igen på den ændrede XML. Kommandoen
`npm run poetic-form -- <tekst-id>` kan supplere med rim og metrik, men dens
strukturdel tæller den eksisterende XML-opdeling og erstatter ikke
strofeanalyseværktøjets forslag til grænser.

Når facsimilet har bekræftet en regelmæssig strofeform, kan linjetælling bruges
som en stærk kontrol. En ottave skal eksempelvis have otte verslinjer, men det
beviser ikke, at en indledning eller paratekst i samme bog også består af
ottaver.

Find også digtets dominerende strofemønster. Hvis næsten alle strofer har fire
verslinjer, skal enhver strofe med eksempelvis én, tre, fem eller otte linjer
behandles som en konkret korrekturkandidat. Det gælder også, selv om alle ord
allerede stemmer med OCR'en. En ekstra blanklinje kan splitte en firlinjet
strofe i `1 + 3`, mens en manglende blanklinje kan samle to strofer til én på
otte linjer. De to fejl kan ligge tæt på hinanden og derfor se ud som en enkelt
flyttet strofegrænse.

Lav derfor en afvigelsesliste for hvert regelmæssigt digt eller nummereret
afsnit:

- optæl verslinjerne mellem alle blanklinjer
- bestem den dominerende strofelængde ud fra de sikre strofer
- flag alle afvigende længder og alle steder uden blanklinje mellem to
  forventede strofer
- undersøg nabostrofer samlet, da en forkert grænse ofte giver komplementære
  afvigelser
- kontrollér hver kandidat visuelt i facsimilet, før XML'en ændres

En markant afvigelse kræver tydeligt belæg i facsimilet. Den må ikke accepteres
alene, fordi den eksisterende transskription eller OCR har en blanklinje på
stedet.

Kontrollér maskinelt:

- at alle strofeoverskrifter forekommer i ubrudt rækkefølge
- at hver strofe har det forventede antal verslinjer
- at ingen overskrift er blevet hængende ved den foregående strofe
- at en manglende overskrift ikke har dannet en dobbeltstrofe

Linjetælling finder strukturfejl, som en almindelig OCR-sammenligning ikke ser.
En korrekt tekst kan stadig være opdelt forkert.

Slutkontrollen skal bruge helværksanalysen fra den endelige XML og OCR-geometri
fra facsimilesiderne. Hver kandidat i rapporten skal forbindes med en særskilt
afsluttet registrering, som beskriver afgørelsen og angiver den kontrollerede
facsimileside. Et samlet antal »gennemgåede kandidater« er ikke tilstrækkeligt.
Der skal også være en selvstændig visuel registrering af strofelængderne for
hvert digt, inklusive digte uden maskinelle kandidater.
Ændres XML efter analysen, skal rapporten og registreringerne opdateres før
værket kan godkendes.

Strofeanalysen afprøver desuden plausible ensartede strofelængder mod hele
digtet. Hver hypotese vurderes efter, om alle verslinjer dækkes uden rest, hvor
mange eksisterende grænser der bevares, hvor mange grænser der skal fjernes
eller tilføjes, og hvor mange intakte strofer der allerede støtter mønstret.
Resultatets `uniform_pattern_hypotheses` viser de bedst rangerede forslag og de
konkrete grænseændringer. En global hypotese bruges kun, når den har tydelig
afstand til næstbedste forslag; kandidaterne skal stadig kontrolleres visuelt.

Ved sideskift skal optællingen fortsætte på tværs af siden. Afgør ud fra
facsimilet, strofeformen og den løbende tekst, om den første linje på den nye
side fortsætter en strofe eller begynder en ny. En ny fysisk side er ikke i sig
selv en strofegrænse.

### Registrér alle interne sideskift

Ved en komplet PDF-transskription skal alle fysiske sideskift inde i de
inkluderede tekstkroppe bevares semantisk med `<pb>`. Markøren står ved
begyndelsen af den nye kildeside:

```xml
Sidste verslinje på side 11
<pb n="12" facs="019.jpg"/>Første verslinje på side 12
```

`n` er den nye sides trykte nummer eller betegnelse. Det kan udelades på en
unummereret side. `facs` er altid obligatorisk og er filnavnet på den samme
facsimileside uden sti. Kalliopes genererede sidebilleder er nulbaserede:
PDF-side 20 svarer derfor til `019.jpg`. Aflæs filnavnet i sideinventaret; udled
det ikke af det trykte sidetal.

Placér `<pb>` præcis før det første transskriberede tegn eller inline-element på
den nye side. Hvis sideskiftet falder inde i en verslinje, en prosasætning, et
ord, en note eller et andet sammenhængende tekstforløb, skal markøren stå inline
på det nøjagtige sted. Ved et skift mellem verslinjer eller strofer sættes den
foran første tekst på den nye side og aldrig på en selvstændig XML-linje.
Markøren må ikke skabe eller fjerne en verslinje, blanklinje, strofe eller et
prosaafsnit.

Der indsættes ikke en markør alene ved begyndelsen eller slutningen af hver
`<text>`; tekstens sideinterval ligger fortsat i `<source pages="...">`. Et værk,
hvor alle tekster står på én side, kan derfor være fuldt sideopmærket uden at
indeholde nogen `<pb>`.

Sideintervallet skal skrives med fulde endepunkter, fx `102-108`, ikke
`102-08`, og skal være lukket og ikke-faldende. Inden for hver tekstpost skal
arabiske `pb/@n` være ikke-faldende. Sidetallet kan begynde forfra ved en ny
tekstpost, når kilden har selvstændig paginering. De numeriske
`pb/@facs`-filnavne skal være ikke-faldende inden for samme facsimilekilde; der
må gerne være spring mellem markørerne. I ældre værkfiler med flere kilder
begynder en ny rækkefølge, når tekstens `source/@in` skifter. Uden
`source/@in` gælder én rækkefølge for hele værket. Romertal i `n` ignoreres af
den maskinelle rækkefølgekontrol.

En konkret tekst med en dokumenteret pagineringsafvigelse kan bruge
`ignore-tests="pagebreak-count"`, hvis det lovlige sideinterval ikke bestemmer
antallet af interne markører. Undtagelsen fritager kun for antalskontrollen og
må aldrig skjule et ulovligt `pages`, en manglende `facs`, forkert placering
eller faldende markørværdier.

Når alle inkluderede tekstkroppe er kontrolleret, skal værkets `<workhead>`
indeholde:

```xml
<pagebreaks/>
```

Elementet erklærer, at registreringen er komplet; det erklærer ikke, at der
findes mindst ét sideskift. En ældre fil uden `<pagebreaks/>` har ukendt status.
Følg `docs/xml-work-format.md` for den fulde XML-kontrakt.

Kontrollér nummerering på hvert hierarkisk niveau for sig. Et langt digt kan
eksempelvis have romertal som hovedafsnit og arabertal som underafsnit, så
rækken `I.`, `1.`, `2.` ikke nødvendigvis er en OCR-fejl. Omvendt er et spring
fra `3.` til `8.` et stærkt signal om manglende underafsnit. Sammenlign både
tegnformen og den lodrette afstand over og under hvert nummer med facsimilet;
OCR forveksler ofte `I` og `1` og mister let korte, centrerede nummerlinjer.

### Layout i XML

Strofeoverskrifter og andre trykte linjer, som ikke er vers, skal markeres efter
`docs/xml-work-format.md`. En centreret strofeoverskrift kan eksempelvis være:

```xml
<nonum><center>XLII.</center></nonum>
```

En trykt, centreret vandret skillelinje skrives som `---` på en selvstændig
linje med en tom linje både før og efter. `build-static` omsætter denne notation
til det korrekte skilleelement. Denne notation gælder kun en intern skillelinje:
Et ornament efter digtets sidste vers transskriberes aldrig og må derfor ikke
stå som `---` eller som anden markup umiddelbart før `</poetry>`. Andre trykte
dekorationer kan være en centreret
`<nonum>`-linje eller et eksisterende, passende skilleelement. Følg mønstret i
repositoryet; lad ikke en overskrift eller dekoration stå som en almindelig
verslinje.

Kontrollér antal og placering i trykket. To rækker med én og to stjerner
er ét ornament. Brug [trestjernede ornamenter](xml-work-format.md#trestjernede-ornamenter)
med den trykte variant og præcis én blanklinje på hver side af gruppen.
Bevar enkeltstjerner, andre antal, signaturer og fodnotetegn. Kontrollér
lokale afstandsundtagelser mod den angivne facsimile.

Ved dramatik følges også [vejledningen om talere, regi og rollelister](dramatiske-tekster.md).

## 4. Brug flere OCR-pass som kontrol

Undersøg først PDF'en med `pdfimages -list`. Udtræk de indlejrede sidebilleder,
når der er ét sikkert helsidesbillede pr. relevant PDF-side, og opløsningen er
tilstrækkelig. Render ellers siderne i en fast, læsbar opløsning med
`pdftoppm`. Repositoryets facsimileværktøjer og indstillinger er beskrevet i
`README.md`.

Antag aldrig, at et udtrukket billednummer er lig med det trykte sidetal. Bevar
mappingen mellem trykt side, PDF-side og filnavn i sideinventaret.

Kør gerne OCR med flere layoutstrategier, eksempelvis Tesseract med forskellige
PSM-værdier. Disse tre pass supplerer ofte hinanden:

- `--psm 3`: automatisk sideopdeling
- `--psm 4`: én kolonne med tekstområder i varierende størrelse
- `--psm 6`: én ensartet tekstblok

Gem OCR-resultaterne i en tydeligt afgrænset scratch-mappe. De må ikke ende i
PR'en.

OCR-værktøjers blanklinjer er særligt upålidelige. De kan opstå inde i en
strofe, når en kort eller indrykket verslinje registreres som en ny tekstblok,
og de kan forsvinde mellem to strofer. Brug derfor OCR til at sammenligne
ordlyd og finde kandidater, men udled ikke strofegrænser direkte af OCR'ens
plain-text-output.

### Sammenlign uden at normalisere kildeteksten

En midlertidig sammenligning må gerne normalisere kopier af linjerne for at
finde kandidater. Den kan eksempelvis ignorere:

- XML-tags
- forskelle mellem apostroftegn
- mellemrum omkring tegnsætning
- OCR-støj i sidemargener
- kendte OCR-varianter af `æ`, `ø` og `å`

Normaliseringen må kun bruges til søgning og justering. Den publicerede tekst
skal fortsat gengive facsimilets historiske ortografi og tegnsætning.

Prioritér steder, hvor flere OCR-pass er enige om en afvigelse fra XML. Husk
dog, at flere pass fra samme OCR-motor kan dele den samme fejl. Konsensus gør et
sted vigtigt at undersøge; den afgør ikke læsningen.

### Pas på forskudte linjer

Sammenligning linje for linje kan komme ud af takt ved:

- sidehoveder og sidetal
- strofeoverskrifter
- en overset eller dobbelt OCR-linje
- sideskift midt i en strofe
- skillelinjer og signaturer

Brug derfor et begrænset søgevindue omkring den forventede position, og
kontrollér altid første og sidste match på hver side. En lav samlet fejlafstand
er ikke bevis for, at linjerne er korrekt justeret.

## 5. Læs hver side direkte

OCR-kandidatlisten er et supplement til, ikke en erstatning for, en fuld
sidegennemgang. Læs hver relevant side og sammenhold den med XML'en.

Kontrollér særskilt:

- hvert ord og hver bøjningsendelse
- store og små begyndelsesbogstaver
- historiske stavemåder
- apostroffer og accenttegn
- punktum, komma, kolon og semikolon
- spørgsmålstegn og udråbstegn
- bindestreger, tankestreger og ellipser
- åbnende og lukkende anførselstegn
- kursiv, spatiering og anden fremhævelse
- indrykninger, centrerede linjer og signaturer
- at hvert internt sideskift har en korrekt placeret `<pb>` med det rigtige
  `facs`-filnavn

Tegnfejl er ofte sværere for OCR end ordfejl. Et pass kan gengive alle bogstaver
rigtigt og stadig miste en tankestreg, vende et anførselstegn eller forveksle
spatiering med almindelige mellemrum.

Typografikontrollen skal registreres som sin egen kandidatkontrol i det frosne
review-checkpoint. Den udføres side for side direkte på facsimilet: kursiv
afmærkes med `<i>`, og spatieret tekst med `<w>`. OCR uden typografiske fund er
ikke i sig selv et bestået resultat, fordi almindelig OCR typisk flader begge
dele ud. Checkpointet må derfor ikke oprettes uden en afsluttet
`typography`-kontrol, heller ikke når kontrollen ender med nul fund.
Hver side i JSONL-inventaret skal desuden have
`"typography_status":"reviewed"` og en konkret `typography_disposition`, så én
samlet afkrydsning ikke kan stå i stedet for sidevis kontrol.

Zoom ind på tvivlsomme steder. Afgør dem ikke ud fra moderne sprogbrug. En
mærkelig, men tydeligt trykt læsning skal bevares.

## 6. Kør målrettede maskinkontroller

Efter den manuelle gennemgang bør filen undersøges for almindelige OCR-rester.
Tilpas søgningerne til XML'en, så tags ikke giver unødig støj. Nyttige kandidater
kan blandt andet være:

```shell
rg -n '«[^«»]*«|\*|[[:alpha:]]\.[[:alpha:]]|[[:alpha:]]- ' path/to/work.xml
rg -n '[[:space:]]+$' path/to/work.xml
```

Søg desuden efter:

- cifre midt i ord
- enkeltstående symboler fra OCR
- mellemrum midt i ord
- identiske nabolinjer
- usandsynlige punktummer midt i ord
- ens åbnende anførselstegn i begge ender af et citat
- rester af sidehoveder og sidetal

Kør repositoryets OCR-kandidatrapport:

```shell
npm run report-ocr-candidates
```

Rapporten viser kandidater, ikke sikre fejl. Hvert fund skal vurderes mod
facsimilet.

## 7. Validér XML og repository

Før ændringen afleveres eller publiceres:

```shell
xmllint --noout path/to/work.xml
git diff --check
npm test -- --runInBand
```

Kør også en domænespecifik kontrol af strofeantal, stroferækkefølge og
verslinjer pr. strofe, når formen tillader det. En lille midlertidig parser er
ofte mere pålidelig end manuel optælling i et langt værk.

Sammenhold desuden sideinventaret med XML'en og kontrollér, at:

- hvert internt sideskift i en inkluderet tekst har præcis én `<pb>`
- ingen `<pb>` er indsat blot ved begyndelsen eller slutningen af en tekst
- alle `<pb>` har en ikke-tom `facs`-attribut med det korrekte filnavn
- `n`, når den findes, er den trykte sidebetegnelse og ikke PDF-siden
- arabiske `n`-værdier og numeriske `facs`-filnavne er ikke-faldende gennem
  værket; spring er tilladt
- `<workhead>` indeholder `<pagebreaks/>`, når kontrollen er fuldført

Hele testsuiten skal bestå før PR-oprettelse. Tjek til sidst `git status --short`
og bekræft, at kun de tilsigtede filer er med.

## 8. Ryd op og aflever

Fjern genererede sidebilleder, OCR-filer, beskæringer og sammenligningsrapporter
fra arbejdstræet. Kontrollér den præcise scratch-mappe før sletning; slet aldrig
via en bred eller uafklaret sti.

Afleveringen skal oplyse:

- hvilke trykte sider der er gennemgået
- om hele teksten er læst direkte mod facsimilet
- hvordan strofer og overskrifter er valideret
- hvordan sideskift, `facs`-filnavne og `<pagebreaks/>` er valideret
- hvilke automatiske kontroller der er kørt
- om der findes uløste læsninger
- hvilke filer der er ændret
- om ændringerne er committet eller kun ligger lokalt

Hvis repositoryet kræver brugerens gennemlæsning før commit eller push, skal
arbejdet stoppe dér. En besked om, at teksten er færdig, er ikke i sig selv en
godkendelse til at publicere den.

## Afsluttende kontrolliste

- [ ] Alle relevante sider er registreret og gennemgået.
- [ ] Første og sidste tekstlinje stemmer med facsimilet.
- [ ] Strofegrænser følger trykket, også ved uregelmæssige former.
- [ ] Alle prosaafsnits grænser, førstelinjeindryk og indbyrdes afstand er
      visuelt kontrolleret mod facsimilet i begge korrekturgennemgange;
      blanklinjer svarer til trykkets ekstra lodrette afstand.
- [ ] Alle interne sideskift er markeret med præcist placerede `<pb>`.
- [ ] Hver `<pb>` har korrekt `facs`; `n` følger den trykte sidebetegnelse.
- [ ] `<workhead>` indeholder `<pagebreaks/>`, også når der ikke findes `<pb>`.
- [ ] Regelmæssige strofer har korrekt linjeantal og ubrudte overskrifter.
- [ ] Overskrifter og dekorationer tælles ikke som verslinjer.
- [ ] Historisk ortografi og tegnsætning er bevaret.
- [ ] Kursiv, spatiering, indrykning og signaturer er kontrolleret.
- [ ] Alle OCR-kandidater er afgjort mod facsimilet.
- [ ] XML validerer, og hele testsuiten består.
- [ ] Scratch-filer er fjernet.
- [ ] PR'en indeholder kun den aftalte ændring.

### Fysiske tekstfragmenter ved flerspaltet tryk

OCR-rækkefølge og XML-versrækkefølge er forskellige identiteter. Geometriværktøjerne
bevarer `source_verse_line` og en dokumenteret `reading_order`. Ved avisspalter
kan `prepare-poetry-geometry.js` og `analyze-whole-work.js` modtage et tredje
argument med et visuelt verificeret fragmentmanifest. Hvert fragment angiver
`page`, `id`, `order` og `window: [left, top, right, bottom]` i de originale
OCR-koordinater. Manifestet hører til korrekturens scratchmateriale.

Ord fra sammenflettede OCR-rækker fordeles kun ved entydig placering inden for
et fragment; rå ordkoordinater bevares. Ufordelte ord, ufuldstændig dækning og
fragmentovergange kræver særskilt visuel afgørelse. Et kolonnehop kan ikke
måle et strofemellemrum. Indryksbaseline beregnes særskilt for hvert fysisk
fragment og hver logisk sektion. Et manifest er ikke en korrekturattest.

## Udeladte bidrag

Følg afsnittet »Udeladte bidrag i ufuldstændige værker« i
`docs/xml-work-format.md` ved manglende facsimilesider eller bidrag,
som redaktøren har bedt om at udelade. Kun redaktøren afgør ophavsret.
Agenten skal ikke undersøge rettigheder. Fortsæt med alle øvrige selvstændige,
komplette tekster. Begge korrekturer kræves. Importen kan afleveres i en
mergeklar PR med `status="incomplete"` og særskilt opfølgning. Følg redaktørens
anvisninger om facsimiler frem for generelle krav om fuld synkronisering.
Hvis ingen tekst kan publiceres, dokumenteres blokeringen i en draft-PR.
