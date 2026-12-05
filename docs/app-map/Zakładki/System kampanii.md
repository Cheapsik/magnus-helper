---
tags: [magnus-helper, mh/kampania]
adres: "/settings?tab=karty"
---
# System kampanii
Grupa: **Kampania** · adres `/settings?tab=karty` · [[Magnus Helper — mapa aplikacji|← mapa]]

Zasady kampanii jako dane. Od tej zakładki zależą karty, testy, walka, waluta i rozwój.

## Funkcje
- **Karty**: struktura kart bohaterów, NPC i potworów (sekcje, pola, typy pól, ukrywanie i miękkie usuwanie pól, podgląd) oraz **role pól** (inicjatywa, zasób główny aktualny/maks., obrony, redukcja obrażeń, pola pokazywane na listach i w trackerze).
- **Testy**: rodzaje testów (kości, porównanie, drabina trudności, stopnie sukcesu, krytyki, pule kości, kość specjalna, przedziały wyników).
- **Walka**: rodzaje ataku (test atakującego, rozstrzygnięcie, obrażenia, redukcja), obrony, lokacje trafień.
- **Stany**: nazwane efekty dla walki i kart.
- **Waluta**: nominały od najmniejszego.
- **Rozwój**: progi PD dla poziomów.

## Dane
- **Zapisuje:** System kampanii (`rpg_campaign_system`); konfiguracja rozwoju (`rpg_progression_config`)

## Wpływa na
- [[Bohaterowie]]: struktura karty (sekcje i pola) i role pól
- [[NPC]]: struktura karty (sekcje i pola) i role pól
- [[Potwory]]: struktura karty (sekcje i pola) i role pól
- [[Testy]]: rodzaje testów i drabiny trudności; bez nich Testy nie działają
- [[Tracker walki]]: rodzaje ataku, obrony, lokacje trafień, stany, role inicjatywy i zasobu
- [[Kreator spotkań]]: role pól (zasób główny, atak) do oceny spotkania
- [[Generator łupu]]: waluta (monety w łupie)
- [[Sklep]]: waluta (ceny)
- [[Ekran MG]]: role pól w kafelku Drużyna (zasób, obrony)
- [[Bohaterowie]]: progi PD z Rozwoju
- [[Scena]]: waluta monet w szybkim łupie

## Zależy od
- [[Ustawienia]]: nowa kampania kopiuje system z szablonu lub innej kampanii; import systemu
