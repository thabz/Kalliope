# Færøiske Qvæder (1822): kilde og importkontrol

Arbejdsstatus 11. december 2026: tekstimporten er komplet og har registreret
anden korrektur. Titelbladsbilledet og visuel browserkontrol med skærmskud
mangler fortsat før endelig PR-levering.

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

## Implementeret modelunderstøttelse

Færøsk understøttes som ISO 639-1-sproget `fo` og nationaliteten `fo`.
Traditionelle anonyme kvad er samlet under `anonymfo`, mens Lyngbye registreres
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
identificerer CCF 90 Ca og henviser til Lyngbye 1822, side 480.
CCF-numrene er registreret særskilt på de relevante originaltekster.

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

Værket bruger `<pagebreaks order="text"/>` og
`source/@facsimile-sequence` på de enkelte tekstposter. Sekvensen er den
komplette, stigende liste af hovedtekstens enbaserede PDF-sider, fx `73 75 77`.
`source/@facsimile-pages` bevarer det dækkende interval, inklusive noter.
Kontrollen kræver præcis de deklarerede hovedtekstovergange. Noter har
selvstændige sidestrømme og ændrer ikke hovedtekstens aktive side.
Parallelle verscitater i noter bruger egne `<poetry facs="…">`-strømme.
Inventaret samler fragmenterne på deres fysiske sider.

Regressionstests dækker skiftende parallelsider, fejl i sidesekvenser,
noter i overskrifter, indlejrede tekster og parallelle verscitater i noter.
Reviewrettelsen sikrer også, at sideskift i en indlejret note ikke flytter
teksten i den ydre note. Sidekontrollen finder nu tekstens ejer direkte
med den eksisterende `textEntryAncestor()` uden gentagne dokumentopslag.

## Tekstimport og struktur

XML'en indeholder 41 tekstposter, 59 poesiblokke, 769 fodnoter og otte
tabeller i noter. De 17 færøske kvad har hver en dansk oversættelse.
Hovedsektionerne »A. Sigurds Qvad« og »B. Anhang« er registreret uden id.
De 39 rettelser fra rettelsesarket er indført; arket er registreret som
`<errata status="applied"/>` med kildeangivelser.

Værket har `status="complete"`, alle tekstposter har
`korrektur1,korrektur2,kilde,side`, og `<workhead>` indeholder en
korrekturattest dateret 10. december 2026 med modellen `gpt-6.1-sol`.
[PR #2565](https://github.com/thabz/Kalliope/pull/2565) dokumenterer den
udførte visuelle korrektur og det tidligere frosne READY-checkpoint.
Dette beskriver importens afleverede korrekturgrundlag; senere XML-rettelser
kræver et opdateret checkpoint før endelig levering.

## Validering og udeståender

`make test` bestod efter reviewrettelserne med exitkode 0: 165 testsuiter
og 2.981 tests bestod; 1 suite og 9 tests blev sprunget over. Den målrettede
parallelteksttest består med otte tests, inklusive den nye regression for
indlejrede noter. Det regenererede sideinventar har 766 tekst-/sideposter
uden strukturelle auditfejl; dette er ikke en ny visuel korrektur.
`git diff --check` bestod.

Titelbladets QA har status `manual-review`; billedet er ikke indsat.
Den ændrede tabelvisning mangler fortsat visuel browserkontrol og et
skærmskud i PR-beskrivelsen. Disse leverancepunkter er adskilt fra
tekstimportens registrerede korrekturstatus.
