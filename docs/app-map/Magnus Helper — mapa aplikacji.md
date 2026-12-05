---
tags: [magnus-helper]
---
# Magnus Helper — mapa aplikacji

Odnośnik: co robi każda zakładka i jak zakładki wpływają na siebie nawzajem. Każda zakładka ma osobną notatkę z funkcjami, danymi i powiązaniami w obie strony. Widok grafu w Obsidianie (Ctrl/Cmd+G) pokazuje całą sieć.

Notatki są generowane przez `scripts/app-map.py` (`npm run map`). Nie edytuj ich ręcznie: zmień skrypt, gdy zmienia się zakładka.

## Zakładki według menu

### Start
- [[Start]] `/`: Pulpit kampanii: co jest teraz ważne, zebrane z innych zakładek.
- [[Ekran MG]] `/gm-screen`: Pulpit prowadzenia sesji z kafelków.

### Przy stole
- [[Tracker walki]] `/combat`: Prowadzenie walki: kolejka inicjatywy, zasoby uczestników, stany, ataki.
- [[Scena]] `/scena`: Sceny gotowe do rozegrania: opis, kto w niej jest, jakie wątki dotyczy i jaki dźwięk ma grać.
- [[Rzut kośćmi]] `/dice`: Rzuty dowolną kością z opcjonalną animacją 3D.
- [[Testy]] `/tests`: Rozstrzyganie testów według zasad zdefiniowanych w Systemie kampanii.
- [[Timery]] `/timers`: Stopery i minutniki na czas przy stole.
- [[Tabele losowe]] `/tables`: Własne tabele do losowania (zdarzenia, pogoda, imiona…) z warunkami zależnymi od stanu świata.
- [[Ambient]] `/ambient`: Biblioteka dźwięków tła i efektów.

### Przygotowanie
- [[Przygotowanie sesji]] `/prep`: Plan najbliższej sesji i struktura fabuły kampanii.
- [[Kreator spotkań]] `/encounters`: Składanie i ocena starcia przed walką.
- [[Wątki]] `/quests`: Tablica wątków fabularnych (kanban).
- [[Generator łupu]] `/loot`: Baza przedmiotów kampanii i losowanie łupu.
- [[Generator podziemi]] `/dungeon`: Proceduralne mapy podziemi.
- [[Materiały dla graczy]] `/materials`: Udostępnianie kampanii graczom przez chmurę: zaproszenia i materiały.

### Świat
- [[Bohaterowie]] `/heroes`: Karty postaci graczy.
- [[NPC]] `/npcs`: Karty postaci niezależnych.
- [[Potwory]] `/monsters`: Bestiariusz kampanii.
- [[Ekwipunek]] `/inventory`: Wspólny ekwipunek drużyny.
- [[Sklep]] `/shop`: Generowanie oferty sklepu z bazy przedmiotów.
- [[Frakcje]] `/factions`: Organizacje i ich stosunek do drużyny.
- [[Mapa relacji]] `/relations`: Graf postaci i relacji między nimi.
- [[Mapy]] `/maps`: Mapy świata z pinezkami.
- [[Podróże]] `/travel`: Planowanie i rozgrywanie podróży dzień po dniu.
- [[Kalendarz]] `/calendar`: Czas w świecie gry.
- [[Plotki]] `/rumors`: Generator plotek złożonych z segmentów.
- [[Sekrety]] `/secrets`: Rzeczy, których gracze jeszcze nie wiedzą, i kto co już wie.

### Zapiski
- [[Baza wiedzy]] `/codex`: Własne ściągi i spis umiejętności oraz zdolności.
- [[Notatki]] `/notes`: Notatki z sesji i lista sesji kampanii.
- [[Kronika]] `/chronicle`: Przebieg kampanii sesja po sesji, złożony z wpisów innych zakładek.

### Kampania
- [[Bezpieczeństwo]] `/safety`: Ustalenia bezpieczeństwa przy stole (granice, zasłony, przerwa).
- [[System kampanii]] `/settings?tab=karty`: Zasady kampanii jako dane.
- [[Ustawienia]] `/settings`: Zakładka **Kampanie i dane** w ustawieniach.

### Okno dla graczy
- [[Ekran graczy]] `/player-screen`: Drugie okno (np. na telewizorze) bez elementów MG.

### Aplikacja gracza
- [[Panel gracza]] `/player`: Osobna część aplikacji dla graczy (po zaproszeniu).

### Element (bez własnej zakładki)
- [[Koła postępu]] `/clocks → /gm-screen`: Zegary postępu (np. „Pościg straży 4/6”).

### Wszędzie
- [[Powłoka aplikacji]] `—`: Elementy widoczne na każdej stronie: menu boczne, górny pasek, pasek na żywo, paleta poleceń i panel boczny.

## Najbardziej połączone zakładki

