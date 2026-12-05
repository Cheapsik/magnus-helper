---
tags: [magnus-helper, mh/przygotowanie]
adres: "/quests"
---
# Wątki
Grupa: **Przygotowanie** · adres `/quests` · [[Magnus Helper — mapa aplikacji|← mapa]]

Tablica wątków fabularnych (kanban).

## Funkcje
- Kolumny (np. Gorące, Uśpione, Zamknięte) i typy wątków (np. Społeczny, Zagrożenie) z kolorami, konfigurowalne w „Układ i kolory”.
- Nowy wątek: typ, tytuł, kolumna startowa, notatki z wzmiankami @.
- Karta wątku: przeciąganie między kolumnami, zwijanie, notatki, powiązane NPC, powiązane wątki, usuwanie (z cofnięciem).

## Dane
- **Zapisuje:** wątki (`rpg_quests`); układ tablicy (`rpg_quests_layout`)
- **Czyta:** karty NPC (powiązania i wzmianki); przedmioty i inne byty (wzmianki @)

## Wpływa na
- [[Bohaterowie]]: wzmianki @ na osi wzmianek karty
- [[NPC]]: wzmianki @ na osi wzmianek karty
- [[Potwory]]: wzmianki @ na osi wzmianek karty
- [[Koła postępu]]: powiązany wątek koła
- [[Start]]: aktywne wątki w statusie
- [[Ekran MG]]: kafelek Wątki
- [[Scena]]: wątki powiązane ze sceną
- [[Mapy]]: powiązania pinezek
- [[Powłoka aplikacji]]: wyszukiwanie ⌘K i panel boczny
- [[Sekrety]]: powiązane wątki sekretu

## Zależy od
- [[NPC]]: NPC powiązani z wątkiem
