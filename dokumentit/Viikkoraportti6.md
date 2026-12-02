## Viikko 6
- vertaispalautteessa tulleiden mainittujen bugien korjailua
  - sotilaan 2 pitkät siirrot sallitaan vain aloituspaikastaan + testit
  - laudan väritys on nyt oikein; oli perinteinen off-by-one + testi
  - vertaispalautteessa ollut 'Jokainen getLegalMove kutsu kutsuu isSquareAttacked, joka uudelleen generoi kaikki vastustajan mahdolliset siirrot joka kerta uudestaan vaikka ne eivät voi muuttua.' on perusteluiltaan väärin; vaikka vastustajan nappulat pysyy paikallaan voi oman nappulan siirto avata hyökkäyslinjan vaikkapa tornille tai lähetille
- lisäsin laudan reunoille koordinaatit niin on helpompi nähdä mikä mikin koordinaatti on

### Ajankäyttö tällä viikolla
- 1h noi vertaispalautteen asioiden läpikäynti
