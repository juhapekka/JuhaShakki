# JuhaShakki – testausdokumentti

Päivitetty 9.12.2026. Kaikki 37 automaattista testiä läpäisivät samalla päivämäärällä tehdyn kattavuusajon. Testejä ei ohitettu.

## Testausmenetelmä

Automaattiset testit on toteutettu node.js:n node:test testikehyksellä ja node:assert/strict tarkistuksilla. 

Testien [lataaja](../test/helpers/load-app.js) suorittaa pelin JavaScript-tiedostot eristetyssä node:vm ympäristössä samassa järjestyksessä kuin HTML sivu suorittaisi. Jokainen lataus luo uuden testiympäristön. Käyttöliittymän tarvitsemat elementit korvataan olioilla joiden avulla voidaan tutkia esimerkiksi korostettuja ruutuja ja tilatekstiä.

Worker-vastaukset ja ajastimet ohjataan testeissä käsin, jotta kesken haun tapahtuva uuden pelin aloitus ja myöhästyneet vastaukset voidaan testata toistettavasti. Lisäksi workerin oma skripti suoritetaan erillisessä vm-ympäristössä, jossa se lataa oikeat hakulogiikan tiedostot ilman käyttöliittymää.

Testit tarkistavat sekä yksittäisiä toimintoja että useamman toiminnon yhteistyötä. Ne eivät käytä oikeaa selainta eivätkä testaa sivun ulkoasua tai koko peliketjua pelaajan klikkauksesta tietokoneen vastasiirtoon.

## Mitä on testattu?

Testeissä käytetään tavallista aloitusasemaa, käsin kirjoitettuja lautatilanteita ja yhtä ennalta tunnettua keinotekoista hakupuuta. Laudat ovat 64-alkioisia taulukoita, joissa käyttämättömät ruudut ovat null. Syötteet ovat ennalta määrättyjä, ts. satunnaisuus ei vaikuta tuloksiin.

| Testitiedosto | Testien määrä | Testattavat asiat |
|---|---:|---|
| [moves.test.js](../test/moves.test.js) | 16 | Suora hyökkäystarkistus, kuninkaan liikkeet, sotilaan kaksoisaskel, laudan reunat ja värit, aloitusaseman siirrot sekä käyttöliittymän kohderuutujen korostus. |
| [minimax.test.js](../test/minimax.test.js) | 6 | Arviointifunktio, syvyysraja, maksimointi ja minimointi, matti ja patti, siirtovalinta sekä alpha–beta-karsinta. |
| [difficulty.test.js](../test/difficulty.test.js) | 2 | Vaikeusasteen näyttäminen ja valitun vaikeuden välittäminen haulle. |
| [worker.test.js](../test/worker.test.js) | 6 | Worker-skriptin hakutulos, vuoron lukitus, ajastimen ja haun peruminen, vanhat vastaukset sekä workerin virheet. |
| [history.test.js](../test/history.test.js) | 7 | Historia, aiempien asemien näyttäminen ja palaaminen peliin, uusimman aseman tunnistaminen, workerin vastaus historian näytön aikana, uuden pelin aloitus, syöntien ja korotusten näyttäminen historiasta. |
| **Yhteensä** | **37** | |

Seuraavat esimerkit kuvaavat testien syötteitä ja odotettuja tuloksia. Niiden tarkistukset läpäisivät 9.12.2026 suoritetun testiajon.

