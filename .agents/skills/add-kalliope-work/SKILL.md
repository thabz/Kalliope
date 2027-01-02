---
name: add-kalliope-work
description: Indsæt et nyt værk på Kalliope, kontrollér struktur, tekst, metadata, kilder og referencer, og aflever arbejdet som en pull request med en præcis statuscheckliste. Brug når en bruger beder om at tilføje, indsætte eller importere et nyt værk; ved komplette scannede PDF'er bruges også pdf-to-kalliope.
---

# Indsæt nyt værk på Kalliope

Indsæt et nyt værk ensartet, kildebaseret og valideret, og gør det resterende
menneskelige arbejde konkret og let at finde i pull requesten.

## Faksimilens ophav

Kontrollér hver PDF fra første side, før omslag og krediteringssider
eventuelt udelades. Se også skanningsmetadata. Registrér dokumenteret
ophav i `source/@facsimile-by` efter `docs/xml-work-format.md`.
Kontrollér forslag fra `tools/facsimile-credits` mod kilden. Vært og
uploader er ikke i sig selv belæg. Værknoten dannes automatisk.

## Ansvar og afgrænsning

Løs selv alt, der kan afgøres pålideligt ud fra repositoryets struktur, den
angivne kilde, klare bibliografiske oplysninger eller maskinel validering.
Gæt ikke ved redaktionelle eller filologiske tvivlsspørgsmål.

Når kilden er en scannet PDF, skal `$pdf-to-kalliope` også bruges. Dens
krav styrer PDF-inventar, OCR, transskription, facsimilekontrol og korrektur;
denne skill styrer den generelle værkindsættelse, PR-checklisten og den tydelige
overdragelse til brugeren.

Brug `$add-translation-original`, så snart et bidrag kan være oversat eller
bearbejdet, og når en originaltekst indsættes. Afstem alle kandidater og
redegør for uløste tekster efter skillens tjekliste. Dens krav styrer
identifikation, versionsvalg, kildeprioritering og den præcise
oversættelsesrelation.

Følg repositoryets aktuelle `AGENTS.md`. Aflever et nyt værk i en ny eller
eksisterende PR. Brugeren gennemgår ændringerne i PR'en.

## 1. Undersøg repositoryet før ændringer

1. Læs `AGENTS.md`, `docs/style-guide.md` og
   `docs/alle-danske-digtere.md`.
2. Læs mindst `docs/xml-work-format.md` og de yderligere specialdokumenter,
   som stilguiden henviser til for den konkrete kilde og ændring. Ved
   transskription læses også `docs/facsimile-korrektur.md`,
   `docs/ocr-korrektur-laerebog.md` og `docs/kalliope-masterplan.md`; ved links
   til Det Kgl. Bibliotek læses `docs/kb-digital-links.md`.
3. Kontrollér `git status --short`, eksisterende person- og værk-id'er samt om
   værket allerede findes som udgave, variant eller ufærdig import.
4. Find mindst ét og helst flere aktuelle værker, der strukturelt ligner det
   nye værk. Brug dem som reference for filplacering, filnavne, XML-struktur,
   metadata, titelblad, indholdsfortegnelse, digt- eller dramastruktur, noter,
   kildeangivelser og øvrige Kalliope-konventioner.

Brug de genererede korpusdata efter reglerne i `AGENTS.md` til brede opslag og
audit. Gå til konkrete XML-filer, når kilde-XML eller sammenlignelig markup er
nødvendig. Dokumentation og validering har forrang for tilfældig ældre praksis.
Opfind ikke et nyt format, når repositoryet allerede har en etableret løsning.

## Eksterne kildehenvisninger

Vis eksterne kildehenvisninger med Kalliopes krøllede kildeikon `↬`, aldrig
som tekstlinks. Brug `source/@href` til tekstens kilde; i en selvstændig
historisk eller tekstkritisk note står citationen som tekst efterfulgt af
`<a href="https://example.org/digitalisering">↬</a>`. Interne tekstlinks er tilladt.
Link aldrig direkte til digte på eksterne hjemmesider, heller ikke med et ikon.
Indsæt digtet på Kalliope og link internt, eller giv en bibliografisk henvisning
til en trykt kilde. Et link til digitaliseringen af den trykte kilde må vises
med kildeikonet. Dette gælder også originaltekster til oversættelser.

## 2. Indsæt og kontrollér værket

Tilpas arbejdet til kilden og værktypen, men gennemfør alt relevant arbejde:

- opret korrekt mappe- og filstruktur;
- indsæt hele den relevante tekst og den semantiske struktur;
- bevar historisk ordlyd, tegnsætning, verslinjer, strofer og understøttet
  typografi efter kilden;
