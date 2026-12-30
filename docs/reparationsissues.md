# Skriv et reparationsissue om manglende sider

Brug [#3016 om A. C. Meyers *Haandværker Viser*](https://github.com/thabz/Kalliope/issues/3016)
som model. Læseren skal kunne finde fejlen i PDF'en, kontakte biblioteket
og senere kontrollere reparationen uden at genlæse importens PR.

## Afgræns sagen

1. Søg i åbne og lukkede issues efter titel, forfatter, katalog-id og PDF-filnavn.
   Genbrug et dækkende issue. Saml alle kendte mangler i samme digitalisering
   i ét reparationsissue med labelen **Afventer reparation**.
2. Kontrollér [KB's digitale katalogpost og PDF](kb-digital-links.md).
   Brug det permanente link til posten med digitaliseringen og det direkte
   link til den kontrollerede PDF. Kontrollér, at begge gælder samme udgave.
3. Sammenhold billederne før og efter hvert hul med trykkets paginering.
   Skeln mellem manglende billeder, fejl i trykkets sidetal og dokumenterede
   blanksider. Angiv, hvad der er set, og hvad der stadig er ukendt.
4. Henvis fra importens PR og importstatus til reparationsissuet uden
   lukkeord. Bevar `Fixes` for det oprindelige importissue. Følg
   [reglerne for udeladte bidrag](xml-work-format.md#udeladte-bidrag-i-ufuldstændige-værker).
   Ved ukendt titel dokumenteres hullet i importstatus og reparationsissuet
   uden at opfinde en titel til indholdsfortegnelsen.

## Titel og beskrivelse

Skriv fx **A. C. Meyer, Haandværkerviser (1900) – skaf de manglende s. 14–15**.
Tilpas skabelonen nedenfor. Fjern irrelevante felter og alle pladsholdere.

- Angiv udgavens år, ikke digitaliseringsåret. Brug kantede parenteser om
  et dokumenteret år, der ikke er trykt i udgaven, fx `[1900]`.
- Brug PDF-læserens sidetal fra 1 i linkene. Kontrollér de faktiske
  billedfilnavne. I #3016 svarer PDF-side 13 til `012.jpg`.
- Angiv kun verificerede bidrag, søgninger og henvendelser. Ved mangler
  først eller sidst i filen angives den nabo, der findes.

## Beskeden til KB

Hold beskeden ultrakort. Skriv forfatter, titel og år på første linje.
Bed om én konkret handling. Gentag begge fulde URL'er inde i beskeden
med en tom linje imellem. Brug en citeret tekstblok som nedenfor, så
teksten kan kopieres uden HTML, linketiketter eller Markdown-koder.

Brug **Forslag til besked til Det Kongelige Bibliotek** indtil afsendelsen
er bekræftet. Derefter erstattes overskriften med fx **Følgende er sendt
til Det Kongelige Bibliotek den 24. december 2026.** Brug den faktiske
afsendelsesdato og den afsendte ordlyd. At oprette et issue sender ikke
beskeden til biblioteket.

## Skabelon til issuebeskrivelsen

````markdown
## Manglende opslag

[Forfatter, titel, øvrige medvirkende, bind, udgave, sted, forlag og år.
Medtag relevante kendetegn som pladenummer eller signatur.]

[KB’s katalogpost](KATALOG_URL) · [Direkte link til PDF](PDF_URL)

PDF'en har [antal] sider. [Kort oversigt over trykte sider og PDF-sider.]
Trykt s. [interval] mangler.

- [PDF-side X](PDF_URL#page=X) (`filnavn`) viser trykt s. [nr.] og slutter med »…«.
- [PDF-side Y](PDF_URL#page=Y) (`filnavn`) viser trykt s. [nr.] og begynder med »…«.

[Berørte tekster, eventuelle ukendte forhold og søgning efter et andet
eksemplar af samme udgave.]

### Henvendelse

Forslag til besked til Det Kongelige Bibliotek

> ```text
> Forfatter: Titel (år)
>
> S. X–Y mangler i skanningen. Vil I skanne opslaget? På forhånd tak!
>
> KATALOG_URL
>
> PDF_URL
> ```

### Når opslaget foreligger

- [ ] Kontrollér udgaven, og indsæt og korrekturlæs det manglende indhold i `værkfil`.
- [ ] Kontrollér facsimilerne i `billedmappe`, sideantal, filnavne, sideskift og alle efterfølgende sidehenvisninger.
- [ ] Opdatér importstatus og eventuelle poster i indholdsfortegnelsen. Gennemfør færdigkontrollen, før værket markeres komplet.

Importissue #NUMMER · PR #NUMMER
````

Hvis importens PR endnu ikke findes, tilføjes henvisningen efter oprettelsen.
Hold reparationsissuet åbent, indtil alle dokumenterede mangler er afhjulpet.
