# Faksimilernes ophav

Ved gennemgangen i december 2026 fik 560 værker en kreditering på i alt
606 værkkilder. Flere kilder kan henvise til samme faksimile. Et værk
med flere forskellige ophav tæller med i hver relevant række.

| Faksimile fremstillet af | Værker | Kilder | Forskellige billedmapper |
| --- | ---: | ---: | ---: |
| Det Kgl. Bibliotek | 385 | 395 | 348 |
| Google | 71 | 106 | 75 |
| Internet Archive | 61 | 61 | 23 |
| Niels Jensen | 41 | 41 | 30 |
| Claus Rønlev | 2 | 2 | 2 |
| Getty Research Institute | 1 | 1 | 1 |

## Grundlag

Første side blev hentet for alle 937 billedmapper og sammenlignet med
kendte krediteringssider. For en del af bøgerne kunne et vandmærke på en
senere side identificere Google. Ved eksterne PDF'er blev også første
sider og tilgængelige metadata undersøgt. XML-kommentaren ved kilden
henviser til billedet, PDF'en eller katalogposten.

På [første side i Charis 1801](https://archive.org/download/charis-1801/page/n0_w450.jpg)
står både »Den uforbederlige bibliotekar« og Niels Jensen. Alle ti årgange
og samleposten krediterer ham. Dansk Forfatterleksikon er nævnt i
kildekommentarerne.

I Internet Archives metadata kan feltet `scanner` angive Google, et
scanningsapparat eller et uploadprogram. Ved kreditering af Internet
Archive er oplysninger om apparat, scanningscenter og operatør sammenholdt.
Se fx [registreringen af Almanach des Muses](https://archive.org/metadata/almanachdesmuses1797pari/metadata).
Et uploadprogram alene identificerer ikke ophavet.

## Uafklarede kilder

458 billedmapper og 52 yderligere kildeposter med et PDF-link uden
billedmappe manglede sikker dokumentation efter gennemgangen. En del
førstesider viser kun bindet eller titelbladet. Nogle eksterne filer
kunne ikke hentes. Andre nævner alene eksemplarets ejer eller netudgiveren.

Disse kommandoer giver den aktuelle opfølgningsliste med værkfil,
kilde-id, billedmappe og link. Første liste omfatter faksimiler og
direkte PDF-links. Den anden medtager også øvrige eksterne kilder,
herunder katalogposter og tekstudgaver.

```sh
tools/facsimile-credits | awk -F '\t' 'NR == 1 || (!$5 && ($3 || tolower($4) ~ /\.pdf/))'
tools/facsimile-credits | awk -F '\t' 'NR == 1 || !$5'
```

Se [XML-vejledningen](xml-work-format.md) om kildekontrol og registrering.
