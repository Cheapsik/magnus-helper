---
tags: [magnus-helper, mh/swiat]
adres: "/monsters"
---
# Potwory
Grupa: **Świat** · adres `/monsters` · [[Magnus Helper — mapa aplikacji|← mapa]]

Bestiariusz kampanii. Działa jak [[Bohaterowie]], bez PD.

## Funkcje
- Lista kart jako tabela z filtrami i kolumnami; grupy kart (tworzenie, przenoszenie kart, usuwanie grupy bez kart).
- Nowa karta, **Losuj** (wypełnia pola mające regułę losowania), edycja: portret, nazwa, notatki i pola według struktury z Systemu kampanii (liczby, tekst, notacja kości z rzutem, tabele, tory…).
- **Oś wzmianek**: gdzie kartę wspomniano przez @ w notatkach, wątkach i kodeksie.
- **Dodaj do walki** (dopisuje kartę do trwającej walki), usuwanie karty.

## Dane
- **Zapisuje:** karty potworów (`rpg_cards_monster`); uczestnicy walki
- **Czyta:** System kampanii: struktura kart, role pól; wzmianki z notatek, wątków, kodeksu

## Wpływa na
- [[Tracker walki]]: karty jako uczestnicy walki (Dodaj do walki, przeciąganie)
- [[Testy]]: wartości pól jako źródło testu
- [[Mapa relacji]]: postacie na grafie
- [[Kreator spotkań]]: przeciwnicy
- [[Powłoka aplikacji]]: wyszukiwanie ⌘K i podgląd w panelu bocznym

## Zależy od
- [[System kampanii]]: struktura karty (sekcje i pola) i role pól
- [[Notatki]]: wzmianki @ na osi wzmianek karty
- [[Wątki]]: wzmianki @ na osi wzmianek karty
- [[Baza wiedzy]]: wzmianki @ na osi wzmianek karty
