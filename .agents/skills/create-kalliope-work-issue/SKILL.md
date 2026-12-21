---
name: create-kalliope-work-issue
description: Opret eller ajourfør danske GitHub-issues om tilføjelse af værker, antologier og tidsskrifter på Kalliope. Brug også ved kilde- og PDF-kontrol af værkissues. Ved selve indlæsningen af et værk bruges add-kalliope-work.
---

# Opret et værkissue

Læs `AGENTS.md`, `docs/style-guide.md`, `docs/alle-danske-digtere.md` og
`docs/kb-digital-links.md`. Kør `tools/ocr-environment` først ved PDF-arbejde.
Brug midlertidige filer uden for Git. Opret kun issues og kommentarer inden
for brugerens bestilling. Ved ønske om et udkast leveres teksten og labelvalget.

## Afgræns værket

- Kontrollér forfatter, medvirkende, originaltitel, historiske stavemåder,
  år, udgave, oplag, bind, trykkested og forlag. Skeln mellem førsteudgivelse,
  genoptryk, oversættelse og digitaliseringsår. Angiv usikker tilskrivning.
- Find eksisterende personer, værker og deltekster via det genererede datasæt
  efter `docs/corpus-dataset.md`. Kontrollér konkrete kildehenvisninger i XML.
  Medtag kendte id’er, værklinks, manglende dele og relevante genoptryk.
- Søg i både åbne og lukkede issues og PR’er på titelvarianter, forfatter,
  id’er og filnavne. Genbrug et dækkende issue. Del flerbindsværker efter
  selvstændige bind eller årgange, når det giver mening. Knyt børn til
  hovedissuet som GitHub-underissues via `POST /repos/{owner}/{repo}/issues/{nummer}/sub_issues`
  med barnets numeriske database-id i `sub_issue_id`. Kontrollér listen bagefter.
  Overfør krav og henvisninger før en eventuel brugerbestilt dubletlukning.
  Bevar selvstændige opgaver om andre udgaver.

## Opspor og kontrollér kilder

1. Søg efter den præcise udgave hos Det Kgl. Bibliotek, Internet Archive og
   Google Books. Prøv titelvarianter, år og ophav, herunder hver relevant
   `kb-creator` som `creator,exact`. Kontrollér også relevante specialsamlinger,
   fx Nasjonalbiblioteket, HathiTrust, Runeberg eller en videnskabelig udgave.
   Ved lokale filstier søges også på filnavn og stregkode. Indsæt fundne
   direkte offentlige PDF-URL’er i beskrivelsen. Undgå private stier og sporingsparametre.
2. Kontrollér KB’s digitale post og dens permalink. Sammenhold metadata med
   titelbladet. Foretræk farveskanningen. Hent hele filen med redirects,
   kontrollér PDF-formatet og kør `pdfinfo` på hver fil. Oplys antallet af
   PDF-sider inkl. omslag, blanke sider og biblioteksblade pr. fil. Angiv
   trykt paginering separat. Ved en delt fil oplyses både filens fulde
   sidetal og det relevante PDF-interval. Tæl en fælles fil én gang i en sum.
3. Render alle sider med `pdftoppm`. Brug eventuelt `pdftotext -layout` til
   sidetal og tekstkontinuitet. Kontrollér visuelt bindets og delværkernes
   titelblade, udgave, første og sidste tekstside, indhold, fortaler,
   romertal, bilag, illustrationer, rettelsesblade og upaginerede afsnit.
   Følg alle trykte sidetal, også efter hver genstart. Kontrollér huller,
   dubletter, beskæring, ulæselige sider, ombytninger og blanke opslag mod
   sidebilleder, kustoder og om muligt et andet eksemplar. Stikprøver og
   samlet sidetal alene kan ikke dokumentere fuldstændighed.
4. Ved fejl søges et komplet alternativ. Angiv præcist både trykte sidetal og
   PDF-sider, og link til eventuelle erstatningssider. Angiv hvad der stadig
   mangler. En nyere udgave, læsetekst eller indledning kan være et supplement.
   En CAPTCHA eller afbrudt download dokumenterer kun en adgangshindring.

