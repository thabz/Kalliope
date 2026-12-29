---
name: add-translation-original
description: Opspor, udvælg og indsæt den dokumenterede originaltekst til en oversættelse i Kalliope, og forbind de konkrete tekstversioner. Brug når en originalversion skal tilføjes eller en oversættelses original skal identificeres; brug ikke til almindelig import uden en oversættelsesrelation.
---

# Tilføj originaltekst til en oversættelse

Find og indsæt en dokumenteret tekstversion, som den konkrete oversættelse med
sikkerhed bygger på eller svarer til. Et historisk korrekt forlæg foretrækkes,
men manglen på det må ikke blokere for indsættelsen af en sikkert identificeret
original i en nyere udgave. Læs og følg
[`docs/originaltekster-til-oversaettelser.md`](../../../docs/originaltekster-til-oversaettelser.md)
samt `AGENTS.md`, `docs/style-guide.md`, `docs/alle-danske-digtere.md`,
`docs/xml-work-format.md` og `docs/kalliope-masterplan.md` før ændringer.

## Eksterne kildehenvisninger

Vis eksterne kildehenvisninger med Kalliopes krøllede kildeikon `↬`, aldrig
som tekstlinks. Brug `source/@href` til tekstens kilde; i en selvstændig
historisk eller tekstkritisk note står citationen som tekst efterfulgt af
`<a href="https://example.org/digitalisering">↬</a>`. Interne tekstlinks er tilladt.
Link aldrig direkte til digte på eksterne hjemmesider, heller ikke med et ikon.
Indsæt digtet på Kalliope og link internt, eller giv en bibliografisk henvisning
til en trykt kilde. Et link til digitaliseringen af den trykte kilde må vises
med kildeikonet. Dette gælder også originaltekster til oversættelser.

## Afstem alle oversættelser i det aftalte udvalg

Lav en arbejdsliste pr. tekst-id ud fra trykkets overskrifter, signaturer,
indledninger, indholdsfortegnelse og noter. Medtag også mulige bearbejdelser
og tekster uden forlægsnote. Registrér oversatte mottoer særskilt, så et
fund til et motto ikke tæller som fund til et digt.

1. Gruppér efter originalforfatter. Efter opslag i Kalliope gennemgås
   relevante digitaliserede samlinger, indholdsfortegnelser og registre.
   Afprøv en fundet samling på alle resterende tekster af samme digter.
2. Gennemgå hver uløst tekst igen med en anden metode. Skift fx fra
   titelsøgning til sjældne ordpar i originalens sprog, parallelle udgaver
   eller gennemgang af sidebilleder. Ved dårlig fraktur-OCR skal relevante
   registre og sider kontrolleres visuelt. Et tomt OCR-resultat udelukker
   ikke teksten. Følg konkrete spor, så længe de kan afprøves.
3. Notér for hver uløst tekst de undersøgte udgaver med links, søgeord
   eller gennemgåede sider, hvorfor eventuelle kandidater blev fravalgt,
   og næste spor eller konkret adgangshindring. Saml fælles kilder pr.
   digter og angiv de berørte tekst-id’er. Hold søgeloggen uden for XML.
4. Afstem arbejdslisten mod de faktiske relationer efter build. Opgiv i
   overdragelsen og en eventuel PR, hvor mange der allerede var forbundet,
   hvor mange der nu er forbundet, og hvilke der stadig er uafklarede.
   Redegør særskilt for afkræftede formodninger og identificerede originaler,
   der endnu mangler at blive indsat. En uundersøgt tekst må aldrig tælles
   som en forgæves søgning.

## Arbejdsgang

1. Identificér oversættelsen, dens oversætter, den oplyste originalforfatter og
   alle spor om titel, førstelinje, sprog, datering og benyttet udgave. Søg først
   efter personer, værker og tekstforekomster i Kalliope.
   Prøv også en anden ordstilling i titlen. Petersens »Aand og Hjerte«
   hedder fx »Herz und Geist« hos Emil Rittershaus. Søg på særprægede
   vendinger og omkvæd i hele samlingen, også i nummererede deldigte
   uden egen titel.
2. Sammenlign kandidater tekstligt. Opret kun relationen ved et sikkert match;
   titel eller forfatter alene er utilstrækkeligt. Sammenhold stroferne
   enkeltvis og i rækkefølge. Undersøg, om oversættelsen gengiver et
   deldigt eller et udvalg af strofer. Angiv i forlægsnoten, hvilke dele
   der er oversat, når det kan fastslås. Petersen gengiver fx strofe 1,
   2 og 4 af Julius Sturms »Sonntag« i »Søndag«. Bevar
   `note/@unknown-original-by`, hvis forfatteren kendes, men den konkrete
   original ikke kan identificeres.
   Ved forgæves søgning med ukendt originalforfatter sætter eller opdaterer du `original-not-found-on`
   på oversættelsens `<text>` med søgedatoen (YYYY-MM-DD).
   Fjern attributten, når originalforfatteren eller forlægget identificeres.
