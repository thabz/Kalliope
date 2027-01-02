# Agent Instructions

Disse regler gælder for AI-agenter og automatiserede assistenter, der arbejder i dette repository.

## Gennemfør opgaven

- Fortsæt, indtil hele den bestilte leverance er udført og alle krævede
  kontroller er gennemført. En delimport, en draft-PR eller grøn CI for en
  delmængde er et mellemtrin. Tag selv næste trin, så længe det er muligt
  inden for opgaven og den givne tilladelse.
- Stop kun før færdig levering, hvis brugeren beder om det, eller en konkret
  blokering forhindrer videre arbejde. Udfør først de dele, der kan
  gennemføres uafhængigt af blokeringen. Angiv derefter præcist, hvad der
  mangler, hvad der blokerer, og hvad der kræves for at fortsætte.

## Større importer og serier

- Arbejd som udgangspunkt med ét bind ad gangen. Fordel afgrænsede
  delopgaver i det aktive bind på agenter med friske kontekster, når
  agentværktøjer er tilgængelige. Følg `$pdf-to-kalliope` ved PDF-import.
- Hovedagenten holder styr på hele bestillingen, afsluttede bind, åbne fund
  og næste skridt. Lad delagenterne gennemgå billeder og lange udskrifter
  og melde kort tilbage med sidetal, belæg og stier til resultaterne.
- Kør kun ét tungt lokalt job ad gangen på tværs af agenter, fx rendering,
  OCR eller `make test`. Begræns også jobbets egne arbejdstråde. Let
  kildekontrol og korrektur kan fortsætte imens.
- Ved pause skal hovedagenten standse opgavens egne køer og processer,
  sikre arbejdsfilerne og gemme en kort genoptagelsesnote uden for Git.
  Angiv worktree, issue, PR, seneste kontrollerede trin og næste handling.
  Fortsæt fra det verificerede resultat, når arbejdet genoptages.

## Dokumentation

- Læs `docs/style-guide.md` før alle ændringer i repositoryet og før oprettelse
  eller opdatering af issues og PRs.
- Læs derefter den specialdokumentation, som stilguiden henviser til for det
  relevante område.
- Ved oprettelse af et nyt digt skal tekst-id'et bestå af forfatter-id, dags dato
  i formen `YYYYMMDD` og et tocifret løbenummer, fx `merrill2026080101`.

## Repository-skills

- Brug `$create-kalliope-work-issue` ved oprettelse og kildekontrol af
  GitHub-issues om tilføjelse af værker, antologier og tidsskrifter.

- Brug `$add-kalliope-person` ved personoprettelse og målrettet berigelse.
- Brug `$add-person-portrait` ved portrætsøgning, portrætmetadata og square-beskæring.
- Brug `$add-kalliope-picture` ved tilføjelse af kunstbilleder, illustrationer og
  kunstneriske forsider samt målrettet billedmetadataberigelse. Portræt-skillen
  bruger den til den fælles billedregistrering; titelbladsbehandling og dagsikoner
  følger fortsat deres særlige arbejdsgange.

- Brug `$kalliope-drama` ved indsættelse og korrektur af skuespil, versdramaer
  og dramatiske samtaler, også i tidsskrifter.
- Brug `$add-kalliope-newspaper-year` ved gennemgang og import af avisårgange
  og daterede rækker af avis- eller ugebladsnumre. Saml som standard numrene
  i én XML-fil pr. årgang med daterede nummersektioner, også for Fædrelandet.
- Brug `$add-kalliope-work`, når et nyt værk skal indsættes og afleveres som
  en pull request.
- Brug også `$pdf-to-kalliope`, når kilden er en scannet PDF, der skal
  OCR-behandles eller transskriberes. I den arbejdsgang styrer
  `$pdf-to-kalliope` selve PDF-, transskriptions- og korrekturarbejdet, mens
  `$add-kalliope-work` styrer PR-checklisten og overdragelsen til brugeren.
- Brug `$prepare-kalliope-titlepage`, når et titelblad eller en anden
  scannet helside på værksiden skal rettes op,
  beskæres eller kvalitetskontrolleres. `$pdf-to-kalliope` bruger denne skill
  som sit faste billedbehandlingstrin for `p1`, `p2` og øvrige scannede helsider på værksiden.
- Brug `$add-translation-original`, når en originaltekst til en oversættelse
  skal opspores, udvælges, indsættes eller forbindes med oversættelsen. Brug
  også `$add-kalliope-work`, når originalen oprettes som et selvstændigt værk.

## OCR and PDF tooling