| Syöte tai tilanne | Tarkistettava tulos |
|---|---|
| Valkoinen kuningas d4:ssä ja musta kuningas h8:ssa, muut ruudut tyhjiä | Valkoisella kuninkaalla on kaikki kahdeksan viereistä ruutua käytettävissä. |
| Valkoinen kuningas a1:ssä ja musta kuningas h8:ssa | Kohteet ovat vain b1, a2 ja b2; siirrot eivät kierrä laudan reunan yli. |
| Erikseen muodostetut sotilaan, ratsun ja kuninkaan uhkaamat ruudut sekä tornin hyökkäyslinjan paljastava liike tai syönti | Kuninkaan siirtyminen uhattuun ruutuun estetään. |
| Tavallinen aloitusasema | Molemmilla väreillä on 20 laillista siirtoa. Siirtojen laskeminen ei muuta lautaa. Arviointifunktion tulos on 0. |
| Valkoinen kuningas a1:ssä, musta kuningas h8:ssa, musta torni a6:ssa ja valkoinen kuningatar a4:ssä | Syvyydellä 0 molempien vuorojen arvio on -400. Syvyydellä 1 mustan minimax-arvo on 500 ja valkoisen -900. Mustan siirtohaku parametrilla 1 valitsee tornin siirron a6–a4 eli kuningattaren syönnin. Alkuperäinen lauta säilyy ennallaan. |
| Musta kuningas a8:ssa, valkoinen kuningatar b7:ssä ja valkoinen kuningas c6:ssa | Mustan matti tunnistetaan: arvot ovat -100000 syvyydellä 0 ja -100002 syvyydellä 2. Väreiltään vaihdetussa asemassa valkoisen matin arvot ovat 100000 ja 100002. |
| Musta kuningas a8:ssa, valkoinen kuningatar c7:ssä ja valkoinen kuningas c6:ssa | Mustan patti tunnistetaan ja tulos on 0 syvyyksillä 0 ja 2. |
| Keinotekoinen hakupuu max(min(3, 5), min(2, 100)) | Tulos on 3. Vain lehdet 3, 5 ja 2 arvioidaan: lehti 100 karsitaan. Vastaluvuilla ja valkoisen vuorolla tulos on -3 ja vastaava karsinta toimii. |
| Aloitusasemassa valitaan e2-sotilas | Käyttöliittymä korostaa e3- ja e4-ruudut. Vastustajan nappulan tai muun tyhjän ruudun valitseminen ei vaihda valintaa. |
| Vaikeusvalinnat easy, normal ja difficult | Workerille lähetetään nykyinen lauta ja vastaavasti syvyys 0, 2 tai 5. Testissä worker korvataan viestit tallentavalla oliolla. Uuden pelin tilatekstin testissä varmistetaan myös valitun vaikeuden näkyminen. |
| Aloitusasemasta e2-e4 ja workerin vastauksena e7-e5 | Historiassa on kaksi riviä, e2-e4 ja e7-e5. Uusin siirto on merkitty näytettäväksi ja aiempi rivielementti säilyy samana vastauksen jälkeen. |
| Samassa asemassa hiiren pointteri viedään ensimmäisen siirron kohdalle | Laudalla näytetään e2-e4 jälkeinen asema. Historian katselua osoittava css otetaan käyttöön, laudan painikkeet pois käytöstä ja siirtoyritykset estetty. Pointterin poistuessa palataan e7-e5 jälkeiseen asemaan, aiempi valinta säilyy. |
| Pointteri viedään uusimman siirron päälle | Uusimman siirron katselu ei lukitse lautaa historiaksi. |
| Osoitin on e2-e4 rivillä ja samalla worker palauttaa e7-e5 | Pelilauta päivittyy mutta näkyvissä säilyy e2-e4 jälkeinen asema. Pointterin poistuminen tuo näkyviin uusimman aseman. |
| Uusi peli aloitetaan vanhan aseman katselun aikana | Historia tyhjenee ja ui palautuu aloitusasemaan. |
| Aloitusasemasta a2-a4 h7-h5 a4-a5 h5-h4 a5-a6 h4-h3 a6-b7 h3-g2 b7-a8 g2-f1 | Historiasta näytetyissä asemissa näkyy syönnit b7 ja g2 ja valkoinen kuningatar a8 ja musta kuningatar f1. |

Arviointifunktion testeissä varmistetaan lisäksi kuningattaren pisteiden etumerkki ja sotilaan, ratsun ja lähetin keskustassa sijaitsemisen hyöty. Sotilaattomalla lähtöasemalla tarkistetaan myös että omat nappulat ja vastustajan kuningattaren uhka estävät kuninkaan siirrot oikein.

