---
tags: [magnus-helper, mh/swiat]
adres: "/heroes"
---
# Bohaterowie
Grupa: **Świat** · adres `/heroes` · [[Magnus Helper — mapa aplikacji|← mapa]]

Karty postaci graczy. Struktura karty pochodzi z Systemu kampanii.

## Funkcje
- Lista kart jako tabela z filtrami i kolumnami; grupy kart (tworzenie, przenoszenie kart, usuwanie grupy bez kart).
- Nowa karta, **Losuj** (wypełnia pola mające regułę losowania), edycja: portret, nazwa, notatki i pola według struktury z Systemu kampanii (liczby, tekst, notacja kości z rzutem, tabele, tory…).
- **Oś wzmianek**: gdzie kartę wspomniano przez @ w notatkach, wątkach i kodeksie.
- **Dodaj do walki** (dopisuje kartę do trwającej walki), usuwanie karty.
- Panel **PD**: przyznawanie punktów doświadczenia bohaterowi lub całej drużynie i potwierdzanie awansu według progów z Systemu kampanii → Rozwój.

## Dane
- **Zapisuje:** karty bohaterów (`rpg_cards_hero`); PD (`rpg_card_xp`); uczestnicy walki
- **Czyta:** System kampanii: struktura kart, role pól, progi rozwoju; wzmianki z notatek, wątków, kodeksu

## Wpływa na
- [[Tracker walki]]: karty jako uczestnicy walki (Dodaj do walki, przeciąganie)
- [[Testy]]: wartości pól jako źródło testu
- [[Mapa relacji]]: postacie na grafie
- [[Kreator spotkań]]: drużyna
- [[Sekrety]]: wiersze tablicy wiedzy
- [[Ekran MG]]: kafelek Drużyna
- [[Ekran graczy]]: karty bohaterów widoczne dla graczy
- [[Powłoka aplikacji]]: wyszukiwanie ⌘K i podgląd w panelu bocznym

## Zależy od
- [[System kampanii]]: struktura karty (sekcje i pola) i role pól
- [[System kampanii]]: progi PD z Rozwoju
- [[Notatki]]: wzmianki @ na osi wzmianek karty
- [[Wątki]]: wzmianki @ na osi wzmianek karty
- [[Baza wiedzy]]: wzmianki @ na osi wzmianek karty
