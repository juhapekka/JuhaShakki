# JuhaShakki – käyttöohje

JuhaShakissa pelaat valkoisilla nappuloilla tietokonetta vastaan. Tietokone pelaa mustilla. Tavoitteena on saada vastustajan kuningas mattiin.

## Käynnistäminen

Julkaistun selainversion linkki löytyy projektin [READMEstä](../README.md). Paikalliseen käynnistämiseen tarvitset verkkoselaimen ja esimerkiksi Python 3:n:

1. Avaa terminaali projektin juurihakemiston.
2. Käynnistä paikallinen palvelin:

   ```sh
   python3 -m http.server 8000 --directory public --bind 127.0.0.1
   ```

3. Avaa selaimessa [http://127.0.0.1:8000](http://127.0.0.1:8000).
4. Pidä palvelin käynnissä pelaamisen ajan. Lopuksi voit pysäyttää sen terminaalissa painamalla Ctrl+C.

Pelkkä tiedoston avaaminen suoraan selaimeen ei riitä tietokonepelaajan käynnistämiseen.

## Pelaaminen

Valkoiset nappulat ovat laudan alareunassa. Laudan reunojen kirjaimet a–h ja numerot 1–8 kertovat ruutujen nimet. Ruutu a1 on vasemmassa alakulmassa.

1. Valitse haluamasi vaikeusaste, oletuksena on Normaali.
2. Klikkaa valkoista nappulaa. Peli korostaa valitun nappulan ja sen lailliset siirrot.
3. Klikkaa korostettua ruutua tehdäksesi siirron. Voit vaihtaa nappulavalintaa klikkaamalla toista valkoista nappulaa.
4. Odota tietokoneen vastasiirtoa. Laudan yläpuolella on teksti mikä kertoo milloin on jälleen sinun vuorosi.

Tietokoneen vuoron aikana laudan klikkaukset eivät tee siirtoja.

Tietokoneen siirto näytetään tilatekstissä lähtö- ja kohderuudun yhdistelmänä. Esimerkiksi g8f6 tarkoittaa siirtoa ruudusta g8 ruutuun f6.

## Siirtohistoria

Laudan oikealla puolella jokainen siirto omalla tekstirivillään, kapealla näytöllä lista menee laudan alapuolelle. Vie osoitin siirron päälle nähdäksesi aseman ko. siirron jälkeen. Kun osoitin poistuu siirron päältä lauta palaa käynnissä olevaan peliin.

## Vaikeusaste

| Valinta | Vaikutus |
|---|---|
| Helppo | Lyhin haku ja yleensä nopein vastaus |
| Normaali | Tutkii jatkoja pidemmälle |
| Vaikea | Tutkii jatkoja pisimmälle, laskenta voi kestää selvästi pidempään |

Vaikeusastetta voi vaihtaa pelin aikana, valinta luetaan tietokoneen laskennan alkaessa. Jo käynnissä olevan laskennan aikana tehty valinta vaikuttaa seuraavaan tietokonevuoroon.

## Uusi peli ja pelin päättyminen

Uusi peli -painike palauttaa nappulat aloitusasemaan. Valkoinen aloittaa uudelleen ja valittu vaikeusaste säilyy.

Peli päättyy mattiin tai pattiin. Tilateksti ilmoittaa matin yhteydessä voittajan ja patin yhteydessä tasapelin. Päättyneen pelin jälkeen voit aloittaa uuden pelin uusi peli -painikkeella.

Peli alkaa alusta myös sivun uudelleenlatauksessa, keskeneräistä peliä ei tallenneta myöhempää jatkamista varten.

## Hyväksytyt syötteet

Ohjelmaa käytetään laudan ruutuja ja uusi peli -painiketta klikkaamalla sekä valitsemalla vaikeusaste valikosta. Pelaaja voi siirtää vain valkoisia nappuloita omalla vuorollaan.

Siirrot annetaan lähtöruudun ja kohderuudun valintoina.

## Nykyiset sääntörajaukset

- Linnoitusta ja ohestalyöntiä ei ole toteutettu.
- Viimeiselle riville pääsevä sotilas korotetaan automaattisesti kuningattareksi.
- Tasapeliksi tunnistetaan ainoastaan patti.

## Jos tietokoneen siirto ei valmistu

Vaikealla tasolla laskenta voi kestää pitkään. Voit keskeyttää pelin uusi peli -painikkeella ja valita helpomman vaikeusasteen.

Jos tilateksti ilmoittaa laskennan epäonnistuneen varmista että palvelin on käynnissä ja avasit pelin yllä olevasta HTTP-osoitteesta.
