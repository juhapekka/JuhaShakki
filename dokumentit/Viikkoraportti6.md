## Viikko 6
- vertaispalautteessa tulleiden mainittujen bugien korjailua
  - sotilaan 2 pitkät siirrot sallitaan vain aloituspaikastaan + testit
  - laudan väritys on nyt oikein; oli perinteinen off-by-one + testi
  - vertaispalautteessa ollut 'Jokainen getLegalMove kutsu kutsuu isSquareAttacked, joka uudelleen generoi kaikki vastustajan mahdolliset siirrot joka kerta uudestaan vaikka ne eivät voi muuttua.' on perusteluiltaan väärin; vaikka vastustajan nappulat pysyy paikallaan voi oman nappulan siirto avata hyökkäyslinjan vaikkapa tornille tai lähetille
- lisäsin laudan reunoille koordinaatit niin on helpompi nähdä mikä mikin koordinaatti on
- simppeleitä optimointeja keskittyen javascript kielen ominaisuuksiin
- tein leikkaa-ja-liimaa tekniinalla benchmark skriptin toisesta omasta projektista ja näyttää toimivan kivasti, laitoin sen tuottamaan taulukon minkä voin suoraan laittaa tuonne testaus dokumenttiin. Nähtävästi noilla yksinkertaisilla optimoineilla sain aika ison vaikutuksen. Täytyy kattoa miten toi nyt toimii, seuraavat optimoinnit varmaan pitäisi koskea minimaxin ja alpha-betan sielunelämään
- Löysin isoimman syylisen hidasteluun; isSquareAttacked() koodi hukkasi rekursiossa aikaa turhaan. Tein tuohon suorien tarkistukset ja hakuajat huonoimmillaankin putosi puoleen.

### Ajankäyttö tällä viikolla
- 1h noi vertaispalautteen asioiden läpikäynti
- 6h optimoinnit + benchmarkkaus
- 4h lisää optimointeja + uusia testeja pitämään korjattu isSquareAttacked() kurissa
- 1h käyttöohje
