---
tags: [magnus-helper, mh/zapiski]
adres: "/chronicle"
---
# Kronika
Grupa: **Zapiski** · adres `/chronicle` · [[Magnus Helper — mapa aplikacji|← mapa]]

Przebieg kampanii sesja po sesji, złożony z wpisów innych zakładek.

## Funkcje
- Oś zdarzeń każdej sesji: testy, walki, koła postępu, frakcje, podróże, zmiany daty, ujawnione sekrety, przerwy, rzuty graczy.
- Notatki z danej sesji, przebieg fabuły i decyzje, ujawnione sekrety.
- Własne podsumowanie sesji (z wzmiankami @).
- Układ kroniki (np. według rodzaju), kopiowanie kroniki sesji do schowka.

## Dane
- **Zapisuje:** podsumowania sesji (`rpg_chronicle_summaries`)
- **Czyta:** zdarzenia (`rpg_chronicle_events`); notatki i sesje; fabuła; sekrety i wiedza; frakcje; wątki

## Wpływa na
- Na nic. Zmiany tutaj nie zmieniają innych zakładek.

## Zależy od
- [[Notatki]]: notatki i sesje; aktywna sesja grupuje wszystkie wpisy kroniki
- [[Testy]]: każdy test
- [[Tracker walki]]: zakończenie walki
- [[Koła postępu]]: zmiana i zapełnienie koła
- [[Frakcje]]: zmiana reputacji
- [[Podróże]]: każdy dzień podróży
- [[Kalendarz]]: zmiana daty
- [[Sekrety]]: bohater odkrywa sekret
- [[Przygotowanie sesji]]: ujawnienie sekretu, decyzje fabularne
- [[Start]]: ujawnienie sekretu z planu sesji
- [[Bezpieczeństwo]]: przerwa (karta X), jeśli włączone
- [[Ekran graczy]]: rzuty graczy
- [[Frakcje]]: frakcje w podsumowaniu
- [[Sekrety]]: ujawnione sekrety
- [[Przygotowanie sesji]]: przebieg fabuły

## Uwagi
- Kronika sama prawie nic nie tworzy: to wynik działania innych zakładek.
