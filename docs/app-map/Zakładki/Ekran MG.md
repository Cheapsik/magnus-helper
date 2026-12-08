---
tags: [magnus-helper, mh/start]
adres: "/gm-screen"
---
# Ekran MG
Grupa: **Start** · adres `/gm-screen` · [[Magnus Helper — mapa aplikacji|← mapa]]

Pulpit prowadzenia sesji z kafelków. Każdy kafelek to okienko na inną zakładkę; układ przeciąga się myszą.

## Funkcje
- Cztery strefy (lewa, środek, prawa, dół); kafelki przeciąga się za nagłówek między strefami, menu „⋯” kafelka: zmiana źródła, szerokość (dolna strefa), przeniesienie, usunięcie (z cofnięciem).
- **Dodaj kafelek** (19 rodzajów; nowy kafelek wchodzi, ekran przewija się do niego i dostaje fokus) i **Przywróć układ domyślny**.
- Kafelki: **Narracja** (aktywna scena, mocny początek, sekrety tej sesji), **Sceny** (lista scen z przełączaniem), **Drużyna** (zasób główny i obrony bohaterów), **Powiązane NPC** (w obu kliknięcie otwiera podgląd karty w panelu bocznym, bez wychodzenia z ekranu), **Losowy NPC**, **Efekty** (stany z walki), **Miejsca**, **Wątki**, **Szybkie narzędzia**, **Inicjatywa** (kolejka walki i Następna tura), **Koła postępu** (pełna obsługa kół), **Tabela losowa** (losowanie z wybranej tabeli), **Kości** (szybki rzut, zapisuje się w historii Rzutu kośćmi; z włączonymi kośćmi 3D w innych narzędziach pokazuje się na stole 3D), **Wpis kodeksu**, **Notatka MG**, **Scena**, **Data świata** (+1 dzień), **Ekran graczy** (sterowanie drugim oknem), **Timery**.

## Dane
- **Zapisuje:** układ kafelków (`rpg_gm_screen_layout`); koła postępu (`rpg_clocks`) + wpis w Kronice; data świata (+1 dzień); tura walki (Następna tura); stan ekranu graczy
- **Czyta:** praktycznie wszystko: karty, walki, sceny, przygotowanie, sekrety, wątki, mapy, tabele, timery, kodeks, kalendarz; ustawienie kości 3D w innych narzędziach

## Wpływa na
- [[Kalendarz]]: +1 dzień z kafelka Data świata
- [[Tracker walki]]: Następna tura z kafelka Inicjatywa
- [[Ekran graczy]]: sterowanie z kafelka Ekran graczy
- [[Koła postępu]]: obsługa kół (kafelek)
- [[Rzut kośćmi]]: rzuty z kafelka Kości w historii

## Zależy od
- [[System kampanii]]: role pól w kafelku Drużyna (zasób, obrony)
- [[Bohaterowie]]: kafelek Drużyna
- [[NPC]]: kafelki Powiązane NPC i Losowy NPC
- [[Kalendarz]]: kafelek Data świata
- [[Tracker walki]]: kafelki Inicjatywa i Efekty
- [[Tabele losowe]]: kafelek Tabela losowa
- [[Wątki]]: kafelek Wątki
- [[Sekrety]]: sekrety tej sesji w kafelku Narracja
- [[Przygotowanie sesji]]: kafelek Narracja: mocny początek i sekrety
- [[Scena]]: kafelki Scena i Narracja (aktywna scena)
- [[Mapy]]: kafelek Miejsca
- [[Timery]]: kafelek Timery
- [[Baza wiedzy]]: kafelek Wpis kodeksu

## Uwagi
- Koła postępu nie mają własnej zakładki: adres `/clocks` przekierowuje tutaj. Zobacz [[Koła postępu]].