- Basér facsimiler på farveudgaven, når en sådan findes. Brug kun en
  sort-hvid-udgave, når der ikke findes en farveudgave af den valgte kilde.
- Kør `tools/ocr-environment` som første trin ved OCR- og PDF-opgaver. Kontrollér
  eksisterende værktøjer, før et nyt systemværktøj installeres.
- Ved PDF-import skal `tools/select-ocr-model` vælge den primære OCR-model
  efter `docs/ocr-modelvalg.md`. Kontrollér referenceteksterne direkte mod
  sidebillederne. Fortsæt først med fuld OCR, når rapporten er valideret
  mod PDF'ens SHA-256. Vælg aldrig selv ud fra modelnavn, skrift, årstal,
  confidence eller tidligere erfaring.
- Genbrug eksisterende OCR-installationer. Geninstallér ikke Kraken, og læg
  ikke projektdependencies i Krakens pipx-miljø. Brug projektets eget
  venv/uv-miljø til projektkode.
- Brug `pdftoppm` til PDF-sider som billeder og `pdftotext` til eksisterende
  PDF-tekst. Brug ImageMagick (`magick`) til billedbehandling. `ocrmypdf` kan
  bruges til almindelige PDF/OCR-workflows.

## Kalliopes dækningsmål

Ved arbejde med personer, værker, kilder og import skal
`docs/alle-danske-digtere.md` læses først.

Løsninger må ikke optimere for enkelte kendte forfattere på bekostning af
det langsigtede mål om dokumenterbar dækning af alle relevante danske
digtere.

Ved søgning efter tekster hos Det Kgl. Bibliotek kan du med fordel bruge
værdierne i `<identifiers><kb-creator>` i digterens `fdirs/<id>/info.xml`.
Søg på hver form for sig som præcis ophavssøgning (`creator,exact`), fx
`Bruun Camillo`. Kontrollér person og ophavsrolle i hver post, da flere
personer kan dele samme søgeform.

## Forespørgsler på korpusdata

- Brug de genererede JSONL-gzipfiler i `public/api/v1/` til opslag,
  optællinger, filtrering og audit af korpusdata. Læs
  `docs/corpus-dataset.md` først, og brug streaming med `gzip` og `jq` frem for
  at pakke hele datasættet ud.
- Scan ikke alle XML-filer i `fdirs/` eller `content/` som førstevalg. Gå kun
  til XML, når bulkfilerne ikke indeholder de nødvendige felter, eller når den
  konkrete opgave kræver kilde-XML'en.
- Ved komplekse relationelle audits kan et valgfrit lokalt SQLite-indeks bygges
  med `make build-sqlite` og åbnes med `make sqlite`. Læs
  `docs/sqlite-index.md` først. Indekset er ikke en del af standard-buildet
  eller det offentlige datasæt.

## XML-data

- Brug kun `debut="true"` og `first-print="true"` på den konkrete oprindelige
  `<text>`. Angiv en verificerbar kilde i en XML-kommentar umiddelbart før
  teksten, helst med URL. Én kommentar kan dokumentere begge markeringer.
  Overfør aldrig markeringerne til genoptryk, og udled dem aldrig af den
  ældste forekomst i Kalliope.

- Agenttilføjede noter må kun indeholde korte, konkrete fakta, som er direkte
  dokumenteret i en verificeret, offentligt tilgængelig internetkilde. Angiv
  kilden. Agenter må aldrig tilføje referater, analyser, fortolkninger eller
  forklaringer af værkets indhold, heller ikke med henvisning til eksterne
  analyser. Begrundelser for agentens redaktionelle valg hører til i
  PR-beskrivelsen, ikke i værkets noter. Reglen gælder nye agenttilføjede
  noter; kildens oprindelige noter og fodnoter bevares.

- Værker registreres automatisk fra `<kalliopework>`-filer i digtermappen.
  Opret aldrig `<works>` i `info.xml`; elementet er ulovligt i RELAX NG.
  XML-filer skal være værker eller en dokumenteret metadatafil efter
  `docs/xml-info-format.md`. Særlige værkrækkefølger angives med `sort-order`
  på de enkelte værkfiler.

- Et trykt rettelsesark skal altid opdages ved sidegennemgangen og alle dets
  relevante rettelser indføres før færdigstatus. Registrér arket som `<errata>`
  i `<workhead>`, og mærk hver rettelse med XML-kommentaren
  `<!-- Rettelsesark: rettet] trykt -->`. Arket må aldrig oprettes som en
  selvstændig tekstpost.
- Angiv altid `lang` med en ISO 639-1-sprogkode på `<epigraph>`, når mottoet ikke
  er på dansk. Gennemgå korte mottoer og enkeltord manuelt; dansk- og
  norskprægede historiske sprogformer må ikke mærkes uden en sikker vurdering.
