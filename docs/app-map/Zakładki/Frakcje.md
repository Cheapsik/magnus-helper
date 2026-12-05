---
tags: [magnus-helper, mh/swiat]
adres: "/factions"
---
# Frakcje
Grupa: **Świat** · adres `/factions` · [[Magnus Helper — mapa aplikacji|← mapa]]

Organizacje i ich stosunek do drużyny.

## Funkcje
- Frakcja: nazwa, opis, członkowie (karty NPC), powiązane koło postępu, usuwanie (z potwierdzeniem).
- Reputacja: zmiana o wartość z powodem, historia zmian; każda zmiana trafia do Kroniki.
- Drabina reputacji (nazwane progi) i efekty progów (np. „kupcy dają 10% zniżki”).
- Graf relacji między frakcjami ze współczynnikiem przenoszenia reputacji.

## Dane
- **Zapisuje:** frakcje (`rpg_factions`); drabina reputacji; relacje i progi efektów; wpis w Kronice
- **Czyta:** karty NPC; koła postępu

## Wpływa na
- [[Kronika]]: zmiana reputacji
- [[Tabele losowe]]: warunek reputacji
- [[Mapy]]: powiązania pinezek
- [[Kronika]]: frakcje w podsumowaniu

## Zależy od
- [[NPC]]: członkowie frakcji
- [[Koła postępu]]: koło powiązane z frakcją
