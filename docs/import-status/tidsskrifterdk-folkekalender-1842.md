# Dansk Folkekalender for 1842 — import standset

## Kilde og dokumenteret mangel

Arbejdet vedrører [issue #2395](https://github.com/thabz/Kalliope/issues/2395),
del af #2393: gennemgang af *Dansk Folkekalender for 1842*, udgivet af
Selskabet for Trykkefrihedens rette Brug, Kjøbenhavn, 1841.

Den anviste digitalisering er [Internet Archive: dansk-folkekalender-for-1842](https://archive.org/details/dansk-folkekalender-for-1842),
ARK `ark:/13960/s2zhkdv3zd4`. PDF-filen hedder
`Dansk_Folkekalender_for_1842.pdf`.

[Internet Archives metadata](https://archive.org/metadata/dansk-folkekalender-for-1842)
oplyser udtrykkeligt: »Raderingerne med Niels Juel og Ludvig Holberg mangler.«
Metadataene angiver desuden udgivelse i december 1841 og F. C. Olsen som
redaktør. Manglen er dermed dokumenteret af digitaliseringens beskrivelse;
den er ikke udledt af OCR eller huller i den trykte paginering.

De to manglende billedblade betyder, at digitaliseringen ikke dokumenterer
hele udgavens billedudstyr. Der er ikke dermed påvist manglende digttekst.
Bladenes trykte sidetal, oprindelige placering, tilstødende PDF-sider og
facsimilefilnavne er ikke fastslået. Ingen tekster er udpeget som berørte af
en tekstlakune, og tekstsidernes fuldstændighed er ikke kontrolleret.

## Udført før standsning

- Kildens metadata og filfortegnelse er kontrolleret.
- [Dansk Forfatterleksikons årgangsregister](https://danskforfatterleksikon.dk/1850p/p58262.htm)
  er konsulteret. Registeret omfatter flere årgange og bidrag registreret alene
  under forfatternavn; det erstatter ikke en sidevis gennemgang af 1842.
- En websøgning efter årgangen og Holberg-billedet fandt ikke et verificeret
  komplet alternativt facsimile.
- `tools/ocr-environment` er kørt; de eksisterende PDF- og OCR-værktøjer findes.
- Ingen PDF-sider er OCR-behandlet, transskriberet eller korrekturlæst som led
  i denne import. Ingen XML-tekster eller facsimileaktiver er tilføjet.

Importen er standset ved kildekontrollen efter `pdf-to-kalliope`-skillens
regel om manglende facsimilesider. Dette er en statusrapport, ikke en
færdig registrering af årgangens digte.

## Forudsætning for genoptagelse

Find et komplet facsimile af samme udgave eller dokumenterede scanninger af
de to manglende billedblade med sikker tilknytning til udgaven. Løse portrætter
af samme personer er ikke i sig selv dokumentation for netop disse blade.
Afklar bladenes placering og kortlæg derefter hele scannets sidedækning.

Herefter udestår hele den bestilte tekstgennemgang: digte, oversættelser og
selvstændigt identificerbare vers i prosa, kontrol af forfatterregistreringer,
sammenhold med Kalliope samt indsættelse af relevante tekster og varianter
med kilde, sidetal og facsimile. Også eventuelle rettelsesark skal undersøges.