- Brug ikke `<a>` eller `<xref>` i værkernes egentlige brødtekst i `<body>`.
  Henvisninger fra digte, prosa og citatblokke skal ligge i `<note>` eller
  `<footnote>`; links i keywordtekster og biografier er fortsat tilladt.
  Attributlinks som `source/@href` er metadata og berøres ikke af reglen.
- Henvis altid til digte med interne Kalliope-links. Mangler digtet, skal
  du opspore og indsætte hele teksten med en verificeret trykt kilde, før
  du linker til den. Ved citater og uddrag skal linket markere de relevante
  verslinjer, fx `<xref poem="grundtvig2002042701,9-16"/>`.
  Brug aldrig et eksternt link til digtet, heller ikke som midlertidig løsning.
  Link til en digitalisering af den trykte kilde hører til i `source/@href`.

## Reservation af issues

Reservér kun et issue, når brugeren beder om at få selve den beskrevne opgave
løst. Omtale, undersøgelse, diskussion, planlægning og redigering af issues
eller deres subtasks udløser aldrig i sig selv en reservation. Ved tvivl
undlades reservation.

Reservér i `thabz/Kalliope` før oprettelse af worktree og udførelse af opgaven.
`thabz` kan have flere åbne issues i gang samtidig. Eksterne skal først følge
trin 1 og 2 i [Stop tokenspild](STOP-TOKENSPILD.md) og må kun tage ét mærket
issue ad gangen.

1. Find login med `gh api user --jq .login`. Kontrollér
   `gh api repos/thabz/Kalliope/issues/NUMMER --jq '{state, pull_request, assignees: [.assignees[].login], labels: [.labels[].name], html_url}'`.
   Fortsæt kun ved et åbent issue uden tildeling og aldrig på en PR.
   Ved eksisterende tildeling vis link og login, og stop, også ved eget login.
   Kun hvis brugeren udtrykkeligt beder om at genoptage egen opgave, og du
   er eneste assignee, genbrug eksisterende arbejde uden en ny reservation.
2. Erstat NUMMER med issue-nummeret. Send præcis én kommentar uden linjeskift,
   og gem id'et fra den returnerede URL.

   ```sh
   besked=$(mktemp)
   printf '%s' '/claim' > "$besked"
   url=$(gh issue comment NUMMER -R thabz/Kalliope --body-file "$besked")
   rm "$besked"
   kommentar=${url##*#issuecomment-}
   ```

3. Kontrollér både reaktionen på netop denne kommentar og status fra trin 1
   hvert tiende sekund i højst to minutter. Følgende opslag skal vise `true`.

   ```sh
   gh api "repos/thabz/Kalliope/issues/comments/$kommentar/reactions?content=rocket"      --jq 'any(.[]; .user.login == "github-actions[bot]")'
   ```

   Begynd først, når botten har kvitteret med 🚀, issuet stadig er åbent,
   kun du er tildelt, og eventuelt krævet mærke stadig findes. To computere
   kan dele login. Ved anden tildeling, fejl, timeout eller uklar status
   skal du stoppe og vise issue-linket. Send hverken ny reservation eller
   frigivelse ved manglende kvittering.

Behold tildelingen ved pause og under PR-behandling. Opgiver du en bekræftet
opgave, så send `/release` som i trin 2, og kontrollér i trin 1, at din
tildeling forsvinder. Frigivelse kræver ingen 🚀.

## Git og GitHub

- Gem aldrig screenshots i repositoryet. Skærmskud til PR'er skal vedhæftes
  eller hostes uden for Git; lokale arbejdsfiler skal ligge uden for repositoryet.
- Når en kodeændring medfører ændringer i UI, skal PR'en altid ledsages af
  et skærmskud af den ændrede visning. Indsæt skærmskuddet i PR-beskrivelsen,
  så ændringen kan vurderes direkte i PR'en.
- Kør `make test`, før der oprettes en PR. Kommandoen skal afslutte med
  exitkode 0; der kræves ikke andre testkommandoer, medmindre en relevant
  specialdokumentation udtrykkeligt angiver dem.
- Opret altid worktrees under
  `$HOME/src/kalliope-worktrees/<digterid>-<titel>-<årstal>/`, fx
  `$HOME/src/kalliope-worktrees/blicher-digte-1814/`.
- Når brugeren beder om at få fikset et issue, skal agenten efter reservation
  starte i et nyt worktree baseret på `origin/master` og først melde arbejdet klar, når GitHub
  CI er gennemført.
