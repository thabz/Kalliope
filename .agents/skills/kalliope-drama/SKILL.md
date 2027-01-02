---
name: kalliope-drama
description: Indsæt, ret eller kontrollér skuespil, versdramaer og dramatiske samtaler i Kalliope-XML, også i tidsskrifter. Brug ved rollelister, talerangivelser, sceneskift og regi. Almindelig citeret tale i digte og prosa falder udenfor.
---

# Dramatiske tekster i Kalliope

Læs [reglerne og XML-eksemplerne](../../../docs/dramatiske-tekster.md).
Følg den almindelige import- eller korrekturgang for resten af opgaven.

1. Afgræns den dramatiske tekst i kilden. Skeln mellem titelblok,
   rolleliste, handlingens tid og sted, scener og replikker. Bevar en
   indlejret rolleliste i stykket, når trykket viser den der.
2. Sammenhold rollerne med talerangivelserne. Kontrollér forkortelser og
   navnevarianter i trykket, før du retter dem. En fælles klamme skal
   omfatte præcis de roller, som deler beskrivelsen.
3. Følg hver replik hen over sideskift. Skeln mellem sceneintroduktioner,
   korte regibemærkninger og talte vers. Ved strofeanalyse skal du vurdere,
   om et mellemrum markerer talerskift eller strofeskel. Ved en selvstændig
   sang i stykket følges [reglerne for indlagte digte](../../../docs/xml-work-format.md#sammenhængende-digte-inde-i-andre-tekster).
4. Validér ændrede værkfiler fra repositoryets rod med
   `xmllint --noout --relaxng schemas/kalliopework.rng FIL.xml`.
   Sammenhold den berørte visning med trykket. Kontrollér ved talerskift,
   at talernavne og selvstændigt regi ikke tælles som vers. Se efter
   dobbelte overskrifter, forkert klammehøjde og utilsigtede linjeskift
   i rollelisten, også på en smal skærm.
