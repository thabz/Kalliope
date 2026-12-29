# Titelbladsbilleder

Denne vejledning er den autoritative billedstandard for titelblade i Kalliope.
Den gælder selve billedbehandlingen; filnavne og XML-markup er beskrevet i
`docs/xml-work-format.md` og PDF-importens repository-skill.

## Andre grafikker på værksiden

Brug samme opretning, beskæring og kvalitetskontrol på hver scannet helside
i værkets billedgalleri, herunder grafiske forsider (`p2`), illustrerede
smudstitler og plancher. Kør `$prepare-kalliope-titlepage` for hvert billede
med dets eget filnavn og billedtype. Kontrollér retningen ud fra sats eller
trykt ramme. Bevar bevidst skrå motiver, signaturer, kanter og papirmarginer.
Kontrollér kandidaten visuelt før den maskinelle godkendelse og udskiftning.
Ved usikker retning eller risiko for tab af motivet bevares originalen.

Behandlingen gælder visningskopien ved import. Facsimiler, portrætter og
selvstændige kunstfiler ændres ikke. Undtagelsen for biblioteksstempler
gælder kun selve titelbladet.

## Formål

Et titelbladsbillede skal vise den trykte bogside trofast og rent. Tekstlinjerne
skal stå vandret, og scannerbed, sorte rammer og anden baggrund uden for bogen
skal fjernes. Hele den fysiske bogside skal samtidig bevares, inklusive dens
naturlige papirmarginer.

Kildens tekst, ornamentik, trykte rammer, pletter, papirfarve og andre fysiske
spor er en del af facsimilet. De må ikke repareres væk, bortset fra den afgrænsede undtagelse for KB-biblioteksstempler nedenfor.

## Klassificér kilden før behandling

Kontrollér først, at billedet faktisk er publikationens titelblad og har
tilstrækkelig opløsning. En halvtitel, forside eller forkert side må ikke gøres
til et titelblad ved beskæring. Et forkert eller for lille kildebillede skal
udskiftes fra PDF'en.

Skeln mellem:

- en korrekt titelbladsside, der kan rettes op og beskæres;
- en forkert side, som skal erstattes;
- en korrekt, men utilstrækkelig gengivelse, som skal genudtrækkes i højere
  opløsning.

## Tilladte transformationer

Titelbladet må:

- roteres, så de bærende tekstlinjer er vandrette;
- beskæres for scannerbed, sorte scannerkanter og fremmed baggrund;
- eksporteres én gang som JPEG efter den geometriske behandling.

Beskæringen følger bogsidens papirkant, ikke trykfladen. Bevar blanke marginer,
og beskær aldrig tekst, ornamentik, trykte rammer eller andre elementer på
siden. Hvis papirkanten ikke kan bestemmes sikkert, skal billedet markeres til
manuel vurdering frem for at blive beskåret aggressivt.

Titelbladet må ikke:

- opskaleres;
- perspektivkorrigeres automatisk, når tekstlinjerne konvergerer eller siden er
  buet;
- skarpnes, udglattes, støjreduceres eller farvekorrigeres;
- retoucheres med Repair-, klonings- eller generative værktøjer, bortset fra KB-stempelundtagelsen nedenfor;
- få rekonstrueret eller på anden måde nydannet tekst.

## Biblioteksstempler på KB-titelblade

På verificerede titelblade fra Det Kgl. Biblioteks digitaliseringer må et
biblioteksstempel fjernes lokalt, når det oprindelige tryk kan bevares.
Undtagelsen gælder ikke andre institutioners billeder eller anden restaurering.
Agenten kontrollerer digitalisering, udgave og side; en KB-URL alene er ikke
bevis for billedets proveniens.

Følg [titelblad-skillens stempelprocedure](../.agents/skills/prepare-kalliope-titlepage/references/kb-stamps.md).
Brug en direkte ImageGen-redigering med instruktion om kun at fjerne stemplet
og bevare tryk, illustrationer, komposition og papirpræg. Det første direkte
resultat foretrækkes, når det består den visuelle kontrol; der skal ikke tilføjes
en lokal maskesammensætning eller kræves pixelidentitet uden for stemplet.

Sammenhold hele det redigerede titelblad med kilden, og kontrollér stempelområdet
særskilt. Afvis ændret tryk eller uvedkommende synlige ændringer. Hvis nødvendigt
prøves en ny, målrettet redigering fra originalen. Kan trykket ikke bevares,
beholdes stemplet, og begrænsningen rapporteres.

Et vellykket indgreb kræver ikke særskilt godkendelse, men skal altid oplyses i
PR-afleveringen med KB-kilde og stemplets placering. Original-PDF og faksimilesider
ændres aldrig. Retoucheringen foretages før den sædvanlige geometriske behandling;
den tilsidesætter ikke billed-QA eller beskæringsgrænserne.

## Kvalitetskontrol

Vis ikke en billedsammenligning til brugeren som godkendelsesled. Et resultat
går automatisk videre, når analysen har status `candidate`, QA har status
`pass`, og disse forhold er opfyldt:

1. Det er den korrekte titelbladsside.
2. De bærende tekstlinjer fremstår vandrette.
3. Scannerbed og fremmede kanter er fjernet.
4. Hele bogsiden og dens naturlige marginer er bevaret.
5. Ingen tekst, ornamentik eller trykt ramme er beskåret eller ændret.
6. Farve, tone, slid og papirspor svarer til kilden, med undtagelse af et dokumenteret, lokalt fjernet KB-biblioteksstempel.
7. Outputtet er ikke opskaleret, højst 5% er beskåret fra venstre kant, top og
   bund, og højst 8% er beskåret fra højre kant efter rotationen.

Kantmålingen udføres i fuld opløsning. Sammenhængende mørke scannerstriber og
mørke rester, der hænger sammen med et hjørne, beskæres, indtil de ophører.
Lokale mørke genstande væk fra hjørnerne, som sideklemmer, må ikke udløse
yderligere beskæring.

Ved alvorlig perspektivforvrængning, buede tekstlinjer, utydelig papirkant,
meget lidt genkendelig tekst eller tvivl om indholdstab er status
`manual-review`. I den situation må den eksisterende titelbladsfil ikke
overskrives.

## Dokumenterede før/efter-eksempler

Følgende mergede pull requests bevarer brugerskabte korrektioner i deres
commitforløb og kan bruges som regressionsmateriale uden at kopiere billederne
ind i repositoryet:

- PR #1656, commit `3552aa188a`: rotation og beskæring af Mads Hansens
  *Sange*.
- PR #1657, commit `d9a196d52f`: beskæring af Ove Christian Drejers *Digte*.
- PR #1624, commit `1d8b8269dc`: opretning og beskæring af Anton Nielsens
  *Bakkegaarden*.
- PR #1472, #1468 og #1479: fjernelse af scannerkanter med den trykte side
  bevaret.
- PR #1527 og #1428: et forkert eller mindre egnet billede blev udskiftet;
  problemet var ikke en geometrisk korrektion.
- PR #1473, commit `00383129b0`: udskiftning med en gengivelse i højere
  opløsning.

Commit-SHA'er er permanente referencer. Hent eventuelle evalueringsbilleder til
en midlertidig mappe; de skal ikke committes som test-fixtures.
