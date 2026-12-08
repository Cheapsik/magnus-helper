---
tags: [magnus-helper, mh/przy-stole]
adres: "/scena"
---
# Scena
Grupa: **Przy stole** · adres `/scena` · [[Magnus Helper — mapa aplikacji|← mapa]]

Sceny gotowe do rozegrania: opis, kto w niej jest, jakie wątki dotyczy i jaki dźwięk ma grać.

## Funkcje
- Lista scen, nowa scena, edycja i usuwanie.
- Scena ma opis atmosfery, przypisane NPC, powiązane wątki i warstwy ambientu, które mogą się włączyć przy aktywacji. Wspólne warstwy grają bez restartu, a wyłączne dla poprzedniej sceny wyciszają się.
- Aktywna scena pokazuje się w widoku sceny, na pasku na żywo i w kafelkach Ekranu MG.
- Szybkie akcje w aktywnej scenie (wybiera się je w edycji sceny): **Losuj plotkę** (z aktywnego szablonu w Plotkach, trafia do jego historii), **Generuj łup** (ta sama baza, rangi i monety co Generator łupu), **Rzut k100**, **Dodaj timer** (przejście do Timerów).

## Dane
- **Zapisuje:** sceny i aktywna scena (`magnus_scenes`); odtwarzanie ambientu; historia plotek
- **Czyta:** karty NPC; wątki; dźwięki z Ambientu; szablony plotek; baza przedmiotów i ustawienia łupu; waluta

## Wpływa na
- [[Plotki]]: wylosowana plotka trafia do historii szablonu
- [[Timery]]: szybka akcja Dodaj timer
- [[Ambient]]: aktywacja sceny włącza jej warstwy i wycisza resztę
- [[Ekran MG]]: kafelki Scena i Narracja (aktywna scena)
- [[Powłoka aplikacji]]: aktywna scena na pasku na żywo

## Zależy od
- [[NPC]]: NPC przypisane do sceny
- [[Wątki]]: wątki powiązane ze sceną
- [[Plotki]]: szybka akcja Losuj plotkę
- [[Generator łupu]]: szybka akcja Generuj łup
- [[System kampanii]]: waluta monet w szybkim łupie
- [[Ambient]]: dźwięki do wyboru jako warstwy sceny
