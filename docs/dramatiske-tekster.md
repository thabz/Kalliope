# Dramatiske tekster: talere, regi og rollelister

Ved skuespil, versdramaer og dramatiske samtaler skal replikker,
talerangivelser, sceneintroduktioner og korte regibemærkninger skelnes fra
hinanden. Kontrollér hver types opsætning i facsimilet; en fælles betegnelse
som »regi« betyder ikke, at alle linjerne skal have samme formatering.

- **Talerangivelser:** Brug `<nonum>`, så navnet ikke tælles som vers.
  Gengiv kildens centrering med `<center>` og spatiering med `<w>`; bevar
  anden dokumenteret fremhævelse. Sæt en blank linje over den næste
  talerangivelse, men ingen indledende blank linje lige efter `<poetry>`.
- **Sceneintroduktioner:** Brug `<wrap>` til den sammenhængende prosatekst,
  når den skal kunne ombrydes naturligt. Tilføj `<small>` og centrering,
  når facsimilet viser det. Overfør ikke automatisk denne opsætning til
  alle regibemærkninger.
- **Korte regibemærkninger mellem repliklinjer:** Gengiv lille skrift med
  inline-tagget `<small>`. På en selvstændig linje i `<poetry>` omgives
  bemærkningen også af `<nonum>`. Tilføj ikke automatisk centrering,
  `<wrap>` eller en blank linje over den.
- **Skillelinjer:** Gengiv kildens centrerede, korte streg som `---` på
  en selvstændig linje; den bliver til en centreret vandret streg ved
  rendering. Kontrollér både overgange ved samtale- og sceneoverskrifter
  og afsnitsskift inde i teksten uden overskrift. Indsæt kun streger med
  belæg i facsimilet. Sideskift alene er ikke afsnitsskift.

Eksempler på de forskellige markeringer (ikke et sammenhængende tekstuddrag):

```xml
<nonum><center><w>Palnatoke.</w></center></nonum>
<nonum><center><wrap><small>(Palnatoke sad med de ypperste Høvdinge i Salen.)</small></wrap></center></nonum>
<nonum><small>(Længe grublede han, før han igien kom til Orde.)</small></nonum>
```

**Rollelister og fortaler** er paratekst. Registrér dem som `<text
skip-index="true">` med deres sædvanlige `id`, så de bevares i værkets
indholdsfortegnelse uden at optræde i titel- og førstelinjeindekset.
Nye og omarbejdede rollelister bruger TEI P5's elementer `castList`,
`castItem`, `castGroup`, `role`, `roleDesc` og `set`. Bevar tekstens id,
kilde, kvalitetsmærker og placering i værket. En selvstændig rolleliste får
`<front>` efter tekstens metadatahoved; en `<body>` er kun nødvendig, hvis
teksten også har almindeligt indhold. `castList` kan desuden stå direkte i
`body`, fx mellem et argument og dialogen i en samlet dramatisk tekst.

```xml
<text id="grundtvig2026091320" skip-index="true">
<head>
  <title>De Talende</title>
</head>
<front>
<castList>
<castItem><role><b>Gorm hin Gamle,</b></role> <roleDesc>Leirekonge.</roleDesc></castItem>
<castGroup rend="braced">
<castItem><role><b>Knud Daneast,</b></role></castItem>
<castItem><role><b>Harald Blaatand,</b></role></castItem>
<roleDesc>deres Sønner.</roleDesc>
</castGroup>
<castItem type="list"><role>Hirdmænd.</role></castItem>
</castList>
<set>
<p>Handlingens tid og sted efter kilden.</p>
</set>
</front>
</text>
```

- `castList` har eventuelt et indledende `head` med den trykte overskrift.
  Brug ikke både dette og teksthovedets `title` til samme synlige overskrift;
  teksthovedet kan have `linktitle`, når overskriften står i listen.
- `castItem` bevarer blandet indhold: kommaer, kolon og anden tegnsætning
  mellem `role` og `roleDesc` skal skrives i XML. Visningen tilføjer intet.
- En kollektiv rolle får `type="list"`. En post kan have kun `role`, kun
  `roleDesc` eller almindelig tekst efter TEI. Fremhævelser som `b`, `i`,
  `w`, `small` og `sc` står inde i navn eller beskrivelse.
- `castGroup` kan indeholde andre grupper. `rend="braced"` forbinder
  personerne med en fælles `roleDesc` med en højreklamme i variabel højde.
  Uden `braced` vises grupperingen uden klamme. Brug aldrig løse `}` eller
  arbejdsmarkører som `[shared brace: ...]` til denne funktion.
- `rend="smallcaps"` på `castList` eller `castGroup` giver kapitæler.
  `rend` er en mellemrumsadskilt liste af typografiske anvisninger.
- `set` står i `front` og indeholder et eller flere `p` med handlingens
  ramme. `rend="center"` bevarer en centreret rammebeskrivelse.
- `front`, `castList`, `castGroup` og `set` står i kolonne 0. Hvert
  `castItem` står på én XML-linje; lange beskrivelser må ombrydes uden at
  skabe verslinjer. `pb` og noter bevares også i personlisten.

Schemaet er `schemas/kalliopework.rng`; der findes ingen aktiv DTD.
Syntaksen følger [TEI P5's personlister](https://tei-c.org/release/doc/tei-p5-doc/en/html/DR.html#DRcast).
SVG-klammen dannes kun ved rendering og gemmes aldrig i XML eller ren tekst.

En fortale med indlagte vers kan fortsat have både `<prose>` og `<poetry>`.
