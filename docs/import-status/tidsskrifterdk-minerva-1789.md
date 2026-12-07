# Minerva 1789, bind 15–18: stoppet før tekstimport

Arbejdet vedrører [#2403](https://github.com/thabz/Kalliope/issues/2403)
under [#2091](https://github.com/thabz/Kalliope/issues/2091).
Kildekontrol 7. december 2026 har påvist et teksthul i bind 15.
Ingen tekster er indsat, og den eksisterende bibliografiske registrering i
`fdirs/tidsskrifterdk/1789-minerva.xml` er uændret og fortsat `incomplete`.

## Blokering: bind 15, marts, s. 369–384

Den kontrollerede kilde er University of Michigans eksemplar af
*Minerva, et Maanedsskrivt*, januar–marts 1789:

- [Google Books, oVo3AAAAMAAJ](https://books.google.com/books?id=oVo3AAAAMAAJ).
- [HathiTrust, mdp.39015065142682](https://hdl.handle.net/2027/mdp.39015065142682).
- [Internet Archives PDF, nyminervavolume00unkngoog](https://archive.org/download/nyminervavolume00unkngoog/nyminervavolume00unkngoog.pdf),
  en ældre Google-digitalisering af samme Michigan-eksemplar.

Hullet ligger i »Olindo og Sophronia«, som begynder på s. 325.
De afgørende billeder er kontrolleret visuelt af producenten og igen i en
uafhængig agentsession:

| Google-side-id | Trykt side | Observation |
| --- | ---: | --- |
| [PA367](https://books.google.com/books?id=oVo3AAAAMAAJ&pg=PA367) | 367 | Slutkustoden »At« fortsætter på næste bevarede side. |
| [PA384](https://books.google.com/books?id=oVo3AAAAMAAJ&pg=PA384) | 368 | »Tiende Optrin«; Ismens monolog afbrydes efter »Ved at bortrydde det som hindrer dig«. |
| [PA385](https://books.google.com/books?id=oVo3AAAAMAAJ&pg=PA385) | 385 | Begynder »Som du befrier. Stræb at ligne dem« midt i et andet replikforløb; arksignatur Bb. |
| [PA386](https://books.google.com/books?id=oVo3AAAAMAAJ&pg=PA386) | 386 | Fortsætter korrekt efter kustoden »Hvis« på s. 385. |

S. 353 har arksignaturen Z; s. 385 har Bb. Det understøtter, at
Aa-arket, s. 369–384, mangler. Både sidetal, tekstafbrydelse og arksignaturer
peger dermed på et reelt hul frem for alene fejlpaginering.

Screeningen i #2091 havde korrekt observeret, at `PA367 → PA384` viser
trykte sider 367 → 368. Den undersøgte overgang ligger imidlertid **før**
hullet: det afgørende spring er `PA384 → PA385`, trykte sider 368 → 385.
Den tidligere vurdering »ingen dokumenteret mangel« kan derfor ikke bevares.

Internet Archives PDF har 420 PDF-sider. PDF-side 380 viser trykt s. 368,
og PDF-side 381 viser trykt s. 385; samme par gentages på PDF-side 382–383.
Kustoden »Men« på s. 368 svarer ikke til begyndelsen »Som du befrier« på s. 385.
Også s. 366–367 gentages umiddelbart før. PDF'en indeholder således samme
afbrydelse og afhjælper ikke hullet. De gentagne blade må ikke forveksles
med de manglende sider.

## Undersøgte adgangsveje

- Google Books' fulde side-id-liste har ingen `PA368`–`PA383`.
  Direkte forespørgsler på `PA368`, `PA369`, `PA370`, `PA375` og `PA383`
  returnerede andre side-id'er, ikke de efterspurgte sider.
- Internet Archives søgning på Google-id'et fandt ovenstående kopi;
  PDF'ens nabosider blev derefter kontrolleret visuelt.
- HathiTrusts katalog-API identificerer bind 15 som Michigan-eksemplaret.
  Selve sidevisningen blev blokeret af tjenestens browserkontrol og er ikke
  uafhængigt sidekontrolleret. Katalogposten er ikke et nyt tekstvidne.
- Nasjonalbibliotekets katalogsøgning i Minerva-serien
  `Tidsskrift998111388014702202` gav 67 digitaliserede hæfter, ingen fra 1789.
  Dette dokumenterer den udførte søgning, ikke at andre eksemplarer er umulige
  at finde.

## Arbejde og afgrænsning

`tools/ocr-environment` er kørt; de eksisterende OCR- og PDF-værktøjer findes.
Farvebilleder fra Google Books er hentet som lokalt arbejdsmateriale for
bind 15–18. De er ikke publiceret eller føjet til Git.
Den indledende sidegennemgang af bind 15 blev afbrudt ved kildehullet;
der foreligger ingen fuld inventar- eller komplethedsattest for nogen af bindene.

Ingen frisk OCR, transskription, tekstkorrektur, variantkontrol,
titelbladsbehandling eller endelig bibliografisk kontrol er gennemført.
Der er ikke fremstillet Kalliope-facsimiler eller tilføjet kvalitetsflag.
Bind 16–18 er ikke påvist mangelfulde ved dette arbejde, men deres
tekstimport er heller ikke udført. De er ikke erklæret komplette.

Udvalget ved genoptagelse følger #2091: digte og øvrige versbidrag;
prosa og omslagsdigte er fravalgt. Ingen tekst må rekonstrueres fra et
register eller erstattes med en anden udgave.

## Nødvendigt for at genoptage

Fremskaf originale Minerva-sider **369–384 fra marts 1789**, helst sammen
med s. 368 og 385, så tekstkontinuitet, sidetal og arksignaturer kan
kontrolleres. En anden digitalisering eller nye optagelser af samme tryk kan
afhjælpe hullet; et senere genoptryk af »Olindo og Sophronia« kan ikke.

Når hullet er afhjulpet, skal hele sideinventaret, tekstudvalget og
rettelsesarkene kontrolleres, hvorefter import og to fulde korrekturer
gennemføres. Årets fire bind skal fortsat samles i `1789-minerva.xml`
med kilderne `bd15`–`bd18`.
