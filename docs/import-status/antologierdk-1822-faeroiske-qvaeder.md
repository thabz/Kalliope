# Færøiske Qvæder (1822): kilde og importkontrol

Arbejdsstatus 10. december 2026: kildeinventaret er gennemgået. Transskription
og korrektur er ikke afsluttet; værket må ikke betegnes som komplet.

## Kilde

*Færøiske Qvæder om Sigurd Fofnersbane og hans Æt. Med et Anhang.* Samlede og
oversatte af Hans Christian Lyngbye. Med en Indledning af P. E. Müller.
Randers: trykt hos S. Elmenhoff, 1822.

[KB's farve-PDF](https://www.kb.dk/e-mat/dod/115408022889.pdf) er hentet og
kontrolleret som billedkilde. PDF'en har 627 sider og 119.595.020 bytes. SHA-256:
`ab3aa99c8d640c2bc506fee4301ba42471cdd178f084d3eaa57f84ee21c66538`.
 Titelbladet er PDF-side 6,
fortalen V–XXII er PDF-side 10–27, indholdet XXIII er PDF-side 28, og den
arabiske logiske side n svarer til PDF-side n + 29. Indledningen begynder på
PDF-side 32, logisk side [3]. Trykt side 68 er fejlpagineret 86; romersk XIX
er fejlpagineret XVIV. Tekstfølgen er bevaret. PDF-side 621 er rettelserne på
side 592, og PDF-side 622 er nodetavlen. Slutbladene og bagbindet er med.

Alle 627 sider er set i kontaktark ved en uafhængig inventarkontrol. Der er
ikke konstateret sidehuller eller dubletter. Denne kontrol er ikke
tekstkorrektur. Googles oplyste 630 sider dokumenterer ikke i sig selv en
mangel i KB-eksemplaret.

## Nødvendig modeludvidelse

Færøsk tilføjes som ISO 639-1-sproget `fo`, og færøsk nationalitet som `fo`.
Traditionelle anonyme kvad skal have en samlepost, mens Lyngbye registreres
som udgiver og oversætter. Müllers indledning har selvstændigt ophav.

CCF registreres som en særskilt tekstidentifikator `<ccf-id>`, ikke som DgF,
DV, tekstalias eller variantrelation. Nummeret er et positivt heltal. Den
valgfrie attribut `part` angiver kvadets del, fx `I`; `variant` angiver den
dokumenterede recension, fx `Ab`. Disse oplysninger må ikke sammenblandes.
CCF-identiteten alene dokumenterer ikke, at to konkrete tekster er identiske.
1822-teksten må ikke erstattes af en senere standardiseret tekst.

[Náms registrering af Ísmal fræga kempa](https://snar.fo/index.php?id=48504)
identificerer CCF 5 Aa og henviser udtrykkeligt til Lyngbye 1822, side 100.
[Náms registrering af Skrímslið](https://snar.fo/kvaedi/kappakvaedi/ccf-90-skrimslid/ccf-90-ca)
identificerer CCF 90 Ca og henviser til Lyngbye 1822, side 480. De øvrige
match skal verificeres særskilt før registrering.

## Titelblad

Titelbladets automatiske geometriforslag er afprøvet i scratch. QA gav
`manual-review`, fordi forslaget beskærer 13,33 % fra højre kant mod de
tilladte 8 %. Kandidaten er ikke indsat som titelbladsbillede. Original-PDF
og facsimilesider er uændrede.

## Paralleltekster og sidestrømme

De hele originaler og de hele oversættelser skal være særskilte tekster.
Kildens originaler står på lige tryksider og oversættelserne på ulige.
Fodnoter til originalen kan fortsætte på oversættelsens side. Dermed kan
udgavens fysiske rækkefølge ikke være XML'ens globale tekstorden.

Den planlagte udvidelse er en eksplicit `<pagebreaks order="text"/>` og en
`source/@facsimile-sequence` på de enkelte paralleltekster. Sekvensen er den
komplette, stigende liste af hovedtekstens enbaserede PDF-sider, fx `73 75 77`.
`source/@facsimile-pages` bevarer det dækkende interval, inklusive noter.
Kontrollen skal kræve præcis de deklarerede hovedtekstovergange. Noter skal
have selvstændige sidestrømme og må ikke ændre hovedtekstens aktive side.
Inventaret skal samle hovedtekst og noter på deres faktiske fysiske sider;
det må ikke opfinde tekst på de mellemliggende modsprogssider.

Denne del er endnu ikke implementeret eller valideret. Den eksisterende
`poetry/@facs`-specialform for sangstrofer over nodeopslag genbruges ikke som
omgåelse. Hverken `ignore-tests` eller falske sideskift kan dokumentere en
korrekt import.

En minimal reproduktion er kørt mod `collectPageBreakIssues`: originalen på
tryksider 44, 46 og 48, efterfulgt af oversættelsen på 45, 47 og 49.
Kontrollen afviser `076.jpg` før `075.jpg` og kræver fejlagtigt fire interne
markører i hvert femsiders interval, selv om hver tekst kun har tre
hovedtekstsider. Det dokumenterer både rækkefølge- og dækningsproblemet.
Den planlagte udvidelse skal have regressionskontrol for begge forhold og for
fodnoter, som fortsætter på en modstående side.

## Faktisk validering

`make test` afsluttede med exitkode 0: 163 testsuiter og 2.967 tests bestod;
1 suite og 9 tests blev sprunget over. Dette validerer modelændringen til
færøsk og CCF, ikke en tekstimport. `git diff --check` bestod. Titelblads-QA
havde status `manual-review`. Der er ikke udstedt korrekturattest eller et
frosset slutcheckpoint.
