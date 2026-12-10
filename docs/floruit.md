# Floruit og kildebelagte persondateringer

Floruit betegner dokumenteret eller formodet liv/virke, aldrig en levetid.
Eksisterende born, baptized og dead bevares, også med ukendte datoer.

## XML og JSON

Under period kan der efter dead stå flere floruit-elementer. Hvert udsagn
har et unikt id og kan have preferred="true", certainty="certain|probable|uncertain"
(standard certain) og approximate="true" (standard false).
Et udsagn har enten when, from og/eller to (faktisk virke), eller not-before
og/eller not-after (mulige grænser). Familierne må ikke blandes.
Hver tidsværdi har precision="year|decade|century" og era="bce|ce" samt
et positivt heltal som indhold. Århundreder er historiske ordenstal:
5 ce betyder 401–500; 5 bce betyder 500–401 f.Kr. Årtier angives med
første årstal, fx 450 ce = 450–459 og 450 bce = 459–450 f.Kr.
År 0 findes ikke. Brug præcise årsgrænser omkring tidsregningsskiftet.

Hvert udsagn kræver wording (kildens oprindelige dateringsformulering) og
mindst én source med en offentlig HTTP(S)-href og label. source kan desuden
have statement-id, property og data (originalt Wikidata-udsagn som JSON).
Flere udsagn kræver præcis ét preferred="true"; en enkelt datering vælges
automatisk. Modstridende udsagn bevares og vises alle på biografisiden.

```xml
<floruit id="eksempel" preferred="true" certainty="probable">
  <when precision="century" era="ce">5</when>
  <wording>synes at have levet i 5te Aarh. efter Chr.</wording>
  <source href="https://example.org/kilde">
    <label>Trykt kilde, s. 93</label>
  </source>
</floruit>
```

Person-API: period.floruit er et valgfrit array. Bulk-API: floruit er samme
valgfrie array på digterposten. XML-attributter bliver JSON-felter;
not-before/not-after/statement-id bliver not_before/not_after/statement_id.
Tidsværdier bliver {value: 5, precision: "century", era: "ce"}.
Sources bliver sources: [{href, label, statement_id?, property?, data?}].
Wording, kildelabel og data ændres ikke under indlæsning eller eksport.
Manglende floruit ændrer ikke det eksisterende API.

## Visning og sortering

Fælles formatter bruges i navne og biografiske oplysninger på dansk, engelsk,
tysk og fransk. Floruit vises ved navnet, når hverken fødsels-, dåbs- eller
dødsår kendes. Kronologisk sortering bruger kendt fødsel/dåb først og ellers
begyndelsen af den foretrukne floruit. Denne nøgle er aldrig et fødselsår.
Floruit indgår ikke i aldersberegning, fødselsdage, dødsdage eller tidslinjens
udledning af en persons levetid. Sorteringens nedre grænse for not-after er
ukendt; her bruges den angivne grænse som placeringsnøgle, ikke en påstået start.

## Kildemapping

Wikidata: tools/wikidata-floruit.js udleder kandidater fra P1317 (when),
P2031 (from) og P2032 (to). Udsagn holdes adskilt, også start/slut, så der
ikke opfindes en forbindelse mellem uafhængige kilder. Deprecated, somevalue
og novalue ignoreres. Udsagns-id, rank, kvalifikatorer og alle referencer
bevares i source.data. P1480 med Q5727902 giver approximate; Q18122778 giver
probable og Q13649246 uncertain. Andre kvalifikatorer bevares uden fortolkning.
Precision 9, 8, 7 bliver år, årti, århundrede; grovere/finkornet præcision,
ukendt kalender, timezone/before/after og ikke-understøttede tidsværdier
rapporteres som afviste kandidater. Tekniske årstal med grov præcision bruges
aldrig som præcise år. Århundreder følger Wikidatas historiske definition
(fx +0450 med precision 7 = 5. årh.; +0400 = 4. årh.) og bliver ordenstal.
Wikibase JSON bruger historiske årstal (-0001 = 1 f.Kr.), mens RDF bruger
astronomiske årstal (0000 = 1 f.Kr.). Værktøjet accepterer kun JSON, afviser
år 0 og anvender derfor ingen RDF-forskydning. Kandidater vælges aldrig automatisk som preferred og skrives ikke
ind af sync-wikidata.rb. Redaktøren skal kildekontrollere og vælge dem.

TEI: when svarer til when; from/to til faktisk virke; notBefore/notAfter til
mulige grænser. cert og precision fortolkes manuelt; det originale udsagn og
kilden bevares. MARC 21 Authority 046 s/t er virkeperiodens start/slut;
046 k/l er skabelsestid og må ikke automatisk blive persondatering.
046 2 beskriver kodningssystemet. EDTF skal fortolkes i dette system før
manuel registrering; EDTF 04XX er 400–499 og ikke historisk 5. århundrede.
Trykte kilder: afskriv dateringsordlyden i wording, angiv konkret side i
source og vælg præcision og usikkerhed særskilt. Ingen automatisk masseimport.

Kildereferencer for mappingen:
[Wikibase JSON](https://doc.wikimedia.org/Wikibase/master/php/docs_topics_json.html#time),
[Wikidata Help:Dates](https://www.wikidata.org/wiki/Help:Dates),
[TEI floruit](https://tei-c.org/release/doc/tei-p5-doc/en/html/ref-floruit.html),
[MARC 046](https://www.loc.gov/marc/authority/ad046.html).

Kandidatværktøjet læser et lokalt Special:EntityData-JSON-snapshot:
`node tools/wikidata-floruit.js entity.json`. Det skriver JSON på stdout og
rapporterer afvisninger uden at ændre eksisterende personmetadata.