- Alle PR'er, der udspringer af et GitHub issue, skal have `Fixes #123` med
  det konkrete issue-nummer i beskrivelsen fra oprettelsen. Det gælder også
  draft-PR'er, og uanset om issuet eller arbejdet er et udkast, afventer noget
  eller har en anden ufærdig tilstand. Dermed kan forbindelsen til det
  igangværende arbejde ses i GitHub. Bevar henvisningen ved senere opdateringer
  af PR-beskrivelsen. Skriv ikke `Lukker #123`, fordi GitHub ikke auto-lukker
  issues på dansk.
- Brug kun ASCII-tegn i grennavne. Skriv `ae`, `oe` og `aa` for `æ`, `ø` og `å`.
  Grennavne må ikke indeholde `/` eller have et teknisk præfiks. Brug et kort,
  beskrivende navn som `korrekturlaeste-digtsamlinger`.
- Når brugeren beder om at få fikset et GitHub issue, skal arbejdet udføres i et
  nyt worktree og afsluttes med en PR. Agenten har i denne arbejdsgang automatisk
  godkendelse til at committe og pushe de nødvendige ændringer for at oprette PR'en.
- Agenten må aldrig oprette en commit med Codex, OpenAI eller en anden agent som
  author eller committer. Før hver commit skal agenten kontrollere den effektive
  Git-identitet og bruge repositoryejerens allerede konfigurerede navn og
  e-mailadresse; agenten må ikke erstatte dem med en agentidentitet via Git-config
  eller `GIT_AUTHOR_*`-/`GIT_COMMITTER_*`-miljøvariable.
- Ved `gh issue view ... --comments` kan GitHub CLI i non-TTY give tomt tekstoutput for issues uden kommentarer. Brug enten `--json number,title,state,body,comments` eller kør kommandoen med TTY, når issue-indholdet skal læses.
- Hvis `gh auth status` melder et ugyldigt token, samtidig med at `gh api` melder en forbindelsesfejl, skal GitHub-forbindelsen testes uden sandboxens netværksbegrænsning, før brugeren bedes logge ind igen. En blokeret API-forbindelse kan ellers fejlagtigt ligne et udløbet token.
- Når du opretter eller opdaterer en PR, behøver du ikke vente på GitHubs CI, medmindre brugeren eksplicit beder om det.
- Når brugeren siger "commit og push", skal agenten efter push vente, til alle
  påkrævede GitHub CI-checks er gennemført og grønne. Fejlende checks skal
  undersøges og rettes; rettelserne skal testes, committes og pushes, og CI skal
  overvåges igen. Opgaven må ikke meldes færdig, mens CI er ventende eller fejler.
- Når brugeren beder dig merge en PR, skal det ske som squash merge.
- Ved `gh pr create`, `gh issue create`, `gh pr comment` og `gh issue comment` skal brødteksten skrives til en midlertidig fil og sendes med `--body-file`. Skriv ikke markdown direkte i shell-argumenter, fordi backticks og anden shell-syntaks kan blive evalueret som kommandoer.
- Avoid commands that dump large amounts of text into context. Use grep -l, head, targeted searches, counts, or write large intermediate output to a temporary file and inspect only relevant portions.

## Stop tokenspild

- Når en ekstern bidragyder beder om Stop tokenspild, følg
  [STOP-TOKENSPILD.md](STOP-TOKENSPILD.md). Reservér kun ét issue ad gangen.
- Brug `upstream/master` fra `thabz/Kalliope` som grundlag i et fork, hvor
  `origin` er bidragyderens eget fork. Push kun til en ny gren i eget fork.
  Brug bidragyderens egen konfigurerede Git-identitet ved commit.
- Ved denne arbejdsgang har redaktionen allerede publiceret facsimilerne.
  Kontrollér dem som beskrevet i vejledningen. Kør aldrig serversynkronisering
  fra et fork. Alle krav til korrektur, validering og PR gælder fortsat.

## Udeladte bidrag

Følg afsnittet »Udeladte bidrag i ufuldstændige værker« i
`docs/xml-work-format.md` ved manglende facsimilesider eller bidrag,
som redaktøren har bedt om at udelade. Kun redaktøren afgør ophavsret.
Agenten skal ikke undersøge rettigheder. Fortsæt med alle øvrige selvstændige,
komplette tekster. Begge korrekturer kræves. Importen kan afleveres i en
mergeklar PR med `status="incomplete"` og særskilt opfølgning. Følg redaktørens
anvisninger om facsimiler frem for generelle krav om fuld synkronisering.
Hvis ingen tekst kan publiceres, dokumenteres blokeringen i en draft-PR.