## Skriv på dansk

Brug en kort titel som *Tilføj Forfatter · Titel, bind 2 (år)*. Gør
beskrivelsen brugbar uden at læse kommentarerne.

- Indled med få konkrete sætninger om indhold, genre og motivation. Nævn fx
  hidtil manglende digte, en oversættelse, prologer eller en dokumenteret
  forbindelse til et eksisterende værk. Underbyg oplysningerne med links.
- Angiv bibliografi, Kalliope-id’er, KB-værkside eller katalogpost, direkte
  PDF-link, PDF-sidetal, trykt omfang, titelbladets PDF-side og kontrolresultat
  med dato. Link til delværkernes start med `#page=N`. Angiv ukendte tal
  som ukendte. Beskriv eventuelle adgangsproblemer.
- **Ved Mangler PDF skal beskrivelsen altid have afsnittet “Forgæves
  kildesøgning”.** Angiv dato, faktisk afprøvede søgeord, katalog- eller
  søgelink og resultat pr. tjeneste. Medtag KB, Internet Archive og Google
  Books. Skeln mellem ingen fund, fysisk post, forkert udgave, enkeltbilleder
  og blokeret adgang. Notér også eventuelle delkilder og næste konkrete spor.
  Angiv åbent hvis en tjeneste ikke kunne undersøges. Opdatér afsnittet ved
  nye fund, og bevar nyttige oplysninger om tidligere søgninger.
- Afslut med en arbejdscheckliste for afgrænsning, metadata, paratekster,
  faksimiler, rettelser, transskription, to korrekturgennemgange, uafhængig
  kontrol, visning og test. Oplys kendte forbehold om rettigheder,
  manglende id’er eller upublicerede faksimiler efter `STOP-TOKENSPILD.md`.
  En PDF-kontrol dokumenterer kun kildens tilstand.

## Sæt og verificér labels automatisk

Vælg én status for den ønskede udgave pr. issue. Ved flere nødvendige filer
kræver validering, at alle er kontrolleret. Ved delvis dækning angives
manglen. Behandl samlende hovedissues med egne emnelabels uden at overføre
børnenes PDF-status.

| Status | Kontrolresultat | Labels |
| --- | --- | --- |
| `mangler` | Ingen PDF af den ønskede udgave fundet | Mangler PDF |
| `uafklaret` | Kun en ubekræftet adresse, fx blokeret download | Ingen PDF-label |
| `fundet` | PDF bekræftet, fuldstændighed endnu uafklaret | Har PDF |
| `mangelfuld` | Skanning med dokumenteret mangel, fx manglende bind, titelblad eller sider | Har PDF, Mangelfuld PDF |
| `valideret` | Korrekt udgave, titelblade og hele indholdet kontrolleret | Har PDF, Valideret PDF, Stop tokenspild |

Ved `mangelfuld` skriv også en konkret kommentar om fejlen. Undgå at gentage
en eksisterende kommentar. Tilføj relevante emnelabels som Antologi eller
Tidsskrift. Kontrollér repositoryets labelnavne med `gh label list`.

Brug `gh issue create` eller `gh issue edit` med `--body-file`. Bevar andres
ændringer, links og afkrydsninger. Brug også `--body-file` ved kommentarer.
Kør derefter følgende fra repositoryets rod med det konkrete repository,
issuenummer og kontrolresultat. Scriptet ændrer kun de fem styrede labels
på åbne issues og kræver afsnittet om forgæves søgning ved `mangler`.

```bash
python3 .agents/skills/create-kalliope-work-issue/scripts/pdf_labels.py "$repo" "$nummer" "$status"
gh issue view "$nummer" -R "$repo" --json url,title,body,labels,comments
```

Sammenhold resultatet med tabellen, kilderne og bestillingen. Kontrollér
underissues og eventuelle lukninger. Returnér links og konkrete udeståender.