| Zakładka | wpływa na | zależy od |
|---|---|---|
| [[Ekran MG]] | 5 | 13 |
| [[NPC]] | 12 | 4 |
| [[Kronika]] | 0 | 12 |
| [[Bohaterowie]] | 8 | 4 |
| [[Tracker walki]] | 5 | 7 |
| [[System kampanii]] | 10 | 1 |
| [[Start]] | 3 | 8 |
| [[Powłoka aplikacji]] | 0 | 11 |
| [[Scena]] | 5 | 6 |
| [[Wątki]] | 10 | 1 |
| [[Sekrety]] | 5 | 5 |
| [[Potwory]] | 5 | 4 |

## Główne przepływy

- **Zasady → wszystko mechaniczne.** [[System kampanii]] definiuje karty, testy, ataki, stany, walutę i rozwój. Zmiana tam zmienia [[Bohaterowie]], [[NPC]], [[Potwory]], [[Testy]], [[Tracker walki]], [[Kreator spotkań]], [[Generator łupu]], [[Sklep]].
- **Karty → stół.** Karty postaci są źródłem uczestników walki, wartości do testów, drużyny w spotkaniach, członków frakcji, NPC w scenach i wątkach, postaci na mapie relacji.
- **Wszystko → Kronika.** Testy, walki, koła postępu, reputacja, podróże, zmiany daty, sekrety i przerwy zapisują wpisy w [[Kronika]], przypisane do aktywnej sesji z [[Notatki]].
- **Czas.** [[Kalendarz]] trzyma datę świata; przesuwają ją też [[Ekran MG]] (+1 dzień) i [[Podróże]]. Data wpływa na pogodę w podróży i warunki [[Tabele losowe]].
- **Stan świata → losowania.** [[Tabele losowe]] mogą zależeć od [[Koła postępu]], reputacji z [[Frakcje]], pory roku z [[Kalendarz]] oraz pory dnia i lokacji.
- **Przygotowanie → prowadzenie.** [[Sekrety]] i [[Przygotowanie sesji]] wypełniają plan na [[Start]] i kafelek Narracja na [[Ekran MG]].
- **Ekran dla graczy.** [[Ekran graczy]] pokazuje to, co wyślą [[Tracker walki]], [[Mapy]], [[Sekrety]], [[Bezpieczeństwo]] i [[Koła postępu]]; zdalnie gracze dostają materiały i mapy w [[Panel gracza]] przez [[Materiały dla graczy]].
- **Samodzielne.** [[Generator podziemi]]; prawie samodzielne: [[Mapa relacji]] (tylko czyta karty), [[Timery]] i [[Rzut kośćmi]] (zasilane też z Ekranu MG).

## Mapa zależności (najważniejsze)

```mermaid
flowchart LR
  n0["Start"]
  n1["Ekran MG"]
  n2["Koła postępu"]
  n4["Tracker walki"]
  n5["Scena"]
  n7["Testy"]
  n9["Tabele losowe"]
  n10["Ambient"]
  n11["Ekran graczy"]
  n12["Przygotowanie sesji"]
  n13["Kreator spotkań"]
  n14["Wątki"]
  n15["Generator łupu"]
  n17["Materiały dla graczy"]
  n19["Bezpieczeństwo"]
  n20["Bohaterowie"]
  n21["NPC"]
  n22["Potwory"]
  n23["Ekwipunek"]
  n24["Sklep"]
  n25["Frakcje"]
  n27["Mapy"]
  n28["Podróże"]
  n29["Kalendarz"]
  n31["Sekrety"]
  n32["Notatki"]
  n33["Kronika"]
  n34["System kampanii"]
  n36["Panel gracza"]
  n34 --> n20
  n34 --> n21
  n34 --> n22
  n34 --> n7
  n34 --> n4
  n20 --> n4
  n22 --> n4
  n21 --> n4
  n13 --> n4
  n4 --> n11
  n4 --> n33
  n7 --> n33
  n2 --> n33
  n25 --> n33
  n28 --> n33
  n29 --> n33
  n31 --> n33
  n32 --> n33
  n29 --> n28
  n28 --> n29
  n9 --> n28
  n2 --> n9
  n25 --> n9
  n29 --> n9
  n31 --> n12
  n12 --> n0
  n12 --> n1
  n5 --> n10
  n5 --> n1
  n27 --> n11
  n31 --> n11
  n19 --> n11
  n15 --> n23
  n15 --> n24
  n17 --> n36
  n27 --> n36
  n14 --> n2
  n1 --> n2
```

## Do wiadomości

- [[Ekwipunek]] przyjmuje łup z [[Generator łupu]], ale sam jest prostą listą (nazwa, kategoria, ilość), niezależną od bazy przedmiotów. To uproszczenie, nie błąd.
- Miejsca nie są osobnymi rekordami: na [[Mapy]] są pinezki, w [[Sekrety]] miejsca to tekst.