- kontrollér hvert prosaafsnits grænser, førstelinjeindryk og afstand til
  naboafsnit visuelt mod facsimilet; bevar trykkets struktur, og indsæt kun
  blanklinjer, hvor trykket viser ekstra lodret afstand. OCR-opdelingen må ikke
  styre strukturen; se `docs/xml-work-format.md` og
  `docs/facsimile-korrektur.md`;
- adskil altid digtets afsluttende forfatter- eller oversættersignatur fra
  teksten med én blank XML-linje. Ved flerlinjede signaturer sættes blanklinjen
  før hele signaturblokken; behold linjerne i blokken samlet og bevar
  signaturens placering og typografi. Kontrollér også centrerede signaturer
  og signaturer uden `<right>`;
- markér Kalliopes egne redaktionelle noter og fodnoter med `editorial="true"`,
  også forlægsangivelser og oversættelseshenvisninger. Attributten kombineres
  med en eventuel `type`; tilføj den ikke til kildens trykte noter eller ved
  ukendt ophav. Se `docs/xml-work-format.md`;
- opret eller opdatér værkmetadata og nødvendige personmetadata;
- kontrollér titel, forfatter, udgivelsesår, forlag eller trykkested, bind og
  andre bibliografiske oplysninger mod kilden;
- transskriber titelbladets trykte ordlyd i `<transcription>` på hvert
  `type="titlepage"`-billede efter `docs/xml-work-format.md`;
- tilføj en præcis kildehenvisning og om muligt et stabilt link til den
  anvendte digitalisering eller det anvendte facsimile;
- kontrollér alle interne referencer og id'er, herunder varianter, personer,
  kilder og billeder;
- tilføj relevante personnøgleord i tekstens `<keywords>`, når teksten har en
  dokumenterbar relation til andre digtere eller personer, som allerede findes
  i Kalliope. Slå deres eksisterende person-id op. Gentag ikke personer, der
  allerede er linket i tekstens noter, og opret ikke nye personer som led i
  nøgleordsregistreringen. Følg `docs/keyword-system.md`;
- kør den værkafgrænsede variantkontrol nedenfor og gennemgå kandidaterne;
- formatér og validér med repositoryets aktuelle værktøjer;
- kør hele testpakken før PR-oprettelse, som krævet af `AGENTS.md`;
- gennemgå den endelige diff for åbenlyse OCR-, markup- og
  formatteringsfejl.

Markér ikke en opgave som udført alene fordi filerne bygger. En kontrol er
først færdig, når den faktisk er kørt eller gennemført og resultatet er
vurderet.

### Variantkontrol

Når værkets tekster og førstelinjer er indsat, kør:

```sh
node tools/find-variant-candidates.js fdirs/<digter>/<værk>.xml
```

Værktøjet læser inputværket direkte og søger i det eksisterende JSONL-korpus
hos hver teksts effektive forfatter, også ved antologier med flere digtere.
For anonyme bidrag skal du også gennemgå rapportens særskilte par med
identiske normaliserede førstelinjer hos andre digtere. Sammenhold hele
teksterne og kontrollér kilderne, før du ændrer ophav eller variantlinks.
Der kræves intet build. Se `docs/corpus-dataset.md` for søgegrundlag og
begrænsninger; `--json` giver en maskinlæsbar rapport.

Gennemgå kandidatteksterne, indsæt sikre relationer efter XML-modellen og
dokumentér uafklarede fund og dataproblemer. En kandidatsøgning alene er ikke
en afsluttet variantkontrol. Gentag kontrollen efter ændringer i førstelinjer
eller forfatterangivelser. Kør kun for værket under arbejde, ikke globalt for
korpusset. Eksisterende tekster må ikke bruges som grundlag for at kopiere
transskriptionen fra en anden udgave.

### Redaktionelle noter og PR-overlevering

Tilføj kun redaktionelle noter, når de bidrager med relevant information for
læseren. Noter, der kan stå som en del af overleveringen i PR'en, skal stå i
PR-beskrivelsen og må ikke skrives som noter i værkerne. Det gælder fx
arbejdsstatus, indlæsningsomfang, manglende tekstkontrol og opgaver til senere.

Når en kildebekræftet særhed håndteres med `ignore-tests`, må der ikke
tilføjes en læserrettet note om, at trykkets ordlyd eller gentagelse er
bevaret. Det gælder fx »Trykkets gentagne ‘De de’ er bevaret«.
Testundtagelsen hører til i XML-attributten; en eventuel begrundelse hører
til i PR-overleveringen eller en XML-kommentar.

