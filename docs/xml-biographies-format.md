# XML-format for biografier

En digters biografier ligger i `fdirs/<id>/bio.xml`. Roden `<bio>` indeholder
ét `<biographies>`-element med et eller flere `<biography>`-elementer:

```xml
<bio>
  <biographies>
    <biography>
      <head>
        <source href="https://example.com/opslag">Kildeangivelse</source>
      </head>
      <body>Biografiens tekst.</body>
    </biography>
  </biographies>
</bio>
```

Hver biografi har sit eget `<head>` og `<body>`. Kilder i `<head>` gælder kun
for den pågældende biografi. Flere selvstændige kildetekster skal derfor ligge
i hvert sit `<biography>`-element og må ikke adskilles med en vandret streg i
samme `<body>`.

En ældre redaktionel tekst, som skal bevares uden at blive vist på sitet,
markeres med `hidden="true"` på `<biography>`. Skjulte biografier bevarer deres
normale `<head>` og `<body>` og må ikke gemmes i XML-kommentarer.

## Blanke linjer

Trim blanke linjer i begyndelsen og slutningen af `<body>`, også i skjulte
biografier. Bevar blanke linjer mellem tekstens afsnit. Ved XML på flere
linjer kan indholdet stå på linjen efter `<body>`, og `</body>` på linjen
lige efter det sidste tekstindhold; der skal ingen tomme linjer imellem.
Biografibuildet trimmer også tomme kantlinjer fra de genererede tekstdata,
herunder linjer, som kun indeholder indrykning eller XML-kommentarer.

## Skribentkreditering og signaturer

Biografiens skribent krediteres kun i `<head><source>`. Udelad originalens
selvstændige forfatterlinjer og afsluttende signaturer fra `<body>`, fx
`<i>J. Kinch.</i>`. Det gælder også signaturer mellem afsnit i et opslag med
flere skribenter; alle skribenter angives i den pågældende kildeangivelse.

Kontrollér skribentens navneform mod originalens signatur og eventuelt
udgavens medarbejderregister. Udvid ikke initialer uden belæg, og forveksl
ikke artiklens skribent med værkets redaktør. Aarestrups DBL1-biografi er
fx signeret Bertel Elmgaard og krediteres med dette navn i kilden.

Fjern kun selve skribentkrediteringen fra brødteksten. Navne i fortællingen,
citerede digte, brevsignaturer i citater og bibliografiske henvisninger
bevares. Ved rettelse af en eksisterende biografi skal en manglende eller
fejlagtig kreditering i `<source>` afklares, før signaturen fjernes.

## Kildevalg

Biografier må kun indsættes som gengivelser af eksisterende biografitekster
fra Kalliopes godkendte kilder. AI må aldrig forfatte, omskrive eller
sammenstykke en biografi, heller ikke på grundlag af verificerede kilder.
Hvis der ikke findes en biografitekst i en godkendt kilde, udelades biografien.

For danske forfattere er <i>Dansk Biografisk Leksikon</i> (DBL) den foretrukne
biografikilde. Hvis DBL ikke har et relevant opslag eller ikke giver en
tilstrækkelig biografisk fremstilling, bruges en artikel fra Salmonsens
Konversationsleksikon som erstatning eller supplement.

### Ophavsret og DBL-udgaver

Biografitekst fra DBL må kun indsættes eller transskriberes fra 1. udgave
(1887-1905) og 2. udgave (1932-44). Angiv altid udgave, bind og sidetal i
`<source>`, og link så vidt muligt til det konkrete digitale facsimile.

Tekst fra DBL's 3. udgave (1979-84) og senere opdateringer på Lex må ikke
kopieres ind i Kalliope, da den for størstedelens vedkommende fortsat er
ophavsretligt beskyttet. Disse opslag må kun bruges til at finde eller
identitetskontrollere et opslag i 1. eller 2. udgave; Kalliopes biografitekst
skal i så fald kontrolleres mod den ældre udgave og kildeangives til denne.

For ikke-danske forfattere er Salmonsens Konversationsleksikon en foretrukken
standardkilde, når der findes et sikkert identificeret personopslag. Brug kun
Salmonsens 2. udgave, supplementet eller Den nye Salmonsen (4. udgave).

### Reservekilder

Når de relevante opslag i DBL 1.–2. udgave, Salmonsen 2. udgave,
supplementet og Den nye Salmonsen (4. udgave) er undersøgt uden en brugbar
biografisk fremstilling, må disse to reservekilder bruges:

- Th. H. Erslew: *Almindeligt Forfatter-Lexicon*.
- H. Ehrencron-Müller: *Forfatterlexikon omfattende Danmark, Norge og Island
  indtil 1814*.

Dokumentér hvilke foretrukne kilder der er undersøgt, og hvorfor
reservekilden bruges. Kontrollér teksten mod facsimilen, og angiv forfatter,
værk, bind, år og sider i biografiens `<head><source>`. Reservekilderne
erstatter ikke en brugbar biografi fra de foretrukne leksika.

## Transskription og kontrol

Kontrollér personens identitet, ikke blot efternavnet: et opslag kan gælde
en navnebror, et sted eller et begreb. Projekt Runebergs OCR er et
hjælpemiddel; kontrollér altid teksten mod facsimilen:

- Transskriber hele personartiklen, også fortsættelser på efterfølgende sider.
- Stop før næste opslag, og udelad den digitale udgaves navigation.
- Bevar den historiske ortografi og typografi.
- Angiv udgave, år, bind og side eller spalte i kildefoden.

En forgæves søgning registreres i personens `info.xml` efter
[personstatus](person-editorial.md). Opret ikke en tom `bio.xml`. Når en
synlig biografi indsættes, fjernes den negative status.

Biografiarbejdet følger `$add-kalliope-person`. Kontrollér nye biografier med
`xmllint --noout fdirs/<id>/bio.xml` og `git diff --check`, og kør
`npm run build-static` og `make test` før aflevering. Biografikravet
kontrolleres direkte af korpustesten.

## Interne henvisninger og manglende digte

I nye eller bearbejdede biografier linkes alle sikkert identificerede omtaler
af eksisterende tekster, værker og personer med `<a poem="id">ordlyd</a>`,
`<a work="person/vaerk">ordlyd</a>` og `<a person="id">ordlyd</a>`.
Bevar kildens ordlyd og typografi; brug ikke `<xref>` til disse henvisninger.
Manglende digte registreres som højt ønskede tekster efter
`docs/person-editorial.md`; `<span data-wish="id">ordlyd</span>` er en
redaktionel markør, som fjernes ved rendering uden at ændre indholdet.
Tilladte biografikilder er de ovennævnte leksika efter den angivne
prioritering. Andre kræver brugerens godkendelse. Eksisterende biografier gennemgås ved bearbejdning,
ikke som en automatisk global omskrivning.

### Vershenvisninger i biografier

Bevar kildens linktekst. Brug fx `<a poem="id" target-verses="15-16">V. 15–16</a>`.
Hold `id` og `poem` fri for side- og versangivelser. Brug kun `verses` i Kalliope-noter.
