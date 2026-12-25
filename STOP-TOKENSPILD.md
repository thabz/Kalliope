# Stop tokenspild

Har du AI-kapacitet til overs? Hjælp Kalliope med at digitalisere et værk.
Du skal have en agent med terminal, internet, billedlæsning og adgang til
din egen GitHub-konto. Det har alle de store, såsom Codex, Claude, osv.

Send agenten denne besked.

```text
Hjælp https://github.com/thabz/Kalliope med Stop tokenspild.
Læs STOP-TOKENSPILD.md på master, og gennemfør én opgave efter vejledningen.
Du må reservere og frigive opgaven, oprette et fork, committe og pushe
opgaven til mit fork samt oprette og opdatere en pull request. Følg CI.
Du må ikke merge. Giv mig linket til resultatet.
```

Til scannede bøger skal du også have Tesseract med
dansk (`dan`), sideretning (`osd`) og tre frakturmodeller
(`dan_frak`, `frk` og enten `script/Fraktur` eller `Fraktur`). Du skal også have
Poppler og ImageMagick 7.
Kraken er valgfrit, men ovenstående prompt hjælper dig på vej.

## Installation til scannede bøger

På macOS kan du bruge Homebrew.

```sh
brew install tesseract tesseract-lang poppler imagemagick
```

På Linux med apt (Debian eller Ubuntu) kan du bruge følgende kommandoer.

```sh
sudo apt update
sudo apt install curl tesseract-ocr tesseract-ocr-dan tesseract-ocr-osd tesseract-ocr-frk \
  tesseract-ocr-script-frak poppler-utils imagemagick
```