## 3. Håndtér tvivl eksplicit

Forsøg først at afklare et spørgsmål ud fra kilden, repositoryets konventioner
og relevante kontroller. Hvis det ikke kan afgøres sikkert:

1. lad den relevante checkbox stå umarkeret;
2. beskriv spørgsmålet under `Udestående`;
3. angiv fil og så præcist som muligt digt, afsnit, side eller tekst-id;
4. angiv plausible muligheder og en foreslået næste handling;
5. angiv om Agent eller brugeren forventes at løse punktet;
6. beskriv et foretaget valg under `Usikkerheder og redaktionelle valg`, også
   når én plausibel løsning allerede er valgt.

Skjul aldrig ulæselige ord, OCR-tvivl, usikker tegnsætning, uklare
overskriftsniveauer eller værkgrænser, mulige fejl i originalen, uregelmæssig
paginering eller tvivl om kursiv, spatiering og anden typografi.

Hvis et åbent punkt senere kan løses sikkert af Agent, skal det løses og
verificeres før overdragelsen i stedet for blot at stå som udestående.

## 4. Forbered review og pull request

Sammenfat følgende i PR-beskrivelsen:

- hvad der er indsat og fra hvilken udgave;
- hvilke filer der er ændret;
- hvilke kontroller og tests der faktisk er gennemført;
- alle kendte usikkerheder og udeståender med præcise placeringer;
- de konkrete punkter, brugeren skal vurdere.

Brug [PR-skabelonen](references/pr-description.md), når du opretter eller
opdaterer PR'en. PR-beskrivelsen skal begynde med
checklisten og derefter indeholde alle skabelonens obligatoriske afsnit.

Efter PR-oprettelsen skal du vente på GitHub CI og kontrollere det endelige
resultat. Meld først opgaven løst, når alle krævede CI-checks er grønne. Hvis en
check fejler, skal fejlen undersøges og relevante fejl rettes og pushes, så CI
kører igen. Kan CI ikke bringes i mål inden for opgavens rammer, skal opgaven
meldes som uafsluttet med den konkrete blokering; en oprettet PR alene er ikke
tilstrækkelig.

Tilpas checklisten til værket: fjern kun punkter, der reelt ikke er relevante,
og tilføj konkrete værkspecifikke punkter efter behov. Bevar kategorierne
`Agent` og `Bruger` præcis. Checkboxene er aktuel status:

- `[x]` betyder udført og kontrolleret;
- `[ ]` betyder ikke udført, ikke verificeret eller kræver brugerens
  vurdering.

Markér aldrig en manuel brugeropgave som færdig på brugerens vegne. Skriv
heller aldrig, at en validering er OK, hvis den ikke faktisk er kørt og bestået.

En PR er klar fra Agent' side, når alt sikkert automatiserbart arbejde er
udført, det resterende menneskelige arbejde er konkret, lokaliseret og
overskueligt, og alle krævede CI-checks er grønne. PR-beskrivelsen skal inden
for få sekunder vise, hvad der er indsat, kilden, hvad Agent har kontrolleret,
hvad der mangler, hvor brugeren skal kigge, og hvilke usikkerheder der findes.

## Personarbejde

Brug `$add-kalliope-person`, når en person skal oprettes eller beriges.
Almindelige opslag efter eksisterende person-id kræver ikke person-skillen.
Ved PR-forberedelsen efter tekstimport afstemmes tekstønsker efter
[person-skillens værkregistrering](../add-kalliope-person/references/works.md)
mod et opdateret JSONL-korpus. Rapporten køres samlet for PR'en og ikke efter
hvert build.

## Billeder

Når opgaven omfatter kunstbilleder, illustrationer eller kunstneriske forsider,
brug [fælles billedarbejde](../add-kalliope-picture/SKILL.md)
(`$add-kalliope-picture`). Titelbladsbehandling følger fortsat
`$prepare-kalliope-titlepage`.

## Udeladte bidrag

Følg afsnittet »Udeladte bidrag i ufuldstændige værker« i
`docs/xml-work-format.md` ved manglende facsimilesider eller bidrag,
som redaktøren har bedt om at udelade. Kun redaktøren afgør ophavsret.
Agenten skal ikke undersøge rettigheder. Fortsæt med alle øvrige selvstændige,
komplette tekster. Begge korrekturer kræves. Importen kan afleveres i en
mergeklar PR med `status="incomplete"` og særskilt opfølgning. Følg redaktørens
anvisninger om facsimiler frem for generelle krav om fuld synkronisering.
Hvis ingen tekst kan publiceres, dokumenteres blokeringen i en draft-PR.
