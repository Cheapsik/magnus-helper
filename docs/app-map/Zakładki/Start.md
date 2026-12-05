---
tags: [magnus-helper, mh/start]
adres: "/"
---
# Start
Grupa: **Start** · adres `/` · [[Magnus Helper — mapa aplikacji|← mapa]]

Pulpit kampanii: co jest teraz ważne, zebrane z innych zakładek. Sam prawie nic nie przechowuje, pokazuje dane z całej kampanii.

## Funkcje
- Nagłówek kampanii z ryciną i chorągwią (przycisk **Wygląd** zmienia grafikę; wybór zapisuje się w kampanii).
- Pasek skrótów pod tytułem: Przegląd, Przygotowanie, Zapiski, Wątki, Powiązania, Kronika. To linki do innych stron, nie zakładki w miejscu.
- **Kolejna sesja**: nazwa najnowszej sesji z Notatek, ile punktów planu i sekretów ma przygotowanych, data w świecie gry; przycisk **Prowadź sesję** otwiera Ekran MG.
- **Plan sesji**: mocny początek, punkty planu (można dopisać punkt z tego miejsca) i lista sekretów do odkrycia z polami wyboru; zaznaczenie sekretu oznacza go jako ujawniony i zapisuje to w Kronice.
- **Status kampanii**: liczniki (sesje, aktywne wątki, bohaterowie…) i obecny rozdział fabuły.
- **NPC kampanii**, **Istotne lokacje** (pinezki z map), **Szybkie narzędzia** (skróty do Kości, Testów, Walki, Tabel, Map, Ekranu MG).
- Baner trwającej walki z przyciskiem **Następna tura**, gdy w trackerze toczy się walka.

## Dane
- **Zapisuje:** wygląd kampanii (`rpg_campaign_art`); punkt dopisany do planu → plan sesji (`rpg_session_prep`); ujawnienie sekretu (`rpg_knowledge`/sekrety) + wpis w Kronice
- **Czyta:** sesje i notatki; przygotowanie sesji; sekrety; wątki i układ tablicy; karty NPC i bohaterów; mapy (pinezki); kalendarz; fabułę; walki; frakcje

## Wpływa na
- [[Kronika]]: ujawnienie sekretu z planu sesji
- [[Przygotowanie sesji]]: Dodaj scenę dopisuje do planu
- [[Sekrety]]: zaznaczenie ujawnia sekret

## Zależy od
- [[NPC]]: NPC kampanii
- [[Notatki]]: karta Kolejna sesja
- [[Kalendarz]]: data przy kolejnej sesji
- [[Tracker walki]]: baner trwającej walki
- [[Wątki]]: aktywne wątki w statusie
- [[Sekrety]]: sekrety do odkrycia w planie sesji
- [[Przygotowanie sesji]]: plan sesji: mocny początek, sceny, sekrety, obecny rozdział
- [[Mapy]]: Istotne lokacje (pinezki)

## Uwagi
- „Punkty planu” pochodzą z [[Przygotowanie sesji]]. To co innego niż sceny z zakładki [[Scena]] (do 2026-12-06 nazywały się „Kluczowe sceny”, co myliło).