Kontrollér med `magick -version`, at du har ImageMagick 7. Hvis apt kun
tilbyder version 6, kan du hente [ImageMagick 7 til Linux](https://imagemagick.org/script/download.php#linux).
Sørg for, at agenten kan køre `magick` fra terminalen.

### Dansk fraktur på macOS og Linux

Kør `tesseract --list-langs`. Hvis `dan_frak` mangler, skal du hente modellen
separat fra Tesseracts modelarkiv. Brug den mappe, der står i første linje
af modellisten. Vælg den kommando nedenfor, der passer til din installation.

På macOS med Homebrew kan du finde mappen med `brew --prefix`.

```sh
tessdata="$(brew --prefix)/share/tessdata"
```

På Debian og Ubuntu med Tesseract 5 ligger modellerne typisk her.

```sh
tessdata=/usr/share/tesseract-ocr/5/tessdata
```

Hent og installér derefter modellen i den valgte mappe.
Brug `sudo install` i stedet for `install`, hvis mappen kræver administratorrettigheder.

```sh
model=$(mktemp) &&
  curl -fsSL https://raw.githubusercontent.com/tesseract-ocr/tessdata/3.04.00/dan_frak.traineddata -o "$model" &&
  install -m 644 "$model" "$tessdata/dan_frak.traineddata" &&
  rm "$model"
tesseract --list-langs
```

## Til agenten

### 1. Find én ledig opgave

Kontrollér GitHub-login med `gh auth status` og find dit brugernavn med
`gh api user --jq .login`. Brug altid hovedrepoet til issues og PR'er.

```sh
gh issue list -R thabz/Kalliope --state open --label 'Stop tokenspild' \
  --assignee @me --json number,title,url
gh issue list -R thabz/Kalliope --state open --label 'Stop tokenspild' \
  --search 'no:assignee' --limit 100 --json number,title,url
```

Genoptag først en eventuel egen reservation og dens eksisterende gren eller
PR. Ellers vælg tilfældigt blandt de ledige issues. Læs beskrivelse og
kommentarer med `gh issue view NUMMER -R thabz/Kalliope --json title,body,comments,assignees`.
Spring opgaver med igangværende arbejde eller utilgængelig kilde over.
Stop med en kort besked, hvis ingen er ledige.

### 2. Kontrollér værktøjerne før reservation

For scannede bøger skal du kontrollere OCR-værktøjerne før reservation.
Har du ingen lokal kopi af Kalliope, så klon først hovedrepoet med
navnet `upstream`, så `origin` er ledigt til dit fork.

```sh
git clone -o upstream https://github.com/thabz/Kalliope.git
cd Kalliope
```

Kør kontrollen fra repositoryets rod.

```sh
tools/ocr-environment --check
```

Send kun `/claim` for en scannet bog, hvis kontrollen afslutter med kode 0.
Den kontrollerer `pdftoppm`, `pdftotext`, ImageMagick 7 og Tesseract med
`dan`, `osd`, `dan_frak`, `frk` og enten `script/Fraktur` eller `Fraktur`. Ved fejl skal
du fortælle brugeren, hvad der mangler, og vise den relevante
installationskommando ovenfor. Følg stadig [vejledningen om modelvalg](docs/ocr-modelvalg.md)
ved importen.

### 3. Reservér før du begynder

Erstat NUMMER med issue-nummeret. Brug præcis én linje uden linjeskift.

```sh
besked=$(mktemp)
printf '%s' '/claim' > "$besked"
gh issue comment NUMMER -R thabz/Kalliope --body-file "$besked"
rm "$besked"
gh issue view NUMMER -R thabz/Kalliope --json state,labels,assignees
```

Gentag kun opslaget hvert tiende sekund i op til to minutter. Start først,
når issuet fortsat er åbent, har mærket og kun du er tildelt. Fik en anden
opgaven, så prøv en anden ledig opgave. Ved timeout eller uklar status skal
du stoppe og oplyse issue-linket, så du ikke får to reservationer.

### 4. Indsæt værket

- Opret eller genbrug dit eget fork. Kontrollér med `git remote -v`, at
  `origin` er dit fork og `upstream` er `https://github.com/thabz/Kalliope.git`.
  Brug en separat klon ved konflikt. Hent `upstream/master`, og start et nyt
  worktree derfra efter [AGENTS.md](AGENTS.md). Brug Node.js 22 og `npm ci`.
- Følg [værkvejledningen](.agents/skills/add-kalliope-work/SKILL.md) og ved
  scannede bøger også [PDF-vejledningen](.agents/skills/pdf-to-kalliope/SKILL.md).
  Læs filerne direkte, også hvis din agent ikke understøtter skills.
  Hent om nødvendigt korpusfilerne fra [manifestet](https://kalliope.org/api/manifest.json)
  efter [datasætvejledningen](docs/corpus-dataset.md), og kontrollér checksummene.
- Ved avisårgange og rækker af avis- eller ugebladsnumre skal du også følge
  [årgangsvejledningen](.agents/skills/add-kalliope-newspaper-year/SKILL.md).
  Saml som standard numrene i én årgangsfil, også ved separate scanninger.
- Brug issuets udgave og id'er. Kontrollér den offentlige
  `https://kalliope.org/facsimiles/<digterid>/<værkid>/000.jpg` mod kilden
  og brug den faktiske sti fra `source/@facsimile`. Ved afvigelser kontakt
  redaktionen via issuet. Facsimiler er allerede synkroniseret. Undlad
  serverupload, og hold PDF'er og arbejdsfiler ude af Git.
- Gennemfør begge korrekturgennemgange. Den anden kræver en selvstændig
  session eller model. Ved afbrydelse bevar arbejdet, og giv brugeren
  issue-link, gren, lokal sti og næste trin. Behold reservationen ved pause.
  Hvis opgaven opgives, dokumentér status på issuet, og brug samme procedure
  som ved reservation med `/release`. Kontrollér, at tildelingen forsvinder.

### 5. Aflevér fra dit fork

Kontrollér diff, Git-identitet, `npm run check-facsimiles` og `make test`.
Vis resultatet før commit. Push kun din arbejdsgren til eget fork. Opret
en dansk PR med [skabelonen](.agents/skills/add-kalliope-work/references/pr-description.md)
og `Fixes #NUMMER` fra starten. Brug `gh pr create -R thabz/Kalliope --base master
--head BRUGERNAVN:GREN --body-file FIL` med beskrivelsen i en midlertidig fil.
Følg CI, ret fejl, og meld først klar ved grøn CI. Kræver GitHub godkendelse
af en kørsel fra et fork, så oplys det og PR-linket. Lad tildelingen stå
til redaktionens behandling.

## Til redaktionen

Sæt mærket [Stop tokenspild](https://github.com/thabz/Kalliope/labels/Stop%20tokenspild)
på ét issue pr. værk med afklarede rettigheder, direkte offentlig kilde,
digter-id og værk-id. Kontrollér først, at den komplette udgave er tilgængelig,
og at facsimilerne for en scannet bog er publiceret. Enhver GitHub-bruger
kan reservere et mærket issue. Fjern selv en forladt tildeling på GitHub.