3. Foretræk oversætterens dokumenterede trykte udgave eller den nærmeste
   samtidige trykte udgave med samme tekstlige form. Hvis ingen af dem er
   tilgængelige, må en troværdig nyere trykt eller digital udgave bruges, når
   originalteksten stadig kan identificeres sikkert; dokumentér den nyere kilde
   på originalteksten og i PR-beskrivelsen. Det historisk korrekte forlæg er en prioritet, ikke et adgangskrav.
   Vælg ikke automatisk den ældste version.
4. Opret normalt den valgte publikation som et selvstændigt værk
   hos originalforfatteren. Brug samtidig `$add-kalliope-work`; brug også
   `$pdf-to-kalliope` for en komplet scannet PDF. Sæt værket til `incomplete`,
   hvis kun en del af publikationen indføres.
5. Angiv fuld bibliografisk kilde og sidetal efter dokumentets regler. I
   `andre.xml` skal den fulde `<source>` stå direkte på hvert digt, aldrig i
   `<workhead>`. Læg eksterne links i `source/@href`, aldrig i et indlejret
   `<a href>`, og skriv ikke »Teksten følger ...« i en note.
6. Forbind oversættelsen med den konkrete indsatte tekstversion gennem
   Kalliopes gældende oversættelsesrelation. Opret ikke en generisk relation til
   digteren. En nyere udgave må være relationens mål, når teksten matcher
   sikkert, og det historiske forlæg ikke er tilgængeligt.
   Forlægsnoten skal nævne den kendte originalforfatter og forklare relationen til
   digtlinket, fx:
   `<note>Gendigtning af Goethes <xref type="translation" poem="goethe2026101802"/>.</note>`.
   »Oversættelse af«, »Gendigtning af« og »Fri gendigtning af« er eksempler,
   ikke en udtømmende liste. Præciseringer og flere digtlinks er tilladt.
   Vælg frit fuldt navn eller efternavn alene efter sammenhængen. »Byron«,
   »Schiller« og »Goethe« er tilstrækkeligt; brug mere af navnet, når et
   efternavn som »Møller« kan pege på flere personer.
   Digttitlen kommer fra linkets mål; visningen sætter selv »…« omkring den.
   Ved uddrag bruges fx `<xref type="translation" poem="id" verses="15-16"/>`
   i en note med `editorial="true"`. Hold id’et rent. Tilføj kun
   `target-verses` ved afvigende linjenumre, eller brug det alene, hvis
   versene allerede er nævnt. Se afsnittet om vershenvisninger i `docs/xml-work-format.md`.
   Skriv digternavnet som almindelig tekst, aldrig som person- eller digterlink.
   Kun digtlinks på formen `<xref poem="..."/>` må være klikbare i forlægsnoten.
   Forlægsnoten beskriver relationen. Måltekstens registrerede udgave, kilde og
   indførelse beskrives på målteksten selv, ikke ved det indgående link.
   Skriv fx ikke »Originalteksten er registreret efter udgaven fra 1847.« i
   oversættelsens note. Undlad også generiske forbehold som »det benyttede
   eksemplar er ikke dokumenteret« og »oversætterens benyttede udgave er ikke
   identificeret«; dokumentér udgavevalget på originalteksten og i PR-beskrivelsen.
   Historiske oplysninger om oversætterens benyttede
   forlæg og tekstlige forskelle kan fortsat beskrives i forlægsnoten.
   Når du indsætter oversættelseslinket, skal du fjerne `type="translation-source"`
   fra noten og sikre, at teksten hverken har `unknown-original-by` eller
   `original-not-found-on`. Bevar notens bibliografiske oplysninger.
   Brug aldrig et bart digtlink som note.
   Originalteksten må ikke have redaktionelle noter, der peger tilbage på
   oversættelserne, hverken med links eller omtale af oversættere og deres
   tekstvalg. Beskriv sådanne forhold i oversættelsens forlægsnote.
   Bevar selvstændige tekstkritiske og historiske oplysninger om originalen
   i dens egne noter, fx om beskadiget overlevering eller usikker tilskrivning.
7. Formatér de ændrede XML-filer, kontrollér diffen og kør hele testpakken.
   Dokumentér søgning, udgavevalg, tekstligt belæg og eventuelle åbne spørgsmål
   i overdragelsen og PR-beskrivelsen.

Følg repositoryets godkendelsesregler for commit, push og PR. Skillen giver
ikke selv yderligere tilladelse til eksterne ændringer.

## Personarbejde

Brug `$add-kalliope-person`, når en person skal oprettes eller beriges.
Almindelige opslag efter eksisterende person-id kræver ikke person-skillen.
Ved PR-forberedelsen efter tekstimport afstemmes tekstønsker efter
[person-skillens værkregistrering](../add-kalliope-person/references/works.md)
mod et opdateret JSONL-korpus. Rapporten køres samlet for PR'en og ikke efter
hvert build.