Suoran hyökkäystarkistuksen testeissä tarkistetaan tornin, lähetin ja kuningattaren linjat sekä molempien värien nappuloiden aiheuttamat esteet, sotilaiden hyökkäyssuunnat, ratsujen ja kuninkaiden uhkat ja reunojen yli kiertymisen estäminen. 20 ennalta valitulla siirrolla rakennetussa asemassa verrataan molempien värien kaikkien ruudun uhkatietoa attackOnly listojen avulla laskettavaan tulokseen. Kaikki 30 automaattista testiä läpäisivät 3.12.2026.

## Testien toistaminen

Testit tarvitsevat Node.js:n ja npm:n. Projektin juuressa suoritetaan:

```sh
npm test
```

Yksittäisen testitiedoston voi ajaa esimerkiksi näin:

```sh
node --test test/minimax.test.js
```

Historiatestit voi ajaa vastaavasti komennolla 

```sh
node --test test/history.test.js
```

## Yksikkötestauksen kattavuusraportti

Kattavuus mitataan Node.js:n omalla testikehyksellä ilman ulkoisia riippuvuuksia. Raportin voi toistaa suorittamalla projektin juuressa:

```sh
npm run test:coverage
```

Komento käyttää --experimental-test-coverage toimintoa ja rajaa raportin public/*.js-tiedostoihin. Testikoodi ei vaikuta alla oleviin prosentteihin. Testilatauksissa vm-ympäristölle annetaan lähdetiedostojen absoluuttiset polut minkä avulla mittaus tunnistaa myös vm:ssä suoritettavan pelikoodin.

Mittaus 9.12.2026, Node.js v22.13.0, kaikki 37 testiä läpäisivät:

| Tiedosto | Rivit % | Haarat % | Funktiot % |
|---|---:|---:|---:|
| [ai-worker.js](../public/ai-worker.js) | 100,00 | 100,00 | 100,00 |
| [ai.js](../public/ai.js) | 100,00 | 100,00 | 100,00 |
| [app.js](../public/app.js) | 92,65 | 89,47 | 100,00 |
| [board.js](../public/board.js) | 100,00 | 100,00 | 100,00 |
| [moves.js](../public/moves.js) | 100,00 | 99,13 | 100,00 |
| [ui.js](../public/ui.js) | 100,00 | 98,11 | 94,44 |
| **Pelikoodi yhteensä** | **98,74** | **97,79** | **98,18** |

Rivikattavuus kertoo suoritetut rivit, haarakattavuus ehtojen eri suorituspolut ja funktiokattavuus nimensä mukaisesti kutsutut funktiot. Esimerkiksi app.js:n suorittamatta jäivät raportin mukaan rivit 28, 36..41 ja 64..66. Rivinumerot ja prosentit muuttuvat koodin ja testien kehittyessä; ajantasaiset tiedot saa yllä olevalla komennolla.

## Testauksen rajaukset ja kehitys

Nykyinen mattitesti tunnistaa jo päättyneen aseman mutta se ei vielä osoita että tekoäly löytää useamman siirron pakotetun matin tai osaa välttää vastustajan mattijatkon. Alpha–beta-karsinnan testi tarkistaa pienen tunnetun puun; laajempaa vertailua tavalliseen minimaxiin ei ole tehty. 

Sotilaan kaksoisaskelta ja kuninkaan liikkumista testataan erikseen. Historiatestissä tarkistetaan molempien pelaajien sotilaan korotus kuningattareksi.

Ulkoasua ei varmisteta automaattisesti. Historiatestit tarkistavat näihin liittyviä tapahtumia korvatuilla elementeillä. 

## Empiirinen testaus ja kuvaajat

Hakuaikoja mitataan erillisellä [mittausskriptillä](../scripts/benchmark.js). Se käyttää samoja Node.js työkaluja kuin muut testit, eli ilman ulkoisia riippuvuuksia.

Aja projektin juuressa:

```sh
npm run benchmark
```

Skripti lataa board.js-, moves.js- ja ai.js-tiedostot node:vm-ympäristöön. Ajastus ympäröi vain chooseSearchedMove(position, depth) -kutsua, muuta pelikoodia ei lasketa mukaan vertailuun. Node-ympäristössä mitatut ajat eivät kerro selaimen vasteaikaa

### Asemat ja mittausmenetelmä

Kaikissa asemissa on mustan vuoro. Skripti tarkistaa siirto sarjan laillisuuden ennen ajan mittaamista

| Asema | Syöte |
|---|---|
| Avaus | Tavallinen aloitusasema valkoisen e2–e4-siirron jälkeen. |
| Keskipeli | Aloitusasemasta siirrot e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 c2c3 d7d6 b1d2 c8g4 h2h3 g4h5 d1b3. |
| Loppupeli | Valkoisella Kg2, Re1, sotilaat f2, g3 ja h4. Mustalla Kg7, Re8, sotilaat f7, g6 ja h7. |

Oletuksena käytetään syvyyksiä 2 ja 3. Parametri depth tarkoittaa nykyisessä toteutuksessa mustan ehdokassiirron jälkeisiä puolisiirtoja, ts. nämä vastaavat yhteensä kolmen ja neljän puolisiirron hakua. Kutakin asemaa, syvyyttä ja versiota kohti tehdään yksi lämmittelyhaku ja viisi mitattua hakua. Taulukossa esitetään aikojen mediaani. 

Skripti laskee myös haun solmumäärän yhdellä erillisellä haulla kustakin asemasta syvyyttä ja versiota kohti. Jokainen minimaxab kutsu lasketaan yhdeksi solmuksi. Solmumäärät tulostetaan taulukkoon ja tallennetaan tuloksiin.

Toistojen ja versioiden välillä tarkistetaan valitun siirron olevan sama ja laillinen eikä alkuperäinen lauta muutu. Tämä vertailutapa sopii optimointeihin joilta odotetaan samoja valintoja. Jos juuritason siirtojärjestys myöhemmin muuttuu, yhtä hyvien siirtojen keskinäinen järjestys voi vaihtua ja vertailutapaa pitää korjata.

Vertailuversio voidaan lukea suoraan git historiasta vaihtamatta työhaaraa. Versioiden suoritusjärjestys vuorottelee mitattujen toistojen välillä, esim. optimointeja edeltävän version ja työhakemiston vertailu:

```sh
npm run benchmark -- --compare 7178712 --output dokumentit/mittaukset/optimoinnit.json
```

Vertailu tarvitsee gitin ja kyseisen commitin paikalliseen historiaan. JSON-tiedostoon tallennetaan ajat, asemat, siirrot, vertailun commit hash, node-versio, käyttöjärjestelmä ja suoritin. Komento korvaa annetun tulostiedoston. Kun pelikoodi muuttuu yllä oleva komento mittaa uutta työhakemistoversiota; alkuperäisen tuloksen toistamiseksi pitää käyttää myös samaa versiota koodista.

Syvyyksiä ja toistomäärää voi muuttaa esimerkiksi näin:

```sh
npm run benchmark -- --depths 1,2 --repeats 3
```

Vertailut kannattaa ajaa samalla koneella ja node-versiolla muun kuormituksen ollessa vähäistä. Viisi toistoa antaa alustavan kuvan suorituskyvystä, yksittäinen mittaus ei kuitenkaan takaa samanlaista nopeutusta muissa asemissa tai ympäristöissä.

### Kuvaajien päivittäminen

Kuvaajat tuotetaan LaTeXilla ja PGFPlotsilla. Niiden lähteet ovat [optimoinnit.tex](mittaukset/optimoinnit.tex) ja [suora-hyokkaystarkistus.tex](mittaukset/suora-hyokkaystarkistus.tex).

Kuvien tuottaminen tarvitsee pdflatex ja pdf2svg ohjelmat, latex-paketit pgfplots, standalone ja lmodern. Näitä tarvitaan kuvien uudelleen rakentamiseen käsin, ei pelin tai testien suorittamiseen.

### Ensimmäiset mittaustulokset 2.12.2026

Mittausympäristö: Apple M3 Max, darwin 27.2.0, node.js v22.13.0. Vertailussa olivat optimointeja edeltävä commit 7178712 ja optimointien jälkeinen commit c105a18. Mitatussa koodissa ei ollut commitista poikkeavia muutoksia. Koko vertailuajo vei tällä koneella pyöreästi neljä minuuttia.

Alla ovat viiden mitatun haun mediaanit millisekunteina. Ajan vähennys lasketaan kaavalla 100 * (1 − jälkeen / ennen). [Raakamittaukset ja ympäristötiedot](mittaukset/optimoinnit.json) sisältävät myös tarkat commit-tunnisteet ja kaikki yksittäiset ajat

| Asema | Syvyys | Valittu siirto molemmissa versioissa | Ennen, ms | Jälkeen, ms | Ajan vähennys |
|---|---:|---|---:|---:|---:|
| Avaus | 2 | g8f6 | 571,4 | 514,9 | 9,9 % |
| Avaus | 3 | a7a6 | 5433,1 | 4893,5 | 9,9 % |
| Keskipeli | 2 | b7b5 | 2763,5 | 2499,9 | 9,5 % |
| Keskipeli | 3 | b7b5 | 8160,9 | 7326,7 | 10,2 % |
| Loppupeli | 2 | e8e1 | 251,2 | 180,1 | 28,3 % |
| Loppupeli | 3 | e8e1 | 1605,7 | 1151,1 | 28,3 % |

![Hakuaikojen mediaanit ennen ensimmäisiä optimointeja ja niiden jälkeen syvyyksillä 2 ja 3](mittaukset/optimoinnit.svg)

Kuvaaja on tehty yllä linkitetyn JSON-aineiston mediaaneista. Optimointien yhteisvaikutus lyhensi hakuaikaa kaikissa tämän ajon tapauksissa. Vaikutus vaihteli aseman mukaan. Syvyyden kasvattaminen kahdesta kolmeen kasvatti hakuaikaa selvästi.

### Suora hyökkäystarkistus 3.12.2026

Muutin isSquareAttacked tekemään tarkistuksen suoraan kohderuudun ympäriltä. Sotilaiden ja ratsujen lähtöruudut tarkistetaan suoraan ja kahdeksasta suunnasta tarkastetaan vain ensimmäinen vastaan tuleva nappula. getLegalMoves hakualgoritmi säilyiv ennallaan.

Vertailuun tuli commit db59627 ja uutena versiona suora hyökkäystarkistus. JSON-aineistossa uusi versio oli merkitty paikallisesti muutetuksi työversioksi mikä tallennettiin myöhemmin commitiin 64479a9.

```sh
npm run benchmark -- --compare db59627 --output dokumentit/mittaukset/suora-hyokkaystarkistus-uusi.json
```

| Asema | Syvyys | Ennen, ms | Jälkeen, ms | Ajan vähennys | Solmut molemmissa versioissa |
|---|---:|---:|---:|---:|---:|
| Avaus | 2 | 528,4 | 101,6 | 80,8 % | 1074 |
| Avaus | 3 | 4875,8 | 908,3 | 81,4 % | 11240 |
| Keskipeli | 2 | 2492,6 | 440,9 | 82,3 % | 3706 |
| Keskipeli | 3 | 7269,8 | 1326,8 | 81,7 % | 10447 |
| Loppupeli | 2 | 179,8 | 84,9 | 52,8 % | 1267 |
| Loppupeli | 3 | 1138,2 | 547,2 | 51,9 % | 7949 |

![Hakuaikojen mediaanit ennen suoraa hyökkäystarkistusta ja sen jälkeen syvyyksillä 2 ja 3](mittaukset/suora-hyokkaystarkistus.svg)

Solmumäärät pysyi samoina, ts. nopeutus tuli asemien käsittelystä. Haku oli noin 2 .. 6 kertaa nopeampi.

Taulukoiden ja kuvaajien aineistot ovat alkuperäisistä 2.–3.12.2026 tehdyistä mittauksista. 9.12.2026 suoritin automaattiset testit ja kattavuusmittauksen, en muita mittauksia. Tulokset kuvaavat kyseisiä kolmea asemaa ja syvyyksiä 2 ja 3; niistä ei voi päätellä suoraan vaikean tason syvyyden 5 hakuaikoja tai pelivoimaa.
