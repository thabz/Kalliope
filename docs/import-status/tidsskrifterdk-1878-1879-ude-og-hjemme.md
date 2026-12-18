# Ude og Hjemme, anden årgang: import og dokumenteret kildehul

> **Tilføjelse 18. december 2026.** Første import er siden suppleret med Herman Bangs tre portrætter i »Vor Realismes Forfattere« (nr. 91, 92 og 95). Nedenstående status og korrekturoplysninger gælder den oprindelige import.

Opgave: #2512. Kildegennemgang afsluttet 5. december 2026.

Digte, noveller og relevante litterære citater fra de bevarede sider er
indsat og gennemgået i uafhængig anden facsimilekorrektur. Alle 547 fysiske
scanblade er gennemgået, inklusive indholdsfortegnelse og billedindstik.
Årgangen er fortsat `incomplete`, fordi den er et litterært udvalg og
kilden mangler to trykte sider.

## Kilde og dokumenteret mangel

*Ude og Hjemme. Nordisk illustreret Ugeblad*, anden årgang, 1878–1879,
udgivet af F. Hendriksen, Kjøbenhavn, hovedkommission Gyldendalske
Boghandels Sortiment (Lehmann & Stage), trykt hos J. Jørgensen & Co.

Kilden er [Internet Archives farvescanning](https://archive.org/details/ude-og-hjemme-aarg-2),
PDF-filen [Ude_og_Hjemme_Aarg2.pdf](https://archive.org/download/ude-og-hjemme-aarg-2/Ude_og_Hjemme_Aarg2.pdf),
med 547 scanningssider. Trykt side **506–507 mangler** i nr. 103:

| Scanblad (nulbaseret) | PDF-side (enbaseret) | Facsimilefil | Faktisk trykt side |
| --- | --- | --- | --- |
| 524 | 525 | `524.jpg` | 505 |
| 525 | 526 | `525.jpg` | 508 |

Hullet er verificeret direkte på farvebillederne af
[side 505](https://archive.org/download/ude-og-hjemme-aarg-2/page/n524.jpg)
og [side 508](https://archive.org/download/ude-og-hjemme-aarg-2/page/n525.jpg).
Scandata angiver fejlagtigt scanblad 524 som side 507. Billedtillæggene
på scanblad 541–546 indeholder ikke de manglende sider.

Indholdsfortegnelsen dokumenterer Erik Skrams »I Solen« på side 506 samt
Benj. W. Richardsons »Nutidssygdomme. En Anmeldelse« og »En Rettelse fra
Overlærer J. Løkke« på side 507. Selve teksten og rettelsens ordlyd kan
ikke kontrolleres i denne scanning og er ikke rekonstrueret.

Manglen er dokumenteret i [første issue-kommentar](https://github.com/thabz/Kalliope/issues/2512#issuecomment-7414195194)
og [supplerende kommentar med indholdsfortegnelsens titler](https://github.com/thabz/Kalliope/issues/2512#issuecomment-7426677000).
Brugeren bad udtrykkeligt om at fortsætte med de bevarede sider.

»Susannes Mand« afslutter sit føljetonafsnit på side 505 med »(Sluttes.)«
før »Vittorio Alfieri«. Der er ikke dokumenteret et hul i selve novellen.

## Leverance og kontrol

Importen leveres sammen med tredje årgang i [PR #2520](https://github.com/thabz/Kalliope/pull/2520).
Originalforlæg, sikre variantrelationer og personmetadata er kildekontrolleret.
Alle 159 poesiblokke i anden årgang har manuelle, kildebaserede tællinger;
alle 295 kandidater i den ufiltrerede helværksanalyse har individuelle dispositioner.
De offentlige farvefacsimiler er overført og kontrolleret. OCR er et
hjælpemiddel og er ikke brugt som korrekturattest.

Detaljerede kildejournaler og checkpoints ligger uden for repositoryet i
`/tmp/kalliope-2512-2513/`. PR-beskrivelsen angiver de endelige test- og CI-resultater.

Hvis trykt side 506–507 senere fremskaffes fra samme udgave, skal oprindelse,
placering og fuld ordlyd verificeres før supplering af importen.
