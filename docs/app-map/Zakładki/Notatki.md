---
tags: [magnus-helper, mh/zapiski]
adres: "/notes"
---
# Notatki
Grupa: **Zapiski** · adres `/notes` · [[Magnus Helper — mapa aplikacji|← mapa]]

Notatki z sesji i lista sesji kampanii. Tutaj ustawia się **aktywną sesję**.

## Funkcje
- Sesje: wybór aktywnej sesji, nowa sesja, zmiana nazwy, usuwanie (z przeniesieniem notatek do innej sesji albo ustawieniem ich jako globalne).
- Szybka notatka do bieżącej sesji (Enter zapisuje).
- Notatka: tytuł, treść z formatowaniem i wzmiankami @, kategoria, szablony notatek; edycja, usuwanie, porzucenie zmian z pytaniem.
- Filtry: zakres (ta sesja, wszystkie, globalne), kategoria; własne kategorie i szablony.

## Dane
- **Zapisuje:** notatki (`rpg_session_notes`); lista sesji i aktywna sesja (`rpg_notes_session_catalog`); kategorie i szablony
- **Czyta:** karty, wątki, przedmioty (wzmianki @)

## Wpływa na
- [[Kronika]]: notatki i sesje; aktywna sesja grupuje wszystkie wpisy kroniki
- [[Przygotowanie sesji]]: lista sesji do zaplanowania
- [[Start]]: karta Kolejna sesja
- [[Bohaterowie]]: wzmianki @ na osi wzmianek karty
- [[NPC]]: wzmianki @ na osi wzmianek karty
- [[Potwory]]: wzmianki @ na osi wzmianek karty

## Zależy od
- Od niczego. Działa samodzielnie.

## Uwagi
- Aktywna sesja jest wspólna dla całej kampanii: każdy wpis w [[Kronika]] (z testów, walki, kół, podróży…) przypisuje się do niej.
